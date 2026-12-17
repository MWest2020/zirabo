// The platform's language (flag taal-en, public/js/klassiek/lang.js): the choice, the swap of the
// pages' fixed Dutch words, and that every visible word of every Zirabo page has its English.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { chooseLang, english, EN, tx, word } from '../../public/js/klassiek/lang.js';
import { makeQuestion } from '../../public/js/klassiek/gate.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('chooseLang: flag off is Dutch; else the choice, then Honeybomb\'s, then the browser', () => {
  assert.equal(chooseLang({ on: false, chosen: 'en', honeybomb: 'en', languages: ['en-GB'] }), 'nl');
  assert.equal(chooseLang({ chosen: 'en', honeybomb: 'nl', languages: ['nl-NL'] }), 'en');
  assert.equal(chooseLang({ chosen: 'nl', honeybomb: 'en', languages: ['en-GB'] }), 'nl');
  assert.equal(chooseLang({ chosen: null, honeybomb: 'en', languages: ['nl-NL'] }), 'en');
  assert.equal(chooseLang({ chosen: null, honeybomb: null, languages: ['de-DE', 'en-US', 'nl'] }), 'en');
  assert.equal(chooseLang({ chosen: null, honeybomb: null, languages: ['fr-FR', 'nl-BE'] }), 'nl');
  assert.equal(chooseLang({ chosen: null, honeybomb: null, languages: ['fr-FR'] }), 'nl');
  assert.equal(chooseLang({ chosen: 'de', honeybomb: 'xx', languages: [] }), 'nl');
});

test('english: a known line keeps its outer spaces; an unknown one or the same word is left alone', () => {
  assert.equal(english('Nieuwe puzzel'), 'New puzzle');
  assert.equal(english('  Nieuwe puzzel '), '  New puzzle ');
  assert.equal(english('Iets anders'), null);
  assert.equal(english(''), null);
  assert.equal(english('Hint'), null); // the same in both
  // outside a page started in English, tx and word say Dutch
  assert.equal(tx('ja', 'yes'), 'ja');
  assert.equal(word('Makkelijk'), 'Makkelijk');
});

test('every English line is a real translation: no Dutch key twice, no empty value', () => {
  for (const [nl, en] of Object.entries(EN)) {
    assert.ok(nl.trim() === nl, `key with outer spaces: "${nl}"`);
    assert.ok(typeof en === 'string' && en.trim(), `empty English for "${nl}"`);
  }
});

// words that are the same in both languages, or names
const SAME = new Set(['Zirabo', 'Honeybomb', 'Sudoku', 'Privacy', 'Westerweel Works', 'NL', 'EN', 'Hint', 'Zirabo · Puzzels', 'English', 'Nederlands', 'Later']);

test('every visible word of every Zirabo page has its English (EN in lang.js)', () => {
  const pages = ['public/puzzels/index.html', 'public/puzzels/instellingen/index.html',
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

test('the adult question in English', () => {
  const q = makeQuestion(() => 0, 'en');
  assert.equal(q.text, 'What is six times three?');
  assert.equal(q.answer, 18);
  assert.equal(makeQuestion(() => 0, 'nl').text, 'Hoeveel is zes keer drie?');
});

test('the flag taal-en: preview in the config, and every page starts its language after the config', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags['taal-en'], 'preview');
  assert.match(read('public/js/klassiek/shell.js'), /startLang\(flagOn\(cfg, 'taal-en', host\)\)/);
  assert.match(read('public/js/klassiek/hub.js'), /startLang\(flagOn\(cfg, 'taal-en', host\)\)/);
  assert.match(read('public/js/klassiek/settings.js'), /startLang\(langOn\)/);
  // an English page waits unpainted, never forever
  assert.match(read('public/js/theme.js'), /read\('honeybomb:v1:klassiek:taal-en'\) !== 1\) return;/);
  assert.match(read('public/js/theme.js'), /data-lang-wait[\s\S]*setTimeout\(function \(\) \{ root\.removeAttribute\('data-lang-wait'\); \}, 1500\)/);
  assert.match(read('public/css/klassiek.css'), /html\[data-lang-wait\] body \{ visibility: hidden; \}/);
  assert.match(read('public/sw.js'), /'\/js\/klassiek\/lang\.js'/);
});
