(() => {
  'use strict';

  const origin = 'https://www.free4talk.com';
  const embedded = window.parent !== window;
  const state = { me: null, participants: [], ready: false, displayMode: 'NORMAL' };
  let started = false;
  const validParticipant = value => value && typeof value.id === 'string'
    && value.id.length > 0 && value.id.length <= 256 && !value.id.includes('|')
    && (value.role === 'OWNER' || value.role === 'GUEST');

  function notify(type, detail) {
    window.dispatchEvent(new CustomEvent(`f4t:${type}`, { detail }));
  }

  window.F4T = {
    state,
    embedded,
    connect() {
      if (!embedded || started) return;
      started = true;
      window.parent.postMessage({ cmd: 'READY' }, origin);
    },
    send(data, recipients) {
      if (!state.ready || !state.me) return;
      const available = state.participants.map(p => p.id).filter(id => id !== state.me.id);
      const to = recipients ? available.filter(id => recipients.includes(id)) : available;
      if (!to.length) return;
      window.parent.postMessage({ cmd: 'MESSAGE', protocol: 'TCP', to: to.join('|'), data }, origin);
    },
    createName(id) {
      const iframe = document.createElement('iframe');
      const params = new URLSearchParams({
        type: 'name', id, fontSize: '12px', fontWeight: '600',
        fontFamily: 'sans-serif', color: '#334b3c', textAlign: 'center',
        lineHeight: '22px', width: '100%', whiteSpace: 'nowrap',
        overflow: 'hidden', textOverflow: 'ellipsis',
      });
      iframe.src = `${origin}/external-app-client.html?${params}`;
      iframe.title = 'Nombre del participante de Free4Talk';
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      iframe.tabIndex = -1;
      return iframe;
    },
  };

  window.addEventListener('message', event => {
    if (!embedded || event.source !== window.parent || event.origin !== origin) return;
    const message = event.data;
    if (!message || typeof message !== 'object') return;
    switch (message.cmd) {
      case 'ME':
        if (!validParticipant(message.data)) return;
        state.me = { id: message.data.id, role: message.data.role };
        notify('session', state);
        break;
      case 'PARTICIPANT_LIST':
        if (!Array.isArray(message.data)) return;
        state.participants = [...new Map(message.data.filter(validParticipant)
          .map(p => [p.id, { id: p.id, role: p.role }])).values()];
        notify('session', state);
        break;
      case 'DISPLAY_MODE':
        if (!['NORMAL', 'MINIMIZED'].includes(message.data)) return;
        state.displayMode = message.data;
        document.documentElement.dataset.displayMode = message.data;
        // The app never produces audio, including while minimized.
        break;
      case 'READY':
        if (state.ready || !state.me) return;
        state.ready = true;
        notify('session', state);
        break;
      case 'MESSAGE':
        if (!state.ready || message.from === state.me?.id
          || !state.participants.some(p => p.id === message.from)) return;
        if (!message.data || typeof message.data !== 'object') return;
        notify('message', { from: message.from, data: message.data });
        break;
    }
  });
})();
