import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');

test('third-party player is always visible with native controls and user-controlled loading',()=>{
 assert.doesNotMatch(html,/class="shield"|id="shield"|id="reveal"|\.shield\{/);
 assert.doesNotMatch(html,/autoplay\s*:\s*1|\.playVideo\(|\.seekTo\(/);
 assert.match(html,/playerVars:\{autoplay:0,controls:1/);
 assert.match(html,/id="openPlayer"[^>]*type="button"/);
 assert.match(html,/\$\('openPlayer'\)\.onclick=showPlayer/);
 assert.match(html,/playerbox\{[^}]*min-height:200px/);
 const prepare=html.match(/function play\(raw\)\{[\s\S]*?\n\}/)[0];
 assert.doesNotMatch(prepare,/fetch\(|new YT\.Player|loadYT\(/);
});
test('orientation and countdown are inline and never trigger player or media actions',()=>{
 assert.match(html,/id="flipPanel"[^>]*aria-labelledby="flipTitle"/);
 assert.doesNotMatch(html,/id="flipDialog"|showModal\(\).*flip/);
 const ui=html.match(/<script id="sounder-flip-ui">([\s\S]*?)<\/script>/)[1];
 assert.doesNotMatch(ui,/fetch\(|showPlayer\(|playVideo|new YT\.Player|iframe/);
 assert.match(ui,/navigator\.vibrate/);
});
