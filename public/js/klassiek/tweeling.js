// Verdubbel (id 'tweeling', called Tweeling until 18 Dec 2026): the rules (no DOM; tweeling-app.js draws them, the tests run them in node).
//
// A square board (4×4, 5×5 or 6×6). Every move slides all tiles as far as they go in one direction;
// two equal tiles that meet become one tile of twice the value, and its value is added to the score.
// A tile made in a move does not join again in that same move. After every move that changed the
// board, one new tile appears on an empty square: a 2, or now and then a 4. The game ends when no
// move changes the board. There is no last tile to reach: play on as long as it goes.
//
// The new tiles come from a seeded generator whose whole state is one 32-bit number (`rng` in the
// state), so a game is the same in every browser for the same seed, and undo can put the generator
// back too: an undone move never brings a different new tile.
import { hashString } from './rng.js';

export const TW_LEVELS = ['4', '5', '6'];
export const TW_LABELS = { 4: '4×4', 5: '5×5', 6: '6×6' };
export const DIRS = ['left', 'right', 'up', 'down'];

/** One step of mulberry32 on an explicit state: [a number in 0..2^32-1, the next state]. */
export function rand(state) {
  const a = (state + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [(t ^ (t >>> 14)) >>> 0, a];
}

/** The square indices of line `k` in the order tiles travel towards (first index = where they pile up). */
export function line(n, dir, k) {
  const out = [];
  for (let j = 0; j < n; j++) {
    if (dir === 'left') out.push(k * n + j);
    else if (dir === 'right') out.push(k * n + (n - 1 - j));
    else if (dir === 'up') out.push(j * n + k);
    else out.push((n - 1 - j) * n + k);
  }
  return out;
}

/** Slides one line (values, first = the wall): { values, gained }. Each tile joins at most once. */
export function slideLine(values) {
  const tiles = values.filter((v) => v > 0);
  const out = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      out.push(tiles[i] * 2);
      gained += tiles[i] * 2;
      i += 1;
    } else out.push(tiles[i]);
  }
  while (out.length < values.length) out.push(0);
  return { values: out, gained };
}

/** The whole board slid in `dir`: { cells, gained, moved }. `cells` is a new array. */
export function slide(cells, n, dir) {
  const next = cells.slice();
  let gained = 0;
  for (let k = 0; k < n; k++) {
    const idx = line(n, dir, k);
    const r = slideLine(idx.map((i) => cells[i]));
    idx.forEach((i, j) => { next[i] = r.values[j]; });
    gained += r.gained;
  }
  const moved = next.some((v, i) => v !== cells[i]);
  return { cells: next, gained, moved };
}

/** A new tile on a random empty square (2, or 4 one time in ten): { cells, rng, at } or null when full. */
export function spawn(cells, rng) {
  const empty = [];
  cells.forEach((v, i) => { if (!v) empty.push(i); });
  if (!empty.length) return null;
  const [r1, s1] = rand(rng);
  const [r2, s2] = rand(s1);
  const at = empty[r1 % empty.length];
  const next = cells.slice();
  next[at] = r2 % 10 === 0 ? 4 : 2;
  return { cells: next, rng: s2, at };
}

/** A fresh game for a seed and a board size: two tiles on the board. */
export function newGame(seed, level) {
  const n = Number(level);
  let s = { n, cells: new Array(n * n).fill(0), score: 0, rng: hashString(`tweeling:${seed}:${n}`), moves: 0 };
  for (let k = 0; k < 2; k++) {
    const r = spawn(s.cells, s.rng);
    s = { ...s, cells: r.cells, rng: r.rng };
  }
  return s;
}

/**
 * One move: the next state (with the new tile and `last`: where it landed, and `merged`: the squares
 * where two tiles became one), or null when the move changes nothing.
 */
export function move(state, dir) {
  const { n } = state;
  const r = slide(state.cells, n, dir);
  if (!r.moved) return null;
  const merged = [];
  for (let k = 0; k < n; k++) {
    const idx = line(n, dir, k);
    const before = idx.map((i) => state.cells[i]).filter(Boolean);
    let j = 0;
    for (let i = 0; i < before.length; i++, j++) {
      if (i + 1 < before.length && before[i] === before[i + 1]) { merged.push(idx[j]); i += 1; }
    }
  }
  const sp = spawn(r.cells, state.rng);
  return {
    ...state,
    cells: sp ? sp.cells : r.cells,
    rng: sp ? sp.rng : state.rng,
    score: state.score + r.gained,
    moves: state.moves + 1,
    last: sp ? sp.at : -1,
    merged,
  };
}

/** True while some move still changes the board (an empty square, or two equal neighbours). */
export function canMove(cells, n) {
  for (let i = 0; i < n * n; i++) {
    if (!cells[i]) return true;
    if (i % n < n - 1 && cells[i] === cells[i + 1]) return true;
    if (i + n < n * n && cells[i] === cells[i + n]) return true;
  }
  return false;
}

export const biggest = (cells) => cells.reduce((m, v) => Math.max(m, v), 0);

/** The colour step of a value (2 → 1, 4 → 2, ...), capped at 11; 0 for an empty square. */
export const tone = (v) => (v > 0 ? Math.min(11, Math.round(Math.log2(v))) : 0);

/** A saved state that fits a board of size n, else null (a broken or foreign save starts fresh). */
export function validState(s, n) {
  if (!s || s.n !== n || !Array.isArray(s.cells) || s.cells.length !== n * n) return null;
  const powers = s.cells.every((v) => v === 0 || (Number.isInteger(v) && v >= 2 && (v & (v - 1)) === 0));
  if (!powers || !Number.isInteger(s.score) || s.score < 0 || !Number.isInteger(s.rng)) return null;
  return { n, cells: s.cells.slice(), score: s.score, rng: s.rng >>> 0, moves: Number.isInteger(s.moves) ? s.moves : 0 };
}
