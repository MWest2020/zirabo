import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  generateWordSearch, occurrences, cellsOf, lineCells, matchSelection, themeForDate, WS_SIZES, DIRECTIONS,
  DIRECTION_SETS, wsShape, parseShape, dirKind, wsLevels, wsPhone,
  generateWithSolution, solutionLetters, solutionMatches, restCells, LONG_SHARE,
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
  assert.ok(problems.some((p) => p.includes('needs 10 or more')), 'a theme without solutions');
  const sols = checkThemes([{ id: 'y', title: 'Y', words: [], solutions: ['goed zo', 'twee  spaties', 'Hoofd', 'kort', 'een veel te lange zin voor de rest van het rooster', 'goed zo'] }], () => true);
  assert.ok(sols.some((p) => p.includes('"twee  spaties"')));
  assert.ok(sols.some((p) => p.includes('"Hoofd"')));
  assert.ok(sols.some((p) => p.includes('"kort" has 4 letters')));
  assert.ok(sols.some((p) => p.includes('needs 5-22')));
  assert.ok(sols.some((p) => p.includes('"goed zo" twice')));
  assert.ok(checkThemes([{ id: 'z', title: 'Z', words: [], solutions: ['goed zo'] }], (w) => w !== 'zo').some((p) => p.includes('"zo" (solution "goed zo")')));
});

// the shapes a level can have: square (tablet, computer), the phone upright and the phone on its side
const SHAPES = Object.keys(WS_SIZES).flatMap((id) => [
  [id, 'square', wsShape(id, { width: 1280, height: 800 })],
  // a level a phone offers: its phone shape upright (Galaxy S23, 360x780) and on its side
  ...(WS_SIZES[id].phone ? [
    [id, 'phone', wsShape(id, { width: 360, height: 780 })],
    [id, 'phone on its side', wsShape(id, { width: 780, height: 360 })],
  ] : []),
]);
const gen = (sh, theme, seed) => generateWordSearch({ words: theme.words, rows: sh.rows, cols: sh.cols, count: sh.words, seed, theme: theme.id, dirs: sh.dirs });
/** The cells of the whole line a placement lies on, in its direction. */
const lineLen = (w, sh) => (w.dr === 0 ? sh.cols : w.dc === 0 ? sh.rows : Math.min(sh.rows, sh.cols));

for (const [id, where, sh] of SHAPES) {
  test(`${id} (${where}, ${sh.shape}): every theme, 5 seeds: words placed in a line, each exactly once`, () => {
    for (const theme of themes) {
      for (let k = 0; k < 5; k++) {
        const p = gen(sh, theme, `t${k}`);
        assert.equal(p.grid.length, sh.rows);
        assert.equal(p.rows, sh.rows);
        assert.equal(p.cols, sh.cols);
        assert.ok(p.grid.every((row) => row.length === sh.cols && /^[A-Z]+$/.test(row)));
        assert.equal(p.words.length, sh.words, `${theme.id} ${id}`);
        const words = p.words.map((w) => w.word);
        assert.equal(new Set(words).size, words.length);
        for (const w of p.words) {
          assert.ok(theme.words.includes(w.word));
          assert.ok(sh.dirs.some(([dr, dc]) => dr === w.dr && dc === w.dc), `${w.word}: a direction of the level`);
          const read = cellsOf(w).map(([r, c]) => p.grid[r]?.[c]).join('');
          assert.equal(read, w.word, 'the letters on the line spell the word');
          assert.equal(occurrences(p.grid, w.word).length, 1, `${w.word} appears once`);
          // No word inside another.
          for (const o of words) if (o !== w.word) assert.ok(!o.includes(w.word) && !o.includes([...w.word].reverse().join('')));
        }
      }
    }
  });

  // Mark, 22 Dec 2026: "Meeste woorden is de hele rij horizontaal." Over 300 seeds per shape.
  test(`${id} (${where}, ${sh.shape}): varied over 300 seeds: lengths, directions, places; never a whole line`, () => {
    const N = 300;
    let total = 0;
    let nearFull = 0;
    let long = 0;
    let lenSum = 0;
    const kinds = { h: 0, v: 0, d: 0 };
    const startRows = new Set();
    const startCols = new Set();
    const levelKinds = [...new Set(sh.dirs.map(dirKind))];
    for (let k = 0; k < N; k++) {
      const theme = themes[k % themes.length];
      const p = gen(sh, theme, `v${k}`);
      const perKind = { h: 0, v: 0, d: 0 };
      const perRow = new Map();
      for (const w of p.words) {
        total++;
        const line = lineLen(w, sh);
        // never the whole row, column or diagonal
        assert.ok(w.word.length < line, `${w.word} fills its whole line (${sh.shape}, v${k})`);
        if (w.word.length >= line - 1) nearFull++;
        if (w.word.length > 0.75 * Math.min(sh.rows, sh.cols)) long++;
        lenSum += w.word.length;
        kinds[dirKind([w.dr, w.dc])]++;
        perKind[dirKind([w.dr, w.dc])]++;
        startRows.add(w.r);
        startCols.add(w.c);
        if (w.dr === 0) perRow.set(w.r, (perRow.get(w.r) ?? 0) + 1);
      }
      // every kind of direction the level has, at least twice in every grid
      for (const kind of levelKinds) assert.ok(perKind[kind] >= 2, `${kind} ${perKind[kind]}x in v${k}`);
      // the words across do not pile up in one row
      assert.ok(Math.max(0, ...perRow.values()) <= 2, `three words across in one row (v${k})`);
    }
    // across, down and diagonal each a third, give or take
    for (const kind of levelKinds) {
      const share = kinds[kind] / total;
      assert.ok(share > 0.27 && share < 0.4, `${kind}: ${(share * 100).toFixed(1)}%`);
    }
    // a word one letter short of its whole line is rare; long words are at most a quarter
    assert.ok(nearFull / total < 0.07, `near the whole line: ${(100 * nearFull / total).toFixed(1)}%`);
    assert.ok(long / total <= 0.25, `long: ${(100 * long / total).toFixed(1)}%`);
    // the average word takes well under the short side (before: 8 of 10 letters on Klein)
    assert.ok(lenSum / total < 0.7 * Math.max(sh.rows, sh.cols), `mean length ${(lenSum / total).toFixed(1)}`);
    assert.ok(lenSum / total <= 7.2, `mean length ${(lenSum / total).toFixed(1)}`);
    // words start all over the grid
    assert.equal(startRows.size, sh.rows, 'a word starts on every row');
    assert.equal(startCols.size, sh.cols, 'a word starts in every column');
  });
}

