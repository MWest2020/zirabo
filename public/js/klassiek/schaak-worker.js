// Taken from Bazibo (web/games/schaak/ai-worker.js), MIT licence, (c) 2026 MWest2020, the same maker as Cortibo.
// Runs Schaak's computer player (schaak-ai.js) off the page, so the screen never freezes while the computer
// thinks. One job at a time: { id, moves: the game's moves from the start (texts), level, seed, hint }. The page
// talks to it through think.js (timeouts, errors and cancelling). The transposition table stays between jobs.
import { replay } from './schaak.js';
import { chooseMove, hintMove, mulberry32, noteGame } from './schaak-ai.js';

self.onmessage = (e) => {
  const { id, moves, level, seed, hint } = e.data || {};
  try {
    const r = replay(moves);
    if (!r) throw new Error('bad job');
    noteGame(moves);
    const pos = r.positions[r.positions.length - 1];
    const opts = { history: r.positions.slice(0, -1), plies: r.played.length };
    const m = hint ? hintMove(pos, mulberry32(seed), opts) : chooseMove(pos, level, mulberry32(seed), opts);
    self.postMessage({ id, ok: true, move: m && { from: m.from, to: m.to, promo: m.promo } });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
