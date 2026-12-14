// Woordzoeker (word search): grid generator and selection checks. Pure functions, no DOM.
//
// A puzzle is { size, grid: [rows of letters], words: [{ word, r, c, dr, dc }], theme }.
// Words run in any of the 8 directions. Every hidden word appears exactly once in the grid
// (the generator re-checks the whole grid after the fillers went in), and no hidden word
// contains another one, so a found word is never ambiguous.

import { makeRng } from './rng.js';

/** The 8 directions as [dr, dc]: right, left, down, up and the four diagonals. */
export const DIRECTIONS = [
  [0, 1], [0, -1], [1, 0], [-1, 0],
  [1, 1], [-1, -1], [1, -1], [-1, 1],
];

/** Sizes the player can pick: grid edge, number of words, longest word. */
export const WS_SIZES = {
  klein: { size: 10, words: 10, label: 'Klein' },
  middel: { size: 13, words: 14, label: 'Middel' },
  groot: { size: 16, words: 18, label: 'Groot' },
};
export const WS_SIZE_IDS = Object.keys(WS_SIZES);

// Filler letters follow Dutch letter frequency (rounded per mille), so the fillers do not
// stand out. Q, X and Y stay rare.
const FILL = 'E180N100A75T68I65R64O60D59S37L36G34V25H24K23M22U20B16P16W15J15Z14C12F8X1Y1Q1';
const FILL_POOL = (() => {
  let pool = '';
  for (const [, ch, n] of FILL.matchAll(/([A-Z])(\d+)/g)) pool += ch.repeat(Number(n));
  return pool;
})();

/** Word as grid letters: upper case A-Z. */
export const normalizeWord = (w) => w.toUpperCase();

/** Cells of a placement, as [r, c] pairs. */
export function cellsOf({ word, r, c, dr, dc }) {
  return [...word].map((_, k) => [r + dr * k, c + dc * k]);
}

/** Every place where `word` can be read in `grid` (8 directions); a palindrome counts once. */
export function occurrences(grid, word) {
  const n = grid.length;
  const found = [];
  const seen = new Set();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c] !== word[0]) continue;
      for (const [dr, dc] of DIRECTIONS) {
        const er = r + dr * (word.length - 1);
        const ec = c + dc * (word.length - 1);
        if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
        let ok = true;
        for (let k = 1; k < word.length && ok; k++) ok = grid[r + dr * k][c + dc * k] === word[k];
        if (!ok) continue;
        // The same cells read backwards (a palindrome) are the same occurrence.
        const key = [`${r},${c}`, `${er},${ec}`].sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({ word, r, c, dr, dc });
      }
    }
  }
  return found;
}

/** Picks words that do not contain each other (also reversed): "BOOM" and "BOOMGAARD" never together. */
function compatible(word, chosen) {
  const rev = [...word].reverse().join('');
  return chosen.every((w) => !w.includes(word) && !word.includes(w) && !w.includes(rev) && !rev.includes(w));
}

/**
 * Generates a woordzoeker. `words` is the theme's word list (any case); `seed` makes it
 * deterministic. Returns the puzzle or throws when no grid could be made.
 */
export function generateWordSearch({ words, size, count, seed, theme = '' }) {
  const rng = makeRng(`woordzoeker:${size}:${count}:${seed}`);
  const pool = [...new Set(words.map(normalizeWord))].filter((w) => w.length >= 3 && w.length <= size);
  for (let attempt = 1; attempt <= 40; attempt++) {
    const grid = Array.from({ length: size }, () => new Array(size).fill(''));
    const placed = [];
    // Long words first: they are the hardest to fit.
    const order = rng.shuffle(pool).sort((a, b) => b.length - a.length);
    for (const word of order) {
      if (placed.length >= count) break;
      if (!compatible(word, placed.map((p) => p.word))) continue;
      const spot = findSpot(grid, word, rng);
      if (!spot) continue;
      for (const [k, [r, c]] of cellsOf(spot).entries()) grid[r][c] = word[k];
      placed.push(spot);
    }
    if (placed.length < Math.min(count, pool.length)) continue;
    if (!fillGrid(grid, placed, rng)) continue;
    placed.sort((a, b) => a.word.localeCompare(b.word, 'nl'));
    return { size, grid: grid.map((row) => row.join('')), words: placed, theme, attempts: attempt };
  }
  throw new Error(`no woordzoeker for ${theme} ${size} ${seed}`);
}

