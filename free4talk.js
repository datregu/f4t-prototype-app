(() => {
  'use strict';

  // Standalone mode continues to work without a parent application.
  if (window.parent === window) return;

  const parentOrigin = 'https://www.free4talk.com';
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== parentOrigin) return;
    const message = event.data;
    if (!message || typeof message !== 'object') return;

    if (message.cmd === 'DISPLAY_MODE') {
      if (message.data !== 'NORMAL' && message.data !== 'MINIMIZED') return;
      document.documentElement.dataset.displayMode = message.data;
      // This prototype has no audio output.
    }

    if (message.cmd === 'READY') {
      document.documentElement.dataset.free4talk = 'ready';
      const badge = document.querySelector('.prototype');
      if (badge) {
        badge.replaceChildren();
        badge.append(document.createElement('span'), 'Prototipo en F4T');
      }
    }
  });

  window.parent.postMessage({ cmd: 'READY' }, parentOrigin);
})();
