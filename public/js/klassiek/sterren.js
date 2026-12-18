// Sterren: a star puzzle on an n×n board split into n coloured regions. Put one star in every row,
// every column and every region; two stars never touch, not even corner to corner. Every puzzle
// has exactly one solution. Pure functions, no DOM: the page (sterren-app.js) and the tests share
// them.
//
// The rules, the solver and the region generator follow Bazibo's Dogudoku (MWest2020/bazibo,
// web/games/dogudoku: rules.js and generate.js, MIT, the same maker), made for adults: boards of
// 6×6 to 10×10, regions only (no bushes), seeded with Cortibo's own generator (rng.js) so a date or a
// seed gives the same puzzle in every browser.

import { makeRng } from './rng.js';

export const STERREN_LEVELS = ['6', '7', '8', '9', '10'];
export const STERREN_LABELS = { 6: '6×6', 7: '7×7', 8: '8×8', 9: '9×9', 10: '10×10' };
export const sizeOf = (level) => Number(level);

const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Count the solutions of a board (`regions`: n rows of n region numbers), stopping at `limit`.
 * Row by row: one star per row is built in; a column, a region or a touching star rules a cell out.
 * Returns { count, solution (column per row, the first found), nodes }.
 */
export function solve(n, regions, limit = 2) {
  const cols = new Array(n).fill(-1);
  let count = 0;
  let nodes = 0;
  let first = null;
  const full = (1 << n) - 1;
  // closing[r]: the regions whose last row is r. Once row r is placed they must all have a star.
  const closing = new Array(n).fill(0);
  const last = new Array(n).fill(-1);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) last[regions[r][c]] = r;
  for (let g = 0; g < n; g++) if (last[g] >= 0) closing[last[g]] |= 1 << g;
  const place = (r, usedCol, usedRegion, prev) => {
    if (r > 0 && (closing[r - 1] & ~usedRegion)) return;
    if (r === n) {
      count++;
      if (!first) first = cols.slice();
      return;
    }
    const row = regions[r];
    let free = full & ~usedCol;
    if (prev >= 0) free &= ~(7 << prev >> 1);
    while (free && count < limit) {
      const c = 31 - Math.clz32(free & -free);
      free &= free - 1;
      const reg = 1 << row[c];
      if (usedRegion & reg) continue;
      nodes++;
      cols[r] = c;
      place(r + 1, usedCol | (1 << c), usedRegion | reg, c);
    }
  };
  place(0, 0, 0, -1);
  return { count, solution: first, nodes };
}

/** A random column per row, neighbouring rows' stars at least two columns apart. */
function randomSolution(n, rng) {
  for (;;) {
    const cols = [];
    const used = new Set();
    let ok = true;
    for (let r = 0; r < n && ok; r++) {
      const options = rng.shuffle([...Array(n).keys()]).filter((c) => !used.has(c) && (r === 0 || Math.abs(cols[r - 1] - c) > 1));
      if (!options.length) ok = false;
      else {
        cols.push(options[0]);
        used.add(options[0]);
      }
    }
    if (ok) return cols;
  }
}

/** Grow n regions from the stars' cells, one random neighbour at a time, until the board is full. */
function growRegions(n, solution, rng) {
  const grid = Array.from({ length: n }, () => new Array(n).fill(-1));
  solution.forEach((c, r) => { grid[r][c] = r; });
  let left = n * n - n;
  const size = new Array(n).fill(1);
  while (left > 0) {
    // the smaller of two random regions grows: fewer giant regions that fill half the board
    const a = rng.int(n);
    const b = rng.int(n);
    const region = size[a] <= size[b] ? a : b;
    const frontier = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c] !== region) continue;
        for (const [dr, dc] of DIRS4) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && cc >= 0 && rr < n && cc < n && grid[rr][cc] === -1) frontier.push([rr, cc]);
        }
      }
    }
    if (!frontier.length) continue;
    const [rr, cc] = rng.pick(frontier);
    grid[rr][cc] = region;
    size[region]++;
    left--;
  }
  return grid;
}

function connected(grid, n, id) {
  let start = null;
  let total = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c] === id) { total++; start ??= [r, c]; }
  if (!start) return false;
  const seen = new Set([start[0] * n + start[1]]);
  const stack = [start];
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const [dr, dc] of DIRS4) {
      const rr = r + dr;
      const cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n || grid[rr][cc] !== id || seen.has(rr * n + cc)) continue;
      seen.add(rr * n + cc);
      stack.push([rr, cc]);
    }
  }
  return seen.size === total;
}

/**
 * Random growth alone seldom gives one solution. Hill-climb: move one border cell (never a star's
 * own cell) to a neighbouring region, keeping every region in one piece, and keep the move when the
 * number of solutions does not go up. Returns the grid when it has one solution, else null.
 */
function refineRegions(n, grid, solution, rng, steps) {
  const cap = 200;
  let count = solve(n, grid, cap).count;
  for (let i = 0; i < steps && count > 1; i++) {
    const r = rng.int(n);
    const c = rng.int(n);
    if (solution[r] === c) continue;
    const [dr, dc] = DIRS4[rng.int(4)];
    const rr = r + dr;
    const cc = c + dc;
    if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
    const from = grid[r][c];
    const to = grid[rr][cc];
    if (from === to) continue;
    grid[r][c] = to;
    if (!connected(grid, n, from)) {
      grid[r][c] = from;
      continue;
    }
    const next = solve(n, grid, cap).count;
    if (next <= count) count = next;
    else grid[r][c] = from;
  }
  return count === 1 ? grid : null;
}

