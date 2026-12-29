// Reeksen (flag 'reeksen'; Mark, mail 29 Dec 2026, the second slice): a series of numbers or figures, what comes
// next? Our own rule generator (no item of any test): every series is made from one rule, and the page explains
// that rule afterwards.
//   numbers  'step'    the same step every time (+3, −2)
//            'factor'  the same factor every time (×2, ×3, or divided by 2)
//            'alt'     two steps in turn (+3 then −1; ×2 then +1)
//            'grow'    the step grows by the same amount every time (+1, +2, +3, …)
//            'weave'   two series interleaved: places 1, 3, 5 … one rule, places 2, 4, 6 … another
//   figures  an arrow (eight directions, an eighth turn apart) and 1–9 dots; each attribute either stays the
//            same or follows 'step', 'alt' or 'weave' (the arrow's turns counted modulo eight)
// Levels: Makkelijk a step (numbers) or one attribute stepping (figures), 5 terms shown, 4 options; Normaal a
// factor, two steps in turn or a bigger step, both attributes stepping or one alternating, 6 terms, 4 options;
// Moeilijk two interleaved series, mixed steps in turn, a growing step, 7 terms, 6 options.
//
// Exactly one right answer: readings() tries every listed reading of the shown terms (the same value; a step; a
// factor; two steps or factors in turn, also mixed; two interleaved series, each the same value, a step or a
// factor; any polynomial (a step that grows, and so on) shown by its differences; each term the sum of the two
// before; a cycle of two or three; differences that grow by a factor; three series interleaved; each term the one
// three places back plus the same amount; consecutive primes (also shifted); plus or minus the digit sum, plus the
// digit product; for the arrow the same that make sense, modulo eight). A
// reading only counts when the terms confirm it (at least one term more than it needs to be fixed). Every
// reading that fits must name the same next term, or the series is thrown away. tests/unit/reeksen.test.mjs
// checks the same with a checker of its own. Pure functions, no DOM.
import { makeRng } from './rng.js';

export const REEKS_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const REEKS_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
/** Terms shown before the question mark, per level. */
export const SHOWN = { makkelijk: 5, normaal: 6, moeilijk: 7 };
/** Options per level. */
export const OPTIONS_PER_LEVEL = { makkelijk: 4, normaal: 4, moeilijk: 6 };
/** The largest number a series shows or asks for. */
export const MAX_NUMBER = 999;
/** Dots on a figure: 1 to 9. */
export const DOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Directions of the arrow: 0 up, 1 up right, … 7 up left (an eighth turn with the clock each). */
export const DIRS = 8;

const mod8 = (x) => ((x % DIRS) + DIRS) % DIRS;

// ---------- making terms from a rule ----------

/** Applies one operation { o: '+' | '×' | ':', v } to x (':' divides; null when the result is no whole number). */
export function apply(op, x) {
  if (op.o === '+') return x + op.v;
  if (op.o === '×') return x * op.v;
  return x % op.v === 0 ? x / op.v : null;
}

/** The first `len` terms of `rule` (numbers, or one attribute of the figures; `mod` 8 for the arrow). */
export function terms(rule, len, mod = 0) {
  const out = [];
  const norm = (x) => (mod ? mod8(x) : x);
  if (rule.type === 'weave') {
    const a = terms(rule.a, Math.ceil(len / 2), mod);
    const b = terms(rule.b, Math.floor(len / 2), mod);
    for (let i = 0; i < len; i++) out.push(i % 2 ? b[(i - 1) / 2] : a[i / 2]);
    return out;
  }
  let x = rule.type === 'const' ? rule.value : rule.start;
  for (let i = 0; i < len; i++) {
    out.push(norm(x));
    if (rule.type === 'const' || i === len - 1) continue;
    if (rule.type === 'step') x += rule.d;
    else if (rule.type === 'factor') x = apply(rule.op, x);
    else if (rule.type === 'alt') x = apply(rule.ops[i % 2], x);
    else if (rule.type === 'grow') x += rule.d + rule.dd * i;
    if (x === null) return null;
  }
  return out;
}

// ---------- the readings (the generator's own check) ----------

const eqAll = (xs) => xs.every((x) => x === xs[0]);
const diffsOf = (v, mod) => v.slice(1).map((x, i) => (mod ? mod8(x - v[i]) : x - v[i]));

/** The ratio p/q of b to a when it is the same for every neighbour pair of `v` (no zeros), else null. */
function ratioOf(v) {
  if (v.length < 2 || v.some((x) => x === 0)) return null;
  const [p, q] = [v[1], v[0]];
  return v.slice(1).every((x, i) => x * q === v[i] * p) ? { p, q } : null;
}

