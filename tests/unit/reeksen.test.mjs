// Reeksen (public/js/klassiek/reeksen.js): every series has exactly one right answer. The check here is written
// apart from the generator's own readings(): for numbers it tries every polynomial the terms allow (any degree up to
// n − 2, so a step, a step that grows, and so on), a factor (also a negative or broken one), each term p times the one
// before plus q, steps or factors in turn with a period of two or three, two interleaved series each a polynomial,
// a factor or one value, each term the sum (or the sum plus a constant, or the product, or the difference) of the two
// before, differences in a factor, factors that grow by a step, and cycles of two, three or four; for the arrow the
// same that make sense modulo eight; for the dots the number readings, dropping counts no figure can show. It keeps
// the readings that fit and demands one prediction, equal to the answer, with exactly one option matching it. Also:
// the levels (terms, options, rule kinds), fair options (no "pick the middle one"), the same seed the same series,
// every word in EN, nothing about a brain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  REEKS_LEVELS, SHOWN, OPTIONS_PER_LEVEL, MAX_NUMBER, makePuzzle, isAnswer, hintAttr, struckOption, steps, computation, apply, dotLayout,
} from '../../public/js/klassiek/reeksen.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';

const SEEDS = 3000;
const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const M = 8;
const m8 = (x) => ((x % M) + M) % M;
const same = (xs) => xs.every((x) => x === xs[0]);

/** The next value of a polynomial through `v`, for every degree d ≤ v.length − 2 that fits (differences). */
function polys(v) {
  const out = [];
  const rows = [v];
  while (rows.at(-1).length > 1) {
    const r = rows.at(-1);
    rows.push(r.slice(1).map((x, i) => x - r[i]));
  }
  // degree d fits when row d + 1 is all zero and has at least one entry
  for (let d = 0; d + 1 < rows.length; d++) {
    if (!rows[d + 1].every((x) => x === 0)) continue;
    let next = 0;
    for (let j = d; j >= 0; j--) next += rows[j].at(-1);
    out.push(next);
  }
  return out;
}

/** The next value of a geometric run (any rational ratio, no zeros), when it has a check. */
function geo(v) {
  if (v.length < 3 || v.includes(0)) return [];
  return v.slice(2).every((x, i) => x * v[i] === v[i + 1] * v[i + 1]) ? [(v.at(-1) * v.at(-1)) / v.at(-2)] : [];
}

/** Every op (add c, or multiply by a ratio) that fits all of `pairs` [from, to]; at least two pairs. */
function ops(pairs) {
  if (pairs.length < 2) return [];
  const out = [];
  if (same(pairs.map(([a, b]) => b - a))) out.push({ add: pairs[0][1] - pairs[0][0] });
  if (pairs.every(([a]) => a !== 0) && pairs.every(([a, b]) => b * pairs[0][0] === a * pairs[0][1])) out.push({ mul: [pairs[0][1], pairs[0][0]] });
  return out;
}
const run = (o, x) => (o.add !== undefined ? x + o.add : (x * o.mul[0]) / o.mul[1]);

