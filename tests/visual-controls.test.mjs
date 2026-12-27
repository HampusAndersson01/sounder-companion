import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(
  new URL('../src/index.html', import.meta.url),
  'utf8',
);
const player = readFileSync(
  new URL('../src/client/player.js', import.meta.url),
  'utf8',
);
const readiness = readFileSync(
  new URL('../src/client/readiness.js', import.meta.url),
  'utf8',
);
const app = readFileSync(
  new URL('../src/client/app.js', import.meta.url),
  'utf8',
);
const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('third-party player retains native controls and a manual playback button', () => {
  assert.doesNotMatch(
    html,
    /class="shield"|id="shield"|id="reveal"|\.shield\{/,
  );
  assert.doesNotMatch(player, /autoplay\s*:\s*1|\.seekTo\(/);
  assert.match(player, /playerVars:\s*\{\s*autoplay: 0,\s*controls: 1/);
  assert.match(html, /id="openPlayer"[^>]*type="button"/);
  assert.match(app, /\$\('openPlayer'\)\.onclick = player\.beginPlayback/);
  assert.match(css, /\.playerbox\s*\{[^}]*min-height:\s*200px/);
});
test('orientation and countdown use the full-screen readiness panel and delegate playback', () => {
  assert.match(html, /id="flipGate" class="panel"/);
  assert.doesNotMatch(html, /id="flipDialog"|showModal\(\).*flip/);
  assert.doesNotMatch(readiness, /fetch\(|playVideo|new YT\.Player|iframe/);
  assert.match(readiness, /onPlay\(\)/);
  assert.match(readiness, /navigator\.vibrate/);
});
