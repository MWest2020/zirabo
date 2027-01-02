// Builds Groeiwoord's ladders for the site, from Cortibo's own derived word lists:
//   node generator/groeiwoord.mjs   -> public/klassiek/groeiwoord/<lang>.json (lang = nl, en, de, fr, es)
//
// A ladder grows one letter a rung: every next word has all letters of the word before plus one new
// letter, shuffled. The rungs are common words (data/<lang>/targets.txt: frequent in Tatoeba, no names,
// offensive words out by generator/blocklist/<lang>.txt); a step never just puts a letter in front of or
// behind the word before (OVER -> OVERS is no puzzle), and within a ladder no two rungs are the same
// word stem (a word containing the one before as a whole). What else counts: every real word with
// exactly that rung's letters (data/<lang>/dictionary.txt, offensive words out), shipped per rung as
// `accept` (letters sorted -> the other words), so the page needs no full dictionary. `obscure` lists the
// accepted words few players know (generator/groeiwoord-haiku.mjs, the allow and deny lists).
//
// Every ladder is in the file only when it is valid; tests/unit/groeiwoord.test.mjs checks the built
// files against this build and every ladder again.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeRng } from '../public/js/klassiek/rng.js';
import { loadBlocklist, loadRegional } from './lib.mjs';
import { GW_LEVELS, keyOf, isStep } from '../public/js/klassiek/groeiwoord.js';
import { alphabet, isGameWord } from '../public/js/klassiek/letters.js';
import { MPL } from './woordraden.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const LANGS = ['nl', 'en', 'de', 'fr', 'es'];
export const out = (lang) => join(ROOT, `public/klassiek/groeiwoord/${lang}.json`);
/** At most this many ladders per level and language (a new puzzle picks one by its seed). */
export const MAX_LADDERS = 1500;
/** A start word, and a last word, used at most this many times per level (variety); a level with few
    ladders (the long English ones) allows more, so it keeps enough of them. */
const MAX_PER_END = 5;
const MAX_PER_END_FEW = 12;

/**
 * Fine words elsewhere, but not on a ladder or as a word that counts here (drugs, the body, swearing,
 * slavery): found by an agy (Gemini) read of every word in the built files, 23 Dec 2026.
 */
export const OUT = {
  nl: ['dealen', 'dealer', 'dealers', 'downer', 'downers', 'plaatse', 'tepel', 'tepels', 'verdom', 'verdomd', 'verdomde', 'verdomme', 'vrijden', 'vrijend', 'vrijende'],
  en: ['downer', 'downers', 'genital', 'genitals', 'recta', 'rectal', 'rectum', 'scrota', 'scrotal', 'scrotum', 'slave', 'slaves', 'slavery', 'uppers'],
  de: [],
  fr: [],
  es: [],
};

const words = (file) => readFileSync(join(ROOT, file), 'utf8').split('\n').map((w) => w.trim()).filter(Boolean);