/** The predictions of the number readings (unfiltered). */
function numberPredictions(v) {
  const n = v.length;
  const p = [...polys(v), ...geo(v)];
  // p · a[i − 1] + q
  if (n >= 4 && v[1] !== v[0]) {
    const pp = (v[2] - v[1]) / (v[1] - v[0]);
    const q = v[1] - pp * v[0];
    if (v.slice(1).every((x, i) => Math.abs(x - (pp * v[i] + q)) < 1e-9)) p.push(pp * v.at(-1) + q);
  }
  // ops in turn, period 2 and 3
  for (const per of [2, 3]) {
    const pairs = v.slice(1).map((x, i) => [v[i], x]);
    const cls = Array.from({ length: per }, (_, c) => pairs.filter((_, i) => i % per === c));
    const fit = cls.map(ops);
    if (fit.every((f) => f.length)) for (const o of fit[(n - 1) % per]) p.push(run(o, v.at(-1)));
  }
  // two interleaved series
  if (n >= 5) {
    const subs = [0, 1].map((c) => v.filter((_, i) => i % 2 === c));
    const pred = subs.map((s) => (s.length >= 3 ? [...polys(s), ...geo(s)] : s.length === 2 && s[0] === s[1] ? [s[0]] : []));
    if (pred[0].length && pred[1].length) p.push(...pred[n % 2]);
  }
  // from the two before
  if (n >= 4) {
    if (v.slice(2).every((x, i) => x === v[i] + v[i + 1])) p.push(v.at(-1) + v.at(-2));
    if (v.slice(2).every((x, i) => x === v[i] * v[i + 1])) p.push(v.at(-1) * v.at(-2));
    if (v.slice(2).every((x, i) => x === v[i + 1] - v[i])) p.push(v.at(-1) - v.at(-2));
  }
  if (n >= 5) {
    const c = v[2] - v[1] - v[0];
    if (v.slice(2).every((x, i) => x === v[i] + v[i + 1] + c)) p.push(v.at(-1) + v.at(-2) + c);
  }
  // differences in a factor; factors that step
  const d = v.slice(1).map((x, i) => x - v[i]);
  for (const g of geo(d)) p.push(v.at(-1) + g);
  if (n >= 4 && !v.includes(0)) {
    const r = v.slice(1).map((x, i) => x / v[i]);
    const rd = r.slice(1).map((x, i) => x - r[i]);
    if (rd.every((x) => Math.abs(x - rd[0]) < 1e-9)) p.push(v.at(-1) * (r.at(-1) + rd[0]));
  }
  // cycles
  for (const per of [2, 3, 4]) if (n >= 2 * per && v.every((x, i) => i < per || x === v[i - per])) p.push(v[n - per]);
  // three interleaved series, each a polynomial, a factor or one value
  if (n >= 6) {
    const subs = [0, 1, 2].map((c) => v.filter((_, i) => i % 3 === c));
    const pred = subs.map((s) => (s.length >= 3 ? [...polys(s), ...geo(s)] : s.length === 2 && s[0] === s[1] ? [s[0]] : []));
    if (pred.every((x) => x.length)) p.push(...pred[n % 3]);
  }
  // the same difference two, three or four places back
  for (const k of [2, 3, 4]) {
    const back = v.slice(k).map((x, i) => x - v[i]);
    if (back.length >= 2 && same(back)) p.push(v[n - k] + back[0]);
  }
  // primes: consecutive (also shifted by a constant), or every other prime
  for (const step of [1, 2]) {
    for (let j = 0; j + step * n < PRIMES.length; j++) {
      const c = v[0] - PRIMES[j];
      if (v.every((x, i) => x - c === PRIMES[j + step * i])) p.push(PRIMES[j + step * n] + c);
    }
  }
  // the digits: plus or minus the digit sum, plus the digit product, plus the last digit, times the digit sum
  const sum = (x) => String(Math.abs(x)).split('').reduce((a, b) => a + Number(b), 0);
  const prod = (x) => String(Math.abs(x)).split('').reduce((a, b) => a * Number(b), 1);
  for (const f of [(x) => x + sum(x), (x) => x - sum(x), (x) => x + prod(x), (x) => x + (Math.abs(x) % 10), (x) => x * sum(x)]) {
    if (n >= 3 && v.slice(1).every((x, i) => x === f(v[i]))) p.push(f(v.at(-1)));
  }
  return p;
}

const PRIMES = [];
for (let x = 2; PRIMES.length < 500; x++) if (PRIMES.every((q) => q * q > x || x % q)) PRIMES.push(x);

