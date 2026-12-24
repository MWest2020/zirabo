// Rekenpuzzel: the kakuro kind. Fill the white squares with 1 to 9; every run across or down adds up to
// the number in the sum square before it, and no digit appears twice in a run. Every puzzle has exactly
// one solution and is solved by reasoning alone (no guessing): the generator keeps changing its digits
// until a person's reasoning (below) fills the whole grid. Pure functions, no DOM: the page
// (rekenpuzzel-app.js) and the tests share them. Our own code, seeded with Cortibo's rng.js, so a date or
// a seed gives the same puzzle in every browser.
//
// A puzzle: { rows, cols, w, h, white, runs, runA, runD, solution, clues, oneWay, steps }
//   the grid is (rows + 1) x (cols + 1) squares, w = cols + 1 across: the top row and the left column are
//   sum squares, the rest white or a sum square inside; index i = r * w + c
//   white[i]: a square to fill; solution[i]: its digit (0 for a sum square)
//   runs: [{ dir: 'a' | 'd', cells: [i, ...], sum, clue }] (clue: the sum square that holds the sum)
//   runA[i], runD[i]: the run across and down of a white square (an index into runs)
//   clues[i]: { a, d } for a sum square (the sum across to its right, down below it; 0 where none)
//   oneWay: the share of runs whose sum has only one set of digits; steps: rounds of reasoning it took

import { makeRng } from './rng.js';

export const REKEN_LEVELS = ['6', '8', '10'];
export const REKEN_LABELS = { 6: '6 × 6', 8: '8 × 8', 10: '10 × 10' };

/**
 * Per level: the longest run, how many squares inside the grid become sum squares, and at most how many
 * runs may have a "one-way" sum (one set of digits only, such as 3 in 2 or 17 in 2): the harder the level,
 * the longer the runs and the fewer one-way sums.
 */
export const LEVEL_RULES = {
  6: { maxRun: 4, black: 0.16, oneWayMax: 1 },
  8: { maxRun: 6, black: 0.24, oneWayMax: 0.45 },
  10: { maxRun: 7, black: 0.27, oneWayMax: 0.4 },
};

/** The squares to fill per level: square on a tablet or a computer. */
export const SQUARE = { 6: { rows: 6, cols: 6 }, 8: { rows: 8, cols: 8 }, 10: { rows: 10, cols: 10 } };
/**
 * A phone held upright: at most seven across (eight squares with the sums, 40 px each at 360 wide), as
 * many squares as the level has, or close, going down; on its side the same shape turned.
 */
export const PHONE = { 6: { rows: 6, cols: 6 }, 8: { rows: 9, cols: 7 }, 10: { rows: 11, cols: 7 } };
export const MIN_CELL = 40;

/** The shape of a level on a screen of `width` x `height` CSS px. */
export function shapeFor(level, { width = 1280, height = 800 } = {}) {
  const sq = SQUARE[level] ?? SQUARE[6];
  const ph = PHONE[level] ?? PHONE[6];
  if (width < 600 && height >= width) return { ...ph };
  if (height <= 500 && width > height) return { rows: ph.cols, cols: ph.rows };
  return { ...sq };
}

/** A shape as text and back ("9x7": rows x columns), for the kept progress. */
export const shapeKey = ({ rows, cols }) => `${rows}x${cols}`;
export function parseShape(key, level) {
  const m = /^(\d+)x(\d+)$/.exec(String(key ?? ''));
  if (!m) return null;
  const s = { rows: Number(m[1]), cols: Number(m[2]) };
  const ok = [SQUARE[level], PHONE[level], { rows: PHONE[level]?.cols, cols: PHONE[level]?.rows }]
    .some((x) => x && x.rows === s.rows && x.cols === s.cols);
  return ok ? s : null;
}

// ---------- the sums and their digits ----------

