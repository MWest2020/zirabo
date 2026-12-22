// Taken from Bazibo (web/games/dammen/ai-worker.js), MIT licence, (c) 2026 MWest2020, the same maker as Cortibo.
// Runs Dammen's computer player (dammen-ai.js) off the page, so the screen never freezes while the computer
// thinks. One job at a time: { id, board, variant, player, level, seed }.
import { VARIANTS } from './dammen.js';
import { chooseMove, mulberry32 } from './dammen-ai.js';

self.onmessage = (e) => {
  const { id, board, variant, player, level, seed } = e.data || {};
  try {
    const cfg = VARIANTS[variant];
    if (!cfg || !Array.isArray(board)) throw new Error('bad job');
    const move = chooseMove(board, cfg, player, level, mulberry32(seed));
    self.postMessage({ id, ok: true, move });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.message || err) });
  }
};
