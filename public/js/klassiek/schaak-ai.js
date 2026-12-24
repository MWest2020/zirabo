// Taken from Bazibo (github.com/MWest2020/bazibo, web/games/schaak/ai.js), MIT licence, (c) 2026 MWest2020, the same
// maker as Cortibo; adapted for Cortibo (/licenses.txt): levels for grown-ups and a deeper search.
// The computer player for Schaak (chess). It only ever plays a legal move (it never cheats); the levels differ in
// how far it looks ahead and how often it errs:
//   makkelijk (free): 2 plies plus the captures after that, and it picks at random among the moves close to its
//                     best (`noise`), so it errs like a beginner, not like a die (Bazibo's easy is mostly random:
//                     too weak for grown-ups)
//   normaal (full version): 4 plies plus the captures, a touch of noise so games differ; also the Hint
//   sterk (full version): deepening step by step until its budget of positions or its time is spent
// The search (Cortibo's, on Bazibo's evaluation): negamax alpha-beta with a principal-variation window, a
// transposition table on Zobrist keys, a null move, late moves searched shallower first, check extensions,
// killer and history move ordering, and the captures followed until the position is quiet (quiescence). A
// position that came before (in the game or on the way) counts as a draw, so the computer neither walks into a
// repetition when it is better nor misses one when it is worse.
// The search counts the positions it looks at and stops at a budget or a deadline, whichever comes first, so a
// move never takes long, also on a slow phone; it runs in a worker (schaak-worker.js through think.js), and on
// the page with PAGE_NODES when a worker cannot start. `rand` is a function returning [0, 1); tests pass a seeded one.
import {
  WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, FLAG_EP, FLAG_CASTLE_K, FLAG_CASTLE_Q,
  workCopy, pseudoMoves, makeMove, unmakeMove, inCheck, attacked, other, colorOf,
} from './schaak.js';

export const LEVELS = Object.freeze(['makkelijk', 'normaal', 'sterk']);
export const LABELS = Object.freeze({ makkelijk: 'Makkelijk', normaal: 'Normaal', sterk: 'Sterk' });

/**
 * Search settings per level: the deepest search, the budget of positions, the time limit (ms) and the noise
 * (hundredths of a pawn: it picks at random among the moves at most that much worse than its best).
 * `openingNoise`: a little variety in the first moves (`openingPlies`), so not every game is the same.
 */
export const SEARCH = Object.freeze({
  makkelijk: Object.freeze({ depth: 2, nodes: 30000, ms: 700, noise: 70, openingNoise: 70, openingPlies: 0 }),
  normaal: Object.freeze({ depth: 4, nodes: 250000, ms: 1500, noise: 12, openingNoise: 25, openingPlies: 8 }),
  sterk: Object.freeze({ depth: 30, nodes: 2500000, ms: 3000, noise: 0, openingNoise: 12, openingPlies: 6 }),
});
/** On the page (no worker) the budget is smaller, so the screen never stalls for long. */
export const PAGE_NODES = 40000;
export const PAGE_MS = 900;
/** The hint: what Normaal would play, without its noise. */
export const HINT_LEVEL = 'normaal';

/** The worth of each kind, in hundredths of a pawn. */
export const VALUE = Object.freeze([0, 100, 320, 330, 500, 900, 0]);
export const MATE = 100000;
const INF = 1e9;

const now = () => (globalThis.performance?.now ? globalThis.performance.now() : Date.now());

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A seed for the computer's move from the game's own seed and the number of plies played. */
export function seedOf(seed, plies) {
  let x = 2166136261;
  for (const ch of `${seed}:${plies}`) x = Math.imul(x ^ ch.charCodeAt(0), 16777619);
  return x >>> 0;
}

// ---------- the evaluation ----------

