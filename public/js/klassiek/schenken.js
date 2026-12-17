// Schenken: tubes with coloured layers; pour until every tube holds one colour. Pure rules,
// generator and solver, shared by the page (schenken-app.js) and the tests. No DOM.
//
// A tube holds CAPACITY layers, bottom first. A pour moves the top run (the layers of one colour on
// top) onto an empty tube or onto a tube whose top has the same colour, as many layers as fit.
// Solved: every tube is empty or full of one colour. A puzzle has n colours (4 layers each) in n
// tubes, plus two empty tubes. The generator deals the layers from the seed and keeps only a deal
// that the solver can finish and that does not start (nearly) sorted.
import { makeRng } from './rng.js';

export const CAPACITY = 4;
export const EMPTY_TUBES = 2;
export const SCHENKEN_LEVELS = ['4', '6', '8', '10'];
// the first says what the number counts; the others stay short so the switch fits on a phone with its locks
export const SCHENKEN_LABELS = { 4: '4 kleuren', 6: '6', 8: '8', 10: '10' };

/** Every colour with its own shape: the colour is never the only way to tell two layers apart. */
export const COLOURS = [
  { name: 'rood', shape: 'rondje', en: 'red', shapeEn: 'circle' },
  { name: 'oranje', shape: 'driehoek', en: 'orange', shapeEn: 'triangle' },
  { name: 'geel', shape: 'vierkant', en: 'yellow', shapeEn: 'square' },
  { name: 'groen', shape: 'ruit', en: 'green', shapeEn: 'diamond' },
  { name: 'mint', shape: 'ster', en: 'mint', shapeEn: 'star' },
  { name: 'turkoois', shape: 'plus', en: 'turquoise', shapeEn: 'plus' },
  { name: 'blauw', shape: 'ring', en: 'blue', shapeEn: 'ring' },
  { name: 'indigo', shape: 'streep', en: 'indigo', shapeEn: 'bar' },
  { name: 'paars', shape: 'zeshoek', en: 'purple', shapeEn: 'hexagon' },
  { name: 'roze', shape: 'maan', en: 'pink', shapeEn: 'moon' },
];

/** The shapes, in the same order (viewBox 0 0 20 20, drawn in the ink on the layer). */
export const SHAPES = [
  '<circle cx="10" cy="10" r="5.5"/>',
  '<path d="M10 4 L16.5 15.5 H3.5 Z"/>',
  '<rect x="4.5" y="4.5" width="11" height="11" rx="1"/>',
  '<path d="M10 3.5 L16.5 10 L10 16.5 L3.5 10 Z"/>',
  '<path d="M10 3 L11.9 7.6 L16.8 8 L13 11.2 L14.2 16 L10 13.4 L5.8 16 L7 11.2 L3.2 8 L8.1 7.6 Z"/>',
  '<path d="M8 3.5 H12 V8 H16.5 V12 H12 V16.5 H8 V12 H3.5 V8 H8 Z"/>',
  '<circle cx="10" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  '<rect x="3" y="8" width="14" height="4" rx="2"/>',
  '<path d="M6.5 4 H13.5 L17 10 L13.5 16 H6.5 L3 10 Z"/>',
  '<path d="M12.5 3.6 A6.6 6.6 0 1 0 16.4 13.6 A5.2 5.2 0 1 1 12.5 3.6 Z"/>',
];

const top = (t) => t[t.length - 1];

/** The colour and length of a tube's top run, or null for an empty tube. */
export function topRun(tube) {
  if (!tube.length) return null;
  const c = top(tube);
  let n = 0;
  for (let i = tube.length - 1; i >= 0 && tube[i] === c; i--) n++;
  return { colour: c, count: n };
}

/** How many layers a pour from `from` to `to` moves (0: not allowed). */
export function pourAmount(tubes, from, to, cap = CAPACITY) {
  if (from === to || !tubes[from] || !tubes[to]) return 0;
  const run = topRun(tubes[from]);
  if (!run) return 0;
  const room = cap - tubes[to].length;
  if (room <= 0) return 0;
  if (tubes[to].length && top(tubes[to]) !== run.colour) return 0;
  return Math.min(run.count, room);
}

/** A new tube list after the pour (the old one is not changed); null when it is not allowed. */
export function pour(tubes, from, to, cap = CAPACITY) {
  const n = pourAmount(tubes, from, to, cap);
  if (!n) return null;
  const out = tubes.map((t) => t.slice());
  const moved = out[from].splice(out[from].length - n, n);
  out[to].push(...moved);
  return out;
}

