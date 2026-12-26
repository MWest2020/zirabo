// German, French and Spanish word lists (flag taal-defres, phase 2; docs/plans/talen-woordenlijsten.md;
// Mark, mail 26 Dec 2026 00:59 CET: "Ja, akkoord" to MPL-2.0 for French and Spanish and to the letters).
// Run through generator/wordlists.mjs (`node generator/wordlists.mjs --lang de,fr,es`); the sources are
// downloaded at a pinned version into ~/.cache/honeybomb-words/ and checked by sha256 (data/LICENSES.md).
//
// Same method as Dutch and English: a word is a target (may be hidden) when it is in a spelling list AND
// common in Tatoeba's sentences AND not a name; the dictionary (bonus words, a guess that counts) is the
// whole spelling list. Words are folded into the language's game alphabet (public/js/klassiek/letters.js).
//   de: the wortliste of the Trennmuster project (MIT), reformed spelling only; names: German writes every
//       noun with a capital, so a capitalised word is a name when it rarely follows an article, a
//       possessive, a number or an inflected word ("der Tisch", "zwei Hunde", "großes Haus"), or when
//       English writes it with a capital too and German only sometimes puts an article before it (never a word
//       the wortliste also writes in lower case); and the wortliste's own Name/geogr. tags.
//   fr: Grammalecte's lexicon of inflected forms (MPL-2.0), proper nouns (npr) left out;
//   es: the RLA-ES es_ES hunspell dictionary (used under MPL-2.0), expanded with its affix rules here.
//   all: Tatoeba's sentences (CC BY 2.0 FR) for commonness, counts only; the LDNOOBW lists (CC BY 4.0)
//       keep their words out of the common words at build time (nothing of them is shipped), and
//       generator/blocklist/<lang>.txt keeps the offensive ones out of everything.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fetchPinned, tatoebaCounts, SOURCES } from './wordlists.mjs';
import { fold, isGameWord } from '../public/js/klassiek/letters.js';

const LO = 'https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/';
const LDNOOBW = 'https://raw.githubusercontent.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words/5faf2ba42d7b1c0977169ec3611df25a3c08eb13/';

export const SOURCES_MORE = {
  wortliste: {
    git: { repo: 'https://repo.or.cz/wortliste.git', commit: '09e5221e88047e22a4cdf1aea7c59dcb13e28ed2', path: 'wortliste' },
    file: 'wortliste-09e5221.txt',
    sha256: 'e7fe901927f6b9b44c4342884feb339f0ff302041b7b85cf0fc0da4d9631bcd9',
  },
  grammalecte: {
    url: 'https://grammalecte.net/dic/lexique-grammalecte-fr-v7.7.zip',
    file: 'lexique-grammalecte-fr-v7.7.zip',
    sha256: 'bdccf2065e252010253171000a38de84581407896b6bc60aca7d4d69dab7e4d2',
  },
  esDic: { url: `${LO}es/es_ES.dic`, file: 'rla-es-79195b0-es_ES.dic', sha256: '6975dddec3d5d2c676069537bc67b4b5f786c65c5d4cf6703a82acf779ac9ec1' },
  esAff: { url: `${LO}es/es_ES.aff`, file: 'rla-es-79195b0-es_ES.aff', sha256: 'e73a9bf8e1383f4986a5dc9e2fbed49371c0c61f511c626d15586bd433c1cad9' },
  tatoebaDeu: {
    url: 'https://downloads.tatoeba.org/exports/per_language/deu/deu_sentences.tsv.bz2',
    file: 'deu_sentences-2026-12-25.tsv.bz2',
    sha256: '1c1941fab08cf7f26d737f25b96fe8ac08c9a6b1a036c08cd2235294807da5ea',
    tatoeba: true,
  },
  tatoebaFra: {
    url: 'https://downloads.tatoeba.org/exports/per_language/fra/fra_sentences.tsv.bz2',
    file: 'fra_sentences-2026-12-25.tsv.bz2',
    sha256: 'a70b4311ea0fbc254d9ca5fb0f8e84f73905fe579f0c576185d88bb46774ba93',
    tatoeba: true,
  },
  tatoebaSpa: {
    url: 'https://downloads.tatoeba.org/exports/per_language/spa/spa_sentences.tsv.bz2',
    file: 'spa_sentences-2026-12-25.tsv.bz2',
    sha256: 'dc9cbf6c7d2f18564a530769f021b4c9801d29e83be2771aa8d55898375a6e21',
    tatoeba: true,
  },
  ldnoobwDe: { url: `${LDNOOBW}de`, file: 'ldnoobw-5faf2ba-de.txt', sha256: 'ebe44d7772897390e27f7bec412fdcdf0efc294e4db157f8487c4cd8d4fabd55' },
  ldnoobwFr: { url: `${LDNOOBW}fr`, file: 'ldnoobw-5faf2ba-fr.txt', sha256: '79763a705e08256b393952852bb63aa903f4485e0ef02f70735f5e50efff213c' },
  ldnoobwEs: { url: `${LDNOOBW}es`, file: 'ldnoobw-5faf2ba-es.txt', sha256: '073334261cc2e7c08339faefd2f19f9623e8240a0ac18fe2a26c368b897496ce' },
};

