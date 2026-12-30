// Which dictionary words occur at all in Tatoeba's sentences, for Groeiwoord's list of recognised words:
//   node generator/groeiwoord-seen.mjs   -> data/<lang>/groeiwoord-seen.txt
//
// The dictionaries hold forms nobody knows (Dutch "postten", "sopten"); generator/groeiwoord.mjs marks an
// accepted word as obscure when it is not in this file, not a rung word and not on the hand-kept
// data/<lang>/groeiwoord-allow.txt. The threshold is one occurrence: the forms to drop never occur, and
// everyday words such as "atlas", "arend" and "regendag" occur only once. Needs the pinned Tatoeba
// exports (downloaded once, as for generator/wordlists.mjs); run again when those or a dictionary change.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fetchPinned, SOURCES } from './wordlists.mjs';
import { SOURCES_MORE } from './wordlists-more.mjs';
import { fold, isGameWord } from '../public/js/klassiek/letters.js';
import { isMain, ROOT } from './lib.mjs';

const EXPORTS = {
  nl: SOURCES.tatoebaNld, en: SOURCES.tatoebaEng,
  de: SOURCES_MORE.tatoebaDeu, fr: SOURCES_MORE.tatoebaFra, es: SOURCES_MORE.tatoebaSpa,
};

function seenWords(lang) {
  const tsv = execFileSync('bzcat', [fetchPinned(EXPORTS[lang])], { maxBuffer: 1 << 30 }).toString('utf8');
  const tokens = new Set();
  for (const line of tsv.split('\n')) {
    for (const [token] of (line.split('\t')[2] ?? '').matchAll(/\p{L}+/gu)) tokens.add(token.toLowerCase());
  }
  // folded once per distinct token: folding every one takes minutes
  const folded = new Set([...tokens].map((t) => fold(t, lang)));
  const dict = readFileSync(join(ROOT, `data/${lang}/dictionary.txt`), 'utf8').split('\n').map((w) => w.trim());
  return [...new Set(dict)]
    .filter((w) => isGameWord(w, lang) && [...w].length >= 4 && [...w].length <= 9 && folded.has(w))
    .sort();
}

if (isMain(import.meta.url)) {
  for (const lang of Object.keys(EXPORTS)) {
    const list = seenWords(lang);
    writeFileSync(join(ROOT, `data/${lang}/groeiwoord-seen.txt`), `${list.join('\n')}\n`);
    console.log(`${lang}: ${list.length} dictionary words occur in Tatoeba`);
  }
}