const complete = (t, cap) => t.length === cap && t.every((c) => c === t[0]);

export function isSolved(tubes, cap = CAPACITY) {
  return tubes.every((t) => t.length === 0 || complete(t, cap));
}

/** Every allowed pour as [from, to]. */
export function legalMoves(tubes, cap = CAPACITY) {
  const out = [];
  for (let f = 0; f < tubes.length; f++) for (let t = 0; t < tubes.length; t++) if (pourAmount(tubes, f, t, cap)) out.push([f, t]);
  return out;
}

const key = (tubes) => tubes.map((t) => t.join(',')).sort().join('|');

/**
 * A list of pours that sorts the tubes ([from, to] pairs), or null when there is none (or the search
 * gives up after `maxNodes` positions). Depth-first with a set of positions seen (tubes in any
 * order count as one position); pours that cannot help are skipped: a tube of one colour into an
 * empty tube, and a choice between empty tubes (they are all the same).
 */
export function solve(start, { cap = CAPACITY, maxNodes = 200000 } = {}) {
  const seen = new Set();
  const path = [];
  let nodes = 0;
  const dfs = (tubes) => {
    if (isSolved(tubes, cap)) return true;
    const k = key(tubes);
    if (seen.has(k)) return false;
    seen.add(k);
    if (++nodes > maxNodes) return false;
    const moves = [];
    for (let f = 0; f < tubes.length; f++) {
      const run = topRun(tubes[f]);
      if (!run) continue;
      const uniform = run.count === tubes[f].length;
      if (uniform && run.count === cap) continue; // a finished tube stays
      let emptyTried = false;
      for (let t = 0; t < tubes.length; t++) {
        if (t === f) continue;
        const n = pourAmount(tubes, f, t, cap);
        if (!n) continue;
        if (!tubes[t].length) {
          if (uniform || emptyTried) continue;
          emptyTried = true;
          moves.push([f, t, 0]);
        } else {
          // onto a match: best when it empties the run or finishes the tube
          const score = (n === run.count ? 2 : 0) + (tubes[t].length + n === cap && tubes[t].every((c) => c === run.colour) ? 2 : 0) + 1;
          moves.push([f, t, score]);
        }
      }
    }
    moves.sort((a, b) => b[2] - a[2]);
    for (const [f, t] of moves) {
      path.push([f, t]);
      if (dfs(pour(tubes, f, t, cap))) return true;
      path.pop();
      if (nodes > maxNodes) return false;
    }
    return false;
  };
  return dfs(start.map((t) => t.slice())) ? path : null;
}

/** Plays `moves` from `tubes`; the end position, or null when a pour is not allowed. */
export function replay(tubes, moves, cap = CAPACITY) {
  let cur = tubes;
  for (const [f, t] of moves) {
    cur = pour(cur, f, t, cap);
    if (!cur) return null;
  }
  return cur;
}

/** The longest run of one colour inside any tube (a fair start has none longer than 2). */
export function longestRun(tubes) {
  let best = 0;
  for (const t of tubes) {
    let n = 0;
    for (let i = 0; i < t.length; i++) {
      n = i && t[i] === t[i - 1] ? n + 1 : 1;
      best = Math.max(best, n);
    }
  }
  return best;
}

/**
 * The puzzle for `seed` with `colours` colours: { colours, tubes } (tubes bottom first, the last two
 * empty). The same seed gives the same puzzle everywhere. Deals until one is fair (no tube with
 * three of a colour together) and the solver finishes it.
 */
export function generateSchenken(seed, level) {
  const colours = Number(level);
  if (!SCHENKEN_LEVELS.includes(String(level))) throw new Error(`schenken: no level ${level}`);
  const rng = makeRng(`schenken:${colours}:${seed}`);
  const layers = [];
  for (let c = 0; c < colours; c++) for (let k = 0; k < CAPACITY; k++) layers.push(c);
  for (let attempt = 0; attempt < 500; attempt++) {
    const deal = rng.shuffle(layers);
    const tubes = [];
    for (let i = 0; i < colours; i++) tubes.push(deal.slice(i * CAPACITY, (i + 1) * CAPACITY));
    for (let i = 0; i < EMPTY_TUBES; i++) tubes.push([]);
    if (longestRun(tubes) > 2) continue;
    if (!solve(tubes, { maxNodes: 60000 })) continue;
    return { colours, tubes };
  }
  throw new Error(`schenken: no puzzle for ${seed}`);
}