// Piece-square tables from white's side (index 0 = a8), in hundredths of a pawn: pawns forward and
// in the centre, knights and bishops towards the middle, rooks on the 7th, the king safe behind its
// pawns in the middle game and in the centre in the end game.
const PST = {
  [PAWN]: [
    0, 0, 0, 0, 0, 0, 0, 0,
    60, 60, 60, 60, 60, 60, 60, 60,
    20, 20, 30, 40, 40, 30, 20, 20,
    8, 8, 14, 28, 28, 14, 8, 8,
    2, 2, 6, 22, 22, 6, 2, 2,
    4, -2, -6, 4, 4, -6, -2, 4,
    4, 8, 8, -16, -16, 8, 8, 4,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  [KNIGHT]: [
    -40, -30, -20, -20, -20, -20, -30, -40,
    -30, -10, 0, 4, 4, 0, -10, -30,
    -20, 4, 12, 16, 16, 12, 4, -20,
    -20, 4, 16, 22, 22, 16, 4, -20,
    -20, 4, 16, 22, 22, 16, 4, -20,
    -20, 4, 12, 14, 14, 12, 4, -20,
    -30, -10, 0, 4, 4, 0, -10, -30,
    -40, -24, -20, -20, -20, -20, -24, -40,
  ],
  [BISHOP]: [
    -16, -8, -8, -8, -8, -8, -8, -16,
    -8, 0, 0, 0, 0, 0, 0, -8,
    -8, 0, 6, 10, 10, 6, 0, -8,
    -8, 6, 6, 10, 10, 6, 6, -8,
    -8, 0, 10, 10, 10, 10, 0, -8,
    -8, 10, 10, 10, 10, 10, 10, -8,
    -8, 6, 0, 0, 0, 0, 6, -8,
    -16, -8, -12, -8, -8, -12, -8, -16,
  ],
  [ROOK]: [
    0, 0, 0, 0, 0, 0, 0, 0,
    8, 12, 12, 12, 12, 12, 12, 8,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    -4, 0, 0, 0, 0, 0, 0, -4,
    0, 0, 2, 6, 6, 4, 0, 0,
  ],
  [QUEEN]: [
    -16, -8, -8, -4, -4, -8, -8, -16,
    -8, 0, 0, 0, 0, 0, 0, -8,
    -8, 0, 4, 4, 4, 4, 0, -8,
    -4, 0, 4, 4, 4, 4, 0, -4,
    -4, 0, 4, 4, 4, 4, 0, -4,
    -8, 2, 4, 4, 4, 4, 0, -8,
    -8, 0, 2, 0, 0, 0, 0, -8,
    -16, -8, -8, -4, -4, -8, -8, -16,
  ],
  [KING]: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    16, 16, 0, 0, 0, 0, 16, 16,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};
const KING_END = [
  -50, -40, -30, -20, -20, -30, -40, -50,
  -30, -20, -10, 0, 0, -10, -20, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 30, 40, 40, 30, -10, -30,
  -30, -10, 20, 30, 30, 20, -10, -30,
  -30, -30, 0, 0, 0, 0, -30, -30,
  -50, -30, -30, -30, -30, -30, -30, -50,
];
const mirror = (i) => (7 - (i >> 3)) * 8 + (i & 7);
const dist = (a, b) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7)));
const edge = (i) => {
  const r = i >> 3;
  const c = i & 7;
  return Math.max(3 - Math.min(r, 7 - r), 3 - Math.min(c, 7 - c)); // 0 in the centre, 3 on the edge
};
// a passed pawn's worth by how far it has come (rows from its start, 0..7)
const PASSED = [0, 5, 10, 18, 32, 55, 90, 0];

/**
 * How good the position looks for `player` (hundredths of a pawn): material, the piece-square tables, the
 * pair of bishops, pawns (doubled, passed), rooks on open files, and in a won ending the losing king pushed
 * to the edge with the winning king near it (so the computer can finish a game with a queen or a rook).
 */
