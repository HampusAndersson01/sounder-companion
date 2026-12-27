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
  displayPanel(id);
  readiness.handlePanel(id);
}

function openCard(url) {
  scanner.stop();
  player.loadCard(url);
}

function startScan() {
  player.stop();
  showPanel('scan');
  return scanner.start();
}

function goHome() {
  scanner.stop();
  player.stop();
  showPanel('home');
}

function manual() {
  scanner.stop();
  showPanel('manual');
  setLocalizedText('manualStatus', '');
  $('link').focus();
}

$('start').onclick = startScan;
$('next').onclick = startScan;
$('retryCamera').onclick = startScan;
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
  else
    setLocalizedText(
      'manualStatus',
      'Ange en giltig länk från game.sounder.se.',
    );
};
window.addEventListener('pagehide', () => {
  readiness.stop();
  scanner.stop();
  player.stop();
});
