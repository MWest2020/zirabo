import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withPlay, currentStreak, playedEntry } from '../../public/js/storage.js';

const empty = { history: {}, streak: 0, maxStreak: 0, lastN: 0 };
const entry = { found: 3, total: 5, statuses: 'ggyxx' };

test('streak grows on consecutive days and resets after a gap', () => {
  let s = withPlay(empty, 10, 'normal', entry);
  assert.equal(s.streak, 1);
  s = withPlay(s, 11, 'easy', entry);
  s = withPlay(s, 12, 'hard', entry);
  assert.equal(s.streak, 3, 'any level counts for the day');
  assert.equal(s.maxStreak, 3);
  s = withPlay(s, 14, 'normal', entry);
  assert.equal(s.streak, 1);
  assert.equal(s.maxStreak, 3);
});

test('one play per level per day; a second level the same day does not add to the streak', () => {
  const s = withPlay(empty, 5, 'normal', entry);
  assert.equal(withPlay(s, 5, 'normal', { found: 5, total: 5, statuses: 'ggggg' }), s);
  const hardEntry = { found: 2, total: 7, statuses: 'ggxxxxx' };
  const both = withPlay(s, 5, 'hard', hardEntry);
  assert.equal(both.streak, 1);
  assert.deepEqual(playedEntry(both, 5, 'normal'), entry);
  assert.deepEqual(playedEntry(both, 5, 'hard'), hardEntry);
  assert.equal(playedEntry(both, 5, 'easy'), undefined);
  assert.equal(playedEntry(both, 6, 'normal'), undefined);
});

test('finishing an older day in a stale tab does not reset the streak', () => {
  let s = withPlay(withPlay(empty, 11, 'normal', entry), 12, 'normal', entry);
  s = withPlay(s, 10, 'normal', entry);
  assert.equal(s.streak, 2);
  assert.equal(s.lastN, 12);
  assert.ok(playedEntry(s, 10, 'normal'));
});

test('the shown streak drops to 0 when yesterday was missed', () => {
  const s = withPlay(withPlay(empty, 1, 'easy', entry), 2, 'normal', entry);
  assert.equal(currentStreak(s, 3), 2);
  assert.equal(currentStreak(s, 4), 0);
});

test('malformed stored stats are ignored instead of breaking the page', async () => {
  const { validStats } = await import('../../public/js/storage.js');
  for (const bad of [null, 'x', 42, [], {}, { history: null }, { history: {}, streak: 'a', maxStreak: 0, lastN: 0 },
    { history: { 1: 5 }, streak: 1, maxStreak: 1, lastN: 1 },
    { history: { 1: {} }, streak: 1, maxStreak: 1, lastN: 1 },
    { history: { 1: { normal: 5 } }, streak: 1, maxStreak: 1, lastN: 1 },
    { history: { 1: { normal: {} } }, streak: 1, maxStreak: 1, lastN: 1 },
    { history: { 1: { normal: { found: 1, total: 5 } } }, streak: 1, maxStreak: 1, lastN: 1 }]) {
    assert.equal(validStats(bad), null, JSON.stringify(bad));
  }
  assert.ok(validStats({ history: {}, streak: 0, maxStreak: 0, lastN: 0 }));
  assert.ok(validStats({ history: { 1: { easy: entry } }, streak: 1, maxStreak: 1, lastN: 1 }));
});
