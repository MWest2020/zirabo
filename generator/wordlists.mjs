#!/usr/bin/env node
// Builds the word data the generator and validator use, from pinned sources:
//
//   data/<lang>/targets.txt     words that may be hidden in a puzzle (common, not blocked)
//
// Only the derived lists are committed (with their licence notices in data/LICENSES.md);
// the sources are downloaded into ~/.cache/honeybomb-words/ and checked by sha256.
//
//   node generator/wordlists.mjs
//
// Sources (see data/LICENSES.md and docs/design.md). For both languages a word must be in a
// dictionary-style list (spelling) AND occur often enough in Tatoeba's sentences (commonness):
//   en: 12dicts 6.0.2 by Alan Beale (wordlist.aspell.net/12dicts), lists 3of6game and 2of4brif,
//       both released to the public domain by the author
//   nl: OpenTaal Nederlandse woordenlijst, commit b250510 (Revised BSD License, chosen of BSD/CC BY 3.0)
//   both: Tatoeba sentences (CC BY 2.0 FR), used only to count how often a word occurs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { isMain, isTargetCandidate, loadConfig, ROOT } from './lib.mjs';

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

function fetchPinned(src, { acceptNew = false } = {}) {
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
  execFileSync('curl', ['-sSfL', '-m', '600', '-o', tmp, src.url], { stdio: 'inherit' });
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

/** Word counts from a Tatoeba sentence export (tab-separated: id, lang, text). */
function tatoebaCounts(src, opts) {
  const tsv = execFileSync('bzcat', [fetchPinned(src, opts)], { maxBuffer: 1 << 30 }).toString('utf8');
  const counts = new Map();
  for (const line of tsv.split('\n')) {
    const text = line.split('\t')[2];
    if (!text) continue;
    for (const w of text.toLowerCase().match(/[\p{L}]+/gu) || []) counts.set(w, (counts.get(w) || 0) + 1);
  }
  return counts;
}

function english(cfg, opts) {
  const zip = fetchPinned(SOURCES.twelvedicts);
  const valid = new Set();
  // Both lists are public domain (12dicts ReadMe); 2of12inf and the 2+2+3 lists are not used.
  for (const member of ['International/3of6game.txt', 'International/2of4brif.txt']) {
    for (const line of unzipText(zip, member).split(/\r?\n/)) {
      const w = line.replace(/[$+^&!%~*=]/g, '').trim();
      if (plain(w)) valid.add(w);
    }
  }
  const counts = tatoebaCounts(SOURCES.tatoebaEng, opts);
  const { minCount } = cfg.generator.frequency.en;
  return [...counts].filter(([w, n]) => n >= minCount && valid.has(w)).map(([w]) => w);
}

function dutch(cfg, opts) {
  const valid = new Set(
    readFileSync(fetchPinned(SOURCES.opentaal), 'utf8').split('\n').map((w) => w.trim()).filter(plain),
  );
  const counts = tatoebaCounts(SOURCES.tatoebaNld, opts);
  const { minCount } = cfg.generator.frequency.nl;
  return [...counts].filter(([w, n]) => n >= minCount && valid.has(w)).map(([w]) => w);
}

function write(lang, common, cfg) {
  const targets = [...new Set(common)].filter((w) => isTargetCandidate(w, lang, cfg)).sort();
  const dir = join(ROOT, 'data', lang);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'targets.txt'), targets.join('\n') + '\n');
  console.log(`${lang}: ${targets.length} target words`);
}

if (isMain(import.meta.url)) {
  const cfg = loadConfig();
  const opts = { acceptNew: process.argv.includes('--accept-new-tatoeba') };
  write('en', english(cfg, opts), cfg);
  write('nl', dutch(cfg, opts), cfg);
}
