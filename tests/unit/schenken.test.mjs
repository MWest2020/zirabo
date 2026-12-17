// Schenken (flag 'schenken'): the pour rules, the generator (deterministic, fair, always solvable),
// the solver, the colours with their shapes, and the page's wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CAPACITY, SCHENKEN_LEVELS, SCHENKEN_LABELS, COLOURS, SHAPES, topRun, pourAmount, pour, isSolved, legalMoves,
  solve, replay, longestRun, generateSchenken,
} from '../../public/js/klassiek/schenken.js';
import { flagOn, freeLevel, needsUnlock } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('topRun: the colour on top and how many layers of it lie together', () => {
  assert.equal(topRun([]), null);
  assert.deepEqual(topRun([1, 2, 2]), { colour: 2, count: 2 });
  assert.deepEqual(topRun([3, 3, 3, 3]), { colour: 3, count: 4 });
  assert.deepEqual(topRun([0, 1, 0]), { colour: 0, count: 1 });
});

test('a pour: the top run onto an empty tube or the same colour, as many layers as fit', () => {
  const tubes = [[0, 1, 1], [2, 1], [], [0, 0, 2, 2], [1]];
  assert.equal(pourAmount(tubes, 0, 1), 2); // onto the same colour, both fit
  assert.equal(pourAmount(tubes, 0, 2), 2); // onto an empty tube
  assert.equal(pourAmount(tubes, 0, 3), 0); // a full tube takes nothing
  assert.equal(pourAmount(tubes, 1, 3), 0);
  assert.equal(pourAmount(tubes, 3, 0), 0); // another colour on top
  assert.equal(pourAmount(tubes, 2, 0), 0); // nothing to pour from an empty tube
  assert.equal(pourAmount(tubes, 0, 0), 0); // not onto itself
  assert.equal(pourAmount(tubes, 0, 9), 0); // no such tube
  // only as much as fits: three 1s onto a tube with room for one
  const tight = [[1, 1, 1], [0, 0, 1]];
  assert.equal(pourAmount(tight, 0, 1), 1);
  const after = pour(tight, 0, 1);
  assert.deepEqual(after, [[1, 1], [0, 0, 1, 1]]);
  assert.deepEqual(tight, [[1, 1, 1], [0, 0, 1]], 'the old position is not changed');
  assert.equal(pour(tubes, 3, 0), null);
});

test('solved: every tube empty or full of one colour', () => {
  assert.equal(isSolved([[0, 0, 0, 0], [], [1, 1, 1, 1]]), true);
  assert.equal(isSolved([[0, 0, 0], [0], [1, 1, 1, 1]]), false);
  assert.equal(isSolved([[0, 0, 0, 1], [1, 1, 1, 0]]), false);
  assert.equal(CAPACITY, 4);
});

test('levels: 4, 6, 8 and 10 colours, each with two empty tubes; 4 colours free, the rest with the full version', () => {
  assert.deepEqual(SCHENKEN_LEVELS, ['4', '6', '8', '10']);
  for (const l of SCHENKEN_LEVELS) {
    assert.equal(SCHENKEN_LABELS[l], l === '4' ? '4 kleuren' : l);
    const p = generateSchenken('abcd1234', l);
    assert.equal(p.tubes.length, Number(l) + 2);
    assert.deepEqual(p.tubes.slice(-2), [[], []]);
    const counts = new Map();
    for (const c of p.tubes.flat()) counts.set(c, (counts.get(c) ?? 0) + 1);
    assert.equal(counts.size, Number(l));
    for (const n of counts.values()) assert.equal(n, CAPACITY);
  }
  assert.equal(freeLevel(SCHENKEN_LEVELS), '4');
  assert.equal(needsUnlock({ kind: 'extra' }, '4', SCHENKEN_LEVELS), false);
  for (const l of ['6', '8', '10']) assert.equal(needsUnlock({ kind: 'extra' }, l, SCHENKEN_LEVELS), true);
  assert.throws(() => generateSchenken('x', '5'));
});

test('the generator: the same seed, the same puzzle; another seed, another one', () => {
  for (const l of SCHENKEN_LEVELS) {
    assert.deepEqual(generateSchenken('seed1', l), generateSchenken('seed1', l));
    assert.notDeepEqual(generateSchenken('seed1', l).tubes, generateSchenken('seed2', l).tubes);
  }
});

