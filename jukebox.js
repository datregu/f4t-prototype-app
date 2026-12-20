(() => {
  'use strict';

  const bridge = window.F4T;
  const $ = selector => document.querySelector(selector);
  const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{11}$/.test(id);
  const now = () => performance.now();
  let media = { revision: 0, videoId: '', position: 0, playing: false, receivedAt: now() };
  let player = null;
  let playerReady = false;
  let playerPromise = null;
  let apiPromise = null;
  let loadedId = '';
  let owner = null;
  let lastRevision = -1;
  let soundEnabled = false;
  let blocked = false;
  let volume = 40;
  let lastRequest = -Infinity;
  let applyingUntil = 0;
  const peerRequests = new Map();

  function status(text) { $('#jukebox-status').textContent = text; }
  function isHost() { return !bridge.embedded || bridge.state.me?.role === 'OWNER'; }
  function ownerId() {
    return bridge.state.participants.find(p => p.role === 'OWNER')?.id
      || (bridge.state.me?.role === 'OWNER' ? bridge.state.me.id : null);
  }
  function targetPosition() {
    return Math.max(0, media.position + (media.playing ? (now() - media.receivedAt) / 1000 : 0));
  }
  function localPosition() {
    if (playerReady && loadedId === media.videoId) {
      const position = player.getCurrentTime();
      if (Number.isFinite(position) && position >= 0) return position;
    }
    return targetPosition();
  }

  function parseVideo(value) {
    const text = value.trim();
    if (validId(text)) return { videoId: text, position: 0 };
    let url;
    try { url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`); }
    catch { return null; }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    let id;
    const parts = url.pathname.split('/').filter(Boolean);
    if (url.hostname === 'youtu.be') id = parts[0];
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com',
      'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (['embed', 'shorts', 'live'].includes(parts[0])) id = parts[1];
    }
    if (!validId(id)) return null;
    const raw = url.searchParams.get('t') || url.searchParams.get('start') || '0';
    let position = 0;
    if (/^\d+$/.test(raw)) position = Number(raw);
    else if (/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.test(raw)) {
      const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
      position = Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
    }
    return { videoId: id, position: Math.min(position, 864000) };
  }

  function render() {
    const hasVideo = Boolean(media.videoId);
    const canControl = !bridge.embedded || (bridge.state.ready && Boolean(ownerId()));
    for (const id of ['#media-play', '#media-pause', '#media-restart']) $(id).disabled = !hasVideo || !canControl;
    $('#media-sync').disabled = !hasVideo;
    $('#current-track').textContent = hasVideo ? `YouTube · ${media.videoId}` : 'La TV espera tu selección.';
    if (hasVideo && playerReady && loadedId === media.videoId) {
      const title = player.getVideoData()?.title;
      if (typeof title === 'string' && title.trim()) $('#current-track').textContent = title.slice(0, 200);
    }
    $('#media-sound').textContent = blocked ? 'Activar reproducción' : soundEnabled ? 'Silenciar' : 'Activar sonido';
    if (!hasVideo) $('#tv-state').textContent = 'SIN SEÑAL';
  }

  function applySound() {
    if (!playerReady) return;
    player.setVolume(volume);
    if (!soundEnabled || volume === 0 || bridge.state.displayMode === 'MINIMIZED') player.mute();
    else player.unMute();
    render();
  }

  function loadAPI() {
    if (window.YT?.Player) return Promise.resolve();
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timer = setTimeout(fail, 15000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        apiPromise = null;
        reject(new Error('No se pudo cargar YouTube. Comprueba la conexión y vuelve a poner el enlace.'));
      }
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        resolve();
      };
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = fail;
      document.head.append(script);
    });
    return apiPromise;
  }

  function ensurePlayer() {
    if (playerReady) return Promise.resolve(player);
    if (playerPromise) return playerPromise;
    $('#tv-state').textContent = 'CARGANDO';
    playerPromise = loadAPI().then(() => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('La TV no responde. Vuelve a abrir la app y prueba de nuevo.')), 20000);
      player = new window.YT.Player('youtube-player', {
        host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
        playerVars: { origin: location.origin, playsinline: 1, autoplay: 0, rel: 0 },
        events: {
          onReady(event) {
            clearTimeout(timer);
            player = event.target;
            playerReady = true;
            const iframe = player.getIframe();
            iframe.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
            iframe.setAttribute('allowfullscreen', '');
            iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
            iframe.title = 'YouTube · TV compartida de F4T Pub';
            applySound();
            resolve(player);
          },
          onStateChange(event) {
            const labels = { '-1': 'LISTO', 0: 'FINALIZADO', 1: 'REPRODUCIENDO', 2: 'EN PAUSA', 3: 'CARGANDO', 5: 'LISTO' };
            $('#tv-state').textContent = labels[event.data] || 'LISTO';
            render();
            if (event.data === 0 && isHost() && media.playing) change('PAUSE');
            else if (isHost() && loadedId === media.videoId && now() > applyingUntil
              && [1, 2].includes(event.data) && (event.data === 1) !== media.playing) {
              change(event.data === 1 ? 'PLAY' : 'PAUSE');
            }
          },
          onAutoplayBlocked() {
            blocked = true;
            render();
            status('Tu navegador ha detenido la reproducción automática. Pulsa «Activar reproducción».');
          },
          onError(event) {
            $('#tv-state').textContent = 'NO DISPONIBLE';
            status(event.data === 153
              ? 'YouTube no puede verificar este reproductor. Abre la app desde su URL HTTPS y comprueba los permisos del navegador.'
              : 'YouTube no permite reproducir este vídeo aquí o ya no está disponible. Prueba otro enlace.');
          },
        },
      });
    })).catch(error => {
      playerPromise = null;
      $('#tv-state').textContent = 'SIN CONEXIÓN';
      throw error;
    });
    return playerPromise;
  }

  async function applyPlayback(force = false) {
    if (!media.videoId) return;
    try {
      await ensurePlayer();
      const position = targetPosition();
      applySound();
      $('#tv-empty').hidden = true;
      applyingUntil = now() + 1000;
      if (loadedId !== media.videoId) {
        loadedId = media.videoId;
        const video = { videoId: loadedId, startSeconds: position };
        if (media.playing) player.loadVideoById(video);
        else player.cueVideoById(video);
      } else {
        if (force || Math.abs(player.getCurrentTime() - position) > 2) player.seekTo(position, true);
        const state = player.getPlayerState();
        if (media.playing && state !== 1 && state !== 3 && !blocked) player.playVideo();
        else if (!media.playing && state !== 2 && state !== 5) player.pauseVideo();
      }
      render();
    } catch (error) { status(error.message); }
  }

  function snapshot() {
    // Positions are relative to receipt; participant clocks need not agree.
    return { revision: media.revision, videoId: media.videoId,
      position: targetPosition(), playing: media.playing };
  }
  function publish(recipients) {
    bridge.send({ app: 'el-salon', version: 1, type: 'MEDIA_STATE', state: snapshot() }, recipients);
  }

  function change(action, video) {
    if (!isHost()) return;
    let position = localPosition();
    let playing = media.playing;
    let videoId = media.videoId;
    if (action === 'LOAD') {
      if (!validId(video?.videoId) || !Number.isFinite(video.position) || video.position < 0 || video.position > 864000) return;
      videoId = video.videoId; position = video.position; playing = true;
    } else {
      if (!media.videoId) return;
      if (action === 'PLAY') playing = true;
      else if (action === 'PAUSE') playing = false;
      else if (action === 'RESTART') { position = 0; playing = true; }
      else return;
    }
    media = { revision: media.revision + 1, videoId, position, playing, receivedAt: now() };
    blocked = false;
    render();
    publish();
    applyPlayback(action === 'RESTART' || action === 'LOAD');
  }

  function request(action, video) {
    if (now() - lastRequest < 300) return;
    if (bridge.embedded && !bridge.state.ready) { status('Esperando conexión con la sala de F4T…'); return; }
    if (bridge.embedded && !ownerId()) { status('El creador de la sesión ha salido. Vuelve a abrir la app para iniciar una sesión nueva.'); return; }
    lastRequest = now();
    if (isHost()) change(action, video);
    else bridge.send({ app: 'el-salon', version: 1, type: 'MEDIA_REQUEST', action, video }, [ownerId()]);
    status(isHost() ? 'La selección y los controles se comparten con el pub. Cada persona controla su sonido.'
      : 'Petición enviada a la TV compartida. Cada persona controla su sonido.');
  }

  function validState(value) {
    return value && Number.isSafeInteger(value.revision) && value.revision >= 0
      && (value.videoId === '' || validId(value.videoId)) && typeof value.playing === 'boolean'
      && Number.isFinite(value.position) && value.position >= 0 && value.position <= 864000;
  }

  window.addEventListener('f4t:message', event => {
    const { from, data } = event.detail;
    if (data.app !== 'el-salon' || data.version !== 1) return;
    if (data.type === 'MEDIA_HELLO' && isHost()) { publish([from]); return; }
    if (data.type === 'MEDIA_REQUEST' && isHost()) {
      if (now() - (peerRequests.get(from) ?? -Infinity) < 250) return;
      peerRequests.set(from, now());
      change(data.action, data.video);
      return;
    }
    if (data.type !== 'MEDIA_STATE' || isHost() || from !== ownerId() || !validState(data.state)) return;
    if (data.state.revision < lastRevision) return;
    const changed = data.state.revision > lastRevision;
    lastRevision = data.state.revision;
    media = { ...data.state, receivedAt: now() };
    render();
    applyPlayback(changed);
  });

  function sessionChanged() {
    if (!bridge.state.ready) return;
    const nextOwner = ownerId();
    if (owner !== nextOwner) { owner = nextOwner; lastRevision = -1; }
    for (const id of peerRequests.keys()) {
      if (!bridge.state.participants.some(p => p.id === id)) peerRequests.delete(id);
    }
    if (isHost()) publish();
    else if (owner) bridge.send({ app: 'el-salon', version: 1, type: 'MEDIA_HELLO' }, [owner]);
    else status('El creador de la sesión ha salido. El vídeo sigue localmente; abre una sesión nueva para cambiarlo.');
    render();
  }
  window.addEventListener('f4t:session', sessionChanged);
  window.addEventListener('f4t:display', applySound);

  const search = $('#youtube-search');
  const searchLink = $('#youtube-search-link');
  search.addEventListener('input', () => {
    searchLink.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(search.value.trim())}`;
  });
  searchLink.addEventListener('click', event => {
    if (!search.value.trim()) { event.preventDefault(); search.focus(); status('Escribe un artista, canción o vídeo para buscar.'); return; }
    status('Busca en la pestaña de YouTube, copia el enlace del vídeo y pégalo en «Ponlo para todos».');
  });
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); searchLink.click(); }
  });
  function loadSelection() {
    const video = parseVideo($('#youtube-url').value);
    if (!video) { status('Pega un enlace válido a un vídeo de YouTube (youtube.com o youtu.be).'); return; }
    soundEnabled = true;
    applySound();
    request('LOAD', video);
  }
  $('#youtube-load').addEventListener('click', loadSelection);
  $('#youtube-url').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); loadSelection(); }
  });
  $('#media-play').addEventListener('click', () => request('PLAY'));
  $('#media-pause').addEventListener('click', () => request('PAUSE'));
  $('#media-restart').addEventListener('click', () => request('RESTART'));
  $('#media-sync').addEventListener('click', () => { blocked = false; applyPlayback(true); });
  $('#media-sound').addEventListener('click', () => {
    if (bridge.state.displayMode === 'MINIMIZED') { status('Vuelve a la vista normal para activar el sonido.'); return; }
    soundEnabled = blocked ? true : !soundEnabled;
    blocked = false;
    applySound();
    render();
    if (soundEnabled && media.videoId && media.playing) applyPlayback(true);
    status(soundEnabled ? 'Sonido activado solo para ti.' : 'TV silenciada solo para ti.');
  });
  $('#media-volume').addEventListener('input', event => {
    volume = Math.max(0, Math.min(100, Number(event.target.value) || 0));
    $('#volume-value').textContent = `${volume}%`;
    applySound();
  });
  $('#open-jukebox').addEventListener('click', () => {
    $('#jukebox').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
    $('#youtube-url').focus({ preventScroll: true });
  });

  setInterval(() => {
    if (!media.videoId || !media.playing || !isHost() || (bridge.embedded && !bridge.state.ready)) return;
    if (playerReady && loadedId === media.videoId) {
      media.position = localPosition(); media.receivedAt = now();
    }
    publish();
  }, 3000);
  sessionChanged();
  render();
})();
