import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Round, speedBonus, formatClock } from '../../public/js/game.js';
import { gameConfig } from '../../public/js/difficulty.js';

const cfg = gameConfig(JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url))), 'normal');
const puzzle = {
  words: [{ word: 'honey' }, { word: 'comb' }, { word: 'fuse' }],
  bonus: ['hone'],
  extra: ['nooh'],
};

function started(at = 0) {
  const r = new Round(puzzle, cfg);
  r.start(at);
  return r;
}
const goAt = cfg.previewReadyMs + cfg.previewSetMs;

test('phases follow the config: ready -> set -> go', () => {
  const r = started(0);
  assert.equal(r.phase, 'ready');
  r.update(cfg.previewReadyMs - 1);
  assert.equal(r.phase, 'ready');
  r.update(cfg.previewReadyMs);
  assert.equal(r.phase, 'set');
  r.update(goAt);
  assert.equal(r.phase, 'go');
  assert.equal(r.fuseMs, cfg.perWordTimerMs);
});

test('input during Ready is ignored, during Set it is a false start (once)', () => {
  const r = started(0);
  assert.equal(r.attempt(10).type, 'tooEarly');
  assert.equal(r.falseStart, false);
  assert.equal(r.attempt(cfg.previewReadyMs + 10).type, 'falseStart');
  assert.equal(r.attempt(cfg.previewReadyMs + 20).type, 'falseStartAgain');
  r.update(goAt);
  assert.equal(r.fuseMs, cfg.perWordTimerMs - cfg.falseStartPenaltyMs, 'penalty comes off the first fuse');
});

test('a submit during Set counts as the false start and is not scored', () => {
  const r = started(0);
  const res = r.submit('honey', cfg.previewReadyMs + 1);
  assert.equal(res.type, 'falseStart');
  assert.equal(r.found.length, 0);
});

test('finding a word resets the fuse; the penalty only affects the first fuse', () => {
  const r = started(0);
  r.attempt(cfg.previewReadyMs + 1); // false start
  r.update(goAt);
  const t1 = goAt + 1200;
  const res = r.submit('honey', t1);
  assert.equal(res.type, 'found');
  assert.equal(res.ms, 1200);
  assert.equal(r.fuseStart, t1);
  assert.equal(r.fuseMs, cfg.perWordTimerMs);
  assert.equal(r.fuseLeft(t1 + 1000), cfg.perWordTimerMs - 1000);
});

test('the round ends with a boom when the fuse runs out', () => {
  const r = started(0);
  r.update(goAt);
  r.submit('comb', goAt + 1000);
  r.update(goAt + 1000 + cfg.perWordTimerMs - 1);
  assert.equal(r.phase, 'go');
  const changes = r.update(goAt + 1000 + cfg.perWordTimerMs);
  assert.deepEqual(changes, ['over']);
  assert.equal(r.reason, 'boom');
  assert.equal(r.submit('honey', goAt + 99999).type, 'closed');
  const res = r.result();
  assert.equal(res.found, 1);
  assert.equal(res.total, 3);
  assert.deepEqual(res.missed.sort(), ['fuse', 'honey']);
  assert.equal(res.statuses, 'gxx');
});

test('the round ends when all words are found', () => {
  const r = started(0);
  r.update(goAt);
  r.submit('honey', goAt + 1000);
  r.submit('comb', goAt + 5000); // 4 s after the previous one: slow
  const last = r.submit('fuse', goAt + 6000);
  assert.equal(last.done, true);
  assert.equal(r.phase, 'over');
  assert.equal(r.reason, 'cleared');
  const res = r.result();
  assert.equal(res.statuses, 'gyg');
  assert.equal(Math.round(res.avgMs), 2000);
});

test('scoring: points per letter plus a speed bonus that shrinks with time', () => {
  const fast = started(0); fast.update(goAt);
  const slow = started(0); slow.update(goAt);
  const a = fast.submit('honey', goAt + 100).points;
  const b = slow.submit('honey', goAt + cfg.perWordTimerMs - 100).points;
  assert.ok(a > b);
  assert.ok(b >= 5 * cfg.pointsPerLetter);
  assert.ok(a <= 5 * cfg.pointsPerLetter + cfg.speedBonusMax);
});

