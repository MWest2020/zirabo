// Raadsel (public/js/klassiek/raadsel.js, raadsel-data.js): at least 60 riddles of our own, each whole in Dutch,
// English, German, French and Spanish with the same answer and the same number of lines, short enough for a
// phone. Since Mark's mail of 28 Dec 2026 ("more the direction of a riddle than a standard comprehension test")
// every level is mostly what am I and how can that be; Makkelijk has more clue lines than Moeilijk, and
// Moeilijk fewer hints; no answer twice. The pick: a date rotates through a level, a new riddle skips the ones
// seen until the list is through, the same seed gives the same riddle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAADSELS } from '../../public/js/klassiek/raadsel-data.js';
import { RAADSEL_LEVELS, KIND, NUDGE, HINTS, pool, pickRiddle, byId, isRight } from '../../public/js/klassiek/raadsel.js';
import { readFileSync } from 'node:fs';
import { ALL } from '../../public/js/klassiek/lang.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

const words = (s) => s.trim().split(/\s+/).length;

test('raadsel: at least 60 riddles, ids in order; riddles, not reading tests, at every level', () => {
  assert.ok(RAADSELS.length >= 60, `${RAADSELS.length}`);
  RAADSELS.forEach((r, i) => assert.equal(r.id, `r${String(i + 1).padStart(3, '0')}`));
  for (const level of [1, 2, 3]) {
    const here = RAADSELS.filter((r) => r.level === level);
    assert.ok(here.length >= 20, `level ${level}: ${here.length}`);
    // what am I and how can that be at every level; on Makkelijk and Normaal they are nearly all of it
    for (const kind of ['what', 'how']) assert.ok(here.filter((r) => r.kind === kind).length >= 5, `${kind} ${level}`);
    if (level < 3) assert.ok(here.filter((r) => r.kind === 'what' || r.kind === 'how').length >= here.length * 0.75, `level ${level}: kinds`);
  }
  // Makkelijk gives more clue lines than Moeilijk (Mark: 'less hint on hard')
  const lines = (level) => { const h = RAADSELS.filter((r) => r.level === level); return h.reduce((a, r) => a + r.nl.story.length, 0) / h.length; };
  assert.ok(lines(1) >= lines(3) + 0.5, `lines ${lines(1)} ${lines(3)}`);
  assert.ok(RAADSELS.filter((r) => r.level === 1).every((r) => r.nl.story.length >= 4), 'Makkelijk: at least four clue lines');
  // every riddle its own: no answer twice (in Dutch and in English), no title twice
  for (const lang of ['nl', 'en']) {
    const answers = RAADSELS.map((r) => r[lang].options[r[lang].answer].toLowerCase());
    assert.equal(new Set(answers).size, answers.length, `${lang}: an answer twice: ${answers.filter((a, i) => answers.indexOf(a) !== i)}`);
    const titles = RAADSELS.map((r) => r[lang].title);
    assert.equal(new Set(titles).size, titles.length, `${lang}: a title twice`);
  }
});

test('raadsel: the hints per level; every kind and nudge in every language', () => {
  assert.deepEqual(HINTS, { makkelijk: 3, normaal: 3, moeilijk: 2 });
  for (const l of ALL) for (const k of Object.keys(KIND)) assert.ok(KIND[k][l] && NUDGE[k][l], `${k} ${l}`);
  const app = read('public/js/klassiek/raadsel-app.js');
  assert.match(app, /st\.hints >= maxHints\(\)/);
  assert.doesNotMatch(app, /\btx\(/, 'every text through msg(), so German, French and Spanish have it');
});

test('raadsel: every riddle whole in both languages, the same answer, short enough for a phone', () => {
  const answers = [0, 0, 0, 0];
  for (const r of RAADSELS) {
    assert.ok(Object.keys(KIND).includes(r.kind), r.id);
    assert.equal(r.nl.answer, r.en.answer, `${r.id}: answer`);
    assert.equal(r.nl.story.length, r.en.story.length, `${r.id}: sentences`);
    answers[r.nl.answer]++;
    for (const lang of ALL) {
      const t = r[lang];
      assert.ok(t, `${r.id}: ${lang}`);
      assert.equal(t.answer, r.nl.answer, `${r.id} ${lang}: answer`);
      assert.equal(t.story.length, r.nl.story.length, `${r.id} ${lang}: lines`);
      assert.ok(t.story.length >= 3 && t.story.length <= 6, `${r.id} ${lang}: story length`);
      assert.ok(Number.isInteger(r.key) && r.key >= 0 && r.key < t.story.length, `${r.id}: key`);
      assert.equal(t.options.length, 4, `${r.id} ${lang}: four options`);
      assert.equal(new Set(t.options).size, 4, `${r.id} ${lang}: options differ`);
      assert.ok(t.answer >= 0 && t.answer < 4);
      assert.ok(t.title && words(t.title) <= 5, `${r.id} ${lang}: title`);
      assert.ok(t.question.endsWith('?'), `${r.id} ${lang}: question`);
      if (lang === 'es') assert.ok(t.question.startsWith('¿'), `${r.id} es: ¿`);
      for (const s of t.story) assert.ok(words(s) <= 25, `${r.id} ${lang}: "${s}"`);
      for (const o of t.options) assert.ok(words(o) <= 10 && o.length <= 64, `${r.id} ${lang}: option "${o}"`);
      assert.ok(t.explain.length > 20 && t.explain.length < 340, `${r.id} ${lang}: explanation`);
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
