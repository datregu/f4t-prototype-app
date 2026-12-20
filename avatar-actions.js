(() => {
  'use strict';
  const WAVE_MS = 3000;
  const token = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const validToken = value => typeof value === 'string' && value.length > 0 && value.length <= 100;
  const empty = () => ({ dancing:false, away:false, waveUntil:0, lastWaveAt:-Infinity });

  function create({send, now=()=>performance.now(), makeToken=token, onStatus=()=>{}, embedded=true}) {
    let me=null, instance=makeToken(), revision=0, nonce=0, local=empty();
    const peers=new Map();
    const state = wave => ({instance,revision,dancing:local.dancing,away:local.away,...(wave?{wave}: {})});
    function emit(type,body,to){send({app:'el-salon',version:1,type,...body},to);}
    function publish(to,sync,wave){emit('AVATAR_ACTION_STATE',{state:state(wave),...(sync?{sync}: {})},to);}
    function hello(id){
      const peer=peers.get(id);if(!peer||peer.pending)return;
      peer.pending={sync:`${instance}-${++nonce}`,at:now(),attempts:1};
      emit('AVATAR_ACTION_HELLO',{sync:peer.pending.sync},[id]);
    }
    function valid(s){
      if(!s||typeof s!=='object'||Array.isArray(s)||!validToken(s.instance)
        ||!Number.isSafeInteger(s.revision)||s.revision<0||typeof s.dancing!=='boolean'||typeof s.away!=='boolean'
        ||Object.keys(s).some(k=>!['instance','revision','dancing','away','wave'].includes(k)))return false;
      return !Object.hasOwn(s,'wave') || Boolean(s.wave && typeof s.wave==='object'
        && Object.keys(s.wave).length===2 && validToken(s.wave.id) && s.wave.duration===WAVE_MS);
    }
    function waveReceived(peer,s,at=now()){
      if(!s.wave||peer.waveId===s.wave.id||now()-at>=WAVE_MS||now()-peer.lastWaveAt<1000)return;
      peer.waveId=s.wave.id;peer.lastWaveAt=now();peer.waveUntil=at+WAVE_MS;
    }
    function receive(from,data){
      const peer=peers.get(from);
      if(!peer||!data||data.app!=='el-salon'||data.version!==1)return;
      if(data.type==='AVATAR_ACTION_HELLO'&&validToken(data.sync)){
        publish([from],data.sync);if(!peer.instance)hello(from);return;
      }
      if(data.type!=='AVATAR_ACTION_STATE'||!valid(data.state))return;
      const s=data.state;
      if(peer.retired.has(s.instance))return;
      const matched=Boolean(peer.pending && data.sync===peer.pending.sync);
      if(peer.instance!==s.instance){
        if(!matched){
          if(!peer.queued || peer.queued.state.instance!==s.instance || peer.queued.state.revision<s.revision)peer.queued={state:s,at:now()};
          hello(from);return;
        }
        if(peer.instance){peer.retired.add(peer.instance);if(peer.retired.size>8)peer.retired.delete(peer.retired.values().next().value);}
        Object.assign(peer,empty(),{instance:s.instance,revision:-1,waveId:null});
      }
      if(s.revision<peer.revision)return;
      if(s.revision===peer.revision && (s.dancing!==peer.dancing||s.away!==peer.away))return;
      const newer=s.revision>peer.revision;
      Object.assign(peer,{revision:s.revision,dancing:s.dancing,away:s.away});
      if(newer && !data.sync)waveReceived(peer,s);
      if(matched){
        peer.pending=null;
        const queued=peer.queued;peer.queued=null;
        if(queued?.state.instance===peer.instance && queued.state.revision===s.revision)waveReceived(peer,queued.state,queued.at);
      }
    }
    function session(session){
      if(embedded&&(!session.ready||!session.me))return;
      const next=embedded?session.me.id:'local';
      const changed=next!==me;
      if(changed){me=next;instance=makeToken();revision=0;local=empty();peers.clear();}
      const wanted=new Set(embedded?session.participants.map(p=>p.id):[]);wanted.delete(me);
      for(const id of peers.keys())if(!wanted.has(id))peers.delete(id);
      for(const id of wanted)if(!peers.has(id)){
        peers.set(id,{...empty(),instance:null,revision:-1,retired:new Set(),pending:null,queued:null,waveId:null});hello(id);
      }
      if(changed)publish();
    }
    function choose(action){
      if(!me)return false;
      let wave;
      if(action==='wave'){
        if(now()-local.lastWaveAt<1000){onStatus('Espera un segundo antes de volver a saludar.');return false;}
        local.lastWaveAt=now();local.waveUntil=now()+WAVE_MS;wave={id:makeToken(),duration:WAVE_MS};
      }else if(action==='dance')local.dancing=!local.dancing;
      else if(action==='away')local.away=!local.away;
      else return false;
      revision++;publish(undefined,undefined,wave);
      onStatus(action==='wave'?'Has saludado.':action==='dance'?(local.dancing?'Estás bailando.':'Has dejado de bailar.'):(local.away?'Estado ausente activado.':'Has vuelto.'));
      return true;
    }
    function get(id=me){
      const s=id===me?local:peers.get(id);
      return {dancing:Boolean(s?.dancing),away:Boolean(s?.away),waving:Boolean(s&&s.waveUntil>now())};
    }
    function tick(){
      for(const [id,p] of peers)if(p.pending&&now()-p.pending.at>=2000&&p.pending.attempts<3){
        p.pending.at=now();p.pending.attempts++;emit('AVATAR_ACTION_HELLO',{sync:p.pending.sync},[id]);
      }
    }
    return {session,receive,get,choose,tick,
      stopDance(){if(local.dancing)choose('dance');},
      sync(id){if(peers.has(id)){const p=peers.get(id);if(p.pending?.attempts>=3)p.pending=null;hello(id);}},
    };
  }
  const api=Object.freeze({create,WAVE_MS});
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else window.PubAvatarActions=api;
})();
