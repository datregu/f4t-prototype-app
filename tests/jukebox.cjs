const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:8000';
const appUrl = `${origin}/f4t-prototype-app/bar/index.html`;
const harnessUrl = 'https://www.free4talk.com/jukebox-test';
const harness = `<!doctype html><body style="margin:0;display:flex">
<iframe id="alice" sandbox="allow-scripts allow-same-origin allow-popups" src="${appUrl}" style="width:50vw;height:100vh;border:0"></iframe>
<iframe id="bob" allow="fullscreen" allowfullscreen sandbox="allow-scripts allow-same-origin allow-popups" src="${appUrl}" style="width:50vw;height:100vh;border:0"></iframe>
<script>
const active = new Map(); window.envelopes = [];
function send(id,data) { active.get(id)?.postMessage(data,'${origin}'); }
function publish() { for(const id of active.keys()) send(id,{cmd:'PARTICIPANT_LIST',data:[...active.keys()].map(id=>({id,role:id==='alice'?'OWNER':'GUEST'}))}); }
window.deliver = send;
window.removeOwner = () => {active.delete('alice');document.getElementById('alice').remove();publish();};
addEventListener('message',event=>{
 if(event.origin!=='${origin}')return;
 const id=['alice','bob'].find(id=>document.getElementById(id)?.contentWindow===event.source);if(!id)return;
 const m=event.data;
 if(m.cmd==='READY') {active.set(id,event.source);send(id,{cmd:'ME',data:{id,role:id==='alice'?'OWNER':'GUEST'}});publish();send(id,{cmd:'DISPLAY_MODE',data:'NORMAL'});send(id,{cmd:'READY'});}
 if(m.cmd==='MESSAGE') {envelopes.push({from:id,...m});for(const to of m.to.split('|'))send(to,{cmd:'MESSAGE',from:id,data:m.data});}
});
</script>`;

// Test double for the official IFrame API; no actual video, account or audio is used.
const fakeYouTubeAPI = `
window.YT={Player:class {
 constructor(id,options){
  this.options=options;this.time=0;this.at=performance.now();this.state=-1;this.muted=true;this.volume=100;this.id='';
  this.frame=document.createElement('iframe');this.frame.id=id;this.frame.src='https://www.youtube-nocookie.com/embed/test';
  document.getElementById(id).replaceWith(this.frame);window.__yt=this;
  setTimeout(()=>options.events.onReady({target:this}),10);
 }
 getIframe(){return this.frame;}
 getCurrentTime(){return this.time+(this.state===1?(performance.now()-this.at)/1000:0);}
 getPlayerState(){return this.state;}
 getVideoData(){return {title:'Vídeo de prueba '+this.id};}
 seekTo(time){this.time=time;this.at=performance.now();}
 emit(state){this.time=this.getCurrentTime();this.at=performance.now();this.state=state;this.options.events.onStateChange({data:state,target:this});}
 loadVideoById(video){this.id=video.videoId;this.time=video.startSeconds;this.at=performance.now();this.state=-1;this.emit(1);}
 cueVideoById(video){this.id=video.videoId;this.time=video.startSeconds;this.at=performance.now();this.state=-1;this.emit(5);}
 playVideo(){this.emit(1);}
 pauseVideo(){this.emit(2);}
 mute(){this.muted=true;}
 unMute(){this.muted=false;}
 setVolume(value){this.volume=value;}
 block(){this.state=-1;this.options.events.onAutoplayBlocked({target:this});}
 error(code){this.options.events.onError({data:code,target:this});}
}};window.onYouTubeIframeAPIReady();`;

