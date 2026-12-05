import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Round } from '../../public/js/game.js';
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
