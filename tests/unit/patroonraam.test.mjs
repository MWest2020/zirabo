// Patroonraam (public/js/klassiek/patroonraam.js): every puzzle has exactly one right answer. The check here
// is written apart from the generator's own: for every attribute it tries every reading listed in predict()
// (the same everywhere, per row, per column, a step along rows or columns with one step or each line its own,
// three values each once per row or column, constant along the diagonals, a line that repeats an earlier one,
// and for the count a sum, a difference either way or without sign, a product, a constant line total), keeps
// the readings that fit, and demands that they all name the same missing square and that exactly one option is
// that square. The space of one property's rules is finite: every grid in it is checked against both checkers. Also:
// the level is the number of rules, the options per level, the options balanced (the most common value of
// an attribute among them never gives the answer away), the same seed the same puzzle, every word in EN.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PATROON_LEVELS, RULES_PER_LEVEL, OPTIONS_PER_LEVEL, ATTRS, PLAIN, POINTED, COLOURS, makePuzzle, explain, hintAttr, struckOption, shapePath, layout,
  ruleSpace, ruleGrid, readings, coupled,
} from '../../public/js/klassiek/patroonraam.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';

const SEEDS = 2500;
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** The values of `attr` the grid's readings predict for the missing square (out-of-range ones dropped). */
function predict(grid, attr, pointed) {
  const range = attr === 'count' ? [1, 2, 3, 4] : attr === 'rot' ? [0, 1, 2, 3] : attr === 'colour' ? COLOURS : pointed ? POINTED : PLAIN;
  const cell = (r, c) => grid[r][c][attr];
  const mod = attr === 'rot' ? 4 : 0;
  const norm = (x) => (mod ? ((x % mod) + mod) % mod : x);
  const numeric = attr === 'count' || attr === 'rot';
  const preds = [];
  const lines = (byCol) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (byCol ? cell(j, i) : cell(i, j))));
  for (const byCol of [false, true]) {
    const L = lines(byCol);
    const [l0, l1, l2] = L; // l2[2] is the missing square either way
    const a = l2[0];
    const b = l2[1];
    // constant within each line
    if ([l0, l1].every((l) => l[0] === l[1] && l[1] === l[2]) && a === b) preds.push(a);
    if (numeric) {
      // arithmetic along each line, each its own step
      const isStep = (l) => norm(l[1] - l[0]) === norm(l[2] - l[1]);
      if (isStep(l0) && isStep(l1)) preds.push(norm(b + (b - a)));
      // one step for the whole grid
      const d = norm(l0[1] - l0[0]);
      if ([l0, l1].every((l) => norm(l[1] - l[0]) === d && norm(l[2] - l[1]) === d)) preds.push(norm(b + d));
    }
    // each line a permutation of the same three values
    const S = [...new Set(l0)].sort();
    const permOf = (l) => [...l].sort().join() === S.join();
    if (S.length === 3 && permOf(l0) && permOf(l1) && a !== b && S.includes(a) && S.includes(b)) preds.push(S.find((x) => x !== a && x !== b));
    // the last line repeats the first or the second
    for (const src of [l0, l1]) if (src[0] === a && src[1] === b) preds.push(src[2]);
    if (attr === 'count') {
      if ([l0, l1].every((l) => l[2] === l[0] + l[1])) preds.push(a + b);
      if ([l0, l1].every((l) => l[2] === l[0] - l[1])) preds.push(a - b);
      if ([l0, l1].every((l) => l[2] === l[1] - l[0])) preds.push(b - a);
      if ([l0, l1].every((l) => l[2] === Math.abs(l[0] - l[1]))) preds.push(Math.abs(a - b));
      if ([l0, l1].every((l) => l[2] === l[0] * l[1])) preds.push(a * b);
      if ([l0, l1].every((l) => l[0] === l[1] + l[2])) preds.push(a - b); // the first is the sum of the other two
      const sum = (l) => l[0] + l[1] + l[2];
      if (sum(l0) === sum(l1)) preds.push(sum(l0) - a - b);
      // the line totals stepping (the third total = the second + (second - first))
      if (sum(l0) !== sum(l1)) preds.push(2 * sum(l1) - sum(l0) - a - b);
    }
    if (attr === 'rot') {
      // quarter turns added or taken away: the third from the first two, or the first from the other two
      if ([l0, l1].every((l) => norm(l[2] - l[0] - l[1]) === 0)) preds.push(norm(a + b));
      if ([l0, l1].every((l) => norm(l[2] - l[0] + l[1]) === 0)) preds.push(norm(a - b));
      if ([l0, l1].every((l) => norm(l[2] - l[1] + l[0]) === 0)) preds.push(norm(b - a));
    }
  }
  // the same everywhere
  const all = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => [r, c])).filter(([r, c]) => r < 2 || c < 2).map(([r, c]) => cell(r, c));
  if (all.every((x) => x === all[0])) preds.push(all[0]);
  // constant along the diagonals or the anti-diagonals (wrapping round)
  for (const f of [(r, c) => (c - r + 3) % 3, (r, c) => (r + c) % 3]) {
    const groups = new Map();
    let ok = true;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) continue;
      const k = f(r, c);
      if (groups.has(k) && groups.get(k) !== cell(r, c)) ok = false;
      groups.set(k, cell(r, c));
    }
    if (ok && groups.has(f(2, 2))) preds.push(groups.get(f(2, 2)));
  }
  return new Set(preds.filter((x) => range.includes(x)));
}