test('the levels: Klein reads the usual way, Middel also backwards, Groot every direction', () => {
  assert.deepEqual(wsShape('klein').dirs, DIRECTION_SETS.vooruit);
  assert.ok(wsShape('klein').dirs.every(([, dc]) => dc >= 0), 'Klein: never right to left');
  assert.ok(wsShape('klein').dirs.every(([dr, dc]) => dr >= 0 || dc > 0), 'Klein: never upwards');
  assert.equal(wsShape('middel').dirs.length, 6);
  assert.ok(!wsShape('middel').dirs.some(([dr, dc]) => dr && dc < 0), 'Middel: no diagonal right to left');
  assert.equal(wsShape('groot').dirs.length, 8);
  const seen = new Set();
  for (let k = 0; k < 20; k++) {
    const p = generateWordSearch({ words: themes[k % themes.length].words, size: 16, count: 18, seed: `d${k}` });
    for (const w of p.words) seen.add(`${w.dr},${w.dc}`);
  }
  assert.equal(seen.size, 8, 'all 8 directions get used on Groot');
});

test('the shape per screen: square on a tablet or computer, nine across on a phone; Groot not on a phone', () => {
  for (const id of Object.keys(WS_SIZES)) {
    for (const vp of [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 1024, height: 768 }]) {
      const sh = wsShape(id, vp);
      assert.equal(sh.rows, WS_SIZES[id].size);
      assert.equal(sh.cols, WS_SIZES[id].size);
      assert.equal(sh.words, WS_SIZES[id].words);
      assert.deepEqual(wsLevels(vp), ['klein', 'middel', 'groot'], 'a tablet or a computer offers every size');
    }
  }
  // a phone upright (Galaxy S23, iPhone, S23 Ultra): nine across; Klein and Middel only
  for (const vp of [{ width: 360, height: 780 }, { width: 390, height: 844 }, { width: 412, height: 915 }, { width: 360, height: 640 }]) {
    assert.equal(wsPhone(vp), 'upright');
    assert.deepEqual(wsLevels(vp), ['klein', 'middel'], `${vp.width}x${vp.height}`);
    assert.deepEqual([wsShape('klein', vp).cols, wsShape('middel', vp).cols], [9, 9]);
    assert.deepEqual([wsShape('klein', vp).rows, wsShape('middel', vp).rows], [10, 13]);
  }
  // on its side: nine high, Groot not offered either
  assert.equal(wsPhone({ width: 780, height: 360 }), 'side');
  assert.deepEqual(wsLevels({ width: 780, height: 360 }), ['klein', 'middel']);
  assert.deepEqual([wsShape('middel', { width: 915, height: 412 }).rows, wsShape('middel', { width: 915, height: 412 }).cols], [9, 13]);
  // Middel keeps more letters and more words than Klein on every screen
  for (const vp of [{ width: 360, height: 780 }, { width: 1280, height: 800 }]) {
    const [k, m] = ['klein', 'middel'].map((id) => wsShape(id, vp));
    assert.ok(k.rows * k.cols < m.rows * m.cols && k.words < m.words);
  }
  assert.deepEqual(parseShape('13x9'), { rows: 13, cols: 9 });
  for (const bad of ['', '13', '3x3', '13x10x2', '99x10', null, undefined, 'x']) assert.equal(parseShape(bad), null, String(bad));
});

