const assert=require('node:assert/strict');
const {create}=require('../avatar-actions.js');
let time=0,serial=0;const clients={},queue=[],log=[],status=[];
const roster=['a','b','c'].map((id,i)=>({id,role:i?'GUEST':'OWNER'}));
function client(id){const c=create({now:()=>time,makeToken:()=>`token-${++serial}`,onStatus:s=>status.push(s),send:(data,to)=>{log.push({from:id,data});for(const peer of to||Object.keys(clients))if(peer!==id)queue.push({from:id,to:peer,data});}});clients[id]=c;return c;}
function session(c,id,participants=roster){c.session({ready:true,me:{id},participants});}
function flush(){let guard=0;while(queue.length){assert(++guard<500);const p=queue.shift();clients[p.to]?.receive(p.from,p.data);}}
const a=client('a'),b=client('b');session(a,'a');session(b,'b');flush();
a.choose('wave');flush();assert(b.get('a').waving);const wave=log.at(-1);const count=log.length;
time=500;assert(!a.choose('wave'));assert.equal(log.length,count);assert(status.some(s=>s.includes('Espera')));
time=1500;a.choose('wave');flush();time=4000;assert(b.get('a').waving);b.receive('a',wave.data);time=4500;assert(!b.get('a').waving);
a.choose('dance');a.choose('away');flush();assert.deepEqual(b.get('a'),{waving:false,dancing:true,away:true});
const current=log.at(-1).data;
for(const state of [{...current.state,away:'yes'},{...current.state,id:'c',revision:999},{...current.state,revision:-1},{...current.state,revision:0}])b.receive('a',{...current,state});
b.receive('intruder',{...current,state:{...current.state,away:false,revision:999}});assert(b.get('a').away);
const c=client('c');session(c,'c');flush();assert.deepEqual(c.get('a'),b.get('a'));assert(!c.get('a').waving);
a.stopDance();flush();assert(!c.get('a').dancing&&c.get('a').away);
// An uncorrelated instance never replaces a live one; correlated restart resets flags.
b.receive('a',{...current,state:{...current.state,instance:'untrusted-instance',revision:500,away:false}});assert(b.get('a').away);flush();assert(b.get('a').away);
const old=log.filter(p=>p.from==='a'&&p.data.type==='AVATAR_ACTION_STATE').at(-1).data;
const restarted=client('a');session(restarted,'a');flush();assert.deepEqual(b.get('a'),{dancing:false,away:false,waving:false});b.receive('a',old);flush();assert(!b.get('a').away);
// No OWNER needed: independent participants can keep expressing themselves.
session(b,'b',roster.filter(p=>p.id!=='a'));session(c,'c',roster.filter(p=>p.id!=='a'));flush();b.choose('away');b.choose('dance');flush();assert(c.get('b').dancing&&c.get('b').away);assert(!b.get('a').away);
session(b,'b-next',[{id:'b-next'},{id:'c'}]);assert.deepEqual(b.get(),{dancing:false,away:false,waving:false});
// Handshake retries are bounded, even with no response.
const isolated=create({now:()=>time,makeToken:()=>`iso-${++serial}`,send:()=>serial++});session(isolated,'x',[{id:'y'}]);time+=2100;isolated.tick();time+=2100;isolated.tick();const limit=serial;time+=10000;isolated.tick();assert.equal(serial,limit);
const local=create({embedded:false,send:()=>{},now:()=>time});local.session({});assert(local.choose('wave'));local.choose('away');local.choose('dance');assert.deepEqual(local.get(),{waving:true,away:true,dancing:true});time+=3000;assert(!local.get().waving);
console.log('OK: duración, límite, estados independientes, validación, revisiones, entrada tardía, reinicio, limpieza, sin OWNER y reintentos acotados.');
