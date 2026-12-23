// Trapjes: the futoshiki kind. Fill an n×n grid with 1 to n, each digit once in every row and every
// column; between some neighbours a sign (a small chevron, a "trapje") says which one is smaller: the
// point of the sign points at the smaller digit. Every puzzle has exactly one solution and is solved
// by reasoning alone (no guessing). Pure functions, no DOM: the page (trapjes-app.js) and the tests
// share them. Our own code, seeded with Cortibo's rng.js so a date or a seed gives the same puzzle in
// every browser.
//
// A puzzle: { n, solution, givens, h, v, tier, clues }
//   solution, givens: n*n digits (givens 0 = empty), row by row
//   h[r*(n-1)+c]: the sign between (r,c) and (r,c+1); v[r*n+c]: between (r,c) and (r+1,c)
//   a sign is 0 (none), LT (the first is smaller) or GT (the first is bigger)
//   tier: the hardest reasoning the puzzle needs (1: singles and signs, 2: also pairs)

import { makeRng } from './rng.js';

export const TRAPJES_LEVELS = ['4', '5', '6', '7'];
export const TRAPJES_LABELS = { 4: '4×4', 5: '5×5', 6: '6×6', 7: '7×7' };
export const sizeOf = (level) => Number(level);

export const NONE = 0;
export const LT = 1;
export const GT = 2;

/** The hardest reasoning a level may ask for (the tests check it). */
export const LEVEL_TIER = { 4: 1, 5: 1, 6: 2, 7: 2 };
/** The fewest signs a puzzle keeps: it is a puzzle of signs, not of givens. */
export const MIN_SIGNS = { 4: 4, 5: 6, 6: 9, 7: 12 };

const bit = (d) => 1 << (d - 1);
const popcount = (m) => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
const lowest = (m) => 32 - Math.clz32(m & -m); // the smallest digit in a mask
const highest = (m) => 32 - Math.clz32(m); // the biggest digit in a mask
const below = (d) => (1 << (d - 1)) - 1; // the digits smaller than d
const above = (d, n) => ((1 << n) - 1) & ~((1 << d) - 1); // the digits bigger than d

/**
 * Every sign as a pair of cells: [small, big] (the cell that must hold the smaller digit first).
 * Cached per puzzle shape.
 */
export function relations(n, h, v) {
  const out = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n - 1; c++) {
      const s = h[r * (n - 1) + c];
      const a = r * n + c;
      if (s === LT) out.push([a, a + 1]);
      else if (s === GT) out.push([a + 1, a]);
    }
  }
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n; c++) {
      const s = v[r * n + c];
      const a = r * n + c;
      if (s === LT) out.push([a, a + n]);
      else if (s === GT) out.push([a + n, a]);
    }
  }
  return out;
}

/** The units: every row and every column, as lists of cell indices. */
const UNITS = new Map();
function unitsOf(n) {
  if (!UNITS.has(n)) {
    const units = [];
    for (let r = 0; r < n; r++) units.push(Array.from({ length: n }, (_, c) => r * n + c));
    for (let c = 0; c < n; c++) units.push(Array.from({ length: n }, (_, r) => r * n + c));
    const peers = Array.from({ length: n * n }, (_, i) => {
      const r = Math.floor(i / n);
      const c = i % n;
      const p = [];
      for (let k = 0; k < n; k++) {
        if (k !== c) p.push(r * n + k);
        if (k !== r) p.push(k * n + c);
      }
      return p;
    });
    UNITS.set(n, { units, peers });
  }
  return UNITS.get(n);
}

/**
 * Reasoning as a person does it, on candidate masks `cand` (changed in place). Tier 1: a digit placed
 * leaves its row and column; a digit with one place left in a row or column goes there; a sign keeps
 * the smaller square under the bigger one's highest candidate and the bigger above the smaller's
 * lowest (repeated, this follows chains of signs). Tier 2 (maxTier 2): two squares of a row or column
 * with the same two candidates take those two digits from the rest of it (a naked pair).
 * Returns { ok (no contradiction), tier (the highest tier used) }.
 */
