// Kiezels: Zirabo's own falling-pebbles game (rules only, no DOM; kiezels-app.js draws it).
//
// Our own rules (docs/design.md#kiezels-17-dec-2026):
// - Small groups of ONE to THREE pebbles fall into a narrow tray (8 wide, 14 high): a single pebble,
//   a pair, a straight three and a bent three. Every group has one of four colours; each colour also
//   carries its own mark (dot, ring, bar, cross), so the colours never need to be told apart by eye.
// - A full row clears. A full row in ONE colour counts three times.
// - After a clear every loose pebble rolls down on its own (pebbles, not rigid blocks), which can fill
//   another row: a chain, counted once more for every step.
// - The pace is fixed per level and never speeds up during a game.
// The order of the groups and their colours follow from the seed (rng.js), so a game can be saved and
// picked up again from its counter alone.
import { makeRng } from './rng.js';

export const W = 8;
export const H = 14;
export const COLOURS = 4;
export const KZ_LEVELS = ['rustig', 'gewoon', 'vlot'];
export const KZ_LABELS = { rustig: 'Rustig', gewoon: 'Gewoon', vlot: 'Vlot' };
/** Milliseconds per row the group falls by itself, per level: fixed for the whole game. */
export const KZ_SPEED = { rustig: 1000, gewoon: 700, vlot: 450 };

/** The four groups, as [row, column] offsets around their turning pebble (0, 0). */
export const SHAPES = Object.freeze({
  een: [[0, 0]],
  twee: [[0, 0], [0, 1]],
  drie: [[0, -1], [0, 0], [0, 1]],
  hoek: [[0, 0], [0, 1], [1, 0]],
});
/** One bag of eight: every group twice. */
const BAG = ['een', 'een', 'twee', 'twee', 'drie', 'drie', 'hoek', 'hoek'];

export const ROW_POINTS = 10;
export const MONO_FACTOR = 3;
export const LOCK_POINTS = 1;

/** The `i`-th group of the game with this seed: { shape, colour (1..4), cells }. */
export function pieceAt(seed, i) {
  const bag = Math.floor(i / BAG.length);
  const order = makeRng(`kiezels:${seed}:bag:${bag}`).shuffle(BAG);
  const shape = order[i % BAG.length];
  const colour = makeRng(`kiezels:${seed}:kleur:${i}`).int(COLOURS) + 1;
  return { shape, colour, cells: SHAPES[shape].map(([r, c]) => [r, c]) };
}

/** A group turned a quarter clockwise around its turning pebble. */
export const turned = (cells) => cells.map(([r, c]) => [c, 0 - r]); // 0 - r: never -0

const at = (board, r, c) => board[r * W + c];

/** True when the group fits at (r, c): inside the tray and on empty places. */
export function fits(board, cells, r, c) {
  return cells.every(([dr, dc]) => {
    const rr = r + dr;
    const cc = c + dc;
    return rr >= 0 && rr < H && cc >= 0 && cc < W && !at(board, rr, cc);
  });
}

/** A new game: an empty tray, the first group at the top, the next one waiting. */
export function newGame(seed) {
  const g = { seed: String(seed), board: new Array(W * H).fill(0), i: 0, piece: null, score: 0, rows: 0, over: false };
  spawn(g);
  return g;
}

/** The group with counter `g.i` enters at the top middle; no room: the game is over. */
export function spawn(g) {
  const p = pieceAt(g.seed, g.i);
  const top = Math.max(0, -Math.min(...p.cells.map(([r]) => r)));
  g.piece = { ...p, r: top, c: 3 };
  if (!fits(g.board, p.cells, g.piece.r, g.piece.c)) g.over = true;
  return g;
}

/** The group after the one falling now (the preview). */
export const nextPiece = (g) => pieceAt(g.seed, g.i + 1);

/** Sideways by one column (`dc` -1 or 1). Returns true when it moved. */
export function move(g, dc) {
  const p = g.piece;
  if (g.over || !p || !fits(g.board, p.cells, p.r, p.c + dc)) return false;
  p.c += dc;
  return true;
}

/** A quarter turn clockwise; against a wall, the top or a pebble it shifts one or two columns, or a row. */
export function rotate(g) {
  const p = g.piece;
  if (g.over || !p || p.shape === 'een') return false;
  const cells = turned(p.cells);
  for (const [dr, dc] of [[0, 0], [0, -1], [0, 1], [0, -2], [0, 2], [1, 0], [-1, 0]]) {
    if (fits(g.board, cells, p.r + dr, p.c + dc)) {
      p.cells = cells;
      p.r += dr;
      p.c += dc;
      return true;
    }
  }
  return false;
}

