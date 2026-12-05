// /about: show the English or Dutch text (same choice as the game). Without JavaScript the
// English text shows.
import { pickLanguage } from './i18n.js';
import { loadPref, savePref } from './storage.js';

const supported = ['en', 'nl'];

function show(lang) {
  document.documentElement.lang = lang;
  for (const block of document.querySelectorAll('[data-lang-block]')) {
    block.hidden = block.dataset.langBlock !== lang;
  }
  for (const b of document.querySelectorAll('#langSwitch button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  }
}

const lang = pickLanguage({
  param: new URLSearchParams(location.search).get('lang'),
  saved: loadPref('lang'),
  browser: navigator.languages || [navigator.language],
  supported,
  fallback: 'en',
});
show(lang);
for (const b of document.querySelectorAll('#langSwitch button')) {
  b.addEventListener('click', () => {
    savePref('lang', b.dataset.lang);
    show(b.dataset.lang);
  });
}
