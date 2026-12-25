// Kluis (public/js/klassiek/kluis.js): the answers against an independent count, the codes per level
// and variant (seeded, in range, no repeat in 1×), the number of codes, the hint (always fits every
// answer so far, and a player who only takes hints cracks every code within the level's rows), kept games.
// Since 24 Dec 2026 a mark per place (Mark: a count of dots not tied to a place was "erg verwarrend").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeCode, score, fits, forEachCode, countFitting, hintGuess, replay, rowsFor, OLD_ROWS, validGuess,
  KLUIS_LEVELS, KLUIS_LABELS, SYMBOLS, DEFAULT_VARIANT, ROWS, KLUIS_ROWS, rowsOf, shapeOf, HIT, NEAR, MISS,
} from '../../public/js/klassiek/kluis.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

/** The answer, worked out the long way: mark the exact places, then, left to right, take each other guess
 * symbol out of what is left of the code once. */
function slowScore(code, guess) {
  const c = code.slice();
  const marks = guess.map(() => MISS);
  for (let i = 0; i < c.length; i++) if (c[i] === guess[i]) { marks[i] = HIT; c[i] = -1; }
  for (let i = 0; i < guess.length; i++) {
    if (marks[i] === HIT) continue;
    const j = c.findIndex((x, k) => x === guess[i] && marks[k] !== HIT);
    if (j >= 0) { marks[i] = NEAR; c[j] = -1; }
  }
  return { marks, exact: marks.filter((m) => m === HIT).length, near: marks.filter((m) => m === NEAR).length };
}

const VARIANTS = ['u', 'd'];

test('score: a mark per place, a few by hand, and 20,000 random pairs against the long way', () => {
  assert.deepEqual(score([0, 1, 2, 3], [0, 1, 2, 3]), { marks: [2, 2, 2, 2], exact: 4, near: 0 });
  assert.deepEqual(score([0, 1, 2, 3], [3, 2, 1, 0]), { marks: [1, 1, 1, 1], exact: 0, near: 4 });
  assert.deepEqual(score([0, 0, 1, 1], [1, 0, 0, 2]), { marks: [1, 2, 1, 0], exact: 1, near: 2 });
  assert.deepEqual(score([5, 5, 5, 5], [5, 1, 1, 1]), { marks: [2, 0, 0, 0], exact: 1, near: 0 });
  assert.deepEqual(score([1, 2, 3, 4], [5, 5, 5, 5]), { marks: [0, 0, 0, 0], exact: 0, near: 0 });
  // Mark's case (24 Dec 2026): the dot belongs to its own place, not to the first one
  assert.deepEqual(score([3, 1, 4, 0], [0, 1, 2, 5]).marks, [NEAR, HIT, MISS, MISS]);
  // a symbol laid twice, held once: the right place first, then nothing
  assert.deepEqual(score([1, 2, 3, 4], [2, 2, 5, 5]).marks, [MISS, HIT, MISS, MISS]);
  assert.deepEqual(score([2, 1, 3, 4], [5, 2, 2, 5]).marks, [MISS, NEAR, MISS, MISS]);
  const rng = makeRng('score');
  for (let k = 0; k < 20000; k++) {
    const len = 4 + rng.int(3);
    const syms = len + 2;
    const code = Array.from({ length: len }, () => rng.int(syms));
    const guess = Array.from({ length: len }, () => rng.int(syms));
    const s = score(code, guess);
    assert.deepEqual(s, slowScore(code, guess));
    // the counts do not depend on which of the two is the code
    const t = score(guess, code);
    assert.deepEqual([t.exact, t.near], [s.exact, s.near]);
  }
});

