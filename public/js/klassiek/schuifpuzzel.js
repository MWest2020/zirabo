// Schuifpuzzel (flag 'schuifpuzzel'): the sliding tile puzzle. A square of n × n places with one of them
// empty; slide tiles into the empty place until they stand in order (1 at the top left, the empty place
// at the bottom right). Pure rules, no DOM: the deal (always solvable, by the parity rule), the slide,
// the solved check. The same seed gives the same puzzle everywhere (rng.js: 32-bit integers only).
import { makeRng } from './rng.js';
import { PICTURES } from './legpuzzel.js';

export const SCHUIF_LEVELS = ['3', '4', '5'];
export const SCHUIF_LABELS = { 3: '3×3', 4: '4×4', 5: '5×5' };
/** The two looks of the tiles: a picture of our own (Legpuzzel's six) or numbers. */
export const MODES = ['plaat', 'cijfers'];

/** The size of a level: 3, 4 or 5. */
export function sizeOf(level) {
  const n = Number(level);
  if (!SCHUIF_LEVELS.includes(String(level))) throw new Error(`schuifpuzzel: no level ${level}`);
  return n;
}

/** The solved board: 1 … n²−1 in reading order, the empty place (0) last. */
export const solved = (n) => Array.from({ length: n * n }, (_, i) => (i === n * n - 1 ? 0 : i + 1));

/** True when every tile stands in its place. */
export function isSolved(tiles) {
  const n = tiles.length;
  for (let i = 0; i < n - 1; i++) if (tiles[i] !== i + 1) return false;
  return tiles[n - 1] === 0;
}

/** The number of tiles not in their place (the empty place not counted). */
export function misplaced(tiles) {
  let k = 0;
  for (let i = 0; i < tiles.length; i++) if (tiles[i] && tiles[i] !== i + 1) k++;
  return k;
}

/**
 * Whether a board can be solved: the parity of the permutation (the empty place counted as tile n²)
 * plus the distance of the empty place from its own place (bottom right) must be even. Every slide
 * swaps the empty place with one tile (the parity flips) and moves it one step (the distance flips),
 * so the sum's parity never changes; the solved board has 0 + 0.
 */
export function solvable(tiles, n = Math.round(Math.sqrt(tiles.length))) {
  const a = tiles.map((t) => (t === 0 ? n * n : t));
  let inv = 0;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++;
  const e = tiles.indexOf(0);
  const dist = (n - 1 - Math.floor(e / n)) + (n - 1 - (e % n));
  return (inv + dist) % 2 === 0;
}

/** A board is n² distinct numbers 0 … n²−1. */
export function validTiles(tiles, n) {
  if (!Array.isArray(tiles) || tiles.length !== n * n) return false;
  const seen = new Set(tiles);
  return seen.size === n * n && tiles.every((t) => Number.isInteger(t) && t >= 0 && t < n * n);
}

/**
 * A puzzle: a seeded shuffle of the whole board, made solvable by swapping two tiles when the parity
 * says it is not (Mark, 18 Dec 2026: "een slider puzzle"). Never solved at the start and at least half
 * the tiles out of place. The picture (for the picture look) comes from the same seed.
 */
export function generateSchuif(seed, level, pictures = PICTURES) {
  const n = sizeOf(level);
  const rng = makeRng(`schuifpuzzel:${seed}:${n}`);
  const picture = pictures[makeRng(`schuifpuzzel:${seed}`).int(pictures.length)];
  for (;;) {
    const tiles = rng.shuffle(solved(n));
    if (!solvable(tiles, n)) {
      // swap the first two tiles that are not the empty place: the parity flips, the empty place stays
      const [x, y] = tiles.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
      [tiles[x], tiles[y]] = [tiles[y], tiles[x]];
    }
    if (!isSolved(tiles) && misplaced(tiles) >= Math.ceil((n * n - 1) / 2)) return { seed, level: String(level), n, tiles, picture };
  }
}

/** Row and column of a place. */
export const rc = (i, n) => ({ row: Math.floor(i / n), col: i % n });

/**
 * The tiles that slide when the tile at place i is moved: every tile between it and the empty place, in
 * the same row or column (nearest to the empty place first). Empty when i is not in line with it.
 */
export function slideLine(tiles, n, i) {
  const e = tiles.indexOf(0);
  if (i === e || i < 0 || i >= tiles.length) return [];
  const a = rc(i, n);
  const b = rc(e, n);
  if (a.row !== b.row && a.col !== b.col) return [];
  const step = a.row === b.row ? Math.sign(i - e) : Math.sign(i - e) * n;
  const out = [];
  for (let k = e + step; ; k += step) {
    out.push(k);
    if (k === i) break;
  }
  return out;
}

/** The board after sliding the tile at place i (and those between it and the empty place) one place. */
export function slide(tiles, n, i) {
  const line = slideLine(tiles, n, i);
  if (!line.length) return null;
  const out = tiles.slice();
  let hole = out.indexOf(0);
  for (const k of line) {
    out[hole] = out[k];
    out[k] = 0;
    hole = k;
  }
  return { tiles: out, moved: line.length };
}

/**
 * The tile an arrow key moves: the one beside the empty place, opposite the arrow (ArrowLeft moves the
 * tile right of the empty place to the left). -1 when there is none.
 */
export function tileForArrow(tiles, n, key) {
  const e = tiles.indexOf(0);
  const { row, col } = rc(e, n);
  const from = { ArrowLeft: [0, 1], ArrowRight: [0, -1], ArrowUp: [1, 0], ArrowDown: [-1, 0] }[key];
  if (!from) return -1;
  const r = row + from[0];
  const c = col + from[1];
  return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1;
}

/** Which way the tile at place i goes when it slides: 'left', 'right', 'up', 'down' or ''. */
export function slideDirection(tiles, n, i) {
  const line = slideLine(tiles, n, i);
  if (!line.length) return '';
  const e = tiles.indexOf(0);
  const a = rc(i, n);
  const b = rc(e, n);
  if (a.row === b.row) return a.col > b.col ? 'left' : 'right';
  return a.row > b.row ? 'up' : 'down';
}

/**
 * The part of the picture a tile shows, as CSS background values for a tile of the board: the picture
 * cut to a square in the middle (its shorter side), then into n × n. `t`: the tile's number (1 … n²−1;
 * the empty place's part is the bottom right one).
 */
export function pictureSlice(picture, n, t) {
  const home = (t === 0 ? n * n : t) - 1;
  const { row, col } = rc(home, n);
  const side = Math.min(picture.w, picture.h);
  // the whole picture's size as a share of the board, and the offset of the square in it
  const sw = (picture.w / side) * 100 * n;
  const sh = (picture.h / side) * 100 * n;
  const ox = ((picture.w - side) / 2 / side) * n; // in tiles
  const oy = ((picture.h - side) / 2 / side) * n;
  const px = (x, size) => (size === 100 ? 0 : (x / (size / 100 - 1)) * 100);
  return {
    size: `${r3(sw)}% ${r3(sh)}%`,
    position: `${r3(px(col + ox, sw))}% ${r3(px(row + oy, sh))}%`,
  };
}

const r3 = (x) => Math.round(x * 1000) / 1000;