/** A random spot for `word`, preferring spots that cross letters already placed. */
function findSpot(grid, word, rng) {
  const n = grid.length;
  let best = null;
  let bestScore = -1;
  for (let tries = 0; tries < 120; tries++) {
    const [dr, dc] = rng.pick(DIRECTIONS);
    const r = rng.int(n);
    const c = rng.int(n);
    const er = r + dr * (word.length - 1);
    const ec = c + dc * (word.length - 1);
    if (er < 0 || er >= n || ec < 0 || ec >= n) continue;
    let overlap = 0;
    let ok = true;
    for (let k = 0; k < word.length && ok; k++) {
      const cur = grid[r + dr * k][c + dc * k];
      if (cur === word[k]) overlap++;
      else if (cur) ok = false;
    }
    // A word lying entirely on another one is no placement.
    if (!ok || overlap === word.length) continue;
    // Some crossing is nice; too much makes words hard to tell apart.
    const score = Math.min(overlap, 2) * 10 + rng.int(10);
    if (score > bestScore) { best = { word, r, c, dr, dc }; bestScore = score; }
    if (bestScore >= 20 && tries > 30) break;
  }
  return best;
}

/** Fills the empty cells; retries the fillers until every hidden word appears exactly once. */
function fillGrid(grid, placed, rng) {
  const empty = [];
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid.length; c++) if (!grid[r][c]) empty.push([r, c]);
  for (const [r, c] of empty) grid[r][c] = FILL_POOL[rng.int(FILL_POOL.length)];
  for (let round = 0; round < 30; round++) {
    const dupes = placed.filter((p) => occurrences(grid, p.word).length !== 1);
    if (!dupes.length) return true;
    // Re-roll the filler cells of every extra occurrence.
    const fixed = new Set(placed.flatMap((p) => cellsOf(p).map(([r, c]) => `${r},${c}`)));
    for (const p of dupes) {
      for (const occ of occurrences(grid, p.word)) {
        for (const [r, c] of cellsOf(occ)) {
          if (!fixed.has(`${r},${c}`)) grid[r][c] = FILL_POOL[rng.int(FILL_POOL.length)];
        }
      }
    }
  }
  return false;
}

/**
 * The straight line from cell `a` to cell `b` snapped to the nearest of the 8 directions, as
 * cells. Used while dragging: the selection always is a valid line.
 */
export function lineCells(a, b, size) {
  const dr0 = b[0] - a[0];
  const dc0 = b[1] - a[1];
  if (!dr0 && !dc0) return [a];
  const angle = Math.atan2(dr0, dc0);
  const step = Math.round(angle / (Math.PI / 4));
  const dirs = { 0: [0, 1], 1: [1, 1], 2: [1, 0], 3: [1, -1], 4: [0, -1], '-4': [0, -1], '-3': [-1, -1], '-2': [-1, 0], '-1': [-1, 1] };
  const [dr, dc] = dirs[step];
  let len = Math.max(Math.abs(dr0), Math.abs(dc0));
  // Stay inside the grid.
  while (len > 0) {
    const er = a[0] + dr * len;
    const ec = a[1] + dc * len;
    if (er >= 0 && er < size && ec >= 0 && ec < size) break;
    len--;
  }
  return Array.from({ length: len + 1 }, (_, k) => [a[0] + dr * k, a[1] + dc * k]);
}

/** The hidden word whose cells are exactly `cells` (either way round), or null. */
export function matchSelection(puzzle, cells) {
  if (cells.length < 2) return null;
  const key = (list) => list.map(([r, c]) => `${r},${c}`).join('|');
  const fwd = key(cells);
  const back = key([...cells].reverse());
  return puzzle.words.find((p) => {
    const k = key(cellsOf(p));
    return k === fwd || k === back;
  }) ?? null;
}

/** The theme of the day for date string `date`: every size shares it. */
export function themeForDate(themes, date) {
  // Walk through all themes before one repeats: a shuffled order per block of days.
  const [y, m, d] = date.split('-').map(Number);
  const day = Math.round(Date.UTC(y, m - 1, d) / 86400000);
  const block = Math.floor(day / themes.length);
  const order = makeRng(`woordzoeker-themes:${block}`).shuffle(themes.map((_, i) => i));
  return themes[order[((day % themes.length) + themes.length) % themes.length]];
}