/** The predictions of the one-rule readings of a short run `v` (const, step, factor) for its next term. */
function simple(v, mod) {
  const out = [];
  if (v.length >= 2 && eqAll(v)) out.push(v[0]);
  if (v.length >= 3) {
    const d = diffsOf(v, mod);
    if (eqAll(d)) out.push(mod ? mod8(v.at(-1) + d[0]) : v.at(-1) + d[0]);
    if (!mod) {
      const r = ratioOf(v);
      if (r) out.push((v.at(-1) * r.p) / r.q);
    }
  }
  return out;
}

/**
 * The next term of the polynomial through `v` (its k-th differences all the same, for the lowest k that fits and still
 * leaves a check), or null.
 */
function polyNext(v) {
  let row = v.slice();
  const table = [row];
  for (let k = 1; k < v.length; k++) {
    row = row.slice(1).map((x, i) => x - row[i]);
    table.push(row);
    if (row.length >= 2 && eqAll(row)) {
      let next = row[0];
      for (let j = k - 1; j >= 0; j--) next = table[j].at(-1) + next;
      return next;
    }
  }
  return null;
}

const PRIMES = (() => {
  const out = [];
  for (let x = 2; out.length < 400; x++) if (out.every((p) => p * p > x || x % p)) out.push(x);
  return out;
})();
/** The next term when the gaps of `v` are the gaps between consecutive primes (from any prime on). */
function primeNext(v) {
  const out = [];
  const d = diffsOf(v);
  if (d.length < 2) return out;
  for (let j = 0; j + d.length + 1 < PRIMES.length; j++) {
    if (d.every((x, i) => x === PRIMES[j + i + 1] - PRIMES[j + i])) out.push(v.at(-1) + PRIMES[j + d.length + 1] - PRIMES[j + d.length]);
  }
  return out;
}
const digits = (x) => String(Math.abs(x)).split('').map(Number);
/** The digit steps a series could follow: plus the digit sum, minus it, plus the digit product. */
const DIGIT_STEPS = [
  (x) => x + digits(x).reduce((a, b) => a + b, 0),
  (x) => x - digits(x).reduce((a, b) => a + b, 0),
  (x) => x + digits(x).reduce((a, b) => a * b, 1),
];

/** The ops that fit every step in `pairs` ([from, to] ...): an add of one amount, a factor of one ratio. */
function opsFor(pairs, mod) {
  const out = [];
  const d = pairs.map(([a, b]) => (mod ? mod8(b - a) : b - a));
  if (eqAll(d)) out.push((x) => (mod ? mod8(x + d[0]) : x + d[0]));
  if (!mod && pairs.every(([a]) => a !== 0)) {
    const [a0, b0] = pairs[0];
    if (pairs.every(([a, b]) => b * a0 === a * b0)) out.push((x) => (x * b0) / a0);
  }
  return out;
}

/**
 * Every next term the listed readings of `v` predict (a Set). `dom`: { mod: 8 } for the arrow, { lo, hi } for a
 * count (a prediction outside is dropped, no figure can show it), {} for numbers (a prediction that is no whole
 * number is dropped).
 */
