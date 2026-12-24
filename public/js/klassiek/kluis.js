// Kluis: the codebreaker (the old public-domain number game of right and almost-right guesses, our own
// symbols and marks). The computer hides a code of `len` symbols out of `syms`; after every guess each
// place gets its own mark (Mark, 24 Dec 2026: a count of dots not tied to a place was "erg verwarrend"):
// a filled dot when that symbol is in that place, an open ring when the symbol is in the code at another
// place, nothing when it is not (any more) in the code. A symbol laid twice gets a ring only as often as
// the code still holds it, right places first (the word-game rule). Crack it within the level's rows. Pure functions, no DOM: the page (kluis-app.js)
// and the tests share them. Seeded with Cortibo's rng.js, so a date or a seed gives the same code in
// every browser.
//
// A level: { len, syms }; a variant: 'u' (every symbol at most once in the code) or 'd' (repeats allowed).
// A code or a guess: an array of symbol numbers 0..syms-1.

import { makeRng } from './rng.js';

export const KLUIS_LEVELS = ['4', '5', '6'];
export const KLUIS_LABELS = { 4: '4 uit 6', 5: '5 uit 7', 6: '6 uit 8' };
export const KLUIS_SHAPE = { 4: { len: 4, syms: 6 }, 5: { len: 5, syms: 7 }, 6: { len: 6, syms: 8 } };
export const VARIANTS = ['u', 'd'];
/** Without the player's own choice: repeats only at the top level (design card). */
export const DEFAULT_VARIANT = { 4: 'u', 5: 'u', 6: 'd' };
/**
 * The rows per level. A mark per place tells far more than a count, so a player who only takes hints
 * (a row that fits every answer so far) cracks a code in 3 to 4.5 rows on average, at worst 4 (4 of 6),
 * 7 (5 of 7, 6 of 8 with repeats): the rows leave one or two to spare over that and no more.
 */
export const KLUIS_ROWS = { 4: 7, 5: 8, 6: 8 };
/** The most rows of any level (the page's frame and kept games). */
export const ROWS = 8;
export const rowsOf = (level) => KLUIS_ROWS[level] ?? KLUIS_ROWS[4];
/** A place's mark: the symbol in this place, elsewhere in the code, or not in it. */
export const HIT = 2;
export const NEAR = 1;
export const MISS = 0;

/** The symbols, in the tray's order: an id (CSS class and key), its shape name in both languages. */
export const SYMBOLS = [
  { id: 'cirkel', nl: 'cirkel', en: 'circle' },
  { id: 'vierkant', nl: 'vierkant', en: 'square' },
  { id: 'driehoek', nl: 'driehoek', en: 'triangle' },
  { id: 'ruit', nl: 'ruit', en: 'diamond' },
  { id: 'zeshoek', nl: 'zeshoek', en: 'hexagon' },
  { id: 'ster', nl: 'ster', en: 'star' },
  { id: 'kruis', nl: 'kruis', en: 'cross' },
  { id: 'hart', nl: 'hart', en: 'heart' },
];

export const shapeOf = (level) => KLUIS_SHAPE[level] ?? KLUIS_SHAPE[4];

/** The hidden code of a puzzle: the seed, the level and the variant decide it. */
export function makeCode(seed, level, variant = DEFAULT_VARIANT[level] ?? 'u') {
  const { len, syms } = shapeOf(level);
  const rng = makeRng(`kluis:${seed}:${level}:${variant}`);
  if (variant === 'd') return Array.from({ length: len }, () => rng.int(syms));
  return rng.shuffle(Array.from({ length: syms }, (_, k) => k)).slice(0, len);
}

/**
 * The marks of a guess, one per place (HIT 2, NEAR 1, MISS 0), written into `out`. The places that hit
 * first; then, left to right, a NEAR for a symbol the code still holds elsewhere (each of the code's
 * symbols answers one place only).
 */
const LEFT = new Int8Array(8);
export function marksInto(code, guess, out) {
  LEFT.fill(0);
  for (let i = 0; i < code.length; i++) {
    if (code[i] === guess[i]) out[i] = HIT;
    else { out[i] = MISS; LEFT[code[i]]++; }
  }
  for (let i = 0; i < code.length; i++) {
    if (out[i] !== HIT && LEFT[guess[i]] > 0) { out[i] = NEAR; LEFT[guess[i]]--; }
  }
  return out;
}

/** The answer to a guess: { marks, exact, near } (marks per place; exact and near count them). */
export function score(code, guess) {
  const marks = marksInto(code, guess, new Array(code.length));
  let exact = 0;
  let near = 0;
  for (const m of marks) { if (m === HIT) exact++; else if (m === NEAR) near++; }
  return { marks, exact, near };
}

