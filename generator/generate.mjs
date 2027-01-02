#!/usr/bin/env node
// Honeybomb puzzle generator. Runs offline; writes public/puzzles/<lang>-<level>.json, one
// backlog per language and difficulty level (config `difficulties`).
//
//   node generator/generate.mjs                 extend every backlog to generator.backlogDays
//   node generator/generate.mjs --lang en       one language only
//   node generator/generate.mjs --level hard    one level only (combine with --lang)
//   node generator/generate.mjs --regenerate    throw away existing puzzles and start over
//                                               (never do this once the game is live: past puzzles change)
//   node generator/generate.mjs --neutral       English for the US and the UK (flag en-neutraal, 2 Jan 2027):
//                                               writes public/puzzles/en-<level>-neutral.json, a new puzzle for
//                                               every day from daily.enNeutralFrom whose hidden words hold one of
//                                               data/en/regional.txt, made without those words; the backlog
//                                               itself, and every day before, stay as they are
//
// Algorithm (docs/design.md has the long version), with the rules of the level:
//   1. pick a word count N (wordsPerPuzzle) and a grid from gridRings (with both sizes: 2 rings
//      for N <= 6 when it fits, else 3);
//   2. place one long word (>= minLongestWordLength) on a random path of adjacent tiles;
//   3. place the other words one by one on paths that cross tiles already placed where the letters
//      match (at least one shared tile, as many as possible);
//   4. fill the empty tiles with letters chosen to create as few extra common words as possible
//      (and never a severe blocklist entry);
//   5. every other common word (from data/<lang>/targets.txt) still traceable on the grid becomes
//      a bonus word; reject the attempt if a severe blocklist entry is traceable, there are too
//      many bonus words, or too many fillers;
//   6. every other real word (data/<lang>/dictionary.txt) that can be traced goes into `extra`:
//      the game accepts it as a bonus word too, so a player is never told a real word "does not
//      count". `extra` only depends on the grid and the dictionary, so it is recomputed for every
//      puzzle on every run, also for existing ones (their grids and words do not change).
// Every attempt is seeded from (language, puzzle number, attempt), so a run is reproducible.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { layout } from '../public/js/hex.js';
import { DIFFICULTIES, puzzleRules } from '../public/js/difficulty.js';
import {
  buildTrie, isDictionaryWord, isMain, isTargetCandidate, loadBlocklist, loadConfig, loadRegional, loadWordFile, neutralPath,
  puzzlePath, rng, shuffle, traceableWords,
} from './lib.mjs';
import { puzzleNumberForDate } from '../public/js/daily.js';

const cfg = loadConfig();
const G = cfg.generator;

