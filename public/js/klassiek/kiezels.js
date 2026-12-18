// Kiezels: Cortibo's calm falling-pebbles game (rules only, no DOM; kiezels-app.js draws it).
//
// The rules (docs/design.md#kiezels-17-dec-2026):
// - Groups of FOUR pebbles fall into a tray 11 wide and 18 high: the seven ways four cells can join
//   side by side (a straight four, a square, and the five bent ones). Each group has its own colour,
//   and each colour carries its own mark (dot, ring, bar, cross, triangle, two dots, diamond), so the
//   colours never need to be told apart by eye.
// - A group turns a quarter at a time inside its own box (4 turns); against a wall, the floor or
//   other pebbles it tries a few small shifts before it gives up.
// - A full row clears and the rows above it move down as a whole (no pebble rolls by itself). More
//   rows at once count more.
// - The pace is fixed per level and never speeds up during a game.
// The order of the groups follows from the seed (rng.js): a bag of the seven, shuffled, then the
// next bag. A game can therefore be saved and picked up again from its counter alone.
import { makeRng } from './rng.js';

export const W = 11;
export const H = 18;
export const KZ_LEVELS = ['rustig', 'gewoon', 'vlot'];
export const KZ_LABELS = { rustig: 'Rustig', gewoon: 'Gewoon', vlot: 'Vlot' };
/** Milliseconds per row the group falls by itself, per level: fixed for the whole game. */
export const KZ_SPEED = { rustig: 1000, gewoon: 700, vlot: 450 };

/**
 * The seven groups of four, each in its own square box (size `n`), as [row, column] cells of the box
 * in their first turn. The name is the letter the group looks like; the colour is its own (1..7).
 */
