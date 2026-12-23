// Kluis: the codebreaker (the old public-domain number game of right and almost-right guesses, our own
// symbols and marks). The computer hides a code of `len` symbols out of `syms`; after every guess the
// player gets one filled dot per symbol in the right place and one open ring per right symbol in
// another place (not which ones). Crack it in ten rows. Pure functions, no DOM: the page (kluis-app.js)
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
export const ROWS = 10;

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

/** The answer to a guess: { exact, near } (exact: right symbol, right place; near: right symbol, other place). */
const CA = new Int8Array(8);
const CB = new Int8Array(8);
export function score(code, guess) {
  let exact = 0;
  CA.fill(0);
  CB.fill(0);
  for (let i = 0; i < code.length; i++) {
    const a = code[i];
    const b = guess[i];
    if (a === b) exact++;
    else { CA[a]++; CB[b]++; }
  }
  let near = 0;
  for (let k = 0; k < 8; k++) near += CA[k] < CB[k] ? CA[k] : CB[k];
  return { exact, near };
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

/** Whether a code would have given every answer so far. rows: [{ guess, exact, near }]. */
export function fits(code, rows) {
  for (const r of rows) {
    const s = score(code, r.guess);
    if (s.exact !== r.exact || s.near !== r.near) return false;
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
  let pool = [];
  forEachCode(level, variant, (c) => {
    if (!fits(c, rows)) return;
    let keep = 0;
    for (let i = 0; i < c.length; i++) if (Number.isInteger(laid[i]) && laid[i] >= 0 && laid[i] === c[i]) keep++;
    if (keep > best) { best = keep; pool = [c.slice()]; } else if (keep === best && pool.length < 4096) pool.push(c.slice());
  });
  if (!pool.length) return null;
  const rng = makeRng(`kluis-hint:${seed}:${rows.length}`);
  return pool[rng.int(pool.length)];
}

/** The rows of a kept game, checked against the code (an answer is always worked out again). */
export function replay(code, level, variant, guesses) {
  const rows = [];
  if (!Array.isArray(guesses)) return rows;
  for (const g of guesses) {
    if (rows.length >= ROWS || !validGuess(g, level, variant)) break;
    const s = score(code, g);
    rows.push({ guess: g.slice(), ...s });
    if (s.exact === code.length) break;
  }
  return rows;
}
