import { getElement as $, setLocalizedText } from './ui.js';
import { hasTranslation } from './translations.js';

export function createPlayer({ showPanel }) {
  let player = null;
  let playerPromise = null;
  let playToken = 0;
  let playAttempt = 0;
  let currentUrl = '';
  let apiPromise = null;
  let cardPromise = null;
  let playbackRequested = false;

  function clearPlayer() {
    playerPromise = null;
    if (player) {
      try {
        player.destroy();
      } catch {}
      player = null;
    }
    $('mount').innerHTML = '';
  }

  function stopPlayer() {
    playToken++;
    playbackRequested = false;
    clearPlayer();
    $('playerbox').hidden = true;
    $('playerConsent').hidden = true;
    $('openPlayer').disabled = false;
    currentUrl = '';
    cardPromise = null;
  }

  function loadYouTubeApi() {
    if (window.YT?.Player) return Promise.resolve();
    if (apiPromise) return apiPromise;
    apiPromise = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve;
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.onerror = () => {
        apiPromise = null;
        reject(new Error('YouTube kunde inte laddas.'));
      };
      document.head.appendChild(script);
      setTimeout(() => {
        if (!window.YT?.Player) {
          apiPromise = null;
          reject(new Error('YouTube svarade inte.'));
        }
      }, 15000);
    });
    return apiPromise;
  }
  function setState(title, description = '', state = '') {
    $('play').dataset.state = state;
    setLocalizedText('playTitle', title);
    setLocalizedText('playStatus', description);
  }
  function fail(message) {
    clearPlayer();
    setState(
      'Kunde inte spela upp ljud',
      hasTranslation(message) ? message : 'Klippet kunde inte startas.',
      'error',
    );
    $('playerbox').hidden = true;
    $('playerConsent').hidden = false;
    setLocalizedText('openPlayerLabel', 'Försök igen');
    $('openPlayer').disabled = false;
  }

  function prefetchCard(url) {
    const cardId = url.split('/').pop();
    const request = fetch('/api/resolve?id=' + encodeURIComponent(cardId)).then(
      (response) => {
        if (!response.ok)
          throw new Error(
            'Kortet kunde inte laddas. Öppna originalspelaren och försök igen.',
          );
        return response.json();
      },
    );
    cardPromise = request;
    request.catch(() => {
      if (cardPromise === request) cardPromise = null;
    });
    return request;
  }
  // Create the player while the phone is still being turned, so the only
  // work left on face-down is playVideo().
  function warmPlayer() {
    if (!currentUrl || playerPromise) return;
    const token = playToken;
    const pending = preparePlayer(token);
    playerPromise = pending;
    const discard = () => {
      if (playerPromise !== pending) return;
      playerPromise = null;
      clearPlayer();
    };
    pending.then((readyPlayer) => {
      if (!readyPlayer) discard();
    }, discard);
  }
  function loadCard(url) {
    stopPlayer();
    currentUrl = url;
    $('official').href = url;
    prefetchCard(url);
    loadYouTubeApi().catch(() => {});
    warmPlayer();
    showPanel('flipGate');
  }

  async function preparePlayer(token) {
    const data = await (cardPromise ?? prefetchCard(currentUrl));
    await loadYouTubeApi();
    if (token !== playToken) return null;
    $('mount').innerHTML = '<div id="yt"></div>';
    return new Promise((resolve, reject) => {
      const readyTimeout = setTimeout(
        () => reject(new Error('YouTube svarade inte.')),
        4000,
      );
      player = new window.YT.Player('yt', {
        height: '100%',
        width: '100%',
        videoId: data.videoId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          playsinline: 1,
          start: data.start || 0,
          rel: 0,
          origin: location.origin,
        },
        events: {
          onReady: (e) => {
            clearTimeout(readyTimeout);
            resolve(e.target);
          },
          onStateChange: (e) => {
            if (token !== playToken) return;
            const state = e.data;
            if (state === 1) {
              setState('Spelar ljud');
              $('playerConsent').hidden = true;
            } else if (state === 2)
              setState('Pausad');
            else if (state === 0)
              setState(
                'Uppspelningen är klar',
                'Spela igen eller skanna nästa kort.',
              );
            else if (state === 3) setState('Laddar ljudet…');
          },
          onError: () => {
            clearTimeout(readyTimeout);
            resolve(null);
            if (token === playToken)
              fail('YouTube tillåter inte uppspelning av det här klippet här.');
          },
        },
      });
    });
  }

  /* Called on face-down. */
  async function beginPlayback() {
    if (!currentUrl) return;
    const token = playToken;
    const attempt = ++playAttempt;
    playbackRequested = true;
    const playerButtonFocused = document.activeElement === $('openPlayer');
    $('playerbox').hidden = false;
    $('playerConsent').hidden = true;
    setState('Laddar ljudet…');
    showPanel('play');
    if (playerButtonFocused) $('playTitle').focus({ preventScroll: true });
    try {
      const readyPlayer = await (playerPromise ??= preparePlayer(token));
      const canPlay = () =>
        readyPlayer &&
        player === readyPlayer &&
        token === playToken &&
        attempt === playAttempt &&
        playbackRequested;
      if (!canPlay()) return;
      try {
        readyPlayer.unMute();
      } catch {}
      readyPlayer.playVideo();
      setTimeout(() => {
        if (!canPlay()) return;
        let state = -1;
        try {
          state = readyPlayer.getPlayerState();
        } catch {}
        if (state === -1 || state === 5) {
          $('playerConsent').hidden = false;
          setLocalizedText('openPlayerLabel', 'Spela upp');
          setState('Redo att spela');
        }
      }, 1500);
    } catch (err) {
      if (token === playToken && attempt === playAttempt)
        fail(err.message || 'Klippet kunde inte startas.');
    }
  }
  /* Called on face-up: pause, hide, keep the iframe alive. */
  function endPlayback() {
    playbackRequested = false;
    if (player?.pauseVideo) {
      try {
        player.pauseVideo();
      } catch {}
    }
    $('playerbox').hidden = true;
    if (currentUrl && $('play').classList.contains('active'))
      showPanel('flipGate');
  }
  return { loadCard, beginPlayback, endPlayback, stop: stopPlayer };
}