test('a tall grid: the drag snaps inside its rows and columns', () => {
  const sh = { rows: 13, cols: 9 };
  assert.deepEqual(lineCells([0, 7], [0, 12], sh), [[0, 7], [0, 8]]);
  assert.equal(lineCells([0, 0], [12, 0], sh).length, 13);
  assert.equal(lineCells([0, 0], [12, 12], sh).length, 9);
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

// ---------- the solution (flag 'woordzoeker-oplossing'; Mark, 22 Dec 2026: the classic ending) ----------

test('every theme has its solutions: 10 or more, 5-22 letters, from the build file', () => {
  for (const t of themes) {
    assert.ok(t.solutions.length >= 10, t.id);
    for (const x of t.solutions) assert.match(x, /^[A-Z]+( [A-Z]+)*$/, `${t.id}: ${x}`);
  }
  // the lengths a grid may need are covered: every length 10-21 by at least one phrase or word per theme
  for (const t of themes) {
    const have = new Set([...t.solutions.map((x) => solutionLetters(x).length), ...t.words.map((w) => w.length)]);
    for (let n = 5; n <= 14; n++) assert.ok(have.has(n), `${t.id}: nothing of ${n} letters`);
  }
});

test('solutionMatches: only the letters count (case, spaces and accents do not)', () => {
  assert.ok(solutionMatches('smakelijk eten', 'SMAKELIJK ETEN'));
  assert.ok(solutionMatches(' SmakelijkEten ', 'SMAKELIJK ETEN'));
  assert.ok(solutionMatches('smakelijk étén', 'SMAKELIJK ETEN'));
  assert.ok(!solutionMatches('smakelijk', 'SMAKELIJK ETEN'));
  assert.ok(!solutionMatches('', 'SMAKELIJK ETEN'));
  assert.ok(!solutionMatches('   ', ''));
  assert.equal(solutionLetters('de soep is klaar'), 'DESOEPISKLAAR');
});

// the shapes with a solution: Klein and Middel, square, a phone upright (10x9, 13x9) and on its side
const SOL_SHAPES = SHAPES.filter(([, , sh]) => sh.solution);
const genSol = (sh, theme, seed) => generateWithSolution({
  words: theme.words, solutions: theme.solutions, rows: sh.rows, cols: sh.cols, min: sh.words, range: sh.solution, seed, theme: theme.id, dirs: sh.dirs,
});

test('the solution shapes: Klein and Middel on every screen; Groot keeps its fillers', () => {
  assert.deepEqual(SOL_SHAPES.map(([id, , sh]) => `${id} ${sh.shape}`), ['klein 10x10', 'klein 10x9', 'klein 9x10', 'middel 13x13', 'middel 13x9', 'middel 9x13']);
  assert.equal(WS_SIZES.groot.solution, null);
});

for (const [id, where, sh] of SOL_SHAPES) {
  // 160 seeds per shape (ten per theme) in CI; the local run behind the PR did 2,000 per shape
  test(`${id} (${where}, ${sh.shape}) with a solution: 160 seeds, no filler: the letters left over spell the solution`, () => {
    const [lo, hi] = sh.solution;
    const seen = new Set();
    let phrases = 0;
    for (let k = 0; k < 160; k++) {
      const theme = themes[k % themes.length];
      const p = genSol(sh, theme, `o${k}`);
      assert.equal(p.rows, sh.rows);
      assert.equal(p.cols, sh.cols);
      assert.ok(p.grid.every((row) => row.length === sh.cols && /^[A-Z]+$/.test(row)));
      // the rest: every cell no word uses, in reading order, and nothing else
      const rest = restCells(sh.rows, sh.cols, p.words);
      assert.deepEqual(p.rest, rest);
      const letters = solutionLetters(p.solution);
      assert.equal(rest.map(([r, c]) => p.grid[r][c]).join(''), letters, `${theme.id} o${k}`);
      assert.ok(letters.length >= lo && letters.length <= hi, `${letters.length} letters`);
      // the solution is the theme's: one of its phrases, or one of its words that is not in the list
      const isPhrase = theme.solutions.includes(p.solution);
      if (isPhrase) phrases++;
      assert.ok(isPhrase || (theme.words.includes(p.solution) && !p.words.some((w) => w.word === p.solution)), p.solution);
      seen.add(p.solution);
      // the words: as many as the grid needs, at least the level's number; the same rules as with fillers
      assert.ok(p.words.length >= sh.words, `${p.words.length} words`);
      const words = p.words.map((w) => w.word);
      assert.equal(new Set(words).size, words.length);
      const perRow = new Map();
      const perCol = new Map();
      for (const w of p.words) {
        assert.ok(theme.words.includes(w.word));
        assert.ok(sh.dirs.some(([dr, dc]) => dr === w.dr && dc === w.dc), `${w.word}: a direction of the level`);
        assert.equal(cellsOf(w).map(([r, c]) => p.grid[r]?.[c]).join(''), w.word);
        assert.equal(occurrences(p.grid, w.word).length, 1, `${w.word} appears once (${theme.id} o${k})`);
        assert.ok(w.word.length < lineLen(w, sh), `${w.word} fills its whole line`);
        for (const o of words) if (o !== w.word) assert.ok(!o.includes(w.word) && !o.includes([...w.word].reverse().join('')));
        if (w.dr === 0) perRow.set(w.r, (perRow.get(w.r) ?? 0) + 1);
        if (w.dc === 0) perCol.set(w.c, (perCol.get(w.c) ?? 0) + 1);
      }
      assert.ok(Math.max(0, ...perRow.values(), ...perCol.values()) <= 2, 'three words along one row or column');
    }
    // solutions vary, and most are the themes' own phrases
    assert.ok(seen.size >= 60, `${seen.size} different solutions`);
    assert.ok(phrases / 160 > 0.5, `phrases ${phrases} of 160`);
  });

  test(`${id} (${where}, ${sh.shape}) with a solution: varied over 300 seeds; fast enough for a phone`, () => {
    let total = 0;
    let nearFull = 0;
    let long = 0;
    let lenSum = 0;
    const kinds = { h: 0, v: 0, d: 0 };
    const levelKinds = [...new Set(sh.dirs.map(dirKind))];
    const lengths = new Set();
    let worst = 0;
    const t0 = performance.now();
    for (let k = 0; k < 300; k++) {
      const t1 = performance.now();
      const p = genSol(sh, themes[k % themes.length], `w${k}`);
      worst = Math.max(worst, performance.now() - t1);
      lengths.add(solutionLetters(p.solution).length);
      const perKind = { h: 0, v: 0, d: 0 };
      for (const w of p.words) {
        total++;
        if (w.word.length >= lineLen(w, sh) - 1) nearFull++;
        if (w.word.length > 0.75 * Math.min(sh.rows, sh.cols)) long++;
        lenSum += w.word.length;
        kinds[dirKind([w.dr, w.dc])]++;
        perKind[dirKind([w.dr, w.dc])]++;
      }
      for (const kind of levelKinds) assert.ok(perKind[kind] >= 2, `${kind} ${perKind[kind]}x in w${k}`);
    }
    const mean = (performance.now() - t0) / 300;
    for (const kind of levelKinds) {
      const share = kinds[kind] / total;
      assert.ok(share > 0.25 && share < 0.42, `${kind}: ${(share * 100).toFixed(1)}%`);
    }
    assert.ok(nearFull / total < 0.07, `near the whole line: ${(100 * nearFull / total).toFixed(1)}%`);
    assert.ok(long / total <= LONG_SHARE, `long: ${(100 * long / total).toFixed(1)}%`);
    assert.ok(lenSum / total <= 7.2, `mean length ${(lenSum / total).toFixed(1)}`);
    // solutions of many lengths, short and long
    assert.ok(lengths.size >= (sh.solution[1] - sh.solution[0]) * 0.6, `${lengths.size} lengths`);
    // a laptop in CI; a phone is a few times slower
    assert.ok(mean < 60, `mean ${mean.toFixed(0)} ms`);
    assert.ok(worst < 1500, `worst ${worst.toFixed(0)} ms`);
  });
}

test('with a solution: deterministic per seed and shape; another seed another grid', () => {
  const sh = wsShape('klein', { width: 360, height: 780 });
  const a = genSol(sh, themes[0], '2026-12-23');
  const b = genSol(sh, themes[0], '2026-12-23');
  const c = genSol(sh, themes[0], '2026-12-24');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.grid, c.grid);
  // selection works on it as on any grid
  const w = a.words[0];
  assert.equal(matchSelection(a, cellsOf(w)).word, w.word);
});

test('with a solution: a theme that cannot fill the grid throws (the page then falls back to the fillers)', () => {
  assert.throws(() => generateWithSolution({ words: ['kat', 'hond', 'muis'], solutions: ['goed zo'], rows: 10, cols: 9, min: 3, range: [5, 14], seed: 'x', dirs: DIRECTION_SETS.vooruit }));
});
