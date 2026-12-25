// Logigram: the logic grid puzzle. A few people, a few kinds of things (a job, a pet, a house...);
// every person has exactly one of each kind. The clues tell how they belong together, and the player
// marks the classic cross grid with ✗ (no) and ✓ (yes) until it is clear who has what. Our own
// generator and wording (logigram-themes.js), seeded with Cortibo's rng.js so a seed or a date gives
// the same puzzle in every browser. Pure functions, no DOM: the page (logigram-app.js) and the tests
// share them.
//
// A puzzle: { level, k, n, theme, cats, ord, sol, clues, id }
//   cats[c] = { id, items: [index into the theme category's items] }  (k categories, n items each)
//   ord     the ordered category (houses, times, prices, turns) or -1; its items stay in order
//   sol[c][e] the item of category c that person e has (people are category 0's items: sol[0][e] = e)
//   clues   [{ t, a, b, b2?, f? }]: t 'is' | 'not' | 'or' | 'nor' | 'lt' | 'lt1' | 'adj' | 'nadj'; a, b = [c, i]
//           lt: a comes before b in the order; lt1: directly before; adj: next to each other;
//           nadj: not next to each other (the same person allowed: the words do not rule it out);
//           or: a is b or b2 (b and b2 of one category); nor: a is neither b nor b2;
//           f: say it the other way round (b after a)
//
// The grid: one block per pair of categories c1 < c2, n×n squares (row: c1's item, column: c2's).
// A state is an Int8Array of all blocks' squares: 0 unknown, 1 no (✗), 2 yes (✓).
//
// The solver reasons as a person does, and the same steps are the hints:
//   elim   a ✓ rules out the rest of its row and column
//   clue   an 'is' or 'not' clue, read off directly
//   last   the only square left in a row or column is ✓
//   trans  A is B and B is (not) C, so A is (not) C
//   or     an 'either ... or' clue: the other items are out; one ruled out, so the other
//   order  an order clue against what is known of the order
//   sets   A is one of B1, B2...; none of those is C, so A is not C (the hard step)
// A puzzle is made so that these steps alone solve it: then it has exactly one solution.

import { makeRng } from './rng.js';
import { THEMES, themeById } from './logigram-themes.js';

export const LOGIGRAM_LEVELS = ['3x4', '4x4', '4x5', '5x5'];
export const LOGIGRAM_LABELS = { '3x4': '3 × 4', '4x4': '4 × 4', '4x5': '4 × 5', '5x5': '5 × 5' };
export const SHAPE = { '3x4': { k: 3, n: 4 }, '4x4': { k: 4, n: 4 }, '4x5': { k: 4, n: 5 }, '5x5': { k: 5, n: 5 } };

export const UNKNOWN = 0;
export const NO = 1;
export const YES = 2;

// What a level asks for: the hard step ('sets') at least `sets` times in the hint chain (0: never
// needed), the clue kinds' weights, and how often the ordered category is in the puzzle.
// `maxIs`: at most this many give-aways ("is") in the puzzle; `minTrans`: the chain links kinds at least so often.
const LEVEL = {
  '3x4': { hard: false, minSets: 0, maxIs: 2, minTrans: 1, ordP: 0.7, w: { is: 1, not: 4, or: 1.5, nor: 1, lt: 1.5, lt1: 1, adj: 0.7, nadj: 0.3 } },
  '4x4': { hard: true, minSets: 0, maxIs: 3, minTrans: 2, ordP: 0.8, w: { is: 1.2, not: 3.5, or: 1.5, nor: 1.2, lt: 1.5, lt1: 1, adj: 1, nadj: 0.6 } },
  '4x5': { hard: true, minSets: 1, maxIs: 3, minTrans: 2, ordP: 0.85, w: { is: 1, not: 3, or: 2, nor: 1.5, lt: 2, lt1: 1.5, adj: 1.5, nadj: 0.8 } },
  '5x5': { hard: true, minSets: 2, maxIs: 3, minTrans: 2, ordP: 1, w: { is: 0.7, not: 3, or: 2, nor: 1.5, lt: 2, lt1: 1.5, adj: 1.5, nadj: 0.8 } },
};

// ---------- the grid's geometry ----------

/** Index of the block of categories a < b. */
export function blockIndex(k, a, b) {
  // blocks in order (0,1) (0,2) ... (0,k-1) (1,2) ...
  return a * k - (a * (a + 1)) / 2 + (b - a - 1);
}
export const blockCount = (k) => (k * (k - 1)) / 2;
/** Every block as [a, b], in index order. */
export function blocks(k) {
  const out = [];
  for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) out.push([a, b]);
  return out;
}
/** The square of (category c1, item i) with (category c2, item j), c1 ≠ c2, in the state array. */
export function cellIndex(p, c1, i, c2, j) {
  const { k, n } = p;
  return c1 < c2 ? blockIndex(k, c1, c2) * n * n + i * n + j : blockIndex(k, c2, c1) * n * n + j * n + i;
}
/** What the state says of (c1, i) with (c2, j); within one category, an item is itself. */
export function get(p, m, c1, i, c2, j) {
  if (c1 === c2) return i === j ? YES : NO;
  return m[cellIndex(p, c1, i, c2, j)];
}
/** The square at state index x as { c1, i, c2, j } (c1 < c2). */
export function cellAt(p, x) {
  const { k, n } = p;
  const nn = n * n;
  const [c1, c2] = blocks(k)[Math.floor(x / nn)];
  const r = x % nn;
  return { c1, i: Math.floor(r / n), c2, j: r % n };
}
export const stateSize = (p) => blockCount(p.k) * p.n * p.n;

