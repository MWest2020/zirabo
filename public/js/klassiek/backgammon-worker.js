// Runs Backgammon's computer player (backgammon-ai.js) off the page, so the screen never freezes while Sterk looks a
// roll ahead. One job at a time: { id, pos: { s: [two arrays] }, side, roll: [a, b], taken: steps already played,
// level, seed, hint }. Answers { id, ok, move: the steps to play (empty when the roll cannot be played) }. The page
// talks to it through think.js (Bazibo's, MIT, same maker: timeouts, errors and cancelling).
// The cube: { id, cube: 'offer' | 'take', pos, side (who offers, or who is asked to take), value, owner, match:
// { target, score, crawford }, level, seed } answers { id, ok, move: { double } or { take } }.
import { validPosition, afterSteps } from './backgammon.js';
import { chooseMove, hintMove, mulberry32, LEVELS, cubeJob } from './backgammon-ai.js';

const goodRoll = (r) => Array.isArray(r) && r.length === 2 && r.every((d) => Number.isInteger(d) && d >= 1 && d <= 6);

self.onmessage = (e) => {
  const { id, pos, side, roll, taken = [], level, seed, hint } = e.data || {};
  try {
    if (e.data?.cube) {
      self.postMessage({ id, ok: true, move: cubeJob(e.data) });
      return;
    }
    if (!validPosition(pos) || (side !== 0 && side !== 1) || !goodRoll(roll) || !Array.isArray(taken)) throw new Error('bad job');
    if (!hint && !LEVELS.includes(level)) throw new Error('bad level');
    if (taken.length && !afterSteps(pos, side, taken)) throw new Error('bad steps');
    const move = hint ? hintMove(pos, side, roll, taken) : chooseMove(pos, side, roll, level, mulberry32(seed >>> 0));
    self.postMessage({ id, ok: true, move: move.map((s) => ({ from: s.from, to: s.to, die: s.die, hit: s.hit })) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