export const SHAPES = Object.freeze({
  i: { n: 4, colour: 1, cells: [[1, 0], [1, 1], [1, 2], [1, 3]] },
  o: { n: 2, colour: 2, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  t: { n: 3, colour: 3, cells: [[0, 1], [1, 0], [1, 1], [1, 2]] },
  s: { n: 3, colour: 4, cells: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  z: { n: 3, colour: 5, cells: [[0, 0], [0, 1], [1, 1], [1, 2]] },
  j: { n: 3, colour: 6, cells: [[0, 0], [1, 0], [1, 1], [1, 2]] },
  l: { n: 3, colour: 7, cells: [[0, 2], [1, 0], [1, 1], [1, 2]] },
});
export const SHAPE_NAMES = Object.keys(SHAPES);
export const COLOURS = SHAPE_NAMES.length;

/** Points for a group that rests, and for 1, 2, 3 or 4 rows cleared at once. */
export const LOCK_POINTS = 1;
export const ROW_POINTS = [0, 10, 30, 60, 100];

/** Small shifts [rows, columns] a turn tries, in this order, when its own place is taken. */
export const KICKS = [[0, 0], [0, -1], [0, 1], [-1, 0], [0, -2], [0, 2], [1, 0], [-2, 0], [2, 0], [-1, -1], [-1, 1]];

/** The cells of `shape` after `rot` quarter turns clockwise inside its box. */
export function cellsOf(shape, rot) {
  const { n, cells } = SHAPES[shape];
  let out = cells.map(([r, c]) => [r, c]);
  for (let k = 0; k < ((rot % 4) + 4) % 4; k++) out = out.map(([r, c]) => [c, n - 1 - r]);
  return out;
}

/** The `i`-th group of the game with this seed: { shape, colour, rot, cells }. Every seven in a row hold each group once. */
export function pieceAt(seed, i) {
  const bag = Math.floor(i / COLOURS);
  const order = makeRng(`kiezels:${seed}:zak:${bag}`).shuffle(SHAPE_NAMES);
  const shape = order[i % COLOURS];
  return { shape, colour: SHAPES[shape].colour, rot: 0, cells: cellsOf(shape, 0) };
}

const at = (board, r, c) => board[r * W + c];

/** True when the cells fit with their box at (r, c): inside the tray and on empty places. */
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

/** Where a group enters: its box in the middle, its top pebble on the top row. */
export function spawnPlace(shape) {
  const cells = cellsOf(shape, 0);
  return { r: -Math.min(...cells.map(([r]) => r)), c: Math.floor((W - SHAPES[shape].n) / 2) };
}

/** The group with counter `g.i` enters at the top middle; no room: the game is over. */
export function spawn(g) {
  const p = pieceAt(g.seed, g.i);
  g.piece = { ...p, ...spawnPlace(p.shape) };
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

/** A quarter turn (dir 1 clockwise, -1 the other way), trying the small shifts of KICKS. */
export function rotate(g, dir = 1) {
  const p = g.piece;
  if (g.over || !p || !SHAPES[p.shape]) return false;
  const rot = (((p.rot + dir) % 4) + 4) % 4;
  const cells = cellsOf(p.shape, rot);
  for (const [dr, dc] of KICKS) {
    if (fits(g.board, cells, p.r + dr, p.c + dc)) {
      Object.assign(p, { rot, cells, r: p.r + dr, c: p.c + dc });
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

/** The full rows of a board, top to bottom. */
export function fullRows(board) {
  const out = [];
  for (let r = 0; r < H; r++) if (board.slice(r * W, r * W + W).every(Boolean)) out.push(r);
  return out;
}

/** Takes out the full rows; every row above moves down as a whole. Returns the rows taken out. */
export function clearRows(board) {
  const full = fullRows(board);
  if (!full.length) return full;
  const keep = [];
  for (let r = 0; r < H; r++) if (!full.includes(r)) keep.push(board.slice(r * W, r * W + W));
  const rows = [...Array.from({ length: full.length }, () => new Array(W).fill(0)), ...keep];
  rows.forEach((row, r) => { for (let c = 0; c < W; c++) board[r * W + c] = row[c]; });
  return full;
}

/** Points for `n` rows cleared at once. */
export const rowPoints = (n) => ROW_POINTS[Math.min(n, ROW_POINTS.length - 1)] ?? 0;

/** The group rests: its pebbles join the board, full rows clear, the next group comes. */
export function settle(g) {
  const p = g.piece;
  for (const [dr, dc] of p.cells) g.board[(p.r + dr) * W + (p.c + dc)] = p.colour;
  const cleared = clearRows(g.board);
  const rows = cleared.length;
  const points = LOCK_POINTS + rowPoints(rows);
  g.score += points;
  g.rows += rows;
  g.i += 1;
  spawn(g);
  return { settled: true, cleared, rows, points, over: g.over };
}

/** The save format; a save of any other (older) format is not picked up. */
export const SAVE_VERSION = 2;

/** What to keep of a game (saveProgress), and back. */
export const snapshot = (g) => ({
  v: SAVE_VERSION, seed: g.seed, board: g.board.slice(), i: g.i, score: g.score, rows: g.rows,
  piece: { rot: g.piece.rot, r: g.piece.r, c: g.piece.c },
});

export function restore(saved, seed) {
  const ok = saved && saved.v === SAVE_VERSION && saved.seed === String(seed) && Array.isArray(saved.board) && saved.board.length === W * H
    && saved.board.every((v) => Number.isInteger(v) && v >= 0 && v <= COLOURS) && Number.isSafeInteger(saved.i) && saved.i >= 0;
  if (!ok) return null;
  const count = (v) => (Number.isSafeInteger(v) && v >= 0 ? v : 0);
  const g = { seed: String(seed), board: saved.board.slice(), i: saved.i, piece: null, score: count(saved.score), rows: count(saved.rows), over: false };
  spawn(g);
  // the falling group where it was, when that is still a fair place for it
  const sp = saved.piece;
  if (!g.over && sp && [sp.rot, sp.r, sp.c].every(Number.isInteger) && sp.rot >= 0 && sp.rot < 4) {
    const cells = cellsOf(g.piece.shape, sp.rot);
    if (fits(g.board, cells, sp.r, sp.c)) Object.assign(g.piece, { rot: sp.rot, cells, r: sp.r, c: sp.c });
  }
  return g;
}