const eq = (x, y) => ATTRS.every((a) => x[a] === y[a]);

/** A link between two properties over the eight visible squares that names another value at the gap. */
function linkedWrong(grid) {
  const cells = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(grid[r][c]);
  const gap = cells.pop();
  return ATTRS.some((from) => ATTRS.some((to) => {
    if (from === to) return false;
    const pairs = new Set(cells.map((x) => `${x[from]}>${x[to]}`));
    const keys = new Set(cells.map((x) => x[from]));
    if (pairs.size !== keys.size) return false; // not a function: no link
    const hit = cells.find((x) => x[from] === gap[from]);
    return hit !== undefined && hit[to] !== gap[to];
  }));
}

test('patroonraam: exactly one right answer at every level, by every reading a player might take', () => {
  for (const level of PATROON_LEVELS) {
    for (let i = 0; i < SEEDS; i++) {
      const p = makePuzzle(`t${i}`, level);
      const want = {};
      for (const a of ATTRS) {
        const pred = predict(p.grid, a, p.pointed);
        assert.equal(pred.size, 1, `${level} t${i} ${a}: readings give ${[...pred]}`);
        want[a] = [...pred][0];
      }
      assert.ok(eq(want, p.grid[2][2]), `${level} t${i}: the readings name another square`);
      assert.ok(!linkedWrong(p.grid), `${level} t${i}: one property gives another away wrongly`);
      const hits = p.options.filter((o) => eq(o, want));
      assert.equal(hits.length, 1, `${level} t${i}: ${hits.length} options fit`);
      assert.ok(eq(p.options[p.answerIndex], want), `${level} t${i}: answerIndex`);
    }
  }
});

