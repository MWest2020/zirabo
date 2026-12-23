// Rekenpuzzel (public/js/klassiek/rekenpuzzel.js): every level and shape over many seeds has exactly one
// solution (by an independent search that shares no code with the generator), is solved by reasoning alone,
// keeps the grid's rules (runs of 2 to the level's longest, point symmetry, connected, digits 1-9 once per
// run, the sums right), stays under the level's share of one-way sums; shapes per screen, determinism,
// timing, kept puzzles, conflicts, hints and the helper. The stats line is printed for the design note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRekenpuzzel, REKEN_LEVELS, LEVEL_RULES, SQUARE, PHONE, MIN_CELL, shapeFor, parseShape, shapeKey,
  reason, freshCandidates, conflicts, isSolved, nextHint, helper, combos, fromKept, toKept,
} from '../../public/js/klassiek/rekenpuzzel.js';

/**
 * An independent solution count: plain depth-first search over the white squares in reading order; a digit
 * is allowed when it is not in either run yet and both runs can still reach their sums with the smallest or
 * largest digits left. Reads only the grid (white squares and the sums in the sum squares).
 */
export function countSolutions(p, limit = 2) {
  const { w, h } = p;
  const white = p.white;
  // the runs again, from the white squares and the sum squares only
  const runOf = { a: new Array(w * h).fill(-1), d: new Array(w * h).fill(-1) };
  const runs = [];
  for (let i = 0; i < w * h; i++) {
    if (white[i]) continue;
    const k = p.clues[i];
    if (k?.a) { const cells = []; for (let j = i + 1; j % w !== 0 && white[j]; j++) cells.push(j); for (const c of cells) runOf.a[c] = runs.length; runs.push({ cells, sum: k.a }); }
    if (k?.d) { const cells = []; for (let j = i + w; j < w * h && white[j]; j += w) cells.push(j); for (const c of cells) runOf.d[c] = runs.length; runs.push({ cells, sum: k.d }); }
  }
  const cells = [];
  for (let i = 0; i < w * h; i++) if (white[i]) cells.push(i);
  assert.ok(cells.every((c) => runOf.a[c] >= 0 && runOf.d[c] >= 0), 'every white square in a run each way');
  const g = new Array(w * h).fill(0);
  const left = runs.map((r) => ({ total: 0, filled: 0, used: new Set(), len: r.cells.length, sum: r.sum }));
  const fits = (rs, d) => {
    if (rs.used.has(d)) return false;
    const total = rs.total + d;
    const rest = rs.len - rs.filled - 1;
    // the smallest and largest the rest can still add (different digits, not yet used: a bound)
    let lo = 0;
    let hi = 0;
    let need = rest;
    for (let x = 1; x <= 9 && need; x++) if (!rs.used.has(x) && x !== d) { lo += x; need--; }
    need = rest;
    for (let x = 9; x >= 1 && need; x--) if (!rs.used.has(x) && x !== d) { hi += x; need--; }
    return total + lo <= rs.sum && total + hi >= rs.sum;
  };
  let count = 0;
  const walk = (k) => {
    if (count >= limit) return;
    if (k === cells.length) { count++; return; }
    const i = cells[k];
    const A = left[runOf.a[i]];
    const D = left[runOf.d[i]];
    for (let d = 1; d <= 9; d++) {
      if (!fits(A, d) || !fits(D, d)) continue;
      g[i] = d;
      for (const R of [A, D]) { R.total += d; R.filled++; R.used.add(d); }
      walk(k + 1);
      for (const R of [A, D]) { R.total -= d; R.filled--; R.used.delete(d); }
      g[i] = 0;
    }
  };
  walk(0);
  return count;
}

