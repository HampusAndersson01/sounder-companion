import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chooseLanguage, translate } from '../src/client/translations.js';
import { initUi } from '../src/client/ui.js';
const html = readFileSync(
  new URL('../src/index.html', import.meta.url),
  'utf8',
);

test('device locale chooses first supported language, saved override wins', () => {
  assert.equal(chooseLanguage(null, ['sv-SE', 'en-US']), 'sv');
  assert.equal(chooseLanguage(null, ['en-GB', 'sv-SE']), 'en');
  assert.equal(chooseLanguage(null, ['de-DE', 'sv-FI']), 'sv');
  assert.equal(chooseLanguage(null, ['fr-FR']), 'en');
  assert.equal(chooseLanguage('sv', ['en-US']), 'sv');
  assert.equal(chooseLanguage('en', ['sv-SE']), 'en');
  assert.equal(chooseLanguage('invalid', ['sv']), 'sv');
});
test('all marked labels translate and important UI states work independently of locale', () => {
  const keys = [...html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)].map(
    (m) => m[1],
  );
  assert.ok(keys.length >= 30);
  for (const key of keys) {
    assert.equal(translate(key, 'sv'), key);
    assert.notEqual(translate(key, 'en'), key, 'Missing English: ' + key);
  }
  for (const key of [
    'Kameran kunde inte starta. Tillåt kamera eller välj en bild / länk.',
    'Det är inte en Sounder-länk. Prova ett annat kort.',
    'Pausad',
    'Spelar ljud',
    'Klar',
    'Dölj videospelaren',
    'Skapat av Hampus Andersson',
  ]) {
    assert.notEqual(translate(key, 'en'), key, 'Missing English: ' + key);
  }
  assert.match(html, /id="openPlayer"/);
});
test('flag menu and credit are accessible and no remote flag assets are required', () => {
  assert.match(
    html,
    /id="languageToggle"[^>]*aria-expanded="false"[^>]*aria-controls="languageOptions"/,
  );
  assert.match(html, /id="languageOptions"[^>]*hidden/);
  assert.match(html, /data-language="sv"/);
  assert.match(html, /data-language="en"/);
  assert.match(html, /href="https:\/\/hampusandersson\.dev\/?"/);
  assert.match(html, /data-i18n="Skapat av Hampus Andersson"/);
});

test('mobile menu changes locale in place, persists selection, and escape closes it', (t) => {
  const element = (data = {}) => ({
    dataset: data,
    attrs: {},
    hidden: false,
    textContent: '',
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    replaceChildren(...args) {
      this.children = args;
    },
    focus() {
      this.focused = true;
    },
    contains() {
      return false;
    },
  });
  const nodes = {
    languageToggle: element(),
    languageOptions: element(),
    languageSwitch: element(),
    activeFlag: element(),
    playTitle: element({ sourceText: 'Spelaren är redo.' }),
    playStatus: element({
      sourceText:
        'Tryck på Spela i videospelaren och vänd sedan mobilen med skärmen nedåt.',
    }),
  };
  nodes.openLegal = element();
  nodes.closeLegal = element();
  nodes.legalDialog = element();
  nodes.legalDialog.addEventListener = () => {};
  nodes.languageOptions.hidden = true;
  for (const [id, node] of Object.entries(nodes)) node.id = id;
  const sv = element({ language: 'sv' }),
    en = element({ language: 'en' });
  const home = element({ i18n: 'Skanna ett kort' }),
    flags = {
      sv: { firstElementChild: { cloneNode: () => ({ lang: 'sv' }) } },
      en: { firstElementChild: { cloneNode: () => ({ lang: 'en' }) } },
    };
  const writes = [],
    events = {};
  const document = {
    documentElement: {},
    getElementById: (id) => nodes[id],
    querySelectorAll: (sel) =>
      ({
        '[data-i18n]': [home],
        '[data-i18n-aria]': [],
        '[data-source-text]': [nodes.playTitle, nodes.playStatus],
        '[data-language]': [sv, en],
      })[sel] || [],
    querySelector: (sel) => flags[sel.includes('"sv"') ? 'sv' : 'en'],
    addEventListener: (name, fn) => (events[name] = fn),
  };
  const ctx = {
    document,
    navigator: { languages: ['sv-SE'] },
    localStorage: {
      getItem: () => null,
      setItem: (...args) => writes.push(args),
    },
  };
  for (const [name, value] of Object.entries(ctx)) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() =>
      descriptor
        ? Object.defineProperty(globalThis, name, descriptor)
        : delete globalThis[name],
    );
  }
  initUi();
  assert.equal(document.documentElement.lang, 'sv');
  assert.equal(home.textContent, 'Skanna ett kort');
  nodes.languageToggle.onclick();
  assert.equal(nodes.languageOptions.hidden, false);
  en.onclick();
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(home.textContent, 'Scan a card');
  assert.equal(nodes.playTitle.textContent, 'The player is ready.');
  assert.equal(
    nodes.playStatus.textContent,
    'Press Play in the video player, then turn your phone screen-side down.',
  );
  assert.equal(writes[0][0], 'sounder-language');
  assert.equal(writes[0][1], 'en');
  assert.equal(nodes.languageOptions.hidden, true);
  assert.equal(nodes.languageToggle.focused, true);
  nodes.languageToggle.onclick();
  events.keydown({ key: 'Escape', preventDefault() {} });
  assert.equal(nodes.languageOptions.hidden, true);
});