/** The predictions of the arrow readings, modulo eight. */
function arrowPredictions(v) {
  const n = v.length;
  const p = [];
  const d = v.slice(1).map((x, i) => m8(x - v[i]));
  if (n >= 2 && same(v)) p.push(v[0]);
  if (d.length >= 2 && same(d)) p.push(v.at(-1) + d[0]);
  // steps in turn, period 2 and 3 (each step seen twice)
  for (const per of [2, 3]) {
    const cls = Array.from({ length: per }, (_, c) => d.filter((_, i) => i % per === c));
    if (cls.every((c) => c.length >= 2 && same(c))) p.push(v.at(-1) + cls[(n - 1) % per][0]);
  }
  // the step grows by the same amount
  const dd = d.slice(1).map((x, i) => m8(x - d[i]));
  if (dd.length >= 2 && same(dd)) p.push(v.at(-1) + d.at(-1) + dd[0]);
  // two interleaved series, each one direction or a step
  if (n >= 5) {
    const subs = [0, 1].map((c) => v.filter((_, i) => i % 2 === c));
    const pred = subs.map((s) => {
      const sd = s.slice(1).map((x, i) => m8(x - s[i]));
      const out = [];
      if (s.length >= 2 && same(s)) out.push(s[0]);
      if (sd.length >= 2 && same(sd)) out.push(s.at(-1) + sd[0]);
      return out;
    });
    if (pred[0].length && pred[1].length) p.push(...pred[n % 2]);
  }
  for (const per of [2, 3, 4]) if (n >= 2 * per && v.every((x, i) => i < per || x === v[i - per])) p.push(v[n - per]);
  // three interleaved series, each one direction or a step
  if (n >= 6) {
    const subs = [0, 1, 2].map((c) => v.filter((_, i) => i % 3 === c));
    const pred = subs.map((s) => {
      const sd = s.slice(1).map((x, i) => m8(x - s[i]));
      const out = [];
      if (s.length >= 2 && same(s)) out.push(s[0]);
      if (sd.length >= 2 && same(sd)) out.push(s.at(-1) + sd[0]);
      return out;
    });
    if (pred.every((x) => x.length)) p.push(...pred[n % 3]);
  }
  // the same turn from two, three or four places back
  for (const k of [2, 3, 4]) {
    const back = v.slice(k).map((x, i) => m8(x - v[i]));
    if (back.length >= 2 && same(back)) p.push(v[n - k] + back[0]);
  }
  return new Set(p.map(m8));
}

/** The set of whole-number predictions for numbers, or counts 1–9 for dots. */
function predict(v, counts = false) {
  const out = new Set();
  for (const x of numberPredictions(v)) {
    if (!Number.isFinite(x) || Math.abs(x - Math.round(x)) > 1e-9) continue;
    const y = Math.round(x);
    if (counts && (y < 1 || y > 9)) continue;
    out.add(y);
  }
  return out;
}

const all = (level) => Array.from({ length: SEEDS }, (_, i) => makePuzzle(`t${i}`, level));
const PUZZLES = Object.fromEntries(REEKS_LEVELS.map((l) => [l, all(l)]));

test('reeksen: exactly one right answer at every level, by every reading of an independent checker', () => {
  for (const level of REEKS_LEVELS) {
    for (const p of PUZZLES[level]) {
      const tag = `${level} ${p.seed}: ${JSON.stringify(p.shown)}`;
      assert.equal(p.shown.length, SHOWN[level], tag);
      assert.equal(p.options.length, OPTIONS_PER_LEVEL[level], tag);
      if (p.kind === 'getal') {
        const pr = predict(p.shown);
        assert.deepEqual([...pr], [p.answer], `${tag}: predicted ${[...pr]}`);
        assert.equal(new Set(p.options).size, p.options.length, `${tag}: options twice`);
        assert.equal(p.options.filter((o) => o === p.answer).length, 1, tag);
        for (const o of p.options) if (o !== p.answer) assert.ok(!pr.has(o), `${tag}: ${o} predicted`);
        // readable: whole numbers from 0 to MAX_NUMBER in the series and the answer
        for (const x of [...p.shown, p.answer]) assert.ok(Number.isInteger(x) && x >= 0 && x <= MAX_NUMBER, `${tag}: ${x}`);
        for (const o of p.options) assert.ok(Number.isInteger(o) && o >= 0 && o <= MAX_NUMBER, `${tag}: option ${o}`);
        // a wrong option from the row only when the answer is in the row too (then exactly one)
        const fromRow = p.options.filter((o) => o !== p.answer && p.shown.includes(o)).length;
        assert.equal(fromRow, p.shown.includes(p.answer) ? 1 : 0, `${tag}: ${fromRow} wrong options from the row`);
        // never a trivial cycle of two numbers
        assert.ok(new Set(p.shown).size >= 3, `${tag}: two numbers taking turns`);
        assert.deepEqual(p.options, [...p.options].sort((a, b) => a - b), `${tag}: options in order`);
      } else {
        const dir = arrowPredictions(p.shown.map((f) => f.dir));
        const dots = predict(p.shown.map((f) => f.dots), true);
        assert.deepEqual([...dir], [p.answer.dir], `${tag}: arrow ${[...dir]}`);
        assert.deepEqual([...dots], [p.answer.dots], `${tag}: dots ${[...dots]}`);
        assert.equal(p.options.filter((o) => o.dir === p.answer.dir && o.dots === p.answer.dots).length, 1, tag);
        assert.equal(new Set(p.options.map((o) => `${o.dir}/${o.dots}`)).size, p.options.length, `${tag}: options twice`);
        for (const f of [...p.shown, ...p.options]) assert.ok(f.dir >= 0 && f.dir < 8 && f.dots >= 1 && f.dots <= 9, tag);
        // a ruled attribute changes among the shown figures
        for (const a of ['dir', 'dots']) if (p.rules[a].type !== 'const') assert.ok(new Set(p.shown.map((f) => f[a])).size >= 2, `${tag}: ${a}`);
      }
      assert.ok(isAnswer(p, p.options[p.answerIndex]), tag);
      assert.notEqual(struckOption(p), p.answerIndex, tag);
    }
  }
});

