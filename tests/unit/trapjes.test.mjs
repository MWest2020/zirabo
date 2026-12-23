// Trapjes (public/js/klassiek/trapjes.js): every level over many seeds has exactly one solution (by an
// independent search that shares no code with the generator), is solved by reasoning within its tier,
// is a real Latin square with signs that hold; determinism, timing, conflicts and hints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateTrapjes, TRAPJES_LEVELS, LEVEL_TIER, MIN_SIGNS, LT, GT, NONE, grade, solve, conflicts, isSolved, nextHint,
} from '../../public/js/klassiek/trapjes.js';

/**
 * An independent solution count: plain depth-first search, the empty square with the fewest digits
 * allowed by its row, column and the signs to its filled neighbours first. No candidate masks, no
 * reasoning shared with trapjes.js.
 */
export function countSolutions(p, limit = 2) {
  const { n } = p;
  const g = p.givens.slice();
  const holds = (a, b, s) => s === NONE || (s === LT ? a < b : a > b);
  // the signs as "smaller -> bigger" edges; a square at the top of a chain of k smaller squares is at
  // least k + 1, at the foot of a chain of k bigger ones at most n - k (worked out once, on the signs)
  const up = Array.from({ length: n * n }, () => []);
  const down = Array.from({ length: n * n }, () => []);
  const edge = (a, b, s) => { if (s === LT) { up[a].push(b); down[b].push(a); } else if (s === GT) { up[b].push(a); down[a].push(b); } };
  for (let r = 0; r < n; r++) for (let c = 0; c < n - 1; c++) edge(r * n + c, r * n + c + 1, p.h[r * (n - 1) + c]);
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n; c++) edge(r * n + c, (r + 1) * n + c, p.v[r * n + c]);
  const depth = (adj) => {
    const memo = new Array(n * n).fill(-1);
    const f = (i) => (memo[i] >= 0 ? memo[i] : (memo[i] = adj[i].reduce((m, j) => Math.max(m, 1 + f(j)), 0)));
    return Array.from({ length: n * n }, (_, i) => f(i));
  };
  const lo = depth(down).map((k) => k + 1);
  const hi = depth(up).map((k) => n - k);
  const allowed = (i) => {
    const r = Math.floor(i / n);
    const c = i % n;
    const out = [];
    for (let d = lo[i]; d <= hi[i]; d++) {
      let ok = true;
      for (let k = 0; k < n && ok; k++) {
        if (k !== c && g[r * n + k] === d) ok = false;
        if (k !== r && g[k * n + c] === d) ok = false;
      }
      if (ok && c > 0 && g[i - 1]) ok = holds(g[i - 1], d, p.h[r * (n - 1) + c - 1]);
      if (ok && c < n - 1 && g[i + 1]) ok = holds(d, g[i + 1], p.h[r * (n - 1) + c]);
      if (ok && r > 0 && g[i - n]) ok = holds(g[i - n], d, p.v[(r - 1) * n + c]);
      if (ok && r < n - 1 && g[i + n]) ok = holds(d, g[i + n], p.v[r * n + c]);
      if (ok) out.push(d);
    }
    return out;
  };
  let count = 0;
  const walk = () => {
    if (count >= limit) return;
    let best = -1;
    let bestList = null;
    for (let i = 0; i < n * n; i++) {
      if (g[i]) continue;
      const list = allowed(i);
      if (!list.length) return;
      if (!bestList || list.length < bestList.length) { best = i; bestList = list; }
    }
    if (best < 0) { count++; return; }
    for (const d of bestList) { g[best] = d; walk(); g[best] = 0; }
  };
  walk();
  return count;
}

const SEEDS = { 4: 300, 5: 300, 6: 150, 7: 60 };

