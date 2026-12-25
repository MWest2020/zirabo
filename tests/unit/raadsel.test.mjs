// Raadsel (public/js/klassiek/raadsel.js, raadsel-data.js): at least 60 riddles of our own (70 since Mark's
// mail of 25 Dec 2026, each with a twist), each whole in Dutch and English with the same answer and the same
// number of sentences, four kinds over three levels, short enough for a phone; the pick: a date rotates through a level, a new riddle skips the
// ones seen until the list is through, the same seed gives the same riddle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAADSELS } from '../../public/js/klassiek/raadsel-data.js';
import { RAADSEL_LEVELS, KIND, pool, pickRiddle, byId, isRight } from '../../public/js/klassiek/raadsel.js';

const words = (s) => s.trim().split(/\s+/).length;

test('raadsel: at least 60 riddles, ids in order, every kind at every level', () => {
  assert.ok(RAADSELS.length >= 60, `${RAADSELS.length}`);
  RAADSELS.forEach((r, i) => assert.equal(r.id, `r${String(i + 1).padStart(3, '0')}`));
  for (const kind of Object.keys(KIND)) {
    for (const level of [1, 2, 3]) assert.ok(RAADSELS.filter((r) => r.kind === kind && r.level === level).length >= 5, `${kind} ${level}`);
  }
});

test('raadsel: every riddle whole in both languages, the same answer, short enough for a phone', () => {
  const answers = [0, 0, 0, 0];
  for (const r of RAADSELS) {
    assert.ok(Object.keys(KIND).includes(r.kind), r.id);
    assert.equal(r.nl.answer, r.en.answer, `${r.id}: answer`);
    assert.equal(r.nl.story.length, r.en.story.length, `${r.id}: sentences`);
    answers[r.nl.answer]++;
    for (const lang of ['nl', 'en']) {
      const t = r[lang];
      assert.ok(t.story.length >= 3 && t.story.length <= 6, `${r.id} ${lang}: story length`);
      assert.ok(Number.isInteger(r.key) && r.key >= 0 && r.key < t.story.length, `${r.id}: key`);
      assert.equal(t.options.length, 4, `${r.id} ${lang}: four options`);
      assert.equal(new Set(t.options).size, 4, `${r.id} ${lang}: options differ`);
      assert.ok(t.answer >= 0 && t.answer < 4);
      assert.ok(t.title && words(t.title) <= 4, `${r.id} ${lang}: title`);
      assert.ok(t.question.endsWith('?'), `${r.id} ${lang}: question`);
      for (const s of t.story) assert.ok(words(s) <= 25, `${r.id} ${lang}: "${s}"`);
      for (const o of t.options) assert.ok(words(o) <= 9 && o.length <= 60, `${r.id} ${lang}: option "${o}"`);
      assert.ok(t.explain.length > 20 && t.explain.length < 300, `${r.id} ${lang}: explanation`);
      for (const s of [t.title, t.question, t.explain, ...t.story, ...t.options]) assert.ok(!/undefined|\s{2}|"/.test(s), `${r.id} ${lang}: "${s}"`);
    }
  }
  // the right answer is not always in one place
  for (const a of answers) assert.ok(a >= RAADSELS.length / 6, `answers ${answers}`);
});

test('raadsel: a date rotates through the level; a new riddle skips the seen ones; the same seed the same riddle', () => {
  for (const level of RAADSEL_LEVELS) {
    const list = pool(level);
    assert.ok(list.length >= 20, `${level}: ${list.length}`);
    assert.deepEqual(pool(level).map((r) => r.id), list.map((r) => r.id)); // a fixed order
    // as many days in a row as the level has riddles: every riddle of the level once
    const days = new Set();
    for (let d = 0; d < list.length; d++) days.add(pickRiddle(new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10), level).id);
    assert.equal(days.size, list.length);
    assert.equal(pickRiddle('abcd1234', level).id, pickRiddle('abcd1234', level).id);
    // seen ones are skipped until the list is through
    const seen = [];
    for (let k = 0; k < list.length; k++) {
      const r = pickRiddle(`seed${k}`, level, seen);
      assert.ok(!seen.includes(r.id), `${level}: ${r.id} again after ${k}`);
      seen.push(r.id);
    }
    assert.ok(pickRiddle('seedx', level, seen)); // all seen: still a riddle
  }
  const r = byId('r001');
  assert.ok(isRight(r, 'nl', r.nl.answer));
  assert.ok(!isRight(r, 'en', (r.en.answer + 1) % 4));
  assert.equal(byId('nope'), null);
});