test('reeksen: the checker itself knows the classic traps', () => {
  // 1, 2, 4 could be doubling or a growing step; a fourth term settles it either way
  assert.deepEqual([...predict([1, 2, 4, 8])], [16]);
  assert.deepEqual([...predict([1, 2, 4, 7])], [11]);
  // 2, 4, 6, 8 with each the sum of the two before? no: 2 + 4 is 6 but 4 + 6 is not 8
  assert.deepEqual([...predict([2, 4, 6, 8])], [10]);
  // a cycle of two and steps in turn agree: 3, 7, 3, 7, 3 → 7
  assert.deepEqual([...predict([3, 7, 3, 7, 3])], [7]);
  // two interleaved steps: 1, 10, 3, 9, 5, 8 → 7
  assert.deepEqual([...predict([1, 10, 3, 9, 5, 8])], [7]);
  // the primes, also shifted; the digit sum (reviews, round 1)
  for (const x of [25, 29]) assert.ok(predict([7, 11, 13, 17, 19, 23]).has(x));
  assert.ok(predict([8, 12, 14, 18, 20]).has(24));
  assert.ok(predict([15, 21, 24, 30, 33, 39]).has(51));
  // a pattern of three on the arrow (review round 1: moeilijk envnmz9v, 5 1 3 2 1 3 7)
  assert.ok(arrowPredictions([5, 1, 3, 2, 1, 3, 7]).has(1));
  // the arrow turning a quarter and back is a cycle of two
  assert.deepEqual([...arrowPredictions([0, 2, 0, 2, 0])], [2]);
  // dots: a count of 0 is no answer
  assert.deepEqual([...predict([4, 3, 2, 1], true)], []);
});

test('reeksen: the levels: kinds of rule, numbers and figures, terms and options', () => {
  const want = {
    makkelijk: ['getal:step', 'figuur:dir'],
    normaal: ['getal:factor×', 'getal:factor:', 'getal:alt', 'getal:step', 'figuur:step+step', 'figuur:alt'],
    moeilijk: ['getal:weave', 'getal:alt', 'getal:grow', 'figuur:weave', 'figuur:alt'],
  };
  for (const level of REEKS_LEVELS) {
    const seen = new Set();
    let figures = 0;
    for (const p of PUZZLES[level]) {
      if (p.kind === 'getal') {
        seen.add(`getal:${p.rule.type}${p.rule.type === 'factor' ? p.rule.op.o : ''}`);
        if (level === 'makkelijk') assert.equal(p.rule.type, 'step');
        if (p.rule.type === 'alt' && level === 'moeilijk') assert.ok(p.rule.ops.some((o) => o.o === '×'), 'Moeilijk: mixed ops in turn');
        if (p.rule.type === 'weave') {
          const { a, b } = p.rule;
          assert.ok(!(a.type === b.type && (a.type === 'factor' || a.d === b.d)), `${p.seed}: two series of one rule`);
        }
      } else {
        figures++;
        const { dir, dots } = p.rules;
        if (level === 'makkelijk') {
          assert.ok((dir.type === 'const') !== (dots.type === 'const'), 'Makkelijk: one attribute changes');
          seen.add(dir.type === 'const' ? 'figuur:dots' : 'figuur:dir');
        } else {
          if (dir.type === 'step' && dots.type === 'step') seen.add('figuur:step+step');
          if (dir.type === 'alt' || dots.type === 'alt') seen.add('figuur:alt');
          if (dir.type === 'weave') seen.add('figuur:weave');
        }
      }
    }
    for (const k of want[level]) assert.ok(seen.has(k), `${level}: ${k} never drawn (${[...seen]})`);
    // about 40 % figures
    assert.ok(figures > SEEDS * 0.3 && figures < SEEDS * 0.5, `${level}: ${figures} figure series`);
  }
});