for (const level of TRAPJES_LEVELS) {
  test(`trapjes ${level}x${level}: ${SEEDS[level]} seeds, each exactly one solution, solved by reasoning within tier ${LEVEL_TIER[level]}`, () => {
    const n = Number(level);
    for (let s = 0; s < SEEDS[level]; s++) {
      const p = generateTrapjes(`seed${s}`, level);
      assert.equal(p.n, n);
      // the solution is a Latin square
      for (let k = 0; k < n; k++) {
        const row = new Set(p.solution.slice(k * n, k * n + n));
        const col = new Set(Array.from({ length: n }, (_, r) => p.solution[r * n + k]));
        assert.equal(row.size, n);
        assert.equal(col.size, n);
      }
      // givens and signs agree with the solution
      p.givens.forEach((d, i) => { if (d) assert.equal(d, p.solution[i]); });
      assert.equal(conflicts(p, p.solution).cells.size, 0);
      assert.ok(isSolved(p, p.solution));
      // exactly one solution: the independent search and the generator's own
      assert.equal(countSolutions(p), 1, `seed${s}: independent count`);
      assert.equal(solve(p).count, 1, `seed${s}: solve`);
      assert.deepEqual(solve(p).solution, p.solution);
      // no guessing: reasoning within the level's tier solves it
      const g = grade(p, LEVEL_TIER[level]);
      assert.ok(g.solved, `seed${s}: reasoning`);
      assert.ok(p.tier <= LEVEL_TIER[level]);
      // a puzzle of signs: at least the level's floor of them
      assert.ok(p.clues.signs >= MIN_SIGNS[level], `seed${s}: signs`);
    }
  });
}

test('trapjes: the same seed and level give the same puzzle; another seed another', () => {
  for (const level of TRAPJES_LEVELS) {
    assert.deepEqual(generateTrapjes('2026-12-23', level), generateTrapjes('2026-12-23', level));
    assert.notDeepEqual(generateTrapjes('2026-12-23', level).solution, generateTrapjes('2026-12-24', level).solution);
  }
  assert.throws(() => generateTrapjes('x', '9'));
});

test('trapjes: a 7x7 puzzle is made fast enough for a phone (well under a second on a laptop)', () => {
  let worst = 0;
  for (let s = 0; s < 40; s++) {
    const t0 = performance.now();
    generateTrapjes(`time${s}`, '7');
    worst = Math.max(worst, performance.now() - t0);
  }
  assert.ok(worst < 400, `worst ${worst.toFixed(0)} ms`);
});

test('trapjes: conflicts find a digit twice and a sign that does not hold', () => {
  const p = generateTrapjes('conflict', '5');
  const n = 5;
  const values = new Array(n * n).fill(0);
  values[0] = 3;
  values[2] = 3; // the same digit twice in row 1
  const c = conflicts(p, values);
  assert.ok(c.cells.has(0) && c.cells.has(2));
  // a sign between two filled squares that breaks it
  const k = p.h.findIndex(Boolean);
  if (k >= 0) {
    const r = Math.floor(k / (n - 1));
    const col = k % (n - 1);
    const vals = new Array(n * n).fill(0);
    const [a, b] = p.h[k] === LT ? [4, 2] : [2, 4];
    vals[r * n + col] = a;
    vals[r * n + col + 1] = b;
    const cc = conflicts(p, vals);
    assert.ok(cc.h.has(k));
    assert.ok(cc.cells.has(r * n + col) && cc.cells.has(r * n + col + 1));
  }
  const kv = p.v.findIndex(Boolean);
  if (kv >= 0) {
    const vals = new Array(n * n).fill(0);
    const [a, b] = p.v[kv] === GT ? [1, 5] : [5, 1];
    vals[kv] = a;
    vals[kv + n] = b;
    assert.ok(conflicts(p, vals).v.has(kv));
  }
  assert.equal(conflicts(p, p.givens).cells.size, 0);
});

test('trapjes: a hint takes a wrong digit away first, then gives the selected square, then the surest square', () => {
  const p = generateTrapjes('hint', '6');
  const n = 6;
  const values = p.givens.slice();
  const empty = values.findIndex((d) => !d);
  values[empty] = (p.solution[empty] % n) + 1; // wrong
  assert.deepEqual(nextHint(p, values), { i: empty, to: 0, why: 'wrong' });
  values[empty] = 0;
  assert.deepEqual(nextHint(p, values, empty), { i: empty, to: p.solution[empty], why: 'digit' });
  const h = nextHint(p, values);
  assert.equal(h.why, 'digit');
  assert.equal(values[h.i], 0);
  assert.equal(h.to, p.solution[h.i]);
  // hints alone solve the puzzle
  let guard = 0;
  for (let next = nextHint(p, values); next && guard < 100; next = nextHint(p, values), guard++) values[next.i] = next.to;
  assert.ok(isSolved(p, values));
  assert.equal(nextHint(p, values), null);
});
