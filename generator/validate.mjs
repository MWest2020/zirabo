#!/usr/bin/env node
// Honeybomb puzzle validator. Checks every puzzle of every language and difficulty level
// against the rules of that level and writes a report. Exit code 1 when any check fails.
//
//   node generator/validate.mjs                  validate, write reports/validation-report.{md,json}
//   node generator/validate.mjs --no-write       validate only
//
// Checks per puzzle (with the level's rules from config `difficulties`): grid size and letters;
// word count, lengths and the long word; every word is
// a target word (common, not blocklisted, no word inside another); every stored path is a real
// path of adjacent tiles spelling the word, and the word can be traced independently; the words
// form one connected cluster through shared tiles; every tile belongs to a word or is a listed
// filler; filler share; no severe blocklist entry can be traced anywhere; the bonus list equals
// the common words that can be traced; the extra list equals every other dictionary word that
// can be traced (the game accepts those as bonus words too), none of them blocklisted. Across puzzles: numbering 1..N without gaps, at least
// generator.minBacklogDays puzzles, no word reused within generator.minDaysBetweenReuse days,
// no repeated grid.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findPath, isValidPath, layout, tileCount } from '../public/js/hex.js';
import { DIFFICULTIES, puzzleRules } from '../public/js/difficulty.js';
import {
  buildTrie, inShareText, isMain, loadBlocklist, loadConfig, loadRegional, loadWordFile, neutralPath, puzzlePath, ROOT, traceableWords,
} from './lib.mjs';
import { puzzleNumberForDate, withNeutral } from '../public/js/daily.js';

const isIndex = (t, size) => Number.isInteger(t) && t >= 0 && t < size;
const redact = (msg) => msg.replace(/"[a-z]+"/g, '"…"');