test('bonus words score but do not reset the fuse or count as found', () => {
  const r = started(0);
  r.update(goAt);
  const res = r.submit('hone', goAt + 2000);
  assert.equal(res.type, 'bonus');
  assert.equal(r.fuseStart, goAt);
  assert.equal(r.found.length, 0);
  assert.equal(r.score, cfg.bonusWordPoints);
  assert.equal(r.submit('hone', goAt + 2100).type, 'again');
  assert.equal(r.submit('zzzz', goAt + 2200).type, 'miss');
});

test('any other real word on the grid (extra) counts as a bonus word; a non-word is a miss without penalty', () => {
  const r = started(0);
  r.update(goAt);
  const res = r.submit('nooh', goAt + 1000);
  assert.equal(res.type, 'bonus');
  assert.equal(r.score, cfg.bonusWordPoints);
  assert.equal(r.fuseStart, goAt, 'a bonus word does not reset the fuse');
  assert.equal(r.submit('nooh', goAt + 1100).type, 'again');
  const before = { score: r.score, fuseStart: r.fuseStart, fuseMs: r.fuseMs };
  assert.equal(r.submit('qqqq', goAt + 1200).type, 'miss');
  assert.deepEqual({ score: r.score, fuseStart: r.fuseStart, fuseMs: r.fuseMs }, before, 'no penalty for a miss');
  assert.deepEqual(r.result().bonus, ['nooh']);
});

// ---------- the open clock (flag kiss; Mark, 17 Dec 2026: "de tijd maar openhouden, dus score op snel
// oplossen in plaats van sluiten") ----------

function open(at = 0) {
  const r = new Round(puzzle, cfg, { openClock: true });
  r.start(at);
  return r;
}

test('open clock: speed bonus is full at once, shrinks with the seconds, never negative', () => {
  assert.equal(speedBonus(0, cfg), cfg.speedBonusMax);
  assert.equal(speedBonus(cfg.perWordTimerMs / 2, cfg), Math.round(cfg.speedBonusMax / 2));
  assert.equal(speedBonus(cfg.perWordTimerMs, cfg), 0);
  assert.equal(speedBonus(cfg.perWordTimerMs * 10, cfg), 0, 'never negative');
  assert.equal(speedBonus(-500, cfg), cfg.speedBonusMax, 'a clock that ran back gives no more than the maximum');
  let prev = Infinity;
  for (let ms = 0; ms <= cfg.perWordTimerMs + 2000; ms += 500) {
    const b = speedBonus(ms, cfg);
    assert.ok(b <= prev && b >= 0, `${ms} ms: ${b}`);
    prev = b;
  }
});

test('open clock: points per word = letters + speed bonus since the previous word; the total adds up', () => {
  const r = open(0);
  r.update(goAt);
  const a = r.submit('honey', goAt + 1000);
  assert.equal(a.points, 5 * cfg.pointsPerLetter + speedBonus(1000, cfg));
  const b = r.submit('comb', goAt + 1000 + cfg.perWordTimerMs * 3); // very slow: letters only
  assert.equal(b.points, 4 * cfg.pointsPerLetter);
  assert.equal(r.phase, 'go', 'still open long past the old fuse');
  const c = r.submit('fuse', goAt + 1000 + cfg.perWordTimerMs * 3 + 2000);
  assert.equal(c.points, 4 * cfg.pointsPerLetter + speedBonus(2000, cfg));
  assert.equal(c.done, true);
  r.submit('hone', goAt + 99999); // over: a bonus word no longer counts
  const res = r.result();
  assert.equal(res.reason, 'cleared');
  assert.equal(res.score, a.points + b.points + c.points);
  assert.equal(res.timeMs, 1000 + cfg.perWordTimerMs * 3 + 2000);
  assert.equal(res.statuses, 'gyg');
  assert.deepEqual(res.missed, []);
});

test('open clock: bonus words still score their points', () => {
  const r = open(0);
  r.update(goAt);
  assert.equal(r.submit('hone', goAt + 500).type, 'bonus');
  assert.equal(r.score, cfg.bonusWordPoints);
});

