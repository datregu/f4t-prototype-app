const assert=require('node:assert/strict');
const {catalog,create}=require('../seating.js');
assert.equal(catalog.length,8);assert.equal(new Set(catalog.map(s=>s.id)).size,8);
for(const s of catalog){assert(s.left>=0&&s.left+s.width<=1200&&s.top>=0&&s.top+s.height<=850);assert(s.access.x>=110&&s.access.x<=1090&&s.access.y>=344&&s.access.y<=790);}
let time=0,serial=0;const clients={},queue=[],notes=[];
const roster=['a','b','c'].map((id,i)=>({id,role:i?'GUEST':'OWNER'}));
function client(id){const c=create({now:()=>time,makeToken:()=>`token-${++serial}`,send:(data,to)=>{for(const peer of to||Object.keys(clients))if(peer!==id)queue.push({from:id,to:peer,data});},onStatus:t=>notes.push(t)});clients[id]=c;return c;}
function flush(){let guard=0;while(queue.length){assert(++guard<1000);const e=queue.shift();clients[e.to]?.receive(e.from,e.data);}}
function session(c,id,participants=roster){c.session({ready:true,me:{id,role:id==='a'?'OWNER':'GUEST'},participants});}
const a=client('a'),b=client('b');session(a,'a');session(b,'b');flush();assert(b.view().ready);
a.request('bar-1');flush();assert.equal(b.seatOf('a').id,'bar-1');
b.request('bar-1');flush();assert(!b.seatOf('b'));assert(notes.includes('Esta plaza está ocupada.'));
a.release();flush();a.request('bar-2');b.request('bar-2');flush();assert.equal(Object.keys(a.view().seats).length,1);assert.equal(a.seatOf('a').id,'bar-2');
a.request('bar-3');flush();assert.equal(Object.keys(a.view().seats).length,1);
const c=client('c');session(c,'c');flush();assert.deepEqual(c.view().seats,a.view().seats);
const valid=a.view();
for(const state of [{...valid,revision:0,seats:{}},{...valid,revision:99,seats:{bad:'b'}},{...valid,revision:99,seats:{'bar-1':'b','bar-2':'b'}},{...valid,revision:99,seats:{'bar-1':'intruder'}}]){b.receive('a',{app:'el-salon',version:1,type:'SEAT_STATE',state});assert.deepEqual(b.view().seats,valid.seats);}
b.receive('c',{app:'el-salon',version:1,type:'SEAT_STATE',state:{...valid,revision:100,seats:{}}});assert.deepEqual(b.view().seats,valid.seats);
// Duplicate operations are idempotent, including after the occupant stands.
a.release();flush();b.request('bar-1');const req=queue.find(e=>e.data.type==='SEAT_REQUEST');flush();b.release();flush();a.receive('b',req.data);flush();assert(!a.seatOf('b'));
// Cancel while request in flight releases after confirmation.
b.request('bar-3');b.cancel();flush();assert(!a.seatOf('b'));assert(!b.seatOf('b'));
// Timeout freezes requests and resynchronizes rather than inventing a seat.
b.request('bar-4');time+=5001;b.tick();assert(!b.view().ready);assert(!b.request('bar-1'));flush();assert.equal(b.seatOf('b').id,'bar-4');
b.release();flush();b.request('bar-3');time+=5001;b.tick();b.cancel();flush();assert(!a.seatOf('b'));assert(!b.seatOf('b'));
// Free departure, clean identity and clear all poses when OWNER leaves.
session(a,'a',roster.filter(p=>p.id!=='b'));flush();assert(!a.seatOf('b'));
session(c,'c',roster.filter(p=>p.id!=='a'));assert(!c.view().ready);assert.deepEqual(c.view().seats,{});
// Authority restart uses fresh epoch accepted only through a correlated hello.
delete clients.a;const replacement=client('a');session(replacement,'a');flush();assert.equal(b.view().epoch,replacement.view().epoch);assert.deepEqual(b.view().seats,{});
b.receive('a',{app:'el-salon',version:1,type:'SEAT_STATE',state:{...replacement.view(),catalog:2}});assert(!b.view().ready);
session(b,'new-b',[{id:'a',role:'OWNER'},{id:'new-b',role:'GUEST'}]);flush();assert.equal(b.view().me,'new-b');
const local=create({embedded:false,send:()=>{}});local.session({});local.request('bar-1');assert.equal(local.seatOf('local').id,'bar-1');local.release();assert(!local.seatOf('local'));
console.log('OK: catálogo, exclusividad, concurrencia, idempotencia, autoridad, snapshots, timeout, cancelación, salidas y reinicio.');
