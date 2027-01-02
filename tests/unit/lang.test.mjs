// The platform's language (flags taal-en and taal-defres, public/js/klassiek/lang.js): the choice, the
// swap of the pages' fixed Dutch words, the message tables (every key in every language, with the same
// placeholders), numbers and plurals the language's way, and which games a language has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import {
  chooseLang, english, EN, tx, word, msg, fill, useLang, lang, ALL, MORE, LANGS, NAMES, LOCALES, GAME_LANGS, gameInLang,
} from '../../public/js/klassiek/lang.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';
import { SYMBOLS } from '../../public/js/klassiek/kluis.js';
import { COLOURS } from '../../public/js/klassiek/schenken.js';
import { PICTURES } from '../../public/js/klassiek/legpuzzel.js';
import { san, fromFen, START_FEN, legalMoves, squareName } from '../../public/js/klassiek/schaak.js';
import { msgKeys } from './msg-keys.mjs';
import * as DE from '../../public/js/klassiek/lang-de.js';
import * as FR from '../../public/js/klassiek/lang-fr.js';
import * as ES from '../../public/js/klassiek/lang-es.js';
import * as UK from '../../public/js/klassiek/lang-uk.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const PACKS = { de: DE, fr: FR, es: ES, uk: UK };

test('chooseLang: flag off is Dutch; else the choice, then Honeybomb\'s, then the browser', () => {
  assert.equal(chooseLang({ on: false, chosen: 'en', honeybomb: 'en', languages: ['en-GB'] }), 'nl');
  assert.equal(chooseLang({ chosen: 'en', honeybomb: 'nl', languages: ['nl-NL'] }), 'en');
  assert.equal(chooseLang({ chosen: 'nl', honeybomb: 'en', languages: ['en-GB'] }), 'nl');
  assert.equal(chooseLang({ chosen: null, honeybomb: 'en', languages: ['nl-NL'] }), 'en');
  assert.equal(chooseLang({ chosen: null, honeybomb: null, languages: ['de-DE', 'en-US', 'nl'] }), 'en');
  assert.equal(chooseLang({ chosen: null, honeybomb: null, languages: ['fr-FR', 'nl-BE'] }), 'nl');
  assert.equal(chooseLang({ chosen: null, honeybomb: null, languages: ['fr-FR'] }), 'nl');
  // without the flag taal-defres a German choice is not kept: the next rule decides
  assert.equal(chooseLang({ chosen: 'de', honeybomb: 'xx', languages: [] }), 'nl');
  assert.equal(chooseLang({ chosen: 'de', honeybomb: null, languages: ['en'] }), 'en');
});

test('chooseLang with taal-defres: German, French and Spanish chosen or from the browser', () => {
  const more = true;
  assert.equal(chooseLang({ more, chosen: 'de', honeybomb: 'en', languages: ['en'] }), 'de');
  assert.equal(chooseLang({ more, chosen: 'es', honeybomb: null, languages: [] }), 'es');
  assert.equal(chooseLang({ more, chosen: null, honeybomb: null, languages: ['de-DE', 'en-US', 'nl'] }), 'de');
  assert.equal(chooseLang({ more, chosen: null, honeybomb: null, languages: ['fr-BE', 'nl-BE'] }), 'fr');
  assert.equal(chooseLang({ more, chosen: null, honeybomb: null, languages: ['es-MX'] }), 'es');
  assert.equal(chooseLang({ more, chosen: null, honeybomb: null, languages: ['it-IT', 'pt'] }), 'nl');
  // Honeybomb's own EN/NL switch still comes before the browser
  assert.equal(chooseLang({ more, chosen: null, honeybomb: 'nl', languages: ['de'] }), 'nl');
  // the flag taal-en off: Dutch, whatever else
  assert.equal(chooseLang({ on: false, more, chosen: 'fr', languages: ['fr'] }), 'nl');
  assert.deepEqual(ALL, [...LANGS, ...MORE]);
  for (const l of ALL) assert.ok(NAMES[l] && LOCALES[l], l);
});

test('english: a known line keeps its outer spaces; an unknown one or the same word is left alone', async () => {
  await useLang('nl');
  assert.equal(english('Nieuwe puzzel'), 'New puzzle');
  assert.equal(english('  Nieuwe puzzel '), '  New puzzle ');
  assert.equal(english('Iets anders'), null);
  assert.equal(english(''), null);
  assert.equal(english('Hint'), null); // the same in both
  // outside a page started in another language, tx, msg and word say Dutch
  assert.equal(tx('ja', 'yes'), 'ja');
  assert.equal(word('Makkelijk'), 'Makkelijk');
  assert.equal(msg('Nieuwe puzzel'), 'Nieuwe puzzel');
});