export function evaluate(board, player) {
  const mat = [0, 0, 0];
  const pos = [0, 0, 0];
  const kings = [0, -1, -1];
  const bishops = [0, 0, 0];
  // pawns per file, and the most advanced/least advanced pawn row per file, for each side
  const files = [null, new Int8Array(8), new Int8Array(8)];
  let heavy = 0; // queens and minor pieces, to tell the end game
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const kind = p & 7;
    const c = colorOf(p);
    const sq = c === WHITE ? i : mirror(i);
    if (kind === KING) {
      kings[c] = i;
      continue;
    }
    mat[c] += VALUE[kind];
    pos[c] += PST[kind][sq];
    if (kind === PAWN) files[c][i & 7]++;
    else heavy += kind === QUEEN ? 3 : kind === ROOK ? 2 : 1;
    if (kind === BISHOP) bishops[c]++;
  }
  const endgame = heavy <= 6;
  for (const c of [WHITE, BLACK]) {
    const sq = c === WHITE ? kings[c] : mirror(kings[c]);
    pos[c] += endgame ? KING_END[sq] : PST[KING][sq];
    if (bishops[c] >= 2) pos[c] += 30;
    for (let f = 0; f < 8; f++) if (files[c][f] > 1) pos[c] -= 12 * (files[c][f] - 1);
  }
  // passed pawns (no pawn of the other side ahead on its file or the files beside it) and rooks on open files
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const kind = p & 7;
    if (kind !== PAWN && kind !== ROOK) continue;
    const c = colorOf(p);
    const f = i & 7;
    if (kind === ROOK) {
      if (!files[c][f]) pos[c] += files[other(c)][f] ? 8 : 16;
      continue;
    }
    const r = i >> 3;
    const foe = other(c);
    let free = true;
    for (let df = -1; df <= 1 && free; df++) {
      const ff = f + df;
      if (ff < 0 || ff > 7 || !files[foe][ff]) continue;
      for (let rr = c === WHITE ? r - 1 : r + 1; rr >= 0 && rr < 8; rr += c === WHITE ? -1 : 1) {
        if (board[rr * 8 + ff] === (foe === BLACK ? PAWN + 8 : PAWN)) {
          free = false;
          break;
        }
      }
    }
    if (free) pos[c] += PASSED[c === WHITE ? 7 - r : r] * (endgame ? 2 : 1);
  }
  let s = mat[WHITE] - mat[BLACK] + pos[WHITE] - pos[BLACK];
  // a won ending: drive the other king to the edge and bring the own king close
  const lead = mat[WHITE] - mat[BLACK];
  if (endgame && Math.abs(lead) >= 400) {
    const strong = lead > 0 ? WHITE : BLACK;
    const weak = other(strong);
    const push = edge(kings[weak]) * 24 + (7 - dist(kings[WHITE], kings[BLACK])) * 10;
    s += strong === WHITE ? push : -push;
  }
  return player === WHITE ? s : -s;
}

// ---------- Zobrist keys: two 32-bit halves per position ----------

const zr = mulberry32(0x5eed1234);
const z32 = () => (zr() * 4294967296) | 0;
const ZP_LO = new Int32Array(16 * 64).map(z32);
const ZP_HI = new Int32Array(16 * 64).map(z32);
const ZC_LO = new Int32Array(16).map(z32);
const ZC_HI = new Int32Array(16).map(z32);
const ZE_LO = new Int32Array(8).map(z32);
const ZE_HI = new Int32Array(8).map(z32);
const ZS_LO = z32();
const ZS_HI = z32();

/** The key of a working copy, from scratch (into s.lo and s.hi). */
export function hashOf(s) {
  let lo = 0;
  let hi = 0;
  for (let i = 0; i < 64; i++) {
    const p = s.board[i];
    if (!p) continue;
    lo ^= ZP_LO[p * 64 + i];
    hi ^= ZP_HI[p * 64 + i];
  }
  lo ^= ZC_LO[s.castling];
  hi ^= ZC_HI[s.castling];
  if (s.ep >= 0) {
    lo ^= ZE_LO[s.ep & 7];
    hi ^= ZE_HI[s.ep & 7];
  }
  if (s.turn === BLACK) {
    lo ^= ZS_LO;
    hi ^= ZS_HI;
  }
  s.lo = lo;
  s.hi = hi;
  return s;
}