/** The person (category 0 item) that has item i of category c. */
export const personOf = (p, c, i) => p.sol[c].indexOf(i);
/** The true value of a square. */
export const truth = (p, c1, i, c2, j) => (personOf(p, c1, i) === personOf(p, c2, j) ? YES : NO);
/** The whole solution as a state. */
export function solutionState(p) {
  const m = new Int8Array(stateSize(p));
  for (let x = 0; x < m.length; x++) {
    const { c1, i, c2, j } = cellAt(p, x);
    m[x] = truth(p, c1, i, c2, j);
  }
  return m;
}

// ---------- the solver ----------

/** The ranks (order positions) item (c, i) may still have: from its block with the ordered category. */
function ranks(p, m, c, i) {
  let mask = 0;
  for (let r = 0; r < p.n; r++) if (get(p, m, c, i, p.ord, r) !== NO) mask |= 1 << r;
  return mask;
}
const shiftSet = (mask, d, n) => (d > 0 ? (mask << d) : (mask >> -d)) & ((1 << n) - 1);
const lowBit = (mask) => 31 - Math.clz32(mask & -mask);
const highBit = (mask) => 31 - Math.clz32(mask);

/**
 * Runs the rules over state m. `emit(step)` gets each deduction: { kind, marks: [[x, v]...], ...why }.
 * It returns true to stop. `hard` false leaves the 'sets' rule out. The rules come in the order a
 * person tries them, so the first step found is the simplest.
 */
function scan(p, m, emit, opts = {}) {
  const { hard = true, cheap = true } = opts;
  const { k, n } = p;
  const nn = n * n;
  const bl = blocks(k);
  const fresh = (marks) => marks.filter(([x]) => m[x] === UNKNOWN);
  const out = (step) => {
    // a rule that wants the opposite of a mark: the marks (or clues) were wrong
    if (step.marks.some(([x, v]) => m[x] !== UNKNOWN && m[x] !== v)) step.clash = true;
    step.marks = fresh(step.marks);
    if (step.clash && opts.onClash) opts.onClash(step);
    return step.marks.length ? emit(step) : false;
  };
  if (cheap && scanCheap(p, m, out, bl, nn)) return;
  if (hard) scanSets(p, m, out);
}

