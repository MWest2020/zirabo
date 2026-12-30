// Groeiwoord: a word that grows one letter a rung. The first rung is given; every next rung uses all
// letters of the word before plus one new letter, shuffled. Any real word with exactly those letters
// counts. The ladders are built from our own word lists by generator/groeiwoord.mjs
// (public/klassiek/groeiwoord/<lang>.json); a puzzle is one of them, picked by its seed, so a date or a
// new puzzle's seed gives the same ladder in every browser. Pure functions, no DOM: the page
// (groeiwoord-app.js), the build and the tests share them.

import { makeRng, hashString } from './rng.js';

/** The levels: the first and the last rung's length. */
export const GW_LEVELS = { '4-7': [4, 7], '4-8': [4, 8], '5-9': [5, 9] };
export const GROEIWOORD_LEVELS = Object.keys(GW_LEVELS);
export const GROEIWOORD_LABELS = { '4-7': '4 tot 7', '4-8': '4 tot 8', '5-9': '5 tot 9' };
export const GW_LANGS = ['nl', 'en', 'de', 'fr', 'es'];

/** A word's letters in order: two words with the same key are anagrams. */
export const keyOf = (w) => [...w].sort().join('');

/** The one letter `longer` has more than `shorter`, or null when it is not exactly one more. */
export function addedLetter(shorter, longer) {
  if (longer.length !== shorter.length + 1) return null;
  const count = new Map();
  for (const ch of longer) count.set(ch, (count.get(ch) ?? 0) + 1);
  for (const ch of shorter) {
    const k = count.get(ch);
    if (!k) return null;
    count.set(ch, k - 1);
  }
  for (const [ch, k] of count) if (k === 1) return ch;
  return null;
}

/**
 * Is `longer` a fair next rung after `shorter`: its letters are those of `shorter` plus one, and it
 * is not just `shorter` with a letter in front or behind.
 */
export function isStep(shorter, longer) {
  if (!addedLetter(shorter, longer)) return false;
  return !longer.startsWith(shorter) && !longer.endsWith(shorter);
}

/** The ladder for a seed (a date or a new puzzle's seed) at a level, from the built list. */
export function pickLadder(list, seed, level) {
  const ladders = list.levels?.[level];
  if (!ladders?.length) throw new Error(`groeiwoord: no ladders for ${level}`);
  const rng = makeRng(`groeiwoord|${seed}|${level}|${list.language}`);
  rng.next();
  return ladders[((hashString(`${seed}|${level}`) ^ rng.next()) >>> 0) % ladders.length];
}

/**
 * A puzzle: { ladder (the planned words), rungs: [{ word, key, added, pool }] } with, for every rung
 * after the first, the letters to lay (`pool`, shuffled, the new letter among them; seeded) and which
 * letter is new (`added`).
 */
export function makePuzzle(list, seed, level) {
  const ladder = pickLadder(list, seed, level);
  const rng = makeRng(`groeiwoord-pool|${seed}|${level}`);
  const rungs = ladder.map((word, i) => {
    const added = i ? addedLetter(ladder[i - 1], word) : null;
    let pool = [...word];
    // shuffled, and never in the order of the answer
    for (let t = 0; t < 8; t++) {
      pool = rng.shuffle(pool);
      if (pool.join('') !== word) break;
    }
    return { word, key: keyOf(word), added, pool };
  });
  return { ladder, rungs };
}

/** Does `guess` count on `rung`: exactly its letters, and a real word (the plan's or another). */
export function accepts(list, rung, guess) {
  const g = String(guess).toLowerCase();
  if (keyOf(g) !== rung.key) return false;
  return g === rung.word || (list.accept?.[rung.key] ?? []).includes(g);
}

/** The list without its obscure words: only what an ordinary player recognises counts (the rung words
    are never obscure). */
export function recognisedOnly(list) {
  const obscure = new Set(list.obscure ?? []);
  const accept = Object.fromEntries(Object.entries(list.accept ?? {}).map(([k, l]) => [k, l.filter((w) => !obscure.has(w))]));
  return { ...list, accept };
}

/**
 * Hint: one letter in its place. With `laid` (the slots of the current rung, a letter or ''), the first
 * slot that is empty or holds another letter than the planned word gets its letter. Returns { slot,
 * letter } or null when the rung already reads the planned word.
 */
export function hintFor(rung, laid) {
  for (let s = 0; s < rung.word.length; s++) {
    if (laid[s] !== rung.word[s]) return { slot: s, letter: rung.word[s] };
  }
  return null;
}
