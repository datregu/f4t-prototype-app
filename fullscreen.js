(() => {
  'use strict';

  const root = document.querySelector('#pub-app');
  const button = document.querySelector('#fullscreen-toggle');
  const label = button.querySelector('.fullscreen-label');
  const status = document.querySelector('#view-status');
  const viewport = document.querySelector('.stage-viewport');
  const stage = document.querySelector('.room-stage');
  const canvas = document.querySelector('#room');
  const embedded = window.parent !== window;
  let mode = null;
  let busy = false;
  let previousOverflow = '';
  let previousScroll = { x: 0, y: 0 };
  let returnFocus = button;

  function canFullscreen() {
    return typeof root.requestFullscreen === 'function' && document.fullscreenEnabled !== false;
  }

  function updateButton() {
    button.disabled = busy || (mode === 'frame' && !canFullscreen());
  }

  function fitRoom() {
    if (mode && window.innerWidth > 760 && window.innerHeight > 480) {
      const width = Math.min(viewport.clientWidth, viewport.clientHeight * canvas.width / canvas.height);
      stage.style.width = `${width}px`;
      stage.style.height = `${width * canvas.height / canvas.width}px`;
    } else {
      stage.style.removeProperty('width');
      stage.style.removeProperty('height');
    }
    if (mode) {
      const box = viewport.getBoundingClientRect();
      const app = root.getBoundingClientRect();
      root.style.setProperty('--touch-top', `${Math.max(52, box.top - app.top + root.scrollTop + box.height - 150)}px`);
      root.style.setProperty('--touch-left', `${box.left - app.left + 12}px`);
    }
  }

  function activate(nextMode) {
    if (!mode) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    mode = nextMode;
    root.classList.add('is-immersive');
    root.dataset.viewMode = mode;
    const temporary = nextMode !== 'frame';
    button.setAttribute('aria-pressed', String(temporary));
    button.setAttribute('aria-label', temporary ? 'Salir de la vista ampliada' : 'Entrar en pantalla completa');
    button.title = temporary ? 'Volver a la vista anterior'
      : canFullscreen() ? 'Entrar en pantalla completa' : 'F4T no concede permiso de pantalla completa. El pub ya ocupa todo el iframe.';
    label.textContent = temporary ? 'Salir' : 'Pantalla completa';
    status.hidden = nextMode === 'native';
    status.textContent = nextMode === 'frame' ? 'Ajustado al iframe' : nextMode === 'expanded' ? 'Vista ampliada' : '';
    status.title = nextMode === 'frame' ? 'La sala se adapta automáticamente a todo el ancho y alto disponibles en F4T.'
      : nextMode === 'expanded' ? 'El navegador no permite pantalla completa. La vista ocupa el espacio disponible en esta página.' : '';
    updateButton();
    requestAnimationFrame(fitRoom);
  }

  function restore() {
    if (!mode) return;
    if (embedded) {
      activate('frame');
      returnFocus?.focus({ preventScroll: true });
      return;
    }
    mode = null;
    root.classList.remove('is-immersive');
    delete root.dataset.viewMode;
    document.body.style.overflow = previousOverflow;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', 'Entrar en pantalla completa');
    button.title = 'Entrar en pantalla completa';
    label.textContent = 'Pantalla completa';
    status.hidden = true;
    status.textContent = '';
    fitRoom();
    returnFocus?.focus({ preventScroll: true });
    window.scrollTo({ left: previousScroll.x, top: previousScroll.y, behavior: 'instant' });
  }

  async function exit() {
    if (mode === 'native' && document.fullscreenElement) {
      await document.exitFullscreen();
      // fullscreenchange restores the layout after the browser leaves fullscreen.
      if (!document.fullscreenElement) restore();
    } else restore();
  }

  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    button.disabled = true;
    try {
      if (mode && mode !== 'frame') await exit();
      else {
        previousScroll = { x: window.scrollX, y: window.scrollY };
        returnFocus = document.activeElement;
        if (!canFullscreen()) activate(embedded ? 'frame' : 'expanded');
        else {
          try {
            await root.requestFullscreen();
            if (document.fullscreenElement === root) activate('native');
          } catch {
            // This changes only our own iframe layout; it does not escape its permissions.
            activate(embedded ? 'frame' : 'expanded');
          }
        }
      }
    } catch {
      status.hidden = false;
      status.textContent = 'Pulsa Esc para salir';
    } finally {
      busy = false;
      updateButton();
      if (!mode || mode === 'frame') returnFocus?.focus({ preventScroll: true });
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === root) activate('native');
    else if (!document.fullscreenElement && mode === 'native') restore();
  });
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.isComposing || !mode || mode === 'frame' || document.querySelector('#avatar-editor')?.open || document.querySelector('#avatar-action-menu')?.hidden === false) return;
    if (mode === 'expanded') { event.preventDefault(); restore(); }
    else exit().catch(() => { if (!document.fullscreenElement) restore(); });
  });
  window.addEventListener('f4t:display', event => {
    if (event.detail === 'MINIMIZED' && mode && mode !== 'frame') exit().catch(() => {
      status.hidden = false;
      status.textContent = 'Pulsa Esc para salir';
    });
  });
  window.addEventListener('resize', fitRoom);
  if ('ResizeObserver' in window) new ResizeObserver(fitRoom).observe(viewport);
  if (embedded) activate('frame');
})();