export function validateBacklog(lang, level, cfg, puzzleFile = null) {
  const P = puzzleRules(cfg, level);
  const G = cfg.generator;
  const targetList = loadWordFile(lang, 'targets');
  const targets = new Set(targetList);
  const dictList = loadWordFile(lang, 'dictionary');
  const dictionary = new Set(dictList);
  const { blocked, avoided, severe } = loadBlocklist(lang);
  const trie = buildTrie(targetList);
  const dictTrie = buildTrie(dictList);
  const severeTrie = buildTrie(severe);
  const data = puzzleFile ?? JSON.parse(readFileSync(puzzlePath(lang, level), 'utf8'));
  const errors = [];
  const rows = [];
  const err = (n, msg) => errors.push(`${lang}-${level} #${n}: ${msg}`);
  if (!Number.isFinite(P.maxBonusWords[lang])) err('-', `no bonus-word cap for ${lang}`);

  // The word list itself: every hidden or bonus word comes from it.
  const malformed = (w) => !/^[a-z]+$/.test(w) || !/[aeiouy]/.test(w) || w.length < P.traceMinLength || w.length > P.traceMaxLength;
  for (const w of targetList) {
    if (malformed(w)) err('list', `target list has malformed word "${w}"`);
    else if (avoided(w)) err('list', `target list has blocklisted word "${w}"`);
    else if (inShareText(w)) err('list', `target list has share-text word "${w}"`);
    else if (!dictionary.has(w)) err('list', `target word "${w}" is not in the dictionary`);
  }
  // The dictionary: every word a player may swipe for bonus points. Offensive words never count.
  for (const w of dictList) {
    if (malformed(w)) err('list', `dictionary has malformed word "${w}"`);
    else if (blocked(w)) err('list', `dictionary has blocklisted word "${w}"`);
  }

  if (data.lang !== lang) err('-', `file says lang ${data.lang}`);
  if (data.difficulty !== level) err('-', `file says difficulty ${data.difficulty}`);
  if (data.format !== 2) err('-', `unknown format ${data.format}`);
  const puzzles = Array.isArray(data.puzzles) ? data.puzzles : [];
  if (data.count !== puzzles.length) err('-', `count ${data.count} but ${puzzles.length} puzzles`);
  if (puzzles.length < G.minBacklogDays) err('-', `only ${puzzles.length} puzzles, need ${G.minBacklogDays}`);

  const lastUse = new Map();
  const grids = new Map();
  puzzles.forEach((p, i) => {
    const n = p.n;
    const before = errors.length;
    if (n !== i + 1) err(n, `expected number ${i + 1}`);
    const bad = (msg) => {
      err(n, msg);
      rows.push({ n, rings: p.rings, tiles: 0, words: 0, longest: 0, letters: 0, fillers: 0, bonus: 0, extra: 0, ok: false });
    };
    if (!P.gridRings.includes(p.rings)) return bad(`rings ${p.rings} not in ${P.gridRings}`);
    if (!Array.isArray(p.words) || !p.words.every((w) => w && typeof w.word === 'string' && Array.isArray(w.path))) {
      return bad('words must be a list of {word, path}');
    }
    if (!Array.isArray(p.fillers) || !Array.isArray(p.bonus) || !Array.isArray(p.extra)) return bad('fillers, bonus and extra must be lists');
    const lay = layout(p.rings);
    const grid = [...(p.grid || '')];
    if (grid.length !== tileCount(p.rings)) err(n, `grid has ${grid.length} tiles, expected ${tileCount(p.rings)}`);
    if (!/^[a-z]+$/.test(p.grid || '')) err(n, 'grid letters must be a-z');
    if (grids.has(p.grid)) err(n, `same grid as #${grids.get(p.grid)}`);
    grids.set(p.grid, n);

    const words = p.words;
    const [wMin, wMax] = P.wordsPerPuzzle;
    if (words.length < wMin || words.length > wMax) err(n, `${words.length} words, expected ${wMin}-${wMax}`);
    if (!words.some((w) => w.word.length >= P.minLongestWordLength)) err(n, `no word of ${P.minLongestWordLength}+ letters`);
    const covered = new Set();
    const seen = new Set();
    for (const { word, path } of words) {
      if (word.length < P.minWordLength || word.length > P.maxWordLength) err(n, `word length ${word.length} out of range`);
      if (!targets.has(word)) err(n, `"${word}" is not in the target list`);
      if (blocked(word)) err(n, `"${word}" is blocklisted`);
      if (inShareText(word)) err(n, `"${word}" appears in the fixed share text`);
      if (seen.has(word)) err(n, `"${word}" appears twice`);
      seen.add(word);
      if (!isValidPath(lay, grid, path, word)) err(n, `stored path for "${word}" is not a valid path`);
      if (!findPath(lay, grid, word)) err(n, `"${word}" cannot be traced`);
      path.forEach((t) => covered.add(t));
      const at = lastUse.get(word);
      if (at !== undefined && n - at < G.minDaysBetweenReuse) err(n, `"${word}" reused after ${n - at} days (#${at})`);
    }
    for (const a of words) {
      for (const b of words) {
        if (a !== b && b.word.includes(a.word)) err(n, `"${a.word}" is inside "${b.word}"`);
      }
    }
    // Connected through shared tiles.
    if (words.length) {
      const reach = new Set([0]);
      let grew = true;
      while (grew) {
        grew = false;
        words.forEach((w, j) => {
          if (reach.has(j)) return;
          const hit = [...reach].some((r) => words[r].path.some((t) => w.path.includes(t)));
          if (hit) { reach.add(j); grew = true; }
        });
      }
      if (reach.size !== words.length) err(n, 'words do not all cross each other into one cluster');
    }
    const fillers = new Set(p.fillers);
    if (fillers.size !== p.fillers.length) err(n, 'duplicate filler tiles');
    for (const f of p.fillers) if (!isIndex(f, lay.size)) err(n, `filler ${JSON.stringify(f)} is not a tile`);
    for (let t = 0; t < lay.size; t++) {
      if (!covered.has(t) && !fillers.has(t)) err(n, `tile ${t} belongs to no word and is not a filler`);
      if (covered.has(t) && fillers.has(t)) err(n, `tile ${t} is listed as filler but used by a word`);
    }
    const fillerShare = fillers.size / lay.size;
    if (fillerShare > G.maxFillerShare) err(n, `filler share ${fillerShare.toFixed(2)} > ${G.maxFillerShare}`);
    const severeHits = [...traceableWords(lay, grid, severeTrie, 1)];
    if (severeHits.length) err(n, `severe blocklist entry traceable (${severeHits.length})`);
    const traceable = traceableWords(lay, grid, trie, P.traceMinLength);
    const bonus = [...traceable].filter((w) => !seen.has(w)).sort();
    if (JSON.stringify(bonus) !== JSON.stringify(p.bonus)) err(n, 'bonus list differs from the traceable common words');
    for (const b of p.bonus) if (typeof b !== 'string' || avoided(b)) err(n, `bonus word "${b}" is blocklisted`);
    if (bonus.length > P.maxBonusWords[lang]) err(n, `${bonus.length} bonus words > ${P.maxBonusWords[lang]}`);
    const listed = new Set([...seen, ...bonus]);
    const extra = [...traceableWords(lay, grid, dictTrie, P.traceMinLength)].filter((w) => !listed.has(w)).sort();
    if (JSON.stringify(extra) !== JSON.stringify(p.extra)) err(n, 'extra list differs from the other traceable dictionary words');
    for (const x of p.extra) if (typeof x !== 'string' || blocked(x)) err(n, `extra word "${x}" is blocklisted`);
    for (const { word } of words) lastUse.set(word, n);

    rows.push({
      n,
      rings: p.rings,
      tiles: lay.size,
      words: words.length,
      longest: words.length ? Math.max(...words.map((w) => w.word.length)) : 0,
      letters: words.reduce((a, w) => a + w.word.length, 0),
      fillers: fillers.size,
      bonus: bonus.length,
      extra: extra.length,
      ok: errors.length === before,
    });
  });
  return { lang, level, count: puzzles.length, errors, rows };
}

