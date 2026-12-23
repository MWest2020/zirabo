// Kluis (public/js/klassiek/kluis.js): the answers against an independent count, the codes per level
// and variant (seeded, in range, no repeat in 1×), the number of codes, the hint (always fits every
// answer so far, and a player who only takes hints cracks every code within ten rows), kept games.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeCode, score, fits, forEachCode, countFitting, hintGuess, replay, validGuess,
  KLUIS_LEVELS, KLUIS_LABELS, SYMBOLS, DEFAULT_VARIANT, ROWS, shapeOf,
} from '../../public/js/klassiek/kluis.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

/** The answer, worked out the long way: mark the exact places, then match every other guess symbol once. */
function slowScore(code, guess) {
  const c = code.slice();
  const g = guess.slice();
  let exact = 0;
  for (let i = 0; i < c.length; i++) if (c[i] === g[i]) { exact++; c[i] = -1; g[i] = -2; }
  let near = 0;
  for (let i = 0; i < g.length; i++) {
    if (g[i] < 0) continue;
    const j = c.indexOf(g[i]);
    if (j >= 0) { near++; c[j] = -1; }
  }
  return { exact, near };
}

const VARIANTS = ['u', 'd'];

test('score: a few by hand, and 20,000 random pairs against the long way', () => {
  assert.deepEqual(score([0, 1, 2, 3], [0, 1, 2, 3]), { exact: 4, near: 0 });
  assert.deepEqual(score([0, 1, 2, 3], [3, 2, 1, 0]), { exact: 0, near: 4 });
  assert.deepEqual(score([0, 0, 1, 1], [1, 0, 0, 2]), { exact: 1, near: 2 });
  assert.deepEqual(score([5, 5, 5, 5], [5, 1, 1, 1]), { exact: 1, near: 0 });
  assert.deepEqual(score([1, 2, 3, 4], [5, 5, 5, 5]), { exact: 0, near: 0 });
  const rng = makeRng('score');
  for (let k = 0; k < 20000; k++) {
    const len = 4 + rng.int(3);
    const syms = len + 2;
    const code = Array.from({ length: len }, () => rng.int(syms));
    const guess = Array.from({ length: len }, () => rng.int(syms));
    assert.deepEqual(score(code, guess), slowScore(code, guess));
    // the answer does not depend on which of the two is the code
    assert.deepEqual(score(guess, code), score(code, guess));
  }
});

test('levels: 4 of 6 free first, 5 of 7, 6 of 8; repeats by default only at 6 of 8', () => {
  assert.deepEqual(KLUIS_LEVELS, ['4', '5', '6']);
  assert.deepEqual(KLUIS_LEVELS.map((l) => [shapeOf(l).len, shapeOf(l).syms]), [[4, 6], [5, 7], [6, 8]]);
  assert.deepEqual(KLUIS_LEVELS.map((l) => DEFAULT_VARIANT[l]), ['u', 'u', 'd']);
  assert.equal(Object.keys(KLUIS_LABELS).length, 3);
  assert.equal(SYMBOLS.length, 8);
  assert.equal(new Set(SYMBOLS.map((s) => s.id)).size, 8);
  assert.equal(ROWS, 10);
});

test('the codes: seeded, the right length, in range; 1× never repeats a symbol, 2× sometimes does', () => {
  for (const level of KLUIS_LEVELS) {
    const { len, syms } = shapeOf(level);
    for (const v of VARIANTS) {
      let repeats = 0;
      const seen = new Set();
      for (let k = 0; k < 500; k++) {
        const seed = `s${k}`;
        const code = makeCode(seed, level, v);
        assert.deepEqual(makeCode(seed, level, v), code, 'same seed, same code');
        assert.equal(code.length, len);
        assert.ok(code.every((s) => Number.isInteger(s) && s >= 0 && s < syms));
        assert.ok(validGuess(code, level, v));
        if (new Set(code).size < len) repeats++;
        seen.add(code.join(''));
      }
      if (v === 'u') assert.equal(repeats, 0, `${level} 1×`);
      else assert.ok(repeats > 100, `${level} 2×: ${repeats} of 500 with a repeat`);
      // (4 of 6 without repeats has only 360 codes: 500 draws find about 270 of them)
      assert.ok(seen.size > (level === '4' && v === 'u' ? 220 : 300), `${level} ${v}: ${seen.size} different codes in 500`);
    }
    // the variant makes another code from the same seed
    assert.ok([...Array(50).keys()].some((k) => makeCode(`v${k}`, level, 'u').join() !== makeCode(`v${k}`, level, 'd').join()));
  }
  // every symbol turns up in every place (no bias against the last symbols)
  for (const level of KLUIS_LEVELS) {
    const { len, syms } = shapeOf(level);
    const count = Array.from({ length: len }, () => new Array(syms).fill(0));
    for (let k = 0; k < 2000; k++) makeCode(`b${k}`, level, 'u').forEach((s, i) => { count[i][s]++; });
    for (const row of count) for (const c of row) assert.ok(c > 2000 / syms / 2, `${level}: a symbol seldom in a place (${c})`);
  }
});