/** The simple rules (elim, clue, last, trans, or, order); true when emit asked to stop. */
function scanCheap(p, m, out, bl, nn) {
  const { k, n } = p;
  // elim: a ✓ rules out the rest of its row and column
  for (let b = 0; b < bl.length; b++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (m[b * nn + i * n + j] !== YES) continue;
        const marks = [];
        for (let t = 0; t < n; t++) {
          if (t !== j) marks.push([b * nn + i * n + t, NO]);
          if (t !== i) marks.push([b * nn + t * n + j, NO]);
        }
        if (out({ kind: 'elim', at: b * nn + i * n + j, marks })) return true;
      }
    }
  }
  // clue: an 'is' or a 'not', read off directly
  for (let q = 0; q < p.clues.length; q++) {
    const cl = p.clues[q];
    if (cl.t === 'nor') {
      const marks = [cl.b, cl.b2].map((b) => [cellIndex(p, cl.a[0], cl.a[1], b[0], b[1]), NO]);
      if (out({ kind: 'clue', clue: q, marks })) return true;
      continue;
    }
    if (cl.t !== 'is' && cl.t !== 'not') continue;
    const x = cellIndex(p, cl.a[0], cl.a[1], cl.b[0], cl.b[1]);
    if (out({ kind: 'clue', clue: q, marks: [[x, cl.t === 'is' ? YES : NO]] })) return true;
  }
  // last: the one square left in a row or column
  for (let b = 0; b < bl.length; b++) {
    for (let line = 0; line < 2 * n; line++) {
      let open = -1;
      let count = 0;
      let yes = false;
      for (let t = 0; t < n; t++) {
        const x = line < n ? b * nn + line * n + t : b * nn + t * n + (line - n);
        if (m[x] === YES) yes = true;
        else if (m[x] === UNKNOWN) { count++; open = x; }
      }
      if (!yes && count === 1 && out({ kind: 'last', line: line < n ? 'row' : 'col', marks: [[open, YES]] })) return true;
    }
  }
  // trans: A is B, and B is (not) C
  for (let b = 0; b < bl.length; b++) {
    const [ca, cb] = bl[b];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (m[b * nn + i * n + j] !== YES) continue;
        for (let cc = 0; cc < k; cc++) {
          if (cc === ca || cc === cb) continue;
          for (let l = 0; l < n; l++) {
            // from both ends: (a,b)✓ and (b,c) known -> (a,c); and (a,c) known -> (b,c)
            const vbc = get(p, m, cb, j, cc, l);
            const xac = cellIndex(p, ca, i, cc, l);
            if (vbc !== UNKNOWN && m[xac] === UNKNOWN
              && out({ kind: 'trans', via: [[ca, i], [cb, j], [cc, l]], marks: [[xac, vbc]] })) return true;
            const vac = get(p, m, ca, i, cc, l);
            const xbc = cellIndex(p, cb, j, cc, l);
            if (vac !== UNKNOWN && m[xbc] === UNKNOWN
              && out({ kind: 'trans', via: [[cb, j], [ca, i], [cc, l]], marks: [[xbc, vac]] })) return true;
          }
        }
      }
    }
  }
  // or: a is b or b2
  for (let q = 0; q < p.clues.length; q++) {
    const cl = p.clues[q];
    if (cl.t !== 'or') continue;
    const [ca, ia] = cl.a;
    const cb = cl.b[0];
    const marks = [];
    for (let j = 0; j < n; j++) if (j !== cl.b[1] && j !== cl.b2[1]) marks.push([cellIndex(p, ca, ia, cb, j), NO]);
    if (out({ kind: 'or', clue: q, marks })) return true;
    const v1 = get(p, m, ca, ia, cb, cl.b[1]);
    const v2 = get(p, m, ca, ia, cb, cl.b2[1]);
    if (v1 === NO && out({ kind: 'or', clue: q, marks: [[cellIndex(p, ca, ia, cb, cl.b2[1]), YES]] })) return true;
    if (v2 === NO && out({ kind: 'or', clue: q, marks: [[cellIndex(p, ca, ia, cb, cl.b[1]), YES]] })) return true;
  }
  // order: before, directly before, next to
  if (p.ord >= 0) {
    for (let q = 0; q < p.clues.length; q++) {
      const cl = p.clues[q];
      if (cl.t !== 'lt' && cl.t !== 'lt1' && cl.t !== 'adj' && cl.t !== 'nadj') continue;
      const [ca, ia] = cl.a;
      const [cb, ib] = cl.b;
      const marks = [];
      // two different people (not said by 'nadj')
      if (ca !== cb && cl.t !== 'nadj') marks.push([cellIndex(p, ca, ia, cb, ib), NO]);
      const ra = ranks(p, m, ca, ia);
      const rb = ranks(p, m, cb, ib);
      let okA;
      let okB;
      if (cl.t === 'nadj') {
        // a rank stays when some rank of the other is not next to it
        const away = (mine, theirs) => {
          let ok = 0;
          for (let r = 0; r < n; r++) {
            if (!(mine & (1 << r))) continue;
            for (let t = 0; t < n; t++) if ((theirs & (1 << t)) && Math.abs(t - r) !== 1) { ok |= 1 << r; break; }
          }
          return ok;
        };
        okA = away(ra, rb);
        okB = away(rb, ra);
      } else if (cl.t === 'lt') {
        // a before b: a below b's highest, b above a's lowest
        okA = rb ? (1 << highBit(rb)) - 1 : 0;
        okB = ra ? ((1 << n) - 1) & ~((1 << (lowBit(ra) + 1)) - 1) : 0;
      } else if (cl.t === 'lt1') {
        okA = shiftSet(rb, -1, n);
        okB = shiftSet(ra, 1, n);
      } else {
        okA = shiftSet(rb, -1, n) | shiftSet(rb, 1, n);
        okB = shiftSet(ra, -1, n) | shiftSet(ra, 1, n);
      }
      for (let r = 0; r < n; r++) {
        if ((ra & (1 << r)) && !(okA & (1 << r))) marks.push([cellIndex(p, ca, ia, p.ord, r), NO]);
        if ((rb & (1 << r)) && !(okB & (1 << r))) marks.push([cellIndex(p, cb, ib, p.ord, r), NO]);
      }
      if (out({ kind: 'order', clue: q, marks })) return true;
    }
  }
  return false;
}

/** The hard rule: a is one of B's open items; none of those has C's item l, so a has not. */
function scanSets(p, m, out) {
  const { k, n } = p;
  for (let ca = 0; ca < k; ca++) {
    for (let i = 0; i < n; i++) {
      for (let cb = 0; cb < k; cb++) {
        if (cb === ca) continue;
        const open = [];
        let yes = false;
        for (let j = 0; j < n; j++) {
          const v = get(p, m, ca, i, cb, j);
          if (v === YES) yes = true;
          if (v !== NO) open.push(j);
        }
        if (yes || open.length < 2) continue;
        for (let cc = 0; cc < k; cc++) {
          if (cc === ca || cc === cb) continue;
          for (let l = 0; l < n; l++) {
            const x = cellIndex(p, ca, i, cc, l);
            if (m[x] !== UNKNOWN) continue;
            if (open.every((j) => get(p, m, cb, j, cc, l) === NO)
              && out({ kind: 'sets', a: [ca, i], cb, open, c: [cc, l], marks: [[x, NO]] })) return true;
          }
        }
      }
    }
  }
}

