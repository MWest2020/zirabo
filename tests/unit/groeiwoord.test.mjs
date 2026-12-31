// Groeiwoord (public/js/klassiek/groeiwoord.js, generator/groeiwoord.mjs): the built ladders are what the
// build makes; every ladder is a valid path (each rung the letters of the one before plus one, never just
// a letter in front or behind, every rung a common word, no offensive word anywhere); puzzles are
// deterministic, their letters a shuffle of the answer; any real word with the letters counts; hints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GW_LEVELS, GROEIWOORD_LEVELS, keyOf, addedLetter, isStep, makePuzzle, accepts, recognisedOnly, hintFor,
} from '../../public/js/klassiek/groeiwoord.js';
import { buildLadders, LANGS, out, OUT } from '../../generator/groeiwoord.mjs';
import { loadBlocklist } from '../../generator/lib.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const words = (p) => new Set(read(p).split('\n').map((w) => w.trim()).filter(Boolean));
const built = Object.fromEntries(LANGS.map((l) => [l, JSON.parse(readFileSync(out(l), 'utf8'))]));
/** The fewest ladders a level keeps per language (enough for months of new puzzles at the free level). */
const MIN = { '4-7': 400, '4-8': 150, '5-9': 40 };

test('groeiwoord: the built files are exactly what generator/groeiwoord.mjs makes', () => {
  for (const lang of LANGS) assert.deepEqual(built[lang], JSON.parse(JSON.stringify(buildLadders(lang))), lang);
});

test('groeiwoord: every ladder is a valid path of common words, no offensive word anywhere', () => {
  for (const lang of LANGS) {
    const targets = words(`data/${lang}/targets.txt`);
    const dict = words(`data/${lang}/dictionary.txt`);
    const block = loadBlocklist(lang);
    const list = built[lang];
    for (const level of GROEIWOORD_LEVELS) {
      const [lo, hi] = GW_LEVELS[level];
      const ladders = list.levels[level];
      assert.ok(ladders.length >= MIN[level], `${lang} ${level}: ${ladders.length} ladders`);
      assert.equal(new Set(ladders.map((c) => c.join())).size, ladders.length, `${lang} ${level}: a ladder twice`);
      for (const c of ladders) {
        assert.equal(c.length, hi - lo + 1);
        c.forEach((w, i) => {
          assert.equal(w.length, lo + i);
          assert.ok(targets.has(w), `${lang}: ${w} is not a common word`);
          assert.ok(!block.avoided(w), `${lang}: ${w} is blocked`);
          assert.ok(!OUT[lang].includes(w), `${lang}: ${w} is kept out`);
          if (i) {
            assert.ok(isStep(c[i - 1], w), `${lang}: ${c[i - 1]} -> ${w}`);
            assert.ok(addedLetter(c[i - 1], w));
            for (const u of c.slice(0, i)) assert.ok(!w.includes(u), `${lang}: ${w} contains ${u}`);
          }
        });
      }
    }
    // what else counts: real words, never offensive, each under its own letters
    for (const [k, list2] of Object.entries(list.accept)) {
      for (const w of list2) {
        assert.equal(keyOf(w), k);
        assert.ok(dict.has(w), `${lang}: ${w} not in the dictionary`);
        assert.ok(!block.blocked(w), `${lang}: ${w} is blocked`);
        assert.ok(!OUT[lang].includes(w), `${lang}: ${w} is kept out`);
      }
    }
  }
});

test('groeiwoord: steps', () => {
  assert.equal(addedLetter('over', 'oever'), 'e');
  assert.equal(addedLetter('over', 'overt'), 't');
  assert.equal(addedLetter('over', 'overte'), null);
  assert.equal(addedLetter('over', 'baker'), null);
  assert.ok(isStep('over', 'oever'));
  assert.ok(!isStep('over', 'overs')); // a letter behind
  assert.ok(!isStep('rots', 'brots')); // a letter in front
});