test('every code of a level and variant, once each', () => {
  const want = { '4u': 360, '4d': 1296, '5u': 2520, '5d': 16807, '6u': 20160, '6d': 262144 };
  for (const level of KLUIS_LEVELS) {
    for (const v of VARIANTS) {
      let n = 0;
      const seen = new Set();
      forEachCode(level, v, (c) => { n++; if (n <= 3000) seen.add(c.join()); assert.ok(validGuess(c, level, v)); });
      assert.equal(n, want[level + v], `${level}${v}`);
      assert.equal(seen.size, Math.min(n, 3000));
    }
  }
  assert.equal(countFitting('4', 'u', []), 360);
});

test('validGuess and replay: a kept game is checked against the code, a tampered one cut off', () => {
  assert.ok(!validGuess([0, 0, 1, 2], '4', 'u'));
  assert.ok(validGuess([0, 0, 1, 2], '4', 'd'));
  assert.ok(!validGuess([0, 1, 2], '4', 'u'));
  assert.ok(!validGuess([0, 1, 2, 6], '4', 'u'));
  assert.ok(!validGuess([0, 1, 2, 1.5], '4', 'd'));
  assert.ok(!validGuess('0123', '4', 'u'));
  const code = makeCode('replay', '4', 'u');
  const rows = replay(code, '4', 'u', [[0, 1, 2, 3], [3, 2, 1, 0], [0, 0, 1, 1], [1, 2, 3, 4]]);
  assert.equal(rows.length, 2, 'a repeat in 1× stops the replay');
  assert.deepEqual(rows[0], { guess: [0, 1, 2, 3], ...score(code, [0, 1, 2, 3]) });
  assert.deepEqual(replay(code, '4', 'u', 'nonsense'), []);
  // nothing after the code was cracked, never more than ten rows
  assert.equal(replay(code, '4', 'u', [code, [0, 1, 2, 3]]).length, 1);
  assert.equal(replay(code, '4', 'd', Array.from({ length: 14 }, () => [5, 5, 5, 5])).length, ROWS);
});

test('the hint: always a row that fits every answer so far, keeps what the player laid where it can', () => {
  for (const level of KLUIS_LEVELS) {
    for (const v of VARIANTS) {
      const code = makeCode(`h-${level}`, level, v);
      const rows = [];
      const rng = makeRng(`h-${level}${v}`);
      // two random guesses first, then hints
      for (let k = 0; k < 2; k++) {
        let g;
        do g = Array.from({ length: code.length }, () => rng.int(shapeOf(level).syms)); while (!validGuess(g, level, v));
        rows.push({ guess: g, ...score(code, g) });
      }
      const g = hintGuess(level, v, rows, [], 'x');
      assert.ok(validGuess(g, level, v));
      assert.ok(fits(g, rows), `${level}${v}: the hint fits`);
      assert.deepEqual(hintGuess(level, v, rows, [], 'x'), g, 'the same hint in every browser');
      // a laid symbol that fits stays where it is
      const laid = new Array(code.length).fill(-1);
      laid[0] = g[0];
      assert.equal(hintGuess(level, v, rows, laid, 'y')[0], g[0]);
    }
  }
});

test('hints alone crack every code within ten rows (300, 150 and 80 seeds a level, 20 at 6 of 8 with repeats; stats)', () => {
  const stats = [];
  for (const level of KLUIS_LEVELS) {
    for (const v of VARIANTS) {
      const seeds = { 4: 300, 5: 150, 6: v === 'd' ? 20 : 80 }[level];
      let total = 0;
      let worst = 0;
      let slowest = 0;
      for (let k = 0; k < seeds; k++) {
        const code = makeCode(`all${k}`, level, v);
        const rows = [];
        while (rows.length < ROWS) {
          const t = performance.now();
          const g = hintGuess(level, v, rows, [], `all${k}`);
          slowest = Math.max(slowest, performance.now() - t);
          assert.ok(fits(code, rows), 'the code itself always fits');
          const s = score(code, g);
          rows.push({ guess: g, ...s });
          if (s.exact === code.length) break;
        }
        assert.equal(rows[rows.length - 1].exact, code.length, `${level}${v} seed ${k}: not cracked in ${ROWS}`);
        total += rows.length;
        worst = Math.max(worst, rows.length);
      }
      stats.push(`${level}${v}: mean ${(total / seeds).toFixed(2)} rows, worst ${worst}, slowest hint ${slowest.toFixed(0)} ms`);
      assert.ok(slowest < 600, `${level}${v}: a hint took ${slowest.toFixed(0)} ms`);
    }
  }
  console.log(stats.join('\n'));
});
