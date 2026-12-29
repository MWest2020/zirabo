// Raadsel: riddles (flag 'raadsel'). Three to six lines, one question, four answers; afterwards a short
// explanation that points at the line that gives it away. Since Mark's mail of 28 Dec 2026 ("more the
// direction of a riddle than a standard comprehension test") every level is a real riddle with an aha:
// mostly what am I and how can that be, a few that turn on one word or one slip. Makkelijk has more clue
// lines in plain words, Moeilijk fewer (and fewer hints, HINTS). Every riddle is our own (raadsel-data.js),
// in Dutch, English, German, French and Spanish. Pure functions, no DOM: the page (raadsel-app.js) and the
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
  how: { nl: 'Hoe kan dat?', en: 'How can that be?', de: 'Wie kann das sein?', fr: 'Comment est-ce possible ?', es: '¿Cómo puede ser?' },
  word: { nl: 'Lees goed', en: 'Read carefully', de: 'Lies genau', fr: 'Lisez bien', es: 'Lee con atención' },
  who: { nl: 'Wie was het?', en: 'Who was it?', de: 'Wer war es?', fr: 'Qui était-ce ?', es: '¿Quién fue?' },
  what: { nl: 'Wat ben ik?', en: 'What am I?', de: 'Was bin ich?', fr: 'Qui suis-je ?', es: '¿Qué soy?' },
};

/** The first hint: a nudge by kind, that names no sentence and no answer. */
export const NUDGE = {
  how: {
    nl: 'Wat neem je aan zonder dat het er staat? Daar zit de truc.',
    en: 'What are you assuming that the story never says? That is the trick.',
    de: 'Was nimmst du an, ohne dass es dasteht? Da steckt der Trick.',
    fr: 'Que supposez-vous sans que l’énigme le dise ? C’est là qu’est l’astuce.',
    es: '¿Qué das por hecho sin que la historia lo diga? Ahí está el truco.',
  },
  word: {
    nl: 'Lees woord voor woord: één klein woord verandert alles.',
    en: 'Read word by word: one small word changes everything.',
    de: 'Lies Wort für Wort: Ein kleines Wort ändert alles.',
    fr: 'Lisez mot à mot : un petit mot change tout.',
    es: 'Lee palabra por palabra: una sola palabrita lo cambia todo.',
  },
  who: {
    nl: 'Wie weet iets wat hij alleen kan weten als hij het zelf deed?',
    en: 'Who knows something they could only know if they did it?',
    de: 'Wer weiß etwas, das er nur wissen kann, wenn er es selbst getan hat?',
    fr: 'Qui sait quelque chose qu’il ne peut savoir que s’il l’a fait lui-même ?',
    es: '¿Quién sabe algo que solo puede saber si lo hizo él mismo?',
  },
  what: {
    nl: 'Zoek het ene ding waar elke zin op past, ook de vreemdste.',
    en: 'Look for the one thing every line fits, even the strangest one.',
    de: 'Such das eine Ding, auf das jede Zeile passt, auch die seltsamste.',
    fr: 'Cherchez la seule chose qui colle à chaque ligne, même la plus étrange.',
    es: 'Busca la única cosa que encaja con cada frase, incluso la más rara.',
  },
};

/**
 * How many hints a level gives (Mark, mail 28 Dec 2026: "less hint on hard"): the nudge, one wrong answer
 * struck out, and on Makkelijk and Normaal also the sentence that gives it away lit. Moeilijk stops after two.
 */
export const HINTS = { makkelijk: 3, normaal: 3, moeilijk: 2 };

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
export const isRight = (riddle, lang, choice) => (riddle[lang] ?? riddle.en).answer === choice;