const FULL = 0x1ff; // digits 1..9 as bits 0..8
const bit = (d) => 1 << (d - 1);
export const popcount = (m) => { let k = 0; while (m) { m &= m - 1; k++; } return k; };
export const digitsOf = (m) => { const out = []; for (let d = 1; d <= 9; d++) if (m & bit(d)) out.push(d); return out; };
const only = (m) => 32 - Math.clz32(m); // the digit of a one-digit mask

/** COMBOS[len][sum]: every set of `len` different digits 1..9 that adds up to `sum`, as bit masks. */
export const COMBOS = (() => {
  const t = Array.from({ length: 10 }, () => Array.from({ length: 46 }, () => []));
  for (let m = 1; m <= FULL; m++) {
    let s = 0;
    for (let d = 1; d <= 9; d++) if (m & bit(d)) s += d;
    t[popcount(m)][s].push(m);
  }
  return t;
})();

/** The sets of digits a run of `len` with this `sum` can hold (as arrays), for the helper. */
export const combos = (len, sum) => (COMBOS[len]?.[sum] ?? []).map(digitsOf)
  .sort((x, y) => { for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] - y[k]; return 0; });

// ---------- reasoning: what a person does with the sums ----------

const SUM_OF = (() => {
  const t = new Uint8Array(512);
  for (let m = 1; m < 512; m++) for (let d = 1; d <= 9; d++) if (m & bit(d)) t[m] += d;
  return t;
})();
const FWD = Array.from({ length: 10 }, () => new Uint8Array(512));
const BWD = Array.from({ length: 10 }, () => new Uint8Array(512));
const LIST = Array.from({ length: 10 }, () => new Int16Array(512));
const LEN = new Int16Array(10);

/**
 * The digits each cell of a run can still have: those that turn up in a full, valid filling of the run
 * (different digits with the run's sum, each cell one of its candidates). Worked out over the sets of
 * digits used so far, cell by cell, forwards and back. Returns an array of masks, or null when no filling
 * is left (a contradiction).
 */
export function runSupport(run, cand) {
  const out = support(run, cand);
  // the tables back to empty, only where they were written
  for (let k = 0; k <= run.cells.length; k++) for (let j = 0; j < LEN[k]; j++) { FWD[k][LIST[k][j]] = 0; BWD[k][LIST[k][j]] = 0; }
  return out;
}

function support(run, cand) {
  const { cells, sum } = run;
  const n = cells.length;
  // forwards: the sets of digits the first k cells can hold
  for (let k = 0; k <= n; k++) LEN[k] = 0;
  FWD[0][0] = 1;
  LIST[0][LEN[0]++] = 0;
  for (let k = 0; k < n; k++) {
    const ck = cand[cells[k]];
    const left = n - k - 1;
    for (let j = 0; j < LEN[k]; j++) {
      const m = LIST[k][j];
      let free = ck & ~m;
      while (free) {
        const b = free & -free;
        free &= free - 1;
        const nm = m | b;
        if (FWD[k + 1][nm]) continue;
        // never past the sum: the rest needs at least 1 + 2 + ... of the smallest digits left
        if (SUM_OF[nm] + (left * (left + 1)) / 2 > sum) continue;
        FWD[k + 1][nm] = 1;
        LIST[k + 1][LEN[k + 1]++] = nm;
      }
    }
  }
  let any = false;
  for (let j = 0; j < LEN[n]; j++) {
    const m = LIST[n][j];
    if (SUM_OF[m] === sum) { BWD[n][m] = 1; any = true; }
  }
  if (!any) return null;
  const sup = new Array(n).fill(0);
  for (let k = n - 1; k >= 0; k--) {
    const ck = cand[cells[k]];
    for (let j = 0; j < LEN[k]; j++) {
      const m = LIST[k][j];
      let free = ck & ~m;
      let ok = 0;
      while (free) {
        const b = free & -free;
        free &= free - 1;
        if (BWD[k + 1][m | b]) { ok = 1; sup[k] |= b; }
      }
      if (ok) BWD[k][m] = 1;
    }
  }
  for (let k = 0; k < n; k++) if (!sup[k]) return null;
  return sup;
}