/** makeMove with the key kept up to date; the undo keeps the old key. */
function mk(s, m) {
  const me = s.turn;
  let lo = s.lo ^ ZC_LO[s.castling] ^ ZS_LO;
  let hi = s.hi ^ ZC_HI[s.castling] ^ ZS_HI;
  if (s.ep >= 0) {
    lo ^= ZE_LO[s.ep & 7];
    hi ^= ZE_HI[s.ep & 7];
  }
  const p = m.piece;
  lo ^= ZP_LO[p * 64 + m.from];
  hi ^= ZP_HI[p * 64 + m.from];
  if (m.captured) {
    const at = m.flag === FLAG_EP ? m.to + (me === WHITE ? 8 : -8) : m.to;
    lo ^= ZP_LO[m.captured * 64 + at];
    hi ^= ZP_HI[m.captured * 64 + at];
  }
  const placed = m.promo ? (me === BLACK ? m.promo + 8 : m.promo) : p;
  lo ^= ZP_LO[placed * 64 + m.to];
  hi ^= ZP_HI[placed * 64 + m.to];
  if (m.flag === FLAG_CASTLE_K || m.flag === FLAG_CASTLE_Q) {
    const rook = me === BLACK ? ROOK + 8 : ROOK;
    const [a, b] = m.flag === FLAG_CASTLE_K ? [m.to + 1, m.to - 1] : [m.to - 2, m.to + 1];
    lo ^= ZP_LO[rook * 64 + a] ^ ZP_LO[rook * 64 + b];
    hi ^= ZP_HI[rook * 64 + a] ^ ZP_HI[rook * 64 + b];
  }
  const u = makeMove(s, m);
  u.lo = s.lo;
  u.hi = s.hi;
  lo ^= ZC_LO[s.castling];
  hi ^= ZC_HI[s.castling];
  if (s.ep >= 0) {
    lo ^= ZE_LO[s.ep & 7];
    hi ^= ZE_HI[s.ep & 7];
  }
  s.lo = lo;
  s.hi = hi;
  return u;
}
function unmk(s, m, u) {
  unmakeMove(s, m, u);
  s.lo = u.lo;
  s.hi = u.hi;
}

// ---------- the transposition table ----------

const TT_SIZE = 1 << 18;
const TT_MASK = TT_SIZE - 1;
const EXACT = 1;
const LOWER = 2; // the score is at least this (a cut)
const UPPER = 3; // the score is at most this
const tt = {
  lo: new Int32Array(TT_SIZE),
  hi: new Int32Array(TT_SIZE),
  score: new Int32Array(TT_SIZE),
  move: new Int32Array(TT_SIZE), // from | to << 6 | promo << 12, -1: none
  depth: new Int8Array(TT_SIZE),
  flag: new Int8Array(TT_SIZE), // 0: empty
};
const encode = (m) => (m ? m.from | (m.to << 6) | (m.promo << 12) : -1);
const isMove = (m, code) => code >= 0 && m.from === (code & 63) && m.to === ((code >> 6) & 63) && m.promo === code >> 12;
// mate scores are kept as "mate in so many plies from here", so they stay true wherever the position is met
const toTT = (score, ply) => (score > MATE - 1000 ? score + ply : score < -MATE + 1000 ? score - ply : score);
const fromTT = (score, ply) => (score > MATE - 1000 ? score - ply : score < -MATE + 1000 ? score + ply : score);

function ttStore(s, depth, flag, score, move, ply) {
  const i = s.lo & TT_MASK;
  // keep the deeper entry of the same position; a new position always takes the slot
  if (tt.flag[i] && tt.lo[i] === s.lo && tt.hi[i] === s.hi && tt.depth[i] > depth && flag !== EXACT) return;
  tt.lo[i] = s.lo;
  tt.hi[i] = s.hi;
  tt.score[i] = toTT(score, ply);
  tt.move[i] = encode(move);
  tt.depth[i] = depth;
  tt.flag[i] = flag;
}
/** Forget every position (a new game, or the tests). */
export function clearTable() {
  tt.flag.fill(0);
}

