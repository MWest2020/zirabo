// Woordzoeker (word search): grid generator and selection checks. Pure functions, no DOM.
//
// A puzzle is { rows, cols, size, grid: [rows of letters], words: [{ word, r, c, dr, dc }], theme }
// (size: the longer side), and with a solution word (flag 'woordzoeker-oplossing') also
// { solution: 'SMAKELIJK ETEN', rest: [[r, c], ...] }: the cells no word uses, read left to right and top to
// bottom, spell the solution without its spaces (the classic ending; generateWithSolution). Words run in the level's directions (DIRECTION_SETS). Every hidden word
// appears exactly once in the grid (the generator re-checks the whole grid, all 8 directions, after
// the fillers went in), and no hidden word contains another one, so a found word is never ambiguous.

import { makeRng } from './rng.js';
import { alphabet, fold, loose } from './letters.js';

/** The 8 directions as [dr, dc]: right, left, down, up and the four diagonals. */
export const DIRECTIONS = [
  [0, 1], [0, -1], [1, 0], [-1, 0],
  [1, 1], [-1, -1], [1, -1], [-1, 1],
];

/**
 * The directions a level hides its words in (Mark, 22 Dec 2026: "Meeste woorden is de hele rij
 * horizontaal"). Klein: read the usual way only (across, down, and the two diagonals that run left to
 * right); Middel adds backwards across and up; Groot every direction.
 */
export const DIRECTION_SETS = {
  vooruit: [[0, 1], [1, 0], [1, 1], [-1, 1]],
  zes: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0]],
  alle: DIRECTIONS,
};

/**
 * Sizes the player can pick: grid edge, number of words, directions. `phone`: the same level on a phone
 * (wsShape): nine letters across, so a letter stays big on an ordinary phone (Mark, 22 Dec 2026: "Test op
 * een normale s23 of zo. Groter is altijd beter": a Galaxy S23 is 360 px wide, a cell there about 33 px),
 * and the grid grows downwards instead. Groot has no phone shape: sixteen rows of readable letters do not
 * fit a phone, so a phone does not offer it (wsLevels).
 */
export const WS_SIZES = {
  klein: { size: 10, words: 10, dirs: 'vooruit', phone: { rows: 10, cols: 9, words: 9 }, label: 'Klein', solution: [5, 14] },
  middel: { size: 13, words: 14, dirs: 'zes', phone: { rows: 13, cols: 9, words: 12 }, label: 'Middel', solution: [6, 22] },
  // Groot keeps its filler letters: a theme's ~30 words (about 200 letters) cannot fill 256 cells
  groot: { size: 16, words: 18, dirs: 'alle', phone: null, label: 'Groot', solution: null },
};
export const WS_SIZE_IDS = Object.keys(WS_SIZES);

/** Below this width (CSS px) of the screen's short side a screen counts as a phone. */
export const WS_NARROW = 600;

/** 'upright', 'side' (a phone on its side) or null (a tablet or a computer) for a screen of width x height. */
export function wsPhone({ width = 1024, height = 768 } = {}) {
  if (width < WS_NARROW && height >= width) return 'upright';
  if (height < WS_NARROW && width > height) return 'side';
  return null;
}

/** The levels this screen offers: every level on a tablet or a computer; on a phone the ones with a phone shape. */
export function wsLevels(screen) {
  return wsPhone(screen) ? WS_SIZE_IDS.filter((id) => WS_SIZES[id].phone) : WS_SIZE_IDS;
}

/**
 * The grid a level gets on a screen of `width` x `height` CSS px: { rows, cols, words, dirs, shape }.
 * Square on a tablet or a computer; on a phone held upright the level's phone shape (nine across, taller);
 * on a phone on its side the same shape turned (nine high, wider), so it fills the room beside the words.
 */
export function wsShape(id, screen = {}) {
  const s = WS_SIZES[id] ?? WS_SIZES.klein;
  const dirs = DIRECTION_SETS[s.dirs] ?? DIRECTIONS;
  const solution = s.solution ?? null;
  const square = { rows: s.size, cols: s.size, words: s.words, dirs, solution, shape: `${s.size}x${s.size}` };
  const phone = wsPhone(screen);
  if (!s.phone || !phone) return square;
  const { rows, cols, words } = s.phone;
  return phone === 'upright'
    ? { rows, cols, words, dirs, solution, shape: `${rows}x${cols}` }
    : { rows: cols, cols: rows, words, dirs, solution, shape: `${cols}x${rows}` };
}

