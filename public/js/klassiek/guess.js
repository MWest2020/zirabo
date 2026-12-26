// Woordraden: guess the hidden word in six tries. Pure functions, no DOM: the page
// (woordraden-app.js), the build script and the tests share them.
//
// Each guess gets a mark per letter: 'right' (this letter in this place), 'elsewhere' (in the word,
// in another place) or 'absent'. Letters that occur more often are counted: a letter is marked
// 'elsewhere' only as often as the word has it left over after the 'right' ones.

import { makeRng } from './rng.js';

export const WR_LEVELS = ['4', '5', '6'];
// the first label carries the word (like Schenken's "4 kleuren"), so the switch and the language fit one row on a phone
export const WR_LABELS = { 4: '4 letters', 5: '5', 6: '6' };
export const WR_LANGS = ['nl', 'en', 'de', 'fr', 'es'];
export const TRIES = 6;

/** The marks for `guess` against `answer` (same length, upper case): ['right' | 'elsewhere' | 'absent', ...]. */
export function score(guess, answer) {
  const n = answer.length;
  const marks = new Array(n).fill('absent');
  const left = new Map();
  for (let i = 0; i < n; i++) {
    if (guess[i] === answer[i]) marks[i] = 'right';
    else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
  }
  for (let i = 0; i < n; i++) {
    if (marks[i] === 'right') continue;
    const k = left.get(guess[i]) ?? 0;
    if (k > 0) { marks[i] = 'elsewhere'; left.set(guess[i], k - 1); }
  }
  return marks;
}

const RANK = { absent: 1, elsewhere: 2, right: 3 };

/** The best mark each letter has had so far (for the keyboard): { A: 'right', ... }. */
export function keyMarks(guesses, answer) {
  const out = {};
  for (const g of guesses) {
    score(g, answer).forEach((m, i) => {
      const ch = g[i];
      if (!out[ch] || RANK[m] > RANK[out[ch]]) out[ch] = m;
    });
  }
  return out;
}

const DAY_MS = 86400000;
const dayNumber = (date, launch) => {
  const [a, b] = [date, launch].map((d) => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); });
  return Math.round((a - b) / DAY_MS);
};

/**
 * The word to guess. Today's (and the archive's) word: the next one of the list per day from the
 * launch date, so no word comes back before the whole list has been used. A new puzzle: a word
 * picked by its seed. `answers` is in the build's fixed order (generator/woordraden.mjs).
 */
export function answerFor(answers, pick, launchDate) {
  if (pick.kind === 'extra') return makeRng(`woordraden:${pick.seed}`).pick(answers);
  const k = dayNumber(pick.date, launchDate);
  return answers[((k % answers.length) + answers.length) % answers.length];
}