let lastGame = [];
/**
 * Before a search of a game given as its moves: the table is kept while the game only grows, and forgotten when
 * it does not (an undo, another game), because a score can depend on the positions that came before (repetition).
 */
export function noteGame(moves) {
  const grows = moves.length >= lastGame.length && lastGame.every((m, i) => moves[i] === m);
  if (!grows) clearTable();
  lastGame = moves.slice();
}

// ---------- the search ----------

class OutOfNodes extends Error {}

function tick(ctx) {
  if (++ctx.nodes > ctx.budget) throw new OutOfNodes();
  if ((ctx.nodes & 1023) === 0 && now() > ctx.deadline) throw new OutOfNodes();
}

function order(moves, ctx, ply, ttMove) {
  const k = ctx.killers[ply];
  for (const m of moves) {
    let s;
    if (isMove(m, ttMove)) s = 1e9;
    else if (m.captured || m.promo) s = 1e7 + VALUE[m.captured & 7] * 10 - VALUE[m.piece & 7] / 10 + (m.promo ? VALUE[m.promo] * 10 : 0);
    else if (k && (isMove(m, k[0]) || isMove(m, k[1]))) s = 9e6;
    else s = ctx.history[m.from * 64 + m.to];
    m.order = s;
  }
  return moves.sort((a, b) => b.order - a.order);
}

/** Has this position come before, with the same side to move, since the last capture or pawn move? */
function repeated(s, ctx) {
  const n = ctx.keys.length;
  for (let i = n - 3, stop = Math.max(0, n - 1 - s.half); i >= stop; i -= 2) {
    if (ctx.keys[i] === s.lo && ctx.keysHi[i] === s.hi) return true;
  }
  return false;
}

