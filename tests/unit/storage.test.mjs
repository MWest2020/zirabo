import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withPlay, currentStreak } from '../../public/js/storage.js';

const empty = { history: {}, streak: 0, maxStreak: 0, lastN: 0 };
const entry = { found: 3, total: 5 };

test('streak grows on consecutive days and resets after a gap', () => {
  let s = withPlay(empty, 10, entry);
  assert.equal(s.streak, 1);
  s = withPlay(s, 11, entry);
  s = withPlay(s, 12, entry);
  assert.equal(s.streak, 3);
  assert.equal(s.maxStreak, 3);
  s = withPlay(s, 14, entry);
  assert.equal(s.streak, 1);
  assert.equal(s.maxStreak, 3);
});

test('playing the same day twice changes nothing (one play per day)', () => {
  const s = withPlay(empty, 5, entry);
  assert.equal(withPlay(s, 5, { found: 5, total: 5 }), s);
});

test('the shown streak drops to 0 when yesterday was missed', () => {
  const s = withPlay(withPlay(empty, 1, entry), 2, entry);
  assert.equal(currentStreak(s, 3), 2);
  assert.equal(currentStreak(s, 4), 0);
});

test('malformed stored stats are ignored instead of breaking the page', async () => {
  const { validStats } = await import('../../public/js/storage.js');
  for (const bad of [null, 'x', 42, [], {}, { history: null }, { history: {}, streak: 'a', maxStreak: 0, lastN: 0 }]) {
    assert.equal(validStats(bad), null, JSON.stringify(bad));
  }
  assert.ok(validStats({ history: {}, streak: 0, maxStreak: 0, lastN: 0 }));
});