test('levels: 4 of 6 free first, 5 of 7, 6 of 8; repeats by default only at 6 of 8', () => {
  assert.deepEqual(KLUIS_LEVELS, ['4', '5', '6']);
  assert.deepEqual(KLUIS_LEVELS.map((l) => [shapeOf(l).len, shapeOf(l).syms]), [[4, 6], [5, 7], [6, 8]]);
  assert.deepEqual(KLUIS_LEVELS.map((l) => DEFAULT_VARIANT[l]), ['u', 'u', 'd']);
  assert.equal(Object.keys(KLUIS_LABELS).length, 3);
  assert.equal(SYMBOLS.length, 8);
  assert.equal(new Set(SYMBOLS.map((s) => s.id)).size, 8);
  // rows per level (a mark per place tells more than a count): see the hint stats below
  assert.deepEqual(KLUIS_ROWS, { 4: 7, 5: 8, 6: 8 });
  assert.equal(ROWS, Math.max(...Object.values(KLUIS_ROWS)));
  assert.deepEqual(KLUIS_LEVELS.map(rowsOf), [7, 8, 8]);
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
  // nothing after the code was cracked, never more than the level's rows
  assert.equal(replay(code, '4', 'u', [code, [0, 1, 2, 3]]).length, 1);
  assert.equal(replay(code, '4', 'd', Array.from({ length: 14 }, () => [5, 5, 5, 5])).length, rowsOf('4'));
  assert.equal(replay(makeCode('replay', '6', 'd'), '6', 'd', Array.from({ length: 14 }, () => [7, 7, 7, 7, 7, 7])).length, rowsOf('6'));
});

test('a game kept before #101 (ten rows a level) keeps its rows: cracked in row 9 stays cracked', () => {
  const code = makeCode('old101', '4', 'u');
  const wrong = [0, 1, 2, 3, 4, 5].filter((s) => !code.includes(s)).concat(code).slice(0, 4);
  const guesses = [...Array.from({ length: 8 }, () => wrong), code];
  assert.equal(rowsFor('4', guesses), OLD_ROWS);
  const rows = replay(code, '4', 'u', guesses, rowsFor('4', guesses));
  assert.equal(rows.length, 9);
  assert.equal(rows[8].exact, 4, 'still cracked');
  // a game kept since #101 never has more guesses than the level's rows: the level's rows
  assert.equal(rowsFor('4', guesses.slice(0, rowsOf('4'))), rowsOf('4'));
  assert.equal(rowsFor('6', undefined), rowsOf('6'));
  // never more than the old ten
  assert.equal(replay(code, '4', 'u', Array.from({ length: 14 }, () => wrong), rowsFor('4', Array(14))).length, OLD_ROWS);
});

test('the hint picks among every tie: the first hint at 6 of 8 with repeats does not always start with the same symbols', () => {
  const firsts = new Set();
  for (let k = 0; k < 12; k++) firsts.add(hintGuess('6', 'd', [], [], `tie${k}`).slice(0, 2).join());
  assert.ok(firsts.size >= 6, `first hints start with only ${[...firsts].join(' / ')}`);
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

test('hints alone crack every code within the level\'s rows (300, 150 and 80 seeds a level, 20 at 6 of 8 with repeats; stats)', () => {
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
        while (rows.length < rowsOf(level)) {
          const t = performance.now();
          const g = hintGuess(level, v, rows, [], `all${k}`);
          slowest = Math.max(slowest, performance.now() - t);
          assert.ok(fits(code, rows), 'the code itself always fits');
          const s = score(code, g);
          rows.push({ guess: g, ...s });
          if (s.exact === code.length) break;
        }
        assert.equal(rows[rows.length - 1].exact, code.length, `${level}${v} seed ${k}: not cracked in ${rowsOf(level)}`);
        total += rows.length;
        worst = Math.max(worst, rows.length);
      }
      stats.push(`${level}${v}: mean ${(total / seeds).toFixed(2)} rows, worst ${worst} of ${rowsOf(level)}, slowest hint ${slowest.toFixed(0)} ms`);
      assert.ok(slowest < 600, `${level}${v}: a hint took ${slowest.toFixed(0)} ms`);
    }
  }
  console.log(stats.join('\n'));
});