test('reeksen: fair options: the answer at every place and every rank, no attribute value most common', () => {
  for (const level of REEKS_LEVELS) {
    const k = OPTIONS_PER_LEVEL[level];
    const at = Array(k).fill(0);
    let numbers = 0;
    for (const p of PUZZLES[level]) {
      at[p.answerIndex]++;
      if (p.kind === 'getal') numbers++;
      else {
        // balanced: per attribute the answer's value is never the most common among the options
        for (const a of ['dir', 'dots']) {
          // (an attribute that never changes is the same in every option)
          if (new Set(p.options.map((o) => o[a])).size < 2) continue;
          const c = new Map();
          for (const o of p.options) c.set(o[a], (c.get(o[a]) ?? 0) + 1);
          const mine = c.get(p.answer[a]);
          const others = Math.max(0, ...[...c].filter(([v]) => v !== p.answer[a]).map(([, n]) => n));
          assert.ok(mine <= others, `${level} ${p.seed} ${a}: ${mine} vs ${others}`);
        }
      }
    }
    // numbers are sorted, so the place is the rank: both near uniform (within 40 %: the slip, always offered, lies
    // below the answer of a rising row, so rank 0 is rarer on Normaal; the tells below hold the rest)
    for (const [i, n] of at.entries()) assert.ok(n > (SEEDS / k) * 0.6 && n < (SEEDS / k) * 1.4, `${level}: answer at ${i} ${n} times`);
    assert.ok(numbers > SEEDS * 0.5);
  }
});

/**
 * Blind strategies (review round 1): ways to pick an option without finding the rule. Each returns the options it
 * would pick among (it picks one of them at random); its chance to win is then 1/|picks| when the answer is among them.
 */