test('patroonraam: the level is the number of rules; options per level; fair options', () => {
  for (const level of PATROON_LEVELS) {
    let twoOff = 0;
    for (let i = 0; i < 600; i++) {
      const p = makePuzzle(`f${i}`, level);
      const ruled = p.rules.filter((r) => r.kind !== 'const');
      assert.equal(ruled.length, RULES_PER_LEVEL[level], `${level} f${i}`);
      assert.equal(p.ruled, RULES_PER_LEVEL[level]);
      assert.equal(p.options.length, OPTIONS_PER_LEVEL[level]);
      assert.ok(p.options.length >= 4 && p.options.length <= 6);
      // all distinct
      p.options.forEach((o, j) => assert.equal(p.options.findIndex((q) => eq(q, o)), j, `${level} f${i}: twins`));
      // every wrong option differs from the answer in at least one attribute; at most two below Moeilijk
      for (const [j, o] of p.options.entries()) {
        if (j === p.answerIndex) continue;
        const off = ATTRS.filter((a) => o[a] !== p.answer[a]).length;
        assert.ok(off >= 1 && off <= (level === 'moeilijk' ? 3 : 2), `${level} f${i}: off by ${off}`);
        if (off >= 2) twoOff++;
      }
      // balanced: for no attribute is the answer's value the one most options share
      for (const a of ATTRS) {
        const n = new Map();
        for (const o of p.options) n.set(o[a], (n.get(o[a]) ?? 0) + 1);
        const mine = n.get(p.answer[a]);
        const others = Math.max(0, ...[...n].filter(([v]) => v !== p.answer[a]).map(([, c]) => c));
        if (n.size > 1) assert.ok(mine <= others, `${level} f${i} ${a}: the answer's value is the most common (${mine} vs ${others})`);
      }
      // a rule is visible: its attribute changes among the eight squares
      for (const r of ruled) assert.ok(new Set(p.grid.flat().slice(0, 8).map((s) => s[r.attr])).size >= 2);
      // a turning direction only with shapes that point
      if (ruled.some((r) => r.attr === 'rot')) assert.ok(p.grid.flat().every((s) => POINTED.includes(s.shape)));
      else assert.ok(p.grid.flat().every((s) => s.rot === 0));
      // the hints: a ruled attribute; a wrong option struck out
      assert.ok(ruled.some((r) => r.attr === hintAttr(p)));
      assert.notEqual(struckOption(p), p.answerIndex);
      assert.equal(explain(p).length, ruled.length);
      // two or three rules are really separate: one 'row' at most, one 'prog' at most, 'dist' with distinct shifts
      const kinds = ruled.map((r) => r.kind);
      assert.ok(kinds.filter((k) => k === 'row').length <= 1, `${level} f${i}: two row rules`);
      assert.ok(kinds.filter((k) => k === 'prog').length <= 1, `${level} f${i}: two step rules`);
      const shifts = ruled.filter((r) => r.kind === 'dist').map((r) => r.shift);
      assert.equal(new Set(shifts).size, shifts.length, `${level} f${i}: dist rules move as one`);
    }
    assert.ok(twoOff > 0, `${level}: options differ in more than one attribute too`);
  }
});

test('patroonraam: the same seed the same puzzle; another seed another', () => {
  for (const level of PATROON_LEVELS) {
    assert.deepEqual(makePuzzle('abc123', level), makePuzzle('abc123', level));
    const shapes = new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(makePuzzle(`d${i}`, level).grid)));
    assert.ok(shapes.size >= 18, `${level}: ${shapes.size} different grids of 20`);
  }
});

test('patroonraam: every kind of rule turns up at every level, and the shapes draw', () => {
  for (const level of PATROON_LEVELS) {
    const kinds = new Set();
    for (let i = 0; i < 1500; i++) for (const r of makePuzzle(`k${i}`, level).rules) if (r.kind !== 'const') kinds.add(`${r.attr}:${r.kind}`);
    for (const k of ['shape:row', 'shape:dist', 'count:row', 'count:prog', 'count:dist', 'rot:row', 'rot:prog', 'rot:dist', 'colour:row', 'colour:dist']) assert.ok(kinds.has(k), `${level}: ${k}`);
  }
  for (const s of [...PLAIN, ...POINTED]) assert.match(shapePath(s, 20), /^M[-\d. ]/, s);
  for (const n of [1, 2, 3, 4]) assert.equal(layout(n).at.length, n);
});

