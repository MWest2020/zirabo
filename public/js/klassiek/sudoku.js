// Sudoku: generator, solver and grader. Pure functions, no DOM; the page (sudoku-app.js), the
// unit tests and anyone else share them.
//
// A grid is an array of 81 numbers, row by row; 0 is an empty cell.
//
// Generating: fill a solved grid at random, then empty cells in symmetric pairs as long as the
// puzzle keeps exactly one solution (countSolutions stops at 2). The grader then solves it the way
// a person would and keeps the puzzle only when the hardest step it needed fits the level:
//   makkelijk  naked and hidden singles, many givens
//   normaal    naked and hidden singles, fewer givens
//   moeilijk   needs locked candidates or naked pairs as well; never guessing
// Every puzzle is therefore unique and solvable by logic alone.

import { makeRng } from './rng.js';

export const SUDOKU_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const SUDOKU_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };

/** Per level: the range of givens and the technique tier the grader must need (1 singles, 2 more). */
export const LEVEL_RULES = {
  makkelijk: { minGivens: 36, maxGivens: 40, tier: 1 },
  normaal: { minGivens: 28, maxGivens: 32, tier: 1 },
  moeilijk: { minGivens: 22, maxGivens: 28, tier: 2 },
};

const ALL = 0x1ff; // candidates 1..9 as bits 0..8
const bit = (d) => 1 << (d - 1);
const popcount = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
const lowDigit = (m) => 31 - Math.clz32(m & -m) + 1;

export const rowOf = (i) => Math.floor(i / 9);
export const colOf = (i) => i % 9;
export const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

/** The 27 units (9 rows, 9 columns, 9 boxes) as arrays of cell indices. */
export const UNITS = (() => {
  const u = [];
  for (let r = 0; r < 9; r++) u.push([...Array(9)].map((_, c) => r * 9 + c));
  for (let c = 0; c < 9; c++) u.push([...Array(9)].map((_, r) => r * 9 + c));
  for (let b = 0; b < 9; b++) {
    const r0 = Math.floor(b / 3) * 3;
    const c0 = (b % 3) * 3;
    u.push([...Array(9)].map((_, k) => (r0 + Math.floor(k / 3)) * 9 + c0 + (k % 3)));
  }
  return u;
})();

/** For every cell, the 20 other cells that share a row, column or box. */
export const PEERS = (() => {
  const p = [];
  for (let i = 0; i < 81; i++) {
    const s = new Set();
    for (const u of UNITS) if (u.includes(i)) for (const j of u) if (j !== i) s.add(j);
    p.push([...s]);
  }
  return p;
})();

/** Candidate mask per cell of `grid` (0 for a filled cell), or null when a given clashes. */
function candidates(grid) {
  const rows = new Array(9).fill(0);
  const cols = new Array(9).fill(0);
  const boxes = new Array(9).fill(0);
  for (let i = 0; i < 81; i++) {
    const d = grid[i];
    if (!d) continue;
    const b = bit(d);
    if ((rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]) & b) return null;
    rows[rowOf(i)] |= b; cols[colOf(i)] |= b; boxes[boxOf(i)] |= b;
  }
  return { rows, cols, boxes };
}

/**
 * Counts the solutions of `grid`, stopping at `limit`. Backtracking with bit masks and the most
 * constrained cell first. With `rng` the digits are tried in random order and the first solution
 * is returned too (used to fill a grid).
 */
export function solve(grid, { limit = 2, rng = null } = {}) {
  const g = grid.slice();
  const units = candidates(g);
  if (!units) return { count: 0, solution: null };
  const { rows, cols, boxes } = units;
  let count = 0;
  let solution = null;
  const step = () => {
    let best = -1;
    let bestMask = 0;
    let bestN = 10;
    for (let i = 0; i < 81; i++) {
      if (g[i]) continue;
      const m = ALL & ~(rows[rowOf(i)] | cols[colOf(i)] | boxes[boxOf(i)]);
      const n = popcount(m);
      if (n < bestN) { best = i; bestMask = m; bestN = n; if (n <= 1) break; }
    }
    if (best < 0) {
      count++;
      if (!solution) solution = g.slice();
      return count >= limit;
    }
    if (!bestMask) return false;
    let digits = [];
    for (let d = 1; d <= 9; d++) if (bestMask & bit(d)) digits.push(d);
    if (rng) digits = rng.shuffle(digits);
    const r = rowOf(best); const c = colOf(best); const b = boxOf(best);
    for (const d of digits) {
      const m = bit(d);
      g[best] = d; rows[r] |= m; cols[c] |= m; boxes[b] |= m;
      if (step()) return true;
      g[best] = 0; rows[r] &= ~m; cols[c] &= ~m; boxes[b] &= ~m;
    }
    return false;
  };
  step();
  return { count, solution };
}

export const countSolutions = (grid, limit = 2) => solve(grid, { limit }).count;

/** A complete, valid grid chosen by `rng`. */
export function solvedGrid(rng) {
  return solve(new Array(81).fill(0), { limit: 1, rng }).solution;
}

/**
 * Solves like a person and reports the hardest technique needed: 1 = singles only, 2 = also
 * locked candidates (pointing/claiming) or naked pairs, Infinity = stuck (would need guessing).
 * Returns { tier, solved, grid }.
 */
