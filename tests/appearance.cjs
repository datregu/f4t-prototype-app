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
  for(let i=0;i<100;i++){if(await check())return;await new Promise(r=>setTimeout(r,50));}
  assert.fail(message);
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true});
  const clients=[];
  const errors=[];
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
    const context=await browser.newContext({viewport:{width:1280,height:950}});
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
        if(receiver)await deliver(receiver,{cmd:'MESSAGE',from:client.id,data:message.data});
      }
    });
    await page.goto(host);
    client.frame=await(await page.locator('#app').elementHandle()).contentFrame();
    await client.frame.locator('#pub-app[data-view-mode="frame"]').waitFor();
    await until(()=>client.frame.evaluate(()=>window.F4T.state.ready),'F4T initialized');
    return client;
  }
  async function choose(client,field,value){await client.frame.locator(`[data-avatar-field="${field}"][data-avatar-value="${value}"]`).click();}
  async function current(client){return client.frame.evaluate(()=>({...window.AvatarAppearance.current}));}
  async function cheek(client,id){
    await client.page.bringToFront();
    return client.frame.evaluate(id=>{
      const label=[...document.querySelectorAll('.avatar-label')].find(el=>{
        const frame=el.querySelector('iframe');return frame&&new URL(frame.src).searchParams.get('id')===id;
      });
      if(!label)return null;
      const canvas=document.querySelector('#room');
      const x=parseFloat(label.style.left)/100*canvas.width;
      const y=parseFloat(label.style.top)/100*canvas.height+76;
      return [...canvas.getContext('2d').getImageData(Math.round(x)-4,Math.round(y)-42,1,1).data].slice(0,3).join(',');
    },id);
  }
  try{
    const alice=await createClient('alice',true);
    const bob=await createClient('bob');
    const original=await current(alice);
    const bobOriginal=await current(bob);
    await alice.page.bringToFront();
    await alice.frame.locator('#avatar-open').click();
    await alice.frame.locator('#avatar-editor[open]').waitFor();
    assert.equal(await alice.frame.locator('[data-avatar-options="hair"] button').count(),3);
    assert.equal(await alice.frame.locator('[data-avatar-options="shirt"] button').count(),3);
    assert.equal(await alice.frame.locator('[data-avatar-options="skin"] button').count(),6);
    await choose(alice,'hair','long');
    await choose(alice,'skin','deep');
    assert.deepEqual(await current(alice),original,'draft does not change player');
    const position=await alice.frame.locator('.is-me').evaluate(el=>[el.style.left,el.style.top]);
    await alice.page.keyboard.down('d');await alice.page.waitForTimeout(300);await alice.page.keyboard.up('d');
    assert.deepEqual(await alice.frame.locator('.is-me').evaluate(el=>[el.style.left,el.style.top]),position,'editor blocks movement');
    await alice.frame.locator('#avatar-cancel').click();
    assert.deepEqual(await current(alice),original,'cancel keeps original');
    assert.equal(await alice.frame.evaluate(()=>localStorage.getItem('f4t-pub.avatar.v1')),null);

    await alice.frame.locator('#avatar-open').click();
    for(const [field,value] of Object.entries({hair:'long',hairColor:'violet',skin:'deep',shirt:'neon',shirtColor:'cyan',outfit:'gothic-dress',shoes:'neon',glasses:'thick',facialHair:'goatee'}))await choose(alice,field,value);
    assert.equal(await alice.frame.locator('#avatar-shirt-fields').isVisible(),false);
    await alice.frame.locator('[data-preview-direction="up"]').click();
    await alice.frame.locator('#avatar-walk').check();
    await alice.page.screenshot({path:'/tmp/f4t-avatar-editor-desktop.png'});
    await alice.frame.locator('[data-preview-direction="down"]').click();
    await alice.frame.locator('#avatar-save').click();
    await alice.frame.locator('#avatar-editor').waitFor({state:'hidden'});
    const saved=await current(alice);
    assert.deepEqual(await alice.frame.locator('.is-me').evaluate(el=>[el.style.left,el.style.top]),position,'saving does not move avatar');
    assert.equal(saved.glasses,'thick');assert.equal(saved.outfit,'gothic-dress');assert.equal(saved.hair,'long');assert.equal(saved.facialHair,'goatee');
    assert.deepEqual(await alice.frame.evaluate(()=>JSON.parse(localStorage.getItem('f4t-pub.avatar.v1'))),saved);
    assert.deepEqual(await current(bob),bobOriginal,'other browser appearance unchanged');
    await until(async()=>await cheek(bob,'alice')==='102,69,54','remote drawing uses selected skin');
    assert(envelopes.some(m=>m.from==='alice'&&m.data.type==='APPEARANCE'&&m.data.appearance.outfit==='gothic-dress'));

    // Export only cosmetic choices, then import into a different browser context.
    await alice.page.bringToFront();await alice.frame.locator('#avatar-open').click();
    await alice.frame.locator('.avatar-transfer summary').click();
    await alice.frame.locator('#avatar-export').click();
    const code=await alice.frame.locator('#avatar-code').inputValue();assert(code.startsWith('F4TPUB1:'));
    await alice.frame.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject(new Error('Denied'))}}));
    await alice.frame.locator('#avatar-copy').click();
    await alice.frame.locator('#avatar-status').getByText(/Código seleccionado/).waitFor();
    assert.equal(await alice.frame.locator('#avatar-code').evaluate(el=>el.selectionEnd-el.selectionStart),code.length,'manual copy fallback selects full code');
    await alice.frame.locator('#avatar-cancel').click();
    await bob.page.bringToFront();await bob.frame.locator('#avatar-open').click();
    await bob.frame.locator('.avatar-transfer summary').click();
    await bob.frame.locator('#avatar-code').fill('F4TPUB1:invalid');await bob.frame.locator('#avatar-import').click();
    await bob.frame.locator('#avatar-status').getByText(/no contiene un aspecto compatible/).waitFor();
    assert.deepEqual(await current(bob),bobOriginal);
    await bob.frame.locator('#avatar-code').fill(code);await bob.frame.locator('#avatar-import').click();
    assert.deepEqual(await current(bob),bobOriginal,'import remains a preview');
    await bob.frame.locator('#avatar-save').click();assert.deepEqual(await current(bob),saved);

    // An invalid update or an unknown sender cannot replace a visible avatar.
    await deliver(bob,{cmd:'MESSAGE',from:'alice',data:{app:'el-salon',version:1,type:'APPEARANCE',appearance:{...saved,skin:'<script>'}}});
    await deliver(bob,{cmd:'MESSAGE',from:'intruder',data:{app:'el-salon',version:1,type:'APPEARANCE',appearance:original}});
    assert.equal(await cheek(bob,'alice'),'102,69,54');

    // Room-scoped IDs may change; only cosmetic data is persisted.
    alice.id='alice-next';
    await deliver(alice,{cmd:'ME',data:{id:alice.id,role:'OWNER'}});await roster();
    assert.deepEqual(await current(alice),saved);
    alice.ready=false;await alice.page.reload();
    alice.frame=await(await alice.page.locator('#app').elementHandle()).contentFrame();
    await until(()=>alice.frame.evaluate(()=>window.F4T.state.ready),'reloaded session ready');
    assert.deepEqual(await current(alice),saved,'reload restores cosmetic choices');
    const stored=await alice.frame.evaluate(()=>localStorage.getItem('f4t-pub.avatar.v1'));
    assert(!stored.includes('alice')&&!stored.includes('roomId')&&!stored.includes('name'));
    const charlie=await createClient('charlie');
    await until(async()=>await cheek(charlie,alice.id)==='102,69,54','late join gets appearance');

    // The topmost dialog receives Escape before the pub exits fullscreen.
    await alice.page.bringToFront();await alice.frame.locator('#fullscreen-toggle').click();
    await alice.frame.locator('#pub-app[data-view-mode="native"]').waitFor();
    await alice.frame.locator('#avatar-open').click();await choose(alice,'hair','mohawk');
    await alice.page.keyboard.press('Escape');
    await alice.frame.locator('#avatar-editor').waitFor({state:'hidden'});
    assert.deepEqual(await current(alice),saved);
    assert.equal(await alice.frame.locator('#pub-app').getAttribute('data-view-mode'),'native','Escape closes editor first');
    await alice.frame.locator('#fullscreen-toggle').click();

    // Exercise every hairstyle/outfit/direction through the same renderer and export a visual atlas.
    const atlas=await alice.frame.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=900;canvas.height=600;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#160f20';ctx.fillRect(0,0,900,600);
      const variants=[
        {hair:'short',shirt:'plain',skin:'porcelain',glasses:'square',facialHair:'beard'},
        {hair:'long',shirt:'striped',skin:'warm',hairColor:'copper',shoes:'black',facialHair:'goatee'},
        {hair:'mohawk',shirt:'neon',skin:'deep',hairColor:'violet',shoes:'neon',glasses:'round'},
        {hair:'long',outfit:'gothic-dress',hairColor:'white',skin:'sand',glasses:'square'},
      ];
      for(let row=0;row<variants.length;row++)for(let col=0;col<4;col++){
        ctx.save();ctx.translate(100+col*225,130+row*145);ctx.scale(1.7,1.7);
        PubAvatar.draw(ctx,{x:0,y:0,direction:['down','up','left','right'][col],walking:row%2===1,step:1,appearance:{...PubAvatar.defaults,...variants[row]}},0);
        ctx.restore();
      }
      return canvas.toDataURL('image/png').split(',')[1];
    });
    await fs.writeFile('/tmp/f4t-avatar-catalog.png',Buffer.from(atlas,'base64'));

    // Mobile editor remains within the viewport and all options remain reachable.
    await alice.page.setViewportSize({width:390,height:844});
    await alice.frame.locator('#avatar-open').click();
    await choose(alice,'outfit','tshirt');await choose(alice,'hair','mohawk');
    await alice.page.screenshot({path:'/tmp/f4t-avatar-editor-mobile.png'});
    const box=await alice.frame.locator('#avatar-editor').boundingBox();
    assert(box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844);
    await alice.frame.locator('#avatar-close').click();assert.deepEqual(await current(alice),saved);

    // Recover from corruption and blocked writes in an isolated standalone browser.
    const broken=await browser.newContext();await broken.route('**/*',route);
    const single=await broken.newPage();single.on('pageerror',error=>errors.push(error.message));
    await single.goto(appUrl);await single.evaluate(()=>localStorage.setItem('f4t-pub.avatar.v1','{broken'));await single.reload();
    await single.locator('#avatar-open').click();await single.locator('#avatar-status').getByText(/No pudimos recuperar/).waitFor();
    await single.locator('#avatar-close').click();
    await single.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('Blocked','QuotaExceededError');};});
    await single.locator('#avatar-open').click();
    await single.locator('[data-avatar-field="hair"][data-avatar-value="mohawk"]').click();
    await single.locator('#avatar-save').click();
    await single.locator('#avatar-status').getByText(/No se pudo guardar/).waitFor();
    assert.equal(await single.evaluate(()=>AvatarAppearance.current.hair),'mohawk','blocked storage still applies locally');
    await single.locator('#avatar-export').click();assert((await single.locator('#avatar-code').inputValue()).startsWith('F4TPUB1:'));
    await broken.close();
    assert.deepEqual(errors,[]);
    console.log('OK: AC01–12 · editor, borrador, guardar/cancelar, persistencia, código portable, 3 navegadores, aspecto remoto, ID temporal, errores, móvil y Escape en fullscreen.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