/** A shape kept with a puzzle's progress ("13x10"), back as { rows, cols }; null when it is no shape. */
export function parseShape(text) {
  const m = /^(\d{1,2})x(\d{1,2})$/.exec(String(text ?? ''));
  if (!m) return null;
  const rows = Number(m[1]);
  const cols = Number(m[2]);
  return rows >= 5 && cols >= 5 && rows <= 20 && cols <= 20 ? { rows, cols } : null;
}

// Filler letters follow the language's letter frequency (rounded per mille), so the fillers do not
// stand out; rare letters stay rare. Dutch (and the English page, which plays the Dutch themes) as
// before; German, French and Spanish (flag taal-defres) in their game alphabet (letters.js).
const FILL = {
  nl: 'E180N100A75T68I65R64O60D59S37L36G34V25H24K23M22U20B16P16W15J15Z14C12F8X1Y1Q1',
  de: 'E174N98I76S73R70A65T62D51H48U44L34C31G30M25O25B19W19F17K12Z11P8V7Ü6Ä5Ö3J3Y1X1Q1',
  fr: 'E147S79A76I75T72N71R66U63L55O54D37C33P30M30V16Q14F11G9B9H7J5X4Y3Z1K1W1',
  es: 'E137A125O87S80R69N67I63D59L50C47T46U39M32P25B14G10V9Y9Q9H7F7Z5J4Ñ3X2K1W1',
};
const POOLS = new Map();
/** The filler letters of a language, each as often as its frequency says. */
function fillPool(lang = 'nl') {
  const key = FILL[lang] ? lang : 'nl';
  if (!POOLS.has(key)) {
    let pool = '';
    for (const [, ch, n] of FILL[key].matchAll(/(\p{Lu})(\d+)/gu)) pool += ch.repeat(Number(n));
    POOLS.set(key, [...pool]);
  }
  return POOLS.get(key);
}

/** Word as grid letters: upper case A-Z. */
export const normalizeWord = (w) => w.toUpperCase();

/** Cells of a placement, as [r, c] pairs. */
export function cellsOf({ word, r, c, dr, dc }) {
  return [...word].map((_, k) => [r + dr * k, c + dc * k]);
}