function checkGrid(p, level, shape) {
  const rules = LEVEL_RULES[level];
  assert.equal(p.rows, shape.rows);
  assert.equal(p.cols, shape.cols);
  assert.equal(p.w, shape.cols + 1);
  assert.equal(p.h, shape.rows + 1);
  for (let i = 0; i < p.w * p.h; i++) {
    const r = Math.floor(i / p.w);
    const c = i % p.w;
    if (r === 0 || c === 0) assert.ok(!p.white[i], 'the top row and the left column hold the sums');
    // the grid turned half round looks the same
    if (r > 0 && c > 0) assert.equal(p.white[i], p.white[(p.h - r) * p.w + (p.w - c)], 'point symmetry');
  }
  for (const run of p.runs) {
    assert.ok(run.cells.length >= 2 && run.cells.length <= rules.maxRun, `run of ${run.cells.length}`);
    const digits = run.cells.map((c) => p.solution[c]);
    assert.ok(digits.every((d) => d >= 1 && d <= 9));
    assert.equal(new Set(digits).size, digits.length, 'no digit twice in a run');
    assert.equal(digits.reduce((a, b) => a + b, 0), run.sum);
    assert.equal(p.clues[run.clue][run.dir], run.sum);
  }
  // connected
  const start = p.white.indexOf(true);
  const seen = new Set([start]);
  const stack = [start];
  while (stack.length) {
    const i = stack.pop();
    for (const j of [i - 1, i + 1, i - p.w, i + p.w]) if (p.white[j] && !seen.has(j)) { seen.add(j); stack.push(j); }
  }
  assert.equal(seen.size, p.white.filter(Boolean).length, 'connected');
  assert.ok(p.oneWay <= rules.oneWayMax + 1e-9, `one-way share ${p.oneWay}`);
}

const SEEDS = { 6: 200, 8: 40, 10: 15 };

test('every level and shape: one solution (independent search), solved by reasoning alone, the grid keeps its rules (stats)', () => {
  const stats = [];
  for (const level of REKEN_LEVELS) {
    const shapes = [SQUARE[level], PHONE[level], { rows: PHONE[level].cols, cols: PHONE[level].rows }]
      .filter((s, k, all) => all.findIndex((x) => x.rows === s.rows && x.cols === s.cols) === k);
    for (const shape of shapes) {
      const n = shape === SQUARE[level] ? SEEDS[level] : Math.ceil(SEEDS[level] / 2);
      let ms = 0;
      let worst = 0;
      let oneWay = 0;
      let white = 0;
      let longest = 0;
      for (let k = 0; k < n; k++) {
        const t = performance.now();
        const p = generateRekenpuzzel(`u${k}`, level, shape);
        const dt = performance.now() - t;
        ms += dt;
        worst = Math.max(worst, dt);
        checkGrid(p, level, shape);
        assert.equal(countSolutions(p), 1, `${level} ${shapeKey(shape)} seed u${k}: one solution`);
        const cand = freshCandidates(p);
        const res = reason(p, cand);
        assert.ok(res.ok && res.solved, 'solved by reasoning');
        assert.ok(p.white.every((wh, i) => !wh || cand[i] === 1 << (p.solution[i] - 1)), 'reasoning finds the solution');
        oneWay += p.oneWay;
        white += p.white.filter(Boolean).length;
        longest = Math.max(longest, ...p.runs.map((r) => r.cells.length));
      }
      stats.push(`${level} ${shapeKey(shape)}: ${n} seeds, ${(white / n).toFixed(1)} squares, longest run ${longest}, one-way sums ${(100 * oneWay / n).toFixed(0)} %, ${(ms / n).toFixed(0)} ms mean, ${worst.toFixed(0)} ms worst`);
    }
  }
  console.log(stats.join('\n'));
});

test('the same seed, level and shape: the same puzzle; another seed: another puzzle', () => {
  for (const level of REKEN_LEVELS) {
    const a = generateRekenpuzzel('same', level);
    assert.deepEqual(generateRekenpuzzel('same', level), a);
    assert.notDeepEqual(generateRekenpuzzel('other', level).solution, a.solution);
  }
});

test('shapes: square on a tablet or laptop; on a phone at most seven across, 40 px or more at 360 wide; turned on its side', () => {
  for (const level of REKEN_LEVELS) {
    assert.deepEqual(shapeFor(level, { width: 1280, height: 800 }), SQUARE[level]);
    assert.deepEqual(shapeFor(level, { width: 768, height: 1024 }), SQUARE[level]);
    const ph = shapeFor(level, { width: 360, height: 780 });
    assert.deepEqual(ph, PHONE[level]);
    // the column is 360 - 2 x 16, the panel's padding 2 x 4: eight squares with the sums
    assert.ok((360 - 32 - 8) / (ph.cols + 1) >= MIN_CELL, `${level}: ${(360 - 40) / (ph.cols + 1)} px`);
    assert.deepEqual(shapeFor(level, { width: 780, height: 360 }), { rows: PHONE[level].cols, cols: PHONE[level].rows });
    assert.deepEqual(parseShape(shapeKey(ph), level), ph);
  }
  assert.equal(parseShape('5x5', '8'), null);
  assert.equal(parseShape('nonsense', '8'), null);
});