/**
 * The puzzle for a seed (a date or a new puzzle's seed) at a level ('6'..'10'):
 * { n, regions (n rows of region numbers), solution (column per row) }. Same seed, same puzzle.
 */
export function generateSterren(seed, level) {
  const n = sizeOf(level);
  if (!STERREN_LEVELS.includes(String(level))) throw new Error(`unknown level ${level}`);
  const rng = makeRng(`sterren:${level}:${seed}`);
  for (let attempt = 0; attempt < 500; attempt++) {
    const solution = randomSolution(n, rng);
    const grid = refineRegions(n, growRegions(n, solution, rng), solution, rng, 60 * n * n);
    if (!grid) continue;
    // a region of one cell gives its star away: at most one per puzzle
    const sizes = new Array(n).fill(0);
    for (const row of grid) for (const v of row) sizes[v]++;
    if (sizes.filter((s) => s === 1).length > 1) continue;
    const check = solve(n, grid, 2);
    if (check.count !== 1) continue;
    // region numbers in a random order: the number of a region says nothing about its star's row
    const ids = rng.shuffle([...Array(n).keys()]);
    return { n, regions: grid.map((row) => row.map((g) => ids[g])), solution: check.solution };
  }
  throw new Error(`no ${n}×${n} star puzzle for ${seed}`);
}

/**
 * A colour (0-9, the ten hues of zirabo.css --z-rg0..9, in order round the colour wheel) per
 * region, so that regions side by side get hues far apart: greedy, the region with the most
 * neighbours first, each taking the free hue furthest from its coloured neighbours.
 */
export function regionColours(n, regions) {
  const near = Array.from({ length: n }, () => new Set());
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const g = regions[r][c];
      if (r + 1 < n && regions[r + 1][c] !== g) { near[g].add(regions[r + 1][c]); near[regions[r + 1][c]].add(g); }
      if (c + 1 < n && regions[r][c + 1] !== g) { near[g].add(regions[r][c + 1]); near[regions[r][c + 1]].add(g); }
    }
  }
  const order = [...Array(n).keys()].sort((a, b) => near[b].size - near[a].size || a - b);
  const colour = new Array(n).fill(-1);
  const used = new Set();
  const dist = (a, b) => Math.min(Math.abs(a - b), 10 - Math.abs(a - b));
  for (const g of order) {
    let best = -1;
    let bestScore = -1;
    for (let k = 0; k < 10; k++) {
      if (used.has(k)) continue;
      const others = [...near[g]].filter((x) => colour[x] >= 0).map((x) => dist(k, colour[x]));
      const score = others.length ? Math.min(...others) : 5;
      if (score > bestScore) { best = k; bestScore = score; }
    }
    colour[g] = best;
    used.add(best);
  }
  return colour;
}

// ---------- the rules on a board in play ----------

/**
 * Which stars break which rule. `stars`: [[r, c], ...]. Returns a Set of 'r,c' keys of the stars
 * in a clash (same row, column or region, or touching).
 */
export function conflicts(puzzle, stars) {
  const { regions } = puzzle;
  const bad = new Set();
  for (let i = 0; i < stars.length; i++) {
    for (let j = i + 1; j < stars.length; j++) {
      const [a, b] = [stars[i], stars[j]];
      const clash = a[0] === b[0] || a[1] === b[1] || regions[a[0]][a[1]] === regions[b[0]][b[1]]
        || (Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1);
      if (clash) { bad.add(`${a[0]},${a[1]}`); bad.add(`${b[0]},${b[1]}`); }
    }
  }
  return bad;
}

/** n stars and no clash: solved (the puzzle has one solution, so this is it). */
export function isSolved(puzzle, stars) {
  return stars.length === puzzle.n && conflicts(puzzle, stars).size === 0;
}

/** Can a star sit at (r, c) next to these stars? (for the automatic crosses) */
export function ruledOut(puzzle, stars, r, c) {
  const { regions } = puzzle;
  for (const [sr, sc] of stars) {
    if (sr === r && sc === c) continue;
    if (sr === r || sc === c || regions[sr][sc] === regions[r][c]) return true;
    if (Math.abs(sr - r) <= 1 && Math.abs(sc - c) <= 1) return true;
  }
  return false;
}

/**
 * The next hint. `marks`: array of n*n with 0 empty, 1 cross, 2 star. Returns
 * { i, to: 0 | 1 | 2, why: 'wrong-star' | 'wrong-cross' | 'place' } or null when solved:
 *   1. a star where the solution has none: it goes (to a cross)
 *   2. a cross on the solution's square: it goes (to empty)
 *   3. otherwise a star from the solution, in the row with the fewest open squares
 */
export function nextHint(puzzle, marks) {
  const { n, solution } = puzzle;
  for (let i = 0; i < n * n; i++) if (marks[i] === 2 && solution[Math.floor(i / n)] !== i % n) return { i, to: 1, why: 'wrong-star' };
  for (let r = 0; r < n; r++) if (marks[r * n + solution[r]] === 1) return { i: r * n + solution[r], to: 0, why: 'wrong-cross' };
  let best = null;
  for (let r = 0; r < n; r++) {
    if (marks[r * n + solution[r]] === 2) continue;
    let open = 0;
    for (let c = 0; c < n; c++) if (!marks[r * n + c]) open++;
    if (!best || open < best.open) best = { r, open };
  }
  return best ? { i: best.r * n + solution[best.r], to: 2, why: 'place' } : null;
}
