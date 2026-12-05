// Shared helpers for the generator and the validator (Node only).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

export function loadConfig() {
  return JSON.parse(readFileSync(join(ROOT, 'public', 'config.json'), 'utf8'));
}

/**
 * The blocklist for `lang`: `blocked(word)` is true for an exact entry or a word containing a
 * *root; `severe` lists the strings (exact words and roots) marked ! that may never be
 * traceable anywhere on a grid.
 */
export function loadBlocklist(lang) {
  const exact = new Set();
  const roots = [];
  const severe = [];
  for (const raw of readFileSync(join(ROOT, 'generator', 'blocklist', `${lang}.txt`), 'utf8').split('\n')) {
    let line = raw.trim().toLowerCase();
    if (!line || line.startsWith('#')) continue;
    const isSevere = line.startsWith('!');
    if (isSevere) line = line.slice(1);
    const isRoot = line.startsWith('*');
    if (isRoot) line = line.slice(1);
    (isRoot ? roots : exact)[isRoot ? 'push' : 'add'](line);
    if (isSevere) severe.push(line);
  }
  const blocked = (word) => exact.has(word) || roots.some((r) => word.includes(r));
  return { blocked, severe };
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

export function puzzlePath(lang) {
  return join(ROOT, 'public', 'puzzles', `${lang}.json`);
}
