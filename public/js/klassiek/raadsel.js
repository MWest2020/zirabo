// Raadsel: short story riddles (flag 'raadsel'). A story of three to six sentences, one question, four
// answers; afterwards a short explanation that points at the sentence that gives it away. Four kinds:
// what is missing, what cannot be true, who is lying, and how can this be true. Every story is our own
// (raadsel-data.js), in Dutch and English. Pure functions, no DOM: the page (raadsel-app.js) and the
// tests share them.
import { RAADSELS } from './raadsel-data.js';
import { makeRng, hashString } from './rng.js';

export const RAADSEL_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const RAADSEL_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
const LEVEL_NUM = { makkelijk: 1, normaal: 2, moeilijk: 3 };

/** The kind of a riddle as a short heading, per language ("who has it wrong" covers a lie and an honest slip). */
export const KIND = {
  missing: { nl: 'Wat ontbreekt er?', en: 'What is missing?' },
  contradiction: { nl: 'Wat klopt er niet?', en: 'What does not add up?' },
  liar: { nl: 'Wie zit ernaast?', en: 'Who has it wrong?' },
  why: { nl: 'Hoe kan dat?', en: 'How can that be?' },
};

/** The first hint: a nudge by kind, that names no sentence and no answer. */
export const NUDGE = {
  missing: { nl: 'Loop na wat er nodig is, en wat er al is.', en: 'Go over what is needed, and what is already there.' },
  contradiction: { nl: 'Eén detail botst met hoe de wereld werkt: let op data, tijden en natuur.', en: 'One detail clashes with how the world works: watch dates, times and nature.' },
  liar: { nl: 'Leg elke bewering naast wat vaststaat in het verhaal.', en: 'Hold each claim up against what the story says for certain.' },
  why: { nl: 'Er is een gewone verklaring: welk detail lijkt bijzaak?', en: 'There is an ordinary explanation: which detail looks beside the point?' },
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