/**
 * One row down. When it cannot fall any further it settles: { moved: false, ...settle() };
 * otherwise { moved: true }.
 */
export function step(g) {
  const p = g.piece;
  if (g.over || !p) return { moved: false, over: g.over };
  if (fits(g.board, p.cells, p.r + 1, p.c)) {
    p.r += 1;
    return { moved: true };
  }
  return { moved: false, ...settle(g) };
}

/** Straight down to where it lands, and settle there. */
export function drop(g) {
  const p = g.piece;
  if (g.over || !p) return { moved: false, over: g.over };
  let n = 0;
  while (fits(g.board, p.cells, p.r + 1, p.c)) { p.r += 1; n++; }
  return { moved: n > 0, fell: n, ...settle(g) };
}

/** The full rows of a board, top to bottom: [{ row, mono }] (mono: every pebble one colour). */
export function fullRows(board) {
  const out = [];
  for (let r = 0; r < H; r++) {
    const row = board.slice(r * W, r * W + W);
    if (row.every(Boolean)) out.push({ row: r, mono: row.every((v) => v === row[0]) });
  }
  return out;
}

/** Every loose pebble rolls down its own column until it rests on the floor or another pebble. */
export function cascade(board) {
  for (let c = 0; c < W; c++) {
    const col = [];
    for (let r = H - 1; r >= 0; r--) if (at(board, r, c)) col.push(at(board, r, c));
    for (let r = H - 1, k = 0; r >= 0; r--, k++) board[r * W + c] = col[k] ?? 0;
  }
  return board;
}

/**
 * Clears full rows, lets the pebbles roll down, and repeats while that fills more rows. Returns the
 * steps: [{ rows: [row numbers], mono: count, points }]; step k (1, 2, …) counts k times.
 */
export function resolve(board) {
  const steps = [];
  for (let k = 1; ; k++) {
    const full = fullRows(board);
    if (!full.length) break;
    const mono = full.filter((f) => f.mono).length;
    const points = (full.length - mono + mono * MONO_FACTOR) * ROW_POINTS * k;
    for (const f of full) board.fill(0, f.row * W, f.row * W + W);
    cascade(board);
    steps.push({ rows: full.map((f) => f.row), mono, points });
  }
  return steps;
}

/** The group rests: its pebbles join the board, full rows clear (with chains), the next group comes. */
export function settle(g) {
  const p = g.piece;
  for (const [dr, dc] of p.cells) g.board[(p.r + dr) * W + (p.c + dc)] = p.colour;
  const steps = resolve(g.board);
  const rows = steps.reduce((n, s) => n + s.rows.length, 0);
  const points = LOCK_POINTS + steps.reduce((n, s) => n + s.points, 0);
  g.score += points;
  g.rows += rows;
  g.i += 1;
  spawn(g);
  return { settled: true, steps, rows, points, over: g.over };
}

const key = (cells) => JSON.stringify(cells.map(([r, c]) => [r, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]));

/** `cells` when they are one of the four turns of `shape`, else null. */
function turnOf(shape, cells) {
  const want = key(cells.filter((x) => Array.isArray(x) && x.length === 2 && x.every(Number.isInteger)));
  let t = shape;
  for (let k = 0; k < 4; k++, t = turned(t)) if (key(t) === want && cells.length === t.length) return t;
  return null;
}

/** What to keep of a game (saveProgress), and back. */
export const snapshot = (g) => ({ seed: g.seed, board: g.board.slice(), i: g.i, score: g.score, rows: g.rows, piece: { cells: g.piece.cells, r: g.piece.r, c: g.piece.c } });

export function restore(saved, seed) {
  const ok = saved && saved.seed === String(seed) && Array.isArray(saved.board) && saved.board.length === W * H
    && saved.board.every((v) => Number.isInteger(v) && v >= 0 && v <= COLOURS) && Number.isSafeInteger(saved.i) && saved.i >= 0;
  if (!ok) return null;
  const count = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
  const g = { seed: String(seed), board: saved.board.slice(), i: saved.i, piece: null, score: count(saved.score), rows: count(saved.rows), over: false };
  spawn(g);
  // the falling group where it was, when that is still a fair place for its own shape
  const sp = saved.piece;
  const turn = !g.over && sp && Array.isArray(sp.cells) ? turnOf(g.piece.cells, sp.cells) : null;
  if (turn && Number.isInteger(sp.r) && Number.isInteger(sp.c) && fits(g.board, turn, sp.r, sp.c)) {
    Object.assign(g.piece, { cells: turn, r: sp.r, c: sp.c });
  }
  return g;
}
