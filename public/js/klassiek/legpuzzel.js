// Legpuzzel (flag 'legpuzzel'): a jigsaw puzzle of our own pictures. Pure rules, no DOM: the grids, the
// piece shapes (our own generator: every inner edge is one curve shared by the two pieces beside it, a
// round tab on one side and the matching blank on the other), the table's layout (the board and the
// tray), the scatter of the loose pieces, and the snap. The same seed gives the same puzzle everywhere
// (rng.js: 32-bit integers only).
import { makeRng } from './rng.js';

export const LEG_LEVELS = ['16', '32', '64'];
export const LEG_LABELS = { 16: '16 stukjes', 32: '32', 64: '64' };

/**
 * Our own pictures (made for Zirabo with Imagen through agy, 18 Dec 2026; prompts and provenance in
 * data/legpuzzel/PROVENANCE.md). w and h: the file's size in pixels, 4:3 or 3:4.
 */
export const PICTURES = [
  { id: 'polder', w: 1152, h: 864, nl: 'Polder in de ochtend', en: 'Polder in the morning' },
  { id: 'stilleven', w: 864, h: 1152, nl: 'Stilleven met kan', en: 'Still life with a jug' },
  { id: 'kust', w: 1152, h: 864, nl: 'Duinpad aan zee', en: 'Dune path by the sea' },
  { id: 'tegels', w: 1152, h: 864, nl: 'Tegeltableau', en: 'Painted tiles' },
  { id: 'bos', w: 864, h: 1152, nl: 'Beukenbos in de herfst', en: 'Beech wood in autumn' },
  { id: 'markt', w: 1152, h: 864, nl: 'Bloemenkraam', en: 'Flower stall' },
];

export const pictureUrl = (p) => `/klassiek/legpuzzel/img/${p.id}.jpg`;

/** The grid for a level and a picture: 4×4, 8×4 on a wide picture (4×8 on a tall one), 8×8. */
export function gridFor(level, picture) {
  const wide = picture.w >= picture.h;
  if (String(level) === '16') return { cols: 4, rows: 4 };
  if (String(level) === '32') return wide ? { cols: 8, rows: 4 } : { cols: 4, rows: 8 };
  if (String(level) === '64') return { cols: 8, rows: 8 };
  throw new Error(`legpuzzel: no level ${level}`);
}

// A tab's measures, as shares of the shorter side of a piece (m). The pad around a piece's cell holds
// the tallest tab with room to spare.
const TAB = { neck: [0.1, 0.12], head: [0.17, 0.2], height: [0.24, 0.27], wave: 0.03 };
export const PAD = 0.3;

/** A number from [lo, hi] in thousandths, from the seeded stream (no floating-point drift between browsers). */
const between = (rng, [lo, hi]) => lo + (rng.int(1001) / 1000) * (hi - lo);

/** One inner edge: which side gets the tab (s: +1 down/right, -1 up/left), where along the edge, its sizes. */
function makeTab(rng) {
  return {
    s: rng.int(2) ? 1 : -1,
    c: between(rng, [0.42, 0.58]),
    n: between(rng, TAB.neck),
    hw: between(rng, TAB.head),
    ht: between(rng, TAB.height),
    w: between(rng, [-TAB.wave, TAB.wave]),
  };
}

/**
 * A puzzle: the picture, the grid, the cell size in picture pixels, every inner edge's tab, the pieces
 * (index = row × cols + col) and the order in which they lie in the tray.
 */
export function generateLegpuzzel(seed, level, pictures = PICTURES) {
  if (!LEG_LEVELS.includes(String(level))) throw new Error(`legpuzzel: no level ${level}`);
  const rng = makeRng(`legpuzzel:${seed}`);
  const picture = pictures[rng.int(pictures.length)];
  const { cols, rows } = gridFor(level, picture);
  const cw = picture.w / cols;
  const ch = picture.h / rows;
  // h[r][c]: the edge on top of row r (r = 1..rows-1); v[r][c]: the edge left of column c (c = 1..cols-1)
  const h = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, () => (r ? makeTab(rng) : null)));
  const v = Array.from({ length: rows }, () => Array.from({ length: cols }, (_, c) => (c ? makeTab(rng) : null)));
  const pieces = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      pieces.push({ i: row * cols + col, col, row, edge: row === 0 || col === 0 || row === rows - 1 || col === cols - 1 });
    }
  }
  const order = rng.shuffle(pieces.map((p) => p.i));
  return { seed, level: String(level), picture, cols, rows, cw, ch, pad: PAD * Math.min(cw, ch), edges: { h, v }, pieces, order };
}

// ---------- the shapes ----------

/**
 * The cubic segments of one tab along an edge of length L, in the edge's own frame: u along the edge,
 * v outwards (the tab's side). m: the shorter side of a piece.
 */
