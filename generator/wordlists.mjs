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
// Sources (see data/LICENSES.md and docs/design.md):
//   en: 12dicts 6.0.2 by Alan Beale (wordlist.aspell.net/12dicts)
//       - 2+2+3frq: frequency bands (AGID terms: use and sell permitted with notice)
//       - 2of12inf: American words with inflections (AGID terms)
//       - 2of4brif: British words with inflections (public domain)
//   nl: OpenTaal Nederlandse woordenlijst, commit b250510 (Revised BSD License, chosen of BSD/CC BY 3.0)
//       Tatoeba Dutch sentences (CC BY 2.0 FR), used only to count how often a word occurs
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { loadConfig, loadBlocklist, ROOT } from './lib.mjs';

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
  // Tatoeba publishes a fresh export every day and keeps no old ones, so this pins the
  // snapshot we used (downloaded 2026-12-05). With another snapshot the counts shift a little;
  // pass --accept-new-tatoeba to use whatever is current and record its checksum.
  tatoebaNld: {
    url: 'https://downloads.tatoeba.org/exports/per_language/nld/nld_sentences.tsv.bz2',
    file: 'nld_sentences-2026-12-05.tsv.bz2',
    sha256: 'b8a96bf62b7d95b1a5967429c46c852d95aafe7c4575c4a317c9bb7ebe9ce2ab',
  },
};

function fetchPinned({ url, file, sha256 }, { acceptNew = false } = {}) {
  mkdirSync(CACHE, { recursive: true });
  const path = join(CACHE, file);
  if (!existsSync(path)) execFileSync('curl', ['-sSfL', '-m', '300', '-o', path, url], { stdio: 'inherit' });
  const got = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (got !== sha256) {
    if (!acceptNew) throw new Error(`${file}: sha256 ${got}, expected ${sha256}`);
    console.warn(`${file}: new snapshot ${got} (was ${sha256}); update SOURCES and data/LICENSES.md`);
  }
  return path;
}

const plain = (w) => /^[a-z]+$/.test(w);

function unzipText(zip, member) {
  return execFileSync('unzip', ['-p', zip, member], { maxBuffer: 64 << 20 }).toString('latin1');
}

function english(cfg) {
  const zip = fetchPinned(SOURCES.twelvedicts);
  const clean = (w) => w.replace(/[%!~+*^=]/g, '').trim();
  const valid = new Set();
  for (const member of ['American/2of12inf.txt', 'International/2of4brif.txt']) {
    for (const line of unzipText(zip, member).split(/\r?\n/)) {
      const w = clean(line);
      if (plain(w)) valid.add(w);
    }
  }
  // 2+2+3frq: "----- 12 -----" band headers, headwords at column 0, related forms indented.
  const band = new Map();
  let current = 0;
  for (const line of unzipText(zip, 'Lemmatized/2+2+3frq.txt').split(/\r?\n/)) {
    const m = line.match(/^-+\s*(\d+)\s*-+$/);
    if (m) { current = Number(m[1]); continue; }
    for (const raw of line.split(/[\s,]+/)) {
      const w = clean(raw);
      if (plain(w) && !band.has(w)) band.set(w, current);
    }
  }
  const { maxBand } = cfg.generator.frequency.en;
  const common = [...band].filter(([w, b]) => b <= maxBand && valid.has(w)).map(([w]) => w);
  return { valid, common };
}

function dutch(cfg, opts) {
  const valid = new Set(
    readFileSync(fetchPinned(SOURCES.opentaal), 'utf8').split('\n').map((w) => w.trim()).filter(plain),
  );
  const tsv = execFileSync('bzcat', [fetchPinned(SOURCES.tatoebaNld, opts)], { maxBuffer: 256 << 20 }).toString('utf8');
  const counts = new Map();
  for (const line of tsv.split('\n')) {
    const text = line.split('\t')[2];
    if (!text) continue;
    for (const w of text.toLowerCase().match(/[\p{L}]+/gu) || []) counts.set(w, (counts.get(w) || 0) + 1);
  }
  const { minCount } = cfg.generator.frequency.nl;
  const common = [...counts].filter(([w, n]) => n >= minCount && valid.has(w)).map(([w]) => w);
  return { valid, common };
}

function write(lang, { valid, common }, cfg) {
  const { minWordLength: lo, maxWordLength: hi } = cfg.puzzle;
  const inRange = (w) => w.length >= lo && w.length <= hi;
  const { blocked } = loadBlocklist(lang);
  const targets = [...new Set(common)].filter((w) => inRange(w) && !blocked(w)).sort();
  const dir = join(ROOT, 'data', lang);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'targets.txt'), targets.join('\n') + '\n');
  console.log(`${lang}: ${targets.length} target words`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cfg = loadConfig();
  const opts = { acceptNew: process.argv.includes('--accept-new-tatoeba') };
  write('en', english(cfg), cfg);
  write('nl', dutch(cfg, opts), cfg);
}