test('every English line is a real translation: no empty value; a line the page swaps has no outer spaces', () => {
  const fromCode = new Set(msgKeys().keys.map((k) => k.key));
  for (const [nl, en] of Object.entries(EN)) {
    // a sentence part made in code (msg(' (gevonden)')) may keep its space; the swap trims, so its keys may not
    assert.ok(nl.trim() === nl || fromCode.has(nl), `key with outer spaces: "${nl}"`);
    assert.ok(typeof en === 'string' && en.trim(), `empty English for "${nl}"`);
  }
});

test('every msg() key of the code is in EN, and no msg() key is made at run time', () => {
  const { keys, dynamic } = msgKeys();
  assert.ok(keys.length > 300, `${keys.length} keys`);
  assert.deepEqual([...new Set(keys.filter((k) => !(k.key in EN)).map((k) => `${k.file}: ${k.key}`))], []);
  assert.deepEqual(dynamic, []);
});

// The Dutch words a game's data brings in (tx(nl, en) with the Dutch from the data): German, French and
// Spanish find them in their table
const DATA_WORDS = [
  ...SYMBOLS.map((s) => s.nl),
  ...COLOURS.map((c) => `${c.name} ${c.shape}`),
  ...PICTURES.map((p) => p.nl),
  'Je eigen foto',
  'stip', 'ring', 'streep', 'kruis', 'driehoek', 'twee stippen', 'ruit', // kiezels-app.js MARKS
  'links', 'rechts', 'omhoog', 'omlaag', // tweeling-app.js DIR_WORD
  'naar links', 'naar rechts', // schuifpuzzel-app.js WORDS (with omhoog, omlaag)
  'pion', 'paard', 'loper', 'toren', 'dame', 'koning', // schaak-app.js NAMES
  'witte pion', 'zwarte pion', 'wit paard', 'zwart paard', 'witte loper', 'zwarte loper',
  'witte toren', 'zwarte toren', 'witte dame', 'zwarte dame', 'witte koning', 'zwarte koning',
  'Maak een foto of kies er een uit je galerij, en leg hem als puzzel.', // legpuzzel-app.js intro
  'Maak een foto of kies er een uit je galerij, en schuif hem als puzzel.', // schuifpuzzel-app.js intro
  'Werkt op 10 apparaten in Cortibo. In onze andere apps op 3 apparaten per app.', // devices.js wording
  'Deze Bazibo-code werkt op 3 apparaten in Cortibo.',
  'Je kunt oude apparaten zelf weghalen.',
];

// the names filled in; a translation may add a plural form ({n|one|other}, Ukrainian {n|one|few|many}) for a
// number the Dutch only fills in
const placeholders = (s) => [...new Set([...s.matchAll(/\{(\w+)(?:\|[^|{}]*\|[^|{}]*(?:\|[^|{}]*)?)?\}/g)].map((m) => m[1]))].sort();

for (const [l, pack] of Object.entries(PACKS)) {
  test(`${l}: every key of EN and every data word, with the same placeholders; nothing empty`, () => {
    const T = pack.default;
    const missing = [...Object.keys(EN), ...DATA_WORDS].filter((k) => !(typeof T[k] === 'string' && T[k].trim()));
    assert.deepEqual(missing, [], `lang-${l}.js misses ${missing.length}`);
    for (const [k, v] of Object.entries(T)) {
      assert.deepEqual(placeholders(v), placeholders(k), `lang-${l}.js placeholders: "${k}" -> "${v}"`);
      assert.equal(v.startsWith(' '), k.startsWith(' '), `lang-${l}.js leading space: "${k}"`);
      assert.equal(v.endsWith(' '), k.endsWith(' '), `lang-${l}.js trailing space: "${k}"`);
    }
  });

  test(`${l}: no line the page swaps turns into another Dutch key (the swap would run twice)`, () => {
    const T = pack.default;
    const clash = Object.entries(T).filter(([k, v]) => v !== k && v in T && T[v] !== v).map(([k, v]) => `${k} -> ${v} -> ${T[v]}`);
    assert.deepEqual(clash, []);
  });

  test(`${l}: a how-to card for every game it plays, and the card's own words`, () => {
    for (const [game, cards] of Object.entries(HOWTO)) {
      if (!gameInLang(game, l)) continue;
      const lines = pack.HOWTO?.[game];
      assert.ok(Array.isArray(lines) && lines.length === cards.en.length, `${l} ${game}`);
      lines.forEach((x, i) => assert.ok(Array.isArray(x) ? x[0] === cards.en[i][0] && x[1] : typeof x === 'string' && x.trim(), `${l} ${game}[${i}]`));
    }
    for (const k of ['title', 'ok', 'gotIt', 'help']) assert.ok(pack.HOWTO_UI?.[k], `${l} HOWTO_UI.${k}`);
  });
}