function tabSegments(t, L, m) {
  const cu = t.c * L;
  const nn = t.n * m;
  const hh = t.hw * m;
  const H = t.ht * m;
  const w = t.w * m;
  const a = cu - nn;
  const b = cu + nn;
  return [
    [[0, 0], [a * 0.35, w], [a * 0.8, w * 0.3], [a, 0]],
    // the neck narrows a little, then the round head
    [[a, 0], [cu - nn * 0.6, 0.35 * H], [cu - hh, 0.2 * H], [cu - hh, 0.55 * H]],
    [[cu - hh, 0.55 * H], [cu - hh, 0.8 * H], [cu - hh * 0.55, H], [cu, H]],
    [[cu, H], [cu + hh * 0.55, H], [cu + hh, 0.8 * H], [cu + hh, 0.55 * H]],
    [[cu + hh, 0.55 * H], [cu + hh, 0.2 * H], [cu + nn * 0.6, 0.35 * H], [b, 0]],
    [[b, 0], [b + (L - b) * 0.2, -w * 0.3], [b + (L - b) * 0.65, -w], [L, 0]],
  ];
}

/** An inner edge in picture pixels, as cubic segments from its start (left or top) to its end. */
function edgeSegments(pz, kind, row, col) {
  const m = Math.min(pz.cw, pz.ch);
  if (kind === 'h') {
    const t = pz.edges.h[row][col];
    const x0 = col * pz.cw;
    const y0 = row * pz.ch;
    return tabSegments(t, pz.cw, m).map((seg) => seg.map(([u, v]) => [x0 + u, y0 + t.s * v]));
  }
  const t = pz.edges.v[row][col];
  const x0 = col * pz.cw;
  const y0 = row * pz.ch;
  return tabSegments(t, pz.ch, m).map((seg) => seg.map(([u, v]) => [x0 + t.s * v, y0 + u]));
}

const reverse = (segs) => segs.slice().reverse().map(([p0, c1, c2, p1]) => [p1, c2, c1, p0]);
const line = (p0, p1) => [[p0, p0, p1, p1]];

/** A piece's outline, clockwise from its top-left corner, as cubic segments in picture pixels. */
export function pieceSegments(pz, i) {
  const { col, row } = pz.pieces[i];
  const x0 = col * pz.cw;
  const y0 = row * pz.ch;
  const x1 = x0 + pz.cw;
  const y1 = y0 + pz.ch;
  return [
    ...(row === 0 ? line([x0, y0], [x1, y0]) : edgeSegments(pz, 'h', row, col)),
    ...(col === pz.cols - 1 ? line([x1, y0], [x1, y1]) : edgeSegments(pz, 'v', row, col + 1)),
    ...(row === pz.rows - 1 ? line([x1, y1], [x0, y1]) : reverse(edgeSegments(pz, 'h', row + 1, col))),
    ...(col === 0 ? line([x0, y1], [x0, y0]) : reverse(edgeSegments(pz, 'v', row, col))),
  ];
}

const r2 = (x) => Math.round(x * 100) / 100;

/** The SVG path of a piece, in picture pixels. */
export function piecePath(pz, i) {
  const segs = pieceSegments(pz, i);
  const [sx, sy] = segs[0][0];
  return `M${r2(sx)} ${r2(sy)}${segs.map(([, c1, c2, p]) => `C${r2(c1[0])} ${r2(c1[1])} ${r2(c2[0])} ${r2(c2[1])} ${r2(p[0])} ${r2(p[1])}`).join('')}Z`;
}

/** A piece's box in picture pixels: its cell and the pad around it (where the tabs reach). */
export function pieceBox(pz, i) {
  const { col, row } = pz.pieces[i];
  return { x: col * pz.cw - pz.pad, y: row * pz.ch - pz.pad, w: pz.cw + 2 * pz.pad, h: pz.ch + 2 * pz.pad };
}

/** Points along a piece's outline (n per segment), for the tests and hit checks. */
export function outlinePoints(pz, i, n = 8) {
  const out = [];
  for (const [p0, c1, c2, p1] of pieceSegments(pz, i)) {
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      out.push([a * p0[0] + b * c1[0] + c * c2[0] + d * p1[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p1[1]]);
    }
  }
  return out;
}

// ---------- the table: the board and the tray ----------

/**
 * Where the board and the tray go on a table of W × H pixels, for a picture of aspect a (w / h). The
 * board takes at most 60% of the table's length one way, the tray the rest: under the board, or beside
 * it when that gives a bigger board. `tray`: the first scale to try for a loose piece (at most 1), so the
 * pieces together cover about three quarters of the table around the board (scatter fits them).
 */