/** A guess that the rules of the variant allow: the right length, known symbols, no repeat in 'u'. */
export function validGuess(guess, level, variant) {
  const { len, syms } = shapeOf(level);
  if (!Array.isArray(guess) || guess.length !== len) return false;
  if (!guess.every((s) => Number.isInteger(s) && s >= 0 && s < syms)) return false;
  return variant === 'd' || new Set(guess).size === len;
}

/**
 * Every code of a level and variant (4 of 6: 360 or 1,296; 6 of 8: 20,160 or 262,144), handed to `fn`
 * one by one in the same array (copy it to keep it); `fn` returning true stops the walk.
 */
export function forEachCode(level, variant, fn) {
  const { len, syms } = shapeOf(level);
  const cur = new Array(len).fill(0);
  const used = new Int8Array(syms);
  let stop = false;
  const walk = (i) => {
    if (i === len) { if (fn(cur)) stop = true; return; }
    for (let s = 0; s < syms && !stop; s++) {
      if (variant !== 'd' && used[s]) continue;
      cur[i] = s;
      used[s]++;
      walk(i + 1);
      used[s]--;
    }
  };
  walk(0);
}

/** Whether a code would have given every answer so far. rows: [{ guess, marks }]. */
const TRY = new Int8Array(8);
export function fits(code, rows) {
  for (const r of rows) {
    marksInto(code, r.guess, TRY);
    for (let i = 0; i < code.length; i++) if (TRY[i] !== r.marks[i]) return false;
  }
  return true;
}

/** How many codes still fit every answer so far (the hint's pool; also for the tests). */
export function countFitting(level, variant, rows) {
  let n = 0;
  forEachCode(level, variant, (c) => { if (fits(c, rows)) n++; });
  return n;
}

/**
 * The hint: a whole guess that fits every answer so far, so it is never a wasted row. It keeps the
 * symbols the player laid in the row where it can (the fitting code that agrees with most of them),
 * and among those picks one by the seed, the same in every browser. Null when nothing fits (never,
 * with answers the page computed itself).
 */
export function hintGuess(level, variant, rows, laid = [], seed = '') {
  let best = -1;
  // one pick among every tie (reservoir sampling with the seeded rng): no cap on the ties, so no lean
  // towards the first codes in order (before: the first 4,096, so 6 of 8 2x always hinted 00xxxx)
  const rng = makeRng(`kluis-hint:${seed}:${rows.length}`);
  // no answers yet: every code fits, so the hint is the laid places plus a fair draw for the rest
  // (the same pick as among all ties, without walking every code: 262,144 at 6 of 8 2x)
  if (!rows.length) {
    const { len, syms } = shapeOf(level);
    const g = Array.from({ length: len }, (_, i) => (Number.isInteger(laid[i]) && laid[i] >= 0 && laid[i] < syms ? laid[i] : -1));
    if (variant === 'd') return g.map((s) => (s >= 0 ? s : rng.int(syms)));
    const kept = g.filter((s) => s >= 0);
    if (new Set(kept).size === kept.length) {
      const rest = rng.shuffle(Array.from({ length: syms }, (_, s) => s).filter((s) => !kept.includes(s)));
      return g.map((s) => (s >= 0 ? s : rest.pop()));
    }
  }
  let pick = null;
  let ties = 0;
  forEachCode(level, variant, (c) => {
    if (!fits(c, rows)) return;
    let keep = 0;
    for (let i = 0; i < c.length; i++) if (Number.isInteger(laid[i]) && laid[i] >= 0 && laid[i] === c[i]) keep++;
    if (keep < best) return;
    if (keep > best) { best = keep; ties = 0; }
    ties++;
    if (rng.int(ties) === 0) pick = c.slice();
  });
  return pick;
}

/** Before 24 Dec 2026 (PR #101) every level had ten rows. */
export const OLD_ROWS = 10;

/**
 * The rows of a kept game's board: the level's, or the old ten for a game kept before #101 that played
 * more rows than the level has now (so a code cracked in row 9 stays cracked and a game in play keeps
 * its rows). A game kept since #101 never has more guesses than its level's rows.
 */
export function rowsFor(level, guesses) {
  const n = Array.isArray(guesses) ? guesses.length : 0;
  return n > rowsOf(level) ? OLD_ROWS : rowsOf(level);
}

/** The rows of a kept game, checked against the code (an answer is always worked out again). */
export function replay(code, level, variant, guesses, max = rowsOf(level)) {
  const rows = [];
  if (!Array.isArray(guesses)) return rows;
  for (const g of guesses) {
    if (rows.length >= max || !validGuess(g, level, variant)) break;
    const s = score(code, g);
    rows.push({ guess: g.slice(), ...s });
    if (s.exact === code.length) break;
  }
  return rows;
}
