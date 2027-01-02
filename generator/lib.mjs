// Shared helpers for the generator and the validator (Node only).
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DIFFICULTY_LABELS, neutralFileName, puzzleFileName } from '../public/js/difficulty.js';
import { isGameWord, vowels } from '../public/js/klassiek/letters.js';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** True when the module with this import.meta.url is the script Node was started with. */
export function isMain(metaUrl) {
  return !!process.argv[1] && metaUrl === pathToFileURL(resolve(process.argv[1])).href;
}

// Fixed words of the share text and image ("💣 Honeybomb #12 · Normal · 3/5 · 2.5s avg",
// "Can you beat it?", "Sniff out the words before it blows."), including every level label in
// every language. A hidden word inside one of them would look like a spoiler in a shared
// result, so such words are never hidden.
export const SHARE_TEXT_WORDS = [
  'honeybomb', 'avg', 'can', 'you', 'beat', 'it', 'sniff', 'out', 'the', 'words', 'before', 'blows',
  ...Object.values(DIFFICULTY_LABELS).flatMap((labels) => Object.values(labels).map((l) => l.toLowerCase())),
];
export const inShareText = (word) => SHARE_TEXT_WORDS.some((f) => f.includes(word));

const blocklists = new Map();
const blocklistOf = (lang) => {
  if (!blocklists.has(lang)) blocklists.set(lang, loadBlocklist(lang));
  return blocklists.get(lang);
};

/**
 * Letters of the language's alphabet only (a-z; German also ä ö ü, Spanish ñ: public/js/klassiek/letters.js),
 * at least one vowel (no "http", "zmlk"), length within config `puzzle`.
 */
export function isPlainWord(word, cfg, lang = 'en') {
  const { minWordLength: lo, maxWordLength: hi } = cfg.puzzle;
  const n = [...word].length;
  return isGameWord(word, lang) && [...word].some((c) => vowels(lang).includes(c)) && n >= lo && n <= hi;
}

/** May `word` be a hidden word (or a bonus word)? Plain, not blocked or avoided, not in the share text. */
export function isTargetCandidate(word, lang, cfg) {
  return isPlainWord(word, cfg, lang) && !blocklistOf(lang).avoided(word) && !inShareText(word);
}

/**
 * May `word` count when a player swipes it (data/<lang>/dictionary.txt)? Plain and not blocked.
 * Soft (~) blocklist entries and share-text words are accepted: they are fine words, only
 * not good as hidden words.
 */
export function isDictionaryWord(word, lang, cfg) {
  return isPlainWord(word, cfg, lang) && !blocklistOf(lang).blocked(word);
}

export function loadConfig() {
  return JSON.parse(readFileSync(join(ROOT, 'public', 'config.json'), 'utf8'));
}

/**
 * The blocklist for `lang`, matching an exact entry or a word containing a *root:
 * - `blocked(word)`: never hidden, never a bonus word, never accepted when swiped (offensive);
 * - `avoided(word)`: blocked, or a soft (~) entry: never hidden or a bonus word, but accepted
 *   when swiped (archaic, share-text and other fine words that are odd as hidden words);
 * - `severe`: the strings (exact words and roots) marked ! that may never be traceable anywhere.
 */
export function loadBlocklist(lang) {
  const hard = { exact: new Set(), roots: [] };
  const soft = { exact: new Set(), roots: [] };
  const severe = [];
  for (const raw of readFileSync(join(ROOT, 'generator', 'blocklist', `${lang}.txt`), 'utf8').split('\n')) {
    let line = raw.trim().toLowerCase();
    if (!line || line.startsWith('#')) continue;
    const isSevere = line.startsWith('!');
    const isSoft = line.startsWith('~');
    if (isSevere || isSoft) line = line.slice(1);
    const isRoot = line.startsWith('*');
    if (isRoot) line = line.slice(1);
    if (!isGameWord(line, lang)) throw new Error(`blocklist ${lang}: malformed line "${raw}" (use !*root, !word, *root, word, ~*root or ~word)`);
    const set = isSoft ? soft : hard;
    if (isRoot) set.roots.push(line);
    else set.exact.add(line);
    if (isSevere) severe.push(line);
  }
  const hit = (set, word) => set.exact.has(word) || set.roots.some((r) => word.includes(r));
  const blocked = (word) => hit(hard, word);
  const avoided = (word) => hit(hard, word) || hit(soft, word);
  return { blocked, avoided, severe };
}

/**
 * The words that are not trans-Atlantic neutral (data/<lang>/regional.txt; English only, 2 Jan 2027): a US
 * or a UK spelling (both forms) or a word one of the two countries does not use. They stay real words and
 * common words; only a new hidden word, answer or rung is never one (flag 'en-neutraal'). Empty for a
 * language without the file.
 */
export function loadRegional(lang) {
  const file = join(ROOT, 'data', lang, 'regional.txt');
  if (!existsSync(file)) return new Set();
  return new Set(readFileSync(file, 'utf8').split('\n').map((w) => w.trim()).filter((w) => w && !w.startsWith('#')));
}

export function loadWordFile(lang, name) {
  return readFileSync(join(ROOT, 'data', lang, `${name}.txt`), 'utf8').split('\n').filter(Boolean);
}

/** A letter trie over `words`, as nested Maps; a node with `$` ends a word. */
export function buildTrie(words) {
  const root = new Map();
  for (const w of words) {
    let node = root;
    for (const ch of w) {
      if (!node.has(ch)) node.set(ch, new Map());
      node = node.get(ch);
    }
    node.set('$', true);
  }
  return root;
}

/**
 * Every word in `trie` that can be traced on `grid` along adjacent tiles,
 * each tile at most once per word. Empty tiles ('' or '.') block. Returns a Set of words.
 */
export function traceableWords(lay, grid, trie, minLen) {
  const found = new Set();
  const used = new Uint8Array(lay.size);
  const walk = (tile, node, word) => {
    const next = node.get(grid[tile]);
    if (!next) return;
    used[tile] = 1;
    const w = word + grid[tile];
    if (next.has('$') && w.length >= minLen) found.add(w);
    for (const n of lay.neighbours[tile]) if (!used[n]) walk(n, next, w);
    used[tile] = 0;
  };
  for (let t = 0; t < lay.size; t++) if (grid[t] && grid[t] !== '.') walk(t, trie, '');
  return found;
}

/** Deterministic PRNG (mulberry32) seeded from a string. */
export function rng(seedText) {
  let h = 1779033703 ^ seedText.length;
  for (let i = 0; i < seedText.length; i++) {
    h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function puzzlePath(lang, difficulty) {
  return join(ROOT, 'public', 'puzzles', puzzleFileName(lang, difficulty));
}

/** The English replacements' file (flag en-neutraal; generator/generate.mjs --neutral). */
export function neutralPath(lang, difficulty) {
  return join(ROOT, 'public', 'puzzles', neutralFileName(lang, difficulty));
}
