const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const appOrigin = 'http://127.0.0.1:8000';
const appUrl = `${appOrigin}/f4t-prototype-app/${process.env.APP_ENTRY || 'index.html'}`;
const harnessUrl = 'https://www.free4talk.com/prototype-test';
const harness = `<!doctype html><html><body style="margin:0;display:flex">
  <iframe id="alice" title="Alice" sandbox="allow-scripts allow-same-origin" src="${appUrl}" style="width:50vw;height:100vh;border:0"></iframe>
  <iframe id="bob" title="Bob" sandbox="allow-scripts allow-same-origin" src="${appUrl}" style="width:50vw;height:100vh;border:0"></iframe>
  <script>
    const active = new Map();
    function list() { return [...active.keys()].map(id => ({ id, role: id === 'alice' ? 'OWNER' : 'GUEST' })); }
    function deliver(id, data) { active.get(id)?.postMessage(data, '${appOrigin}'); }
    function publishList() { for (const id of active.keys()) deliver(id, {cmd:'PARTICIPANT_LIST',data:list()}); }
    window.setParticipants = participants => { for (const id of active.keys()) deliver(id, {cmd:'PARTICIPANT_LIST',data:participants}); };
    window.removeParticipant = id => { active.delete(id); document.getElementById(id).remove(); publishList(); };
    window.addEventListener('message', event => {
      if(event.origin !== '${appOrigin}') return;
      const id = ['alice','bob'].find(id => document.getElementById(id)?.contentWindow === event.source);
      if (!id) return;
      const message = event.data;
      if(message.cmd === 'READY') {
        active.set(id,event.source);
        deliver(id,{cmd:'ME',data:{id,role:id === 'alice'?'OWNER':'GUEST'}});
        publishList();
        deliver(id,{cmd:'DISPLAY_MODE',data:'NORMAL'});
        deliver(id,{cmd:'READY'});
      }
      if(message.cmd === 'MESSAGE') {
        for(const target of message.to.split('|')) deliver(target,{cmd:'MESSAGE',from:id,data:message.data});
      }
    });
  </script></body></html>`;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium', headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
    const page = await context.newPage();
    const errors = [];
    const formErrors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.text().includes('Blocked form submission')) formErrors.push(message.text());
    });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.href === harnessUrl) return route.fulfill({ contentType: 'text/html', body: harness });
      if (url.origin === 'https://www.free4talk.com' && url.pathname === '/external-app-client.html') {
        const id = url.searchParams.get('id');
        const name = id === 'alice' ? 'Alice' : id === 'bob' ? 'Bob' : 'Invitado';
        const requestedColor = url.searchParams.get('color');
        const color = /^#[0-9a-f]{6}$/i.test(requestedColor) ? requestedColor : '#eedcf6';
        return route.fulfill({ contentType: 'text/html', body: `<html style="background:transparent"><body style="background:transparent;margin:0;text-align:center;font:600 12px/22px sans-serif;color:${color}">${name}</body></html>` });
      }
      if (url.origin === appOrigin) {
        const name = url.pathname.replace('/f4t-prototype-app/', '');
        if (!['index.html', 'chat-v4/index.html', 'bar/index.html', 'avatar-actions.js','seating.js','app.js','avatar.js','appearance.js', 'free4talk.js', 'jukebox.js', 'fullscreen.js', 'style.css', 'icon.png'].includes(name)) return route.abort();
        const types = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png' };
        return route.fulfill({ contentType: types[path.extname(name)], body: await fs.readFile(path.join(root, name)) });
      }
      return route.abort();
    });
    await page.goto(harnessUrl);
    const alice = page.frameLocator('#alice');
    const bob = page.frameLocator('#bob');
    await alice.locator('.occupancy').getByText('2 visitantes').waitFor();
    await bob.locator('.occupancy').getByText('2 visitantes').waitFor();
    assert.equal(await alice.locator('#chat-send').isEnabled(), true, 'send enabled after handlers are installed');
    await alice.locator('#chat-note').getByText('Chat listo · v0.14. Escribe y pulsa Enter o Decir.', {exact:true}).waitFor();
    assert.equal(await alice.locator('.avatar-label').count(), 2);
    assert.equal(await bob.locator('.avatar-label').count(), 2);
    assert.equal(await alice.locator('.avatar-label iframe').count(), 2);
    const aliceName = await alice.locator('.is-me iframe').getAttribute('src');
    assert.equal(new URL(aliceName).searchParams.get('id'), 'alice');
    assert.equal(await alice.locator('.is-me iframe').getAttribute('sandbox'), 'allow-scripts allow-same-origin');
    await alice.locator('#pub-app[data-view-mode="frame"]').waitFor();
    assert.equal(await alice.locator('#fullscreen-toggle').isDisabled(),true);

    const localX = () => alice.locator('.is-me').evaluate(el => parseFloat(el.style.left));
    const remoteX = () => bob.locator('.avatar-label:not(.is-me)').evaluate(el => parseFloat(el.style.left));
    const start = await localX();
    await alice.locator('#room').focus();
    await page.keyboard.down('d');
    await page.waitForTimeout(500);
    await page.keyboard.up('d');
    await page.waitForTimeout(350);
    assert((await localX()) > start + 3, 'local movement');
    assert(Math.abs((await remoteX()) - (await localX())) < 0.3, 'remote movement catches up');

    const input = alice.locator('#chat-input');
    const stopped = await localX();
    await input.fill('Hola, Bob <img src=x onerror=alert(1)>');
    await input.press('w');
    await page.waitForTimeout(150);
    assert(Math.abs((await localX()) - stopped) < 0.1, 'typing does not move avatar');
    await input.press('Enter');
    await bob.locator('.speech-bubble').getByText('Hola, Bob <img src=x onerror=alert(1)>w', { exact: true }).waitFor();
    assert.equal(await bob.locator('.speech-bubble img').count(), 0, 'messages are literal text');
    assert.equal(await alice.locator('.speech-bubble').count(), 1);
    await page.waitForTimeout(850);
    await input.fill('Esta es mi última frase.');
    await alice.locator('#chat-send').click();
    await bob.locator('.speech-bubble').getByText('Esta es mi última frase.', { exact: true }).waitFor();
    assert.equal(await bob.locator('.speech-bubble').count(), 1, 'last phrase replaces previous');
    assert.equal(await alice.locator('form').count(), 0, 'chat does not require sandbox allow-forms');
    assert.equal(await alice.locator('#fullscreen-toggle').getAttribute('aria-pressed'),'false');

    // Unknown senders, invalid positions and wrong window sources must be ignored.
    const aliceFrame = await (await page.locator('#alice').elementHandle()).contentFrame();
    await aliceFrame.evaluate(() => {
      window.postMessage({cmd:'PARTICIPANT_LIST',data:[]}, '*');
    });
    await page.evaluate(() => {
      const receiver = document.getElementById('bob').contentWindow;
      receiver.postMessage({cmd:'MESSAGE',from:'intruder',data:{app:'el-salon',version:1,type:'CHAT',text:'forged'}}, 'http://127.0.0.1:8000');
      receiver.postMessage({cmd:'MESSAGE',from:'alice',data:{app:'el-salon',version:1,type:'POSITION',x:NaN,y:Infinity,direction:'down',walking:true}}, 'http://127.0.0.1:8000');
    });
    await page.waitForTimeout(150);
    assert.equal(await alice.locator('.avatar-label').count(), 2);
    assert.equal(await bob.locator('.speech-bubble').innerText(), 'Esta es mi última frase.');
    assert(Number.isFinite(await remoteX()));
    await page.screenshot({path:'/tmp/f4t-two-participants.png',fullPage:true});

    // A reloaded participant gets the current position through HELLO/POSITION.
    const bobFrame = await (await page.locator('#bob').elementHandle()).contentFrame();
    await bobFrame.goto(appUrl);
    await bob.locator('.occupancy').getByText('2 visitantes').waitFor();
    await page.waitForTimeout(350);
    assert(Math.abs((await remoteX()) - (await localX())) < 0.3, 'late participant gets current state');

    // A group fits in the larger room, with separate initial positions and names.
    await page.evaluate(() => window.setParticipants([
      {id:'alice',role:'OWNER'},{id:'bob',role:'GUEST'},
      ...Array.from({length:12},(_,i)=>({id:`guest-${i}`,role:'GUEST'})),
    ]));
    await bob.locator('.occupancy').getByText('14 visitantes').waitFor();
    await page.waitForTimeout(150);
    assert.equal(await bob.locator('.avatar-label').count(),14);
    const positions = await bob.locator('.avatar-label').evaluateAll(elements => elements.map(el=>[parseFloat(el.style.left),parseFloat(el.style.top)]));
    assert.equal(new Set(positions.map(point=>point.join(','))).size,14,'distinct entry positions');
    assert(positions.some(([,y])=>y>60),'new floor is used by arrivals');
    await page.screenshot({path:'/tmp/f4t-larger-room-group.png',fullPage:true});
    await page.evaluate(() => window.setParticipants([{id:'alice',role:'OWNER'},{id:'bob',role:'GUEST'}]));
    await bob.locator('.occupancy').getByText('2 visitantes').waitFor();

    await page.evaluate(() => window.removeParticipant('alice'));
    await bob.locator('.occupancy').getByText('1 visitante').waitFor();
    assert.equal(await bob.locator('.avatar-label').count(), 1, 'departed avatars and labels removed');
    await bob.locator('#chat-input').fill('Sigo aquí.');
    await bob.locator('#chat-input').press('Enter');
    await bob.locator('.speech-bubble').getByText('Sigo aquí.', {exact:true}).waitFor();
    await page.waitForTimeout(12200);
    assert.equal(await bob.locator('.speech-bubble').count(), 0, 'bubble expires');

    await page.goto(appUrl);
    await page.locator('#chat-input').fill('Una prueba en solitario.');
    await page.locator('#chat-input').press('Enter');
    await page.locator('.speech-bubble').getByText('Una prueba en solitario.', {exact:true}).waitFor();
    assert.equal(await page.locator('.avatar-label').count(),1);
    assert.equal(await page.locator('#room').getAttribute('width'),'1200');
    assert.equal(await page.locator('#room').getAttribute('height'),'850');
    const canvasBox = await page.locator('#room').boundingBox();
    await page.locator('#room').click({position:{x:canvasBox.width*1040/1200,y:canvasBox.height*740/850}});
    await page.waitForFunction(() => {
      const label = document.querySelector('.is-me');
      return label && Math.abs(parseFloat(label.style.left)-1040/1200*100)<0.2
        && Math.abs(parseFloat(label.style.top)-(740-76)/850*100)<0.2;
    }, null, {timeout:8000});
    const extendedPosition = await page.locator('.is-me').evaluate(el=>({x:parseFloat(el.style.left),y:parseFloat(el.style.top)}));
    assert(Math.abs(extendedPosition.x-1040/1200*100)<0.2,'click reaches new right area');
    assert(Math.abs(extendedPosition.y-(740-76)/850*100)<0.2,'click reaches new lower area');
    await page.locator('#reset').click();
    await page.waitForFunction(()=>parseFloat(document.querySelector('.is-me').style.left)===50);
    assert.equal(await page.locator('.is-me').evaluate(el=>parseFloat(el.style.left)),50,'reset returns to larger room center');
    await page.screenshot({path:'/tmp/f4t-bar-desktop.png',fullPage:true});
    await page.setViewportSize({width:390,height:844});
    await page.screenshot({path:'/tmp/f4t-mobile-chat.png',fullPage:true});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal overflow');
    assert.deepEqual(errors, []);
    assert.deepEqual(formErrors, [], 'sending by Enter and button works without allow-forms');
    console.log('OK: 14 avatares, nombres de perfil, movimiento sincronizado, zonas ampliadas, regreso al centro, chat, reconexión, salida del OWNER y móvil.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
