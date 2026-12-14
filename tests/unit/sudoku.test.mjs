import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSudoku, countSolutions, grade, conflicts, isSolved, SUDOKU_LEVELS, LEVEL_RULES, solvedGrid,
} from '../../public/js/klassiek/sudoku.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

// An independent, naive solver (plain backtracking, no bit masks, no shared code) to check the
// generator's uniqueness claim.
function naiveCount(grid, limit = 2) {
  const g = grid.slice();
  let count = 0;
  const ok = (i, d) => {
    const r = Math.floor(i / 9); const c = i % 9;
    for (let k = 0; k < 9; k++) {
      if (g[r * 9 + k] === d || g[k * 9 + c] === d) return false;
    }
    const r0 = r - (r % 3); const c0 = c - (c % 3);
    for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) if (g[(r0 + dr) * 9 + c0 + dc] === d) return false;
    return true;
  };
  const go = (i) => {
    while (i < 81 && g[i]) i++;
    if (i === 81) { count++; return count >= limit; }
    for (let d = 1; d <= 9; d++) {
      if (!ok(i, d)) continue;
      g[i] = d;
      if (go(i + 1)) return true;
      g[i] = 0;
    }
    return false;
  };
  go(0);
  return count;
}

const validSolution = (s) => s.length === 81 && conflicts(s).size === 0 && s.every((d) => d >= 1 && d <= 9);

test('a filled grid is a valid sudoku', () => {
  for (let k = 0; k < 20; k++) assert.ok(validSolution(solvedGrid(makeRng(k))));
});

for (const level of SUDOKU_LEVELS) {
  test(`${level}: 30 daily puzzles have exactly one solution, the right givens and tier`, () => {
    const rules = LEVEL_RULES[level];
    for (let day = 1; day <= 30; day++) {
      const seed = `2026-12-${String(day).padStart(2, '0')}`;
      const p = generateSudoku(seed, level);
      assert.equal(naiveCount(p.puzzle), 1, `${level} ${seed}: not unique (independent solver)`);
      assert.equal(countSolutions(p.puzzle), 1);
      assert.ok(validSolution(p.solution));
      assert.ok(p.puzzle.every((d, i) => !d || d === p.solution[i]), 'givens agree with the solution');
      const givens = p.puzzle.filter(Boolean).length;
      assert.equal(givens, p.givens);
      assert.ok(givens >= rules.minGivens && givens <= rules.maxGivens, `${level} ${seed}: ${givens} givens`);
      const g = grade(p.puzzle);
      assert.ok(g.solved, 'solvable by logic, no guessing');
      assert.deepEqual(g.grid, p.solution);
      assert.ok(g.tier <= rules.tier);
    }
  });
}

test('moeilijk needs more than singles (most days)', () => {
  let tier2 = 0;
  for (let day = 1; day <= 20; day++) if (generateSudoku(`2027-01-${day}`, 'moeilijk').tier === 2) tier2++;
  assert.ok(tier2 >= 18, `${tier2}/20`);
});

test('deterministic: the same seed and level give the same puzzle', () => {
  assert.deepEqual(generateSudoku('2026-12-14', 'normaal').puzzle, generateSudoku('2026-12-14', 'normaal').puzzle);
  assert.notDeepEqual(generateSudoku('2026-12-14', 'normaal').puzzle, generateSudoku('2026-12-15', 'normaal').puzzle);
  assert.notDeepEqual(generateSudoku('2026-12-14', 'normaal').puzzle, generateSudoku('2026-12-14', 'moeilijk').puzzle);
});

test('a grid with two solutions is seen as not unique', () => {
  const p = generateSudoku('x', 'makkelijk');
  const open = p.solution.slice();
  // Empty a full row and a full column: always more than one way back.
  for (let k = 0; k < 9; k++) { open[k] = 0; open[k * 9] = 0; }
  for (let k = 0; k < 9; k++) { open[9 + k] = 0; }
  assert.equal(countSolutions(open), naiveCount(open) >= 2 ? 2 : 1);
  assert.equal(countSolutions(new Array(81).fill(0)), 2);
});

test('conflicts and the solved check', () => {
  const p = generateSudoku('c', 'normaal');
  const v = p.solution.slice();
  assert.ok(isSolved(v, p.puzzle));
  const i = p.puzzle.findIndex((d) => !d);
  const j = i % 9 === 8 ? i - 1 : i + 1; // a neighbour in the same row
  v[i] = v[j];
  const c = conflicts(v);
  assert.ok(c.has(i) && c.has(j));
  assert.ok(!isSolved(v, p.puzzle));
  const empty = p.puzzle.slice();
  assert.equal(conflicts(empty).size, 0);
  assert.ok(!isSolved(empty, p.puzzle));
});
