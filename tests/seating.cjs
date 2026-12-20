const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const origin='http://127.0.0.1:8000';
const appUrl=`${origin}/f4t-prototype-app/bar/index.html`;
const host='https://www.free4talk.com/appearance-test';
const assets=['bar/index.html','avatar-actions.js','seating.js','app.js','avatar.js','appearance.js','free4talk.js','jukebox.js','fullscreen.js','style.css','icon.png'];
const fixture=`<!doctype html><meta charset="utf-8"><style>body{margin:0}iframe{display:block;width:100vw;height:100vh;border:0}</style>
<iframe id="app" sandbox="allow-scripts allow-same-origin" allow="fullscreen" allowfullscreen src="${appUrl}"></iframe><script>
const frame=document.getElementById('app');
window.deliver=data=>frame.contentWindow.postMessage(data,'${origin}');
addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!=='${origin}')return;
 if(e.data.cmd==='READY')window.clientReady();
 if(e.data.cmd==='MESSAGE')window.clientMessage(e.data);
});</script>`;

async function until(check,message){
  for(let i=0;i<240;i++){if(await check())return;await new Promise(r=>setTimeout(r,50));}
  assert.fail(message);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true});
  const clients=[];
  const errors=[];
  const delayed=[];let delayResults=false;
  const envelopes=[];
  async function route(route){
    const url=new URL(route.request().url());
    if(url.href===host)return route.fulfill({contentType:'text/html',body:fixture});
    if(url.origin==='https://www.free4talk.com'&&url.pathname==='/external-app-client.html')return route.fulfill({contentType:'text/html',body:'<html style="background:transparent"><meta charset="utf-8"><body style="background:transparent;color:#eedcf6;margin:0;text-align:center;font:12px/22px sans-serif">Participante</body></html>'});
    if(url.origin===origin){
      const name=url.pathname.replace('/f4t-prototype-app/','');
      if(!assets.includes(name))return route.abort();
      const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
      return route.fulfill({contentType:types[path.extname(name)],body:await fs.readFile(path.join(root,name))});
    }
    return route.abort();
  }
  async function deliver(client,data){
    await client.page.evaluate(data=>window.deliver(data),data);
  }
  async function roster(){
    const participants=clients.filter(c=>c.ready).map(c=>({id:c.id,role:c.owner?'OWNER':'GUEST'}));
    for(const client of clients.filter(c=>c.ready))await deliver(client,{cmd:'PARTICIPANT_LIST',data:participants});
  }
  async function createClient(id,owner=false){
    const context=await browser.newContext({viewport:{width:1280,height:950},hasTouch:true});
    await context.route('**/*',route);
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    const client={id,owner,context,page,ready:false,frame:null};clients.push(client);
    await page.exposeFunction('clientReady',async()=>{
      client.ready=true;
      await deliver(client,{cmd:'ME',data:{id:client.id,role:client.owner?'OWNER':'GUEST'}});
      await roster();
      await deliver(client,{cmd:'DISPLAY_MODE',data:'NORMAL'});
      await deliver(client,{cmd:'READY'});
    });
    await page.exposeFunction('clientMessage',async message=>{
      envelopes.push({from:client.id,...message});
      for(const to of message.to.split('|')){
        const receiver=clients.find(c=>c.ready&&c.id===to);
        if(receiver){const packet={cmd:'MESSAGE',from:client.id,data:message.data};if(delayResults&&message.data.type==='SEAT_RESULT')delayed.push(()=>deliver(receiver,packet));else await deliver(receiver,packet);}
      }
    });
    await page.goto(host);
    client.frame=await(await page.locator('#app').elementHandle()).contentFrame();
    await client.frame.locator('#pub-app[data-view-mode="frame"]').waitFor();
    await until(()=>client.frame.evaluate(()=>window.F4T.state.ready),'F4T initialized');
    return client;
  }
  async function seat(client){return client.frame.evaluate(()=>pubSeating.seatOf(F4T.state.me.id)?.id||null);}
  async function ready(client){await until(()=>client.frame.evaluate(()=>pubSeating.view().ready),'seating ready');}
  async function sit(client,id){await client.page.bringToFront();await client.frame.locator(`[data-seat="${id}"]`).click();await until(async()=>await seat(client)===id,'avatar seated '+id);await until(()=>client.frame.evaluate(id=>{const s=PubSeating.byId(id),l=document.querySelector('.is-me');return l.classList.contains('is-seated')&&Math.abs(parseFloat(l.style.left)-s.x/12)<.001&&Math.abs(parseFloat(l.style.top)-(s.y-76-(s.type==='sofa'?3:0))/8.5)<.001;},id),'seated render anchor');await client.frame.locator('#stand-up').waitFor({state:'visible'});}
  async function stand(client){await client.page.bringToFront();await client.frame.locator('#stand-up').click();await until(async()=>!await seat(client),'stood up');}
  async function ownPosition(client){return client.frame.locator('.is-me').evaluate(el=>[el.style.left,el.style.top]);}
  try{
    const alice=await createClient('alice',true),bob=await createClient('bob');
    await ready(alice);await ready(bob);
    // Walk visibly before any reservation and cancel by opening the editor.
    await bob.page.bringToFront();await bob.frame.locator('[data-seat="bar-1"]').click();
    assert.equal(await seat(bob),null);
    assert.equal(await bob.frame.evaluate(()=>pubSeating.view().pending),null);
    await bob.frame.locator('#avatar-open').click();await bob.frame.locator('#avatar-cancel').click();
    await bob.page.waitForTimeout(500);assert.equal(await seat(bob),null);
    await sit(alice,'bar-1');
    await until(()=>bob.frame.evaluate(()=>pubSeating.seatOf('alice')?.id==='bar-1'),'remote occupancy');
    const seatedPos=await ownPosition(alice);
    await deliver(bob,{cmd:'MESSAGE',from:'alice',data:{app:'el-salon',version:1,type:'POSITION',x:900,y:700,direction:'left',walking:true}});
    await bob.page.waitForTimeout(150);
    const remotePos=await bob.frame.locator('.avatar-label:not(.is-me)').evaluate(el=>[el.style.left,el.style.top]);
    assert.deepEqual(remotePos,seatedPos,'late POSITION cannot move a seat');
    await bob.frame.locator('[data-seat="bar-1"]').click({force:true});assert.equal(await seat(bob),null);
    assert.match(await bob.frame.locator('#seat-status').textContent(),/ocupada/);
    // Names, bubbles and cosmetic editing while seated.
    await alice.page.bringToFront();await alice.frame.locator('#chat-input').fill('Hola desde la barra');await alice.frame.locator('#chat-send').click();
    await bob.frame.locator('.speech-bubble').getByText('Hola desde la barra').waitFor();
    await alice.frame.locator('#avatar-open').click();await alice.frame.locator('[data-avatar-field="outfit"][data-avatar-value="gothic-dress"]').click();await alice.frame.locator('#avatar-save').click();
    assert.equal(await seat(alice),'bar-1');assert.deepEqual(await ownPosition(alice),seatedPos);
    await alice.frame.locator('#avatar-open').click();await alice.frame.locator('#avatar-cancel').click();assert.equal(await seat(alice),'bar-1');
    assert(!await alice.frame.evaluate(()=>localStorage.getItem('f4t-pub.avatar.v1').includes('seat')));
    const charlie=await createClient('charlie');await ready(charlie);assert.equal(await charlie.frame.evaluate(()=>pubSeating.seatOf('alice').id),'bar-1');
    // Keyboard activation and release, then floor/touch movement and reset.
    await stand(alice);await alice.frame.locator('[data-seat="sofa-right-2"]').focus();await alice.page.keyboard.press('Enter');
    await until(async()=>await seat(alice)==='sofa-right-2','keyboard seats');
    await alice.frame.locator('#room').focus();await alice.page.keyboard.down('s');await alice.page.waitForTimeout(400);await alice.page.keyboard.up('s');
    await until(async()=>!await seat(alice),'keyboard stands');
    await sit(alice,'sofa-left-1');
    await alice.frame.locator('#room').click({position:{x:200,y:300}});await until(async()=>!await seat(alice),'floor click stands');
    await sit(alice,'bar-2');await alice.frame.locator('#reset').click();await until(async()=>!await seat(alice),'reset stands');
    // A held key released before the delayed ACK must not stick.
    await sit(bob,'bar-3');delayResults=true;
    await bob.frame.locator('#room').focus();await bob.page.keyboard.press('s');
    await bob.page.waitForTimeout(200);delayResults=false;for(const send of delayed.splice(0))await send();
    await until(async()=>!await seat(bob),'delayed release');const stop=await ownPosition(bob);await bob.page.waitForTimeout(300);assert.deepEqual(await ownPosition(bob),stop);
    // Real transport competition: one winner with both clients at the access point.
    await Promise.all([alice.frame.evaluate(()=>pubSeating.request('bar-4')),bob.frame.evaluate(()=>pubSeating.request('bar-4'))]);
    await until(async()=>!await alice.frame.evaluate(()=>pubSeating.view().pending)&&!await bob.frame.evaluate(()=>pubSeating.view().pending),'race complete');
    const map=await alice.frame.evaluate(()=>pubSeating.view().seats);assert.equal(Object.keys(map).length,1);assert(map['bar-4']);
    assert.deepEqual(await bob.frame.evaluate(()=>pubSeating.view().seats),map);assert.deepEqual(await charlie.frame.evaluate(()=>pubSeating.view().seats),map);
    if(await seat(alice))await stand(alice);if(await seat(bob))await stand(bob);
    // Reload restores live session occupancy without storing posture.
    await sit(bob,'sofa-left-2');bob.ready=false;await bob.page.reload();bob.frame=await(await bob.page.locator('#app').elementHandle()).contentFrame();await ready(bob);assert.equal(await seat(bob),'sofa-left-2');
    // Cancellation after a request, with the result held by the transport.
    await stand(bob);delayResults=true;await bob.frame.evaluate(()=>{pubSeating.request('bar-2');pubSeating.cancel();});
    await bob.page.waitForTimeout(150);delayResults=false;for(const send of delayed.splice(0))await send();
    await until(async()=>!await seat(bob)&&!await bob.frame.evaluate(()=>pubSeating.view().pending),'cancelled seat released');
    // Responsive geometry and genuine native fullscreen.
    await alice.page.bringToFront();await alice.frame.locator('#fullscreen-toggle').click();await alice.frame.locator('#pub-app[data-view-mode="native"]').waitFor();
    await sit(alice,'sofa-right-1');await alice.page.screenshot({path:'/tmp/f4t-seating-fullscreen.png'});await stand(alice);await alice.frame.locator('#fullscreen-toggle').click();
    await alice.page.setViewportSize({width:390,height:844});
    const touchBox=await alice.frame.locator('[data-seat="bar-1"]').boundingBox();await alice.page.touchscreen.tap(touchBox.x+touchBox.width/2,touchBox.y+touchBox.height/2);await until(async()=>await seat(alice)==='bar-1','mobile seat');
    const geometry=await alice.frame.evaluate(()=>{const a=document.querySelector('[data-seat="bar-1"]').getBoundingClientRect(),b=document.querySelector('#room').getBoundingClientRect();return {x:(a.x+a.width/2-b.x)/b.width,y:(a.y+a.height/2-b.y)/b.height};});
    assert(Math.abs(geometry.x-181/1200)<.002);assert(Math.abs(geometry.y-295/850)<.002);
    await alice.page.screenshot({path:'/tmp/f4t-seating-mobile.png'});await stand(alice);
    // Every cosmetic option uses the seated renderer; atlas for visual inspection.
    const atlas=await alice.frame.evaluate(()=>{const c=document.createElement('canvas');c.width=960;c.height=720;const x=c.getContext('2d');x.fillStyle='#160f20';x.fillRect(0,0,c.width,c.height);
      let i=0;for(const field of ['hair','shirt','skin','outfit','shoes','glasses','facialHair'])for(const option of PubAvatar.options[field]){
        const col=i%8,row=Math.floor(i/8);x.save();x.translate(col*120+60,row*150+120);x.scale(1.5,1.5);PubAvatar.draw(x,{x:0,y:0,direction:'down',walking:true,step:1,seat:{type:row%2?'sofa':'stool'},appearance:{...PubAvatar.defaults,[field]:option.id}},0);x.restore();x.fillStyle='#f3c6df';x.font='10px sans-serif';x.fillText(field+':'+option.id,col*120+2,row*150+140);i++;}return c.toDataURL().split(',')[1];});
    await fs.writeFile('/tmp/f4t-seating-catalog.png',Buffer.from(atlas,'base64'));
    await alice.page.setViewportSize({width:1280,height:950});
    // Fill all eight seats through the authority, with labels and bubbles beside each other.
    const extra=Array.from({length:5},(_,i)=>({id:'extra-'+i,role:'GUEST'}));
    const crowd=[...clients.map(c=>({id:c.id,role:c.owner?'OWNER':'GUEST'})),...extra];
    for(const c of clients)await deliver(c,{cmd:'PARTICIPANT_LIST',data:crowd});
    await Promise.all(clients.map((c,i)=>c.frame.evaluate(i=>pubSeating.request(PubSeating.catalog[i].id),i)));
    for(let i=0;i<extra.length;i++)await deliver(alice,{cmd:'MESSAGE',from:extra[i].id,data:{app:'el-salon',version:1,type:'SEAT_REQUEST',op:'crowd-'+i,epoch:await alice.frame.evaluate(()=>pubSeating.view().epoch),seatId:['bar-4','sofa-left-1','sofa-left-2','sofa-right-1','sofa-right-2'][i]}});
    await until(()=>alice.frame.evaluate(()=>Object.keys(pubSeating.view().seats).length===8),'eight seats full');
    for(const other of crowd.filter(p=>p.id!=='alice'))await deliver(alice,{cmd:'MESSAGE',from:other.id,data:{app:'el-salon',version:1,type:'CHAT',text:'Hola, ¿qué tal?'}});
    await alice.page.waitForTimeout(200);await alice.page.screenshot({path:'/tmp/f4t-seating-crowd.png'});
    await alice.page.setViewportSize({width:390,height:844});await alice.page.waitForTimeout(200);
    assert(await alice.frame.evaluate(()=>{const stage=document.querySelector('#room').getBoundingClientRect();return [...document.querySelectorAll('.is-seated .speech-bubble')].every(el=>{const b=el.getBoundingClientRect();return b.top>=stage.top&&b.bottom<=stage.bottom&&b.left>=stage.left&&b.right<=stage.right;});}),'mobile seated bubbles stay inside room');
    await alice.page.screenshot({path:'/tmp/f4t-seating-crowd-mobile.png'});
    await alice.page.setViewportSize({width:1280,height:950});
    await roster();await stand(alice);await stand(bob);await stand(charlie);
    // Departure frees seat, OWNER departure keeps floor usable.
    await sit(bob,'bar-1');bob.ready=false;await roster();await until(()=>alice.frame.evaluate(()=>!pubSeating.seatOf('bob')),'departed seat freed');
    await sit(charlie,'sofa-right-1');alice.ready=false;await roster();assert.equal(await seat(charlie),null);assert.equal(await charlie.frame.evaluate(()=>pubSeating.view().ready),false);
    assert.match(await charlie.frame.locator('#seat-status').textContent(),/creador/);
    assert.deepEqual(errors,[]);
    console.log('OK: 3 navegadores, aproximación, cancelación, exclusividad, postura, aspecto, chat, teclado, recarga, mensajes retrasados, móvil, fullscreen y salidas.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