/** Every place where `word` can be read in `grid` (8 directions); a palindrome counts once. */
export function occurrences(grid, word) {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const found = [];
  const seen = new Set();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== word[0]) continue;
      for (const [dr, dc] of DIRECTIONS) {
        const er = r + dr * (word.length - 1);
        const ec = c + dc * (word.length - 1);
        if (er < 0 || er >= rows || ec < 0 || ec >= cols) continue;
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

/** The kind of a direction: across (h), down (v) or diagonal (d). */
export const dirKind = ([dr, dc]) => (dr === 0 ? 'h' : dc === 0 ? 'v' : 'd');

/** How many cells a line in direction [dr, dc] has at most in a rows x cols grid. */
const lineLength = ([dr, dc], rows, cols) => (dr === 0 ? cols : dc === 0 ? rows : Math.min(rows, cols));

/**
 * How likely a word is picked, by its length against the grid's short side: words of a third to three
 * quarters of the side are the bulk, short ones season it, long ones are rare (a word may never fill a
 * whole line: placeWord). Before 22 Dec 2026 the longest words of a theme were picked first, so on Klein
 * most words ran across almost the whole row.
 */
function lengthWeight(len, side) {
  if (len <= 3) return 0.3;
  const r = len / side;
  if (r <= 0.4) return 0.7;
  if (r <= 0.75) return 1;
  return 0.3;
}

/**
 * Generates a woordzoeker. `words` is the theme's word list (any case); `seed` makes it
 * deterministic. A square grid of `size`, or `rows` x `cols`; `dirs` the directions it may use
 * (default all 8). Returns the puzzle or throws when no grid could be made.
 *
 * Variety (tests/unit/wordsearch.test.mjs checks it over many seeds): no word fills a whole row,
 * column or diagonal; the words are a mix of lengths; across, down and diagonal each get about a
 * third of the words (as far as the directions allow); start cells are drawn evenly over every cell
 * where the word fits.
 */
export function generateWordSearch({ words, size, rows = size, cols = size, count, seed, theme = '', dirs = DIRECTIONS, lang = 'nl' }) {
  const rng = makeRng(`woordzoeker:${rows}x${cols}:${count}:${seed}`);
  const longest = Math.max(...dirs.map((d) => lineLength(d, rows, cols)));
  const side = Math.min(rows, cols);
  // never a word as long as its whole line: it must fit a direction with room to spare
  const pool = [...new Set(words.map(normalizeWord))].filter((w) => w.length >= 3 && w.length < longest);
  const kinds = [...new Set(dirs.map(dirKind))];
  const want = Math.min(count, pool.length);
  // at most a quarter of the words long (over three quarters of the short side)
  const longCap = Math.max(1, Math.ceil(count / 4));
  for (let attempt = 1; attempt <= 60; attempt++) {
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(''));
    // A weighted draw without replacement (Efraimidis-Spirakis): each word's key is u^(1/weight).
    const order = pool
      .map((w) => ({ w, key: ((rng.next() + 1) / 4294967297) ** (1 / lengthWeight(w.length, side)) }))
      .sort((a, b) => b.key - a.key)
      .map((x) => x.w);
    const chosen = [];
    let long = 0;
    for (const word of order) {
      if (chosen.length >= want) break;
      const isLong = word.length / side > 0.75;
      if (isLong && long >= longCap) continue;
      if (!compatible(word, chosen)) continue;
      chosen.push(word);
      if (isLong) long++;
    }
    // Long words first: they are the hardest to fit. A word that finds no place is swapped for the next one.
    const spare = order.filter((w) => !chosen.includes(w));
    const placed = [];
    const used = Object.fromEntries(kinds.map((k) => [k, 0]));
    // how many words lie along each row (across) and each column (down): at most two, so they do not pile up
    const lines = new Map();
    const queue = chosen.sort((a, b) => b.length - a.length);
    while (queue.length && placed.length < want) {
      const word = queue.shift();
      const spot = placeWord(grid, word, dirs, kinds, used, lines, rng);
      if (spot) {
        for (const [k, [r, c]] of cellsOf(spot).entries()) grid[r][c] = word[k];
        placed.push(spot);
        const key = lineKey(spot);
        if (key) lines.set(key, (lines.get(key) ?? 0) + 1);
        used[dirKind([spot.dr, spot.dc])]++;
        continue;
      }
      const next = spare.findIndex((w) => compatible(w, [...placed.map((p) => p.word), ...queue]) && (w.length / side <= 0.75 || long < longCap));
      if (next >= 0) queue.push(spare.splice(next, 1)[0]);
    }
    if (placed.length < want) continue;
    // every kind of direction the level has, more than once in a grid of eight words or more
    const least = want >= 8 ? Math.max(2, Math.floor(want / 5)) : 0;
    if (kinds.some((k) => used[k] < least)) continue;
    if (!fillGrid(grid, placed, rng, fillPool(lang))) continue;
    placed.sort((a, b) => a.word.localeCompare(b.word, 'nl'));
    return { size: Math.max(rows, cols), rows, cols, grid: grid.map((row) => row.join('')), words: placed, theme, attempts: attempt };
  }
  throw new Error(`no woordzoeker for ${theme} ${rows}x${cols} ${seed}`);
}

/**
 * A solution's letters as they go into the grid: upper case, without spaces; accents folded as the
 * language does (letters.js: German keeps Ä Ö Ü, Spanish Ñ; Dutch and French fold every accent).
 */
export const solutionLetters = (text, lang = 'nl') => {
  const keep = alphabet(lang).toUpperCase();
  return [...fold(String(text ?? ''), lang).toUpperCase()].filter((ch) => keep.includes(ch)).join('');
};

/** Whether what the player typed is the solution: only the letters count (no case, spaces or accents). */
/** solutionLetters under another name, for the functions below that shadow it with their language. */
const lettersIn = (x, lang) => solutionLetters(x, lang);

/**
 * Whether what the player typed is the solution: only the letters count (no case, spaces or accents); in German
 * GRÜSSE may be typed GRUESSE or GRUSSE too, in Spanish ESPAÑA as ESPANA (letters.js loose).
 */
export function solutionMatches(typed, solution, lang = 'nl') {
  const t = solutionLetters(typed, lang);
  const s = solutionLetters(solution, lang);
  if (!t) return false;
  if (t === s) return true;
  const plain = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return loose(t, lang) === loose(s, lang) || plain(t) === plain(s);
}