test('msg in another language: the table\'s line, numbers and plurals the language\'s way', async () => {
  await useLang('de');
  assert.equal(lang(), 'de');
  assert.equal(msg('Nieuwe puzzel'), DE.default['Nieuwe puzzel']);
  assert.notEqual(msg('Nieuwe puzzel'), 'Nieuwe puzzel');
  // tx: the table's line for the Dutch, else the English
  assert.equal(tx('cirkel', 'circle'), DE.default.cirkel);
  assert.equal(tx('iets onbekends', 'something unknown'), 'something unknown');
  assert.equal(word('Makkelijk'), DE.default.Makkelijk);
  // numbers: a thousands mark from 10 000 on, never in a year or a short number
  assert.equal(fill('{n}', { n: 12345 }), '12.345');
  assert.equal(fill('{n}', { n: 2026 }), '2026');
  await useLang('fr');
  assert.match(fill('{n}', { n: 12345 }), /^12\s345$/u);
  // French plurals: 0 and 1 are singular
  assert.equal(fill('{n|essai|essais}', { n: 0 }), 'essai');
  assert.equal(fill('{n|essai|essais}', { n: 2 }), 'essais');
  await useLang('es');
  assert.equal(fill('{n|intento|intentos}', { n: 1 }), 'intento');
  assert.equal(fill('{n|intento|intentos}', { n: 0 }), 'intentos');
  await useLang('en');
  assert.equal(msg('{n} {n|ster|sterren} te veel.', { n: 1 }), '1 star too many.');
  assert.equal(msg('{n} {n|ster|sterren} te veel.', { n: 3 }), '3 stars too many.');
  await useLang('nl');
  assert.equal(msg('{n} {n|ster|sterren} te veel.', { n: 1 }), '1 ster te veel.');
  // a name missing from vars stays as written (a bug shows, never a crash)
  assert.equal(fill('a {x} b', {}), 'a {x} b');
});

test('chess moves in every language\'s piece letters', async () => {
  const pos = fromFen(START_FEN);
  const nf3 = legalMoves(pos).find((m) => squareName(m.from) === 'g1' && squareName(m.to) === 'f3');
  assert.deepEqual(['en', 'nl', 'de', 'fr', 'es'].map((l) => san(pos, nf3, l)), ['Nf3', 'Pf3', 'Sf3', 'Cf3', 'Cf3']);
});

test('the games of words wait for their word lists in German, French and Spanish', () => {
  for (const g of ['honeybomb', 'logigram']) {
    assert.ok(gameInLang(g, 'nl') && gameInLang(g, 'en'), g);
    for (const l of MORE) assert.ok(!gameInLang(g, l), `${g} in ${l}`);
  }
  // Raadsel's riddles in every language since 28 Dec 2026 (raadsel-data.js)
  for (const g of ['schijn', 'patroonraam', 'draaiblok', 'lichtspoor', 'reeksen', 'tegelberg', 'inlegwerk', 'raadsel', 'woordraden', 'groeiwoord', 'kruiswoord', 'woordzoeker', 'sudoku', 'schaak', 'backgammon', 'dammen', 'kluis', 'rekenpuzzel', 'sterren', 'trapjes', 'schenken', 'kiezels', 'tweeling', 'legpuzzel', 'schuifpuzzel']) {
    for (const l of ALL) assert.ok(gameInLang(g, l), `${g} in ${l}`);
  }
  assert.ok(Object.keys(GAME_LANGS).length >= 7);
  // the home hides them (home.js), and a game's page sends the player home (shell.js startPage)
  assert.match(read('public/js/klassiek/home.js'), /if \(!gameInLang\(tile\.dataset\.game, l\)\) tile\.hidden = true;/);
  assert.match(read('public/js/klassiek/shell.js'), /\|\| !gameInLang\(game\)\) \{\n\s+location\.replace\('\/puzzels\/'\);/);
});

// words that are the same in both languages, or names
const SAME = new Set(['Cortibo', 'Honeybomb', 'Sudoku', 'Privacy', 'Westerweel Works', 'NL', 'EN', 'Hint', 'Cortibo · Puzzels', 'English', 'Nederlands', 'Later']);