export function readings(v, dom = {}) {
  const mod = dom.mod ?? 0;
  const n = v.length;
  const out = new Set();
  const add = (x) => {
    if (x === null || !Number.isFinite(x) || !Number.isInteger(x)) return;
    const y = mod ? mod8(x) : x;
    if (dom.lo !== undefined && (y < dom.lo || y > dom.hi)) return;
    out.add(y);
  };
  // the same value, a step, a factor
  for (const x of simple(v, mod)) add(x);
  // two steps (or factors, or one of each) in turn: each class of steps one op, confirmed twice
  if (n >= 5) {
    const steps = v.slice(1).map((x, i) => [v[i], x]);
    const cls = [0, 1].map((c) => steps.filter((_, i) => i % 2 === c));
    const ops = cls.map((c) => opsFor(c, mod));
    if (ops[0].length && ops[1].length) for (const f of ops[(n - 1) % 2]) add(f(v.at(-1)));
  }
  // two series interleaved (places 1, 3, 5 … and 2, 4, 6 …), each a value, a step or a factor of its own
  if (n >= 6) {
    const subs = [0, 1].map((c) => v.filter((_, i) => i % 2 === c));
    // (a sub-series of four or more may also be a polynomial: 7, 11, 23, 43 grows by 4, 12, 20)
    const preds = subs.map((s) => [...simple(s, mod), ...(!mod && s.length >= 4 && polyNext(s) !== null ? [polyNext(s)] : [])]);
    if (preds[0].length && preds[1].length) for (const x of preds[n % 2]) add(x);
  }
  // three series interleaved (places 1, 4, 7 …; 2, 5, 8 …; 3, 6, 9 …), each one value or a step
  if (n >= 6) {
    const subs = [0, 1, 2].map((c) => v.filter((_, i) => i % 3 === c));
    const preds = subs.map((s) => simple(s, mod));
    if (preds.every((p) => p.length)) for (const x of preds[n % 3]) add(x);
  }
  // each term the one three or four places back plus the same amount (a pattern of three or four steps that repeats)
  for (const k of [3, 4]) {
    if (n < k + 2) continue;
    const back = v.slice(k).map((x, i) => (mod ? mod8(x - v[i]) : x - v[i]));
    if (eqAll(back)) add(v[n - k] + back[0]);
  }
  if (!mod) {
    // consecutive primes, also shifted (each a prime plus the same amount): the gaps of the primes
    for (const x of primeNext(v)) add(x);
    // each term from the one before and its digits: plus or minus its digit sum, plus its digit product
    for (const f of DIGIT_STEPS) if (n >= 3 && v.slice(1).every((x, i) => x === f(v[i]))) add(f(v.at(-1)));
    // a polynomial: the k-th differences the same (a step that grows by the same amount, and so on)
    add(polyNext(v));
    // each the sum of the two before
    if (n >= 4 && v.slice(2).every((x, i) => x === v[i] + v[i + 1])) add(v.at(-1) + v.at(-2));
    // differences that grow by a factor (+1, +2, +4, …)
    const d = diffsOf(v);
    if (d.length >= 3) {
      const r = ratioOf(d);
      if (r) add(v.at(-1) + (d.at(-1) * r.p) / r.q);
    }
  } else if (n >= 4) {
    // the turn itself grows by the same amount every time
    const dd = diffsOf(diffsOf(v, mod), mod);
    if (eqAll(dd)) add(v.at(-1) + diffsOf(v, mod).at(-1) + dd[0]);
  }
  // a cycle of two or three, shown in full twice
  for (const p of [2, 3]) if (n >= 2 * p && v.every((x, i) => i < p || x === v[i - p])) add(v[n - p]);
  return out;
}

/** True when the readings of the shown terms name exactly `answer`. */
const unique = (shown, answer, dom) => {
  const r = readings(shown, dom);
  return r.size === 1 && r.has(answer);
};

// ---------- the rules per level ----------

const between = (rng, lo, hi) => lo + rng.int(hi - lo + 1);
const sign = (rng) => (rng.int(2) ? 1 : -1);

/** A number rule for the level, with its kind. */
function numberRule(rng, level, len) {
  const r = rng.int(100);
  if (level === 'makkelijk') {
    // steps of 3 to 12 and the round ones (15, 20, 25), from anywhere up to 99: many different rows on the free level
    // (steps of 1 and 2 leave no wrong number nearer the last term than the answer, so they are not drawn at all)
    const size = () => (rng.int(4) ? between(rng, 3, 12) : rng.pick([15, 20, 25]));
    if (r < 70) return { type: 'step', start: between(rng, 0, 99), d: size() };
    // (going down, the answer stays at 8 or more, so there is room for wrong numbers under it)
    const d = -size();
    return { type: 'step', start: -d * len + between(rng, 8, 99), d };
  }
  if (level === 'normaal') {
    if (r < 25) return { type: 'factor', start: between(rng, 1, 15), op: { o: '×', v: 2 } };
    if (r < 32) return { type: 'factor', start: between(rng, 1, 2), op: { o: '×', v: 3 } };
    if (r < 45) return { type: 'factor', start: rng.pick([1, 3, 5, 7, 9, 11, 13, 15]) * 2 ** len, op: { o: ':', v: 2 } };
    if (r < 80) {
      const a = between(rng, 2, 9);
      const b = rng.int(2) ? -between(rng, 1, a - 1) : between(rng, 1, 9);
      if (b === a) return null;
      const ops = rng.int(2) ? [{ o: '+', v: a }, { o: '+', v: b }] : [{ o: '+', v: b }, { o: '+', v: a }];
      return { type: 'alt', start: between(rng, 1, 30), ops };
    }
    const d = sign(rng) * between(rng, 11, 29);
    return { type: 'step', start: d > 0 ? between(rng, 10, 99) : -d * (len - 1) + between(rng, 0, 99), d };
  }
  // moeilijk
  if (r < 35) {
    const sub = () => (rng.int(4) === 0
      ? { type: 'factor', start: between(rng, 1, 9), op: { o: '×', v: 2 } }
      : { type: 'step', start: between(rng, 1, 40), d: sign(rng) * between(rng, 1, 9) });
    const a = sub();
    const b = sub();
    // two different rules (the same step twice is one rule in two phases)
    if (a.type === b.type && (a.type === 'factor' || a.d === b.d)) return null;
    return { type: 'weave', a, b };
  }
  if (r < 65) {
    const k = between(rng, 1, 5);
    const pairs = [
      [{ o: '×', v: 2 }, { o: '+', v: k }], [{ o: '×', v: 2 }, { o: '+', v: -k }],
      [{ o: '+', v: k }, { o: '×', v: 2 }], [{ o: '×', v: 3 }, { o: '+', v: -k }],
    ];
    return { type: 'alt', start: between(rng, 1, 6), ops: rng.pick(pairs) };
  }
  return { type: 'grow', start: between(rng, 1, 30), d: between(rng, 1, 4), dd: rng.pick([1, 1, 2]) };
}