async function eventually(check, message) {
  for (let i = 0; i < 80; i++) {
    if (await check()) return;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.fail(message);
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/chromium',headless:true});
  try {
    const context = await browser.newContext({viewport:{width:1440,height:1500}});
    const page = await context.newPage();
    const errors = [];
    let apiRequests = 0;
    context.on('page', child => child.on('pageerror',error=>errors.push(error.message)));
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.href===harnessUrl)return route.fulfill({contentType:'text/html',body:harness});
      if(url.href==='https://www.youtube.com/iframe_api'){
        apiRequests++;
        return route.fulfill({contentType:'application/javascript',body:fakeYouTubeAPI});
      }
      if(url.origin==='https://www.youtube-nocookie.com')return route.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#101522;color:#e3cce9;display:grid;place-items:center;height:100vh;font:12px monospace">YouTube · reproductor simulado</body>'});
      if(url.origin==='https://www.free4talk.com'&&url.pathname==='/external-app-client.html')return route.fulfill({contentType:'text/html',body:'<body style="margin:0;background:transparent;color:#eedcf6;text-align:center;font:12px/22px sans-serif">'+(url.searchParams.get('id')==='alice'?'Alice':'Bob')+'</body>'});
      if(url.origin===origin){
        const name=url.pathname.replace('/f4t-prototype-app/','');
        if(!['index.html','bar/index.html','avatar-actions.js','seating.js','app.js','avatar.js','appearance.js','jukebox.js', 'fullscreen.js','free4talk.js','style.css','icon.png'].includes(name))return route.abort();
        const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
        return route.fulfill({contentType:types[path.extname(name)],body:await fs.readFile(path.join(root,name))});
      }
      return route.abort();
    });
    await page.goto(harnessUrl);
    const alice=page.frameLocator('#alice');
    const bob=page.frameLocator('#bob');
    await bob.locator('.occupancy').getByText('2 visitantes').waitFor();
    const aliceFrame=await(await page.locator('#alice').elementHandle()).contentFrame();
    let bobFrame=await(await page.locator('#bob').elementHandle()).contentFrame();
    assert.equal(apiRequests,0,'YouTube is not loaded before a video is selected');

    await bob.locator('#youtube-search').fill('Nujabes & chill');
    assert.equal(new URL(await bob.locator('#youtube-search-link').getAttribute('href')).searchParams.get('search_query'),'Nujabes & chill');
    assert.equal(await bob.locator('#youtube-search-link').getAttribute('target'),'_blank');
    await bob.locator('#youtube-url').fill('https://youtube.com.evil.example/watch?v=M7lc1UVf-VE');
    await bob.locator('#youtube-load').click();
    await bob.locator('#jukebox-status').getByText(/Pega un enlace válido/).waitFor();
    assert.equal(apiRequests,0,'spoofed YouTube domains rejected');

    // A guest can choose a video. Only the OWNER publishes playback state.
    await bob.locator('#youtube-url').fill('https://youtu.be/M7lc1UVf-VE?t=24s');
    await bob.locator('#youtube-url').press('Enter');
    await eventually(()=>bobFrame.evaluate(()=>window.__yt?.id==='M7lc1UVf-VE'),'guest player loaded');
    await eventually(()=>aliceFrame.evaluate(()=>window.__yt?.id==='M7lc1UVf-VE'),'host player loaded');
    assert(Math.abs(await bobFrame.evaluate(()=>__yt.getCurrentTime())-await aliceFrame.evaluate(()=>__yt.getCurrentTime()))<1,'shared start position');
    assert(await bobFrame.evaluate(()=>__yt.getCurrentTime())>=24);
    const states=await page.evaluate(()=>envelopes.filter(m=>m.data.type==='MEDIA_STATE'));
    assert(states.length>0&&states.every(m=>m.from==='alice'),'only owner coordinates state');
    assert.equal(await bobFrame.evaluate(()=>__yt.muted),false,'selector opts into local sound');
    assert.equal(await aliceFrame.evaluate(()=>__yt.muted),true,'other participant starts muted');
    await alice.locator('#media-sound').click();
    assert.equal(await aliceFrame.evaluate(()=>__yt.muted),false);
    await bobFrame.evaluate(()=>{window.__beforeAvatarPlayer=__yt;window.__beforeAvatarFrame=__yt.getIframe();window.__beforeAvatarTime=__yt.getCurrentTime();});
    await bob.locator('#avatar-open').click();
    await bob.locator('[data-avatar-field="hair"][data-avatar-value="long"]').click();
    await bob.locator('#avatar-save').click();
    assert.equal(await bobFrame.evaluate(()=>__yt===__beforeAvatarPlayer&&__yt.getIframe()===__beforeAvatarFrame&&__yt.getCurrentTime()>=__beforeAvatarTime),true,'changing appearance preserves playback and iframe');
    assert.equal(await bobFrame.evaluate(()=>__yt.muted),false,'changing appearance preserves local sound');
    await bobFrame.evaluate(()=>{window.__beforeFullscreenPlayer=__yt;window.__beforeFullscreenFrame=__yt.getIframe();});
    await bob.locator('#fullscreen-toggle').click();
    await bob.locator('#pub-app[data-view-mode="native"]').waitFor();
    assert.equal(await bobFrame.evaluate(()=>__yt===__beforeFullscreenPlayer&&__yt.getIframe()===__beforeFullscreenFrame),true,'fullscreen layout preserves the existing YouTube player');
    assert.equal(await bobFrame.evaluate(()=>__yt.muted),false,'fullscreen does not change local sound');
    await bob.locator('#fullscreen-toggle').click();
    assert.equal(await bobFrame.evaluate(()=>__yt.id),'M7lc1UVf-VE','video survives fullscreen exit');

    // Seating must preserve the player instance, timeline and local audio settings.
    await eventually(()=>bobFrame.evaluate(()=>pubSeating.view().ready),'seats synchronized');
    await bobFrame.evaluate(()=>{window.__beforeSeatPlayer=__yt;window.__beforeSeatTime=__yt.getCurrentTime();pubSeating.request('bar-1');});
    await eventually(()=>bobFrame.evaluate(()=>Boolean(pubSeating.seatOf('bob'))),'guest seated during video');
    await bob.locator('#stand-up').click();
    await eventually(()=>bobFrame.evaluate(()=>!pubSeating.seatOf('bob')),'guest stood during video');
    assert.equal(await bobFrame.evaluate(()=>__yt===__beforeSeatPlayer&&__yt.getCurrentTime()>=__beforeSeatTime&&!__yt.muted),true,'seating preserves playback and local sound');

    await bobFrame.evaluate(()=>{window.__beforeActionsPlayer=__yt;window.__beforeActionsTime=__yt.getCurrentTime();pubAvatarActions.choose('dance');pubAvatarActions.choose('away');pubAvatarActions.choose('wave');});
    assert.equal(await bobFrame.evaluate(()=>__yt===__beforeActionsPlayer&&__yt.getCurrentTime()>=__beforeActionsTime&&!__yt.muted),true,'avatar actions preserve playback and local sound');
    await bobFrame.evaluate(()=>{pubAvatarActions.stopDance();pubAvatarActions.choose('away');});

    // Shared controls, including restarting the same video at time zero.
    await page.waitForTimeout(350);
    await bob.locator('#media-pause').click();
    await eventually(()=>aliceFrame.evaluate(()=>__yt.state===2),'host paused');
    await eventually(()=>bobFrame.evaluate(()=>__yt.state===2),'guest paused');
    await page.waitForTimeout(350);
    await bob.locator('#media-restart').click();
    await eventually(()=>aliceFrame.evaluate(()=>__yt.state===1&&__yt.getCurrentTime()<2),'host restarted');
    await eventually(()=>bobFrame.evaluate(()=>__yt.state===1&&__yt.getCurrentTime()<2),'guest restarted');

    // Minimized F4T apps must mute immediately and cannot be unmuted there.
    await page.evaluate(()=>deliver('bob',{cmd:'DISPLAY_MODE',data:'MINIMIZED'}));
    await eventually(()=>bobFrame.evaluate(()=>__yt.muted),'minimized guest muted');
    await bob.locator('#media-sound').click();
    assert.equal(await bobFrame.evaluate(()=>__yt.muted),true);
    await page.evaluate(()=>deliver('bob',{cmd:'DISPLAY_MODE',data:'NORMAL'}));
    await eventually(()=>bobFrame.evaluate(()=>!__yt.muted),'normal mode restores chosen audio preference');
    await bob.locator('#media-volume').fill('19');
    assert.equal(await bobFrame.evaluate(()=>__yt.volume),19);
    assert.equal(await aliceFrame.evaluate(()=>__yt.volume),40,'volume is local');

    await bobFrame.evaluate(()=>__yt.block());
    await bob.locator('#media-sound').getByText('Activar reproducción',{exact:true}).waitFor();
    await bob.locator('#media-sound').click();
    await eventually(()=>bobFrame.evaluate(()=>__yt.state===1),'blocked playback can be activated by user');

    // An arbitrary participant cannot overwrite authoritative playback state.
    await page.evaluate(()=>deliver('bob',{cmd:'MESSAGE',from:'intruder',data:{app:'el-salon',version:1,type:'MEDIA_STATE',state:{revision:999,videoId:'aqz-KE-bpKQ',position:0,playing:true}}}));
    await page.waitForTimeout(100);
    assert.equal(await bobFrame.evaluate(()=>__yt.id),'M7lc1UVf-VE');

    // Native controls on the host are also shared; periodic snapshots repair drift.
    await page.waitForTimeout(1100);
    await aliceFrame.evaluate(()=>__yt.pauseVideo());
    await eventually(()=>bobFrame.evaluate(()=>__yt.state===2),'native host pause shared');
    await page.waitForTimeout(350);
    await alice.locator('#media-play').click();
    await eventually(()=>bobFrame.evaluate(()=>__yt.state===1),'shared play');
    await aliceFrame.evaluate(()=>__yt.seekTo(80));
    await eventually(()=>bobFrame.evaluate(()=>__yt.getCurrentTime()>78),'heartbeat corrects position');

    await bobFrame.goto(appUrl);
    bobFrame=await(await page.locator('#bob').elementHandle()).contentFrame();
    await eventually(()=>bobFrame.evaluate(()=>window.__yt?.id==='M7lc1UVf-VE'),'late join recovers current video');
    await eventually(async()=>Math.abs(await bobFrame.evaluate(()=>__yt.getCurrentTime())-await aliceFrame.evaluate(()=>__yt.getCurrentTime()))<1,'late join recovers position');
    assert.equal(await bobFrame.evaluate(()=>__yt.muted),true,'reloaded guest can choose whether to enable sound');
    await bobFrame.evaluate(()=>__yt.error(150));
    await bob.locator('#jukebox-status').getByText(/no permite reproducir/).waitFor();

    await page.evaluate(()=>window.removeOwner());
    await bob.locator('#jukebox-status').getByText(/creador de la sesión ha salido/).waitFor();
    assert.equal(await bob.locator('#media-pause').isDisabled(),true,'no invented ownership transfer');

    // Standalone desktop and mobile layouts keep the actual YouTube viewport >= 200x200.
    await page.goto(appUrl);
    await page.setViewportSize({width:1280,height:1050});
    await page.screenshot({path:'/tmp/f4t-jukebox-desktop.png',fullPage:true});
    await page.locator('#youtube-url').fill('https://www.youtube.com/shorts/aqz-KE-bpKQ');
    await page.locator('#youtube-load').click();
    await eventually(()=>page.evaluate(()=>window.__yt?.id==='aqz-KE-bpKQ'),'standalone video works');
    for(const viewport of [{width:1280,height:1050},{width:390,height:844}]){
      await page.setViewportSize(viewport);
      const box=await page.locator('#youtube-player').boundingBox();
      assert(box.width>=200&&box.height>=200,'YouTube minimum viewport');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal overflow');
    }
    await page.screenshot({path:'/tmp/f4t-jukebox-mobile.png',fullPage:true});
    assert.deepEqual(errors,[]);
    console.log('OK: búsqueda externa, enlaces válidos, elección por invitado, sincronización, pausa, reinicio, volumen local, silencio al minimizar, autoplay, reconexión y TV móvil.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
