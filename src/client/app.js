import {
  displayPanel,
  getElement as $,
  initUi,
  setLocalizedText,
} from './ui.js';
import { createScanner, parseCardUrl } from './scanner.js';
import { createPlayer } from './player.js';
import { createReadiness } from './readiness.js';

initUi();

const player = createPlayer({ showPanel });
const scanner = createScanner({ onScan: openCard });
const readiness = createReadiness({
  onPlay: player.beginPlayback,
  onPause: player.endPlayback,
});

function showPanel(id) {
  readiness.handlePanel(id);
  displayPanel(id);
}

function openCard(url) {
  scanner.stop();
  player.loadCard(url);
}

function startScan() {
  player.stop();
  const starting = scanner.start();
  showPanel('scan');
  return starting;
}

function goHome() {
  scanner.stop();
  player.stop();
  showPanel('home');
}

function manual() {
  scanner.stop();
  clearLinkError();
  showPanel('manual');
}

function clearLinkError() {
  $('link').removeAttribute('aria-invalid');
  setLocalizedText('manualStatus', '');
}

$('link').oninput = clearLinkError;
$('start').onclick = startScan;
$('next').onclick = startScan;
$('retryCamera').onclick = () => {
  startScan();
  $('scanTitle').focus({ preventScroll: true });
};
$('back').onclick = goHome;
$('cancelFlip').onclick = goHome;
$('manualHome').onclick = manual;
$('manualScan').onclick = manual;
$('manualBack').onclick = startScan;
$('openPlayer').onclick = player.beginPlayback;
$('photo').onclick = () => $('file').click();
$('file').onchange = scanner.scanPhoto;
$('linkForm').onsubmit = (e) => {
  e.preventDefault();
  const url = parseCardUrl($('link').value);
  if (url) openCard(url);
  else {
    $('link').setAttribute('aria-invalid', 'true');
    $('link').focus();
    setLocalizedText(
      'manualStatus',
      'Ange en giltig länk från game.sounder.se.',
    );
  }
};
window.addEventListener('pagehide', () => {
  readiness.stop();
  scanner.stop();
  player.stop();
});