/** An arrow rule: one turn of 1–3 eighths either way. */
const turn = (rng) => sign(rng) * between(rng, 1, 3);

/** The two figure rules (arrow, dots) for the level, or null to draw again. */
function figureRules(rng, level, len) {
  const dotsStep = () => {
    const d = rng.pick([1, -1]);
    return { type: 'step', start: d > 0 ? between(rng, 1, 9 - len) : between(rng, len + 1, 9), d };
  };
  const dotsConst = () => ({ type: 'const', value: between(rng, 1, 9) });
  const dirConst = () => ({ type: 'const', value: rng.int(DIRS) });
  const dirStep = () => ({ type: 'step', start: rng.int(DIRS), d: turn(rng) });
  const dirAlt = () => {
    const a = turn(rng);
    const b = turn(rng);
    if (a === b || mod8(a + b) === 0) return null;
    return { type: 'alt', start: rng.int(DIRS), ops: [{ o: '+', v: a }, { o: '+', v: b }] };
  };
  const dotsAlt = () => {
    // steps of two or three (a step of one would leave no wrong count nearer the last one than the answer)
    const [a, b] = rng.pick([[3, -2], [-3, 2], [2, -3], [-2, 3]]);
    return { type: 'alt', start: between(rng, 1, 9), ops: [{ o: '+', v: a }, { o: '+', v: b }] };
  };
  const r = rng.int(100);
  // Makkelijk: the arrow turns, the dots stay (a row of dots one more each time would leave the answer the nearest
  // and the only new count: guessed, not seen)
  // (an eighth or three eighths: a quarter turn keeps the arrow on the axes or the diagonals, and four options then
  // cannot all stay there without the last arrow)
  if (level === 'makkelijk') return { dir: { type: 'step', start: rng.int(DIRS), d: sign(rng) * rng.pick([1, 3]) }, dots: dotsConst() };
  if (level === 'normaal') {
    // with the dots stepping by one, the arrow turns a quarter or (more often) three eighths: else no wrong figure
    // could be nearer the last one than the answer (a quarter keeps the arrows on one class, which leaves few)
    if (r < 50) return { dir: { type: 'step', start: rng.int(DIRS), d: sign(rng) * rng.pick([2, 3, 3]) }, dots: dotsStep() };
    if (r < 80) return { dir: dirAlt(), dots: dotsConst() };
    return { dir: dirConst(), dots: dotsAlt() };
  }
  if (r < 55) {
    const a = rng.int(3) ? { type: 'step', start: rng.int(DIRS), d: turn(rng) } : dirConst();
    const b = { type: 'step', start: rng.int(DIRS), d: turn(rng) };
    const [x, y] = rng.int(2) ? [a, b] : [b, a];
    if ((x.d ?? 0) === (y.d ?? 0)) return null;
    return { dir: { type: 'weave', a: x, b: y }, dots: rng.int(2) ? dotsStep() : dotsConst() };
  }
  return { dir: dirAlt(), dots: dotsStep() };
}

