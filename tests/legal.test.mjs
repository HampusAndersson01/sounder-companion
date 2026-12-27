import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html=readFileSync(new URL('../src/index.html',import.meta.url),'utf8');

test('discreet accessible legal and privacy notice is reachable from home in both languages',()=>{
 assert.match(html,/id="openLegal"[^>]*aria-haspopup="dialog"[^>]*aria-controls="legalDialog"/);
 const dialog=html.match(/<dialog id="legalDialog"[^>]*aria-labelledby="legalTitle"[\s\S]*?<\/dialog>/);
 assert.ok(dialog);
 const script=html.match(/<script id="sounder-i18n">([\s\S]*?)<\/script>/)[1];
 const { translate }=runInNewContext(script+'\nSounderI18n;');
 const keys=[...dialog[0].matchAll(/data-i18n="([^"]+)"/g)].map(m=>m[1]);
 assert.ok(keys.length>=12);
 for(const key of keys)assert.notEqual(translate(key,'en'),key,'Missing English: '+key);
 assert.match(dialog[0],/inte.*officiell/i);
 assert.match(dialog[0],/tvingande lag/i);
 assert.match(dialog[0],/mailto:kontakt@hawebbyra.se/);
 assert.match(dialog[0],/https:\/\/developers.google.com\/youtube\/terms\/developer-policies/);
 assert.match(dialog[0],/https:\/\/policies.google.com\/privacy/);
 assert.match(dialog[0],/https:\/\/www.imy.se\//);
 assert.match(dialog[0],/kamera/i);
 assert.match(dialog[0],/Cloudflare/);
 assert.doesNotMatch(dialog[0],/fullständigt juridiskt skydd|allt ansvar.*frånsäger/i);
 assert.match(html,/showModal\(\)/);
 assert.match(html,/closeLegal/);
});