const NUMBER_TELLS = {
  middle: (p) => {
    const k = p.options.length;
    return k % 2 ? [p.options[(k - 1) / 2]] : [p.options[k / 2 - 1], p.options[k / 2]];
  },
  smallest: (p) => [Math.min(...p.options)],
  largest: (p) => [Math.max(...p.options)],
  'closest neighbour': (p) => {
    const gap = (o) => Math.min(...p.options.filter((q) => q !== o).map((q) => Math.abs(q - o)));
    const best = Math.min(...p.options.map(gap));
    return p.options.filter((o) => gap(o) === best);
  },
  'most ±1 neighbours': (p) => {
    const nb = (o) => p.options.filter((q) => Math.abs(q - o) === 1).length;
    const best = Math.max(...p.options.map(nb));
    return p.options.filter((o) => nb(o) === best);
  },
  'parity of the row': (p) => {
    const par = p.shown[0] % 2;
    if (!p.shown.every((x) => x % 2 === par)) return p.options;
    const same = p.options.filter((o) => o % 2 === par);
    return same.length ? same : p.options;
  },
  'nearest the last term': (p) => {
    const l = p.shown.at(-1);
    const d = (o) => Math.abs(o - l);
    const best = Math.min(...p.options.map(d));
    return p.options.filter((o) => d(o) === best);
  },
  'nearest the way the row goes': (p) => {
    const l = p.shown.at(-1);
    const up = Math.sign(l - p.shown.at(-2));
    const ahead = p.options.filter((o) => Math.sign(o - l) === up);
    if (!ahead.length) return p.options;
    const best = Math.min(...ahead.map((o) => Math.abs(o - l)));
    return ahead.filter((o) => Math.abs(o - l) === best);
  },
  "the row's divisor": (p) => {
    const g = p.shown.reduce((a, b) => gcdOf(a, b), 0);
    const r = g >= 2 ? p.options.filter((o) => o % g === 0) : [];
    return r.length ? r : p.options;
  },
  'in the row': (p) => {
    const r = p.options.filter((o) => p.shown.includes(o));
    return r.length ? r : p.options;
  },
  'not in the row': (p) => {
    const r = p.options.filter((o) => !p.shown.includes(o));
    return r.length ? r : p.options;
  },
};
const FIGURE_TELLS = {
  'changes from the last, or stays': (p) => {
    const last = p.shown.at(-1);
    const fits = (o) => ['dir', 'dots'].every((a) => (new Set(p.shown.map((f) => f[a])).size > 1 ? o[a] !== last[a] : o[a] === last[a]));
    const r = p.options.filter(fits);
    return r.length ? r : p.options;
  },
  'nearest the last figure': (p) => {
    const last = p.shown.at(-1);
    const dist = (o) => Math.min(Math.abs(o.dir - last.dir), 8 - Math.abs(o.dir - last.dir)) + Math.abs(o.dots - last.dots);
    const best = Math.min(...p.options.map(dist));
    return p.options.filter((o) => dist(o) === best);
  },
  "the arrow in the row's class": (p) => {
    // the row's arrows only on the axes, or only on the diagonals (their turns share a divisor of 8)
    const m8 = (x) => ((x % 8) + 8) % 8;
    const d0 = p.shown[0].dir;
    const g = p.shown.reduce((x, f) => gcdOf(x, m8(f.dir - d0)), 8);
    const r = p.options.filter((o) => m8(o.dir - d0) % g === 0);
    return r.length ? r : p.options;
  },
  // the option at the k-th distance from the last figure (round 3: "the third distance" won 51 % on Makkelijk)
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((r) => [`at distance rank ${r + 1}`, (p) => {
    const last = p.shown.at(-1);
    const dist = (o) => Math.min(Math.abs(o.dir - last.dir), 8 - Math.abs(o.dir - last.dir)) + Math.abs(o.dots - last.dots);
    const levels = [...new Set(p.options.map(dist))].sort((x, y) => x - y);
    if (r >= levels.length) return p.options;
    return p.options.filter((o) => dist(o) === levels[r]);
  }])),
  'a value already in the row': (p) => {
    const seen = (o) => ['dir', 'dots'].filter((a) => p.shown.some((f) => f[a] === o[a])).length;
    const best = Math.max(...p.options.map(seen));
    return p.options.filter((o) => seen(o) === best);
  },
  'a value not yet in the row': (p) => {
    const unseen = (o) => ['dir', 'dots'].filter((a) => !p.shown.some((f) => f[a] === o[a])).length;
    const best = Math.max(...p.options.map(unseen));
    return p.options.filter((o) => unseen(o) === best);
  },
  'most common values': (p) => {
    const score = (o) => ['dir', 'dots'].reduce((t, a) => t + p.options.filter((q) => q[a] === o[a]).length, 0);
    const best = Math.max(...p.options.map(score));
    return p.options.filter((o) => score(o) === best);
  },
};
const gcdOf = (a, b) => (b ? gcdOf(b, a % b) : Math.abs(a));

/** The share of series a tell wins, playing each series once at random among its picks. */
function winRate(puzzles, tell) {
  let won = 0;
  for (const p of puzzles) {
    const picks = tell(p);
    if (picks.some((o) => isAnswer(p, o))) won += 1 / picks.length;
  }
  return won / puzzles.length;
}

test('reeksen: no blind strategy beats chance by more than 10 points (review rounds 1 and 2)', () => {
  for (const level of REEKS_LEVELS) {
    const k = OPTIONS_PER_LEVEL[level];
    for (const [kind, tells] of [['getal', NUMBER_TELLS], ['figuur', FIGURE_TELLS]]) {
      const ps = PUZZLES[level].filter((p) => p.kind === kind);
      for (const [name, tell] of Object.entries(tells)) {
        const r = winRate(ps, tell);
        assert.ok(r <= 1 / k + 0.1, `${level} ${kind}: "${name}" wins ${(100 * r).toFixed(1)} % (chance ${(100 / k).toFixed(1)} %)`);
      }
    }
  }
});

