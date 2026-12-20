(() => {
  'use strict';

  const canvas = document.querySelector('#room');
  const ctx = canvas.getContext('2d');
  const keys = new Set();
  const heldPointers = new Map();
  const bounds = { left: 110, right: canvas.width - 110, top: 344, bottom: canvas.height - 60 };
  const player = { x: 600, y: 560, direction: 'down', walking: false, step: 0, appearance: window.AvatarAppearance.current };
  const bridge = window.F4T;
  const remotes = new Map();
  const labels = new Map();
  const labelLayer = document.querySelector('#avatar-labels');
  let localId = null;
  let lastSent = null;
  let lastSentAt = -Infinity;
  let lastChatAt = -Infinity;
  const bubbles = new Map();
  const bubbleDuration = 12000;
  let destination = null;
  let previousTime = null;
  const speed = 155;
  const directionKeys = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };

  let approaching = null;
  let afterStanding = null;
  let pendingDance = false;
  const seatLayer = document.querySelector('#seat-controls');
  const seatStatus = document.querySelector('#seat-status');
  const standButton = document.querySelector('#stand-up');
  const seatButtons = new Map();
  const seating = window.PubSeating.create({
    embedded: bridge.embedded,
    send: (data,to) => bridge.send(data,to),
    onStatus: text => { seatStatus.textContent = text; },
    onChange: updateSeats,
  });
  window.pubSeating = seating;

  const actions = window.PubAvatarActions.create({
    embedded:bridge.embedded, send:(data,to)=>bridge.send(data,to),
    onStatus:text=>{document.querySelector('#avatar-action-status').textContent=text;},
  });
  window.pubAvatarActions=actions;
  const actionTrigger=document.querySelector('#avatar-action-trigger');
  const actionMenu=document.querySelector('#avatar-action-menu');
  const touchControls=document.querySelector('.touch-controls');
  let touchShift=0;

  function closeActions(restoreFocus=false){
    actionMenu.hidden=true;actionTrigger.setAttribute('aria-expanded','false');
    if(restoreFocus)actionTrigger.focus({preventScroll:true});
  }
  function updateActionMenu(){
    const current=actions.get();
    for(const [name,active] of [['dance',current.dancing],['away',current.away]]){
      const button=actionMenu.querySelector(`[data-avatar-action="${name}"]`);
      button.setAttribute('aria-pressed',String(active));
      button.querySelector('span:last-child').textContent=name==='dance'?(active?'Dejar de bailar':'Bailar'):(active?'Volver':'Ausente');
    }
  }
  function positionActions(){
    const box=canvas.getBoundingClientRect();
    const scale=box.width/canvas.width;
    actionTrigger.style.left=`${player.x/12}%`;
    actionTrigger.style.top=`${(player.y-73)/8.5}%`;
    actionTrigger.style.width=`${Math.max(24,Math.min(44,46*scale))}px`;
    actionTrigger.style.height=`${Math.max(24,80*scale)}px`;
    // Keep the touch pad usable without covering the avatar's action target.
    const pad=touchControls.getBoundingClientRect();
    const trigger=actionTrigger.getBoundingClientRect();
    const baseLeft=pad.left-touchShift,baseRight=pad.right-touchShift;
    const overlaps=pad.width>0&&trigger.right>baseLeft&&trigger.left<baseRight&&trigger.bottom>pad.top&&trigger.top<pad.bottom;
    touchShift=overlaps?Math.min(140,Math.max(0,innerWidth-baseRight-8)):0;
    touchControls.style.transform=touchShift?`translateX(${touchShift}px)`:'';
    if(actionMenu.hidden)return;
    const root=document.querySelector('#pub-app').getBoundingClientRect();
    const anchor=actionTrigger.getBoundingClientRect();
    const panel=actionMenu.getBoundingClientRect();
    const left=Math.max(8,root.left+8),right=Math.min(innerWidth,root.right)-8;
    const top=Math.max(8,root.top+8),bottom=Math.min(innerHeight,root.bottom)-8;
    const x=Math.max(left,Math.min(right-panel.width,anchor.x+anchor.width/2-panel.width/2));
    const preferred=anchor.top-panel.height-10;
    const y=Math.max(top,Math.min(bottom-panel.height,preferred>=top?preferred:anchor.bottom+10));
    actionMenu.style.left=`${x}px`;actionMenu.style.top=`${y}px`;
  }
  actionTrigger.addEventListener('pointerdown',event=>event.stopPropagation());
  actionTrigger.addEventListener('click',()=>{
    if(!actionMenu.hidden){closeActions(true);return;}
    releaseControls();destination=null;approaching=null;
    updateActionMenu();actionMenu.hidden=false;actionTrigger.setAttribute('aria-expanded','true');
    positionActions();actionMenu.querySelector('button').focus({preventScroll:true});
  });
  actionMenu.addEventListener('click',event=>{
    const button=event.target.closest('[data-avatar-action]');if(!button)return;
    const action=button.dataset.avatarAction;
    if(action==='dance'&&!actions.get().dancing){
      const seatState=seating.view();
      const needsRelease=Boolean(player.seat||seatState.pending||(!seatState.ready&&seatState.owner&&seatState.epoch));
      pendingDance=true;
      moveAfterStanding(()=>{
        const state=seating.view();
        if(pendingDance&&!player.seat&&!state.pending&&(!needsRelease||state.ready))actions.choose('dance');
        pendingDance=false;
      },true);
    }else actions.choose(action);
    closeActions(true);
  });
  document.addEventListener('pointerdown',event=>{
    if(!actionMenu.hidden&&!actionMenu.contains(event.target)&&!actionTrigger.contains(event.target))closeActions();
  });
  document.addEventListener('keydown',event=>{
    if(actionMenu.hidden)return;
    if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeActions(true);}
    else if(directionKeys[event.key.toLowerCase()])event.stopImmediatePropagation();
  },true);
  window.addEventListener('f4t:display',event=>{if(event.detail==='MINIMIZED')closeActions();});

  function updateSeats(state) {
    if(!state.owner||!state.ready){pendingDance=false;}
    for (const [id,avatar] of [[localId || 'local',player],...remotes]) {
      const seat = seating.seatOf(id);
      if (avatar.seat && !seat) {
        Object.assign(avatar,avatar.seat.access,{targetX:avatar.seat.access.x,targetY:avatar.seat.access.y,walking:false});
      }
      avatar.seat = seat || null;
      if (seat) Object.assign(avatar,{x:seat.x,y:seat.y,targetX:seat.x,targetY:seat.y,direction:'down',walking:false});
      if (id === (localId || 'local') && seat) {destination = null;actions.stopDance();}
    }
    for (const [id,button] of seatButtons) {
      const occupant = state.seats[id];
      button.dataset.occupied = String(Boolean(occupant));
      button.setAttribute('aria-label',`${window.PubSeating.byId(id).name}: ${occupant?'ocupado':'libre'}. Sentarse`);
      button.setAttribute('aria-disabled',String(Boolean(occupant)||!state.ready||Boolean(state.pending)));
      button.title = `${window.PubSeating.byId(id).name} · ${occupant?'Ocupado':'Sentarse'}`;
    }
    standButton.hidden = !player.seat;
    standButton.disabled = Boolean(state.pending)||!state.ready;
    document.querySelector('#seat-sync').hidden = state.ready || !state.owner;
    if (afterStanding && !player.seat && !state.pending && (state.ready || !state.owner)) {
      const action=afterStanding; afterStanding=null; action();
    }
  }
  function moveAfterStanding(action,forDance=false) {
    if(!forDance){pendingDance=false;actions.stopDance();}
    approaching=null;
    const state=seating.view();
    if (player.seat || state.pending || (!state.ready && state.owner && state.epoch)) {
      destination=null; afterStanding=action; seating.cancel();
    } else action();
  }
  for (const seat of window.PubSeating.catalog) {
    const button=document.createElement('button');
    button.type='button';button.className='seat-control';button.dataset.seat=seat.id;
    Object.assign(button.style,{left:`${seat.left/12}%`,top:`${seat.top/8.5}%`,width:`${seat.width/12}%`,height:`${seat.height/8.5}%`});
    button.innerHTML='<span aria-hidden="true">＋</span>';
    button.addEventListener('click',()=>{
      const state=seating.view();
      if(state.seats[seat.id]){seatStatus.textContent='Esta plaza está ocupada.';return;}
      if(player.seat){seatStatus.textContent='Levántate antes de elegir otra plaza.';return;}
      if(!state.ready||state.pending){seatStatus.textContent='Esperando a sincronizar los asientos…';return;}
      pendingDance=false;actions.stopDance();
      releaseControls();approaching=seat;destination={...seat.access};
      seatStatus.textContent=`Acercándote a ${seat.name}…`;
      canvas.focus({preventScroll:true});
    });
    seatLayer.append(button);seatButtons.set(seat.id,button);
  }
  standButton.addEventListener('click',()=>moveAfterStanding(()=>{canvas.focus({preventScroll:true});sendPosition();}));
  document.querySelector('#seat-sync').addEventListener('click',()=>seating.sync());
  window.addEventListener('f4t:message',event=>seating.receive(event.detail.from,event.detail.data));

  function idHash(id) {
    let result = 0;
    for (const char of id) result = (result * 31 + char.charCodeAt(0)) >>> 0;
    return result;
  }

  function spawn(id) {
    const columns = 8;
    const rows = 6;
    const slots = columns * rows;
    const start = idHash(id) % slots;
    const occupied = [...remotes.entries()].filter(([other]) => other !== id).map(([, avatar]) => avatar);
    if (localId && localId !== id) occupied.push(player);
    let candidate;
    for (let offset = 0; offset < slots; offset++) {
      const slot = (start + offset) % slots;
      candidate = {
        x: bounds.left + 70 + (slot % columns) * (bounds.right - bounds.left - 140) / (columns - 1),
        y: bounds.top + 70 + Math.floor(slot / columns) * (bounds.bottom - bounds.top - 100) / (rows - 1),
      };
      if (!occupied.some(avatar => Math.hypot(avatar.x - candidate.x, avatar.y - candidate.y) < 65)) return candidate;
    }
    return candidate;
  }

  function ensureLabel(id) {
    if (labels.has(id)) return labels.get(id);
    const element = document.createElement('div');
    element.className = 'avatar-label';
    if (id === 'local') element.textContent = 'Tú';
    else element.append(bridge.createName(id));
    labelLayer.append(element);
    labels.set(id, element);
    return element;
  }

  function placeLabel(id, avatar) {
    const label = ensureLabel(id);
    label.classList.toggle('is-seated',Boolean(avatar.seat));
    label.style.maxWidth=avatar.seat?.type==='sofa'?'6%':'9%';
    if(avatar.seat)label.style.setProperty('--seat-bubble-row',String(window.PubSeating.catalog.indexOf(avatar.seat)%4));
    label.classList.toggle('is-me', id === (localId || 'local'));
    label.style.left = `${avatar.x / canvas.width * 100}%`;
    label.style.top = `${(avatar.y - 76 - (avatar.seat?.type === 'sofa' ? 3 : 0)) / canvas.height * 100}%`;
    const activity=actions.get(id);
    let indicator=label.querySelector('.avatar-activity');
    const symbol=[activity.away?'💤':'',reducedMotion.matches&&activity.waving?'👋':'',reducedMotion.matches&&activity.dancing&&!avatar.seat&&!avatar.walking?'💃':''].filter(Boolean).join(' ');
    if(symbol){
      if(!indicator){indicator=document.createElement('span');indicator.className='avatar-activity';label.append(indicator);}
      indicator.textContent=symbol;
      indicator.setAttribute('role','img');indicator.setAttribute('aria-label',[activity.away?'Ausente':'',reducedMotion.matches&&activity.waving?'Saludando':'',reducedMotion.matches&&activity.dancing&&!avatar.seat&&!avatar.walking?'Bailando':''].filter(Boolean).join(', '));
    }else indicator?.remove();
    label.dataset.dancing=String(activity.dancing&&!avatar.seat&&!avatar.walking);
    label.dataset.waving=String(activity.waving);
    label.dataset.away=String(activity.away);
    const bubble = bubbles.get(id);
    if (bubble && performance.now() >= bubble.expiresAt) {
      bubble.element.remove(); bubbles.delete(id);
    }
  }

  function showBubble(id, text) {
    const label = ensureLabel(id);
    let bubble = bubbles.get(id);
    if (!bubble) {
      const element = document.createElement('div');
      element.className = 'speech-bubble';
      element.setAttribute('role', 'status');
      label.append(element);
      bubble = { element, expiresAt: 0 };
      bubbles.set(id, bubble);
    }
    bubble.element.textContent = text;
    bubble.element.title = text;
    bubble.expiresAt = performance.now() + bubbleDuration;
  }

  function sendPosition(recipients) {
    bridge.send({ app: 'el-salon', version: 1, type: 'POSITION',
      x: player.x, y: player.y, direction: player.direction, walking: player.walking }, recipients);
    if (!recipients) {
      lastSent = { x: player.x, y: player.y, walking: player.walking, direction: player.direction };
      lastSentAt = performance.now();
    }
  }

  function sendAppearance(recipients) {
    bridge.send({app:'el-salon',version:1,type:'APPEARANCE',appearance:player.appearance},recipients);
  }

  window.addEventListener('pub:appearance-changed',event=>{
    const appearance=window.PubAvatar.validate(event.detail);
    if (!appearance) return;
    player.appearance=appearance;
    sendAppearance();
  });

  function syncSession() {
    const state = bridge.state;
    if (!state.ready || !state.me) return;
    if (localId !== state.me.id) {
      closeActions();pendingDance=false;afterStanding=null;
      localId = state.me.id;
      Object.assign(player, spawn(localId));
      destination = null;
    }
    const wanted = new Set([localId]);
    for (const participant of state.participants) {
      wanted.add(participant.id);
      if (participant.id !== localId && !remotes.has(participant.id)) {
        const start = spawn(participant.id);
        remotes.set(participant.id, { ...start, targetX: start.x, targetY: start.y,
          direction: 'down', walking: false, step: 0, updatedAt: 0, appearance: window.PubAvatar.defaults });
      }
      ensureLabel(participant.id);
    }
    for (const [id, label] of labels) {
      if (!wanted.has(id)) { label.remove(); labels.delete(id); bubbles.delete(id); }
    }
    for (const id of remotes.keys()) if (!wanted.has(id)) remotes.delete(id);
    actions.session(state);
    seating.session(state);
    const count = wanted.size;
    document.querySelector('.occupancy').textContent = `${count} ${count === 1 ? 'visitante' : 'visitantes'}`;
    const badge = document.querySelector('.prototype');
    badge.replaceChildren();
    badge.append(document.createElement('span'), 'Conectado a F4T');
    sendPosition();
    sendAppearance();
    bridge.send({ app: 'el-salon', version: 1, type: 'HELLO' });
  }

  window.addEventListener('f4t:session', syncSession);
  window.addEventListener('f4t:message', event => {
    const { from, data } = event.detail;
    const remote = remotes.get(from);
    if (!remote || data.app !== 'el-salon' || data.version !== 1) return;
    actions.receive(from,data);
    if (data.type === 'HELLO') { actions.sync(from);sendPosition([from]); sendAppearance([from]); return; }
    if (data.type === 'APPEARANCE') {
      const appearance=window.PubAvatar.validate(data.appearance);
      if (appearance) remote.appearance=appearance;
      return;
    }
    if (data.type === 'CHAT') {
      const now = performance.now();
      if (typeof data.text !== 'string' || data.text.length > 160
        || now - (remote.lastChatAt ?? -Infinity) < 800) return;
      const text = data.text.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
      if (!text) return;
      remote.lastChatAt = now;
      showBubble(from, text);
      return;
    }
    if (data.type !== 'POSITION' || !Number.isFinite(data.x) || !Number.isFinite(data.y)
      || typeof data.walking !== 'boolean' || !['up', 'down', 'left', 'right'].includes(data.direction)) return;
    if (seating.seatOf(from)) return;
    remote.targetX = Math.max(bounds.left, Math.min(bounds.right, data.x));
    remote.targetY = Math.max(bounds.top, Math.min(bounds.bottom, data.y));
    remote.direction = data.direction;
    remote.walking = data.walking;
    remote.updatedAt = performance.now();
  });

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  let backdrop = null;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function neon(text, x, y, color, size = 20) {
    ctx.save();
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = 'center';
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function bottle(x, y, color, height) {
    rect(x + 3, y - height - 7, 5, 8, color);
    rect(x + 2, y - height - 8, 7, 3, '#d6c5d2');
    rect(x, y - height, 12, height, color);
    rect(x + 2, y - height + 3, 2, height - 5, '#ffffff40');
    rect(x + 2, y - 10, 8, 5, '#f4e3c2b0');
  }

  function stool(x) {
    ctx.fillStyle = '#09071380';
    ctx.beginPath(); ctx.ellipse(x + 4, 328, 25, 7, 0, 0, Math.PI * 2); ctx.fill();
    rect(x - 3, 297, 6, 28, '#55516f');
    rect(x - 15, 322, 30, 5, '#71657f');
    rect(x - 17, 308, 34, 3, '#8e7590');
    rect(x - 22, 286, 44, 13, '#29203c');
    rect(x - 22, 283, 44, 9, '#b14d76');
    rect(x - 17, 283, 34, 3, '#ef83a3');
  }

  function drawRain(time) {
    ctx.save();
    ctx.beginPath(); ctx.rect(631, 91, 220, 136); ctx.clip();
    for (let i = 0; i < 36; i++) {
      const x = 629 + (i * 43) % 236;
      const y = 81 + ((i * 29 + time * 0.075) % 157);
      rect(x, y, 1, 8 + i % 9, i % 3 ? '#b1c8ef30' : '#f783ca50');
      rect(x - 1, y + 8 + i % 9, 1, 2, '#c3a9ed30');
    }
    ctx.restore();
  }

  function drawRoom(time) {
    if (backdrop) {
      ctx.drawImage(backdrop, 0, 0);
      drawRain(reducedMotion.matches ? 0 : time);
      return;
    }
    ctx.imageSmoothingEnabled = false;
    rect(0, 0, canvas.width, canvas.height, '#0f0b1b');
    const ambient = ctx.createRadialGradient(450, 200, 30, canvas.width / 2, canvas.height / 2, canvas.width * 0.7);
    ambient.addColorStop(0, '#32203f'); ambient.addColorStop(1, '#100c1b');
    ctx.fillStyle = ambient; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // A wider back wall and a deep, open floor for a larger group.
    rect(64, 59, canvas.width - 128, 240, '#21172c');
    for (let y = 66; y < 285; y += 20) {
      rect(65, y, canvas.width - 130, 1, '#39263e');
      for (let x = 64 + (y % 40 ? 0 : 32); x < canvas.width - 66; x += 64) rect(x, y, 1, 20, '#39263e');
    }
    rect(64, 285, canvas.width - 128, canvas.height - 325, '#201c30');
    ctx.save();
    ctx.beginPath(); ctx.rect(64, 285, canvas.width - 128, canvas.height - 325); ctx.clip();
    for (let row = 0; row < Math.ceil((canvas.height - 325) / 25); row++) {
      const y = 286 + row * 25;
      for (let col = 0; col < Math.ceil((canvas.width - 128) / 49); col++) {
        const x = 65 + col * 49;
        if ((row + col) % 2) rect(x, y, 48, 24, '#252034');
        rect(x, y + 24, 49, 1, '#3a2b47');
        rect(x + 48, y, 1, 25, '#34283f');
        if ((row * 17 + col * 7) % 19 === 0) rect(x + 5, y + 12, 19, 1, '#51415d');
      }
    }
    ctx.restore();
    rect(64, 280, canvas.width - 128, 5, '#a3478e');
    rect(64, 285, canvas.width - 128, 2, '#ec7db83a');
    rect(64, canvas.height - 40, canvas.width - 128, 8, '#090812');
    rect(64, canvas.height - 40, canvas.width - 128, 2, '#664069');
    // Backlit shelves, each bottle drawn from small rectangles.
    rect(107, 89, 428, 125, '#0c1020');
    for (const y of [145, 202]) {
      rect(110, y - 44, 422, 43, '#153647');
      rect(110, y - 43, 422, 3, '#286475');
      for (let i = 0; i < 18; i++) {
        const colors = ['#60c2b8', '#bd71b7', '#729bbd', '#d2a264', '#85a97f'];
        bottle(122 + i * 22, y - 6, colors[i % 5], 17 + (i * 7) % 15);
      }
      rect(103, y, 437, 7, '#211b32');
      rect(108, y, 427, 2, '#75dfd4');
      rect(109, y + 7, 425, 5, '#38878920');
    }
    neon('F4T PUB', 324, 76, '#ff83bd', 29);
    // A rainy city outside: layered silhouettes and a few lit windows.
    rect(617, 78, 248, 160, '#090c1c');
    rect(625, 85, 232, 147, '#29243d');
    rect(631, 91, 220, 136, '#252440');
    const buildingHeights = [82, 110, 63, 124, 92, 67, 111];
    buildingHeights.forEach((height, i) => {
      const x = 633 + i * 33;
      rect(x, 227 - height, 29, height, i % 2 ? '#17192c' : '#1c1c33');
      rect(x + 6, 222 - height, 2, 5, '#7f4b78');
      for (let row = 0; row < Math.floor(height / 12) - 1; row++) {
        for (let col = 0; col < 3; col++) {
          if ((row * 7 + col * 3 + i) % 4) rect(x + 5 + col * 7, 236 - height + row * 12, 3, 5,
            (row + i) % 3 ? '#557e9380' : '#dc8caa90');
        }
      }
    });
    rect(753, 114, 7, 49, '#e377b2');
    rect(755, 117, 2, 42, '#ffd0e8');
    rect(813, 166, 25, 11, '#c14e92');
    rect(816, 170, 18, 2, '#f7bdd6');
    rect(738, 87, 5, 144, '#3a314e');
    rect(625, 224, 232, 8, '#51405e');
    rect(618, 236, 247, 5, '#8b5580');
    // A warm pendant balances the cold neon.
    rect(571, 60, 2, 64, '#73617d');
    rect(551, 123, 42, 6, '#483449');
    rect(544, 129, 56, 9, '#b87868');
    rect(551, 138, 42, 4, '#ffd39b');
    const lamp = ctx.createRadialGradient(572, 146, 2, 572, 146, 95);
    lamp.addColorStop(0, '#f6bc6a30'); lamp.addColorStop(1, '#f6bc6a00');
    ctx.fillStyle = lamp; ctx.fillRect(477, 138, 190, 110);
    // Bar top, inset burgundy panels, footrail and chrome stools.
    rect(98, 231, 524, 53, '#352036');
    for (let x = 108; x < 615; x += 84) {
      rect(x, 237, 74, 38, '#54293f');
      rect(x + 4, 242, 66, 2, '#6d3656');
      rect(x + 7, 249, 2, 20, '#8b4262');
    }
    rect(91, 213, 540, 20, '#171426');
    rect(95, 211, 532, 5, '#8c6b8c');
    rect(94, 229, 535, 3, '#ee80b3');
    rect(94, 232, 535, 5, '#e67bb52a');
    rect(104, 283, 514, 6, '#171422');
    rect(120, 292, 481, 3, '#b18178');
    rect(128, 284, 3, 10, '#8d6a78'); rect(590, 284, 3, 10, '#8d6a78');
    [181, 307, 433, 559].forEach(stool);
    // Glassware, a till, and a quiet cat at the end of the counter.
    rect(147, 195, 32, 16, '#6c6379'); rect(151, 196, 24, 9, '#72bcbf');
    rect(154, 198, 12, 2, '#bbf6d4'); rect(161, 206, 3, 6, '#50445f');
    rect(267, 193, 16, 5, '#e7bdd1'); rect(270, 198, 10, 6, '#df82a4');
    rect(274, 204, 2, 7, '#d6b8d2'); rect(269, 210, 12, 2, '#d6b8d2');
    bottle(376, 210, '#8ac1ba', 20);
    rect(402, 191, 11, 21, '#a9a4c2'); rect(405, 188, 5, 3, '#d9c9de');
    rect(569, 199, 26, 12, '#171323'); rect(579, 190, 16, 13, '#171323');
    rect(579, 186, 4, 6, '#171323'); rect(591, 186, 4, 6, '#171323');
    rect(582, 195, 2, 2, '#a8efbf'); rect(590, 195, 2, 2, '#a8efbf');
    rect(563, 205, 9, 4, '#171323');
    // Booth and side table, kept outside the walkable floor.
    rect(716, 261, 150, 43, '#1a1424');
    rect(721, 258, 140, 27, '#67344d');
    rect(726, 261, 130, 3, '#a05a78');
    for (let x = 730; x < 855; x += 30) rect(x, 267, 2, 14, '#4d263e');
    rect(717, 286, 148, 17, '#8e4564');
    rect(721, 289, 140, 3, '#b36982');
    rect(719, 304, 8, 14, '#15101e'); rect(854, 304, 8, 14, '#15101e');
    rect(756, 310, 71, 7, '#96728f'); rect(788, 316, 6, 13, '#443b57');
    rect(771, 328, 39, 3, '#63506d');
    rect(779, 301, 6, 9, '#91c4c6'); rect(779, 304, 6, 4, '#e086a5');
    // A second lounge along the new right wall, above the walkable area.
    neon('LOUNGE', 1014, 101, '#83cfdb', 18);
    rect(931, 119, 170, 104, '#100f21');
    rect(936, 124, 160, 94, '#25203d');
    for (let i = 0; i < 6; i++) {
      const x = 945 + i * 24;
      const height = 28 + (i * 17) % 57;
      rect(x, 210 - height, 17, height, '#15182d');
      for (let y = 216 - height; y < 207; y += 11) rect(x + 5, y, 3, 4, i % 2 ? '#c97ba9' : '#6ca7bd');
    }
    rect(933, 218, 166, 3, '#4e8193');
    rect(927, 256, 180, 51, '#241829');
    rect(932, 252, 170, 29, '#67344d');
    rect(937, 255, 160, 3, '#a05a78');
    for (let x = 945; x < 1095; x += 31) rect(x, 264, 2, 15, '#4d263e');
    rect(930, 283, 174, 18, '#8e4564');
    rect(934, 286, 166, 3, '#b36982');
    rect(935, 305, 8, 15, '#15101e'); rect(1090, 305, 8, 15, '#15101e');
    rect(992, 309, 60, 6, '#96728f'); rect(1019, 315, 6, 14, '#443b57');
    rect(1004, 328, 35, 3, '#63506d');
    // A neon jukebox beside the bar.
    rect(84, 252, 43, 75, '#28162f'); rect(88, 247, 35, 7, '#cd709f'); rect(91, 244, 29, 4, '#f4a2cc'); rect(88, 257, 35, 29, '#3a3455');
    rect(92, 261, 27, 21, '#133b46'); rect(96, 266, 18, 2, '#6fcec6');
    rect(96, 272, 12, 2, '#82aaab'); rect(88, 290, 35, 7, '#5d3e64');
    rect(93, 291, 5, 3, '#f17cb4'); rect(116, 291, 3, 3, '#81e2db');
    rect(91, 303, 29, 18, '#242038');
    for (let y = 306; y < 319; y += 4) rect(95, y, 20, 1, '#47354f');
    // Soft pools of reflected neon on the walkable tiles.
    for (const [x, y, color] of [[342, 342, '#f465b01b'], [744, 349, '#78d8e51a'], [1030, 415, '#75c9e019']]) {
      const glow = ctx.createRadialGradient(x, y, 4, x, y, 190);
      glow.addColorStop(0, color); glow.addColorStop(1, '#00000000');
      ctx.fillStyle = glow; ctx.fillRect(65, 288, canvas.width - 130, canvas.height - 329);
    }
    rect(192, 377, 430, 2, '#bd65922b');
    rect(258, 403, 220, 1, '#d87aa12b');
    rect(713, 386, 83, 2, '#75d9df28');
    neon('STAY A LITTLE LONGER.', canvas.width / 2, canvas.height - 12, '#897492', 10);
    backdrop = document.createElement('canvas');
    backdrop.width = canvas.width; backdrop.height = canvas.height;
    backdrop.getContext('2d').drawImage(canvas, 0, 0);
    drawRain(reducedMotion.matches ? 0 : time);
  }

  function drawAvatar(avatar, id, time) {
    const state=actions.get(id);
    avatar.actions={...state,dancing:state.dancing&&!avatar.seat&&!avatar.walking};
    avatar.reducedMotion=reducedMotion.matches;
    window.PubAvatar.draw(ctx,avatar,time);
    placeLabel(id,avatar);
  }

  function frame(time) {
    const dt = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    actions.tick();seating.tick();
    const seatState=seating.view();
    const blocked = Boolean(player.seat || seatState.pending || (!seatState.ready && seatState.owner && seatState.epoch));
    const active = new Set(blocked ? [] : [...keys, ...heldPointers.values()]);
    let dx = Number(active.has('right')) - Number(active.has('left'));
    let dy = Number(active.has('down')) - Number(active.has('up'));
    if (dx || dy) { destination = null; approaching = null; }
    else if (destination && !blocked) {
      dx = destination.x - player.x;
      dy = destination.y - player.y;
      if (Math.hypot(dx, dy) <= speed * dt) {
        player.x = destination.x; player.y = destination.y;
        destination = null; dx = 0; dy = 0;
        if(approaching){const seat=approaching;approaching=null;seatStatus.textContent='Esperando confirmación…';seating.request(seat.id);}
      }
    }
    const magnitude = Math.hypot(dx, dy);
    player.walking = magnitude > 0;
    if (player.walking && !player.seat) {
      player.x = Math.max(bounds.left, Math.min(bounds.right, player.x + dx / magnitude * speed * dt));
      player.y = Math.max(bounds.top, Math.min(bounds.bottom, player.y + dy / magnitude * speed * dt));
      player.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      player.step += dt * 13;
    }
    drawRoom(time);
    if (destination) {
      ctx.strokeStyle = '#77e5e9bb'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(destination.x, destination.y, 10, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (bridge.state.ready) {
      const changed = !lastSent || player.x !== lastSent.x || player.y !== lastSent.y
        || player.walking !== lastSent.walking || player.direction !== lastSent.direction;
      const stopped = lastSent?.walking && !player.walking;
      if ((changed && (time - lastSentAt >= 100 || stopped)) || time - lastSentAt >= 2000) sendPosition();
    }
    const avatars = [{ avatar: player, id: localId || 'local' }];
    for (const [id, remote] of remotes) {
      if (remote.seat) { remote.walking=false; avatars.push({avatar:remote,id}); continue; }
      const distance = Math.hypot(remote.targetX - remote.x, remote.targetY - remote.y);
      const factor = 1 - Math.exp(-dt * 18);
      remote.x += (remote.targetX - remote.x) * factor;
      remote.y += (remote.targetY - remote.y) * factor;
      remote.walking = (remote.walking && time - remote.updatedAt < 500) || distance > 1;
      if (remote.walking) remote.step += dt * 13;
      avatars.push({ avatar: remote, id });
    }
    avatars.sort((a, b) => a.avatar.y - b.avatar.y);
    for (const { avatar, id } of avatars.filter(item=>item.avatar.seat)) drawAvatar(avatar,id,time);
    // Tabletops are in front of seated legs, but behind avatars walking on the floor.
    if(avatars.some(item=>item.avatar.seat?.type==='sofa')){
      rect(756,310,71,7,'#96728f');rect(779,301,6,9,'#91c4c6');rect(779,304,6,4,'#e086a5');
      rect(992,309,60,6,'#96728f');
    }
    for (const { avatar, id } of avatars.filter(item=>!item.avatar.seat)) drawAvatar(avatar,id,time);
    positionActions();
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', event => {
    if (document.querySelector('#avatar-editor')?.open) return;
    if (event.ctrlKey || event.metaKey || event.altKey || (/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(event.target.tagName) && event.target !== actionTrigger) || event.target.isContentEditable) return;
    const direction = directionKeys[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault(); keys.add(direction); moveAfterStanding(()=>{});
  });
  window.addEventListener('keyup', event => {
    const direction = directionKeys[event.key.toLowerCase()];
    if (direction) keys.delete(direction);
  });
  function releaseControls() { keys.clear(); heldPointers.clear(); previousTime = null; }
  window.addEventListener('blur', releaseControls);
  window.addEventListener('pub:avatar-editor-open',()=>{closeActions();pendingDance=false;releaseControls();destination=null;approaching=null;afterStanding=null;if(seating.view().pending?.type==='SEAT_REQUEST')seating.cancel();player.walking=false;});
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseControls(); });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * canvas.width / box.width;
    const y = (event.clientY - box.top) * canvas.height / box.height;
    if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return;
    moveAfterStanding(()=>{destination = { x, y };});
  });
  document.querySelectorAll('[data-direction]').forEach(button => {
    button.addEventListener('pointerdown', event => {
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      heldPointers.set(event.pointerId, button.dataset.direction); moveAfterStanding(()=>{destination = null;});
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, event => heldPointers.delete(event.pointerId)));
  });
  document.querySelector('#reset').addEventListener('click', () => {
    releaseControls(); destination = null;
    moveAfterStanding(()=>{Object.assign(player,{x:600,y:560,direction:'down',walking:false,step:0});sendPosition();});
  });
  const chatInput = document.querySelector('#chat-input');
  chatInput.addEventListener('focus', () => { releaseControls(); destination = null; approaching=null; });
  function sendChat() {
    const text = chatInput.value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 160);
    if (!text) return;
    const note = document.querySelector('#chat-note');
    if (bridge.embedded && !bridge.state.ready) {
      note.textContent = 'Esperando a que la habitación se conecte…'; return;
    }
    const now = performance.now();
    if (now - lastChatAt < 800) { note.textContent = 'Espera un instante antes de enviar otra frase.'; return; }
    lastChatAt = now;
    showBubble(localId || 'local', text);
    bridge.send({ app: 'el-salon', version: 1, type: 'CHAT', text });
    chatInput.value = '';
    note.textContent = bridge.state.ready
      ? 'Frase compartida. Desaparecerá en 12 segundos.'
      : 'Vista previa local. En F4T la verán quienes estén dentro de esta app.';
    chatInput.focus({ preventScroll: true });
  }
  document.querySelector('#chat-send').addEventListener('click', sendChat);
  chatInput.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    sendChat();
  });
  document.querySelector('#chat-send').disabled = false;
  document.querySelector('#chat-note').textContent = 'Chat listo · v0.13. Escribe y pulsa Enter o Decir.';
  if (!bridge.embedded) {actions.session({});seating.session({});}
  requestAnimationFrame(frame);
  bridge.connect();
})();