test('open clock: the round never ends by the clock, only when the player stops', () => {
  const r = open(0);
  r.update(goAt);
  r.submit('comb', goAt + 1000);
  assert.deepEqual(r.update(goAt + 60 * 60 * 1000), []);
  assert.equal(r.phase, 'go');
  assert.equal(r.elapsed(goAt + 61_000), 61_000);
  assert.equal(r.stop(goAt + 90_000), true);
  assert.equal(r.phase, 'over');
  assert.equal(r.reason, 'stopped');
  assert.equal(r.stop(goAt + 91_000), false, 'once');
  assert.equal(r.elapsed(goAt + 200_000), 90_000, 'the clock stands still once over');
  assert.equal(r.submit('honey', goAt + 95_000).type, 'closed');
  const res = r.result();
  assert.equal(res.timeMs, 90_000);
  assert.equal(res.statuses, 'gxx', 'x only for the words missed when the player stopped');
  // whole milliseconds, rounded down like the clock: never a second more on the card than on the clock
  const f = open(0);
  f.update(goAt);
  f.stop(goAt + 10_999.6);
  assert.equal(f.result().timeMs, 10_999);
  assert.equal(formatClock(f.result().timeMs), formatClock(f.elapsed(goAt + 20_000)));
  assert.deepEqual(res.missed.sort(), ['fuse', 'honey']);
});

test('open clock: stopping before Go ends with nothing found; idle cannot stop', () => {
  const idle = new Round(puzzle, cfg, { openClock: true });
  assert.equal(idle.stop(0), false);
  const r = open(0);
  assert.equal(r.stop(10), true);
  const res = r.result();
  assert.equal(res.found, 0);
  assert.equal(res.timeMs, 0);
  assert.equal(res.statuses, 'xxx');
});

test('open clock: a false start puts its penalty on the clock and on the first word', () => {
  const r = open(0);
  r.attempt(cfg.previewReadyMs + 1);
  r.update(goAt);
  assert.equal(r.elapsed(goAt), cfg.falseStartPenaltyMs);
  const res = r.submit('honey', goAt + 500);
  assert.equal(res.ms, 500 + cfg.falseStartPenaltyMs);
  assert.equal(res.points, 5 * cfg.pointsPerLetter + speedBonus(500 + cfg.falseStartPenaltyMs, cfg));
});

test('flag off (no openClock): the fuse as before, no stop, no time in the result', () => {
  const r = started(0);
  r.update(goAt);
  assert.equal(r.stop(goAt + 100), false);
  assert.equal(r.phase, 'go');
  r.update(goAt + cfg.perWordTimerMs);
  assert.equal(r.reason, 'boom');
  assert.equal('timeMs' in r.result(), false);
});

test('formatClock: m:ss, whole seconds, minutes past an hour', () => {
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatClock(999), '0:00');
  assert.equal(formatClock(61_500), '1:01');
  assert.equal(formatClock(75 * 60_000 + 3000), '75:03');
  assert.equal(formatClock(-5), '0:00');
});

// ---------- the "?" mid-round (Mark, 21 Dec 2026: "Tooltip werkt niet bij Honey"): the round waits ----------

test('open clock: a pause stops the clock and the speed bonus; resume moves on from where it stood', () => {
  const r = open(0);
  r.update(goAt);
  assert.equal(r.pause(goAt + 2000), true);
  assert.equal(r.pause(goAt + 2500), false, 'already paused');
  assert.equal(r.elapsed(goAt + 60_000), 2000, 'the clock stands still while the card is open');
  r.resume(goAt + 62_000);
  assert.equal(r.elapsed(goAt + 63_000), 3000, 'the minute with the card open does not count');
  const a = r.submit('honey', goAt + 63_000);
  assert.equal(a.points, 5 * cfg.pointsPerLetter + speedBonus(3000, cfg), 'the word took 3 s, not 63 s');
});

test('open clock: a pause during the countdown holds Ready/Set; Finish while paused still ends the round', () => {
  const r = open(0);
  assert.equal(r.pause(100), true);
  assert.deepEqual(r.update(goAt + 10_000), [], 'no phase moves while paused');
  assert.equal(r.phase, 'ready');
  r.resume(10_100);
  assert.deepEqual(r.update(10_000 + goAt), ['set', 'go']);
  assert.equal(r.pause(goAt + 20_000), true);
  assert.equal(r.stop(goAt + 30_000), true);
  assert.equal(r.phase, 'over');
  assert.equal(r.pausedAt, undefined);
});

test('fuse (no open clock): pause does nothing, the fuse burns on', () => {
  const r = started(0);
  assert.equal(r.pause(100), false);
  assert.deepEqual(r.update(goAt), ['set', 'go']);
});
