// Sterren (public/js/klassiek/sterren.js): every board has exactly one solution (checked by an
// independent brute force here), n connected regions, stars that never touch; the same seed gives
// the same board; the clash and hint rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSterren, solve, conflicts, isSolved, ruledOut, nextHint, STERREN_LEVELS, STERREN_LABELS,
} from '../../public/js/klassiek/sterren.js';

/** Independent count: every permutation of columns, checked against all four rules. */
function bruteCount(n, regions, limit = 2) {
  let count = 0;
  const cols = [];
  const used = new Set();
  const ok = () => {
    const regs = new Set(cols.map((c, r) => regions[r][c]));
    if (regs.size !== n) return false;
    for (let r = 1; r < n; r++) if (Math.abs(cols[r] - cols[r - 1]) <= 1) return false;
    return true;
  };
  const go = (r) => {
    if (count >= limit) return;
    if (r === n) { if (ok()) count++; return; }
    for (let c = 0; c < n; c++) {
      if (used.has(c)) continue;
      // prune only on what the rules say directly (touching the row above)
      if (r > 0 && Math.abs(cols[r - 1] - c) <= 1) continue;
      used.add(c); cols.push(c);
      go(r + 1);
      used.delete(c); cols.pop();
    }
  };
  go(0);
  return count;
}

function regionsConnected(n, regions) {
  for (let g = 0; g < n; g++) {
    const cells = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (regions[r][c] === g) cells.push([r, c]);
    if (!cells.length) return false;
    const seen = new Set([cells[0].join()]);
    const stack = [cells[0]];
    while (stack.length) {
      const [r, c] = stack.pop();
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const rr = r + dr; const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n || regions[rr][cc] !== g || seen.has(`${rr},${cc}`)) continue;
        seen.add(`${rr},${cc}`); stack.push([rr, cc]);
      }
    }
    if (seen.size !== cells.length) return false;
  }
  return true;
}

test('levels: 6×6 to 10×10, easiest first', () => {
  assert.deepEqual(STERREN_LEVELS, ['6', '7', '8', '9', '10']);
  assert.equal(STERREN_LABELS[10], '10×10');
});

for (const level of STERREN_LEVELS) {
  test(`${level}×${level}: one solution (independent brute force), n connected regions, one star each, no touching`, () => {
    const seeds = level === '10' ? ['2026-12-20', 'abcd1234', 'zz99yy88'] : ['2026-12-20', '2026-12-21', 'abcd1234', 'q1w2e3r4'];
    for (const seed of seeds) {
      const p = generateSterren(seed, level);
      const n = Number(level);
      assert.equal(p.n, n);
      assert.equal(p.regions.length, n);
      assert.ok(p.regions.every((row) => row.length === n && row.every((g) => Number.isInteger(g) && g >= 0 && g < n)));
      assert.equal(new Set(p.regions.flat()).size, n, 'n regions');
      assert.ok(regionsConnected(n, p.regions), 'every region in one piece');
      const stars = p.solution.map((c, r) => [r, c]);
      assert.ok(isSolved(p, stars), 'the solution keeps every rule');
      assert.equal(new Set(p.solution).size, n, 'one per column');
      assert.equal(bruteCount(n, p.regions), 1, `${seed}: exactly one solution`);
      const sizes = new Array(n).fill(0);
      for (const g of p.regions.flat()) sizes[g]++;
      assert.ok(sizes.filter((s) => s === 1).length <= 1, 'at most one region of a single square');
    }
  });
}

test('the same seed gives the same board, another seed another; levels differ', () => {
  assert.deepEqual(generateSterren('2026-12-20', '8'), generateSterren('2026-12-20', '8'));
  assert.notDeepEqual(generateSterren('2026-12-20', '8').regions, generateSterren('2026-12-21', '8').regions);
  assert.throws(() => generateSterren('x', '11'));
});

test('a 10×10 board is made in reasonable time (the phone makes it on the spot)', () => {
  const t = performance.now();
  for (const s of ['a1', 'b2', 'c3', 'd4', 'e5']) generateSterren(s, '10');
  const each = (performance.now() - t) / 5;
  assert.ok(each < 1500, `${each.toFixed(0)} ms per board`);
});

test('solve() agrees with the brute force on random region maps', () => {
  for (const seed of ['x1', 'x2', 'x3']) {
    const p = generateSterren(seed, '7');
    // shuffle a few squares between regions: often more than one solution, sometimes none
    const regions = p.regions.map((row) => row.slice());
    regions[0][0] = regions[6][6];
    assert.equal(solve(7, regions, 2).count, bruteCount(7, regions, 2));
  }
});

test('conflicts: same row, column, colour or touching; ruledOut and isSolved', () => {
  const p = generateSterren('2026-12-20', '6');
  const [r0, c0] = [0, p.solution[0]];
  assert.equal(conflicts(p, [[r0, c0]]).size, 0);
  // the square right below-beside touches
  const touch = [1, c0 === 0 ? 1 : c0 - 1];
  assert.deepEqual([...conflicts(p, [[r0, c0], touch])].sort(), [`${r0},${c0}`, `${touch[0]},${touch[1]}`].sort());
  assert.ok(conflicts(p, [[r0, c0], [r0, (c0 + 3) % 6]]).size === 2, 'same row');
  assert.ok(ruledOut(p, [[r0, c0]], 5, c0), 'same column');
  assert.ok(!isSolved(p, [[r0, c0]]));
});

test('nextHint: a wrong star first, then a wrong cross, then a star from the solution', () => {
  const p = generateSterren('2026-12-20', '6');
  const n = 6;
  const marks = new Array(n * n).fill(0);
  const wrong = 0 * n + ((p.solution[0] + 2) % n);
  marks[wrong] = 2;
  marks[1 * n + p.solution[1]] = 1;
  assert.deepEqual(nextHint(p, marks), { i: wrong, to: 1, why: 'wrong-star' });
  marks[wrong] = 1;
  assert.deepEqual(nextHint(p, marks), { i: 1 * n + p.solution[1], to: 0, why: 'wrong-cross' });
  marks[1 * n + p.solution[1]] = 0;
  const h = nextHint(p, marks);
  assert.equal(h.to, 2);
  assert.equal(p.solution[Math.floor(h.i / n)], h.i % n);
  // following the hints solves the board
  const m = new Array(n * n).fill(0);
  for (let k = 0; k < 40; k++) {
    const x = nextHint(p, m);
    if (!x) break;
    m[x.i] = x.to;
  }
  assert.ok(isSolved(p, m.flatMap((v, i) => (v === 2 ? [[Math.floor(i / n), i % n]] : []))));
  assert.equal(nextHint(p, m), null);
});
