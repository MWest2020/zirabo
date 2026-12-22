// Taken from Bazibo (github.com/MWest2020/bazibo, web/games/dammen/ai.js), MIT licence, (c) 2026 MWest2020, the
// same maker as Cortibo; adapted for Cortibo (/licenses.txt): levels for grown-ups.
// The computer player for Dammen. It only ever plays a legal move (it never cheats); the levels differ in
// how far it looks ahead:
//   makkelijk (free): alpha-beta 2 plies deep, and it picks at random among the moves close to its best
//   normaal (full version): 4 plies, captures followed to the end; also the Hint
//   sterk (full version): up to 8 plies, deepening step by step until its budget of positions or its time
//                    (THINK_MS) is spent, with a bigger budget
// The search counts the positions it looks at and stops at a budget or a deadline, whichever comes first,
// so a move never takes long, also on a slow phone; it runs in a worker (dammen-worker.js), and on the page
// with a smaller budget when a worker cannot start. `rand` is a function returning [0, 1); tests pass a seeded one.
import { legalMoves, applyMove, owner, isKing, other } from './dammen.js';

export const LEVELS = Object.freeze(['makkelijk', 'normaal', 'sterk']);
export const LABELS = Object.freeze({ makkelijk: 'Makkelijk', normaal: 'Normaal', sterk: 'Sterk' });

/**
 * Search settings per level: deepest search, the budget of positions and, for Makkelijk, the noise (it
 * picks at random among the moves at most `noise` worse than its best, so it errs like a person, not like
 * a die). Bazibo's easy level (mostly random) is too weak for grown-ups.
 */
export const SEARCH = Object.freeze({
  makkelijk: Object.freeze({ depth: 2, nodes: 8000, noise: 60 }),
  normaal: Object.freeze({ depth: 4, nodes: 40000, noise: 0 }),
  sterk: Object.freeze({ depth: 8, nodes: 150000, noise: 0 }),
});
/** The longest a search may take, in ms (a slow phone stops here before the position budget). */
export const THINK_MS = 2000;
const now = () => (globalThis.performance?.now ? globalThis.performance.now() : Date.now());
/** On the page (no worker) the budget is smaller, so the screen never stalls for long. */
export const PAGE_NODES = 12000;

/** A seed string (the game's `nr`) and a ply number as one 32-bit seed for mulberry32. */
export function seedOf(text, ply = 0) {
  let h = 2166136261 >>> 0;
  for (const ch of `${text}:${ply}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAN = 100;
const KING = 320;
const WIN = 1e6;

/** How good the board looks for `player`: material, men moving up, the centre, a guarded back row. */
export function evaluate(board, cfg, player) {
  const { size } = cfg;
  let score = 0;
  for (let i = 0; i < board.length; i++) {
    const v = board[i];
    if (!v) continue;
    const p = owner(v);
    const r = Math.floor(i / size);
    const c = i % size;
    let s;
    if (isKing(v)) s = KING;
    else {
      const ahead = p === 1 ? size - 1 - r : r; // rows travelled from its own side
      s = MAN + ahead * 4;
      if ((p === 1 && r === size - 1) || (p === 2 && r === 0)) s += 6; // the back row guards against kings
    }
    if (c > 1 && c < size - 2 && r > 1 && r < size - 2) s += 4; // the centre
    score += p === player ? s : -s;
  }
  return score;
}

class OutOfNodes extends Error {}

function search(board, cfg, player, depth, alpha, beta, ctx, ply) {
  if (++ctx.nodes > ctx.budget) throw new OutOfNodes();
  if ((ctx.nodes & 511) === 0 && now() > ctx.deadline) throw new OutOfNodes();
  const moves = legalMoves(board, cfg, player);
  if (!moves.length) return -WIN + ply; // no move: a loss (the sooner, the worse)
  const capturing = moves[0].captured.length > 0;
  // at the horizon, follow captures to the end so it never stops in the middle of an exchange
  if (depth <= 0 && (!capturing || depth < -6)) return evaluate(board, cfg, player);
  let best = -Infinity;
  for (const m of order(moves)) {
    const score = -search(applyMove(board, cfg, m), cfg, other(player), depth - 1, -beta, -alpha, ctx, ply + 1);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/** Most captures and crownings first: better cut-offs. */
function order(moves) {
  return moves.slice().sort((a, b) => b.captured.length - a.captured.length || Number(b.promote) - Number(a.promote));
}

/**
 * The move the computer plays for `player` at `level` ('makkelijk', 'normaal', 'sterk'), or null when it
 * has none. Returns the move object from legalMoves(). `opts.nodes` overrides the budget (the page
 * fallback, the tests), `opts.ms` the time limit (THINK_MS), `opts.depth` the deepest search.
 */
export function chooseMove(board, cfg, player, level, rand = Math.random, opts = {}) {
  const moves = legalMoves(board, cfg, player);
  if (!moves.length) return null;
  if (moves.length === 1) return moves[0];
  const set = SEARCH[level] || SEARCH.normaal;
  const ctx = { nodes: 0, budget: opts.nodes ?? set.nodes, deadline: now() + (opts.ms ?? THINK_MS) };
  const maxDepth = opts.depth ?? set.depth;
  let scored = null; // [move, score] of the deepest search that finished
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      const round = [];
      for (const m of order(moves)) {
        round.push([m, -search(applyMove(board, cfg, m), cfg, other(player), depth - 1, -Infinity, Infinity, ctx, 1)]);
      }
      scored = round;
      if (Math.max(...round.map(([, s]) => s)) >= WIN - 100) break; // a sure win: no need to look further
    } catch (err) {
      if (!(err instanceof OutOfNodes)) throw err;
      break; // the budget is spent: keep the last depth that finished
    }
  }
  if (!scored) return moves[Math.floor(rand() * moves.length)]; // no search finished: any legal move
  const best = Math.max(...scored.map(([, s]) => s));
  // among the moves good enough for this level (equally good ones without noise) pick one at random, so games differ
  const pool = scored.filter(([, s]) => s >= best - (set.noise || 0) - 1e-9).map(([m]) => m);
  return pool[Math.floor(rand() * pool.length)];
}