const TATOEBA = { de: 'tatoebaDeu', fr: 'tatoebaFra', es: 'tatoebaSpa' };
const BAD = { de: 'ldnoobwDe', fr: 'ldnoobwFr', es: 'ldnoobwEs' };

// a German word that puts a noun after it: articles, possessives, demonstratives, numbers, contractions
const DE_ATTR = new Set(`der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner keines
mein meine meinen meinem meiner meines dein deine deinen deinem deiner deines sein seine seinen seinem seiner seines
ihr ihre ihren ihrem ihrer ihres unser unsere unseren unserem unserer unseres euer eure euren eurem eurer eures
dieser diese dieses diesen diesem jeder jede jedes jeden jedem jener jene jenes jenen jenem welcher welche welches welchen welchem
manche manchen mancher alle allen aller viele vielen vieler wenige wenigen einige einigen mehrere mehreren beide beiden
zwei drei vier fünf sechs sieben acht neun zehn elf zwölf zwanzig hundert tausend
zum zur im am ins vom beim ans aufs übers fürs zu
etwas nichts viel wenig alles`.split(/\s+/));
// (not the bare prepositions: "in Ordnung" would gain a word, but "in Paris" and "nach London" would come back)

/**
 * Word counts from a Tatoeba export, each word folded into the language's alphabet: `counts`; `mid`, how
 * often it stood inside a sentence; `capitals`, how often it was capitalised there; for German `attr`, how
 * often a capitalised use followed a word that puts a noun after it (DE_ATTR, a number, or an inflected
 * lower-case word ending in -e, -en, -er, -em or -es).
 */
function counts(lang, opts) {
  const tsv = execFileSync('bzcat', [fetchPinned(SOURCES_MORE[TATOEBA[lang]], opts)], { maxBuffer: 1 << 30 }).toString('utf8');
  const c = new Map(); const mid = new Map(); const capitals = new Map(); const attr = new Map();
  const bump = (m, w) => m.set(w, (m.get(w) || 0) + 1);
  for (const line of tsv.split('\n')) {
    const text = line.split('\t')[2];
    if (!text) continue;
    let prevEnd = 0;
    let prev = '';
    for (const m of text.matchAll(/[\p{L}]+|\d+/gu)) {
      const token = m[0];
      const startsSentence = prevEnd === 0 || /[.!?…:]/.test(text.slice(prevEnd, m.index));
      prevEnd = m.index + token.length;
      const before = prev;
      prev = token;
      if (/^\d/.test(token)) continue;
      const w = fold(token, lang);
      if (!isGameWord(w, lang)) continue;
      bump(c, w);
      if (startsSentence) continue;
      bump(mid, w);
      const cap = token[0] !== token[0].toLowerCase();
      if (!cap) continue;
      bump(capitals, w);
      if (lang === 'de') {
        const b = before.toLowerCase();
        if (/^\d+$/.test(b) || DE_ATTR.has(b) || (before === b && b.length >= 3 && /(e|en|er|em|es)$/.test(b))) bump(attr, w);
      }
    }
  }
  return { counts: c, mid, capitals, attr };
}

/** The lower-case words of an LDNOOBW list (single words only), folded. */
function bad(lang) {
  return new Set(readFileSync(fetchPinned(SOURCES_MORE[BAD[lang]]), 'utf8').split('\n')
    .map((l) => fold(l.trim(), lang)).filter((w) => w && isGameWord(w, lang)));
}

// ---------- German ----------