test('reeksen: the slip (the last step once more) is always a wrong option when it is wrong; the options keep the row\'s lattice', () => {
  for (const level of REEKS_LEVELS) {
    for (const p of PUZZLES[level]) {
      const last = p.shown.at(-1);
      if (p.kind === 'getal') {
        const slip = 2 * last - p.shown.at(-2);
        if (slip !== p.answer && slip >= 0 && slip <= MAX_NUMBER && !p.shown.includes(slip)) assert.ok(p.options.includes(slip), `${level} ${p.seed}: slip ${slip} not offered`);
        // where the row shares a divisor, an option is a multiple of it exactly when the answer is; where it shares a
        // parity, every option has the answer's
        const g = p.shown.reduce((a, b) => gcdOf(a, b), 0);
        // (the slip may break it: those tells then point at a wrong option)
        const others = p.options.filter((o) => o !== slip);
        if (g >= 2) for (const o of others) assert.equal(o % g === 0, p.answer % g === 0, `${level} ${p.seed}: ${o} and the divisor ${g}`);
        if (p.shown.every((x) => x % 2 === p.shown[0] % 2)) for (const o of others) assert.equal(o % 2, p.answer % 2, `${level} ${p.seed}: ${o} off the parity`);
        // room for a wrong number nearer the last term than the answer
        assert.ok(Math.abs(p.answer - last) >= 2, `${level} ${p.seed}: the answer next to the last term`);
      } else {
        const prev = p.shown.at(-2);
        for (const a of ['dir', 'dots']) {
          if (p.rules[a].type === 'const') continue;
          const slip = a === 'dir' ? (((2 * last.dir - prev.dir) % 8) + 8) % 8 : 2 * last.dots - prev.dots;
          if (slip === p.answer[a] || slip === last[a] || (a === 'dots' && (slip < 1 || slip > 9))) continue;
          assert.ok(p.options.some((o) => o[a] === slip), `${level} ${p.seed}: ${a} slip ${slip} not offered`);
        }
      }
    }
  }
});

test('reeksen: many different series on every level (review round 3: the free level repeated within ~17 plays)', () => {
  for (const level of REEKS_LEVELS) {
    const rows = new Set(PUZZLES[level].map((p) => JSON.stringify(p.shown)));
    assert.ok(rows.size >= 1000, `${level}: ${rows.size} different series in ${SEEDS}`);
  }
  const fig = new Set(PUZZLES.makkelijk.filter((p) => p.kind === 'figuur').map((p) => JSON.stringify(p.shown)));
  assert.ok(fig.size >= 200, `makkelijk: ${fig.size} different figure series`);
});

test('reeksen: the same seed the same series; another seed another', () => {
  for (const level of REEKS_LEVELS) {
    assert.deepEqual(makePuzzle('abc123', level), makePuzzle('abc123', level));
    const s = new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(makePuzzle(`d${i}`, level).shown)));
    assert.ok(s.size >= 38, `${level}: ${s.size} of 40`);
  }
});

test('reeksen: the hints and the explanation data', () => {
  for (const level of REEKS_LEVELS) {
    for (const p of PUZZLES[level].slice(0, 500)) {
      if (p.kind === 'getal') {
        assert.deepEqual(steps(p), p.shown.slice(1).map((x, i) => x - p.shown[i]));
        assert.equal(hintAttr(p), null);
        const c = computation(p);
        assert.equal(apply(c.op, c.from), p.answer, `${p.seed}: ${JSON.stringify(c)}`);
        assert.equal(c.from, p.shown[p.shown.length - c.back]);
      } else {
        assert.ok(['dir', 'dots'].includes(hintAttr(p)));
        assert.notEqual(p.rules[hintAttr(p)].type, 'const');
        assert.equal(steps(p), null);
      }
    }
  }
  for (let n = 1; n <= 9; n++) {
    const at = dotLayout(n);
    assert.equal(at.length, n);
    for (const [x, y] of at) assert.ok(x > 10 && x < 90 && y > 66 && y < 96);
  }
});