export function grade(grid) {
  const g = grid.slice();
  const cand = new Array(81).fill(0);
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue;
    let m = ALL;
    for (const j of PEERS[i]) if (g[j]) m &= ~bit(g[j]);
    cand[i] = m;
  }
  const place = (i, d) => {
    g[i] = d; cand[i] = 0;
    for (const j of PEERS[i]) cand[j] &= ~bit(d);
  };
  const singles = () => {
    let progress = false;
    for (let i = 0; i < 81; i++) {
      if (!g[i] && popcount(cand[i]) === 1) { place(i, lowDigit(cand[i])); progress = true; }
    }
    for (const u of UNITS) {
      for (let d = 1; d <= 9; d++) {
        const b = bit(d);
        if (u.some((i) => g[i] === d)) continue;
        const spots = u.filter((i) => !g[i] && (cand[i] & b));
        if (spots.length === 1) { place(spots[0], d); progress = true; }
      }
    }
    return progress;
  };
  const advanced = () => {
    let progress = false;
    // Locked candidates: in a unit, a digit confined to the intersection with another unit is
    // removed from the rest of that other unit.
    for (const u of UNITS) {
      for (let d = 1; d <= 9; d++) {
        const b = bit(d);
        const spots = u.filter((i) => !g[i] && (cand[i] & b));
        if (spots.length < 2) continue;
        for (const v of UNITS) {
          if (v === u || !spots.every((i) => v.includes(i))) continue;
          for (const j of v) {
            if (!u.includes(j) && !g[j] && (cand[j] & b)) { cand[j] &= ~b; progress = true; }
          }
        }
      }
    }
    // Naked pairs.
    for (const u of UNITS) {
      const pairs = u.filter((i) => !g[i] && popcount(cand[i]) === 2);
      for (let a = 0; a < pairs.length; a++) {
        for (let b2 = a + 1; b2 < pairs.length; b2++) {
          const m = cand[pairs[a]];
          if (cand[pairs[b2]] !== m) continue;
          for (const j of u) {
            if (j !== pairs[a] && j !== pairs[b2] && !g[j] && (cand[j] & m)) { cand[j] &= ~m; progress = true; }
          }
        }
      }
    }
    return progress;
  };
  let tier = 1;
  for (;;) {
    if (g.every(Boolean)) return { tier, solved: true, grid: g };
    if (cand.some((m, i) => !g[i] && !m)) return { tier: Infinity, solved: false, grid: g };
    if (singles()) continue;
    if (advanced()) { tier = 2; continue; }
    return { tier: Infinity, solved: false, grid: g };
  }
}

/**
 * Makes a puzzle for `level` from `seed` (a string or number). Deterministic: the same seed and
 * level always give the same puzzle. Returns { puzzle, solution, givens, tier, attempts }.
 */
export function generateSudoku(seed, level = 'normaal') {
  const rules = LEVEL_RULES[level] ?? LEVEL_RULES.normaal;
  const rng = makeRng(`sudoku:${level}:${seed}`);
  let fallback = null;
  for (let attempt = 1; attempt <= 60; attempt++) {
    const solution = solvedGrid(rng);
    const puzzle = solution.slice();
    let givens = 81;
    // Symmetric pairs (cell and its 180° rotation), in random order.
    const order = rng.shuffle([...Array(41).keys()]);
    for (const i of order) {
      const j = 80 - i;
      if (givens - (i === j ? 1 : 2) < rules.minGivens) continue;
      const keep = [puzzle[i], puzzle[j]];
      puzzle[i] = 0; puzzle[j] = 0;
      if (countSolutions(puzzle) !== 1) { puzzle[i] = keep[0]; puzzle[j] = keep[1]; continue; }
      givens -= i === j ? 1 : 2;
      // Easy levels stop early: there is no point in emptying more than needed.
      if (rules.tier === 1 && givens <= rules.maxGivens && rng.int(4) === 0) break;
    }
    if (givens > rules.maxGivens) continue;
    const g = grade(puzzle);
    if (!g.solved) continue;
    const result = { puzzle, solution, givens, tier: g.tier, attempts: attempt };
    if (g.tier === rules.tier) return result;
    // A tier-1 puzzle for "moeilijk" is still a fine puzzle: kept only if nothing better comes.
    if (!fallback && g.tier <= rules.tier) fallback = result;
  }
  if (fallback) return fallback;
  throw new Error(`no sudoku for ${level} ${seed}`);
}

/** Cells whose value clashes with another value in the same row, column or box. */
export function conflicts(values) {
  const out = new Set();
  for (const u of UNITS) {
    const seen = new Map();
    for (const i of u) {
      const d = values[i];
      if (!d) continue;
      if (seen.has(d)) { out.add(i); out.add(seen.get(d)); } else seen.set(d, i);
    }
  }
  return out;
}

/** True when `values` is a complete grid without clashes that keeps every given of `puzzle`. */
export function isSolved(values, puzzle) {
  if (values.length !== 81 || values.some((d) => !(d >= 1 && d <= 9))) return false;
  if (puzzle.some((d, i) => d && values[i] !== d)) return false;
  return conflicts(values).size === 0;
}