function randInt(rand, lo, hi) {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** Random path for `word` on an empty-or-matching grid. Returns up to `want` paths, best overlap first. */
function findPlacements(lay, grid, word, rand, { requireOverlap, want = 24, budget = 30000 }) {
  const results = [];
  let nodes = 0;
  const used = new Uint8Array(lay.size);
  const path = [];
  const walk = (tile, overlap) => {
    if (++nodes > budget || results.length >= want) return;
    const ch = word[path.length];
    if (grid[tile] && grid[tile] !== ch) return;
    const ov = overlap + (grid[tile] ? 1 : 0);
    path.push(tile);
    used[tile] = 1;
    if (path.length === word.length) {
      if (!requireOverlap || ov > 0) results.push({ path: [...path], overlap: ov });
    } else {
      const nbrs = shuffle([...lay.neighbours[tile]], rand);
      for (const n of nbrs) if (!used[n]) walk(n, ov);
    }
    path.pop();
    used[tile] = 0;
  };
  const starts = shuffle([...Array(lay.size).keys()], rand);
  for (const s of starts) {
    if (results.length >= want || nodes > budget) break;
    walk(s, 0);
  }
  results.sort((a, b) => b.overlap - a.overlap);
  return results;
}

function letterWeights(words) {
  const counts = new Map();
  for (const w of words) for (const ch of w) counts.set(ch, (counts.get(ch) || 0) + 1);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  return [...counts].map(([ch, n]) => ({ ch, w: n / total })).sort((a, b) => b.w - a.w);
}

function makeContext(lang, level) {
  const R = puzzleRules(cfg, level);
  // targets.txt is already filtered by wordlists.mjs; filter again in case it is stale.
  const common = loadWordFile(lang, 'targets').filter((w) => isTargetCandidate(w, lang, cfg));
  // Hidden words: the level's length range. Bonus words: every common word (global range).
  const targets = common.filter((w) => w.length >= R.minWordLength && w.length <= R.maxWordLength);
  const { severe } = loadBlocklist(lang);
  return {
    lang,
    level,
    R,
    seed: `${lang}:${level}`,
    targets,
    long: targets.filter((w) => w.length >= R.minLongestWordLength),
    // Bonus words come from the same common-word list as the targets (already blocklist-free).
    trie: buildTrie(common),
    commonSet: new Set(common),
    // Every severe entry, also the three-letter roots: they may not be traceable at all.
    severeTrie: buildTrie(severe),
    letters: letterWeights(common),
    maxBonus: R.maxBonusWords[lang],
    // Every real word (not only common ones), for the `extra` list; offensive words are not in it.
    dictTrie: buildTrie(loadWordFile(lang, 'dictionary').filter((w) => isDictionaryWord(w, lang, cfg))),
  };
}

/** The real words on the grid that are neither hidden nor listed bonus words, sorted. */
export function extraWords(ctx, puzzle) {
  const known = new Set([...puzzle.words.map((w) => w.word), ...puzzle.bonus]);
  const lay = layout(puzzle.rings);
  return [...traceableWords(lay, [...puzzle.grid], ctx.dictTrie, ctx.R.traceMinLength)].filter((w) => !known.has(w)).sort();
}

const withExtra = (ctx, p) => ({ ...p, extra: extraWords(ctx, p) });

/**
 * An existing puzzle brought up to date with the word lists: a listed bonus word that is no
 * longer a common word (blocked since) is dropped, and `extra` is recomputed (so a word only
 * moves from `bonus` to `extra` if it still counts). Grid and hidden words never change.
 */
const refresh = (ctx, p) => withExtra(ctx, { ...p, bonus: p.bonus.filter((w) => ctx.commonSet.has(w)) });

export const failures = {};
function fail(reason, extra) {
  failures[reason] = (failures[reason] || 0) + 1;
  if (extra !== undefined) (failures[reason + 'Sizes'] ||= []).push(extra);
  return null;
}

function related(a, b) {
  return a.includes(b) || b.includes(a);
}

function attempt(ctx, n, k, recent, seenGrids) {
  const R = ctx.R;
  const rand = rng(`${ctx.seed}:${n}:${k}`);
  const [wMin, wMax] = R.wordsPerPuzzle;
  // The word count is fixed per puzzle and only lowered after many failed attempts, so bigger
  // puzzles are not crowded out by the easier five-word ones.
  const base = randInt(rng(`${ctx.seed}:${n}:count`), wMin, wMax);
  const count = Math.max(wMin, base - Math.floor(k / 100));
  const [ringsSmall, ringsLarge] = [Math.min(...R.gridRings), Math.max(...R.gridRings)];
  // With two sizes: small grids hold up to six words; try them on even attempts so both appear.
  const rings = count <= 6 && k % 2 === 0 ? ringsSmall : ringsLarge;
  const lay = layout(rings);
  const grid = new Array(lay.size).fill('');
  const words = [];
  const usable = (w) => !recent.has(w) && !words.some((p) => related(p.word, w));
  const severeHit = () => traceableWords(lay, grid, ctx.severeTrie, 1).size > 0;
  const place = (w, path) => {
    const before = path.map((t) => grid[t]);
    path.forEach((t, i) => { grid[t] = w[i]; });
    if (severeHit()) {
      path.forEach((t, i) => { grid[t] = before[i]; });
      return false;
    }
    words.push({ word: w, path });
    return true;
  };

  // 1. One long word.
  const longPool = shuffle(ctx.long.filter((w) => w.length <= lay.size && usable(w)), rand).slice(0, 40);
  for (const w of longPool) {
    const [hit] = findPlacements(lay, grid, w, rand, { requireOverlap: false, want: 1 });
    if (hit && place(w, hit.path)) break;
  }
  if (!words.length) return fail('long');

  // 2. Crossing words.
  let tries = 0;
  while (words.length < count && tries < 120) {
    tries++;
    const present = new Set(grid.filter(Boolean));
    const pool = shuffle(
      ctx.targets.filter((w) => usable(w) && [...w].some((c) => present.has(c))),
      rand,
    ).slice(0, 50);
    let placed = false;
    for (const w of pool) {
      const opts = findPlacements(lay, grid, w, rand, { requireOverlap: true, want: 12, budget: 8000 });
      if (!opts.length) continue;
      const best = opts.filter((o) => o.overlap === opts[0].overlap);
      const pick = best[Math.floor(rand() * best.length)];
      if (!place(w, pick.path)) continue;
      placed = true;
      break;
    }
    if (!placed) break;
  }
  if (words.length < count) return fail('cross');

  // 3. Fillers.
  const fillers = grid.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  if (fillers.length > Math.floor(G.maxFillerShare * lay.size)) return fail('fillers');
  const targetSet = new Set(words.map((w) => w.word));
  const extraCount = (g) => {
    if (traceableWords(lay, g, ctx.severeTrie, 1).size) return Infinity;
    let extra = 0;
    for (const w of traceableWords(lay, g, ctx.trie, R.traceMinLength)) if (!targetSet.has(w)) extra++;
    return extra;
  };
  // Bonus words formed by the crossing words alone; fillers can only add to these.
  let current = extraCount(grid);
  if (current > ctx.maxBonus) return fail('bonus', current);
  for (const t of shuffle([...fillers], rand)) {
    let best = null;
    // Common letters first (with a little noise) so fillers do not stand out as rare letters.
    const order = ctx.letters
      .map(({ ch, w }) => ({ ch, key: w * (0.6 + 0.8 * rand()) }))
      .sort((a, b) => b.key - a.key);
    for (const { ch } of order) {
      grid[t] = ch;
      const cost = extraCount(grid);
      if (!best || cost < best.cost) best = { ch, cost };
      if (cost === current) break;
    }
    grid[t] = best.ch;
    current = best.cost;
    if (current > ctx.maxBonus) return fail('bonus', current);
  }

  // 4. Bonus words and checks.
  if (traceableWords(lay, grid, ctx.severeTrie, 1).size) return fail('severe');
  const traceable = traceableWords(lay, grid, ctx.trie, R.traceMinLength);
  const bonus = [...traceable].filter((w) => !targetSet.has(w)).sort();
  if (bonus.length > ctx.maxBonus) return fail('bonus', bonus.length);

  if (seenGrids.has(grid.join(''))) return fail('duplicate');
  return withExtra(ctx, {
    n,
    rings,
    grid: grid.join(''),
    words,
    fillers: fillers.sort((a, b) => a - b),
    bonus,
  });
}

function save(file, lang, level, puzzles) {
  mkdirSync(dirname(file), { recursive: true });
  // One puzzle per line keeps diffs readable.
  const body = puzzles.map((p) => '    ' + JSON.stringify(p)).join(',\n');
  writeFileSync(file, `{"lang":${JSON.stringify(lang)},"difficulty":${JSON.stringify(level)},"format":2,"count":${puzzles.length},"puzzles":[\n${body}\n]}\n`);
}

/**
 * The hidden-word pools without the words of data/<lang>/regional.txt (flag en-neutraal), and the first puzzle
 * number they apply to (daily.enNeutralFrom); null for a language without regional words. Bonus words and the
 * `extra` list stay as they are: a regional word may still be traced and counts.
 */
export function neutralContext(ctx) {
  const regional = loadRegional(ctx.lang);
  const from = cfg.daily.enNeutralFrom;
  if (!regional.size || typeof from !== 'string') return null;
  return {
    ctx: { ...ctx, targets: ctx.targets.filter((w) => !regional.has(w)), long: ctx.long.filter((w) => !regional.has(w)) },
    from: puzzleNumberForDate(from, cfg.daily.launchDate),
    regional,
  };
}

const hidesRegional = (p, regional) => p.words.some((w) => regional.has(w.word));

/**
 * The replacements for one English backlog: every puzzle from `from` on that hides a regional word, made again
 * with the same number (its own seeds, the neutral pools), no hidden word within minDaysBetweenReuse days of the
 * same word anywhere in the backlog with its replacements, no repeated grid.
 */
function generateNeutral(lang, level) {
  const ctx = makeContext(lang, level);
  const nc = neutralContext(ctx);
  if (!nc) return;
  const base = JSON.parse(readFileSync(puzzlePath(lang, level), 'utf8')).puzzles;
  const merged = base.slice();
  const seenGrids = new Set(base.map((p) => p.grid));
  const replaced = [];
  for (const [i, p] of base.entries()) {
    if (p.n < nc.from || !hidesRegional(p, nc.regional)) continue;
    const recent = new Set();
    for (const q of merged) if (q.n !== p.n && Math.abs(q.n - p.n) < G.minDaysBetweenReuse) for (const w of q.words) recent.add(w.word);
    let puzzle = null;
    for (let k = 0; k < G.attemptsPerPuzzle && !puzzle; k++) puzzle = attempt(nc.ctx, p.n, k, recent, seenGrids);
    if (!puzzle) throw new Error(`${lang}-${level} #${p.n}: no neutral puzzle after ${G.attemptsPerPuzzle} attempts`);
    merged[i] = puzzle;
    seenGrids.add(puzzle.grid);
    replaced.push(puzzle);
  }
  const before = base.filter((p) => p.n < nc.from && hidesRegional(p, nc.regional)).map((p) => p.n);
  const file = neutralPath(lang, level);
  const body = replaced.map((p) => '    ' + JSON.stringify(p)).join(',\n');
  writeFileSync(file, `{"lang":${JSON.stringify(lang)},"difficulty":${JSON.stringify(level)},"format":2,"from":${nc.from},"regional":${JSON.stringify(before)},"count":${replaced.length},"puzzles":[\n${body}\n]}\n`);
  console.log(`${lang}-${level}: ${replaced.length} puzzles from #${nc.from} made again without a regional word (${before.length} before #${nc.from} kept) -> ${file}`);
}

function generateBacklog(lang, level, regenerate) {
  const ctx = makeContext(lang, level);
  // English: a new puzzle from daily.enNeutralFrom on never hides a regional word (flag en-neutraal)
  const nc = neutralContext(ctx);
  const ctxFor = (n) => (nc && n >= nc.from ? nc.ctx : ctx);
  const file = puzzlePath(lang, level);
  const existing = !regenerate && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).puzzles : [];
  // Existing puzzles keep their grid and words; only their word lists are brought up to date.
  const puzzles = existing.map((p) => refresh(ctx, p));
  const lastUse = new Map();
  for (const p of puzzles) for (const w of p.words) lastUse.set(w.word, p.n);
  const seenGrids = new Set(puzzles.map((p) => p.grid));
  const started = Date.now();
  for (let n = puzzles.length + 1; n <= G.backlogDays; n++) {
    const recent = new Set([...lastUse].filter(([, at]) => n - at < G.minDaysBetweenReuse).map(([w]) => w));
    let puzzle = null;
    for (let k = 0; k < G.attemptsPerPuzzle && !puzzle; k++) puzzle = attempt(ctxFor(n), n, k, recent, seenGrids);
    if (!puzzle) console.error(JSON.stringify(Object.fromEntries(Object.entries(failures).filter(([k]) => !k.endsWith('Sizes')))));
    if (!puzzle) throw new Error(`${lang}-${level} #${n}: no puzzle after ${G.attemptsPerPuzzle} attempts`);
    puzzles.push(puzzle);
    seenGrids.add(puzzle.grid);
    for (const w of puzzle.words) lastUse.set(w.word, n);
    if (n % 25 === 0) save(file, lang, level, puzzles); // keep progress if a later puzzle fails
    if (n % 50 === 0) console.log(`${lang}-${level}: ${n} puzzles (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  save(file, lang, level, puzzles);
  console.log(`${lang}-${level}: wrote ${puzzles.length} puzzles to ${file}`);
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  // A flag without a valid value is an error, never "all of them".
  const arg = (name, allowed) => {
    if (!args.includes(name)) return null;
    const v = args[args.indexOf(name) + 1];
    if (!allowed.includes(v)) {
      console.error(`${name} needs one of: ${allowed.join(', ')} (got ${v === undefined ? 'nothing' : `"${v}"`})`);
      process.exit(2);
    }
    return v;
  };
  const only = arg('--lang', cfg.languages);
  const onlyLevel = arg('--level', DIFFICULTIES);
  for (const lang of cfg.languages) {
    for (const level of DIFFICULTIES) {
      if ((!only || only === lang) && (!onlyLevel || onlyLevel === level)) {
        if (args.includes('--neutral')) generateNeutral(lang, level);
        else generateBacklog(lang, level, args.includes('--regenerate'));
      }
    }
  }
}