/**
 * A person's reasoning, run to the end: every run in turn keeps in its cells only the digits that fit a
 * set with its sum (the "combination table" reasoning, also between crossing runs). `cand`: a mask per
 * square (changed in place). Returns { ok, solved, steps, order }: ok false on a contradiction; order: the
 * squares in the order they were pinned down (for the hint).
 */
export function reason(p, cand, maxSteps = 200) {
  const order = [];
  const pinned = new Uint8Array(cand.length);
  for (let i = 0; i < cand.length; i++) if (p.white[i] && popcount(cand[i]) === 1) pinned[i] = 1;
  const dirty = new Uint8Array(p.runs.length).fill(1);
  let steps = 0;
  for (let changed = true; changed && steps < maxSteps;) {
    changed = false;
    steps++;
    for (let r = 0; r < p.runs.length; r++) {
      if (!dirty[r]) continue;
      dirty[r] = 0;
      const run = p.runs[r];
      const sup = runSupport(run, cand);
      if (!sup) return { ok: false, solved: false, steps, order };
      for (let k = 0; k < run.cells.length; k++) {
        const c = run.cells[k];
        if ((cand[c] & sup[k]) === cand[c]) continue;
        cand[c] &= sup[k];
        if (!cand[c]) return { ok: false, solved: false, steps, order };
        changed = true;
        dirty[p.runA[c]] = 1;
        dirty[p.runD[c]] = 1;
        if (!pinned[c] && popcount(cand[c]) === 1) { pinned[c] = 1; order.push(c); }
      }
    }
  }
  let solved = true;
  for (let i = 0; i < cand.length; i++) if (p.white[i] && popcount(cand[i]) !== 1) { solved = false; break; }
  return { ok: true, solved, steps, order };
}

/** Fresh candidates: every digit in every white square. */
export const freshCandidates = (p) => p.white.map((w) => (w ? FULL : 0));

// ---------- the grid ----------

/** The runs of a pattern of white squares (h x w with the sum row and column), or null when one is too short or long. */
export function runsOf(white, w, h, maxRun = 9) {
  const runs = [];
  const runA = new Array(w * h).fill(-1);
  const runD = new Array(w * h).fill(-1);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const i = r * w + c;
      if (white[i] && !white[i - 1]) {
        const cells = [];
        for (let k = c; k < w && white[r * w + k]; k++) cells.push(r * w + k);
        if (cells.length < 2 || cells.length > maxRun) return null;
        for (const x of cells) runA[x] = runs.length;
        runs.push({ dir: 'a', cells, sum: 0, clue: i - 1 });
      }
      if (white[i] && !white[i - w]) {
        const cells = [];
        for (let k = r; k < h && white[k * w + c]; k++) cells.push(k * w + c);
        if (cells.length < 2 || cells.length > maxRun) return null;
        for (const x of cells) runD[x] = runs.length;
        runs.push({ dir: 'd', cells, sum: 0, clue: i - w });
      }
    }
  }
  return { runs, runA, runD };
}

/** Whether every white square can be reached from every other one. */
function connected(white, w, h) {
  const start = white.indexOf(true);
  if (start < 0) return false;
  const seen = new Uint8Array(w * h);
  const stack = [start];
  seen[start] = 1;
  let n = 1;
  while (stack.length) {
    const i = stack.pop();
    const r = Math.floor(i / w);
    const c = i % w;
    for (const j of [c > 0 ? i - 1 : -1, c < w - 1 ? i + 1 : -1, r > 0 ? i - w : -1, r < h - 1 ? i + w : -1]) {
      if (j >= 0 && white[j] && !seen[j]) { seen[j] = 1; n++; stack.push(j); }
    }
  }
  return n === white.filter(Boolean).length;
}