/**
 * English for the US and the UK (flag en-neutraal): the backlog with its replacements
 * (public/puzzles/<lang>-<level>-neutral.json) passes every check above as one backlog (the reuse window too), and
 * on top: the file starts at daily.enNeutralFrom, holds only numbers from there that hid a regional word
 * (data/<lang>/regional.txt), one each, and from there no puzzle of the merged backlog hides one; `regional` lists
 * exactly the puzzles before it that do (a new puzzle skips them). Null when the language has no such file.
 */
export function validateNeutral(lang, level, cfg) {
  const file = neutralPath(lang, level);
  if (!existsSync(file)) return null;
  const overlay = JSON.parse(readFileSync(file, 'utf8'));
  const base = JSON.parse(readFileSync(puzzlePath(lang, level), 'utf8'));
  const regional = loadRegional(lang);
  const merged = withNeutral(base, overlay);
  const result = validateBacklog(lang, level, cfg, { ...base, puzzles: merged.puzzles });
  result.level = `${level} (US/UK)`;
  const err = (n, msg) => result.errors.push(`${lang}-${level}-neutral #${n}: ${msg}`);
  const from = puzzleNumberForDate(cfg.daily.enNeutralFrom, cfg.daily.launchDate);
  const hides = (p) => p.words.some((w) => regional.has(w.word));
  if (overlay.lang !== lang || overlay.difficulty !== level || overlay.format !== 2) err('-', 'lang, difficulty or format differ');
  if (overlay.from !== from) err('-', `from ${overlay.from}, daily.enNeutralFrom is #${from}: run node generator/generate.mjs --neutral`);
  if (overlay.count !== overlay.puzzles.length) err('-', `count ${overlay.count} but ${overlay.puzzles.length} puzzles`);
  const seen = new Set();
  for (const p of overlay.puzzles) {
    if (seen.has(p.n)) err(p.n, 'twice');
    seen.add(p.n);
    const was = base.puzzles[p.n - 1];
    if (!was || p.n < from) err(p.n, `outside #${from}..#${base.puzzles.length}`);
    else if (!hides(was)) err(p.n, 'replaces a puzzle that hid no regional word');
  }
  for (const p of merged.puzzles) if (p.n >= from && hides(p)) err(p.n, 'hides a regional word');
  const before = base.puzzles.filter((p) => p.n < from && hides(p)).map((p) => p.n);
  if (JSON.stringify(before) !== JSON.stringify(overlay.regional)) err('-', '"regional" is not the list of earlier puzzles that hide a regional word');
  return result;
}

