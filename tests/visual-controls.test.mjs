import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');

test('player controls use distinct scalable vector icons, not platform-dependent glyphs', () => {
  const selectors = [
    "#pause:after",
    "#pause[data-playing='true']:after",
    "#replay:after",
    "#reveal:after",
    "#reveal[data-revealed='true']:after",
  ];
  const icons = selectors.map(selector => {
    const start = html.indexOf(selector + '{');
    assert.ok(start >= 0, selector);
    const rule = html.slice(start, html.indexOf('}', start));
    const icon = rule.match(/--control-icon:url\("data:image\/svg\+xml,([^"]+)"\)/);
    assert.ok(icon, selector + ' has SVG artwork');
    assert.match(decodeURIComponent(icon[1]), /<svg[^>]*viewBox="0 0 24 24"/);
    return icon[1];
  });
  assert.equal(new Set(icons).size, selectors.length);
  assert.doesNotMatch(html, /content:['"][▶Ⅱ↻▣]['"]/);
  assert.match(html, /\.play-controls button:after\{[^}]*mask:/);
});

test('waveform animates height rather than squashing rounded ends', () => {
  assert.match(html, /\.wave i\{[^}]*border-radius:999px/);
  assert.match(html, /@keyframes bounce\{to\{height:/);
});
