const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const origin = 'http://127.0.0.1:8000';
const appUrl = `${origin}/f4t-prototype-app/bar/index.html`;
const host = 'https://www.free4talk.com/fullscreen-test';
const fixture = allow => `<!doctype html><meta charset="utf-8"><iframe id="app" sandbox="allow-scripts allow-same-origin" ${allow ? 'allow="fullscreen" allowfullscreen' : ''} src="${appUrl}" style="width:900px;height:850px;border:0"></iframe><script>
const frame=document.getElementById('app');
addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.origin!=='${origin}'||e.data.cmd!=='READY')return;
 for(const message of [{cmd:'ME',data:{id:'alice',role:'OWNER'}},{cmd:'PARTICIPANT_LIST',data:[{id:'alice',role:'OWNER'}]},{cmd:'DISPLAY_MODE',data:'NORMAL'},{cmd:'READY'}])frame.contentWindow.postMessage(message,'${origin}');
});
window.minimize=()=>frame.contentWindow.postMessage({cmd:'DISPLAY_MODE',data:'MINIMIZED'},'${origin}');
</script>`;

async function until(check, message) {
  for (let i=0;i<80;i++) {
    if (await check()) return;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  assert.fail(message);
}

async function layout(frame) {
  return frame.evaluate(()=>{
    const box = selector => {
      const {x,y,width,height,bottom,right}=document.querySelector(selector).getBoundingClientRect();
      return {x,y,width,height,bottom,right};
    };
    return {canvas:box('canvas'),stage:box('.stage-viewport'),chat:box('#chat-controls'),video:box('.tv-screen'),
      width:innerWidth,height:innerHeight,horizontal:document.documentElement.scrollWidth>innerWidth};
  });
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true});
  try {
    const context=await browser.newContext({viewport:{width:1440,height:1000},screen:{width:1440,height:1000}});
    const errors=[];
    let allowed=true;
    await context.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.href===host)return route.fulfill({contentType:'text/html',body:fixture(allowed)});
      if(url.origin==='https://www.free4talk.com'&&url.pathname==='/external-app-client.html')return route.fulfill({contentType:'text/html',body:'<body style="background:transparent;color:#eedcf6;margin:0;text-align:center">Alice</body>'});
      if(url.origin===origin){
        const name=url.pathname.replace('/f4t-prototype-app/','');
        if(!['bar/index.html','avatar-actions.js','seating.js','app.js','avatar.js','appearance.js','free4talk.js','jukebox.js','fullscreen.js','style.css','icon.png'].includes(name))return route.abort();
        const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
        return route.fulfill({contentType:types[path.extname(name)],body:await fs.readFile(path.join(root,name))});
      }
      return route.abort();
    });
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));

    // The real browser Fullscreen API, with cross-origin permission delegated.
    await page.goto(host);
    let frame=await(await page.locator('#app').elementHandle()).contentFrame();
    await frame.locator('#pub-app[data-view-mode="frame"]').waitFor();
    assert.equal(await frame.locator('.intro').isVisible(),false,'embedded app has no landing header');
    await frame.locator('#fullscreen-toggle').click();
    await until(()=>frame.evaluate(()=>document.fullscreenElement?.id==='pub-app'),'native fullscreen entered');
    await until(()=>frame.evaluate(()=>document.querySelector('#pub-app').dataset.viewMode==='native'),'native layout applied');
    await page.waitForTimeout(100);
    const native=await layout(frame);
    assert(Math.abs(native.canvas.width/native.canvas.height-1200/850)<0.001,'room aspect ratio preserved');
    assert(native.canvas.x>=native.stage.x-1&&native.canvas.right<=native.stage.right+1,'room fits horizontally');
    assert(native.canvas.y>=native.stage.y-1&&native.canvas.bottom<=native.stage.bottom+1,'room fits vertically');
    assert(native.chat.bottom<=native.height,'chat visible without page scrolling');
    assert(native.video.width>=200&&native.video.height>=200,'TV viewport preserved');
    assert.equal(native.horizontal,false);
    await frame.locator('#chat-input').fill('Hola desde pantalla completa.');
    await frame.locator('#chat-input').press('Enter');
    await frame.locator('.speech-bubble').getByText('Hola desde pantalla completa.',{exact:true}).waitFor();
    await page.screenshot({path:'/tmp/f4t-fullscreen-native.png'});
    await frame.locator('#fullscreen-toggle').click();
    await until(()=>frame.evaluate(()=>!document.fullscreenElement),'native fullscreen exited by button');
    assert.equal(await frame.locator('#fullscreen-toggle').getAttribute('aria-pressed'),'false');
    assert.equal(await frame.evaluate(()=>document.activeElement?.id),'fullscreen-toggle','focus restored');
    await frame.locator('#fullscreen-toggle').click();
    await until(()=>frame.evaluate(()=>document.fullscreenElement?.id==='pub-app'),'native re-entered');
    await page.keyboard.press('Escape');
    await until(()=>frame.evaluate(()=>!document.fullscreenElement&&document.querySelector('#pub-app').dataset.viewMode==='frame'),'Escape returns to the fitted iframe view');

    // Without iframe permission, expand only inside its existing bounds.
    allowed=false;
    await page.goto(host);
    frame=await(await page.locator('#app').elementHandle()).contentFrame();
    assert.equal(await frame.evaluate(()=>document.fullscreenEnabled),false);
    const outer=await page.locator('#app').boundingBox();
    await frame.locator('#pub-app[data-view-mode="frame"]').waitFor();
    assert.equal(await frame.locator('#fullscreen-toggle').isDisabled(),true);
    assert.equal(await frame.evaluate(()=>document.fullscreenElement),null);
    const after=await page.locator('#app').boundingBox();
    assert.deepEqual(after,outer,'fallback never resizes the parent iframe');
    assert.equal(await frame.locator('#view-status').innerText(),'Ajustado al iframe');
    await frame.locator('#chat-input').fill('También funciona dentro del iframe.');
    await frame.locator('#chat-input').press('Enter');
    await frame.locator('.speech-bubble').getByText('También funciona dentro del iframe.',{exact:true}).waitFor();
    await frame.locator('#chat-input').press('Escape');
    assert.equal(await frame.locator('#fullscreen-toggle').getAttribute('aria-pressed'),'false');
    await page.evaluate(()=>window.minimize());
    assert.equal(await frame.locator('#pub-app').getAttribute('data-view-mode'),'frame','fitted view remains while minimized');

    // Occupy all of the iframe, including when its parent resizes it.
    for (const [width,height] of [[1200,700],[840,600],[640,900]]) {
      await page.locator('#app').evaluate((element,[width,height])=>{element.style.width=`${width}px`;element.style.height=`${height}px`;},[width,height]);
      await until(()=>frame.evaluate(([w,h])=>{
        const box=document.querySelector('#pub-app').getBoundingClientRect();
        return box.x===0&&box.y===0&&box.width===w&&box.height===h;
      },[width,height]),'app fills resized iframe');
      await page.waitForTimeout(100);
      assert.equal(await frame.locator('.intro').isVisible(),false);
      assert.equal(await frame.evaluate(()=>document.querySelector('#pub-app').scrollWidth>innerWidth),false,'no horizontal overflow in iframe');
      if(width>760&&height>480){
        const fitted=await layout(frame);
        assert(fitted.canvas.bottom<=fitted.stage.bottom+1&&fitted.canvas.right<=fitted.stage.right+1);
        assert(fitted.chat.bottom<=height,'chat visible in resized iframe');
        assert(fitted.video.width>=200&&fitted.video.height>=200);
      }
    }
    await page.screenshot({path:'/tmp/f4t-iframe-fit.png',fullPage:true});

    // A runtime rejection is handled as well as a missing permission.
    await page.goto(appUrl);
    await page.evaluate(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new TypeError('Denied by test'));});
    await page.locator('#fullscreen-toggle').click();
    await page.locator('#pub-app[data-view-mode="expanded"]').waitFor();
    assert.equal(await page.locator('#fullscreen-toggle').isEnabled(),true);
    await page.setViewportSize({width:1100,height:650});
    await page.waitForTimeout(100);
    const resized=await layout(page);
    assert(resized.chat.bottom<=resized.height&&resized.video.height>=200,'desktop adapts to resize');
    await page.keyboard.press('Escape');

    // Restore scroll and the original layout after returning from the expanded view.
    await page.setViewportSize({width:1440,height:1000});
    await page.evaluate(()=>scrollTo(0,100));
    await page.locator('#fullscreen-toggle').click();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>scrollY),100,'page scroll restored');
    assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
    assert.equal(await page.locator('#jukebox').isVisible(),true);

    // Touch controls remain in the room and the exit control remains reachable on mobile.
    const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    await mobile.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==origin)return route.abort();
      const name=url.pathname.replace('/f4t-prototype-app/','');
      if(!['bar/index.html','avatar-actions.js','seating.js','app.js','avatar.js','appearance.js','free4talk.js','jukebox.js','fullscreen.js','style.css','icon.png'].includes(name))return route.abort();
      const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
      return fs.readFile(path.join(root,name)).then(body=>route.fulfill({contentType:types[path.extname(name)],body}));
    });
    const phone=await mobile.newPage();
    phone.on('pageerror',error=>errors.push(error.message));
    await phone.goto(appUrl);
    await phone.evaluate(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false,configurable:true}));
    await phone.locator('#fullscreen-toggle').click();
    await phone.locator('#pub-app[data-view-mode="expanded"]').waitFor();
    await phone.waitForTimeout(100);
    assert.equal(await phone.locator('.touch-controls').isVisible(),true);
    const touch=await phone.locator('.touch-controls').boundingBox();
    const stage=await phone.locator('.stage-viewport').boundingBox();
    assert(touch.y>=stage.y&&touch.y+touch.height<=stage.y+stage.height,'touch controls are on the room');
    assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await phone.screenshot({path:'/tmp/f4t-fullscreen-mobile.png'});
    await phone.locator('#youtube-url').scrollIntoViewIfNeeded();
    const exitButton=await phone.locator('#fullscreen-toggle').boundingBox();
    assert(exitButton.y>=0&&exitButton.y+exitButton.height<=844,'sticky exit control reachable after scrolling');
    await phone.locator('#fullscreen-toggle').click();
    assert.equal(await phone.locator('#pub-app').getAttribute('data-view-mode'),null);
    assert.deepEqual(errors,[]);
    console.log('OK: fullscreen nativo en iframe permitido, salida y Escape, vista ampliada sin permiso, rechazo de API, chat, redimensionado, scroll, minimizado y móvil.');
    await mobile.close();
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