// ---------- options ----------
// Fair options: no option may be found without the rule. A blind player sees the options, and perhaps the row; the
// ways such a player could pick ("tells": the smallest, the one nearest the last term, the one with a close
// neighbour, the one that shares the row's divisor, the figure whose arrow is new ...) are scored here, and among
// many random draws of wrong options the one is kept where the answer's place under every tell is nearest one target
// place, drawn evenly. So under each tell the answer comes first only by chance. The classic slip (the last step once
// more) is always one of the wrong options when it is wrong. tests/unit/reeksen.test.mjs plays the tells over
// thousands of series.

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/**
 * The answer's place among the options under one tell: how many wrong options the tell would rather pick (a tie
 * counts half). `score` gives each option a number, higher is picked first.
 */
function place(options, answer, score, same) {
  const sa = score(answer);
  let r = 0;
  for (const o of options) {
    if (same(o, answer)) continue;
    const so = score(o);
    if (so > sa) r += 1;
    else if (so === sa) r += 0.5;
  }
  return r;
}

/**
 * Picks k − 1 wrong options: `forced` first, the rest drawn from `pool` (`draw` makes one candidate set), so that
 * the answer's places under the `tells` lie as near as can be to one target place (drawn evenly, unless given).
 */
function balance(rng, k, answer, draw, tells, same, tries = 48, target = rng.int(k)) {
  let best = null;
  let bestCost = Infinity;
  for (let i = 0; i < tries; i++) {
    const opts = draw();
    if (!opts) continue;
    let cost = 0;
    for (const t of tells) cost += Math.abs(place(opts, answer, t(opts), same) - target);
    if (cost < bestCost) { best = opts; bestCost = cost; }
    if (cost === 0) break;
  }
  return best;
}

/** The number tells balanced here (the smallest is held by the answer's rank itself; divisor and parity by fitsRow). */
function numberTells(shown) {
  const last = shown.at(-1);
  const up = Math.sign(last - shown.at(-2));
  return [
    () => (x) => -Math.abs(x - last), // the one nearest the last term
    () => (x) => (Math.sign(x - last) === up ? -Math.abs(x - last) : -1e9), // the nearest the way the row goes
    (opts) => (x) => -Math.min(...opts.filter((y) => y !== x).map((y) => Math.abs(y - x))), // a close neighbour
    (opts) => (x) => opts.filter((y) => Math.abs(y - x) === 1).length, // most ±1 neighbours
  ];
}

/**
 * Which numbers may be options, so the row's own divisor and parity tell nothing: where all the row's numbers share a
 * divisor g ≥ 2, an option is a multiple of g exactly when the answer is; where they share a parity, every option has
 * the answer's parity. (Else "the one the row's divisor divides" or "the even one" would find the answer.)
 */
export function fitsRow(shown, answer) {
  const g = shown.reduce((x, y) => gcd(x, y), 0);
  const par = shown.every((x) => x % 2 === shown[0] % 2);
  return (x) => (g < 2 || (x % g === 0) === (answer % g === 0)) && (!par || x % 2 === answer % 2);
}

/**
 * The number options: the answer and k − 1 wrong numbers, sorted. The slip (the last step once more) is one of them
 * when it is wrong; where the answer repeats a term of the row, one wrong option is a term of the row too (else a
 * number of the row is never an option). The rest keep to fitsRow. The answer's rank is drawn evenly; the rest are
 * drawn near the answer and the last term (between the two, beyond the answer, a little behind the last term),
 * balanced over the tells.
 */
function numberOptions(rng, shown, answer, k) {
  const last = shown.at(-1);
  const on = fitsRow(shown, answer);
  const ok = (x) => Number.isInteger(x) && x >= 0 && x <= MAX_NUMBER && x !== answer && !shown.includes(x) && on(x);
  const forced = [];
  // the slip even off the divisor or the parity (then those tells point at it, a wrong option)
  const sl = last + (last - shown.at(-2));
  if (Number.isInteger(sl) && sl >= 0 && sl <= MAX_NUMBER && sl !== answer && !shown.includes(sl)) forced.push(sl);
  if (shown.includes(answer)) {
    const row = [...new Set(shown)].filter((x) => x !== answer && on(x));
    if (!row.length) return null;
    forced.push(rng.pick(row));
  }
  const D = Math.abs(answer - last);
  const w = Math.max(2 * (k + 2), D);
  const pool = [];
  for (let x = Math.max(0, Math.min(answer, last) - w); x <= Math.min(MAX_NUMBER, Math.max(answer, last) + w); x++) if (ok(x) && !forced.includes(x)) pool.push(x);
  const fb = forced.filter((x) => x < answer).length;
  const fa = forced.length - fb;
  const below = pool.filter((x) => x < answer);
  const above = pool.filter((x) => x > answer);
  const ranks = rng.shuffle([...Array(k).keys()]).filter((r) => r >= fb && k - 1 - r >= fa && below.length >= r - fb && above.length >= k - 1 - r - fa);
  if (!ranks.length) return null;
  const r = ranks[0];
  // on the last term's side of the answer the wrong numbers are nearer the last term than the answer where they can
  // be (between the two, or just behind the last term): then the answer's place by nearness follows its rank, and
  // both are even
  const near = (x) => Math.abs(x - last) < D;
  const take = (xs, m) => {
    const toward = Math.sign(last - answer);
    const lo = Math.min(last, answer);
    const hi = Math.max(last, answer);
    // between the last term and the answer first (on the way the row goes), then just behind the last term
    const between = xs.filter((x) => x > lo && x < hi);
    const pref = xs.filter((x) => !between.includes(x) && Math.sign(x - answer) === toward && near(x));
    const rest = xs.filter((x) => !between.includes(x) && !pref.includes(x));
    return [...rng.shuffle(between), ...rng.shuffle(pref), ...rng.shuffle(rest)].slice(0, m);
  };
  const draw = () => [answer, ...forced, ...take(below, r - fb), ...take(above, k - 1 - r - fa)];
  const opts = balance(rng, k, answer, draw, numberTells(shown).slice(2), (a, b) => a === b, 64, r);
  return opts ? opts.sort((x, y) => x - y) : null;
}

