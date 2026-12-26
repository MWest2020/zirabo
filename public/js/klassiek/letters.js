// The letters of the games of words per language (Mark, mail 26 Dec 2026 00:59 CET: "Ja, akkoord" to the
// proposal in docs/plans/talen-woordenlijsten.md, issue #115), as the crosswords and Scrabble of each
// language do:
//   nl, en, fr: a to z (French folds every accent: É is E, Ç is C, Œ is OE);
//   de: a to z plus ä, ö and ü as letters of their own; ß is written ss (other accents fold: café is cafe);
//   es: a to z plus ñ as a letter of its own (the accents fold: canción is cancion, pingüino is pinguino).
// Words are kept, compared and stored in lower case in this alphabet; a game shows them in capitals.
// Shared by the pages (the keyboards, the checks) and the generator (generator/wordlists.mjs), so both
// fold a word the same way.

/** Each language's letters beyond a to z. */
export const EXTRA = Object.freeze({ nl: '', en: '', fr: '', de: 'äöü', es: 'ñ' });

/** Each language's whole alphabet, a to z first. */
export const alphabet = (lang) => `abcdefghijklmnopqrstuvwxyz${EXTRA[lang] ?? ''}`;

/** The vowels (a word needs one). */
export const vowels = (lang) => `aeiouy${lang === 'de' ? 'äöü' : ''}`;

const KEEP = { de: /[äöü]/, es: /[ñ]/ };

/**
 * A word in the language's game alphabet, lower case: ß -> ss, œ -> oe, æ -> ae, every other accent
 * folded except the letters the language keeps. Returns the folded word (it may still hold letters
 * outside the alphabet, such as a hyphen or a digit: `isGameWord` tells).
 */
export function fold(word, lang) {
  // precomposed first (macOS or a paste may give a + combining diaeresis): ä stays one letter
  let s = String(word).normalize('NFC').toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae');
  const keep = KEEP[lang];
  let out = '';
  for (const ch of s) {
    if (keep && keep.test(ch)) { out += ch; continue; }
    out += ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  return out.normalize('NFC');
}

const RE = new Map();
/** Only letters of the language's alphabet. */
export function isGameWord(word, lang) {
  if (!RE.has(lang)) RE.set(lang, new RegExp(`^[${alphabet(lang)}]+$`, 'u'));
  return RE.get(lang).test(word);
}

/** The keyboard rows of a language (capitals), its usual layout with its own letters. */
export const KEYBOARDS = Object.freeze({
  nl: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  en: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
  de: ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM'],
  fr: ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'],
  es: ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'],
});

/**
 * A typed key as the letters it types in the language (a physical keyboard's é in French is E), or ''.
 * Mostly one letter; German ß (and capital ẞ) types SS, as the games write it (the letters above).
 */
export function keyLetter(key, lang) {
  if (typeof key !== 'string') return '';
  key = key.normalize('NFC');
  if ([...key].length !== 1) return '';
  const f = fold(key, lang);
  if (/^[ßẞ]$/.test(key)) return isGameWord(f, lang) ? f.toUpperCase() : '';
  return [...f].length === 1 && isGameWord(f, lang) ? f.toUpperCase() : '';
}

/**
 * A word with the language's own letters loosened, for what a player types where no keyboard of the page
 * helps (Woordzoeker's solution): German Ä Ö Ü as AE OE UE or A O U, Spanish Ñ as N. Upper case in, upper case out.
 */
export function loose(upper, lang) {
  if (lang === 'de') return upper.replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE');
  if (lang === 'es') return upper.replace(/Ñ/g, 'N');
  return upper;
}