/** The cells no word of `words` uses, left to right and top to bottom. */
export function restCells(rows, cols, words) {
  const used = new Set(words.flatMap((w) => cellsOf(w).map(([r, c]) => r * cols + c)));
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!used.has(r * cols + c)) out.push([r, c]);
  return out;
}

/**
 * A woordzoeker with the classic ending (Mark, 22 Dec 2026: "normaal zit er nog een paar woorden in, zodat de
 * opgeloste puzzel vol zit, of zelf een woord spelt"): no filler letters. The words fill the grid until the
 * cells left over are exactly as many as the letters of a solution, and those cells, read left to right and
 * top to bottom, spell it. The solution is one of the theme's own phrases (`solutions`) or one of its words
 * that is not in the list. `range`: [fewest, most] letters of the solution; `min`: words at least.
 *
 * The same rules as generateWordSearch (the level's directions, never a whole line, at most two words along a
 * row or column, no word inside another, every kind of direction more than once, every word exactly once in
 * the finished grid), but the words cross more (more letters shared) so the grid fills up, and the number of
 * words follows from the grid (Klein about 13 on a phone, Middel about 15 on a phone and 24 square).
 */
/** The share of long words a full grid may have (a grid with filler letters: a quarter). */
export const LONG_SHARE = 0.5;

export function generateWithSolution({ words, solutions = [], size, rows = size, cols = size, min = 8, range, seed, theme = '', dirs = DIRECTIONS, lang = 'nl' }) {
  const solutionLetters = (x) => lettersIn(x, lang); // this language's letters throughout
  const [lo, hi] = range;
  const rng = makeRng(`woordzoeker-oplossing:${rows}x${cols}:${seed}`);
  const longest = Math.max(...dirs.map((d) => lineLength(d, rows, cols)));
  const side = Math.min(rows, cols);
  const pool = [...new Set(words.map(normalizeWord))].filter((w) => w.length >= 3 && w.length < longest);
  const phrases = [...new Set(solutions.map((x) => normalizeWord(x).trim().replace(/\s+/g, ' ')))]
    .filter((x) => solutionLetters(x).length >= lo && solutionLetters(x).length <= hi);
  const kinds = [...new Set(dirs.map(dirKind))];
  for (let attempt = 1; attempt <= 80; attempt++) {
    // stop once the cells left are at most `goal` (drawn per attempt, so solutions vary in length)
    const goal = lo + rng.int(hi - lo + 1);
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(''));
    // longer words first (they fill the grid; short ones fill the gaps last), with some chance in it
    const order = pool
      .map((w) => ({ w, key: w.length + rng.int(4) }))
      .sort((a, b) => b.key - a.key)
      .map((x) => x.w);
    const placed = [];
    const used = Object.fromEntries(kinds.map((k) => [k, 0]));
    const lines = new Map();
    let free = rows * cols;
    let long = 0;
    // enough words, every kind of direction more than once, a rest within the range
    const ready = () => free >= lo && free <= hi && placed.length >= min
      && kinds.every((k) => used[k] >= (placed.length >= 8 ? Math.max(2, Math.floor(placed.length / 5)) : 0));
    // the theme's phrases, and its words that are not in the list (never a word of the list itself)
    const solutionsOf = (n) => [
      ...phrases.filter((x) => solutionLetters(x).length === n && !placed.some((p) => p.word === solutionLetters(x))),
      ...pool.filter((w) => w.length === n && !placed.some((p) => p.word === w)),
    ];
    // a word that does not fit yet (too many long words so far, no room) gets another turn later
    let queue = order;
    let solved = null;
    for (let pass = 0; pass < 3 && queue.length && !solved; pass++) {
      const later = [];
      for (const word of queue) {
        const isLong = word.length / side > 0.75;
        // at most LONG_SHARE of the words long (over three quarters of the short side)
        if (isLong && long >= Math.max(1, Math.floor((placed.length + 1) * LONG_SHARE))) { later.push(word); continue; }
        if (!compatible(word, placed.map((p) => p.word))) continue;
        const spot = denseSpot(grid, word, dirs, kinds, used, lines, { free, lo, goal, fits: (n) => solutionsOf(n).length > 0 }, rng);
        if (!spot) { later.push(word); continue; }
        for (const [k, [r, c]] of cellsOf({ ...spot, word }).entries()) grid[r][c] = word[k];
        free -= spot.fresh;
        placed.push({ word, r: spot.r, c: spot.c, dr: spot.dr, dc: spot.dc });
        const key = lineKey(spot);
        if (key) lines.set(key, (lines.get(key) ?? 0) + 1);
        used[dirKind([spot.dr, spot.dc])]++;
        if (isLong) long++;
        if (free > goal || !ready()) continue;
        solved = fillSolution(grid, placed, rng.shuffle(solutionsOf(free)), lang);
        if (solved) break;
      }
      queue = later;
    }
    // no word fits any more: a rest over `goal` but within the range still makes a solution
    if (!solved && free <= hi && ready()) solved = fillSolution(grid, placed, rng.shuffle(solutionsOf(free)), lang);
    if (solved) {
      placed.sort((a, b) => a.word.localeCompare(b.word, 'nl'));
      return {
        size: Math.max(rows, cols), rows, cols, grid: grid.map((row) => row.join('')), words: placed, theme,
        solution: solved, rest: restCells(rows, cols, placed), attempts: attempt,
      };
    }
  }
  throw new Error(`no woordzoeker with a solution for ${theme} ${rows}x${cols} ${seed}`);
}

