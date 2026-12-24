import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chooseLanguage,messages,translate} from '../public/i18n.js';
import {cameraError} from '../public/core.js';

test('stored language wins, supported preferences are ordered, and Swedish is the fallback',()=>{
  assert.equal(chooseLanguage('en',['sv-SE']),'en');
  assert.equal(chooseLanguage('sv',['en-US']),'sv');
  assert.equal(chooseLanguage(null,['fr-FR','en-GB','sv-SE']),'en');
  assert.equal(chooseLanguage('invalid',['sv-SE','en-US']),'sv');
  assert.equal(chooseLanguage(null,['de-DE']),'sv');
  assert.equal(chooseLanguage(null,[]),'sv');
});
test('all UI keys have a nonempty Swedish and English translation',()=>{
  assert.deepEqual(Object.keys(messages.sv).sort(),Object.keys(messages.en).sort());
  for(const key of Object.keys(messages.sv)){
    for(const language of ['sv','en']) assert.ok(translate(key,language).length,key);
    assert.notEqual(messages.sv[key],messages.en[key],key);
  }
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  for(const match of html.matchAll(/data-i18n(?:-[\w-]+)?="([^"]+)"/g)) assert.ok(messages.sv[match[1]],match[1]);
  assert.equal(translate('','en'),'');
  assert.equal(translate('homeTitle','xx'),'Skanna ett kort');
});
test('camera error categories are available in English and Swedish',()=>{
  for(const error of [undefined,{name:'NotAllowedError'},{name:'SecurityError'},{name:'NotFoundError'},{name:'OverconstrainedError'},{name:'NotReadableError'},{name:'AbortError'},{name:'UnknownError'}]){
    assert.notEqual(cameraError(error,'en'),cameraError(error,'sv'));
    assert.match(cameraError(error,'en'),/image/i);
    assert.match(cameraError(error,'sv'),/bild/i);
  }
});

test('versioned document entry points and module dependencies use the same release token',()=>{
  const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
  const html=read('index.html');
  const version=html.match(/src="\/app\.js\?v=([^"]+)"/)?.[1];
  assert.ok(version);
  assert.ok(html.includes('/style.css?v='+version+'"'));
  for(const name of ['app.js','core.js']) {
    const deps=[...read(name).matchAll(/from '\.\/([^'?]+)(?:\?v=([^']+))?'/g)];
    assert.ok(deps.length,name);
    for(const [,path,token] of deps) {
      assert.equal(token,version,name+' imports '+path);
      assert.ok(read(path));
    }
  }
});

test('flag disclosure has localized accessible names, choices, and initial collapsed state',()=>{
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html,/id="language-trigger"[^>]+aria-expanded="false"[^>]+aria-controls="language-options"/);
  assert.match(html,/id="language-options"[^>]+hidden/);
  assert.match(html,/data-language="sv" aria-label="Svenska"/);
  assert.match(html,/data-language="en" aria-label="English"/);
  assert.match(html,/id="flag-sv"/);
  assert.match(html,/id="flag-en"/);
  assert.equal(translate('languageCurrent','sv'),'Språk: Svenska');
  assert.equal(translate('languageCurrent','en'),'Language: English');
});
