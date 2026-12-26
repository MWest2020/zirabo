#!/usr/bin/env node
// Builds the word data the generator and validator use, from pinned sources:
//
//   data/<lang>/targets.txt     words that may be hidden in a puzzle or be a listed bonus word
//                               (common, not a name, not blocked or avoided)
//   data/<lang>/dictionary.txt  every real word a player may swipe for bonus points (the whole
//                               dictionary, not only common words; offensive words blocked)
//
// Only the derived lists are committed (with their licence notices in data/LICENSES.md);
// the sources are downloaded into ~/.cache/honeybomb-words/ and checked by sha256.
//
//   node generator/wordlists.mjs
//
// Sources (see data/LICENSES.md and docs/design.md). For a target word a word must be in a
// dictionary-style list (spelling) AND occur often enough in Tatoeba's sentences (commonness),
// mostly in lower case (not a name such as "Harry" or "Taro"):
//   en: 12dicts 6.0.2 by Alan Beale (wordlist.aspell.net/12dicts), lists 3of6game and 2of4brif
//       for targets; for the dictionary every list the author released to the public domain
//       (all but the AGID-derived 2of12inf and 2+2+3*), without abbreviations
//   nl: OpenTaal Nederlandse woordenlijst, commit b250510 (Revised BSD License, chosen of BSD/CC BY 3.0)
//   both: Tatoeba sentences (CC BY 2.0 FR), used only to count how often a word occurs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { isDictionaryWord, isMain, isTargetCandidate, loadConfig, ROOT } from './lib.mjs';

const CACHE = join(homedir(), '.cache', 'honeybomb-words');

export const SOURCES = {
  twelvedicts: {
    url: 'https://downloads.sourceforge.net/wordlist/12dicts-6.0.2.zip',
    file: '12dicts-6.0.2.zip',
    sha256: '64ac1d35acb66b550c7ebc56e080b62e0bad8f5984d72059dc2e05ac48780e52',
  },
  opentaal: {
    url: 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/b250510dda431785f962019167d1415198ff3905/wordlist.txt',
    file: 'opentaal-wordlist-b250510.txt',
    sha256: '12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be',
  },
  // Tatoeba publishes a fresh export every day and keeps no old ones, so these pin the
  // snapshots we used (downloaded 2026-12-05). With another snapshot the counts shift a little;
  // pass --accept-new-tatoeba to download today's export and print its checksum.
  tatoebaEng: {
    url: 'https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences.tsv.bz2',
    file: 'eng_sentences-2026-12-05.tsv.bz2',
    sha256: '06f0fe7ea94fb93fda0d5d75822890cfd0e7160ae5f535c6b8fea7e2c04db1fd',
    tatoeba: true,
  },
  tatoebaNld: {
    url: 'https://downloads.tatoeba.org/exports/per_language/nld/nld_sentences.tsv.bz2',
    file: 'nld_sentences-2026-12-05.tsv.bz2',
    sha256: 'b8a96bf62b7d95b1a5967429c46c852d95aafe7c4575c4a317c9bb7ebe9ce2ab',
    tatoeba: true,
  },
};

