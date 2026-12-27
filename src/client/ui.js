import { chooseLanguage, translate } from './translations.js';

export const getElement = (id) => document.getElementById(id);
const $ = getElement;
const languageStorageKey = 'sounder-language';
let language;

const tr = (source) => translate(source, language);
export function setLocalizedText(id, source) {
  const el = $(id);
  el.dataset.sourceText = source;
  el.textContent = tr(source);
}
function setMenuOpen(open, returnFocus = false) {
  $('languageToggle').setAttribute('aria-expanded', String(open));
  $('languageOptions').hidden = !open;
  if (returnFocus) $('languageToggle').focus();
}
function applyLanguage(next, save = false) {
  language = next;
  document.documentElement.lang = language;
  if (save) {
    try {
      localStorage.setItem(languageStorageKey, language);
    } catch {}
  }
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = tr(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', tr(el.dataset.i18nAria));
  });
  document.querySelectorAll('[data-source-text]').forEach((el) => {
    el.textContent = tr(el.dataset.sourceText);
  });
  document.querySelectorAll('[data-language]').forEach((el) => {
    el.setAttribute('aria-pressed', String(el.dataset.language === language));
  });
  const active = document.querySelector(
    '[data-language="' + language + '"] .flag',
  );
  $('activeFlag').replaceChildren(active.firstElementChild.cloneNode(true));
  $('languageToggle').setAttribute(
    'aria-label',
    tr('Välj språk') + ': ' + tr(language === 'sv' ? 'Svenska' : 'Engelska'),
  );
}

export function displayPanel(id) {
  setMenuOpen(false);
  const active = $(id);
  const changed = !active.classList.contains('active');
  for (const section of document.querySelectorAll('section.panel')) {
    section.classList.toggle('active', section === active);
  }
  if (changed) {
    window.scrollTo(0, 0);
    active.querySelector('h1').focus({ preventScroll: true });
  }
}

export function initUi() {
  let storedLanguage = null;
  try {
    storedLanguage = localStorage.getItem(languageStorageKey);
  } catch {}
  language = chooseLanguage(
    storedLanguage,
    navigator.languages?.length ? navigator.languages : [navigator.language],
  );
  $('languageToggle').onclick = () => setMenuOpen($('languageOptions').hidden);
  document.querySelectorAll('[data-language]').forEach((el) => {
    el.onclick = () => {
      applyLanguage(el.dataset.language, true);
      setMenuOpen(false, true);
    };
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('languageOptions').hidden) {
      e.preventDefault();
      setMenuOpen(false, true);
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!$('languageSwitch').contains(e.target)) setMenuOpen(false);
  });
  applyLanguage(language);
  $('openLegal').onclick = () => {
    setMenuOpen(false);
    $('legalDialog').showModal();
    $('closeLegal').focus();
  };
  $('closeLegal').onclick = () => $('legalDialog').close();
  $('legalDialog').addEventListener('close', () => $('openLegal').focus());
}