export function reason(n, cand, rels, maxTier = 2) {
  const { units, peers } = unitsOf(n);
  let tier = 1;
  for (;;) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < n * n; i++) {
        const m = cand[i];
        if (!m) return { ok: false, tier };
        if (m & (m - 1)) continue;
        for (const j of peers[i]) {
          if (cand[j] & m) {
            cand[j] &= ~m;
            if (!cand[j]) return { ok: false, tier };
            changed = true;
          }
        }
      }
      for (const unit of units) {
        for (let d = 1; d <= n; d++) {
          const b = bit(d);
          let where = -1;
          let count = 0;
          for (const i of unit) if (cand[i] & b) { count++; where = i; }
          if (!count) return { ok: false, tier };
          if (count === 1 && cand[where] !== b) { cand[where] = b; changed = true; }
        }
      }
      for (const [s, g] of rels) {
        const ms = cand[s] & below(highest(cand[g]));
        if (ms !== cand[s]) { cand[s] = ms; changed = true; if (!ms) return { ok: false, tier }; }
        const mg = cand[g] & above(lowest(cand[s]), n);
        if (mg !== cand[g]) { cand[g] = mg; changed = true; if (!mg) return { ok: false, tier }; }
      }
    }
    if (maxTier < 2 || cand.every((m) => !(m & (m - 1)))) return { ok: true, tier };
    // tier 2: naked pairs
    let paired = false;
    for (const unit of units) {
      for (let x = 0; x < n; x++) {
        const m = cand[unit[x]];
        if (popcount(m) !== 2) continue;
        for (let y = x + 1; y < n; y++) {
          if (cand[unit[y]] !== m) continue;
          for (let z = 0; z < n; z++) {
            if (z === x || z === y) continue;
            const i = unit[z];
            if (cand[i] & m) { cand[i] &= ~m; paired = true; }
          }
        }
      }
    }
    if (!paired) return { ok: true, tier };
    tier = 2;
  }
}

/** The candidates of a puzzle before any reasoning: a given is that digit, the rest 1 to n. */
function startCandidates(n, givens) {
  const full = (1 << n) - 1;
  return Array.from({ length: n * n }, (_, i) => (givens[i] ? bit(givens[i]) : full));
}

/**
 * Solves a puzzle by reasoning alone (`maxTier`). Returns { solved, tier, values } (values: the digits
 * found, 0 where reasoning stops).
 */
export function grade(p, maxTier = 2) {
  const { n } = p;
  const cand = startCandidates(n, p.givens);
  const r = reason(n, cand, relations(n, p.h, p.v), maxTier);
  const solved = r.ok && cand.every((m) => m && !(m & (m - 1)));
  return { solved, tier: r.tier, values: cand.map((m) => (m && !(m & (m - 1)) ? lowest(m) : 0)) };
}

/**
 * Counts the solutions of a puzzle up to `limit` (search with tier 1 reasoning at every step, the
 * square with the fewest candidates first). Returns { count, solution (the first found) }.
 */
export function solve(p, limit = 2) {
  const { n } = p;
  const rels = relations(n, p.h, p.v);
  let count = 0;
  let first = null;
  const walk = (cand) => {
    if (count >= limit) return;
    if (!reason(n, cand, rels, 1).ok) return;
    let best = -1;
    let bestK = 99;
    for (let i = 0; i < n * n; i++) {
      const k = popcount(cand[i]);
      if (k > 1 && k < bestK) { best = i; bestK = k; }
    }
    if (best < 0) {
      count++;
      if (!first) first = cand.map(lowest);
      return;
    }
    let m = cand[best];
    while (m && count < limit) {
      const b = m & -m;
      m &= m - 1;
      const next = cand.slice();
      next[best] = b;
      walk(next);
    }
  };
  walk(startCandidates(n, p.givens));
  return { count, solution: first };
}

/** A random Latin square (every digit once per row and column), row by row with backtracking. */
export function latinSquare(n, rng) {
  const g = new Array(n * n).fill(0);
  const rowUsed = new Array(n).fill(0);
  const colUsed = new Array(n).fill(0);
  const fill = (i) => {
    if (i === n * n) return true;
    const r = Math.floor(i / n);
    const c = i % n;
    for (const d of rng.shuffle(Array.from({ length: n }, (_, k) => k + 1))) {
      const b = bit(d);
      if ((rowUsed[r] | colUsed[c]) & b) continue;
      g[i] = d; rowUsed[r] |= b; colUsed[c] |= b;
      if (fill(i + 1)) return true;
      g[i] = 0; rowUsed[r] &= ~b; colUsed[c] &= ~b;
    }
    return false;
  };
  fill(0);
  return g;
}

/** The sign between two digits: LT when the first is smaller. */
const signOf = (a, b) => (a < b ? LT : GT);

/**
 * Makes the puzzle for a seed (a date or a new puzzle's seed) and a level (its size). A random Latin
 * square with every sign; givens added where reasoning gets stuck; then every clue (sign or given) in
 * a random order taken away when the puzzle stays solvable by reasoning within the level's tier.
 */
