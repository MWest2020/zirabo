// Inlegwerk (flag 'inlegwerk'): a packing puzzle on a board of hexagons, like inlaid stone. The rules, the piece
// set, the solver, the generator and the hint; no page in here (inlegwerk-app.js).
//
// The set is our own, by one rule: every group of two to four hexagons that is its own mirror image (one of two,
// three of three, four of four) and four such groups of five. So a piece only ever needs turning, never flipping.
// Twelve pieces, 47 cells; a puzzle takes pieces out of the set that together fill its board exactly.
//
// One dial (IW_LEVELS): the board grows, and with it the number of pieces to place; two or three lie there already.
// A puzzle starts from a finished board (a seeded search), of which all but those few pieces are taken off, so it can
// always be solved; a choice is kept only when the solver finds exactly one way to finish it.
//
// Cells are axial (q, r), pointed hexagons in rows: x = q + r / 2 cell widths, y = r rows. A placement is
// { i, t, q, r }: piece i, turned t times 60 degrees clockwise, its first cell's origin moved to (q, r).
import { makeRng } from './rng.js';

/** The pieces: id, and the cells before any turn. The id also names its colour (--z-iw-<n>). */
export const PIECES = Object.freeze([
  { id: 'paar', cells: [[0, 0], [1, 0]] },
  { id: 'staaf3', cells: [[0, 0], [1, 0], [2, 0]] },
  { id: 'knik', cells: [[0, 0], [1, 0], [1, 1]] },
  { id: 'klaver', cells: [[0, 0], [1, 0], [0, 1]] },
  { id: 'staaf4', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  { id: 'ruit', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { id: 'schaal', cells: [[0, 0], [1, 0], [-1, 1], [1, 1]] },
  { id: 'ster', cells: [[0, 0], [1, 0], [-1, 1], [0, -1]] },
  { id: 'schip', cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]] },
  { id: 'hoef', cells: [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]] },
  { id: 'winkel', cells: [[0, 0], [1, 0], [2, 0], [-1, 1], [-2, 2]] },
  { id: 'steel', cells: [[0, 0], [1, 0], [2, 0], [-1, 1], [0, -1]] },
].map(Object.freeze));

