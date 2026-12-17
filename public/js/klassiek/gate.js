// The adult question before buying or entering a code, in the style of Bazibo's parental gate: a
// multiplication written out in Dutch words ("zeven keer acht"), answered by typing digits, so
// tapping around never gets through. A wrong answer brings a new question; after MAX_TRIES the gate
// closes.

export const MAX_TRIES = 3;
import { lang } from './lang.js';

const WORDS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
const WORDS_EN = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

function secureRandom() {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  return Math.random();
}

/** a × b with a in 6..12 and b in 3..9: answers 18..108, never a one-digit guess. */
export function makeQuestion(rand = secureRandom, language = lang()) {
  const a = 6 + Math.floor(rand() * 7);
  const b = 3 + Math.floor(rand() * 7);
  const text = language === 'en' ? `What is ${WORDS_EN[a]} times ${WORDS_EN[b]}?` : `Hoeveel is ${WORDS[a]} keer ${WORDS[b]}?`;
  return { a, b, text, answer: a * b };
}

/** True when `typed` is the answer (digits only, spaces ignored). */
export function isAnswer(question, typed) {
  const t = String(typed ?? '').replace(/\s+/g, '');
  return /^\d{1,3}$/.test(t) && Number(t) === question.answer;
}