/**
 * A place for `word` in the dense fill: the least used kind of direction first, a line with two cells to spare
 * before one with a single one, at most two words along a row or column. Never so many new cells that fewer
 * than `lo` stay free; a spot that leaves a number of cells a solution has (`fits`) at or under `goal` wins;
 * else the spot that shares the most letters (ties at random). Returns { r, c, dr, dc, fresh } or null.
 */
function denseSpot(grid, word, dirs, kinds, used, lines, { free, lo, goal, fits }, rng) {
  const rows = grid.length;
  const cols = grid[0].length;
  const len = word.length;
  const order = rng.shuffle(kinds).sort((a, b) => used[a] - used[b]);
  for (const spare of [2, 1]) {
    for (const kind of order) {
      const options = dirs.filter((d) => dirKind(d) === kind && len <= lineLength(d, rows, cols) - spare);
      let best = null;
      let bestScore = -1;
      for (const [dr, dc] of options) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const er = r + dr * (len - 1);
            const ec = c + dc * (len - 1);
            if (er < 0 || er >= rows || ec < 0 || ec >= cols) continue;
            const key = lineKey({ r, c, dr, dc });
            if (key && (lines.get(key) ?? 0) >= 2) continue;
            let overlap = 0;
            let ok = true;
            for (let k = 0; k < len && ok; k++) {
              const cur = grid[r + dr * k][c + dc * k];
              if (cur === word[k]) overlap++;
              else if (cur) ok = false;
            }
            if (!ok || overlap === len) continue;
            const fresh = len - overlap;
            const left = free - fresh;
            if (left < lo) continue;
            const hit = left <= goal && fits(left);
            // a solution's length reached first; then shared letters, which fill the grid; then chance
            const score = (hit ? 1000 : 0) + Math.min(overlap, 3) * 10 + rng.int(12);
            if (score > bestScore) { best = { r, c, dr, dc, fresh }; bestScore = score; }
          }
        }
      }
      if (best) return best;
    }
  }
  return null;
}

/** Writes the first of `candidates` that keeps every word unique into the free cells; returns it, or null. */
function fillSolution(grid, placed, candidates, lang = 'nl') {
  const rest = [];
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) if (!grid[r][c]) rest.push([r, c]);
  for (const candidate of candidates) {
    const letters = lettersIn(candidate, lang);
    if (letters.length !== rest.length) continue;
    rest.forEach(([r, c], k) => { grid[r][c] = letters[k]; });
    if (placed.every((p) => occurrences(grid, p.word).length === 1)) return candidate;
  }
  for (const [r, c] of rest) grid[r][c] = '';
  return null;
}

/**
 * A place for `word`: the least used kind of direction first (across, down, diagonal; ties at random),
 * then the next kind when it does not fit; a line with two cells to spare before one with a single one.
 */