test('every visible word of every Cortibo page has its English (EN in lang.js)', () => {
  const pages = ['public/puzzels/index.html', 'public/puzzels/instellingen/index.html', 'public/puzzels/groei/index.html',
    ...readdirSync(new URL('../../public/klassiek', import.meta.url)).filter((d) => statSync(new URL(`../../public/klassiek/${d}`, import.meta.url)).isDirectory())
      .map((d) => `public/klassiek/${d}/index.html`)];
  const missing = [];
  for (const p of pages) {
    const html = read(p).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    const texts = [...html.matchAll(/>([^<>]*[A-Za-zë][^<>]*)</g)].map((m) => m[1].replace(/\s+/g, ' ').trim());
    const attrs = [...html.matchAll(/(?:aria-label|title|placeholder|data-label|data-tip)="([^"]*[a-z][^"]*)"/g)].map((m) => m[1]);
    const desc = [...html.matchAll(/<meta name="description" content="([^"]*)"/g)].map((m) => m[1]);
    for (const t of [...texts, ...attrs, ...desc]) {
      if (!t || SAME.has(t) || /^[A-Z]$/.test(t)) continue;
      if (!(t in EN)) missing.push(`${p}: "${t}"`);
    }
  }
  assert.deepEqual(missing, []);
});

test('the flags: taal-en on, taal-defres on since Mark\'s word; every page starts its language after the config', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags['taal-en'], 'on');
  // German, French and Spanish: live since Mark's word (mails 26 Dec 2026, 09:47 and 10:15 CET)
  assert.equal(cfg.platform.flags['taal-defres'], 'on');
  assert.match(cfg.platform.flags._comment, /'on' since 26 Dec 2026 after a strict read-through \(Mark, mails 26 Dec/);
  assert.match(cfg.platform.flags._comment, /taal-defres \(Mark, 25 Dec 2026/);
  const start = /await startLang\(flagOn\(cfg, 'taal-en', host\), \{ more: flagOn\(cfg, 'taal-defres', host\), uk: flagOn\(cfg, 'taal-uk', host\) \}\)/;
  assert.match(read('public/js/klassiek/shell.js'), start);
  assert.match(read('public/js/klassiek/hub.js'), start);
  assert.match(read('public/js/klassiek/groei-app.js'), start);
  assert.match(read('public/js/klassiek/settings.js'), /const more = langOn && flagOn\(cfg, 'taal-defres', host\);\n\s+const uk = langOn && flagOn\(cfg, 'taal-uk', host\);\n\s+await startLang\(langOn, \{ more, uk \}\);/);
  // a page in another language waits unpainted, never forever
  assert.match(read('public/js/theme.js'), /read\('honeybomb:v1:klassiek:taal-en'\) !== 1\) return;/);
  assert.match(read('public/js/theme.js'), /read\('honeybomb:v1:klassiek:taal-defres'\) === 1 \?/);
  assert.match(read('public/js/theme.js'), /data-lang-wait[\s\S]*setTimeout\(function \(\) \{ root\.removeAttribute\('data-lang-wait'\); \}, 1500\)/);
  assert.match(read('public/css/klassiek.css'), /html\[data-lang-wait\] body \{ visibility: hidden; \}/);
  assert.match(read('public/sw.js'), /'\/js\/klassiek\/lang\.js'/);
  // German, French and Spanish are not precached (a Dutch or English visitor never needs them): the worker
  // keeps the one a page loaded, like every script it has seen
  for (const f of ['lang-de', 'lang-fr', 'lang-es', 'lang-uk']) assert.doesNotMatch(read('public/sw.js'), new RegExp(`'/js/klassiek/${f}\\.js'`));
});

test('every file that calls msg, tx, word or lang imports it from lang.js (Verdubbel once called msg without)', () => {
  const dir = new URL('../../public/js/klassiek/', import.meta.url);
  const missing = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js') && !/^lang(-\w+)?\.js$/.test(x))) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    const imported = new Set((/import \{([^}]*)\} from '\.\/lang\.js'/.exec(src)?.[1] ?? '').split(',').map((x) => x.trim()));
    for (const name of ['msg', 'tx', 'word', 'lang', 'locale', 'gameInLang']) {
      // a call of the name, not a method, a property or a parameter of the same name
      const local = new RegExp(`(?:const|let|function)\\s+${name}\\b|[({,]\\s*${name}\\s*[=,)}]|\\b${name}\\s*=>`).test(src);
      if (new RegExp(`(?<![\\w$.'"])${name}\\(`).test(src) && !imported.has(name) && !local) missing.push(`${f}: ${name}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('numbers in Dutch and English stay as they were; elsewhere a thousands mark from 10 000 on', async () => {
  await useLang('nl');
  assert.equal(fill('{n}', { n: 16384 }), '16384');
  await useLang('en');
  assert.equal(fill('{n} zetten', { n: 1234 }), '1234 zetten');
  assert.equal(fill('{n}', { n: 16384 }), '16384');
  await useLang('es');
  assert.equal(fill('{n}', { n: 2048 }), '2048');
  assert.match(fill('{n}', { n: 16384 }), /^16\.384$/);
  await useLang('nl');
});