test('patroonraam: the colours differ in lightness, not hue alone (colour-blind players)', () => {
  const css = read('public/css/patroonraam.css');
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const fill = (sel) => new RegExp(`\\.${sel} \\{ fill: (#[0-9a-f]{6}); \\}`).exec(css)?.[1];
  // the middle colour is striped (its ground under the stripes counts): light, striped, dark
  const l = ['pr-geel', 'pr-stripe-bg', 'pr-blauw'].map((c) => lum(fill(c)));
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  assert.ok(ratio(l[0], l[1]) >= 2.5, `geel/oranje ${ratio(l[0], l[1]).toFixed(2)}`);
  assert.ok(ratio(l[1], l[2]) >= 1.8, `oranje/blauw ${ratio(l[1], l[2]).toFixed(2)}`);
  assert.ok(ratio(l[0], l[2]) >= 4.5, `geel/blauw ${ratio(l[0], l[2]).toFixed(2)}`);
  assert.match(css, /\.pr-oranje \{ fill: url\(#prStripes\); \}/);
  assert.match(read('public/klassiek/patroonraam/index.html'), /<pattern id="prStripes"/);
  assert.equal(COLOURS.length, 3);
  // every figure has an ink outline, and the answer's drop waits for motion to be welcome
  assert.match(css, /\.pr-shape \{ stroke: var\(--z-ink\);/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.pr-drop/);
});

test('patroonraam: the page, the words and the card', () => {
  const app = read('public/js/klassiek/patroonraam-app.js');
  const keys = [...app.matchAll(/msg\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  assert.ok(keys.length > 40);
  for (const k of keys) assert.ok(k in EN, `EN: ${k}`);
  assert.ok(HOWTO.patroonraam.nl.length && HOWTO.patroonraam.en.length);
  const html = read('public/klassiek/patroonraam/index.html');
  assert.match(html, /<link rel="stylesheet" href="\/css\/kiss\.css">\n {2}<link rel="stylesheet" href="\/css\/patroonraam\.css">/);
  assert.match(html, /id="timer"[^>]* hidden>/);
  assert.match(html, /id="clockBtn" data-icon="clock"/);
  assert.match(app, /startPage\(\{ game: GAME, levels: PATROON_LEVELS, defaultLevel: 'makkelijk', flag: GAME, archive: false \}\)/);
  // nothing about a brain, an IQ or other players
  const all = `${html}\n${app}\n${Object.entries(EN).filter(([k]) => app.includes(`'${k}'`) || html.includes(k)).map(([, v]) => v).join('\n')}`;
  assert.doesNotMatch(all, /\bIQ\b|brein|brain|hersen|slimmer|smarter|percentiel|percentile/i);
});

test('patroonraam: every grid of one property the generator can draw: both checkers agree on it', () => {
  // z444 (agy, review round 1): count rows 1 3 2 / 3 2 1 / 2 1 ?, where |a - b| says 1 and "each once" says 3
  const z = { attr: 'count', kind: 'dist', set: [1, 3, 2], shift: 1, offset: 0 };
  assert.equal(readings(ruleGrid(z), 'count').size, 2);
  for (const [attr, pointed] of [['shape', false], ['shape', true], ['count', false], ['rot', true], ['colour', false]]) {
    const space = ruleSpace(attr, pointed);
    assert.ok(space.length >= 42, `${attr}: ${space.length}`);
    let clean = 0;
    for (const rule of space) {
      const grid = ruleGrid(rule);
      const truth = grid[2][2][attr];
      const mine = predict(grid, attr, pointed);
      const theirs = readings(grid, attr);
      const ok = mine.size === 1 && mine.has(truth);
      assert.equal(theirs.size === 1 && theirs.has(truth), ok, `${attr} ${JSON.stringify(rule)}: the checkers disagree`);
      if (ok) clean++;
    }
    // the generator keeps only the clean ones (makePuzzle rejects the rest); a good share is left
    assert.ok(clean >= space.length * 0.8, `${attr}: ${clean} of ${space.length} clean`);
  }
});

test('patroonraam: a property that gives another away at the gap is found by both checks', () => {
  // the count follows the colour on the eight visible squares (geel 1, oranje 2, blauw 3), the gap breaks it
  const sq = (colour, count) => ({ shape: 'cirkel', rot: 0, colour, count });
  const grid = [[sq('geel', 1), sq('oranje', 2), sq('blauw', 3)], [sq('oranje', 2), sq('blauw', 3), sq('geel', 1)], [sq('blauw', 3), sq('geel', 1), sq('oranje', 3)]];
  assert.equal(coupled(grid, grid[2][2]), true);
  assert.equal(linkedWrong(grid), true);
  grid[2][2] = sq('oranje', 2);
  assert.equal(coupled(grid, grid[2][2]), false);
  assert.equal(linkedWrong(grid), false);
});

// a fixed seed gives a fixed puzzle: a change to the generator that moves them must be meant
const SNAP = {
  makkelijk: ['snap1', 'snap2', 'snap3'],
  normaal: ['snap1', 'snap2', 'snap3'],
  moeilijk: ['snap1', 'snap2', 'snap3'],
};
const code = (sq) => `${sq.shape}${sq.count}${sq.colour[0]}${sq.rot}`;
const snapshot = (p) => `${p.grid.flat().map(code).join(' ')} | ${p.options.map(code).join(' ')} | ${p.answerIndex}`;
const SNAPSHOT = {
  'makkelijk:snap1': 'ster3b0 ster3b0 ster3b0 ster2b0 ster2b0 ster2b0 ster4b0 ster4b0 ster4b0 | ster4b0 ster3b0 ster4g0 ster3g0 | 0',
  'makkelijk:snap2': 'kruis3o0 vierkant3o0 driehoek3o0 vierkant3o0 driehoek3o0 kruis3o0 driehoek3o0 kruis3o0 vierkant3o0 | kruis1o0 vierkant3o0 kruis3o0 vierkant1o0 | 1',
  'makkelijk:snap3': 'driehoek1b0 driehoek1o0 driehoek1g0 driehoek1o0 driehoek1g0 driehoek1b0 driehoek1g0 driehoek1b0 driehoek1o0 | kruis1o0 driehoek1o0 driehoek1g0 kruis1g0 | 1',
  'normaal:snap1': 'druppel2g1 druppel2b1 druppel2o1 druppel2o3 druppel2g3 druppel2b3 druppel2b0 druppel2o0 druppel2g0 | druppel2g3 druppel2g1 druppel2b1 druppel2g0 druppel2b0 druppel2b3 | 3',
  'normaal:snap2': 'pijl1o2 pijl1b3 pijl1g0 pijl1b0 pijl1g2 pijl1o3 pijl1g3 pijl1o0 pijl1b2 | pijl1b2 pijl1g3 pijl1b3 pijl1g2 pijl1o2 pijl1o3 | 0',
  'normaal:snap3': 'driehoek2o0 driehoek3o0 driehoek4o0 cirkel2o0 cirkel3o0 cirkel4o0 kruis1o0 kruis2o0 kruis3o0 | kruis3o0 driehoek3o0 cirkel3o0 kruis2o0 cirkel2o0 driehoek2o0 | 0',
  'moeilijk:snap1': 'halfrond3o1 pijl3g1 druppel3b1 druppel3g2 halfrond3b2 pijl3o2 pijl3b0 druppel3o0 halfrond3g0 | druppel3o1 druppel3g1 druppel3g0 halfrond3o0 halfrond3o1 halfrond3g0 | 5',
  'moeilijk:snap2': 'pijl1g1 halfrond1b1 druppel1o1 druppel1b0 pijl1o0 halfrond1g0 halfrond1o3 druppel1g3 pijl1b3 | pijl1b3 pijl1b0 halfrond1b0 halfrond1o0 halfrond1o3 pijl1o3 | 0',
  'moeilijk:snap3': 'cirkel4g0 kruis3o0 driehoek2b0 driehoek3o0 cirkel2b0 kruis1g0 kruis4b0 driehoek3g0 cirkel2o0 | kruis2b0 cirkel1b0 kruis1b0 cirkel2o0 kruis2o0 cirkel1o0 | 3',
};

test('patroonraam: fixed seeds, fixed puzzles (a regression snapshot)', () => {
  for (const [level, seeds] of Object.entries(SNAP)) for (const seed of seeds) {
    const got = snapshot(makePuzzle(seed, level));
    assert.equal(got, SNAPSHOT[`${level}:${seed}`], `${level}:${seed}`);
  }
});
