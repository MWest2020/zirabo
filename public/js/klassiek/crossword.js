// Kruiswoord: a crossword built on the device from our own word lists with our own clues
// (data/kruiswoord/<lang>.txt, built into public/klassiek/kruiswoord/woorden-<lang>.json).
// Pure functions, no DOM: the page (kruiswoord-app.js), the build script and the tests share them.
//
// The grid is open (free-form): words cross each other, every letter belongs to one or two words,
// and two words never run side by side (no letter touches another word's letter unless they cross),
// so every run of letters in the grid is a word with a clue. Seeded: the same seed and word list give
// the same crossword in every browser.

import { makeRng } from './rng.js';

export const KW_LEVELS = ['klein', 'normaal', 'groot'];
export const KW_LABELS = { klein: 'Klein', normaal: 'Normaal', groot: 'Groot' };
/** Per level: the box the grid must fit in, and how many words it needs (at least, at most). */
export const KW_RULES = {
  klein: { size: 9, words: [7, 9] },
  normaal: { size: 11, words: [11, 13] },
  groot: { size: 13, words: [15, 18] },
};
export const KW_LANGS = ['nl', 'en', 'de', 'fr', 'es'];

const ACROSS = 'across';
const DOWN = 'down';

/**
 * Builds a crossword. `list`: [[word, clue], ...] (words upper case, in the language's alphabet: letters.js). Returns
 * { rows, cols, grid (rows of letters, '' for an empty square), entries: [{ num, dir, row, col,
 * word, clue }] } with entries in reading order (across first, then down, each by number).
 */
export function generateCrossword(list, seed, level, lang = 'nl') {
  const rule = KW_RULES[level];
  if (!rule) throw new Error(`unknown level ${level}`);
  const rng = makeRng(`kruiswoord:${lang}:${level}:${seed}`);
  const usable = list.filter(([w]) => w.length >= 4 && w.length <= rule.size);
  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const placed = build(rng.shuffle(usable), rule, rng);
    if (!best || placed.length > best.length) best = placed;
    if (best.length >= rule.words[0]) break;
  }
  if (!best || best.length < rule.words[0]) throw new Error(`no ${level} crossword for ${seed}`);
  return finish(best);
}

function build(pool, rule, rng) {
  const S = rule.size;
  const grid = Array.from({ length: S }, () => new Array(S).fill(''));
  // which directions run through a square: a square already in an across word takes only a down one
  const dirs = Array.from({ length: S }, () => new Array(S).fill(0));
  const placed = [];
  const first = pool.find(([w]) => w.length >= 5 && w.length <= S - 2) ?? pool[0];
  const r0 = Math.floor(S / 2);
  const c0 = rng.int(S - first[0].length + 1);
  put(grid, dirs, first, r0, c0, ACROSS, placed);
  const target = rule.words[0] + rng.int(rule.words[1] - rule.words[0] + 1);
  for (let pass = 0; pass < 3 && placed.length < target; pass++) {
    for (const entry of pool) {
      if (placed.length >= target) break;
      if (placed.some((p) => p.word === entry[0])) continue;
      const spot = bestSpot(grid, dirs, entry[0], S);
      if (spot) put(grid, dirs, entry, spot.r, spot.c, spot.dir, placed);
    }
  }
  return placed;
}

function put(grid, dirs, [word, clue], r, c, dir, placed) {
  const bit = dir === ACROSS ? 1 : 2;
  for (let i = 0; i < word.length; i++) {
    const rr = dir === ACROSS ? r : r + i;
    const cc = dir === ACROSS ? c + i : c;
    grid[rr][cc] = word[i];
    dirs[rr][cc] |= bit;
  }
  placed.push({ word, clue, row: r, col: c, dir });
}

/** The spot with the most crossings for `word` (at least one), or null. */
function bestSpot(grid, dirs, word, S) {
  let best = null;
  for (let r = 0; r < S; r++) {
    for (let c = 0; c < S; c++) {
      const ch = grid[r][c];
      if (!ch) continue;
      for (let i = 0; i < word.length; i++) {
        if (word[i] !== ch) continue;
        for (const dir of [ACROSS, DOWN]) {
          const sr = dir === ACROSS ? r : r - i;
          const sc = dir === ACROSS ? c - i : c;
          const n = crossings(grid, dirs, word, sr, sc, dir, S);
          if (n > 0 && (!best || n > best.n)) best = { r: sr, c: sc, dir, n };
        }
      }
    }
  }
  return best;
}