export function fetchPinned(src, { acceptNew = false } = {}) {
  mkdirSync(CACHE, { recursive: true });
  const fresh = acceptNew && src.tatoeba;
  const file = fresh ? src.file.replace(/\d{4}-\d{2}-\d{2}/, new Date().toISOString().slice(0, 10)) : src.file;
  const path = join(CACHE, file);
  if (existsSync(path) && !fresh) {
    const got = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (got !== src.sha256) throw new Error(`${file}: sha256 ${got}, expected ${src.sha256} (delete it to download again)`);
    return path;
  }
  // Download to a temporary name; only a complete download with the right checksum (or, with
  // --accept-new-tatoeba, any complete download) becomes the cached file.
  const tmp = `${path}.tmp`;
  if (src.git) {
    // a file of a git repository at a pinned commit (repo.or.cz serves no plain file to curl)
    const dir = `${path}.git`;
    execFileSync('git', ['init', '-q', dir]);
    execFileSync('git', ['-C', dir, 'fetch', '-q', '--depth', '1', src.git.repo, src.git.commit], { stdio: 'inherit' });
    writeFileSync(tmp, execFileSync('git', ['-C', dir, 'show', `FETCH_HEAD:${src.git.path}`], { maxBuffer: 1 << 28 }));
    execFileSync('rm', ['-rf', dir]);
  } else execFileSync('curl', ['-sSfL', '-m', '600', '-o', tmp, src.url], { stdio: 'inherit' });
  const got = createHash('sha256').update(readFileSync(tmp)).digest('hex');
  if (got !== src.sha256 && !fresh) {
    unlinkSync(tmp);
    throw new Error(`${file}: sha256 ${got}, expected ${src.sha256}`);
  }
  if (got !== src.sha256) console.warn(`${file}: new snapshot ${got}; update SOURCES and data/LICENSES.md`);
  renameSync(tmp, path);
  return path;
}

const plain = (w) => /^[a-z]+$/.test(w);

function unzipText(zip, member) {
  return execFileSync('unzip', ['-p', zip, member], { maxBuffer: 64 << 20 }).toString('latin1');
}

/**
 * Word counts from a Tatoeba sentence export (tab-separated: id, lang, text): `counts` per
 * lower-cased word; `mid`: how often it stood inside a sentence (not first in the line and not
 * right after . ! ? … or :); `capitals`: how often it was written with a capital there (a name,
 * like "Tom", "Harry" or "Sara").
 */
export function tatoebaCounts(src, opts) {
  const tsv = execFileSync('bzcat', [fetchPinned(src, opts)], { maxBuffer: 1 << 30 }).toString('utf8');
  const counts = new Map();
  const mid = new Map();
  const capitals = new Map();
  const bump = (m, w) => m.set(w, (m.get(w) || 0) + 1);
  for (const line of tsv.split('\n')) {
    const text = line.split('\t')[2];
    if (!text) continue;
    let prevEnd = 0;
    for (const m of text.matchAll(/[\p{L}]+/gu)) {
      const token = m[0];
      const w = token.toLowerCase();
      bump(counts, w);
      const startsSentence = prevEnd === 0 || /[.!?…:]/.test(text.slice(prevEnd, m.index));
      prevEnd = m.index + token.length;
      if (startsSentence) continue;
      bump(mid, w);
      if (token[0] !== w[0]) bump(capitals, w);
    }
  }
  return { counts, mid, capitals };
}

/** Common words: in `valid`, often enough in Tatoeba, and mostly written in lower case. */
function common(lang, valid, src, cfg, opts) {
  const { counts, mid, capitals } = tatoebaCounts(src, opts);
  const { minCount, maxCapitalShare } = cfg.generator.frequency[lang];
  const names = [];
  const words = [...counts].filter(([w, n]) => {
    if (n < minCount || !valid.has(w)) return false;
    const inside = mid.get(w) || 0;
    if (inside > 0 && (capitals.get(w) || 0) / inside > maxCapitalShare) {
      names.push(w);
      return false;
    }
    return true;
  }).map(([w]) => w);
  console.log(`${lang}: ${names.length} common words left out as names (mostly capitalised in Tatoeba)`);
  return words;
}