function placeWord(grid, word, dirs, kinds, used, lines, rng) {
  const rows = grid.length;
  const cols = grid[0].length;
  const order = rng.shuffle(kinds).sort((a, b) => used[a] - used[b]);
  // first with two cells to spare on its line (a word one short of the edge reads as the whole row), then one
  for (const spare of [2, 1]) {
    for (const kind of order) {
      const options = dirs.filter((d) => dirKind(d) === kind && word.length <= lineLength(d, rows, cols) - spare);
      if (!options.length) continue;
      const spot = findSpot(grid, word, options, lines, rng);
      if (spot) return spot;
    }
  }
  return null;
}

/** The row of a word across ("h3") or the column of a word down ("v7"); null for a diagonal. */
const lineKey = ({ r, c, dr, dc }) => (dr === 0 ? `h${r}` : dc === 0 ? `v${c}` : null);

/** A random spot for `word` in one of `dirs`, preferring spots that cross letters already placed. */
function findSpot(grid, word, dirs, lines, rng) {
  const rows = grid.length;
  const cols = grid[0].length;
  const len = word.length;
  // the start cells from which the word stays inside the grid, per direction: drawn evenly
  const range = (d, n) => (d > 0 ? [0, n - len] : d < 0 ? [len - 1, n - 1] : [0, n - 1]);
  let best = null;
  let bestScore = -1;
  for (let tries = 0; tries < 160; tries++) {
    const [dr, dc] = rng.pick(dirs);
    const [r0, r1] = range(dr, rows);
    const [c0, c1] = range(dc, cols);
    if (r1 < r0 || c1 < c0) continue;
    const r = r0 + rng.int(r1 - r0 + 1);
    const c = c0 + rng.int(c1 - c0 + 1);
    const key = lineKey({ r, c, dr, dc });
    if (key && (lines.get(key) ?? 0) >= 2) continue;
    let overlap = 0;
    let ok = true;
    for (let k = 0; k < len && ok; k++) {
      const cur = grid[r + dr * k][c + dc * k];
      if (cur === word[k]) overlap++;
      else if (cur) ok = false;
    }
    // A word lying entirely on another one is no placement.
    if (!ok || overlap === len) continue;
    // Some crossing is nice; too much makes words hard to tell apart.
    const score = Math.min(overlap, 2) * 10 + rng.int(10);
    if (score > bestScore) { best = { word, r, c, dr, dc }; bestScore = score; }
    if (bestScore >= 20 && tries > 30) break;
  }
  return best;
}

/** Fills the empty cells; retries the fillers until every hidden word appears exactly once. */
function fillGrid(grid, placed, rng, pool = fillPool('nl')) {
  const empty = [];
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < grid[r].length; c++) if (!grid[r][c]) empty.push([r, c]);
  for (const [r, c] of empty) grid[r][c] = pool[rng.int(pool.length)];
  for (let round = 0; round < 30; round++) {
    const dupes = placed.filter((p) => occurrences(grid, p.word).length !== 1);
    if (!dupes.length) return true;
    // Re-roll the filler cells of every extra occurrence.
    const fixed = new Set(placed.flatMap((p) => cellsOf(p).map(([r, c]) => `${r},${c}`)));
    for (const p of dupes) {
      for (const occ of occurrences(grid, p.word)) {
        for (const [r, c] of cellsOf(occ)) {
          if (!fixed.has(`${r},${c}`)) grid[r][c] = pool[rng.int(pool.length)];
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
  // a square grid's edge, or { rows, cols }
  const [rows, cols] = typeof size === 'number' ? [size, size] : [size.rows, size.cols];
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
    if (er >= 0 && er < rows && ec >= 0 && ec < cols) break;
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

/**
 * The themes' language: German, French and Spanish pages (flag taal-defres) play their own themes
 * (data/woordzoeker/<lang>.txt); English pages their own English ones under the flag 'en-neutraal' (2 Jan 2027:
 * words spelled and used the same in the US and the UK), else the Dutch ones, as before; Dutch pages the Dutch.
 */
export const themesLang = (l, neutral) => (['de', 'fr', 'es'].includes(l) || (l === 'en' && neutral) ? l : 'nl');
/**
 * Progress per themes' language: the Dutch key as before; German, French, Spanish and English their own
 * (woordzoeker-de ... woordzoeker-en). An English player's puzzles played before the flag were Dutch themes and
 * stay under the Dutch key, where the Dutch page still shows them; the English themes start with no puzzle
 * marked done, so none is marked finished that was not played.
 */
export const progressKey = (l) => (l === 'nl' ? 'woordzoeker' : `woordzoeker-${l}`);
