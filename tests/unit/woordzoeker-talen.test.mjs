// Woordzoeker in every themes' language (nl, and since 26 Dec 2026 de, fr, es: data/woordzoeker/<lang>.txt): the
// built files match their sources, every theme passes the checks, and EVERY theme gives a grid at every shape
// a page can ask for (a computer's square, a phone upright, a phone on its side) over many seeds, the way the
// page makes it (the grid with a solution, else the one with fillers). The Opus review of 26 Dec 2026 found a
// French theme without enough short words for a phone's Middel: the page had no puzzle on those days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseThemes, checkThemes, siteJson, source, out, LANGS, SPELLED } from '../../generator/woordzoeker.mjs';
import { generateWithSolution, generateWordSearch, wsShape, WS_SIZE_IDS, restCells, solutionLetters, themesLang, progressKey } from '../../public/js/klassiek/wordsearch.js';
import { alphabet, fold } from '../../public/js/klassiek/letters.js';
import { loadBlocklist, loadRegional } from '../../generator/lib.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const SCREENS = [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 844, height: 390 }];
const SEEDS = 8;

for (const lang of LANGS) {
  test(`${lang}: the built themes match their source; every theme passes the checks`, () => {
    const themes = parseThemes(readFileSync(source(lang), 'utf8'), lang);
    assert.deepEqual(JSON.parse(readFileSync(out(lang), 'utf8')), siteJson(themes, lang), 'run node generator/woordzoeker.mjs');
    assert.equal(themes.length, 16);
    const dict = new Set(read(`data/${lang}/dictionary.txt`).split('\n'));
    const block = loadBlocklist(lang);
    const known = (w) => [...w].length < 4 || [...w].length > 10 || dict.has(w);
    assert.deepEqual(checkThemes(themes, known, lang), []);
    // the list shows each word as written (generator/woordzoeker.mjs SPELLED): the spelling folds back to the
    // grid's word; German writes every theme word (a noun) with a capital, French and Spanish keep their accents
    if (SPELLED.includes(lang)) {
      for (const t of themes) {
        for (const [w, shown] of Object.entries(t.show)) assert.equal(fold(shown, lang).toUpperCase(), w, `${t.id}: ${shown}`);
        if (lang === 'de') for (const w of t.words) assert.match(t.show[w.toUpperCase()] ?? '', /^[A-ZÄÖÜ]/, `${t.id}: ${w}`);
      }
      assert.ok(themes.some((t) => Object.values(t.show).some((x) => /[éèêàçñíóúáü]/.test(x))) || lang === 'de', `${lang}: accents kept`);
    }
    const blocked = themes.flatMap((t) => [...t.words, ...t.solutions.flatMap((x) => x.split(' '))].filter((w) => block.blocked(w)));
    assert.deepEqual(blocked, []);
  });

  test(`${lang}: every theme gives a grid at every shape and level, letters of the language only`, () => {
    const { themes } = JSON.parse(readFileSync(out(lang), 'utf8'));
    const letters = new RegExp(`^[${alphabet(lang).toUpperCase()}]+$`, 'u');
    const failed = [];
    for (const t of themes) {
      for (const id of WS_SIZE_IDS) {
        for (const screen of SCREENS) {
          const shape = wsShape(id, screen);
          for (let i = 0; i < SEEDS; i++) {
            const base = { words: t.words, rows: shape.rows, cols: shape.cols, seed: `t${i}`, theme: t.id, dirs: shape.dirs, lang };
            let p = null;
            if (shape.solution) {
              try {
                p = generateWithSolution({ ...base, solutions: t.solutions, min: shape.words, range: shape.solution });
                const rest = restCells(p.rows, p.cols, p.words).map(([r, c]) => p.grid[r][c]).join('');
                assert.equal(rest, solutionLetters(p.solution, lang), `${t.id} ${shape.shape}: the rest spells the solution`);
              } catch (e) { if (e.code === 'ERR_ASSERTION') throw e; p = null; }
            }
            if (!p) {
              try { p = generateWordSearch({ ...base, count: shape.words }); } catch { failed.push(`${t.id} ${id} ${shape.shape} t${i}`); continue; }
            }
            assert.ok(letters.test(p.grid.join('')), `${t.id}: letters outside the ${lang} alphabet`);
          }
        }
      }
    }
    assert.deepEqual(failed, []);
  });
}

// English (flag en-neutraal, 2 Jan 2027: the US and UK markets): the themes' words and solutions read the same in
// both countries, none from data/en/regional.txt; an English page plays them only under the flag, with their own
// progress key, so the Dutch themes' puzzles an English player played before keep their ticks under the Dutch key
// and no English puzzle starts as done.
test('en: no theme word or solution word is a US-only or UK-only word or spelling', () => {
  const regional = loadRegional('en');
  assert.ok(regional.has('colour') && regional.has('color') && regional.has('petrol') && regional.has('trash'));
  const themes = parseThemes(readFileSync(source('en'), 'utf8'), 'en');
  const hits = themes.flatMap((t) => [...t.words, ...t.solutions.flatMap((x) => x.split(' '))].filter((w) => regional.has(w)).map((w) => `${t.id}: ${w}`));
  assert.deepEqual(hits, []);
  // the pairs the plan names, by hand: none on either side
  const all = new Set(themes.flatMap((t) => [...t.words, ...t.solutions.flatMap((x) => x.split(' '))]));
  for (const w of ['chips', 'crisps', 'football', 'soccer', 'biscuit', 'cookie', 'pavement', 'sidewalk', 'torch', 'flashlight', 'petrol', 'gasoline', 'jumper', 'sweater', 'pants', 'trousers', 'vest', 'zip', 'zipper', 'tights', 'lift', 'elevator', 'flat', 'apartment', 'holiday', 'vacation', 'autumn', 'jug', 'nappy', 'diaper', 'mom', 'mum']) assert.ok(!all.has(w), w);
  assert.ok(!themes.some((t) => /our$|our |re$| gr[ae]y/.test(t.title)), 'titles');
});

test('en: the themes only under the flag; progress under its own key', () => {
  assert.equal(themesLang('en', true), 'en');
  assert.equal(themesLang('en', false), 'nl');
  assert.equal(themesLang('nl', true), 'nl');
  for (const l of ['de', 'fr', 'es']) assert.equal(themesLang(l, false), l);
  assert.equal(progressKey('nl'), 'woordzoeker');
  assert.equal(progressKey('en'), 'woordzoeker-en');
  assert.equal(progressKey('de'), 'woordzoeker-de');
  const app = read('public/js/klassiek/woordzoeker-app.js');
  assert.match(app, /themesOf = themesLang\(lang\(\), neutralOn\(ctx\.cfg, ctx\.host\)\)/);
  assert.match(app, /ctx\.progressGame = progressGame\(\)/);
  // the level ticks and the archive read the page's own key (shell.js)
  const shell = read('public/js/klassiek/shell.js');
  assert.equal((shell.match(/doneEntry\(ctx\.progressGame \?\? ctx\.game,/g) ?? []).length, 2);
});