/** The figure tells: ways to pick a figure without the rule. */
function figureTells(shown) {
  const last = shown.at(-1);
  const dd = (x, y) => Math.min(mod8(x - y), mod8(y - x));
  const seen = (a, v) => shown.some((f) => f[a] === v);
  return [
    () => (f) => -(dd(f.dir, last.dir) + Math.abs(f.dots - last.dots)), // the nearest the last figure
    () => (f) => (seen('dir', f.dir) ? 0 : 1) + (seen('dots', f.dots) ? 0 : 1), // a value not yet in the row
  ];
}

/**
 * The figure options in a shuffled order. An attribute that stays the same is the same in every option. One that
 * changes takes, besides the answer's value, values it can take (never the last figure's, as the answer never has it
 * either); the last change once more is one of them when it is wrong (for the dots also the step overshot). With one
 * changing attribute its values make all the options; with two, a balanced design (2 x 2, or 3 x 2 for six), so the
 * most common value never gives the answer away. Balanced over the tells.
 */
function figureOptions(rng, rules, shown, answer, k) {
  const last = shown.at(-1);
  const prev = shown.at(-2);
  const changing = ['dir', 'dots'].filter((a) => rules[a].type !== 'const');
  const valid = (a, x) => (a === 'dir' ? true : x >= 1 && x <= 9);
  const norm = (a, x) => (a === 'dir' ? mod8(x) : x);
  const pools = {};
  const forced = {};
  // the row's arrows on the axes only, or the diagonals only (their turns share a divisor of 8): a wrong arrow is in
  // that class exactly when the answer is (else "the arrow that keeps to the row's class" would find it)
  const g = shown.reduce((x, f) => gcd(x, mod8(f.dir - shown[0].dir)), 8);
  const inClass = (x) => mod8(x - shown[0].dir) % g === 0;
  for (const a of changing) {
    const all = a === 'dir' ? [0, 1, 2, 3, 4, 5, 6, 7].filter((x) => inClass(x) === inClass(answer.dir)) : DOTS;
    pools[a] = all.filter((x) => x !== last[a] && x !== answer[a]);
    // the last change once more, and (dots) the step overshot
    const f = [norm(a, 2 * last[a] - prev[a])];
    if (a === 'dots') f.push(2 * answer.dots - last.dots);
    forced[a] = [...new Set(f.filter((x) => valid(a, x) && x !== answer[a] && x !== last[a] && (a !== 'dir' || inClass(x) === inClass(answer.dir))))];
  }
  const n = (a) => (changing.length === 1 ? k - 1 : a === 'dir' ? (k === 6 ? 2 : 1) : 1);
  const pick = (a) => {
    const m = n(a);
    const fs = rng.shuffle(forced[a]).slice(0, Math.min(m, rng.int(2) ? forced[a].length : 1));
    const rest = rng.shuffle(pools[a].filter((x) => !fs.includes(x))).slice(0, m - fs.length);
    return fs.length + rest.length === m ? [...fs, ...rest] : null;
  };
  if (changing.length === 1) {
    // one attribute: every set of wrong values is tried (at most 20), and the one kept whose answer sits at a distance
    // rank from the last figure's value (nearest, second, third ... a tie shared) nearest a target drawn evenly, and
    // then whose new values (not yet in the row) come nearest a second target: so "the nearest", "the one at the third
    // distance" and "the one not yet in the row" each find the answer by chance only
    const a = changing[0];
    const dist = (x) => (a === 'dir' ? Math.min(mod8(x - last[a]), mod8(last[a] - x)) : Math.abs(x - last[a]));
    const isNew = (x) => !shown.some((f) => f[a] === x);
    const fs = forced[a].slice(0, k - 1);
    const rest = pools[a].filter((x) => !fs.includes(x));
    const m = k - 1 - fs.length;
    if (rest.length < m) return null;
    const sets = [];
    const choose = (from, i, acc) => {
      if (acc.length === m) { sets.push([...fs, ...acc]); return; }
      for (let j = i; j < from.length; j++) choose(from, j + 1, [...acc, from[j]]);
    };
    choose(rest, 0, []);
    // each tell's chance to find the answer with these wrong values: the distance ranks (nearest, second ...), the
    // values not yet in the row, the values already in it; the set kept spreads them evenly (the sum of their squares
    // is least; a draw decides between equals)
    const da = dist(answer[a]);
    const wins = (ws) => {
      const opts = [answer[a], ...ws];
      const out = [];
      const levels = [...new Set(opts.map(dist))].sort((x, y) => x - y);
      for (const l of levels) {
        const at = opts.filter((x) => dist(x) === l);
        out.push(l === da ? 1 / at.length : 0);
      }
      for (const pickNew of [true, false]) {
        const picks = opts.filter((x) => isNew(x) === pickNew);
        out.push(picks.length && picks.includes(answer[a]) ? 1 / picks.length : picks.length ? 0 : 1 / opts.length);
      }
      return out;
    };
    let best = null;
    for (const ws of rng.shuffle(sets)) {
      const cost = wins(ws).reduce((t, w) => t + w * w, 0) + rng.int(1000) / 1e6;
      if (!best || cost < best.cost) best = { ws, cost };
    }
    return rng.shuffle([answer, ...best.ws.map((x) => ({ ...answer, [a]: x }))]);
  }
  const draw = () => {
    const wd = pick('dir');
    const wn = pick('dots');
    if (!wd || !wn) return null;
    const out = [];
    for (const dir of [answer.dir, ...wd]) for (const dots of [answer.dots, ...wn]) out.push({ dir, dots });
    return out;
  };
  const opts = balance(rng, k, answer, draw, figureTells(shown), (x, y) => x.dir === y.dir && x.dots === y.dots, 96);
  return opts ? rng.shuffle(opts) : null;
}