export function tableLayout(W, H, a, gap = 12) {
  const below = (() => {
    const bw = Math.min(W, H * 0.6 * a);
    const bh = bw / a;
    return { board: { x: (W - bw) / 2, y: 0, w: bw, h: bh }, trayBox: { x: 0, y: bh + gap, w: W, h: Math.max(0, H - bh - gap) } };
  })();
  const side = (() => {
    const bh = Math.min(H, (W * 0.6) / a);
    const bw = bh * a;
    return { board: { x: 0, y: (H - bh) / 2, w: bw, h: bh }, trayBox: { x: bw + gap, y: 0, w: Math.max(0, W - bw - gap), h: H } };
  })();
  const pick = side.board.w * side.board.h > below.board.w * below.board.h * 1.05 ? { ...side, dir: 'side' } : { ...below, dir: 'below' };
  const boardArea = pick.board.w * pick.board.h;
  const tray = Math.max(0.35, Math.min(1, Math.sqrt((0.75 * (W * H - boardArea)) / boardArea)));
  return { ...pick, tray };
}

/**
 * The loose pieces' places: a grid of slots over the whole table, every slot that keeps clear of the
 * board, one piece per slot (spread evenly when there are more slots than pieces), a small jitter from
 * the seed, every piece whole on the table. A slot holds a piece's cell and half its tabs, so tabs may
 * just touch; when the slots run short the pieces get smaller (never below 0.3).
 * `piece`: { cellW, cellH, pad } at full size in table pixels; `scale`: the first scale to try.
 * Returns { at: { [i]: { x, y } } (the piece's middle), scale }.
 */
export function scatter(indices, layout, piece, scale, W, H, seed) {
  const rng = makeRng(`legpuzzel:scatter:${seed}`);
  const n = indices.length;
  const b = layout.board;
  let s = scale;
  let slots = [];
  let fw = 0;
  let fh = 0;
  for (;;) {
    fw = (piece.cellW + piece.pad) * s;
    fh = (piece.cellH + piece.pad) * s;
    const cols = Math.max(1, Math.floor(W / fw));
    const rows = Math.max(1, Math.floor(H / fh));
    const ox = (W - cols * fw) / 2;
    const oy = (H - rows * fh) / 2;
    slots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = ox + c * fw;
        const y = oy + r * fh;
        const clear = x + fw <= b.x - 2 || x >= b.x + b.w + 2 || y + fh <= b.y - 2 || y >= b.y + b.h + 2;
        if (clear) slots.push({ x: x + fw / 2, y: y + fh / 2 });
      }
    }
    if (slots.length >= n || s <= 0.3) break;
    s = Math.max(0.3, s * 0.94);
  }
  const at = {};
  if (!n) return { at, scale: s };
  if (!slots.length) slots = [{ x: W / 2, y: H / 2 }];
  const box = { w: (piece.cellW + 2 * piece.pad) * s, h: (piece.cellH + 2 * piece.pad) * s };
  indices.forEach((i, k) => {
    const slot = slots.length >= n ? slots[Math.floor(((k + 0.5) * slots.length) / n)] : slots[k % slots.length];
    const jx = ((rng.int(201) - 100) / 100) * fw * 0.08;
    const jy = ((rng.int(201) - 100) / 100) * fh * 0.08;
    at[i] = clampCentre({ x: slot.x + jx, y: slot.y + jy }, box.w, box.h, W, H);
  });
  return { at, scale: s };
}

/** A piece's middle kept so the whole piece (w × h on screen) stays on the table. */
export function clampCentre(p, w, h, W, H) {
  const cx = (lo, hi, v) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  return { x: cx(w / 2, W - w / 2, p.x), y: cx(h / 2, H - h / 2, p.y) };
}

// ---------- the snap ----------

/** Where piece i belongs on the board (its middle), in table pixels. */
export function targetCentre(pz, i, board) {
  const { col, row } = pz.pieces[i];
  return { x: board.x + ((col + 0.5) * board.w) / pz.cols, y: board.y + ((row + 0.5) * board.h) / pz.rows };
}

/** How close a piece must come to its place to snap in: 40% of a cell's shorter side, 12 to 40 pixels. */
export function snapDistance(board, pz) {
  const cell = Math.min(board.w / pz.cols, board.h / pz.rows);
  return Math.max(12, Math.min(40, cell * 0.4));
}

/** True when a piece dropped with its middle at p lies close enough to its place to snap in. */
export function snaps(pz, i, p, board) {
  const t = targetCentre(pz, i, board);
  return Math.hypot(p.x - t.x, p.y - t.y) <= snapDistance(board, pz);
}

/** The board's cell under a point, or null off the board. */
export function cellAt(pz, p, board) {
  if (p.x < board.x || p.y < board.y || p.x >= board.x + board.w || p.y >= board.y + board.h) return null;
  const col = Math.min(pz.cols - 1, Math.floor(((p.x - board.x) / board.w) * pz.cols));
  const row = Math.min(pz.rows - 1, Math.floor(((p.y - board.y) / board.h) * pz.rows));
  return { col, row, i: row * pz.cols + col };
}

/** A saved game belongs to this puzzle: a list of distinct piece indices. */
export function validPlaced(list, pz) {
  if (!Array.isArray(list)) return false;
  const n = pz.pieces.length;
  return list.every((i) => Number.isInteger(i) && i >= 0 && i < n) && new Set(list).size === list.length;
}