test('reeksen: the page, the words and the card', () => {
  const app = read('public/js/klassiek/reeksen-app.js');
  const keys = [...app.matchAll(/msg\('((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
  assert.ok(keys.length > 30);
  for (const key of keys) assert.ok(key in EN, `EN: ${key}`);
  assert.ok(HOWTO.reeksen.nl.length && HOWTO.reeksen.en.length);
  const cfg = JSON.parse(read('public/config.json'));
  assert.ok(['preview', 'on'].includes(cfg.platform.flags.reeksen));
  const html = read('public/klassiek/reeksen/index.html');
  assert.match(html, /<link rel="stylesheet" href="\/css\/kiss\.css">\n {2}<link rel="stylesheet" href="\/css\/reeksen\.css">/);
  assert.match(html, /id="timer"[^>]* hidden>/);
  assert.match(html, /id="clockBtn" data-icon="clock"/);
  assert.match(html, /id="progressBtn" data-icon="progress" aria-pressed="false"/);
  assert.match(html, /id="method">Reeksen aanvullen, zoals in het onderzoek naar regels in reeksen \(Simon en Kotovsky, 1963; Holzman, Pellegrino en Glaser, 1983\)\./);
  assert.match(app, /startPage\(\{ game: GAME, levels: REEKS_LEVELS, defaultLevel: 'makkelijk', flag: GAME, archive: false \}\)/);
  // the tally only when the player keeps progress
  assert.match(app, /progressSwitch\(/);
  assert.match(app, /if \(!progressOn\(\)\) return verdict;/);
  // nothing about a brain, an IQ or other players
  const text = `${html}\n${app}\n${read('public/js/klassiek/reeksen.js')}\n${Object.entries(EN).filter(([k]) => app.includes(`'${k}'`) || html.includes(k)).map(([, v]) => v).join('\n')}`;
  assert.doesNotMatch(text, /\bIQ\b|brein|brain|hersen|slimmer|smarter|percentiel|percentile/i);
  // calm: the answer's drop waits for motion to be welcome; every figure has an ink outline
  const css = read('public/css/reeksen.css');
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.rs-drop/);
  assert.match(css, /\.rs-arrow \{[^}]*stroke: var\(--z-ink\)/);
});

// a fixed seed gives a fixed series: a change to the generator that moves them must be meant
const code = (p) => (p.kind === 'getal'
  ? `${p.shown.join(',')} | ${p.options.join(',')} | ${p.answerIndex}`
  : `${p.shown.map((f) => `${f.dir}.${f.dots}`).join(',')} | ${p.options.map((f) => `${f.dir}.${f.dots}`).join(',')} | ${p.answerIndex}`);
const SNAPSHOT = {
   'makkelijk:snap1': '4.4,5.4,6.4,7.4,0.4 | 7.4,1.4,3.4,2.4 | 1',
   'makkelijk:snap2': '154,139,124,109,94 | 67,68,69,79 | 3',
   'makkelijk:snap3': '1.2,2.2,3.2,4.2,5.2 | 4.2,7.2,0.2,6.2 | 3',
   'normaal:snap1': '62,81,100,119,138,157 | 170,171,172,176 | 3',
   'normaal:snap2': '704,352,176,88,44,22 | 0,11,15,19 | 1',
   'normaal:snap3': '41,64,87,110,133,156 | 164,165,170,179 | 3',
   'moeilijk:snap1': '34,7,36,14,38,28,40 | 47,48,49,52,56,70 | 4',
   'moeilijk:snap2': '15,3,24,6,33,12,42 | 9,18,21,24,42,72 | 3',
   'moeilijk:snap3': '30,31,34,39,46,55,66 | 77,78,79,86,87,93 | 2',
};

test('reeksen: fixed seeds, fixed series (a regression snapshot)', () => {
  for (const level of REEKS_LEVELS) for (const seed of ['snap1', 'snap2', 'snap3']) {
    const got = code(makePuzzle(seed, level));
    assert.equal(got, SNAPSHOT[`${level}:${seed}`], `${level}:${seed}`);
  }
  assert.equal(Object.keys(SNAPSHOT).length, 9);
});
