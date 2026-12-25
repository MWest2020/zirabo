// Raadsel: short story riddles (flag 'raadsel'). A story of three to six sentences, one question, four
// answers; afterwards a short explanation that points at the sentence that gives it away. Four kinds, each
// with a twist: how can that be, read carefully, who was it, and what am I. Every story is our own
// (raadsel-data.js), in Dutch and English. Pure functions, no DOM: the page (raadsel-app.js) and the
// tests share them.
import { RAADSELS } from './raadsel-data.js';
import { makeRng, hashString } from './rng.js';

export const RAADSEL_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const RAADSEL_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
const LEVEL_NUM = { makkelijk: 1, normaal: 2, moeilijk: 3 };

/** The kind of a riddle as a short heading, per language. Since Mark's mail of 25 Dec 2026 ("geen raadsel, maar
 *  gewoon vragen") every kind turns on a twist: a situation that seems impossible, a word that changes everything, a
 *  small slip that gives someone away, a thing that describes itself in disguise. */
export const KIND = {
  how: { nl: 'Hoe kan dat?', en: 'How can that be?' },
  word: { nl: 'Lees goed', en: 'Read carefully' },
  who: { nl: 'Wie was het?', en: 'Who was it?' },
  what: { nl: 'Wat ben ik?', en: 'What am I?' },
};

/** The first hint: a nudge by kind, that names no sentence and no answer. */
export const NUDGE = {
  how: { nl: 'Wat neem je aan zonder dat het er staat? Daar zit de truc.', en: 'What are you assuming that the story never says? That is the trick.' },
  word: { nl: 'Lees woord voor woord: één klein woord verandert alles.', en: 'Read word by word: one small word changes everything.' },
  who: { nl: 'Wie weet iets wat hij alleen kan weten als hij het zelf deed?', en: 'Who knows something they could only know if they did it?' },
  what: { nl: 'Zoek het ene ding waar elke zin op past, ook de vreemdste.', en: 'Look for the one thing every line fits, even the strangest one.' },
};

/** A level's riddles in a fixed shuffled order (the same on every device). */
export function pool(level) {
  const list = RAADSELS.filter((r) => r.level === LEVEL_NUM[level]);
  return makeRng(`raadsel:order:${level}`).shuffle(list);
}

export const byId = (id) => RAADSELS.find((r) => r.id === id) ?? null;

const DAY = 86400000;
const EPOCH = Date.UTC(2026, 11, 25);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

/**
 * The riddle for a seed at a level. A date gives the day's riddle (one a day, round the list); any other
 * seed starts at its own place in the list and skips the riddles this device has seen (`seen`: ids),
 * so new puzzles do not repeat until the level's list is through.
 */
export function pickRiddle(seed, level, seen = []) {
  const list = pool(level);
  if (!list.length) return null;
  if (isDate(seed)) {
    const day = Math.floor((Date.UTC(+seed.slice(0, 4), +seed.slice(5, 7) - 1, +seed.slice(8, 10)) - EPOCH) / DAY);
    return list[((day % list.length) + list.length) % list.length];
  }
  const start = hashString(`raadsel:${seed}`) % list.length;
  const done = new Set(seen);
  for (let k = 0; k < list.length; k++) {
    const r = list[(start + k) % list.length];
    if (!done.has(r.id)) return r;
  }
  return list[start];
}

/** The answer chosen: right or not. */
export const isRight = (riddle, lang, choice) => riddle[lang].answer === choice;