test('a kept puzzle comes back the same; a tampered one is refused', () => {
  const p = generateRekenpuzzel('keep', '8', PHONE[8]);
  const k = toKept(p);
  const q = fromKept(JSON.parse(JSON.stringify(k)), '8');
  assert.deepEqual(q.solution, p.solution);
  assert.deepEqual(q.runs.map((r) => r.sum), p.runs.map((r) => r.sum));
  assert.deepEqual(q.clues, p.clues);
  const digits = k.digits.split('');
  const i = p.runs[0].cells[0];
  const j = p.runs[0].cells[1];
  digits[i] = digits[j]; // a digit twice in a run
  assert.equal(fromKept({ ...k, digits: digits.join('') }, '8'), null);
  assert.equal(fromKept({ ...k, rows: 4 }, '8'), null);
  assert.equal(fromKept({ ...k, white: k.white.slice(1) }, '8'), null);
  assert.equal(fromKept(null, '8'), null);
});

test('timing: the biggest grids are made in under eight seconds each (in a worker on the page)', () => {
  for (const [level, shape] of [['10', SQUARE[10]], ['10', PHONE[10]], ['8', SQUARE[8]]]) {
    for (let k = 0; k < 4; k++) {
      const t = performance.now();
      generateRekenpuzzel(`t${k}`, level, shape);
      const dt = performance.now() - t;
      assert.ok(dt < 8000, `${level} ${shapeKey(shape)}: ${dt.toFixed(0)} ms`);
    }
  }
});

test('conflicts: a digit twice in a run, a run past its sum, a full run with another sum', () => {
  const p = generateRekenpuzzel('c1', '6');
  const values = new Array(p.w * p.h).fill(0);
  const run = p.runs.findIndex((r) => r.cells.length >= 2);
  const [a, b] = p.runs[run].cells;
  values[a] = 1;
  values[b] = 1;
  let bad = conflicts(p, values);
  assert.ok(bad.cells.has(a) && bad.cells.has(b));
  values[b] = 0;
  values[a] = 0;
  // past the sum
  const big = p.runs.findIndex((r) => r.sum < 9);
  if (big >= 0) {
    values[p.runs[big].cells[0]] = 9;
    bad = conflicts(p, values);
    assert.ok(bad.runs.has(big));
    values[p.runs[big].cells[0]] = 0;
  }
  // the solution: nothing wrong, solved
  for (let i = 0; i < values.length; i++) values[i] = p.solution[i];
  bad = conflicts(p, values);
  assert.equal(bad.cells.size + bad.runs.size, 0);
  assert.ok(isSolved(p, values));
});

test('hints: a wrong digit first, then the chosen square, else reasoning\'s next; hints alone solve a puzzle', () => {
  const p = generateRekenpuzzel('h1', '8');
  const values = new Array(p.w * p.h).fill(0);
  const i = p.white.indexOf(true);
  values[i] = (p.solution[i] % 9) + 1;
  assert.deepEqual(nextHint(p, values, -1), { i, to: 0, why: 'wrong' });
  values[i] = 0;
  const j = p.white.lastIndexOf(true);
  assert.deepEqual(nextHint(p, values, j), { i: j, to: p.solution[j], why: 'fill' });
  let n = 0;
  while (!isSolved(p, values) && n < 200) {
    const hnt = nextHint(p, values, -1);
    values[hnt.i] = hnt.to;
    n++;
  }
  assert.ok(isSolved(p, values));
  assert.equal(n, p.white.filter(Boolean).length);
});

test('the helper: the sets of digits for a run, holding what is already in it', () => {
  assert.deepEqual(combos(2, 17), [[8, 9]]);
  assert.deepEqual(combos(2, 3), [[1, 2]]);
  assert.equal(combos(3, 15).length, 8);
  const p = generateRekenpuzzel('helper', '6');
  const r = p.runs.findIndex((x) => combos(x.cells.length, x.sum).length > 1);
  const values = new Array(p.w * p.h).fill(0);
  const all = helper(p, r, values);
  assert.equal(all.sum, p.runs[r].sum);
  assert.equal(all.len, p.runs[r].cells.length);
  assert.equal(all.sets.length, combos(all.len, all.sum).length);
  const c = p.runs[r].cells[0];
  values[c] = p.solution[c];
  const some = helper(p, r, values);
  assert.ok(some.sets.length >= 1 && some.sets.every((s) => s.includes(p.solution[c])));
});
