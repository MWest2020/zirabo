// Woordraden: the marks (also with letters that occur twice), the keyboard's marks, the word of
// the day, and the lists built from Cortibo's own word lists.
import { alphabet } from '../../public/js/klassiek/letters.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { score, keyMarks, answerFor, WR_LEVELS, TRIES } from '../../public/js/klassiek/guess.js';
import { buildList, out, LANGS, LENGTHS } from '../../generator/woordraden.mjs';
import { addDays } from '../../public/js/klassiek/platform.js';

test('score: right place, elsewhere, absent; a double letter counts only as often as the word has it', () => {
  assert.deepEqual(score('BLOEM', 'BLOEM'), ['right', 'right', 'right', 'right', 'right']);
  assert.deepEqual(score('MELOB', 'BLOEM'), ['elsewhere', 'elsewhere', 'elsewhere', 'elsewhere', 'elsewhere']);
  assert.deepEqual(score('KAART', 'BLOEM'), ['absent', 'absent', 'absent', 'absent', 'absent']);
  // the answer has one A, in the right place: the guess's other A is absent
  assert.deepEqual(score('AAPJE', 'TAXRT'), ['absent', 'right', 'absent', 'absent', 'absent']);
  assert.deepEqual(score('OOOXX', 'BLOEM'), ['absent', 'absent', 'right', 'absent', 'absent']);
  // two Es in the answer, three in the guess: one right, one elsewhere, one absent
  assert.deepEqual(score('EEXXE', 'LEPEL'), ['elsewhere', 'right', 'absent', 'absent', 'absent']);
  // a right letter later in the word is served first: the earlier copies get only what is left
  assert.deepEqual(score('XEXXE', 'LXPXE'), ['elsewhere', 'absent', 'absent', 'right', 'right']);
});

test('keyMarks: the best mark a letter has had', () => {
  const k = keyMarks(['KAART', 'BOTER'], 'BLOEM');
  assert.equal(k.B, 'right');
  assert.equal(k.O, 'elsewhere');
  assert.equal(k.K, 'absent');
  assert.equal(keyMarks(['OXXXX', 'XXOXX'], 'XXOXX').O, 'right');
  // never down again: a right O stays right after a later guess with the O elsewhere or twice
  assert.equal(keyMarks(['XXOXX', 'OXXXX'], 'XXOXX').O, 'right');
  assert.equal(keyMarks(['OOXXX'], 'XOXXX').O, 'right', 'one O right, the other absent in the same guess');
});

test('answerFor: one word per day from the launch date, no word again before the list is used up; a seed picks a new one', () => {
  const answers = ['AAAA', 'BBBB', 'CCCC', 'DDDD'];
  const launch = '2026-12-05';
  const day = (d) => answerFor(answers, { kind: 'daily', date: d }, launch);
  assert.equal(day(launch), 'AAAA');
  assert.equal(day(addDays(launch, 1)), 'BBBB');
  assert.equal(day(addDays(launch, 4)), 'AAAA');
  assert.equal(day(addDays(launch, -1)), 'DDDD', 'before the launch still a word');
  assert.equal(answerFor(answers, { kind: 'extra', seed: 'abcd1234' }, launch), answerFor(answers, { kind: 'extra', seed: 'abcd1234' }, launch));
  assert.deepEqual(WR_LEVELS, ['4', '5', '6']);
  assert.equal(TRIES, 6);
});

for (const lang of LANGS) {
  for (const n of LENGTHS) {
    test(`${lang}-${n}: built from the own lists; every answer may be guessed; enough words`, () => {
      const file = JSON.parse(readFileSync(out(lang, n), 'utf8'));
      assert.deepEqual(file, buildList(lang, n), 'run node generator/woordraden.mjs');
      const allowed = new Set(file.allowed);
      assert.ok(file.answers.every((w) => allowed.has(w) && new RegExp(`^[${alphabet(lang).toUpperCase()}]{${n}}$`, 'u').test(w)));
      assert.equal(new Set(file.answers).size, file.answers.length);
      assert.ok(file.answers.length >= 500, `${file.answers.length} answers`);
      assert.ok(file.allowed.length > file.answers.length);
    });
  }
}

test('a month of daily words has no repeat', () => {
  const { answers } = JSON.parse(readFileSync(out('nl', 5), 'utf8'));
  const days = Array.from({ length: 31 }, (_, k) => answerFor(answers, { kind: 'daily', date: addDays('2026-12-20', k) }, '2026-12-05'));
  assert.equal(new Set(days).size, 31);
});