/**
 * True when one attribute gives the other away over the shown figures (every arrow pointing x has y dots) and that
 * link names other dots (or another arrow) at the question mark than the rules do.
 */
export function coupled(shown, answer) {
  for (const [a, b] of [['dir', 'dots'], ['dots', 'dir']]) {
    const link = new Map();
    let fn = true;
    for (const f of shown) {
      if (link.has(f[a]) && link.get(f[a]) !== f[b]) { fn = false; break; }
      link.set(f[a], f[b]);
    }
    if (fn && link.has(answer[a]) && link.get(answer[a]) !== answer[b]) return true;
  }
  return false;
}

// ---------- the puzzle ----------

const sameFig = (a, b) => a.dir === b.dir && a.dots === b.dots;

/**
 * The puzzle of `seed` at `level`: { kind: 'getal' | 'figuur', shown, answer, options, answerIndex, rule (numbers)
 * or rules { dir, dots } (figures) }.
 */
export function makePuzzle(seed, level = 'makkelijk') {
  const lv = REEKS_LEVELS.includes(level) ? level : 'makkelijk';
  const n = SHOWN[lv];
  const k = OPTIONS_PER_LEVEL[lv];
  const rng = makeRng(`reeksen:${lv}:${seed}`);
  const figure = rng.int(10) < 4;
  for (let attempt = 0; attempt < 800; attempt++) {
    if (!figure) {
      const rule = numberRule(rng, lv, n);
      if (!rule) continue;
      const t = terms(rule, n + 1);
      if (!t || t.some((x) => !Number.isInteger(x) || x < 0 || x > MAX_NUMBER)) continue;
      const shown = t.slice(0, n);
      const answer = t[n];
      // a series of two numbers that take turns is a trivial cycle, not the rule it was made from
      if (new Set(shown).size <= 2) continue;
      if (!unique(shown, answer)) continue;
      // room for a wrong number nearer the last term than the answer, among the numbers options may be (else the
      // answer would always be the nearest: steps of 1, or of the row's own divisor)
      const fits = fitsRow(shown, answer);
      const [a0, b0] = [Math.min(answer, shown[n - 1]), Math.max(answer, shown[n - 1])];
      let room = false;
      for (let x = a0 + 1; x < b0 && !room; x++) room = fits(x) && !shown.includes(x);
      if (!room) continue;
      const options = numberOptions(rng, shown, answer, k);
      if (!options || new Set(options).size !== k) continue;
      return { seed, level: lv, kind: 'getal', shown, answer, options, answerIndex: options.indexOf(answer), rule };
    }
    const rules = figureRules(rng, lv, n);
    if (!rules || !rules.dir || !rules.dots) continue;
    const dir = terms(rules.dir, n + 1, DIRS);
    const dots = terms(rules.dots, n + 1);
    if (!dots || dots.some((x) => x < 1 || x > 9)) continue;
    // a rule must be seen: a ruled attribute changes among the shown figures
    if (rules.dir.type !== 'const' && new Set(dir.slice(0, n)).size < 2) continue;
    if (rules.dots.type !== 'const' && new Set(dots.slice(0, n)).size < 2) continue;
    const figs = dir.map((d, i) => ({ dir: d, dots: dots[i] }));
    const shown = figs.slice(0, n);
    const answer = figs[n];
    if (!unique(dir.slice(0, n), answer.dir, { mod: DIRS })) continue;
    if (!unique(dots.slice(0, n), answer.dots, { lo: 1, hi: 9 })) continue;
    if (coupled(shown, answer)) continue;
    // a changing attribute is never the same as in the last figure (so "it must differ from the last one" is no tell)
    if (['dir', 'dots'].some((a) => rules[a].type !== 'const' && answer[a] === shown[n - 1][a])) continue;
    const options = figureOptions(rng, rules, shown, answer, k);
    if (!options || options.length !== k) continue;
    return { seed, level: lv, kind: 'figuur', shown, answer, options, answerIndex: options.findIndex((o) => sameFig(o, answer)), rules };
  }
  throw new Error(`reeksen: no series for ${seed} at ${lv}`);
}