/** Whether a square sits in a run of one, across or down (a run must be two or more). */
function lonely(white, w, h, i) {
  if (!white[i]) return false;
  const r = Math.floor(i / w);
  const c = i % w;
  const across = (c > 0 && white[i - 1]) || (c < w - 1 && white[i + 1]);
  const down = (r > 0 && white[i - w]) || (r < h - 1 && white[i + w]);
  return !across || !down;
}

/**
 * A pattern: sum squares placed point-symmetrically (the grid turned half round looks the same) inside a
 * grid of white squares, until no run is longer than the level allows and the level's share is reached;
 * never a run of one, always connected.
 */
export function makePattern(rows, cols, rules, rng) {
  const w = cols + 1;
  const h = rows + 1;
  const area = rows * cols;
  const want = Math.round(area * rules.black);
  for (let attempt = 0; attempt < 400; attempt++) {
    const white = new Array(w * h).fill(false);
    for (let r = 1; r < h; r++) for (let c = 1; c < w; c++) white[r * w + c] = true;
    const mirror = (i) => {
      const r = Math.floor(i / w);
      const c = i % w;
      return (h - r) * w + (w - c);
    };
    let black = 0;
    let fails = 0;
    for (;;) {
      const tooLong = [];
      let longest = 0;
      // the squares of runs that are too long, or any white square once the runs fit
      for (let r = 1; r < h; r++) {
        for (let c = 1; c < w; c++) {
          const i = r * w + c;
          if (!white[i]) continue;
          let a = 0;
          for (let k = c; k < w && white[r * w + k]; k++) a++;
          for (let k = c - 1; k >= 1 && white[r * w + k]; k--) a++;
          let d = 0;
          for (let k = r; k < h && white[k * w + c]; k++) d++;
          for (let k = r - 1; k >= 1 && white[k * w + c]; k--) d++;
          longest = Math.max(longest, a, d);
          if (a > rules.maxRun || d > rules.maxRun) tooLong.push(i);
        }
      }
      if (!tooLong.length && black >= want) break;
      if (fails > 60) break;
      const pool = tooLong.length ? tooLong : white.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
      const i = rng.pick(pool);
      const j = mirror(i);
      white[i] = false;
      white[j] = false;
      const near = [i, j].flatMap((x) => [x - 1, x + 1, x - w, x + w]);
      if (near.some((x) => x >= 0 && x < w * h && lonely(white, w, h, x)) || !connected(white, w, h)) {
        white[i] = true;
        white[j] = true;
        fails++;
        continue;
      }
      black += i === j ? 1 : 2;
    }
    const runs = runsOf(white, w, h, rules.maxRun);
    if (runs && connected(white, w, h) && black >= want - 1) return { white, w, h, ...runs };
  }
  return null;
}

/** Digits for the white squares: random, no digit twice in a run (backtracking). */
function fillDigits(pat, rng, solution) {
  const cells = pat.white.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
  const used = (i) => {
    let m = 0;
    for (const c of pat.runs[pat.runA[i]].cells) if (solution[c]) m |= bit(solution[c]);
    for (const c of pat.runs[pat.runD[i]].cells) if (solution[c]) m |= bit(solution[c]);
    return m;
  };
  // each run leans to low digits, high digits or neither: sums near the ends of their range have few
  // sets of digits, so a person gets a foothold (and the generator needs fewer changes)
  const lean = pat.runs.map(() => rng.int(3) - 1);
  let budget = 20000;
  const walk = (k) => {
    if (k === cells.length) return true;
    if (--budget < 0) return false;
    const i = cells[k];
    const free = FULL & ~used(i);
    const tilt = lean[pat.runA[i]] + lean[pat.runD[i]];
    const order = digitsOf(free).map((d) => [d, d * tilt + rng.int(9) * 0.9]).sort((x, y) => x[1] - y[1]).map((x) => x[0]);
    for (const d of order) {
      solution[i] = d;
      if (walk(k + 1)) return true;
    }
    solution[i] = 0;
    return false;
  };
  return walk(0);
}