test('every generated puzzle is fair and solvable: the solver\'s pours, replayed, sort every tube', () => {
  for (const l of SCHENKEN_LEVELS) {
    const seeds = l === '10' ? 40 : 80;
    for (let i = 0; i < seeds; i++) {
      const { tubes } = generateSchenken(`s${i}`, l);
      assert.equal(isSolved(tubes), false, `${l}/${i}: solved at the start`);
      assert.ok(longestRun(tubes) <= 2, `${l}/${i}: three of a colour together at the start`);
      assert.ok(tubes.slice(0, -2).every((t) => t.length === CAPACITY), `${l}/${i}: every coloured tube full`);
      const moves = solve(tubes);
      assert.ok(Array.isArray(moves), `${l}/${i}: no solution`);
      // never in a handful of pours: at least as many as there are colours
      assert.ok(moves.length >= Number(l), `${l}/${i}: ${moves.length} pours`);
      const end = replay(tubes, moves);
      assert.ok(end && isSolved(end), `${l}/${i}: the replay does not sort`);
    }
  }
});

test('the solver: a stuck position has no solution; a sorted one needs no pours; replay refuses a bad pour', () => {
  // no room anywhere and no matching tops: stuck
  const stuck = [[0, 1, 0, 1], [1, 0, 1, 0]];
  assert.deepEqual(legalMoves(stuck), []);
  assert.equal(solve(stuck), null);
  assert.deepEqual(solve([[0, 0, 0, 0], []]), []);
  assert.equal(replay([[0], [1]], [[0, 1]]), null);
});

test('fast enough for a phone: 10 colours made and checked well under 1.5 s', () => {
  const t0 = performance.now();
  for (let i = 0; i < 10; i++) generateSchenken(`t${i}`, '10');
  const each = (performance.now() - t0) / 10;
  assert.ok(each < 150, `${each.toFixed(0)} ms per puzzle`);
});

test('colour-blind safe: ten colours, each with its own shape and name; the ink is AA on every layer colour', () => {
  assert.equal(COLOURS.length, 10);
  assert.equal(SHAPES.length, 10);
  assert.equal(new Set(COLOURS.map((c) => c.name)).size, 10);
  assert.equal(new Set(COLOURS.map((c) => c.shape)).size, 10);
  assert.equal(new Set(SHAPES).size, 10);
  const css = read('public/css/zirabo.css');
  const block = (from, to) => css.slice(css.indexOf(from), to ? css.indexOf(to) : undefined);
  const light = block(':root {', '@media (prefers-color-scheme: dark)');
  const dark = block('@media (prefers-color-scheme: dark)', ':root[data-theme="dark"]');
  const chosen = block(':root[data-theme="dark"]', '[data-game]');
  const tok = (b, name) => b.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
  for (const [mode, b] of [['light', light], ['dark', dark]]) {
    const ink = tok(b, 'z-ink');
    const seen = new Set();
    for (let k = 0; k < 10; k++) {
      const c = tok(b, `z-pr${k}`);
      assert.ok(c, `${mode}: --z-pr${k}`);
      seen.add(c);
      assert.ok(contrast(ink, c) >= 4.5, `${mode}: the shape on pr${k} is ${contrast(ink, c).toFixed(2)}:1`);
    }
    assert.equal(seen.size, 10, `${mode}: ten different colours`);
  }
  for (let k = 0; k < 10; k++) assert.equal(tok(chosen, `z-pr${k}`), tok(dark, `z-pr${k}`));
  const k = read('public/css/klassiek.css');
  for (let i = 0; i < 10; i++) assert.match(k, new RegExp(`\\.sc-layer\\.pr${i} \\{ background: var\\(--z-pr${i}\\); \\}`));
});

test('the page: behind its flag (on), endless (no archive), in Klassiekers, offline, in the app too', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.schenken, 'on'); // live since 18 Dec 2026 (issue #46)
  assert.equal(flagOn(cfg, 'schenken', 'feat-schenken.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'schenken', 'honeybomb.westerweel.work'), true);
  assert.equal(appConfig(cfg).platform.flags.schenken, 'on');
  const app = read('public/js/klassiek/schenken-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: SCHENKEN_LEVELS, defaultLevel: '4', flag: 'schenken', archive: false \}\)/);
  const home = read('public/puzzels/index.html');
  const sec = home.slice(home.indexOf('data-section="klassiekers"'));
  assert.match(sec.slice(0, sec.indexOf('</section>')), /<div class="z-tile" data-game="schenken" data-flag="schenken" hidden>/);
  assert.match(home, /id="tileSchenken" href="\/klassiek\/schenken\/\?nieuw=1"/);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/schenken/', '/js/klassiek/schenken.js', '/js/klassiek/schenken-app.js']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('public/img/marks.svg'), /<symbol id="schenken" viewBox="0 0 48 48">/);
  assert.match(read('public/css/zirabo.css'), /\[data-game="schenken"\] \{ --accent: var\(--z-pour\);/);
});
