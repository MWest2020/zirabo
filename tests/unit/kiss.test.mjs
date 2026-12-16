// KISS (flag 'kiss'; Mark, 16 Dec 2026): no small print on the pages, one short how-to card per game
// in Dutch and English, icon buttons with a popover. The flag stays 'preview' (the live games do not
// change until Mark says live) and is off in the app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOWTO, howLang, howSeen } from '../../public/js/klassiek/howto.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const cfg = JSON.parse(read('public/config.json'));
const GAMES = ['honeybomb', 'woordzoeker', 'sudoku', 'sterren', 'kruiswoord', 'woordraden'];
const PAGES = ['index.html', 'puzzels/index.html', 'puzzels/instellingen/index.html',
  ...GAMES.filter((g) => g !== 'honeybomb').map((g) => `klassiek/${g}/index.html`)];

test("the flag 'kiss' is 'preview': previews and localhost only, never the public domain, off in the app", () => {
  assert.equal(cfg.platform.flags.kiss, 'preview');
  assert.equal(flagOn(cfg, 'kiss', 'feat-woordraden.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'kiss', 'localhost'), true);
  assert.equal(flagOn(cfg, 'kiss', 'honeybomb.westerweel.work'), false);
  assert.equal(appConfig(cfg).platform.flags.kiss, 'off');
});

test('every game has a how-to card in Dutch and English: at most three short lines', () => {
  for (const g of GAMES) {
    for (const lang of ['nl', 'en']) {
      const lines = HOWTO[g]?.[lang];
      assert.ok(Array.isArray(lines) && lines.length, `${g} ${lang}`);
      const text = lines.filter((l) => typeof l === 'string');
      const legend = lines.filter((l) => Array.isArray(l));
      assert.ok(text.length <= 3, `${g} ${lang}: ${text.length} lines`);
      for (const l of text) assert.ok(l.length <= 45, `${g} ${lang}: "${l}" is long`);
      for (const [mark, words] of legend) {
        assert.ok(['right', 'elsewhere', 'absent'].includes(mark), mark);
        assert.ok(words.length <= 25, words);
      }
    }
    assert.equal(HOWTO[g].nl.length, HOWTO[g].en.length, `${g}: NL and EN say as much`);
  }
});

test('the card speaks Honeybomb\'s chosen language, else the page\'s, else Dutch', () => {
  const win = (kept, lang) => ({
    localStorage: { getItem: (k) => (k === 'honeybomb:v1:lang' && kept ? JSON.stringify(kept) : null) },
    document: { documentElement: { lang } },
  });
  assert.equal(howLang(win('en', 'nl')), 'en');
  assert.equal(howLang(win('nl', 'en')), 'nl');
  assert.equal(howLang(win(null, 'nl')), 'nl');
  assert.equal(howLang(win(null, 'en')), 'en');
  assert.equal(howLang(win(null, '')), 'nl');
  assert.equal(howLang({ localStorage: { getItem: () => { throw new Error('blocked'); } }, document: { documentElement: { lang: 'nl' } } }), 'nl');
  const seen = { localStorage: { getItem: (k) => (k === 'honeybomb:v1:klassiek:how:sudoku' ? '1' : null) } };
  assert.equal(howSeen('sudoku', seen), true);
  assert.equal(howSeen('sterren', seen), false);
});

test('every page loads kiss.css; the small print it hides stays for screen readers', () => {
  for (const p of PAGES) assert.match(read(`public/${p}`), /<link rel="stylesheet" href="\/css\/kiss\.css">/, p);
  const css = read('public/css/kiss.css');
  // hidden the sr-only way (clip), never display:none
  const rule = css.match(/\[data-kiss\] :is\(([^)]*)\) \{([^}]*)\}/);
  assert.ok(rule);
  for (const sel of ['.kl-more .kl-hint', '#rules', '.wr-legend', '#levelInfo', '#howto', '#themeHint']) assert.ok(rule[1].includes(sel), sel);
  assert.match(rule[2], /clip: rect\(0 0 0 0\)/);
  assert.doesNotMatch(rule[2], /display: none/);
  // anything visible under the flag is at least 15px
  for (const m of css.matchAll(/font-size: ([0-9.]+)px/g)) assert.ok(Number(m[1]) >= 15, m[0]);
  const sw = read('public/sw.js');
  assert.match(sw, /'\/css\/kiss\.css'/);
  assert.match(sw, /'\/js\/klassiek\/howto\.js'/);
});

test('the tool buttons name an icon howto.js draws; the caption stays their label', () => {
  const icons = [...read('public/js/klassiek/howto.js').matchAll(/^ {2}([a-z]+): '<path/gm)].map((m) => m[1]);
  for (const g of ['sudoku', 'sterren', 'kruiswoord']) {
    const html = read(`public/klassiek/${g}/index.html`);
    const buttons = [...html.matchAll(/<button [^>]*data-icon="([a-z]+)"[^>]*>([^<]+)<\/button>/g)];
    assert.ok(buttons.length >= 2, g);
    for (const [, icon, caption] of buttons) {
      assert.ok(icons.includes(icon), `${g}: ${icon}`);
      assert.ok(caption.trim(), `${g}: ${icon} has a caption`);
    }
  }
});