function setSums(p) {
  p.clues = p.white.map(() => null);
  for (let i = 0; i < p.white.length; i++) if (!p.white[i]) p.clues[i] = { a: 0, d: 0 };
  for (const run of p.runs) {
    run.sum = run.cells.reduce((s, c) => s + p.solution[c], 0);
    p.clues[run.clue][run.dir] = run.sum;
  }
}

const isOneWay = (run) => (COMBOS[run.cells.length][run.sum] ?? []).length === 1;

/**
 * Makes the puzzle of a seed at a level in a shape ({ rows, cols }; default the square one). Same seed,
 * level and shape: the same puzzle everywhere.
 */
export function generateRekenpuzzel(seed, level, shape = SQUARE[level] ?? SQUARE[6]) {
  const rules = LEVEL_RULES[level] ?? LEVEL_RULES[6];
  const { rows, cols } = shape;
  const rng = makeRng(`rekenpuzzel:${seed}:${level}:${rows}x${cols}`);
  for (let attempt = 0; attempt < 40; attempt++) {
    const pat = makePattern(rows, cols, rules, rng);
    if (!pat) continue;
    const p = { rows, cols, w: pat.w, h: pat.h, white: pat.white, runs: pat.runs, runA: pat.runA, runD: pat.runD };
    p.solution = new Array(p.w * p.h).fill(0);
    if (!fillDigits(p, rng, p.solution)) continue;
    setSums(p);
    const whites = p.white.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    const maxOneWay = Math.floor(rules.oneWayMax * p.runs.length + 1e-9);
    // how far reasoning gets with the sums as they are: the digits left open (0: solved) and the one-way sums over the limit
    const judge = () => {
      const cand = freshCandidates(p);
      const res = reason(p, cand);
      let open = 0;
      for (const i of whites) open += popcount(cand[i]) - 1;
      if (!res.ok) open = 1e6;
      const over = Math.max(0, p.runs.filter(isOneWay).length - maxOneWay);
      return { open, over, score: open + 4 * over, cand, steps: res.steps };
    };
    const change = (i, d) => {
      const was = p.solution[i];
      p.solution[i] = d;
      p.runs[p.runA[i]].sum += d - was;
      p.runs[p.runD[i]].sum += d - was;
    };
    let cur = judge();
    // a digit at a time: of a few changes where reasoning is stuck (or of a one-way sum too many), the
    // one that leaves the fewest digits open is kept, until reasoning fills the whole grid
    for (let round = 0; round < 160; round++) {
      // far from done after a while: a fresh grid is quicker
      if (round === 50 && cur.score > 40) break;
      if (cur.score === 0) {
        setSums(p);
        const oneWay = p.runs.filter(isOneWay).length / p.runs.length;
        return { ...p, oneWay, steps: cur.steps, attempts: attempt + 1, rounds: round };
      }
      const stuck = cur.open ? whites.filter((i) => popcount(cur.cand[i]) > 1) : p.runs.filter(isOneWay).flatMap((r) => r.cells);
      let best = null;
      for (let k = 0; k < 3; k++) {
        const i = rng.pick(stuck);
        let taken = 0;
        for (const c of p.runs[p.runA[i]].cells) if (c !== i) taken |= bit(p.solution[c]);
        for (const c of p.runs[p.runD[i]].cells) if (c !== i) taken |= bit(p.solution[c]);
        const choices = digitsOf(FULL & ~taken & ~bit(p.solution[i]));
        if (!choices.length) continue;
        const d = rng.pick(choices);
        const was = p.solution[i];
        change(i, d);
        const j = judge();
        change(i, was);
        if (!best || j.score < best.j.score) best = { i, d, j };
      }
      if (!best) continue;
      change(best.i, best.d);
      cur = best.j;
    }
  }
  throw new Error(`rekenpuzzel: no puzzle for ${seed} ${level} ${rows}x${cols}`);
}

/**
 * A puzzle again from what was kept (the page keeps the puzzle it made, so a reload needs no generator):
 * { rows, cols, white: '0110…', digits: '0790…' }. Null when anything does not fit the rules.
 */