/** The first step from state m (the simplest one), or null when nothing follows. */
export function nextStep(p, m, opts) {
  let found = null;
  scan(p, m, (step) => { found = step; return true; }, opts);
  return found;
}

/**
 * Everything the rules give from state m (a copy is returned). Passes until nothing changes.
 * Sets `contradiction` when a rule wants the opposite of a mark (only with wrong marks or clues).
 */
export function closure(p, m0, opts) {
  const m = Int8Array.from(m0);
  let changed = true;
  let contradiction = false;
  const apply = (step) => {
    for (const [x, v] of step.marks) {
      if (m[x] === UNKNOWN) { m[x] = v; changed = true; }
      else if (m[x] !== v) contradiction = true;
    }
    return false;
  };
  const hard = opts?.hard !== false;
  for (;;) {
    // the simple rules until they give nothing more, then the hard one once
    const onClash = () => { contradiction = true; };
    do { changed = false; scan(p, m, apply, { hard: false, onClash }); } while (changed);
    if (!hard) break;
    changed = false;
    scan(p, m, apply, { cheap: false, hard: true, onClash });
    if (!changed) break;
  }
  return Object.assign(m, { contradiction });
}

export const isComplete = (m) => m.every((v) => v !== UNKNOWN);

/** The hint chain from an empty grid: every step in order (the tests and the grading use it). */
export function trace(p, opts) {
  const m = new Int8Array(stateSize(p));
  const steps = [];
  for (;;) {
    const s = nextStep(p, m, opts);
    if (!s) break;
    for (const [x, v] of s.marks) m[x] = v;
    steps.push(s);
  }
  return { steps, solved: isComplete(m), state: m };
}

// ---------- the generator ----------

/** A clue's key, so the pool holds every clue once. */
const keyOf = (cl) => `${cl.t}:${cl.a}:${cl.b}:${cl.b2 ?? ''}`;

/** Does a clue hold in the solution? (the generator only makes true ones; the tests check again) */
export function holds(p, cl) {
  const ea = personOf(p, cl.a[0], cl.a[1]);
  const eb = personOf(p, cl.b[0], cl.b[1]);
  const rank = (e) => p.sol[p.ord][e];
  switch (cl.t) {
    case 'is': return ea === eb;
    case 'not': return ea !== eb;
    case 'or': return ea === eb || ea === personOf(p, cl.b2[0], cl.b2[1]);
    case 'nor': return ea !== eb && ea !== personOf(p, cl.b2[0], cl.b2[1]);
    case 'nadj': return Math.abs(rank(ea) - rank(eb)) !== 1;
    case 'lt': return rank(ea) < rank(eb);
    case 'lt1': return rank(eb) === rank(ea) + 1;
    case 'adj': return Math.abs(rank(ea) - rank(eb)) === 1;
    default: return false;
  }
}

function weighted(rng, w) {
  const keys = Object.keys(w).filter((t) => w[t] > 0);
  const total = keys.reduce((s, t) => s + w[t], 0);
  let r = (rng.next() / 4294967296) * total;
  for (const t of keys) { r -= w[t]; if (r < 0) return t; }
  return keys[keys.length - 1];
}

/** One random true clue of kind t, or null. */
function randomClue(p, rng, t) {
  const { k, n, ord } = p;
  const free = [...Array(k).keys()].filter((c) => c !== ord);
  const item = (c, e) => [c, p.sol[c][e]];
  const e1 = rng.int(n);
  if (t === 'is' || t === 'not') {
    const ca = rng.int(k);
    let cb = rng.int(k - 1);
    if (cb >= ca) cb++;
    let e2 = e1;
    if (t === 'not') { e2 = rng.int(n - 1); if (e2 >= e1) e2++; }
    return { t, a: item(ca, e1), b: item(cb, e2) };
  }
  if (t === 'or') {
    const ca = rng.int(k);
    let cb = rng.int(k - 1);
    if (cb >= ca) cb++;
    let e2 = rng.int(n - 1);
    if (e2 >= e1) e2++;
    const pair = rng.int(2) ? [item(cb, e1), item(cb, e2)] : [item(cb, e2), item(cb, e1)];
    return { t, a: item(ca, e1), b: pair[0], b2: pair[1] };
  }
  if (t === 'nor') {
    // "Noch de bakker, noch de visser heeft de kat": the two as subjects, so no clause kinds there
    const th = themeById(p.theme);
    const ca = rng.int(k);
    const fit = [...Array(k).keys()].filter((c) => c !== ca && !th.cats[p.cats[c].t].clause?.nl);
    if (!fit.length || n < 3) return null;
    const cb = rng.pick(fit);
    const others = rng.shuffle([...Array(n).keys()].filter((e) => e !== e1)).slice(0, 2);
    return { t, a: item(ca, e1), b: item(cb, others[0]), b2: item(cb, others[1]) };
  }
  if (ord < 0) return null;
  const rank = (e) => p.sol[ord][e];
  const others = [...Array(n).keys()].filter((e) => e !== e1);
  const fits = others.filter((e) => (t === 'lt' ? rank(e1) < rank(e) : t === 'lt1' ? rank(e) === rank(e1) + 1
    : t === 'nadj' ? Math.abs(rank(e) - rank(e1)) > 1 : Math.abs(rank(e) - rank(e1)) === 1));
  if (!fits.length) return null;
  const e2 = rng.pick(fits);
  const cl = { t, a: item(rng.pick(free), e1), b: item(rng.pick(free), e2) };
  if (t === 'lt' || t === 'lt1') cl.f = rng.int(2);
  return cl;
}