// 12dicts annotations (ReadMe): a trailing ":" or "." marks an abbreviation, ";" a phrasal verb;
// the other marks ($ + ^ & ! % ~ * = # < >) only say how well attested a word is.
const MARKS = /[$+^&!%~*=#<>]/g;

// The lists that mark abbreviations; the others (2of12, 2of4brif, 3of6game, 5d+2a, neol2016)
// leave them out or do not mark them.
const MARKING = new Set(['American/3esl.txt', 'American/6of12.txt', 'International/3of6all.txt', 'Special/2of5core.txt']);

/**
 * The words of 12dicts lists, and `abbreviations`: lower-case words that a marking list gives
 * only as an abbreviation ("approx:") and never as a plain word. A capitalised abbreviation
 * ("Mass.") or a word a marking list also has unmarked ("temp") is not one.
 */
function twelveDicts(members) {
  const zip = fetchPinned(SOURCES.twelvedicts);
  const words = new Set();
  const marked = new Set();
  const unmarkedInMarking = new Set();
  for (const member of members) {
    for (const line of unzipText(zip, member).split(/\r?\n/)) {
      const raw = line.replace(MARKS, '').trim();
      if (/[:.]$/.test(raw)) {
        const bare = raw.replace(/[:.]+$/, '');
        if (plain(bare)) marked.add(bare);
      } else if (plain(raw)) {
        words.add(raw);
        if (MARKING.has(member)) unmarkedInMarking.add(raw);
      }
    }
  }
  const abbreviations = new Set([...marked].filter((w) => !unmarkedInMarking.has(w)));
  return { words, abbreviations };
}

// Every 12dicts list Alan Beale released to the public domain. Left out on purpose: 2of12inf and
// the 2+2+3 lists (AGID-derived, not public domain) and 6phrase (phrases only).
const TWELVEDICTS_PD = [
  'American/2of12.txt', 'American/3esl.txt', 'American/6of12.txt',
  'International/2of4brif.txt', 'International/3of6all.txt', 'International/3of6game.txt',
  'International/5d+2a.txt', 'Special/2of5core.txt', 'Special/neol2016.txt',
];

function english(cfg, opts) {
  const all = twelveDicts(TWELVEDICTS_PD);
  const dictionary = [...all.words].filter((w) => !all.abbreviations.has(w));
  // Targets: the two game-oriented lists only, as before.
  const valid = twelveDicts(['International/3of6game.txt', 'International/2of4brif.txt']).words;
  return { common: common('en', valid, SOURCES.tatoebaEng, cfg, opts), dictionary };
}

function dutch(cfg, opts) {
  const valid = new Set(
    readFileSync(fetchPinned(SOURCES.opentaal), 'utf8').split('\n').map((w) => w.trim()).filter(plain),
  );
  return { common: common('nl', valid, SOURCES.tatoebaNld, cfg, opts), dictionary: [...valid] };
}

export function write(lang, { common: words, dictionary }, cfg) {
  const targets = [...new Set(words)].filter((w) => isTargetCandidate(w, lang, cfg)).sort();
  // Every target is also a dictionary word (the dictionary lists include the target lists).
  const dict = [...new Set([...dictionary, ...targets])].filter((w) => isDictionaryWord(w, lang, cfg)).sort();
  const dir = join(ROOT, 'data', lang);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'targets.txt'), targets.join('\n') + '\n');
  writeFileSync(join(dir, 'dictionary.txt'), dict.join('\n') + '\n');
  console.log(`${lang}: ${targets.length} target words, ${dict.length} dictionary words`);
}

if (isMain(import.meta.url)) {
  const cfg = loadConfig();
  const opts = { acceptNew: process.argv.includes('--accept-new-tatoeba') };
  // --lang de,fr,es: only those (default: all five)
  const at = process.argv.indexOf('--lang');
  const only = at > 0 ? process.argv[at + 1].split(',') : ['en', 'nl', 'de', 'fr', 'es'];
  if (only.includes('en')) write('en', english(cfg, opts), cfg);
  if (only.includes('nl')) write('nl', dutch(cfg, opts), cfg);
  // German, French and Spanish (flag taal-defres, phase 2): generator/wordlists-more.mjs
  const more = only.filter((l) => ['de', 'fr', 'es'].includes(l));
  // not awaited at the top: that module imports this one, which must finish loading first
  if (more.length) {
    import('./wordlists-more.mjs').then(({ buildMore }) => {
      for (const lang of more) write(lang, buildMore(lang, cfg, opts), cfg);
    });
  }
}