export function buildLadders(lang) {
  const block = loadBlocklist(lang);
  const out = new Set(OUT[lang]);
  const plain = (w) => isGameWord(w, lang) && [...w].length >= 4 && [...w].length <= 9 && !out.has(w);
  const dict = [...new Set(words(`data/${lang}/dictionary.txt`))].filter((w) => plain(w) && !block.blocked(w));
  const known = new Set(dict);
  const targets = [...new Set(words(`data/${lang}/targets.txt`))].filter((w) => plain(w) && known.has(w) && !block.avoided(w)).sort();
  /** The ladders per level from these rung words: { result: level -> { found, ladders }, used: rung keys }. */
  const build = (targets) => {
    // the next rungs of each word: a common word one letter longer with its letters plus one
    const byKey = new Map();
    for (const w of targets) {
      const k = keyOf(w);
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(w);
    }
    const next = new Map();
    for (const w of targets) {
      const k = keyOf(w);
      const out = [];
      for (const ch of alphabet(lang)) {
        const nk = keyOf(k + ch);
        for (const v of byKey.get(nk) ?? []) if (isStep(w, v)) out.push(v);
      }
      next.set(w, out);
    }
    const result = {};
    const used = new Set(); // every rung key that needs an `accept` entry
    for (const [level, [lo, hi]] of Object.entries(GW_LEVELS)) {
      const rng = makeRng(`groeiwoord-build:${lang}:${level}`);
      const chains = [];
      const walk = (chain) => {
        const w = chain[chain.length - 1];
        if (w.length === hi) { chains.push(chain.slice()); return; }
        for (const v of next.get(w)) {
          // no rung contains an earlier rung as a whole (a stem that only grows is no puzzle)
          if (chain.some((u) => v.includes(u))) continue;
          chain.push(v);
          walk(chain);
          chain.pop();
        }
      };
      for (const start of targets.filter((w) => w.length === lo)) walk([start]);
      // variety: in a random order, each start word and each last word at most a few times
      const starts = new Map();
      const ends = new Map();
      const picked = [];
      const cap = chains.length < 300 ? MAX_PER_END_FEW : MAX_PER_END;
      for (const c of rng.shuffle(chains)) {
        const s = c[0];
        const e = c[c.length - 1];
        if ((starts.get(s) ?? 0) >= cap || (ends.get(e) ?? 0) >= cap) continue;
        starts.set(s, (starts.get(s) ?? 0) + 1);
        ends.set(e, (ends.get(e) ?? 0) + 1);
        picked.push(c);
        if (picked.length >= MAX_LADDERS) break;
      }
      result[level] = { found: chains.length, ladders: picked };
      for (const c of picked) for (const w of c.slice(1)) used.add(keyOf(w));
    }
    return { result, used };
  };
  const { result, used } = build(targets);
  // English (flag en-neutraal, 2 Jan 2027): ladders without a US-only or UK-only rung (data/en/regional.txt), for
  // new puzzles and days from daily.enNeutralFrom; their rungs' other words count too
  const regional = loadRegional(lang);
  const neutral = regional.size ? build(targets.filter((w) => !regional.has(w))) : null;
  if (neutral) for (const k of neutral.used) used.add(k);
  // what else counts on a rung: every other real word with exactly its letters
  const dictByKey = new Map();
  for (const w of dict) {
    const k = keyOf(w);
    if (!used.has(k)) continue;
    if (!dictByKey.has(k)) dictByKey.set(k, []);
    dictByKey.get(k).push(w);
  }
  const accept = {};
  for (const [k, list] of [...dictByKey].sort(([a], [b]) => (a < b ? -1 : 1))) accept[k] = list.sort();
  // the accepted words that do not count (the page leaves them out behind flag 'groeiwoord-woorden'): not a
  // rung word, and neither a 'yes' from Claude Haiku (generator/groeiwoord-haiku.mjs) nor on the hand-kept
  // allow list; or on the hand-kept deny list
  const optional = (file) => (existsSync(join(ROOT, file)) ? words(file) : []);
  const verdicts = JSON.parse(readFileSync(join(ROOT, `data/${lang}/groeiwoord-verdicts.json`), 'utf8'));
  const recognised = new Set([...targets, ...Object.keys(verdicts).filter((w) => verdicts[w] === 'yes'), ...optional(`data/${lang}/groeiwoord-allow.txt`)]);
  for (const w of optional(`data/${lang}/groeiwoord-deny.txt`)) recognised.delete(w);
  const obscure = Object.values(accept).flat().filter((w) => !recognised.has(w)).sort();
  return {
    _comment: `Generated by generator/groeiwoord.mjs from data/${lang}/targets.txt (the rungs) and dictionary.txt (what else counts), offensive words out (generator/blocklist/${lang}.txt)${regional.size ? `; levelsNeutral without data/${lang}/regional.txt` : ''}.${MPL[lang] ?? ''}`,
    language: lang,
    levels: Object.fromEntries(Object.entries(result).map(([lvl, r]) => [lvl, r.ladders])),
    ...(neutral ? { levelsNeutral: Object.fromEntries(Object.entries(neutral.result).map(([lvl, r]) => [lvl, r.ladders])) } : {}),
    found: Object.fromEntries(Object.entries(result).map(([lvl, r]) => [lvl, r.found])),
    accept,
    obscure,
  };
}

function main() {
  mkdirSync(dirname(out('nl')), { recursive: true });
  for (const lang of LANGS) {
    const built = buildLadders(lang);
    writeFileSync(out(lang), `${JSON.stringify(built)}\n`);
    const counts = Object.entries(built.levels).map(([l, c]) => `${l}: ${c.length} of ${built.found[l]}`).join(', ');
    console.log(`${lang}: ${counts}; ${Object.keys(built.accept).length} rung keys, ${built.obscure.length} of ${Object.values(built.accept).flat().length} accepted words obscure`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
