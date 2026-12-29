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
  REEKS_LEVELS, SHOWN, OPTIONS_PER_LEVEL, MAX_NUMBER, makePuzzle, isAnswer, ruleCount, hintAttr, struckOption, steps, computation, apply, dotLayout,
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
  return p;
}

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
        for (const o of p.options) assert.ok(Number.isInteger(o) && o >= 0 && (o === p.answer || !p.shown.includes(o)), `${tag}: option ${o}`);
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
  // the arrow turning a quarter and back is a cycle of two
  assert.deepEqual([...arrowPredictions([0, 2, 0, 2, 0])], [2]);
  // dots: a count of 0 is no answer
  assert.deepEqual([...predict([4, 3, 2, 1], true)], []);
});

test('reeksen: the levels: kinds of rule, numbers and figures, terms and options', () => {
  const want = {
    makkelijk: ['getal:step', 'figuur:dir', 'figuur:dots'],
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
      assert.ok(ruleCount(p) >= 1);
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
          const c = new Map();
          for (const o of p.options) c.set(o[a], (c.get(o[a]) ?? 0) + 1);
          const mine = c.get(p.answer[a]);
          const others = Math.max(0, ...[...c].filter(([v]) => v !== p.answer[a]).map(([, n]) => n));
          assert.ok(mine <= others, `${level} ${p.seed} ${a}: ${mine} vs ${others}`);
        }
      }
    }
    // numbers are sorted, so the place is the rank: both near uniform
    for (const [i, n] of at.entries()) assert.ok(n > (SEEDS / k) * 0.7 && n < (SEEDS / k) * 1.3, `${level}: answer at ${i} ${n} times`);
    assert.ok(numbers > SEEDS * 0.5);
  }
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
   'makkelijk:snap1': '4.1,6.1,0.1,2.1,4.1 | 4.1,6.1,6.2,4.2 | 1',
   'makkelijk:snap2': '11,9,7,5,3 | 0,1,2,4 | 1',
   'makkelijk:snap3': '1.8,1.7,1.6,1.5,1.4 | 1.3,5.4,5.3,1.4 | 0',
   'normaal:snap1': '62,81,100,119,138,157 | 166,174,175,176 | 3',
   'normaal:snap2': '704,352,176,88,44,22 | 0,11,12,13 | 1',
   'normaal:snap3': '41,64,87,110,133,156 | 169,177,178,179 | 3',
   'moeilijk:snap1': '4,8,16,20,40,44,88 | 48,87,89,90,91,92 | 5',
   'moeilijk:snap2': '15,3,24,6,33,12,42 | 18,24,25,26,51,72 | 1',
   'moeilijk:snap3': '30,31,34,39,46,55,66 | 77,78,79,80,81,82 | 2',
};

test('reeksen: fixed seeds, fixed series (a regression snapshot)', () => {
  for (const level of REEKS_LEVELS) for (const seed of ['snap1', 'snap2', 'snap3']) {
    const got = code(makePuzzle(seed, level));
    assert.equal(got, SNAPSHOT[`${level}:${seed}`], `${level}:${seed}`);
  }
  assert.equal(Object.keys(SNAPSHOT).length, 9);
});
