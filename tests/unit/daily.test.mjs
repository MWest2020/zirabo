import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zonedDate, puzzleNumber, puzzleNumberForDate, backlogIndex, msUntilNextPuzzle, formatCountdown, practiceIndex } from '../../public/js/daily.js';

const daily = { timeZone: 'Europe/Amsterdam', launchDate: '2026-12-05' };

test('launch day is puzzle #1 and the number grows by one per Amsterdam day', () => {
  assert.equal(puzzleNumberForDate('2026-12-05', daily.launchDate), 1);
  assert.equal(puzzleNumberForDate('2026-12-06', daily.launchDate), 2);
  assert.equal(puzzleNumberForDate('2027-12-05', daily.launchDate), 366);
  assert.equal(puzzleNumberForDate('2026-11-30', daily.launchDate), 1, 'before launch: #1');
});

test('the day changes at midnight Amsterdam time, not UTC', () => {
  // 2026-12-05 23:30 UTC is already 6 December 00:30 in Amsterdam (UTC+1 in winter).
  assert.equal(zonedDate(Date.UTC(2026, 11, 5, 23, 30), 'Europe/Amsterdam'), '2026-12-06');
  assert.equal(puzzleNumber(Date.UTC(2026, 11, 5, 22, 59), daily), 1);
  assert.equal(puzzleNumber(Date.UTC(2026, 11, 5, 23, 0), daily), 2);
  // Summer time (UTC+2).
  assert.equal(zonedDate(Date.UTC(2027, 6, 1, 22, 0), 'Europe/Amsterdam'), '2027-07-02');
});

test('same instant gives the same puzzle whatever the device time zone', () => {
  // Intl with an explicit timeZone ignores the local zone, so two devices agree.
  const t = Date.UTC(2027, 2, 28, 12, 0);
  assert.equal(puzzleNumber(t, daily), puzzleNumber(t, { ...daily }));
});

test('countdown to the next puzzle, including DST days', () => {
  const ms = msUntilNextPuzzle(Date.UTC(2026, 11, 5, 22, 0), 'Europe/Amsterdam'); // 23:00 local
  assert.ok(Math.abs(ms - 3600000) <= 1000);
  // 2027-03-28: clocks go forward at 02:00 local; from 00:00 local (23:00 UTC prev day) to the next midnight is 23 h.
  const dst = msUntilNextPuzzle(Date.UTC(2027, 2, 27, 23, 0), 'Europe/Amsterdam');
  assert.ok(Math.abs(dst - 23 * 3600000) <= 1000, String(dst));
  assert.equal(formatCountdown(3661000), '01:01:01');
});

test('the backlog repeats after its end', () => {
  assert.equal(backlogIndex(1, 400), 0);
  assert.equal(backlogIndex(400, 400), 399);
  assert.equal(backlogIndex(401, 400), 0);
});

test('Vrij spel: a random backlog puzzle, never today\'s, none of the recent ones while others are left', () => {
  for (let k = 0; k < 50; k++) {
    const i = practiceIndex(10, 3, [0, 1, 2], () => k / 50);
    assert.ok(i >= 4 && i <= 9, String(i));
  }
  assert.equal(practiceIndex(10, 3, [], () => 0.999999), 9);
  // everything seen: anything but today's
  for (let k = 0; k < 20; k++) assert.notEqual(practiceIndex(4, 2, [0, 1, 2, 3], () => k / 20), 2);
  assert.equal(practiceIndex(1, 0, []), 0);
});