/** Only captures (and promotions) until the position is quiet: no piece left hanging at the end. */
function quiesce(s, alpha, beta, ctx, qdepth) {
  tick(ctx);
  const stand = evaluate(s.board, s.turn);
  if (stand >= beta || qdepth <= 0) return stand;
  if (stand > alpha) alpha = stand;
  let best = stand;
  const me = s.turn;
  const moves = order(pseudoMoves(s, [], true), ctx, 63, -1);
  for (const m of moves) {
    // a capture that cannot bring the score back near alpha is not worth a look
    if (!m.promo && stand + VALUE[m.captured & 7] + 200 < alpha) continue;
    const u = mk(s, m);
    if (attacked(s, s.kings[me], s.turn)) {
      unmk(s, m, u);
      continue;
    }
    const score = -quiesce(s, -beta, -alpha, ctx, qdepth - 1);
    unmk(s, m, u);
    if (score > best) {
      best = score;
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
  }
  return best;
}

/** Does the side to move have more than a king and pawns (a null move is safe only then)? */
function hasPieces(s) {
  const add = s.turn === BLACK ? 8 : 0;
  for (let i = 0; i < 64; i++) {
    const p = s.board[i];
    if (p && p - add >= KNIGHT && p - add <= QUEEN) return true;
  }
  return false;
}

function search(s, depth, alpha, beta, ctx, ply, allowNull) {
  tick(ctx);
  if (ply && repeated(s, ctx)) return 0;
  const me = s.turn;
  const check = inCheck(s, me);
  // fifty moves: a draw, unless this very position is mate (mate comes first)
  const fifty = ply && s.half >= 100;
  if (fifty && !check) return 0;
  if (check) depth++; // a check is looked at one ply further
  if (depth <= 0) return quiesce(s, alpha, beta, ctx, 8);
  const i = s.lo & TT_MASK;
  let ttMove = -1;
  if (tt.flag[i] && tt.lo[i] === s.lo && tt.hi[i] === s.hi) {
    ttMove = tt.move[i];
    if (ply && tt.depth[i] >= depth) {
      const v = fromTT(tt.score[i], ply);
      const f = tt.flag[i];
      if (f === EXACT || (f === LOWER && v >= beta) || (f === UPPER && v <= alpha)) return v;
    }
  }
  // the null move: if passing still keeps the score above beta, a real move surely does
  if (allowNull && !check && depth >= 3 && ply && beta < MATE - 1000 && hasPieces(s) && evaluate(s.board, me) >= beta) {
    const ep = s.ep;
    const lo = s.lo;
    const hi = s.hi;
    s.lo ^= ZS_LO ^ (ep >= 0 ? ZE_LO[ep & 7] : 0);
    s.hi ^= ZS_HI ^ (ep >= 0 ? ZE_HI[ep & 7] : 0);
    s.ep = -1;
    s.turn = other(me);
    ctx.keys.push(s.lo);
    ctx.keysHi.push(s.hi);
    const half = s.half;
    s.half = 0; // nothing before a null move counts as a repetition
    let score;
    try {
      score = -search(s, depth - 3, -beta, -beta + 1, ctx, ply + 1, false);
    } finally {
      s.half = half;
      ctx.keys.pop();
      ctx.keysHi.pop();
      s.turn = me;
      s.ep = ep;
      s.lo = lo;
      s.hi = hi;
    }
    if (score >= beta) return beta;
  }
  const moves = order(pseudoMoves(s), ctx, ply, ttMove);
  const alpha0 = alpha;
  let best = -INF;
  let bestMove = null;
  let legal = 0;
  for (const m of moves) {
    const u = mk(s, m);
    if (attacked(s, s.kings[me], s.turn)) {
      unmk(s, m, u);
      continue;
    }
    legal++;
    if (fifty) {
      unmk(s, m, u);
      return 0; // in check but not mated: the fifty moves are a draw
    }
    ctx.keys.push(s.lo);
    ctx.keysHi.push(s.hi);
    let score;
    try {
      if (legal === 1) score = -search(s, depth - 1, -beta, -alpha, ctx, ply + 1, true);
      else {
        // a late quiet move is first looked at less deep with a null window; only a surprise gets the full look
        const quiet = !m.captured && !m.promo && !check;
        const r = quiet && depth >= 3 && legal > 3 && !inCheck(s, s.turn) ? (legal > 10 && depth >= 5 ? 2 : 1) : 0;
        score = -search(s, depth - 1 - r, -alpha - 1, -alpha, ctx, ply + 1, true);
        // a surprise is looked at again with the full window: always after a shallower look, and always in a
        // node with a real window (a null-window bound is not to be trusted as a cut there)
        if (score > alpha && (r || beta > alpha + 1)) score = -search(s, depth - 1, -beta, -alpha, ctx, ply + 1, true);
      }
    } finally {
      ctx.keys.pop();
      ctx.keysHi.pop();
      unmk(s, m, u);
    }
    if (score > best) {
      best = score;
      bestMove = m;
      if (score > alpha) {
        alpha = score;
        if (alpha >= beta) {
          if (!m.captured && !m.promo) {
            const k = (ctx.killers[ply] ||= [-1, -1]);
            const code = encode(m);
            if (k[0] !== code) {
              k[1] = k[0];
              k[0] = code;
            }
            ctx.history[m.from * 64 + m.to] += depth * depth;
          }
          break;
        }
      }
    }
  }
  if (!legal) return check ? -MATE + ply : 0; // mate (the sooner, the worse) or stalemate
  ttStore(s, depth, best <= alpha0 ? UPPER : best >= beta ? LOWER : EXACT, best, bestMove, ply);
  return best;
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/**
 * The computer's look at a position: { move, score (for the side to move), depth (the deepest search that
 * finished), nodes, ms }, or move null when it has none. `pos` is a position from schaak.js; `opts.history`
 * the earlier positions of the game (oldest first; a move back into one of them counts as a draw),
 * `opts.plies` how many moves were played (the opening's variety), `opts.nodes`, `opts.ms`, `opts.depth` and
 * `opts.noise` override the level's.
 */
export function analyse(pos, level, rand = Math.random, opts = {}) {
  const t0 = now();
  const set = SEARCH[level] || SEARCH.sterk;
  const s = hashOf(workCopy(pos));
  const me = s.turn;
  const moves = [];
  for (const m of pseudoMoves(s)) {
    const u = mk(s, m);
    if (!attacked(s, s.kings[me], s.turn)) moves.push(m);
    unmk(s, m, u);
  }
  const out = (move, score, depth, nodes) => ({ move, score, depth, nodes, ms: Math.round(now() - t0) });
  if (!moves.length) return out(null, 0, 0, 0);
  const keys = [];
  const keysHi = [];
  for (const p of Array.isArray(opts.history) ? opts.history.slice(-120) : []) {
    const h = hashOf(workCopy(p));
    keys.push(h.lo);
    keysHi.push(h.hi);
  }
  keys.push(s.lo);
  keysHi.push(s.hi);
  const ctx = {
    nodes: 0, budget: opts.nodes ?? set.nodes, deadline: t0 + (opts.ms ?? set.ms), killers: [],
    history: new Int32Array(64 * 64), keys, keysHi,
  };
  if (moves.length === 1) return out(moves[0], 0, 0, 0);
  const maxDepth = opts.depth ?? set.depth;
  const opening = (opts.plies ?? 99) < set.openingPlies;
  const noise = opts.noise ?? (opening ? set.openingNoise : set.noise);
  const jitter = new Map(moves.map((m) => [m, noise ? Math.round((rand() * 2 - 1) * noise) : 0]));
  let bestMoves = [moves[0]];
  let bestScore = 0;
  let done = 0;
  let prev = -1;
  for (let depth = 1; depth <= maxDepth; depth++) {
    try {
      let best = -INF;
      const scored = [];
      for (const m of order(moves.slice(), ctx, 0, prev)) {
        const u = mk(s, m);
        keys.push(s.lo);
        keysHi.push(s.hi);
        let score;
        try {
          // with noise every move within twice the noise of the best needs a true score; without, a null
          // window shows that a later move is no better (principal variation search)
          const floor = noise ? best - 2 * noise - 1 : best;
          if (best === -INF) score = -search(s, depth - 1, -INF, INF, ctx, 1, true);
          else {
            score = -search(s, depth - 1, -floor - 1, -floor, ctx, 1, true);
            // no better than the floor: out of the running (its score is only a bound, it must never tie)
            if (score > floor) score = -search(s, depth - 1, -INF, -floor, ctx, 1, true);
            else score = -INF;
          }
        } finally {
          keys.pop();
          keysHi.pop();
          unmk(s, m, u);
        }
        scored.push([m, score]);
        if (score > best) best = score;
      }
      // the best after the noise; equally good moves: one at random, so games differ
      let top = -INF;
      let found = [];
      for (const [m, score] of scored) {
        const v = score + jitter.get(m);
        if (v > top) {
          top = v;
          found = [m];
        } else if (v === top) found.push(m);
      }
      bestMoves = found;
      bestScore = best;
      done = depth;
      prev = encode(scored.reduce((a, b) => (b[1] > a[1] ? b : a))[0]);
      if (Math.abs(best) >= MATE - 1000) break; // a sure mate, for either side: no need to look further
    } catch (err) {
      if (!(err instanceof OutOfNodes)) throw err;
      break; // the budget is spent: keep the last depth that finished
    }
  }
  return out(pick(bestMoves, rand), bestScore, done, ctx.nodes);
}

/** The move the computer plays at `level` (see analyse), or null when it has none. */
export function chooseMove(pos, level, rand = Math.random, opts = {}) {
  return analyse(pos, level, rand, opts).move;
}

/** The hint: the move Normaal would play, without its noise. */
export function hintMove(pos, rand = Math.random, opts = {}) {
  return chooseMove(pos, HINT_LEVEL, rand, { noise: 0, ...opts });
}

/** The key after a move, kept up to date move by move as the search does (the tests compare it with hashOf). */
export function keyAfter(pos, m) {
  const s = hashOf(workCopy(pos));
  mk(s, m);
  return { lo: s.lo, hi: s.hi };
}