/**
 * The wortliste's words in reformed spelling (field 1 of an entry valid for it: two fields, a field 2 of
 * its own, or a field 4 of its own; docs README.wortliste), folded. An entry marked as a name, a place or
 * an abbreviation in its comment counts only when the same word has an untagged entry too (weiß and the
 * name Weiss, Strauß and Strauss); `lower`: words with an entry written in lower case (never a name).
 */
function wortliste() {
  const words = new Set();
  const lower = new Set();
  for (const raw of readFileSync(fetchPinned(SOURCES_MORE.wortliste), 'utf8').split('\n')) {
    if (!raw || raw.startsWith('#')) continue;
    const [body, comment = ''] = raw.split(' # ');
    const f = body.trim().split(';');
    if (f.length < 2) continue;
    const reformed = f.length === 2 || f[1] !== '-2-' || (f.length >= 4 && f[3] !== '-4-');
    if (!reformed) continue;
    const w = fold(f[0], 'de');
    if (!isGameWord(w, 'de')) continue;
    if (/\b(Name|geogr|Abk)/.test(comment)) continue;
    words.add(w);
    if (f[0][0] === f[0][0].toLowerCase()) lower.add(w);
  }
  return { words, lower };
}

/** English Tatoeba: the share of a word's uses inside a sentence that are capitalised. */
function englishCapitals(opts) {
  const { mid, capitals } = tatoebaCounts(SOURCES.tatoebaEng, opts);
  return (w) => { const m = mid.get(w) || 0; return m ? (capitals.get(w) || 0) / m : 0; };
}

function german(cfg, opts) {
  const { words: valid, lower } = wortliste();
  const t = counts('de', opts);
  const en = englishCapitals(opts);
  const { minCount } = cfg.generator.frequency.de;
  const names = new Set();
  for (const [w, m] of t.mid) {
    const caps = t.capitals.get(w) || 0;
    if (!m || caps / m <= 0.5 || lower.has(w)) continue; // mostly lower case, or a lower-case word too: never a name
    const share = (t.attr.get(w) || 0) / caps;
    if (share < 0.15 || (en(w) > 0.5 && share < 0.3)) names.add(w);
  }
  const common = [...t.counts].filter(([w, n]) => n >= minCount && valid.has(w) && !names.has(w)).map(([w]) => w);
  console.log(`de: ${names.size} capitalised words taken for names (${[...names].filter((w) => valid.has(w) && (t.counts.get(w) || 0) >= minCount).length} of them common)`);
  // names leave the common words only: a word the filter takes for a name (wrongly, now and then) still
  // counts when typed; the wortliste's own name tags already keep real names out of the dictionary
  return { common, dictionary: [...valid] };
}

// ---------- French ----------

function french(cfg, opts) {
  const zip = fetchPinned(SOURCES_MORE.grammalecte);
  const text = execFileSync('unzip', ['-p', zip, 'lexique-grammalecte-fr-v7.7.txt'], { maxBuffer: 1 << 28 }).toString('utf8');
  const valid = new Set();
  let header = true;
  for (const line of text.split('\n')) {
    if (header) { if (line.startsWith('id\t')) header = false; continue; }
    const col = line.split('\t');
    const form = col[2];
    const tags = col[4] || '';
    if (!form || /\bnpr\b/.test(tags) || form[0] !== form[0].toLowerCase()) continue;
    const w = fold(form, 'fr');
    if (isGameWord(w, 'fr')) valid.add(w);
  }
  return { common: commonPlain('fr', valid, cfg, opts), dictionary: [...valid] };
}

/** Common words: in `valid`, often enough in Tatoeba, and mostly written in lower case (French, Spanish). */
function commonPlain(lang, valid, cfg, opts) {
  const t = counts(lang, opts);
  const { minCount, maxCapitalShare } = cfg.generator.frequency[lang];
  let names = 0;
  const out = [];
  for (const [w, n] of t.counts) {
    if (n < minCount || !valid.has(w)) continue;
    const m = t.mid.get(w) || 0;
    if (m && (t.capitals.get(w) || 0) / m > maxCapitalShare) { names++; continue; }
    out.push(w);
  }
  console.log(`${lang}: ${names} common words left out as names (mostly capitalised in Tatoeba)`);
  return out;
}

// ---------- Spanish: the hunspell dictionary, expanded ----------

