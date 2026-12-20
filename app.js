(() => {
  'use strict';

  const canvas = document.querySelector('#room');
  const ctx = canvas.getContext('2d');
  const keys = new Set();
  const heldPointers = new Map();
  const bounds = { left: 110, right: 850, top: 240, bottom: 540 };
  const player = { x: 480, y: 390, direction: 'down', walking: false, step: 0 };
  let destination = null;
  let previousTime = null;
  const speed = 155;
  const directionKeys = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function plant(x, y) {
    ctx.fillStyle = '#59664925';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 3, 23, 8, 0, 0, Math.PI * 2); ctx.fill();
    rect(x - 13, y - 25, 26, 22, '#b67450');
    rect(x - 16, y - 29, 32, 7, '#cd9166');
    rect(x - 3, y - 68, 6, 40, '#5e7950');
    rect(x - 22, y - 61, 20, 10, '#7b9660');
    rect(x - 15, y - 51, 15, 11, '#658451');
    rect(x + 3, y - 73, 16, 11, '#799b60');
    rect(x + 3, y - 56, 23, 10, '#54774b');
    rect(x - 10, y - 82, 13, 17, '#6c8c53');
  }

  function drawRoom() {
    rect(0, 0, 960, 600, '#cdd7be');
    // A compact room framed by a soft green backdrop.
    rect(92, 178, 782, 384, '#849a7025');
    rect(80, 84, 800, 132, '#e8e7d0');
    rect(80, 204, 800, 12, '#aeb89b');
    rect(80, 216, 800, 340, '#d7c6a1');
    for (let row = 0; row < 10; row++) {
      const y = 216 + row * 34;
      rect(80, y, 800, 1, '#beae8b');
      for (let x = 80 + (row % 2 ? 80 : 0); x < 880; x += 160) {
        rect(x, y, 1, 34, '#beae8b');
      }
    }
    rect(80, 556, 800, 8, '#b1a17f');
    // Window and a little slice of the outside.
    rect(161, 99, 132, 98, '#bec5ab');
    rect(167, 103, 120, 84, '#a8c9c1');
    rect(173, 109, 108, 72, '#c1d9cb');
    rect(173, 154, 108, 27, '#9eb692');
    rect(173, 163, 46, 18, '#86a67f');
    rect(233, 146, 48, 35, '#90ad83');
    rect(224, 105, 6, 80, '#eeeacf');
    rect(170, 142, 113, 5, '#eeeacf');
    rect(157, 187, 140, 10, '#f4ecd2');
    // Framed wall art.
    rect(682, 115, 59, 65, '#b19b77');
    rect(687, 120, 49, 55, '#f4ecd4');
    rect(698, 143, 12, 22, '#79956a');
    rect(711, 136, 13, 29, '#9baf7d');
    rect(707, 128, 9, 9, '#dca46c');
    // A rug with an open, walkable center.
    rect(330, 330, 300, 144, '#b3ad872e');
    rect(327, 324, 300, 144, '#b6bf95');
    rect(334, 331, 286, 130, '#c7ceaa');
    ctx.strokeStyle = '#a4b082'; ctx.lineWidth = 2;
    ctx.strokeRect(345, 342, 264, 108);
    for (let y = 334; y < 465; y += 9) { rect(321, y, 6, 2, '#aab78e'); rect(627, y, 6, 2, '#aab78e'); }
    plant(121, 233);
    plant(833, 233);
  }

  function drawAvatar(time) {
    const moving = player.walking;
    const stride = moving ? Math.sin(player.step) : 0;
    const bounce = moving ? Math.abs(stride) * 2 : Math.sin(time / 650) * 0.6;
    ctx.fillStyle = '#46543b35';
    ctx.beginPath(); ctx.ellipse(player.x, player.y + 2, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(Math.round(player.x), Math.round(player.y - bounce));
    const skin = '#e8b289';
    const leftFoot = Math.round(stride * 4);
    // Feet, trousers, arms and a rust colored sweater.
    rect(-10, -14, 8, 12 + leftFoot, '#3f4b51');
    rect(2, -14, 8, 12 - leftFoot, '#3f4b51');
    rect(-12, -4 + leftFoot, 11, 5, '#f1e6ce');
    rect(2, -4 - leftFoot, 11, 5, '#f1e6ce');
    rect(-16, -33 - leftFoot / 2, 7, 17, '#b56c47');
    rect(9, -33 + leftFoot / 2, 7, 17, '#b56c47');
    rect(-16, -20 - leftFoot / 2, 7, 7, skin);
    rect(9, -20 + leftFoot / 2, 7, 7, skin);
    rect(-10, -36, 20, 25, '#ce8757');
    rect(-7, -33, 3, 19, '#df9b68');
    rect(-4, -40, 8, 8, skin);
    rect(-12, -61, 24, 23, skin);
    rect(-15, -54, 4, 10, skin);
    rect(11, -54, 4, 10, skin);
    rect(-12, -66, 24, 10, '#564337');
    rect(-15, -61, 7, 15, '#564337');
    rect(8, -61, 7, 11, '#564337');
    rect(-6, -68, 15, 5, '#564337');
    if (player.direction === 'up') {
      rect(-11, -59, 22, 16, '#564337');
    } else {
      const offset = player.direction === 'left' ? -4 : player.direction === 'right' ? 4 : 0;
      rect(-6 + offset, -52, 3, 4, '#433e34');
      rect(4 + offset, -52, 3, 4, '#433e34');
      rect(-2 + offset, -43, 5, 2, '#ad7256');
    }
    ctx.font = '500 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#fcfbef';
    ctx.beginPath(); ctx.roundRect(-20, -94, 40, 20, 6); ctx.fill();
    ctx.fillStyle = '#556448'; ctx.fillText('Tú', 0, -80);
    ctx.restore();
  }

  function frame(time) {
    const dt = previousTime === null ? 0 : Math.min((time - previousTime) / 1000, 0.05);
    previousTime = time;
    const active = new Set([...keys, ...heldPointers.values()]);
    let dx = Number(active.has('right')) - Number(active.has('left'));
    let dy = Number(active.has('down')) - Number(active.has('up'));
    if (dx || dy) destination = null;
    else if (destination) {
      dx = destination.x - player.x;
      dy = destination.y - player.y;
      if (Math.hypot(dx, dy) <= speed * dt) {
        player.x = destination.x; player.y = destination.y;
        destination = null; dx = 0; dy = 0;
      }
    }
    const magnitude = Math.hypot(dx, dy);
    player.walking = magnitude > 0;
    if (player.walking) {
      player.x = Math.max(bounds.left, Math.min(bounds.right, player.x + dx / magnitude * speed * dt));
      player.y = Math.max(bounds.top, Math.min(bounds.bottom, player.y + dy / magnitude * speed * dt));
      player.direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      player.step += dt * 13;
    }
    drawRoom();
    if (destination) {
      ctx.strokeStyle = '#6f865e88'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(destination.x, destination.y, 10, 5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawAvatar(time);
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable) return;
    const direction = directionKeys[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault(); keys.add(direction);
  });
  window.addEventListener('keyup', event => {
    const direction = directionKeys[event.key.toLowerCase()];
    if (direction) keys.delete(direction);
  });
  function releaseControls() { keys.clear(); heldPointers.clear(); previousTime = null; }
  window.addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseControls(); });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) * canvas.width / box.width;
    const y = (event.clientY - box.top) * canvas.height / box.height;
    if (x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom) return;
    destination = { x, y };
  });
  document.querySelectorAll('[data-direction]').forEach(button => {
    button.addEventListener('pointerdown', event => {
      event.preventDefault(); button.setPointerCapture(event.pointerId);
      destination = null; heldPointers.set(event.pointerId, button.dataset.direction);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => button.addEventListener(type, event => heldPointers.delete(event.pointerId)));
  });
  document.querySelector('#reset').addEventListener('click', () => {
    releaseControls(); destination = null;
    Object.assign(player, { x: 480, y: 390, direction: 'down', walking: false, step: 0 });
  });
  requestAnimationFrame(frame);
})();
