(() => {
  'use strict';
  const catalog = Object.freeze([
    ...[181,307,433,559].map((x,i)=>({id:`bar-${i+1}`,name:`taburete ${i+1}`,type:'stool',x,y:304,left:x-25,top:272,width:50,height:46,access:{x,y:362}})),
    ...[753,830,969,1065].map((x,i)=>({id:`sofa-${i<2?'left':'right'}-${i%2+1}`,name:`sofá ${i<2?'izquierdo':'derecho'}, plaza ${i%2+1}`,type:'sofa',x,y:308,left:x-30,top:260,width:60,height:47,access:{x,y:362}})),
  ].map(s=>Object.freeze({...s,access:Object.freeze(s.access)})));
  const byId = id => catalog.find(s=>s.id===id);
  const token = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const validToken = x => typeof x==='string' && x.length>0 && x.length<=100;

  // Pure session controller: the browser adapter lives in app.js, tests inject transport/time.
  function create({send,onChange=()=>{},onStatus=()=>{},now=()=>Date.now(),makeToken=token,embedded=true}) {
    let me=null, owner=null, ids=new Set(), host=false, ready=false, epoch=null, revision=-1;
    let seats={}, pending=null, hello=null, sequence=0, cancelled=false, lastHello=0;
    const history=new Map();
    const instance=makeToken();
    const snapshot=()=>({catalog:1,epoch,revision,seats:{...seats}});
    const seatOf=id=>byId(Object.keys(seats).find(key=>seats[key]===id));
    const view=()=>({ready,pending:pending?{...pending}:null,me,owner,host,...snapshot()});
    function changed(){onChange(view());}
    function emit(type,body={},to){send({app:'el-salon',version:1,type,...body},to);}
    function publish(to,sync){emit('SEAT_STATE',{state:snapshot(),...(sync?{sync}: {})},to);}
    function valid(s){
      if(!s || s.catalog!==1 || !validToken(s.epoch) || !Number.isSafeInteger(s.revision) || s.revision<0
        || !s.seats || typeof s.seats!=='object' || Array.isArray(s.seats))return false;
      const entries=Object.entries(s.seats);
      return entries.length<=catalog.length && entries.every(([key,id])=>byId(key)&&ids.has(id))
        && new Set(entries.map(([,id])=>id)).size===entries.length;
    }
    function sync(){
      if(!owner || host)return;
      ready=false; hello=`${instance}-sync-${++sequence}`; lastHello=now();
      emit('SEAT_HELLO',{catalog:1,sync:hello},[owner]); changed();
    }
    function apply(s,syncId){
      if(!valid(s))return false;
      const matched=Boolean(hello&&syncId===hello);
      if(s.epoch!==epoch && !matched){if(!hello)sync();return false;}
      if(s.epoch===epoch && s.revision<revision)return false;
      if(s.epoch===epoch && s.revision===revision && catalog.some(seat=>s.seats[seat.id]!==seats[seat.id]))return false;
      const newEpoch=s.epoch!==epoch;
      epoch=s.epoch;revision=s.revision;seats={...s.seats};
      if(matched){hello=null;ready=true;pending=null;}
      else if(newEpoch)pending=null;
      changed();
      if(cancelled && seatOf(me) && ready && !pending){cancelled=false;operate('SEAT_RELEASE');}
      else if(ready&&!pending&&!seatOf(me))cancelled=false;
      return true;
    }
    function operation(from,data){
      if(!ids.has(from)||!validToken(data.op))return;
      if(data.epoch!==epoch)return;
      let cache=history.get(from);if(!cache){cache=new Map();history.set(from,cache);}
      if(cache.has(data.op)){respond(from,{...cache.get(data.op),state:snapshot()});return;}
      let ok=true,reason='';
      const occupied=seatOf(from);
      if(data.type==='SEAT_REQUEST'){
        if(!byId(data.seatId)){ok=false;reason='Plaza desconocida.';}
        else if(occupied){ok=false;reason='Levántate antes de elegir otra plaza.';}
        else if(seats[data.seatId]){ok=false;reason='Esta plaza está ocupada.';}
        else {seats={...seats,[data.seatId]:from};revision++;}
      }else if(occupied){seats={...seats};delete seats[occupied.id];revision++;}
      const result={op:data.op,ok,reason,state:snapshot()};
      cache.set(data.op,result);if(cache.size>64)cache.delete(cache.keys().next().value);
      if(ok)publish();respond(from,result);changed();
    }
    function respond(from,result){
      if(from===me)resultReceived(result);
      else emit('SEAT_RESULT',result,[from]);
    }
    function resultReceived(data){
      if(!pending || pending.op!==data.op || typeof data.ok!=='boolean' || !valid(data.state))return;
      // A newer broadcast may have arrived before this result; never roll it back.
      if(data.state.epoch!==epoch)return;
      if(data.state.revision>=revision && !apply(data.state))return;
      pending=null;ready=true;hello=null;
      if(!data.ok)onStatus(typeof data.reason==='string'?data.reason.slice(0,160):'No se pudo ocupar la plaza.');
      else onStatus(seatOf(me)?'Ya estás sentado.':'Te has levantado.');
      changed();
      if(cancelled&&seatOf(me)){cancelled=false;operate('SEAT_RELEASE');}
      else cancelled=false;
    }
    function operate(type,seatId){
      if(!ready||pending||!owner){onStatus('Asientos sin sincronizar. Reintenta o vuelve a abrir la app.');return false;}
      const op=`${instance}-${++sequence}`;
      pending={op,type,at:now()};changed();
      const data={type,op,epoch,...(seatId?{seatId}:{})};
      if(host)operation(me,data);else emit(type,data,[owner]);
      return true;
    }
    function session(state){
      if(embedded&&(!state.ready||!state.me))return;
      const nextMe=embedded?state.me.id:'local';
      const nextIds=new Set(embedded?state.participants.map(p=>p.id):['local']);nextIds.add(nextMe);
      const nextOwner=embedded?(state.me.role==='OWNER'?nextMe:state.participants.find(p=>p.role==='OWNER')?.id||null):'local';
      const reset=me!==nextMe||owner!==nextOwner;
      ids=nextIds;me=nextMe;owner=nextOwner;host=owner===me;
      if(reset){
        pending=null;hello=null;cancelled=false;seats={};revision=-1;epoch=null;ready=false;history.clear();
        if(host){epoch=makeToken();revision=0;ready=true;publish();}
        else if(owner)sync();
        else onStatus('El creador de la sesión ha salido. Reabre la app para volver a sentarte.');
      }
      if(host){
        let dirty=false;
        for(const [key,id] of Object.entries(seats))if(!ids.has(id)){delete seats[key];dirty=true;}
        for(const id of history.keys())if(!ids.has(id))history.delete(id);
        if(dirty){revision++;publish();}
      }
      changed();
    }
    function receive(from,data){
      if(!ids.has(from)||!data||data.app!=='el-salon'||data.version!==1)return;
      if(host && data.type==='SEAT_HELLO' && validToken(data.sync)){
        publish([from],data.sync);return;
      }
      if(host&&(data.type==='SEAT_REQUEST'||data.type==='SEAT_RELEASE')){operation(from,data);return;}
      if(host||from!==owner)return;
      if(data.type==='SEAT_STATE'){
        if(data.state?.catalog!==1){ready=false;onStatus('Actualiza la app: catálogo de asientos incompatible.');changed();return;}
        apply(data.state,data.sync);
      }else if(data.type==='SEAT_RESULT')resultReceived(data);
    }
    function tick(){
      if(pending&&now()-pending.at>=5000){pending=null;onStatus('Sin respuesta. Sincronizando asientos…');sync();}
      if(hello&&now()-lastHello>=5000){lastHello=now();onStatus('Sin respuesta del creador. Reintenta sincronizar o reabre la app.');emit('SEAT_HELLO',{catalog:1,sync:hello},[owner]);}
    }
    return {session,receive,tick,sync,view,seatOf,request:id=>operate('SEAT_REQUEST',id),release:()=>operate('SEAT_RELEASE'),
      cancel(){cancelled=true;if(seatOf(me)&&!pending&&ready){cancelled=false;operate('SEAT_RELEASE');}}};
  }
  const api=Object.freeze({catalog,byId,create});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.PubSeating=api;
})();