/** Parses a hunspell .aff (SET UTF-8, FLAG UTF-8): flag -> { kind, cross, rules: [{ strip, add, cont, cond }] }. */
export function parseAff(text) {
  const affixes = new Map();
  for (const line of text.split('\n')) {
    const p = line.trim().split(/\s+/);
    if (p[0] !== 'SFX' && p[0] !== 'PFX') continue;
    const [kind, flag] = p;
    if (!affixes.has(flag)) {
      affixes.set(flag, { kind, cross: p[2] === 'Y', rules: [] });
      continue; // the header line: SFX flag Y n
    }
    const strip = p[2] === '0' ? '' : p[2];
    const [addRaw, cont = ''] = p[3].split('/');
    const add = addRaw === '0' ? '' : addRaw;
    const cond = p[4] && p[4] !== '.' ? new RegExp(kind === 'SFX' ? `${p[4]}$` : `^${p[4]}`, 'u') : null;
    affixes.get(flag).rules.push({ strip, add, cont: [...cont], cond });
  }
  return affixes;
}

function applyAffix(word, a, rule) {
  if (rule.cond && !rule.cond.test(word)) return null;
  if (a.kind === 'SFX') {
    if (rule.strip && !word.endsWith(rule.strip)) return null;
    return word.slice(0, word.length - rule.strip.length) + rule.add;
  }
  if (rule.strip && !word.startsWith(rule.strip)) return null;
  return rule.add + word.slice(rule.strip.length);
}

/**
 * Every form of a dictionary entry: the word, each affix of its flags, a suffix's own continuation flags
 * (one level more), and prefixes combined with suffixes where both allow it (cross product).
 */
export function expandEntry(word, flags, affixes) {
  const out = new Set([word]);
  const suffixed = [[word, true]];
  for (const f of flags) {
    const a = affixes.get(f);
    if (!a || a.kind !== 'SFX') continue;
    for (const r of a.rules) {
      const w = applyAffix(word, a, r);
      if (w === null) continue;
      out.add(w);
      suffixed.push([w, a.cross]);
      for (const c of r.cont) {
        const b = affixes.get(c);
        if (!b) continue;
        for (const r2 of b.rules) {
          const w2 = applyAffix(w, b, r2);
          if (w2 !== null) out.add(w2);
        }
      }
    }
  }
  for (const f of flags) {
    const a = affixes.get(f);
    if (!a || a.kind !== 'PFX') continue;
    for (const r of a.rules) {
      for (const [base, cross] of suffixed) {
        if (base !== word && !(cross && a.cross)) continue;
        const w = applyAffix(base, a, r);
        if (w !== null) out.add(w);
      }
    }
  }
  return out;
}

/**
 * Spanish words the RLA-ES es_ES list leaves out though the RAE's dictionary has them (checked 26 Dec 2026:
 * Wiktionary's Spanish entries and Tatoeba's Spanish sentences; the drafts of the themes had dropped them).
 * Folded, with their plurals.
 */
export const ES_EXTRA = ['judo', 'kiwi', 'kiwis', 'tucan', 'tucanes', 'brocoli', 'brocolis', 'calabacin', 'calabacines'];

function spanish(cfg, opts) {
  const affixes = parseAff(readFileSync(fetchPinned(SOURCES_MORE.esAff), 'utf8'));
  const lines = readFileSync(fetchPinned(SOURCES_MORE.esDic), 'utf8').split('\n').slice(1);
  const valid = new Set();
  for (const line of lines) {
    const entry = line.trim().split(/\s+/)[0];
    if (!entry) continue;
    const [word, flags = ''] = entry.split('/');
    if (word[0] !== word[0].toLowerCase()) continue; // a name or an abbreviation
    for (const form of expandEntry(word, [...flags], affixes)) {
      const w = fold(form, 'es');
      if (isGameWord(w, 'es')) valid.add(w);
    }
  }
  for (const w of ES_EXTRA) valid.add(w);
  return { common: commonPlain('es', valid, cfg, opts), dictionary: [...valid] };
}

/**
 * { common, dictionary } for de, fr or es. The LDNOOBW list keeps its words out of the common words (never
 * hidden, never an answer) but not out of the dictionary: it holds ordinary words too (Spanish martillo,
 * concha, asno; German nackt), and the truly offensive ones are hard entries of generator/blocklist/<lang>.txt.
 */
export function buildMore(lang, cfg, opts = {}) {
  const lists = lang === 'de' ? german(cfg, opts) : lang === 'fr' ? french(cfg, opts) : spanish(cfg, opts);
  const out = bad(lang);
  return { common: lists.common.filter((w) => !out.has(w)), dictionary: lists.dictionary };
}