/** The levels, easiest first: the middle row's length, the rows above and below it, the pieces to place. */
export const IW_LEVELS = Object.freeze(['makkelijk', 'normaal', 'moeilijk']);
export const IW_LABELS = Object.freeze({ makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' });
export const IW_DIAL = Object.freeze({
  makkelijk: Object.freeze({ wide: 6, side: 2, place: 4 }),
  normaal: Object.freeze({ wide: 7, side: 3, place: 7 }),
  moeilijk: Object.freeze({ wide: 8, side: 3, place: 8 }),
});

// ---------- hexagons ----------

/** Sixty degrees clockwise about (0, 0). */
export const turnCell = ([q, r]) => [-r, q + r];
/** The middle of a cell, in cell widths (a hexagon is 1 wide, 2/√3 high). */
export const ROW = Math.sqrt(3) / 2;
export const centre = ([q, r]) => ({ x: q + r / 2, y: r * ROW });

const key = (q, r) => `${q},${r}`;
/** A shape's cells moved so that the same shape always reads the same. */
const shapeKey = (cells) => {
  const s = [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return s.map(([q, r]) => key(q - s[0][0], r - s[0][1])).join(' ');
};

/** Piece i's cells after t turns. */
export function turned(i, t) {
  let c = PIECES[i].cells;
  for (let k = 0; k < ((t % 6) + 6) % 6; k++) c = c.map(turnCell);
  return c;
}
/** The turns of piece i that differ (a bar has three, the clover two). */
export const TURNS = Object.freeze(PIECES.map((_, i) => {
  const seen = new Set();
  return Object.freeze([0, 1, 2, 3, 4, 5].filter((t) => {
    const k = shapeKey(turned(i, t));
    return seen.has(k) ? false : seen.add(k);
  }));
}));
/** The next turn that looks different, clockwise (or back). */
export function nextTurn(i, t, step = 1) {
  const n = TURNS[i].length; // the turns that differ are always 0 .. n-1
  return (((t + step) % n) + n) % n;
}
/** The cells a placement covers. */
export const cellsOf = (p) => turned(p.i, p.t).map(([q, r]) => [q + p.q, r + p.r]);

// ---------- boards ----------

const boards = new Map();
/**
 * A level's board: its cells, row by row, and every way a piece can lie on it. A set of cells is a pair of 32-bit
 * numbers (lo, hi).
 */
export function board(level) {
  if (boards.has(level)) return boards.get(level);
  const { wide, side } = IW_DIAL[level];
  const cells = [];
  for (let r = -side; r <= side; r++) {
    for (let q = Math.max(0, -r); q < wide - Math.max(0, r); q++) cells.push([q, r]);
  }
  const at = new Map(cells.map(([q, r], k) => [key(q, r), k]));
  const lays = PIECES.map((_, i) => {
    const out = [];
    for (const t of TURNS[i]) {
      const shape = turned(i, t);
      for (let r = -side - 3; r <= side + 3; r++) {
        for (let q = -5; q <= wide + 5; q++) {
          const ks = shape.map(([a, b]) => at.get(key(a + q, b + r)));
          if (ks.some((k) => k === undefined)) continue;
          out.push({ i, t, q, r, ks, ...bits(ks) });
        }
      }
    }
    return out;
  });
  const b = { level, wide, side, cells, lays, full: bits(cells.map((_, k) => k)) };
  boards.set(level, b);
  return b;
}
function bits(ks) {
  let lo = 0; let hi = 0;
  for (const k of ks) if (k < 32) lo |= 1 << k; else hi |= 1 << (k - 32);
  return { lo, hi };
}

/** The placement as the board knows it (with its cells), or null when it does not lie wholly on the board. */
export function layOn(b, p) {
  if (!p || !PIECES[p.i]) return null;
  return b.lays[p.i].find((l) => l.t === p.t && l.q === p.q && l.r === p.r) ?? null;
}
/** The cells taken by placements, as a set of cells; null when two overlap or one is off the board. */
export function taken(b, placed) {
  let lo = 0; let hi = 0;
  const used = new Set();
  for (const p of placed) {
    const l = layOn(b, p);
    if (!l || used.has(p.i) || (l.lo & lo) || (l.hi & hi)) return null;
    used.add(p.i);
    lo |= l.lo; hi |= l.hi;
  }
  return { lo, hi };
}
export const free = (l, t) => !(l.lo & t.lo) && !(l.hi & t.hi);

// ---------- the solver ----------

/**
 * Fills what is left of board b with the pieces in `left` (each once), the cell with the fewest ways first.
 * Resolves { solutions (at most `limit`), sure }: sure is false when the search ran out of `budget` steps.
 * `rng` shuffles the ways, for the generator.
 */
export function solve(b, placed, left, { limit = 1, budget = 200000, rng = null } = {}) {
  const t0 = taken(b, placed);
  const solutions = [];
  if (!t0) return { solutions, sure: true, steps: 0 };
  const n = b.cells.length;
  const { lo: LO, hi: HI } = b.full;
  let steps = 0;
  let sure = true;
  const stack = [];
  const ways = new Uint16Array(n);
  // `live`: every placement still possible, of the pieces still to lay
  const go = (lo, hi, live, todo) => {
    if (!todo) {
      if (lo === LO && hi === HI) solutions.push(stack.map(plain));
      return solutions.length >= limit;
    }
    if (++steps > budget) { sure = false; return true; }
    ways.fill(0);
    let has = 0;
    for (const l of live) { has |= 1 << l.i; for (const k of l.ks) ways[k] += 1; }
    if (has !== todo) return false; // a piece with no place left
    let cell = -1;
    for (let k = 0; k < n; k++) {
      if (k < 32 ? lo & (1 << k) : hi & (1 << (k - 32))) continue;
      if (!ways[k]) return false; // a cell nothing can fill
      if (cell < 0 || ways[k] < ways[cell]) cell = k;
    }
    if (cell < 0) return false; // full with pieces left over: they did not add up
    const here = live.filter((l) => l.ks.includes(cell));
    for (const l of rng ? rng.shuffle(here) : here) {
      stack.push(l);
      const stop = go(lo | l.lo, hi | l.hi, live.filter((m) => m.i !== l.i && !(m.lo & l.lo) && !(m.hi & l.hi)), todo & ~(1 << l.i));
      stack.pop();
      if (stop) return true;
    }
    return false;
  };
  go(t0.lo, t0.hi, left.flatMap((i) => b.lays[i].filter((l) => free(l, t0))), left.reduce((a, i) => a | (1 << i), 0));
  return { solutions, sure, steps };
}
const plain = ({ i, t, q, r }) => ({ i, t, q, r });

// ---------- shapes, for the page ----------

/** The six corners of a pointed hexagon 1 wide, clockwise from the top; side k runs from corner k to k + 1. */
const TIP = 1 / Math.sqrt(3);
const CORNERS = [[0, -TIP], [0.5, -TIP / 2], [0.5, TIP / 2], [0, TIP], [-0.5, TIP / 2], [-0.5, -TIP / 2]];
/** The neighbour across side k. */
export const SIDES = Object.freeze([[1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1]]);
/** One hexagon's corners around (x, y), `size` of its full size. */
export const hexagon = (x, y, size = 1) => CORNERS.map(([a, b]) => [x + a * size, y + b * size]);
/** The outline of a connected group of cells without a hole, as points in cell widths, clockwise. */
export function outline(cells) {
  const has = new Set(cells.map(([q, r]) => key(q, r)));
  const id = ([x, y]) => `${Math.round(x * 1000)},${Math.round(y * 1000)}`;
  const next = new Map();
  for (const [q, r] of cells) {
    const { x, y } = centre([q, r]);
    const c = hexagon(x, y);
    SIDES.forEach(([a, b], k) => { if (!has.has(key(q + a, r + b))) next.set(id(c[k]), [c[k], c[(k + 1) % 6]]); });
  }
  const [start] = next.values();
  const out = [];
  let at = start;
  do { out.push(at[0]); at = next.get(id(at[1])); } while (at && at !== start && out.length <= next.size);
  return out;
}
/** The box around a group of cells, in cell widths: { x, y, w, h, cx, cy }. */
export function boxOf(cells) {
  const c = cells.map(centre);
  const x0 = Math.min(...c.map((p) => p.x)) - 0.5; const x1 = Math.max(...c.map((p) => p.x)) + 0.5;
  const y0 = Math.min(...c.map((p) => p.y)) - TIP; const y1 = Math.max(...c.map((p) => p.y)) + TIP;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}

/** The frame around the board and the most a piece measures in any turn, in cell widths. */
export const FRAME = 0.22;
const REACH = Math.max(...PIECES.flatMap((_, i) => TURNS[i].flatMap((t) => { const { w, h } = boxOf(turned(i, t)); return [w, h]; }))) + 0.1;
/**
 * The table of W by H pixels: the board { x, y, w, h, u } (u: a cell's width) and the tray's slots [{ x, y, w, h }], `s`
 * the scale of a piece in the tray. The tray lies under the board or beside it, whichever leaves both bigger; with
 * no pieces in the tray (`n` 0) the board has the table to itself.
 */
export function tableLayout(W, H, b, n) {
  const box = boxOf(b.cells);
  const bw = box.w + 2 * FRAME; const bh = box.h + 2 * FRAME;
  const full = Math.min(W / bw, H / bh, 92);
  const middle = (u, x, y) => ({ x, y, w: bw * u, h: bh * u, u });
  if (!n) return { board: middle(full, (W - bw * full) / 2, (H - bh * full) / 2), slots: [], s: 1, dir: 'done' };
  let best = null;
  const GAP = 10;
  for (let k = 0; k <= 30; k++) {
    const u = full * (1 - k * 0.02);
    for (const dir of ['under', 'beside']) {
      const tw = dir === 'under' ? Math.min(W, Math.max(bw * u, 560)) : W - bw * u - GAP;
      const th = dir === 'under' ? H - bh * u - GAP : H;
      if (tw < 44 || th < 44) continue;
      for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        const cell = Math.min(tw / cols, th / rows, 200);
        const t = Math.min(cell / REACH, u * 0.8);
        // the board counts most; the pieces must stay easy to tell apart and to take
        const score = Math.min(u, 1.9 * t) + 0.12 * u;
        if (!best || score > best.score + 1e-6) best = { score, u, dir, tw, th, cols, rows, t };
      }
    }
  }
  const { u, dir, tw, th, cols, rows, t } = best;
  const under = dir === 'under';
  const sw = tw / cols; const sh = Math.min(th / rows, Math.max(48, REACH * t * 1.15));
  // board and tray together in the middle of the table
  const left = under ? (W - tw) / 2 : bw * u + GAP;
  const top = under ? Math.max(0, (H - bh * u - GAP - sh * rows) / 2) : 0;
  const board = under ? middle(u, (W - bw * u) / 2, top) : middle(u, 0, (H - bh * u) / 2);
  const y0 = under ? top + bh * u + GAP : (H - sh * rows) / 2;
  const slots = [];
  for (let k = 0; k < n; k++) {
    const row = Math.floor(k / cols);
    const inRow = row === rows - 1 ? n - cols * row : cols;
    slots.push({ x: left + ((cols - inRow) * sw) / 2 + (k % cols) * sw, y: y0 + row * sh, w: sw, h: sh });
  }
  return { board, slots, s: t / u, dir };
}

// ---------- the generator ----------

/** Pieces out of the set, seeded, that fill `n` cells exactly and are at least `min` in number. */
function pickSet(n, min, rng) {
  const order = rng.shuffle(PIECES.map((_, i) => i));
  const go = (k, rest, got) => {
    if (rest === 0) return got.length >= min ? got : null;
    if (k >= order.length || rest < 0) return null;
    return go(k + 1, rest - PIECES[order[k]].cells.length, [...got, order[k]]) ?? go(k + 1, rest, got);
  };
  return go(0, n, []);
}

/** How many choices of what stays are tried on one finished board before another is made. */
const CHOICES = 8;

/**
 * The puzzle of a seed at a level: { level, board, given, left, turns, solution }: the placements that lie there
 * already, the pieces to place (in the tray's order) and how each lies in the tray, and the finished board, the only
 * one there is.
 */
export function generate(seed, level) {
  const b = board(level);
  const { place } = IW_DIAL[level];
  const rng = makeRng(`inlegwerk:${level}:${seed}`);
  for (;;) {
    // a set that does not fit within the budget is dropped for another
    const pieces = pickSet(b.cells.length, place + 2, rng);
    const [solution] = solve(b, [], pieces, { budget: 1500, rng }).solutions;
    if (!solution) continue;
    for (let k = 0; k < CHOICES; k++) {
      const mixed = rng.shuffle(solution);
      const given = mixed.slice(place);
      const left = mixed.slice(0, place).map((p) => p.i);
      const res = solve(b, given, left, { limit: 2, budget: 4000 });
      if (!res.sure || res.solutions.length !== 1) continue;
      return { level, board: b, given, left, turns: left.map((i) => rng.int(TURNS[i].length)), solution };
    }
  }
}

// ---------- the hint ----------

/** The same piece on the same cells. */
export const same = (a, b) => a.i === b.i && a.t === b.t && a.q === b.q && a.r === b.r;

/**
 * What helps now, with `placed` the player's own placements in the order they were laid (a puzzle has one solution):
 *   { lift: i }         the first piece laid that is not where it belongs;
 *   { lay: placement }  a piece not yet laid and where it goes: `prefer` (the one picked) or else the biggest.
 * null when the board is full.
 */
export function hint(pz, placed, prefer = -1) {
  const wrong = placed.find((p) => !pz.solution.some((s) => same(p, s)));
  if (wrong) return { lift: wrong.i };
  const todo = pz.solution.filter((s) => pz.left.includes(s.i) && !placed.some((p) => p.i === s.i));
  if (!todo.length) return null;
  const size = (p) => PIECES[p.i].cells.length;
  return { lay: todo.find((p) => p.i === prefer) ?? todo.reduce((a, p) => (size(p) > size(a) ? p : a)) };
}
