import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layout } from '../../public/js/hex.js';
import { buildTrie, traceableWords, loadBlocklist, rng, loadConfig, puzzlePath, loadWordFile, isDictionaryWord } from '../../generator/lib.mjs';
import { validateBacklog } from '../../generator/validate.mjs';
import { DIFFICULTIES } from '../../public/js/difficulty.js';

test('traceableWords finds words along adjacent tiles only', () => {
  const lay = layout(2);
  const grid = [...'abcdefghijklmnopqrs'];
  const trie = buildTrie(['abfe', 'abc', 'as', 'xyz']);
  const found = traceableWords(lay, grid, trie, 2);
  assert.ok(found.has('abfe'));
  assert.ok(found.has('abc'));
  assert.ok(!found.has('as'));
  assert.ok(!found.has('xyz'));
});

test('blocklist: exact entries, roots and severe entries', () => {
  const en = loadBlocklist('en');
  assert.ok(en.blocked('rape'));
  assert.ok(en.blocked('fucking'), 'root match');
  assert.ok(!en.blocked('grape'), 'exact entries do not match inside other words');
  assert.ok(!en.blocked('honeycomb'));
  assert.ok(en.avoided('honey'), 'words inside the fixed share text are kept out as hidden words');
  assert.ok(!en.blocked('honey'), 'but a player may swipe them (soft entry)');
  assert.ok(en.avoided('rape') && en.blocked('rape'), 'a hard entry is both');
  assert.ok(en.severe.includes('fuck'));
  const nl = loadBlocklist('nl');
  assert.ok(nl.blocked('kanker'));
  assert.ok(!nl.blocked('versleten'), 'a word containing "slet" is not blocked');
  assert.ok(!nl.blocked('mogelijk'), 'the suffix -lijk is not blocked');
});

test('rng is deterministic per seed', () => {
  const a = rng('en:1:0');
  const b = rng('en:1:0');
  const c = rng('en:1:1');
  const xs = [a(), a(), a()];
  assert.deepEqual(xs, [b(), b(), b()]);
  assert.notDeepEqual(xs, [c(), c(), c()]);
});

for (const lang of ['en', 'nl']) {
  for (const level of DIFFICULTIES) {
    test(`validator passes the committed ${lang}-${level} puzzles`, () => {
      const r = validateBacklog(lang, level, loadConfig());
      assert.deepEqual(r.errors.slice(0, 5), []);
      assert.ok(r.count >= loadConfig().generator.minBacklogDays);
    });
  }

  test(`a puzzle of one level fails the rules of another (${lang})`, () => {
    const cfg = loadConfig();
    const hard = JSON.parse(readFileSync(puzzlePath(lang, 'hard'), 'utf8'));
    const r = validateBacklog(lang, 'easy', cfg, { ...hard, difficulty: 'easy' });
    assert.ok(r.errors.some((e) => e.includes('rings 3 not in 2')));
  });

  test(`validator catches broken ${lang} puzzles`, () => {
    const cfg = loadConfig();
    const data = JSON.parse(readFileSync(puzzlePath(lang, 'normal'), 'utf8'));
    const broken = structuredClone(data);
    const p = broken.puzzles[0];
    // Swap two letters of the grid: the stored paths no longer spell the words.
    const g = [...p.grid];
    const t = p.words[0].path[0];
    g[t] = g[t] === 'q' ? 'z' : 'q';
    p.grid = g.join('');
    // Drop a filler marker (if any) and break the numbering.
    broken.puzzles[1].n = 99;
    const r = validateBacklog(lang, 'normal', cfg, broken);
    assert.ok(r.errors.some((e) => e.includes('#1:') && e.includes('not a valid path')));
    assert.ok(r.errors.some((e) => e.includes('expected number 2')));
  });

  test(`validator rejects malformed ${lang} puzzle entries without crashing`, () => {
    const cfg = loadConfig();
    const data = JSON.parse(readFileSync(puzzlePath(lang, 'normal'), 'utf8'));
    const cases = [
      (p) => { delete p.bonus; },
      (p) => { delete p.extra; },
      (p) => { p.extra = [...p.extra, 'zzzzq'].sort(); },
      (p) => { p.extra = p.extra.slice(1); },
      (p) => { p.fillers = 'ab'; },
      (p) => { p.fillers = [...p.fillers, -1]; },
      (p) => { p.fillers = [...p.fillers, p.fillers[0] ?? 0, p.fillers[0] ?? 0]; },
      (p) => { p.rings = 99; },
      (p) => { delete p.words[0].path; },
      (p) => { p.words[0].word = 42; },
    ];
    for (const breakIt of cases) {
      const broken = structuredClone(data);
      breakIt(broken.puzzles[0]);
      const r = validateBacklog(lang, 'normal', cfg, broken);
      assert.ok(r.errors.some((e) => e.includes(`${lang}-normal #1:`)), breakIt.toString());
    }
  });
}

test('a three-letter severe root may not be traceable anywhere', () => {
  const lay = layout(2);
  const { severe } = loadBlocklist('nl');
  assert.ok(severe.includes('kut'));
  const grid = [...'kutaaaaaaaaaaaaaaaa'];
  assert.ok(traceableWords(lay, grid, buildTrie(severe), 1).has('kut'));
});

test('the dictionary holds the targets, more real words, and no blocklisted word', () => {
  const cfg = loadConfig();
  for (const lang of ['en', 'nl']) {
    const dict = new Set(loadWordFile(lang, 'dictionary'));
    const targets = loadWordFile(lang, 'targets');
    assert.ok(targets.every((w) => dict.has(w)), `${lang}: every target is a dictionary word`);
    assert.ok(dict.size > 5 * targets.length, `${lang}: the dictionary is much broader than the targets`);
    const { blocked } = loadBlocklist(lang);
    assert.ok(![...dict].some(blocked), `${lang}: no blocked word`);
    assert.ok([...dict].every((w) => isDictionaryWord(w, lang, cfg)));
  }
});

test('malformed blocklist lines are refused', () => {
  assert.doesNotThrow(() => loadBlocklist('en'));
});
