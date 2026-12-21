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
  async function activity(client,id=client.id){return client.frame.evaluate(id=>pubAvatarActions.get(id),id);}
  async function open(client){await client.page.bringToFront();await client.frame.locator('#avatar-action-trigger').click();await client.frame.locator('#avatar-action-menu').waitFor({state:'visible'});}
  async function action(client,name){await open(client);await client.frame.locator(`[data-avatar-action="${name}"]`).click();await client.frame.locator('#avatar-action-menu').waitFor({state:'hidden'});}
  async function mark(client,id,attr,value){await until(()=>client.frame.evaluate(({id,attr,value})=>[...document.querySelectorAll('.avatar-label')].some(l=>l.querySelector('iframe')&&new URL(l.querySelector('iframe').src).searchParams.get('id')===id&&l.dataset[attr]===String(value)),{id,attr,value}),'remote visual '+attr);}
  async function bounds(client){assert(await client.frame.evaluate(()=>{const b=document.querySelector('#avatar-action-menu').getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight;}),'menu inside iframe');}
  try{
    const alice=await createClient('alice',true),bob=await createClient('bob');await ready(alice);await ready(bob);
    await until(async()=>envelopes.some(m=>m.from==='bob'&&m.data.type==='AVATAR_ACTION_STATE'),'action handshake');
    const pos=await ownPosition(alice);await open(alice);
    assert.equal(await alice.frame.locator('#avatar-action-menu button').count(),3);
    assert.deepEqual(await alice.frame.locator('#avatar-action-menu button').allTextContents(),['👋Saludar','💃Bailar','💤Ausente']);
    assert.deepEqual(await ownPosition(alice),pos,'opening does not move avatar');
    await bounds(alice);await alice.page.screenshot({path:'/tmp/f4t-actions-menu-desktop.png'});
    await alice.page.keyboard.press('Escape');assert(await alice.frame.locator('#avatar-action-menu').isHidden());
    assert.equal(await alice.frame.evaluate(()=>document.activeElement.id),'avatar-action-trigger');
    await alice.page.keyboard.press('Enter');await alice.frame.locator('#avatar-action-menu').waitFor({state:'visible'});
    await alice.page.keyboard.press('Tab');await alice.page.keyboard.press('Space');
    await until(async()=>(await activity(alice)).dancing,'keyboard starts dance');await mark(bob,'alice','dancing',true);
    const dancePos=await ownPosition(alice);await alice.page.waitForTimeout(300);assert.deepEqual(await ownPosition(alice),dancePos,'dance does not move coordinates');
    await action(alice,'away');await mark(bob,'alice','away',true);
    await action(alice,'wave');await mark(bob,'alice','waving',true);
    assert((await activity(alice)).away&&(await activity(alice)).dancing);
    const lastWave=envelopes.filter(m=>m.from==='alice'&&m.data.state?.wave).at(-1);
    await deliver(bob,{cmd:'MESSAGE',from:'alice',data:lastWave.data});
    await until(async()=>!(await activity(bob,'alice')).waving,'wave ends');
    await deliver(bob,{cmd:'MESSAGE',from:'alice',data:lastWave.data});assert(!(await activity(bob,'alice')).waving,'duplicate wave stays expired');
    const charlie=await createClient('charlie');await ready(charlie);await mark(charlie,'alice','away',true);await mark(charlie,'alice','dancing',true);assert(!(await activity(charlie,'alice')).waving,'late join does not replay wave');
    // Foreign bodies have no action menu; floor interaction remains available.
    await bob.page.bringToFront();
    const other=await bob.frame.evaluate(()=>{const l=[...document.querySelectorAll('.avatar-label')].find(l=>l.querySelector('iframe')&&new URL(l.querySelector('iframe').src).searchParams.get('id')==='alice');const b=document.querySelector('#room').getBoundingClientRect();return {x:parseFloat(l.style.left)*b.width/100,y:(parseFloat(l.style.top)*850/100+42)*b.height/850};});
    await bob.frame.locator('#room').click({position:other});assert(await bob.frame.locator('#avatar-action-menu').isHidden());
    console.log('OK parcial: menú, teclado, sincronización y entrada tardía');
    // Chat and appearance preserve active flags.
    await alice.page.bringToFront();await alice.frame.locator('#chat-input').fill('Bailando en F4T');await alice.frame.locator('#chat-send').click();await bob.frame.locator('.speech-bubble').getByText('Bailando en F4T').waitFor();
    await alice.frame.locator('#avatar-open').click();
    for(const [field,value] of Object.entries({outfit:'gothic-dress',glasses:'square',facialHair:'beard'}))await alice.frame.locator(`[data-avatar-field="${field}"][data-avatar-value="${value}"]`).click();
    await alice.frame.locator('#avatar-save').click();assert((await activity(alice)).dancing&&(await activity(alice)).away);
    const stored=await alice.frame.evaluate(()=>JSON.parse(localStorage.getItem('f4t-pub.avatar.v1')));assert(!('dancing' in stored)&&!('away' in stored));
    // A movement instruction cancels dance, but not explicit absence.
    await alice.frame.locator('#room').focus();await alice.page.keyboard.press('d');await mark(bob,'alice','dancing',false);assert((await activity(alice)).away);
    await action(alice,'dance');await alice.frame.locator('[data-seat="bar-1"]').click();
    await until(async()=>await seat(alice)==='bar-1','sit after dance');assert(!(await activity(alice)).dancing);
    const sitting=await ownPosition(alice),requestCount=envelopes.filter(m=>m.data.type==='SEAT_REQUEST').length;
    await open(alice);assert.deepEqual(await ownPosition(alice),sitting);await alice.page.keyboard.press('Escape');
    assert.equal(envelopes.filter(m=>m.data.type==='SEAT_REQUEST').length,requestCount,'opening while seated does not send seat request');
    await action(alice,'wave');assert.equal(await seat(alice),'bar-1');await mark(bob,'alice','waving',true);
    await action(alice,'dance');await until(async()=>!await seat(alice)&&(await activity(alice)).dancing,'dance after confirmed stand');
    // Delayed RELEASE acknowledgement: no premature dance, cancellation stays cancelled.
    await sit(bob,'bar-2');delayResults=true;await action(bob,'dance');
    await bob.page.waitForTimeout(200);assert(!(await activity(bob)).dancing);
    await bob.frame.locator('#avatar-open').click();await bob.frame.locator('#avatar-cancel').click();
    delayResults=false;for(const send of delayed.splice(0))await send();await bob.page.waitForTimeout(200);assert(!(await activity(bob)).dancing,'editor cancels pending dance');
    await sit(bob,'bar-3');delayResults=true;await action(bob,'dance');await bob.page.waitForTimeout(5300);
    assert(!(await activity(bob)).dancing,'timeout does not authorize dance');delayResults=false;for(const send of delayed.splice(0))await send();await bob.page.waitForTimeout(200);assert(!(await activity(bob)).dancing,'late ACK does not restart cancelled dance');
    console.log('OK parcial: asientos, liberación retrasada, cancelación y timeout');
    // Reduced motion replaces animations with static equivalents and updates live.
    await bob.page.emulateMedia({reducedMotion:'reduce'});await alice.page.bringToFront();await action(alice,'wave');
    await bob.frame.locator('.avatar-activity[aria-label*="Saludando"]').waitFor();await bob.frame.locator('.avatar-activity[aria-label*="Bailando"]').waitFor();
    await bob.page.screenshot({path:'/tmp/f4t-actions-reduced-motion.png'});
    await bob.page.emulateMedia({reducedMotion:'no-preference'});await until(()=>bob.frame.evaluate(()=>![...document.querySelectorAll('.avatar-activity')].some(el=>el.getAttribute('aria-label')?.includes('Bailando'))),'live reduced motion preference');
    // Revisions and malformed payloads cannot alter a participant's own state.
    const packet=envelopes.filter(m=>m.from==='alice'&&m.data.type==='AVATAR_ACTION_STATE'&&!m.data.sync).at(-1).data;
    for(const [from,state] of [['intruder',{...packet.state,away:false,revision:999}],['alice',{...packet.state,away:'bad',revision:999}],['alice',{...packet.state,away:false,revision:0}],['alice',{...packet.state,id:'bob',away:false,revision:999}]])await deliver(bob,{cmd:'MESSAGE',from,data:{...packet,state}});
    assert((await activity(bob,'alice')).away);
    // Native fullscreen closes the action panel on Escape before exiting fullscreen.
    await alice.page.bringToFront();await alice.frame.locator('#fullscreen-toggle').click();await alice.frame.locator('#pub-app[data-view-mode="native"]').waitFor();await open(alice);await bounds(alice);await alice.page.keyboard.press('Escape');
    assert.equal(await alice.frame.locator('#pub-app').getAttribute('data-view-mode'),'native');await alice.frame.locator('#fullscreen-toggle').click();
    // Mobile touch, resize while open and scroll keep all controls reachable.
    await alice.page.setViewportSize({width:390,height:844});
    await alice.frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const box=await alice.frame.locator('#avatar-action-trigger').boundingBox();await alice.page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await alice.frame.locator('#avatar-action-menu').waitFor({state:'visible'});await bounds(alice);await alice.page.screenshot({path:'/tmp/f4t-actions-menu-mobile.png'});
    await alice.page.setViewportSize({width:760,height:480});await alice.page.waitForTimeout(100);await bounds(alice);
    await alice.frame.evaluate(()=>document.querySelector('#pub-app').scrollTop=150);await alice.page.waitForTimeout(100);await bounds(alice);await alice.page.keyboard.press('Escape');
    console.log('OK parcial: movimiento reducido, fullscreen y móvil');
    // Exercise every world corner through actual movement, keeping absence explicit.
    await alice.page.setViewportSize({width:1280,height:950});
    for(const [x,y] of [[110,344],[1090,344],[1090,790],[110,790]]){
      await alice.page.bringToFront();await alice.frame.evaluate(({x,y})=>{const c=document.querySelector('#room'),b=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointerdown',{button:0,clientX:b.left+x/1200*b.width,clientY:b.top+y/850*b.height}));},{x,y});
      await until(()=>alice.frame.evaluate(({x,y})=>{const l=document.querySelector('.is-me');return Math.abs(parseFloat(l.style.left)-x/12)<.02&&Math.abs(parseFloat(l.style.top)-(y-76)/8.5)<.02;},{x,y}),'reach world corner');await open(alice);await bounds(alice);await alice.page.keyboard.press('Escape');
    }
    await action(alice,'away');assert(!(await activity(alice)).away,'absence toggles explicitly');
    // Recarga resets personal state and every peer sees the new instance.
    await action(alice,'away');alice.ready=false;await alice.page.reload();alice.frame=await(await alice.page.locator('#app').elementHandle()).contentFrame();await ready(alice);
    assert.deepEqual(await activity(alice),{dancing:false,away:false,waving:false});await mark(bob,'alice','away',false);
    alice.id='alice-next';await deliver(alice,{cmd:'ME',data:{id:alice.id,role:'OWNER'}});await roster();assert.deepEqual(await activity(alice),{dancing:false,away:false,waving:false});
    bob.ready=false;await roster();await until(()=>charlie.frame.evaluate(()=>pubAvatarActions.get('bob').away===false),'departed states cleared');
    alice.ready=false;await roster();await action(charlie,'away');assert((await activity(charlie)).away,'individual actions survive OWNER departure');await action(charlie,'dance');assert((await activity(charlie)).dancing,'free dancing does not need OWNER');
    const atlas=await charlie.frame.evaluate(()=>{
      const c=document.createElement('canvas');c.width=800;c.height=570;const ctx=c.getContext('2d');ctx.fillStyle='#160f20';ctx.fillRect(0,0,c.width,c.height);
      for(let row=0;row<3;row++)for(let col=0;col<4;col++){
        const avatar={x:0,y:0,direction:['down','up','left','right'][col],walking:false,seat:row===1?{type:'sofa'}:null,actions:{waving:row<2,dancing:row===2,away:true},appearance:{...PubAvatar.defaults,outfit:row===2?'gothic-dress':'tshirt',hair:['short','long','mohawk','long'][col],glasses:'square',facialHair:'beard'}};
        ctx.save();ctx.translate(col*200+100,row*190+155);ctx.scale(1.7,1.7);PubAvatar.draw(ctx,avatar,1000);ctx.restore();
        ctx.fillStyle='#f3c6df';ctx.font='12px sans-serif';ctx.fillText(['Saludo','Saludo sentado','Baile'][row]+' · '+avatar.direction,col*200+15,row*190+180);
      }return c.toDataURL().split(',')[1];
    });await fs.writeFile('/tmp/f4t-actions-catalog.png',Buffer.from(atlas,'base64'));
    assert.deepEqual(errors,[]);
    console.log('OK: 3 contextos, menú propio, tacto/teclado, gestos remotos, asientos y ACK tardío, chat/aspecto, movimiento reducido, bordes, fullscreen, recarga y salidas.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