/** Does clue cl say something about the same pair as an "or" (or an "or" about the same pair as a "not")? */
function overlaps(cl, clues) {
  const pairs = (c) => (c.t === 'or' || c.t === 'nor' ? [[c.a, c.b], [c.a, c.b2]] : c.t === 'not' || c.t === 'is' ? [[c.a, c.b]] : []);
  const same = (x, y) => String(x[0]) === String(y[0]) && String(x[1]) === String(y[1]);
  const mine = pairs(cl);
  return clues.some((c) => (c.t === 'or') !== (cl.t === 'or') && pairs(c).some((q) => mine.some((m) => same(m, q))));
}

/** The puzzle's skeleton for one try: world, categories, items and the solution. */
function skeleton(rng, level) {
  const { k, n } = SHAPE[level];
  const L = LEVEL[level];
  const theme = rng.pick(THEMES);
  const ordCat = theme.cats.findIndex((c) => c.ordered);
  const useOrd = rng.next() / 4294967296 < L.ordP;
  const pool = theme.cats.map((_, c) => c).filter((c) => c !== 0 && c !== ordCat);
  // names first (the rows of the grid), the ordered category next, then the others
  const chosen = [0, ...(useOrd ? [ordCat] : []), ...rng.shuffle(pool)].slice(0, k);
  const cats = chosen.map((tc) => {
    const tcat = theme.cats[tc];
    const items = tcat.ordered ? [...Array(n).keys()] : rng.shuffle([...tcat.items.keys()]).slice(0, n);
    return { id: tcat.id, t: tc, items };
  });
  // people in the grid: the names in alphabetical order; the others as drawn
  cats[0].items.sort((a, b) => a - b);
  for (let c = 1; c < k; c++) if (!theme.cats[cats[c].t].ordered) cats[c].items.sort((a, b) => a - b);
  const sol = cats.map((_, c) => (c === 0 ? [...Array(n).keys()] : rng.shuffle([...Array(n).keys()])));
  return { level, k, n, theme: theme.id, cats, ord: useOrd ? 1 : -1, sol, clues: [] };
}

/** Solved from nothing with these clues (and these rules)? */
function solves(p, clues, hard) {
  const q = { ...p, clues };
  const m = closure(q, new Int8Array(stateSize(q)), { hard });
  return isComplete(m) && !m.contradiction;
}

/**
 * The puzzle for a seed and a level: exactly one solution, solved by the hint chain alone, as hard
 * as the level asks. Deterministic: the same seed gives the same puzzle.
 */
export function generateLogigram(seed, level) {
  if (!SHAPE[level]) throw new Error(`logigram: unknown level ${level}`);
  const L = LEVEL[level];
  let best = null;
  for (let attempt = 0; attempt < 60; attempt++) {
    const rng = makeRng(`logigram:${level}:${seed}:${attempt}`);
    const p = skeleton(rng, level);
    // add clues until the rules solve it; a clue that tells nothing new now is left out
    const seen = new Set();
    const clues = [];
    let m = new Int8Array(stateSize(p));
    for (let tries = 0; tries < 600 && !isComplete(m); tries++) {
      const cl = randomClue(p, rng, weighted(rng, p.ord >= 0 ? L.w : { ...L.w, lt: 0, lt1: 0, adj: 0, nadj: 0 }));
      if (!cl || seen.has(keyOf(cl))) continue;
      seen.add(keyOf(cl));
      // texture: neither-nor at most twice (three times at 5 x 5); no "not" beside an "or" on the same pair
      if (cl.t === 'nor' && clues.filter((c) => c.t === 'nor').length >= (p.k === 5 ? 3 : 2)) continue;
      if (overlaps(cl, clues)) continue;
      const next = closure({ ...p, clues: [...clues, cl] }, m, { hard: L.hard });
      if (next.some((v, x) => v !== m[x])) { clues.push(cl); m = next; }
    }
    if (!isComplete(m)) continue;
    // leave out every clue the others can do without; the give-aways ('is') go first
    const order = rng.shuffle(clues.map((_, q) => q)).sort((x, y) => (clues[y].t === 'is') - (clues[x].t === 'is'));
    let kept = clues.slice();
    for (const q of order) {
      const without = kept.filter((cl) => cl !== clues[q]);
      if (solves(p, without, L.hard)) kept = without;
    }
    p.clues = rng.shuffle(kept);
    const tr = trace(p, { hard: L.hard });
    if (!tr.solved) continue;
    const sets = tr.steps.filter((s) => s.kind === 'sets').length;
    const trans = tr.steps.filter((s) => s.kind === 'trans').length;
    const gifts = p.clues.filter((cl) => cl.t === 'is').length;
    p.grade = { steps: tr.steps.length, sets, trans, gifts, clues: p.clues.length };
    p.id = fingerprint(p);
    // how far from what the level asks (0: all of it)
    const miss = Math.max(0, L.minSets - sets) * 2 + Math.max(0, gifts - L.maxIs) + Math.max(0, L.minTrans - trans);
    if (!miss) return p;
    if (!best || miss < best.miss) best = Object.assign(p, { miss });
  }
  if (best) { delete best.miss; return best; }
  throw new Error(`logigram: no puzzle for ${level} ${seed}`);
}

