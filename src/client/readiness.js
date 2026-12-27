import { getElement as $, setLocalizedText } from './ui.js';
import { isFaceDown, makeDetector, secondsRemaining } from './orientation.js';

export function createReadiness({ onPlay, onPause }) {
  const number = $('flipNumber');
  const preference = $('motionPreference');
  const sensorBtn = $('flipSensor');
  const countdownBtn = $('flipCountdown');
  const orientationSupported = typeof DeviceOrientationEvent !== 'undefined';
  const needsPermission =
    orientationSupported &&
    typeof DeviceOrientationEvent.requestPermission === 'function';
  let sensorPermission = null;
  let generation = 0;
  let timeout = null;
  let interval = null;
  let listener = null;
  let permissionPending = false;
  let faceDown = false;
  const downDetector = makeDetector(200);
  const upDetector = makeDetector(400, (beta, gamma) =>
    isFaceDown(180 - beta, gamma),
  );
  $('motionOptions').hidden = !needsPermission;
  function say(key) {
    setLocalizedText('flipStatus', key);
  }
  function stop() {
    generation++;
    clearTimeout(timeout);
    clearInterval(interval);
    timeout = null;
    interval = null;
    if (listener) {
      window.removeEventListener('deviceorientation', listener);
      listener = null;
    }
    downDetector.reset();
    upDetector.reset();
    number.hidden = true;
    sensorBtn.hidden = true;
    countdownBtn.hidden = true;
  }
  function enter() {
    if (faceDown) return;
    faceDown = true;
    downDetector.reset();
    upDetector.reset();
    try {
      navigator.vibrate?.(60);
    } catch {}
    onPlay();
  }
  function exit() {
    if (!faceDown) return;
    faceDown = false;
    downDetector.reset();
    upDetector.reset();
    onPause();
  }
  function startSensor() {
    stop();
    const token = generation;
    say('');
    let gotValid = false;
    listener = (event) => {
      if (token !== generation) return;
      const beta = event.beta,
        gamma = event.gamma;
      if (
        typeof beta !== 'number' ||
        typeof gamma !== 'number' ||
        !Number.isFinite(beta) ||
        !Number.isFinite(gamma)
      ) {
        downDetector.reset();
        upDetector.reset();
        return;
      }
      if (!gotValid) {
        gotValid = true;
        clearTimeout(timeout);
        timeout = null;
        sensorBtn.hidden = true;
        countdownBtn.hidden = true;
        say('');
      }
      const now = performance.now();
      if (isFaceDown(beta, gamma)) {
        upDetector.reset();
        if (!faceDown && downDetector.sample(beta, gamma, now)) enter();
      } else {
        downDetector.reset();
        if (faceDown && upDetector.sample(beta, gamma, now)) exit();
      }
    };
    window.addEventListener('deviceorientation', listener);
    timeout = setTimeout(() => {
      if (token !== generation || gotValid) return;
      if (needsPermission && sensorPermission === null) {
        sensorBtn.hidden = false;
        countdownBtn.hidden = false;
        say('Välj sensor eller nedräkning.');
      } else startCountdown();
    }, 1500);
  }
  function startCountdown() {
    stop();
    const token = generation;
    say('Nedräkning startad. Vänd mobilen.');
    const deadline = performance.now() + 3000;
    number.hidden = false;
    setLocalizedText('flipHelp', 'Ljudet startar när nedräkningen är klar.');
    const tick = () => {
      if (token !== generation) return;
      const remaining = secondsRemaining(deadline, performance.now());
      if (remaining === 0) {
        clearInterval(interval);
        interval = null;
        number.hidden = true;
        enter();
        return;
      }
      number.textContent = String(remaining);
    };
    tick();
    interval = setInterval(tick, 100);
  }
  async function requestSensor() {
    if (permissionPending || !needsPermission || sensorPermission === true)
      return;
    permissionPending = true;
    sensorBtn.disabled = true;
    preference.disabled = true;
    let granted = false;
    try {
      granted =
        (await DeviceOrientationEvent.requestPermission()) === 'granted';
    } catch {
      granted = false;
    }
    permissionPending = false;
    sensorBtn.disabled = false;
    preference.disabled = granted;
    sensorPermission = granted;
    preference.setAttribute('aria-pressed', String(granted));
    if (granted) {
      setLocalizedText('motionLabel', 'Rörelsesensor aktiv');
      $('motionHint').hidden = true;
      preference.removeAttribute('aria-describedby');
    }
    if (listener && !faceDown) {
      if (granted) startSensor();
      else startCountdown();
    }
  }
  preference.onclick = requestSensor;
  sensorBtn.onclick = requestSensor;
  countdownBtn.onclick = () => {
    startCountdown();
    $('flipTitle').focus({ preventScroll: true });
  };
  function handlePanel(id) {
    if (id === 'flipGate') {
      if (listener) {
        setLocalizedText('flipTitle', 'Vänd ned igen för att fortsätta');
        setLocalizedText(
          'flipHelp',
          'Ljudet är pausat. Vänd telefonen med skärmen nedåt för att lyssna igen.',
        );
        say('');
        return;
      }
      setLocalizedText('flipTitle', 'Vänd mobilen med skärmen nedåt');
      setLocalizedText(
        'flipHelp',
        'Ljudet startar när telefonen är vänd. Vänd tillbaka för att pausa.',
      );
      if (orientationSupported && sensorPermission !== false) startSensor();
      else startCountdown();
      return;
    }
    if (id === 'play') return;
    faceDown = false;
    stop();
  }
  return { handlePanel, stop };
}
