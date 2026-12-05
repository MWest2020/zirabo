// /about: show the English or Dutch text (same choice as the game). Without JavaScript the
// English text shows. The numbers of the levels are filled in from config.json, so the page
// always matches the game; the static text is the fallback.
import { pickLanguage } from './i18n.js';
import { loadPref, savePref } from './storage.js';
import { levelOf } from './difficulty.js';
import { tileCount } from './hex.js';

const range = ([lo, hi]) => (lo === hi ? String(lo) : `${lo}–${hi}`);
const TEXT = {
  en: (tiles, words, len, s) => `${tiles} tiles, ${words} words of ${len} letters, ${s} seconds per word`,
  nl: (tiles, words, len, s) => `${tiles} tegels, ${words} woorden van ${len} letters, ${s} seconden per woord`,
};

async function fillLevels() {
  let cfg;
  try {
    const res = await fetch('/config.json', { cache: 'no-cache' });
    if (!res.ok) return;
    cfg = await res.json();
  } catch {
    return;
  }
  for (const span of document.querySelectorAll('[data-level-info]')) {
    const lang = span.closest('[data-lang-block]')?.dataset.langBlock === 'nl' ? 'nl' : 'en';
    const lv = levelOf(cfg, span.dataset.levelInfo);
    const tiles = lv.gridRings.map(tileCount).join(lang === 'nl' ? ' of ' : ' or ');
    const secs = (lv.perWordTimerMs / 1000).toLocaleString(lang, { maximumFractionDigits: 1 });
    span.textContent = TEXT[lang](tiles, range(lv.wordsPerPuzzle), range(lv.wordLength), secs);
  }
}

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
fillLevels();