test('groeiwoord: a puzzle is the same for a seed in every language and level; its letters are the answer shuffled', () => {
  for (const lang of LANGS) {
    for (const level of GROEIWOORD_LEVELS) {
      const a = makePuzzle(built[lang], '2026-12-23', level);
      assert.deepEqual(a, makePuzzle(built[lang], '2026-12-23', level));
      a.rungs.forEach((r, i) => {
        assert.equal(r.key, keyOf(r.word));
        assert.equal(keyOf(r.pool.join('')), r.key);
        if (i) {
          assert.notEqual(r.pool.join(''), r.word);
          assert.equal(r.added, addedLetter(a.rungs[i - 1].word, r.word));
        }
      });
      // many seeds give many ladders
      const seen = new Set();
      for (let s = 0; s < 200; s++) seen.add(makePuzzle(built[lang], `s${s}`, level).ladder.join());
      assert.ok(seen.size > Math.min(100, built[lang].levels[level].length * 0.6), `${lang} ${level}: ${seen.size} ladders for 200 seeds`);
    }
  }
});

test('groeiwoord: any real word with the rung\'s letters counts; other letters or a non-word do not', () => {
  const list = built.nl;
  const [k, others] = Object.entries(list.accept).find(([, l]) => l.length >= 2);
  const rung = { word: others[0], key: k };
  for (const w of others) assert.ok(accepts(list, rung, w), w);
  assert.ok(accepts(list, rung, others[1].toUpperCase()));
  // the same letters in alphabetical order are (almost never) a word
  if (!others.includes(k)) assert.ok(!accepts(list, rung, k));
  assert.ok(!accepts(list, rung, `${others[0]}s`));
});

test('groeiwoord: without the obscure words "postten" does not count, everyday words do', () => {
  const list = recognisedOnly(built.nl);
  const counts = (w) => accepts(list, { word: '', key: keyOf(w) }, w);
  // the whole file still has it (flag off: the game as it was)
  assert.ok(built.nl.accept[keyOf('postten')].includes('postten'));
  assert.ok(!counts('postten'));
  const targets = words('data/nl/targets.txt');
  for (const w of ['repen', 'spotten', 'stopten', 'posten', 'sporen', 'stoppen', 'snoep', 'poten']) {
    // a word no rung has the letters of is not in the file; it is then a rung word or never asked for
    if (built.nl.accept[keyOf(w)]?.includes(w)) assert.ok(counts(w), w);
    else assert.ok(targets.has(w), w);
  }
});

test('groeiwoord: every accepted word was judged; deny beats yes and allow; rung words always count', () => {
  for (const lang of LANGS) {
    const verdicts = JSON.parse(read(`data/${lang}/groeiwoord-verdicts.json`));
    const all = Object.values(built[lang].accept).flat().sort();
    assert.deepEqual(read(`data/${lang}/groeiwoord-candidates.txt`).split('\n').filter(Boolean), all, lang);
    // the two or so words Haiku skipped do not count
    assert.ok(all.filter((w) => !verdicts[w]).length <= 5, lang);
    const rungWords = words(`data/${lang}/targets.txt`);
    for (const w of built[lang].obscure) assert.ok(!rungWords.has(w), `${lang}: ${w}`);
  }
  const deny = words('data/nl/groeiwoord-deny.txt');
  for (const w of deny) if (built.nl.accept[keyOf(w)]?.includes(w)) assert.ok(built.nl.obscure.includes(w), w);
});

test('groeiwoord: the same build twice gives the same words', () => {
  for (const lang of LANGS) assert.deepEqual(buildLadders(lang), buildLadders(lang), lang);
});

test('groeiwoord: a hint puts the first wrong or empty place right', () => {
  const rung = { word: 'oever', key: keyOf('oever') };
  assert.deepEqual(hintFor(rung, ['', '', '', '', '']), { slot: 0, letter: 'o' });
  assert.deepEqual(hintFor(rung, ['o', 'v', '', '', '']), { slot: 1, letter: 'e' });
  assert.equal(hintFor(rung, [...'oever']), null);
});