function stats(rows, key) {
  const v = rows.map((r) => r[key]);
  if (!v.length) return { min: 0, avg: 0, max: 0 };
  return { min: Math.min(...v), avg: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), max: Math.max(...v) };
}

function histogram(rows, key) {
  const h = {};
  for (const r of rows) h[r[key]] = (h[r[key]] || 0) + 1;
  return h;
}

export function summarise(result) {
  const { rows } = result;
  return {
    lang: result.lang,
    level: result.level,
    puzzles: result.count,
    passed: rows.filter((r) => r.ok).length,
    failed: rows.filter((r) => !r.ok).length,
    errors: result.errors.length,
    rings: histogram(rows, 'rings'),
    wordsPerPuzzle: histogram(rows, 'words'),
    longestWord: stats(rows, 'longest'),
    fillers: stats(rows, 'fillers'),
    bonusWords: stats(rows, 'bonus'),
    extraWords: stats(rows, 'extra'),
  };
}

function markdown(results, cfg) {
  const lines = [];
  const when = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const allOk = results.every((r) => r.errors.length === 0);
  const name = (r) => `${r.lang}-${r.level}`;
  lines.push('# Honeybomb puzzle validation report', '');
  lines.push(`Generated ${when} UTC by \`node generator/validate.mjs\`. Result: **${allOk ? 'PASS' : 'FAIL'}**.`, '');
  lines.push('This report contains no puzzle words, so it can be shared without spoiling anything.', '');
  lines.push('One backlog per language and difficulty level; each is checked against the rules of its level.', '');
  lines.push('| Backlog | Puzzles | Passed | Failed | Rings (2/3) | Words per puzzle | Longest word (min/avg/max) | Fillers (min/avg/max) | Bonus words (min/avg/max) | Other real words (min/avg/max) |');
  lines.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const r of results) {
    const s = summarise(r);
    const wp = Object.entries(s.wordsPerPuzzle).map(([k, v]) => `${k}: ${v}`).join(', ');
    lines.push(`| ${name(r)} | ${s.puzzles} | ${s.passed} | ${s.failed} | ${s.rings[2] || 0} / ${s.rings[3] || 0} | ${wp} | ${s.longestWord.min} / ${s.longestWord.avg} / ${s.longestWord.max} | ${s.fillers.min} / ${s.fillers.avg} / ${s.fillers.max} | ${s.bonusWords.min} / ${s.bonusWords.avg} / ${s.bonusWords.max} | ${s.extraWords.min} / ${s.extraWords.avg} / ${s.extraWords.max} |`);
  }
  const G = cfg.generator;
  lines.push('', '## Rules per level', '');
  lines.push('| Level | Grid | Words per puzzle | Word length | Longest word at least | Bonus words at most (en/nl) | Fuse per word | False-start penalty |');
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const level of DIFFICULTIES) {
    const P = puzzleRules(cfg, level);
    const L = cfg.difficulties.levels[level];
    const grid = P.gridRings.map((r) => `${tileCount(r)} tiles`).join(' or ');
    lines.push(`| ${level} | ${grid} | ${P.wordsPerPuzzle.join('-')} | ${P.minWordLength}-${P.maxWordLength} | ${P.minLongestWordLength} | ${P.maxBonusWords.en}/${P.maxBonusWords.nl} | ${L.perWordTimerMs / 1000} s | ${L.falseStartPenaltyMs / 1000} s |`);
  }
  lines.push('', '## Rules checked', '');
  lines.push(
    `- at least ${G.minBacklogDays} puzzles per language and level, numbered 1..N without gaps; no repeated grid within a backlog`,
    '- grid size, word count, word lengths and the long word as in the table above; letters a-z',
    '- every word is in the common-word list (frequency-filtered, names left out, blocklist applied); no word inside another',
    '- every common word is also in the dictionary; neither list holds a blocklisted word, a word without a vowel or a word outside the length range',
    '- no hidden word appears inside the fixed share text ("Honeybomb", "avg", the level names, ...)',
    '- every stored path is a chain of adjacent tiles, each tile once, spelling the word; the word is also traced independently',
    '- the words form one cluster through shared tiles (every word crosses another)',
    `- every tile belongs to a word or is a listed filler; filler share at most ${G.maxFillerShare}`,
    '- no severe blocklist entry (slurs, profanity), not even a three-letter root, can be traced anywhere on the grid',
    `- bonus words = all other common words of ${cfg.puzzle.minWordLength}-${cfg.puzzle.maxWordLength} letters that can be traced; at most the level's cap (table above)`,
    '- other real words = every other dictionary word that can be traced (the game accepts them as bonus words too); none blocklisted',
    `- no hidden word is reused within ${G.minDaysBetweenReuse} days (per backlog)`,
    `- "(US/UK)": the English backlog with its replacements (flag en-neutraal) passes every check above, and from ${cfg.daily.enNeutralFrom} on no puzzle hides a word of data/en/regional.txt; earlier days are never replaced`,
  );
  for (const r of results) {
    lines.push('', `## Errors: ${name(r)}`, '');
    if (!r.errors.length) lines.push('None.');
    else r.errors.slice(0, 200).forEach((e) => lines.push(`- ${redact(e)}`));
  }
  for (const r of results) {
    lines.push('', `## Per puzzle: ${name(r)}`, '', '<details><summary>Show all puzzles</summary>', '');
    lines.push('| # | Rings | Words | Longest | Letters | Fillers | Bonus | Other | OK |', '|---|---|---|---|---|---|---|---|---|');
    for (const x of r.rows) lines.push(`| ${x.n} | ${x.rings} | ${x.words} | ${x.longest} | ${x.letters} | ${x.fillers} | ${x.bonus} | ${x.extra} | ${x.ok ? 'yes' : '**no**'} |`);
    lines.push('', '</details>');
  }
  return lines.join('\n') + '\n';
}

if (isMain(import.meta.url)) {
  const cfg = loadConfig();
  const results = cfg.languages.flatMap((lang) => DIFFICULTIES.flatMap((level) => [validateBacklog(lang, level, cfg), validateNeutral(lang, level, cfg)].filter(Boolean)));
  for (const r of results) {
    const s = summarise(r);
    console.log(`${r.lang}-${r.level}: ${s.puzzles} puzzles, ${s.passed} passed, ${s.failed} failed`);
    r.errors.slice(0, 20).forEach((e) => console.log(`  ${e}`));
  }
  if (!process.argv.includes('--no-write')) {
    mkdirSync(join(ROOT, 'reports'), { recursive: true });
    writeFileSync(join(ROOT, 'reports', 'validation-report.md'), markdown(results, cfg));
    writeFileSync(join(ROOT, 'reports', 'validation-report.json'),
      JSON.stringify({ generated: new Date().toISOString(), summary: results.map(summarise), errors: results.flatMap((r) => r.errors).map(redact) }, null, 2) + '\n');
  }
  process.exit(results.every((r) => r.errors.length === 0) ? 0 : 1);
}