/** A short fingerprint of a puzzle (a kept game checks that the puzzle is still the same). */
export function fingerprint(p) {
  const s = JSON.stringify([p.theme, p.cats.map((c) => [c.t, c.items]), p.sol, p.clues]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

// ---------- the player's grid ----------
// The page keeps its own marks: 0 empty, 1 ✗, 2 ✓, 3 ✗ set by itself (auto, after a ✓).

export const EMPTY = 0;
export const CROSS = 1;
export const TICK = 2;
export const AUTO = 3;

/** The player's marks as a solver state. */
export const asState = (marks) => Int8Array.from(marks, (v) => (v === TICK ? YES : v === CROSS || v === AUTO ? NO : UNKNOWN));

/** The squares the player marked wrong (state indices). */
export function wrongMarks(p, marks, sol = solutionState(p)) {
  const out = [];
  for (let x = 0; x < marks.length; x++) {
    const v = marks[x];
    if (v === EMPTY) continue;
    if ((v === TICK ? YES : NO) !== sol[x]) out.push(x);
  }
  return out;
}

/** Solved: every ✓ of the solution is set and no other ✓ (the ✗ may be left open). */
export function isSolved(p, marks, sol = solutionState(p)) {
  for (let x = 0; x < marks.length; x++) {
    if ((sol[x] === YES) !== (marks[x] === TICK)) return false;
  }
  return true;
}

/**
 * The hint for the player's marks: a wrong mark first ({ why: 'wrong', x }), else the next step of
 * the chain from what is marked ({ why: 'step', step }), or null when nothing is left.
 */
export function nextHint(p, marks) {
  const sol = solutionState(p);
  const wrong = wrongMarks(p, marks, sol);
  if (wrong.length) {
    // a wrong ✓ first: it misleads the most
    const x = wrong.find((w) => marks[w] === TICK) ?? wrong[0];
    return { why: 'wrong', x };
  }
  const step = nextStep(p, asState(marks), { hard: true });
  return step ? { why: 'step', step } : null;
}

// ---------- words ----------

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const themeCat = (p, c) => themeById(p.theme).cats[p.cats[c].t];
const themeItem = (p, c, i) => themeCat(p, c).items[p.cats[c].items[i]];

/** The grid's labels: a category's name and an item's short name. */
export const catLabel = (p, c, lang) => themeCat(p, c).label[lang];
export const itemLabel = (p, c, i, lang) => themeItem(p, c, i).label[lang];
export const themeTitle = (p, lang) => themeById(p.theme)[lang].title;

/** The scene: one or two sentences, and the note on the order words when there is an order. */
export function intro(p, lang) {
  const th = themeById(p.theme);
  const t = th[lang];
  // every kind in the puzzle named once: "Ieder heeft een eigen beroep, huisdier en huiskleur."
  const kinds = [];
  const scenes = [];
  for (let c = 1; c < p.k; c++) {
    if (c === p.ord) continue;
    const tc = themeCat(p, c);
    if (th.scene?.[tc.id]) scenes.push(th.scene[tc.id][lang]);
    else kinds.push(tc.label.noun[lang]);
  }
  const list = kinds.length <= 1 ? kinds.join('') : `${kinds.slice(0, -1).join(', ')} ${lang === 'nl' ? 'en' : 'and'} ${kinds[kinds.length - 1]}`;
  const each = kinds.length ? (lang === 'nl' ? `Ieder heeft een eigen ${list}.` : `Each of them has a different ${list}.`) : '';
  const text = [t.intro(p.n, p.ord >= 0), ...scenes, each].filter(Boolean).join(' ');
  return { text, note: p.ord >= 0 ? t.note : '' };
}

const phr = (p, c, lang) => themeCat(p, c)[lang];
const subj = (p, [c, i], lang) => phr(p, c, lang).s(themeItem(p, c, i));
const obj = (p, [c, i], lang) => phr(p, c, lang).o(themeItem(p, c, i));
const isClause = (p, c, lang) => !!themeCat(p, c).clause?.[lang];
/** Subject and predicate joined: Dutch puts a comma after a clause ("Wie thee drinkt, heeft ..."). */
const join = (p, c, lang, s, pred) => `${s}${isClause(p, c, lang) ? ',' : ''} ${pred}`;

/**
 * "x is (not) y" as a sentence without its full stop, in lower case: the better subject first
 * (a name before a job, a job before a house number).
 */
export function statement(p, x, y, yes, lang) {
  let [a, b] = [x, y];
  if (themeCat(p, b[0]).rank < themeCat(p, a[0]).rank) [a, b] = [b, a];
  const pair = themeById(p.theme).pair?.[`${themeCat(p, a[0]).id}|${themeCat(p, b[0]).id}`];
  if (pair) return pair[lang](themeItem(p, ...a), themeItem(p, ...b), yes);
  const ph = phr(p, b[0], lang);
  const it = themeItem(p, ...b);
  return join(p, a[0], lang, subj(p, a, lang), yes ? ph.p(it) : ph.n(it));
}

/**
 * Two (or more) negative predicates of one subject in one go. Dutch leaves the verb out after the first and
 * the words they end on alike ("is niet om 9:00 en ook niet om 9:30 aan de beurt"); English keeps each whole.
 */
function negatives(preds, lang) {
  if (preds.length === 1) return preds[0];
  if (lang === 'en') return `${preds.slice(0, -1).join(', ')} and ${preds[preds.length - 1]}`;
  const rest = preds.slice(1).map((x) => x.replace(/^\S+ /, ''));
  // the words all of them end on, said once at the end
  const words = [preds[0], ...rest].map((x) => x.split(' '));
  let tail = 0;
  while (words.every((w) => w.length > tail + 2 && w[w.length - 1 - tail] === words[0][words[0].length - 1 - tail])) tail++;
  const cut = (w) => w.slice(0, w.length - tail).join(' ');
  const end = tail ? ` ${words[0].slice(-tail).join(' ')}` : '';
  const parts = [cut(words[0]), ...words.slice(1).map(cut)];
  return `${parts.slice(0, -1).join(', ')} en ook ${parts[parts.length - 1]}${end}`;
}

/** A clue as a sentence part: lower case, no full stop (a name keeps its capital). */
function clueRaw(p, cl, lang) {
  if (cl.t === 'is' || cl.t === 'not') return statement(p, cl.a, cl.b, cl.t === 'is', lang);
  if (cl.t === 'nor') {
    const ph = phr(p, cl.a[0], lang);
    const pred = ph.p(themeItem(p, ...cl.a));
    const [b1, b2] = cl.b[0] === p.ord && cl.b2[1] < cl.b[1] ? [cl.b2, cl.b] : [cl.b, cl.b2];
    // a name says it best as the subject: "Iris is niet de bakker en ook niet de visser"
    if (cl.a[0] === 0) {
      const pb = phr(p, cl.b[0], lang);
      return `${subj(p, cl.a, lang)} ${negatives([pb.n(themeItem(p, ...b1)), pb.n(themeItem(p, ...b2))], lang)}`;
    }
    return lang === 'nl' ? `noch ${subj(p, b1, lang)}, noch ${subj(p, b2, lang)} ${pred}` : `neither ${subj(p, b1, lang)} nor ${subj(p, b2, lang)} ${pred}`;
  }
  if (cl.t === 'or') {
    // an order's items low to high ("om 9:30 of 11:00", "in huis 2 of 4")
    const two = cl.b[0] === p.ord && cl.b2[1] < cl.b[1] ? [cl.b2, cl.b] : [cl.b, cl.b2];
    const alt = phr(p, cl.b[0], lang).alt(two.map((it) => themeItem(p, ...it)));
    return join(p, cl.a[0], lang, subj(p, cl.a, lang), alt);
  }
  const order = themeById(p.theme)[lang].order;
  // a comparison's subject: Dutch puts the comma after a clause here too
  const S = (it) => `${subj(p, it, lang)}${isClause(p, it[0], lang) ? ',' : ''}`;
  if (cl.t === 'adj' || cl.t === 'nadj') return order[cl.t](S(cl.a), obj(p, cl.b, lang));
  const fn = cl.t === 'lt' ? (cl.f ? order.gt : order.lt) : (cl.f ? order.gt1 : order.lt1);
  // f: the other way round, b after a
  return cl.f ? fn(S(cl.b), obj(p, cl.a, lang)) : fn(S(cl.a), obj(p, cl.b, lang));
}

/** A clue as its sentence. */
export const clueText = (p, cl, lang) => `${cap(clueRaw(p, cl, lang))}.`;

/** A square as the two things it joins: [c1, i], [c2, j]. */
export function cellItems(p, x) {
  const { c1, i, c2, j } = cellAt(p, x);
  return [[c1, i], [c2, j]];
}

/** What a mark on square x says, as a sentence without its full stop. */
export function markText(p, x, v, lang) {
  const [a, b] = cellItems(p, x);
  return statement(p, a, b, v === YES, lang);
}

const T = {
  nl: {
    clue: (n) => `Aanwijzing ${n}`, so: 'dus', and: 'en', more: (k) => ` (en nog ${k} ${k === 1 ? 'vakje' : 'vakjes'})`,
    elim: (s) => `${cap(s)}, dus de andere vakjes in die rij en kolom krijgen een ✗.`,
    last: (s, line) => `Dit is het enige vakje dat over is in de ${line === 'row' ? 'rij' : 'kolom'}: ${s}.`,
    none: (k, who) => (k === 2 ? `geen van beide ${who}` : `geen van die ${who}`),
    wrong: 'Dit vakje klopt niet; het is leeggemaakt.',
  },
  en: {
    clue: (n) => `Clue ${n}`, so: 'so', and: 'and', more: (k) => ` (and ${k} more ${k === 1 ? 'square' : 'squares'})`,
    elim: (s) => `${cap(s)}, so the other squares in that row and column are crossed out.`,
    last: (s, line) => `This is the only square left in its ${line === 'row' ? 'row' : 'column'}: ${s}.`,
    none: (k, who) => (k === 2 ? `neither of those ${who}` : `none of those ${who}`),
    wrong: 'This square was wrong; it has been cleared.',
  },
};

/** The explanation of a step, in a sentence or two. */
export function stepText(p, step, lang) {
  const t = T[lang];
  const first = step.marks[0];
  // what the step marks, a subject named once: "de zanger met de lelie zingt niet als eerste en ook niet als tweede"
  const said = (k = 3) => {
    const groups = [];
    for (const [x, v] of step.marks) {
      const [a, b] = cellItems(p, x);
      let [sj, pr] = [a, b];
      if (themeCat(p, b[0]).rank < themeCat(p, a[0]).rank) [sj, pr] = [b, a];
      const pairKey = `${themeCat(p, sj[0]).id}|${themeCat(p, pr[0]).id}`;
      const g = v === NO && !themeById(p.theme).pair?.[pairKey] && groups.find((q) => q.v === NO && q.sj[0] === sj[0] && q.sj[1] === sj[1] && q.cat === pr[0]);
      if (g) g.items.push(pr); else groups.push({ sj, cat: pr[0], v, items: [pr], x });
    }
    // single "no"s about one thing from several sides: turned round, that thing named once
    // ("de alt heet niet Lotte, niet Max en ook niet Noor")
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i];
      if (g.v !== NO || g.items.length !== 1 || g.merged) continue;
      const same = groups.filter((q, j) => j > i && q.v === NO && q.items.length === 1 && !q.merged
        && q.items[0][0] === g.items[0][0] && q.items[0][1] === g.items[0][1] && q.sj[0] === g.sj[0]);
      if (!same.length || themeById(p.theme).pair?.[`${themeCat(p, g.items[0][0]).id}|${themeCat(p, g.sj[0]).id}`]) continue;
      for (const q of same) q.merged = true;
      groups[i] = { sj: g.items[0], cat: g.sj[0], v: NO, items: [g.sj, ...same.map((q) => q.sj)], x: g.x };
    }
    for (let i = groups.length - 1; i >= 0; i--) if (groups[i].merged) groups.splice(i, 1);
    const parts = groups.slice(0, k).map((g) => (g.items.length === 1 ? markText(p, g.x, g.v, lang)
      : join(p, g.sj[0], lang, subj(p, g.sj, lang), negatives(g.items.map((it) => phr(p, g.cat, lang).n(themeItem(p, ...it))), lang))));
    const rest = groups.slice(k).reduce((sum, g) => sum + g.items.length, 0);
    return `${parts.join(` ${t.and} `)}${rest > 0 ? t.more(rest) : ''}`;
  };
  switch (step.kind) {
    case 'elim': return t.elim(markText(p, step.at, YES, lang));
    case 'clue': return `${t.clue(step.clue + 1)}: ${cap(markText(p, first[0], first[1], lang))}.`;
    case 'last': return t.last(markText(p, first[0], first[1], lang), step.line);
    case 'trans': {
      const [a, b, c] = step.via;
      const v = first[1];
      return `${cap(statement(p, a, b, true, lang))} ${t.and} ${statement(p, b, c, v === YES, lang)}, ${t.so} ${statement(p, a, c, v === YES, lang)}.`;
    }
    case 'or':
    case 'order':
      return `${t.clue(step.clue + 1)}: ${cap(clueRaw(p, p.clues[step.clue], lang))}, ${t.so} ${said()}.`;
    case 'sets': {
      const items = step.open.map((j) => themeItem(p, step.cb, j));
      const alt = phr(p, step.cb, lang).alt(items);
      const ph = phr(p, step.c[0], lang);
      const cIt = themeItem(p, ...step.c);
      // "neither of them" with the predicate of C's item ("... has the cat")
      const pred = ph.p(cIt);
      return `${cap(join(p, step.a[0], lang, subj(p, step.a, lang), alt))}; ${t.none(items.length, themeById(p.theme)[lang].people)} ${pred}, ${t.so} ${markText(p, first[0], first[1], lang)}.`;
    }
    default: return '';
  }
}

export const wrongText = (lang) => T[lang].wrong;