/** Whether option `o` is the puzzle's answer. */
export const isAnswer = (p, o) => (p.kind === 'getal' ? o === p.answer : sameFig(o, p.answer));

/** The figure attribute the first hint names: a ruled one, picked by the seed. */
export function hintAttr(p) {
  if (p.kind === 'getal') return null;
  const ruled = ['dir', 'dots'].filter((a) => p.rules[a].type !== 'const');
  let h = 7;
  for (const ch of String(p.seed)) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return ruled[h % ruled.length];
}

/** The steps between the shown numbers (the first hint of a number series). */
export const steps = (p) => (p.kind === 'getal' ? diffsOf(p.shown) : null);

/** The wrong option the second hint strikes out: always the same one for a puzzle, never the answer. */
export function struckOption(p) {
  const wrong = p.options.map((_, i) => i).filter((i) => i !== p.answerIndex);
  let h = 0;
  for (const ch of String(p.seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return wrong[h % wrong.length];
}

/**
 * How the answer comes from the terms before it (numbers only): { from, op } with op { o, v }, so the page can
 * say "48 × 2 = 96". For two interleaved series `from` is the term two places back.
 */
export function computation(p) {
  if (p.kind !== 'getal') return null;
  const { rule, shown, answer } = p;
  const n = shown.length;
  if (rule.type === 'weave') {
    const sub = n % 2 ? rule.b : rule.a;
    const from = shown[n - 2];
    return { from, op: sub.type === 'factor' ? sub.op : { o: '+', v: answer - from }, answer, back: 2 };
  }
  const from = shown[n - 1];
  if (rule.type === 'factor') return { from, op: rule.op, answer, back: 1 };
  if (rule.type === 'alt') return { from, op: rule.ops[(n - 1) % 2], answer, back: 1 };
  return { from, op: { o: '+', v: answer - from }, answer, back: 1 };
}

/** An arrow's direction as an angle in degrees (0 up, with the clock). */
export const angle = (dir) => dir * 45;

/** The places of n dots in a figure of 100 x 100 (under the arrow, in one or two rows of up to five). */
export function dotLayout(n) {
  const top = Math.min(n, 5);
  const bottom = n - top;
  const row = (m, y) => Array.from({ length: m }, (_, i) => [50 + (i - (m - 1) / 2) * 15, y]);
  return bottom ? [...row(top, 76), ...row(bottom, 91)] : row(top, 83);
}