export function generateTrapjes(seed, level) {
  const n = sizeOf(level);
  if (!TRAPJES_LEVELS.includes(String(level))) throw new Error(`trapjes: no level ${level}`);
  const maxTier = LEVEL_TIER[n];
  const rng = makeRng(`trapjes|${seed}|${n}`);
  const solution = latinSquare(n, rng);
  const h = new Array(n * (n - 1)).fill(NONE);
  const v = new Array(n * (n - 1)).fill(NONE);
  for (let r = 0; r < n; r++) for (let c = 0; c < n - 1; c++) h[r * (n - 1) + c] = signOf(solution[r * n + c], solution[r * n + c + 1]);
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n; c++) v[r * n + c] = signOf(solution[r * n + c], solution[(r + 1) * n + c]);
  const givens = new Array(n * n).fill(0);
  const p = { n, solution, givens, h, v };
  // every sign is often not enough on its own: a given where reasoning stops, until it solves
  for (let g = grade(p, maxTier); !g.solved; g = grade(p, maxTier)) {
    const open = g.values.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0);
    const i = rng.pick(open);
    givens[i] = solution[i];
  }
  // thin out: the givens first, then the signs, each in a random order, away when the puzzle still
  // solves by reasoning (so the signs carry it; a few givens stay only where they must)
  const clues = [
    ...rng.shuffle(givens.map((d, i) => (d ? ['g', i] : null)).filter(Boolean)),
    ...rng.shuffle([...h.map((s, i) => ['h', i]), ...v.map((s, i) => ['v', i])]),
  ];
  let signs = h.length + v.length;
  for (const [kind, i] of clues) {
    if (kind !== 'g' && signs <= MIN_SIGNS[n]) continue;
    const arr = kind === 'g' ? givens : kind === 'h' ? h : v;
    const kept = arr[i];
    arr[i] = 0;
    if (!grade(p, maxTier).solved) arr[i] = kept;
    else if (kind !== 'g') signs--;
  }
  const g = grade(p, maxTier);
  return {
    ...p,
    tier: g.tier,
    clues: {
      givens: givens.filter(Boolean).length,
      signs: h.filter(Boolean).length + v.filter(Boolean).length,
    },
  };
}

/**
 * What breaks the rules in `values` (n*n digits, 0 empty): the squares with a digit twice in their
 * row or column, and the signs that do not hold between two filled squares.
 * Returns { cells: Set of indices, h: Set of h indices, v: Set of v indices }.
 */
export function conflicts(p, values) {
  const { n } = p;
  const cells = new Set();
  const { units } = unitsOf(n);
  for (const unit of units) {
    for (let x = 0; x < n; x++) {
      const a = values[unit[x]];
      if (!a) continue;
      for (let y = x + 1; y < n; y++) if (values[unit[y]] === a) { cells.add(unit[x]); cells.add(unit[y]); }
    }
  }
  const h = new Set();
  const v = new Set();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n - 1; c++) {
      const k = r * (n - 1) + c;
      const a = values[r * n + c];
      const b = values[r * n + c + 1];
      if (p.h[k] && a && b && signOf(a, b) !== p.h[k]) { h.add(k); cells.add(r * n + c); cells.add(r * n + c + 1); }
    }
  }
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n; c++) {
      const k = r * n + c;
      const a = values[k];
      const b = values[k + n];
      if (p.v[k] && a && b && signOf(a, b) !== p.v[k]) { v.add(k); cells.add(k); cells.add(k + n); }
    }
  }
  return { cells, h, v };
}

/** Every square filled with the solution's digit. */
export const isSolved = (p, values) => values.every((d, i) => d === p.solution[i]);

/**
 * The next hint for `values`: a wrong digit first (it goes), else the digit of `prefer` (the selected
 * square) when it is empty, else of the empty square that reasoning from the board as it stands pins
 * down first. Returns { i, to, why: 'wrong' | 'digit' } or null when solved.
 */
export function nextHint(p, values, prefer = -1) {
  const { n } = p;
  const wrong = values.findIndex((d, i) => d && !p.givens[i] && d !== p.solution[i]);
  if (wrong >= 0) return { i: wrong, to: 0, why: 'wrong' };
  if (prefer >= 0 && prefer < n * n && !values[prefer]) return { i: prefer, to: p.solution[prefer], why: 'digit' };
  const cand = startCandidates(n, values.map((d, i) => d || p.givens[i]));
  reason(n, cand, relations(n, p.h, p.v), 2);
  let best = -1;
  let bestK = 99;
  for (let i = 0; i < n * n; i++) {
    if (values[i]) continue;
    const k = popcount(cand[i]) || 99;
    if (k < bestK) { best = i; bestK = k; }
  }
  return best < 0 ? null : { i: best, to: p.solution[best], why: 'digit' };
}