/** How many existing letters `word` would cross at (r, c) in `dir`; 0 when it does not fit. */
function crossings(grid, dirs, word, r, c, dir, S) {
  const dr = dir === ACROSS ? 0 : 1;
  const dc = dir === ACROSS ? 1 : 0;
  const bit = dir === ACROSS ? 1 : 2;
  const endR = r + dr * (word.length - 1);
  const endC = c + dc * (word.length - 1);
  if (r < 0 || c < 0 || endR >= S || endC >= S) return 0;
  const at = (rr, cc) => (rr >= 0 && cc >= 0 && rr < S && cc < S ? grid[rr][cc] : '');
  // the squares just before and after the word stay empty
  if (at(r - dr, c - dc) || at(endR + dr, endC + dc)) return 0;
  let n = 0;
  for (let i = 0; i < word.length; i++) {
    const rr = r + dr * i;
    const cc = c + dc * i;
    const here = grid[rr][cc];
    if (here) {
      if (here !== word[i] || dirs[rr][cc] & bit) return 0;
      n++;
    } else if (at(rr + dc, cc + dr) || at(rr - dc, cc - dr)) {
      // a new letter beside another word's letter would spell a run without a clue
      return 0;
    }
  }
  return n === word.length ? 0 : n;
}

/** Crops to the letters, numbers the starts and orders the entries. */
function finish(placed) {
  let minR = Infinity; let minC = Infinity; let maxR = -1; let maxC = -1;
  for (const p of placed) {
    const endR = p.dir === ACROSS ? p.row : p.row + p.word.length - 1;
    const endC = p.dir === ACROSS ? p.col + p.word.length - 1 : p.col;
    minR = Math.min(minR, p.row); minC = Math.min(minC, p.col);
    maxR = Math.max(maxR, endR); maxC = Math.max(maxC, endC);
  }
  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(''));
  const entries = placed.map((p) => ({ dir: p.dir, row: p.row - minR, col: p.col - minC, word: p.word, clue: p.clue }));
  for (const e of entries) {
    for (let i = 0; i < e.word.length; i++) {
      if (e.dir === ACROSS) grid[e.row][e.col + i] = e.word[i]; else grid[e.row + i][e.col] = e.word[i];
    }
  }
  const starts = [...new Set(entries.map((e) => e.row * cols + e.col))].sort((a, b) => a - b);
  for (const e of entries) e.num = starts.indexOf(e.row * cols + e.col) + 1;
  entries.sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === ACROSS ? -1 : 1));
  return { rows, cols, grid, entries };
}

/** The squares of an entry, as [row, col] pairs. */
export function cellsOfEntry(e) {
  return Array.from(e.word, (_, i) => (e.dir === ACROSS ? [e.row, e.col + i] : [e.row + i, e.col]));
}

/**
 * Every run of two or more letters in the grid, across and down: each must be exactly one entry
 * (used by the tests; a crossword without stray runs).
 */
export function runsOf(grid) {
  const runs = [];
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = 0; r < rows; r++) {
    let c = 0;
    while (c < cols) {
      if (!grid[r][c]) { c++; continue; }
      const s = c;
      while (c < cols && grid[r][c]) c++;
      if (c - s > 1) runs.push({ dir: ACROSS, row: r, col: s, word: grid[r].slice(s, c).join('') });
    }
  }
  for (let c = 0; c < cols; c++) {
    let r = 0;
    while (r < rows) {
      if (!grid[r][c]) { r++; continue; }
      const s = r;
      let w = '';
      while (r < rows && grid[r][c]) { w += grid[r][c]; r++; }
      if (r - s > 1) runs.push({ dir: DOWN, row: s, col: c, word: w });
    }
  }
  return runs;
}

/**
 * Where typing goes after a letter in square `i` of entry `entry` (Mark, 17 Dec 2026: no Enter, no
 * hunting for the next square). Squares are indexes `row * cols + col`; `filled(i)` says whether a
 * square holds a letter, `given(i)` whether it is a hint letter that typing never overwrites.
 * Returns { entry, i }:
 * - the next empty square of the word after `i` (filled squares are skipped);
 * - else the first empty square of the next entry in clue order that still has one, wrapping round
 *   (the current word comes last, for an empty square before `i`);
 * - else (every square filled) the next square of the word that is not given, or `i` itself.
 */
export function nextSquare({ cols, entries }, entry, i, filled, given = () => false) {
  const at = (e) => cellsOfEntry(e).map(([r, c]) => r * cols + c);
  const cells = at(entry);
  const after = cells.slice(cells.indexOf(i) + 1);
  const open = after.find((x) => !filled(x));
  if (open !== undefined) return { entry, i: open };
  const k = entries.indexOf(entry);
  for (let d = 1; d <= entries.length; d++) {
    const e = entries[(k + d) % entries.length];
    const first = at(e).find((x) => !filled(x));
    if (first !== undefined) return { entry: e, i: first };
  }
  const free = after.find((x) => !given(x));
  return { entry, i: free ?? i };
}

/**
 * Backspace on an empty square (or a hint letter): the square before `i` in the word that is not
 * given, or null at the start of the word. `cells` are the word's square indexes.
 */
export function prevSquare(cells, i, given = () => false) {
  const k = cells.indexOf(i);
  for (let j = k - 1; j >= 0; j--) if (!given(cells[j])) return cells[j];
  return null;
}
