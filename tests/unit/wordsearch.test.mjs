import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  generateWordSearch, occurrences, cellsOf, lineCells, matchSelection, themeForDate, WS_SIZES, DIRECTIONS,
} from '../../public/js/klassiek/wordsearch.js';
import { parseThemes, checkThemes, siteJson } from '../../generator/woordzoeker.mjs';

const root = new URL('../../', import.meta.url);
const themes = JSON.parse(readFileSync(new URL('public/klassiek/woordzoeker/thema-nl.json', root))).themes;

test('the site word lists are built from data/woordzoeker/nl.txt and pass the checks', () => {
  const parsed = parseThemes(readFileSync(new URL('data/woordzoeker/nl.txt', root), 'utf8'));
  assert.deepEqual(siteJson(parsed).themes, themes, 'run: node generator/woordzoeker.mjs');
  // CI has no full OpenTaal list: 4-10 letter words are checked against data/nl/dictionary.txt.
  // The build script checks every word against the full list.
  const dict = new Set(readFileSync(new URL('data/nl/dictionary.txt', root), 'utf8').split('\n'));
  assert.deepEqual(checkThemes(parsed, (w) => w.length < 4 || w.length > 10 || dict.has(w)), []);
  // No offensive word slips in.
  const block = readFileSync(new URL('generator/blocklist/nl.txt', root), 'utf8').split('\n')
    .map((l) => l.trim().split(/\s+/)[0].replace(/^[!~]+/, '')).filter((l) => l && !l.startsWith('#'));
  const blocked = (w) => block.some((b) => (b.startsWith('*') ? w.includes(b.slice(1)) : w === b));
  for (const t of parsed) for (const w of t.words) assert.ok(!blocked(w), `${t.id}: ${w}`);
});

test('the checks catch bad entries', () => {
  const bad = [{ id: 'x', title: 'X', words: ['ok', 'twee woorden', 'dubbel', 'dubbel'] }];
  const problems = checkThemes(bad, () => true);
  assert.ok(problems.some((p) => p.includes('needs 24')));
  assert.ok(problems.some((p) => p.includes('"ok"')));
  assert.ok(problems.some((p) => p.includes('twee woorden')));
  assert.ok(problems.some((p) => p.includes('twice')));
});

for (const [id, s] of Object.entries(WS_SIZES)) {
  test(`${id}: every theme, 5 seeds: words placed in a line, each exactly once`, () => {
    for (const theme of themes) {
      for (let k = 0; k < 5; k++) {
        const p = generateWordSearch({ words: theme.words, size: s.size, count: s.words, seed: `t${k}`, theme: theme.id });
        assert.equal(p.grid.length, s.size);
        assert.ok(p.grid.every((row) => row.length === s.size && /^[A-Z]+$/.test(row)));
        assert.equal(p.words.length, s.words, `${theme.id} ${id}`);
        const words = p.words.map((w) => w.word);
        assert.equal(new Set(words).size, words.length);
        for (const w of p.words) {
          assert.ok(theme.words.includes(w.word));
          assert.ok(DIRECTIONS.some(([dr, dc]) => dr === w.dr && dc === w.dc));
          const read = cellsOf(w).map(([r, c]) => p.grid[r]?.[c]).join('');
          assert.equal(read, w.word, 'the letters on the line spell the word');
          assert.equal(occurrences(p.grid, w.word).length, 1, `${w.word} appears once`);
          // No word inside another.
          for (const o of words) if (o !== w.word) assert.ok(!o.includes(w.word) && !o.includes([...w.word].reverse().join('')));
        }
      }
    }
  });
}

test('all 8 directions get used', () => {
  const seen = new Set();
  for (let k = 0; k < 20; k++) {
    const p = generateWordSearch({ words: themes[k % themes.length].words, size: 13, count: 14, seed: `d${k}` });
    for (const w of p.words) seen.add(`${w.dr},${w.dc}`);
  }
  assert.equal(seen.size, 8);
});

test('deterministic per seed and size', () => {
  const a = generateWordSearch({ words: themes[0].words, size: 10, count: 10, seed: '2026-12-14' });
  const b = generateWordSearch({ words: themes[0].words, size: 10, count: 10, seed: '2026-12-14' });
  const c = generateWordSearch({ words: themes[0].words, size: 10, count: 10, seed: '2026-12-15' });
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.grid, c.grid);
});

test('selection: a dragged line snaps to 8 directions and matches either way round', () => {
  assert.deepEqual(lineCells([0, 0], [0, 3], 10), [[0, 0], [0, 1], [0, 2], [0, 3]]);
  assert.deepEqual(lineCells([5, 5], [2, 2], 10), [[5, 5], [4, 4], [3, 3], [2, 2]]);
  assert.deepEqual(lineCells([0, 0], [3, 1], 10), [[0, 0], [1, 0], [2, 0], [3, 0]]); // nearly down
  assert.deepEqual(lineCells([0, 0], [3, 2], 10), [[0, 0], [1, 1], [2, 2], [3, 3]]); // nearly diagonal
  assert.deepEqual(lineCells([2, 2], [2, 2], 10), [[2, 2]]);
  const p = generateWordSearch({ words: themes[1].words, size: 13, count: 14, seed: 'sel' });
  const w = p.words[0];
  const cells = cellsOf(w);
  assert.equal(matchSelection(p, cells).word, w.word);
  assert.equal(matchSelection(p, [...cells].reverse()).word, w.word);
  assert.equal(matchSelection(p, cells.slice(0, -1)), null);
});

test('theme of the day exists for any date, also before 1970', () => {
  for (const d of ['1969-12-31', '1900-01-01', '2026-12-14', '2100-06-30']) assert.ok(themeForDate(themes, d)?.words?.length, d);
});

test('theme of the day: every theme once before one repeats', () => {
  const ids = [];
  // Block-aligned window: day numbers k*16 .. k*16+15.
  const start = Date.UTC(2026, 0, 1) / 86400000;
  const first = Math.ceil(start / themes.length) * themes.length;
  for (let d = first; d < first + themes.length; d++) {
    ids.push(themeForDate(themes, new Date(d * 86400000).toISOString().slice(0, 10)).id);
  }
  assert.equal(new Set(ids).size, themes.length);
});