export function fromKept(kept, level) {
  if (!kept || typeof kept.white !== 'string' || typeof kept.digits !== 'string') return null;
  const shape = parseShape(`${kept.rows}x${kept.cols}`, level);
  if (!shape) return null;
  const w = shape.cols + 1;
  const h = shape.rows + 1;
  if (kept.white.length !== w * h || kept.digits.length !== w * h) return null;
  const white = [...kept.white].map((ch, i) => ch === '1' && i >= w && i % w !== 0);
  const rules = LEVEL_RULES[level] ?? LEVEL_RULES[6];
  const pat = runsOf(white, w, h, rules.maxRun);
  if (!pat) return null;
  const solution = [...kept.digits].map(Number);
  for (let i = 0; i < w * h; i++) if (white[i] !== solution[i] > 0) return null;
  for (const run of pat.runs) if (new Set(run.cells.map((c) => solution[c])).size !== run.cells.length) return null;
  const p = { rows: shape.rows, cols: shape.cols, w, h, white, ...pat, solution };
  setSums(p);
  p.oneWay = p.runs.filter(isOneWay).length / p.runs.length;
  return p;
}

/** What the page keeps of a puzzle (fromKept makes it again). */
export const toKept = (p) => ({ rows: p.rows, cols: p.cols, white: p.white.map((x) => (x ? '1' : '0')).join(''), digits: p.solution.join('') });

// ---------- playing ----------

/** The two squares' runs of a white square: { a, d } (indices into p.runs). */
export const runsAt = (p, i) => ({ a: p.runA[i], d: p.runD[i] });

/**
 * What breaks the rules now: squares with a digit twice in a run, and runs whose digits add up to more
 * than the sum, or, when full, to another sum. Returns { cells: Set, runs: Set }.
 */
export function conflicts(p, values) {
  const cells = new Set();
  const runs = new Set();
  p.runs.forEach((run, r) => {
    let total = 0;
    let full = true;
    const at = new Map();
    for (const c of run.cells) {
      const d = values[c];
      if (!d) { full = false; continue; }
      total += d;
      if (at.has(d)) { cells.add(c); cells.add(at.get(d)); runs.add(r); } else at.set(d, c);
    }
    if (total > run.sum || (full && total !== run.sum)) runs.add(r);
  });
  return { cells, runs };
}

export const isSolved = (p, values) => p.white.every((w, i) => !w || values[i] === p.solution[i]);

/**
 * The hint: a wrong digit first (taken out), else the chosen empty square, else the empty square that
 * reasoning pins down first. Returns { i, to, why: 'wrong' | 'fill' } or null.
 */
export function nextHint(p, values, prefer = -1) {
  for (let i = 0; i < values.length; i++) {
    if (p.white[i] && values[i] && values[i] !== p.solution[i]) return { i, to: 0, why: 'wrong' };
  }
  if (prefer >= 0 && p.white[prefer] && !values[prefer]) return { i: prefer, to: p.solution[prefer], why: 'fill' };
  const cand = p.white.map((w, i) => (!w ? 0 : values[i] ? bit(values[i]) : FULL));
  const { order } = reason(p, cand);
  const i = order.find((c) => !values[c]) ?? p.white.findIndex((w, c) => w && !values[c]);
  return i >= 0 ? { i, to: p.solution[i], why: 'fill' } : null;
}

/**
 * The helper for a run: its sum and length, and the sets of digits that can make it while holding the
 * digits already in it. { sum, len, sets: [[d, ...], ...] }.
 */
export function helper(p, run, values) {
  const r = p.runs[run];
  let have = 0;
  for (const c of r.cells) if (values[c]) have |= bit(values[c]);
  const sets = (COMBOS[r.cells.length][r.sum] ?? []).filter((m) => (m & have) === have).map(digitsOf)
    .sort((x, y) => { for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] - y[k]; return 0; });
  return { sum: r.sum, len: r.cells.length, sets };
}
