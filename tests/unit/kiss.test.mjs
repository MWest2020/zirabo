// KISS (flag 'kiss'; Mark, 16 Dec 2026): no small print on the pages, one short how-to card per game
// in Dutch and English, icon buttons with a popover. The flag is 'on' since 18 Dec 2026 (Mark, issue #46:
// the first Play production version): the website and the app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOWTO, howLang, howSeen } from '../../public/js/klassiek/howto.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const cfg = JSON.parse(read('public/config.json'));
const GAMES = ['honeybomb', 'woordzoeker', 'sudoku', 'sterren', 'kruiswoord', 'woordraden', 'schenken', 'kiezels', 'tweeling', 'legpuzzel', 'schuifpuzzel', 'dammen', 'trapjes', 'groeiwoord', 'kluis', 'rekenpuzzel', 'schaak', 'backgammon', 'logigram', 'raadsel', 'schijn', 'patroonraam', 'draaiblok', 'lichtspoor', 'reeksen', 'tegelberg', 'inlegwerk'];
const PAGES = ['honeybomb/index.html', 'puzzels/index.html', 'puzzels/instellingen/index.html', 'puzzels/groei/index.html',
  ...GAMES.filter((g) => g !== 'honeybomb').map((g) => `klassiek/${g}/index.html`)];

test("the flag 'kiss' is 'on': previews, localhost, the public domain and the app", () => {
  assert.equal(cfg.platform.flags.kiss, 'on'); // live since 18 Dec 2026 (issue #46)
  assert.equal(flagOn(cfg, 'kiss', 'feat-woordraden.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'kiss', 'localhost'), true);
  assert.equal(flagOn(cfg, 'kiss', 'honeybomb.westerweel.work'), true);
  assert.equal(appConfig(cfg).platform.flags.kiss, 'on');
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
  for (const g of ['sudoku', 'sterren', 'kruiswoord', 'schenken', 'kiezels', 'legpuzzel', 'schuifpuzzel', 'dammen', 'trapjes', 'groeiwoord', 'kluis', 'rekenpuzzel', 'schaak', 'backgammon', 'logigram']) {
    const html = read(`public/klassiek/${g}/index.html`);
    const buttons = [...html.matchAll(/<button [^>]*data-icon="([a-z]+)"[^>]*>([^<]+)<\/button>/g)];
    assert.ok(buttons.length >= 2, g);
    for (const [, icon, caption] of buttons) {
      assert.ok(icons.includes(icon), `${g}: ${icon}`);
      assert.ok(caption.trim(), `${g}: ${icon} has a caption`);
    }
  }
});

// KISS step 2 (Mark, 17 Dec 2026: "Dagpuzzel mag ook weg"): a tile tap just plays; Honeybomb's tile
// opens today's honeycomb; the other games have no puzzle of the day.
test('KISS step 2: simplifyTiles takes every Dagpuzzel badge off and points Honeybomb at today\'s puzzle', async () => {
  const { simplifyTiles } = await import('../../public/js/klassiek/home.js');
  const html = read('public/puzzels/index.html');
  const badges = [...html.matchAll(/<a class="z-daily" id="(\w+)"/g)].map((m) => ({ id: m[1], removed: false, remove() { this.removed = true; } }));
  assert.ok(badges.length >= 2);
  const hb = { href: '/honeybomb/?lang=nl&nieuw=1', setAttribute(k, v) { this[k] = v; } };
  const root = { querySelectorAll: (q) => (q === '.z-daily' ? badges : []), querySelector: (q) => (q === '#tileHoneybomb' ? hb : null) };
  simplifyTiles(root);
  assert.ok(badges.every((b) => b.removed));
  assert.equal(hb.href, '/honeybomb/?lang=nl');
  // the hub runs it only under the flag; without it the home is as before (the badges stay in the HTML)
  assert.match(read('public/js/klassiek/hub.js'), /if \(kissOn\(cfg, host\)\) \{\n\s+simplifyTiles\(\$\('app'\)\);/);
});

test('KISS step 2: no "Puzzel van vandaag" in a game; a bare address plays a new puzzle; the free line reads right', async () => {
  const { puzzleTitle } = await import('../../public/js/klassiek/shell.js');
  assert.equal(puzzleTitle({ kind: 'extra' }, true), '');
  assert.equal(puzzleTitle({ kind: 'extra' }, false), 'Nieuwe puzzel');
  assert.match(puzzleTitle({ kind: 'archive', date: '2026-12-14' }, true), /^Archief · /);
  const shell = read('public/js/klassiek/shell.js');
  assert.match(shell, /const daily = !kiss && archive;\n\s+if \(params\.has\('nieuw'\) \|\| \(!daily && pickPuzzle\(params, today\(cfg\), days\)\.kind === 'daily'\)\)/);
  assert.match(shell, /if \(ctx\.pick\.kind !== 'daily' && ctx\.daily !== false\) \{\n\s+container\.append\(replacing\(h\('a', \{ class: 'kl-btn', id: 'dailyPuzzle'/);
  assert.match(shell, /const daily = ctx\.daily === false \? null : /);
  assert.match(shell, /Gratis: zo vaak je wilt een nieuwe puzzel op \{easy\}\. Elk niveau en het archief horen bij de volledige versie\./);
  // the unlock card's line still says what €1 adds: every level and the archive
  assert.match(shell, /: elk niveau en het archief, in elk spel\.'/);
  // Honeybomb: the end of a Vrij spel round has no Dagpuzzel under KISS
  assert.match(read('public/js/app.js'), /if \(state\.kiss\) row\.append\(again\);\n\s+else row\.append\(again, replacing\(daily\)\);/);
});

test('Honeybomb\'s open clock rides on the flag kiss; off: the fuse as before', () => {
  const app = read('public/js/app.js');
  assert.match(app, /state\.openClock = state\.kiss;\n\s+if \(state\.openClock\) buildClock\(\);/);
  assert.match(app, /new Round\(state\.puzzle, gameConfig\(state\.cfg, state\.level\), \{ openClock: state\.openClock \}\)/);
  // the embed never has kiss, so it keeps the fuse
  assert.match(app, /state\.kiss = !embed && flagOn\(state\.cfg, 'kiss', location\.hostname\);/);
});
