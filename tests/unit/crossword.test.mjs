// Kruiswoord: our own word lists with clues (data/kruiswoord/<lang>.txt) and the crossword built
// from them on the device (public/js/klassiek/crossword.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseClues, checkClues, siteJson, dictionary, source, out, LANGS } from '../../generator/kruiswoord.mjs';
import { generateCrossword, runsOf, cellsOfEntry, nextSquare, prevSquare, KW_LEVELS, KW_RULES } from '../../public/js/klassiek/crossword.js';

const lists = Object.fromEntries(LANGS.map((lang) => [lang, parseClues(readFileSync(source(lang), 'utf8'))]));
const site = Object.fromEntries(LANGS.map((lang) => [lang, JSON.parse(readFileSync(out(lang), 'utf8'))]));

for (const lang of LANGS) {
  test(`${lang}: every word is a real word of 4-10 letters, once, with its own clue that does not give it away`, () => {
    const dict = dictionary(lang);
    assert.deepEqual(checkClues(lists[lang], (w) => dict.has(w), lang), []);
    assert.ok(lists[lang].length >= 200, `${lists[lang].length} words`);
  });

  test(`${lang}: the site's file is built from the source (node generator/kruiswoord.mjs)`, () => {
    assert.deepEqual(site[lang], siteJson(lists[lang], lang));
  });
}

test('checkClues catches the mistakes', () => {
  const known = () => true;
  assert.match(checkClues([['kat', 'Huisdier']], known).join(), /4-10 letters/);
  assert.match(checkClues([['huis', 'Een huis om in te wonen']], known).join(), /holds the word/);
  assert.match(checkClues([['gras', 'Groen tapijt van het grasveld']], known).join(), /holds the word/, 'a compound gives it away too');
  assert.deepEqual(checkClues([['huis', 'Thuis is waar je woont']], known).filter((p) => /holds/.test(p)), [], 'inside another word is fine');
  assert.match(checkClues([['huis', 'Gebouw'], ['huis', 'Woning']], known).join(), /twice/);
  assert.match(checkClues([['huis', 'Gebouw']], () => false).join(), /not in the word list/);
});

function connected(entries) {
  const cells = (e) => new Set(cellsOfEntry(e).map(([r, c]) => `${r},${c}`));
  const seen = new Set([0]);
  const queue = [0];
  while (queue.length) {
    const a = cells(entries[queue.shift()]);
    entries.forEach((e, j) => {
      if (seen.has(j)) return;
      if ([...cells(e)].some((x) => a.has(x))) { seen.add(j); queue.push(j); }
    });
  }
  return seen.size === entries.length;
}

for (const lang of LANGS) {
  for (const level of KW_LEVELS) {
    test(`${lang} ${level}: words in range, in the box, every run of letters is one word with a clue, all connected`, () => {
      const rule = KW_RULES[level];
      const clueOf = new Map(site[lang].words);
      // a month of days and a few new-puzzle seeds (the English list is the smaller one: the tightest case)
      const seeds = [...Array.from({ length: 31 }, (_, k) => `2026-12-${String(k + 1).padStart(2, '0')}`), 'abcd1234', 'q1w2e3r4', 'zzzz0000'];
      for (const seed of seeds) {
        const p = generateCrossword(site[lang].words, seed, level, lang);
        assert.ok(p.entries.length >= rule.words[0] && p.entries.length <= rule.words[1], `${seed}: ${p.entries.length} words`);
        assert.ok(p.rows <= rule.size && p.cols <= rule.size, `${seed}: ${p.rows}×${p.cols}`);
        const runs = runsOf(p.grid).map((x) => `${x.dir}:${x.row},${x.col}:${x.word}`).sort();
        const ents = p.entries.map((e) => `${e.dir}:${e.row},${e.col}:${e.word}`).sort();
        assert.deepEqual(runs, ents, `${seed}: a run of letters without a clue`);
        assert.equal(new Set(p.entries.map((e) => e.word)).size, p.entries.length, 'no word twice');
        for (const e of p.entries) assert.equal(e.clue, clueOf.get(e.word));
        assert.ok(connected(p.entries), `${seed}: one connected grid`);
        // numbers in reading order, shared by an across and a down word that start on one square
        const starts = [...new Set(p.entries.map((e) => e.row * p.cols + e.col))].sort((a, b) => a - b);
        for (const e of p.entries) assert.equal(e.num, starts.indexOf(e.row * p.cols + e.col) + 1);
      }
    });
  }
}

test('the same seed gives the same crossword; another seed or language another', () => {
  const nl = site.nl.words;
  assert.deepEqual(generateCrossword(nl, '2026-12-20', 'normaal', 'nl'), generateCrossword(nl, '2026-12-20', 'normaal', 'nl'));
  assert.notDeepEqual(generateCrossword(nl, '2026-12-20', 'normaal', 'nl').grid, generateCrossword(nl, '2026-12-21', 'normaal', 'nl').grid);
  const en = generateCrossword(site.en.words, '2026-12-20', 'normaal', 'en');
  assert.ok(en.entries.every((e) => site.en.words.some(([w]) => w === e.word)));
  assert.throws(() => generateCrossword(nl, 'x', 'reus'));
});

test('a crossword is made in a blink (the phone builds it on the spot)', () => {
  const t = performance.now();
  for (let k = 0; k < 30; k++) generateCrossword(site.nl.words, `t${k}`, 'groot', 'nl');
  assert.ok((performance.now() - t) / 30 < 50);
});

// Typing walks on by itself (Mark, 17 Dec 2026). A small hand-made grid, 5 columns:
//   1 across ABCD on squares 0 1 2 3, 3 across XYZ on 11 12 13, 2 down CQY on 2 7 12.
const small = {
  cols: 5,
  entries: [
    { num: 1, dir: 'across', row: 0, col: 0, word: 'ABCD' },
    { num: 3, dir: 'across', row: 2, col: 1, word: 'XYZ' },
    { num: 2, dir: 'down', row: 0, col: 2, word: 'CQY' },
  ],
};
const [one, three, two] = small.entries;
const holds = (...xs) => { const s = new Set(xs); return (i) => s.has(i); };
const ALL = [0, 1, 2, 3, 7, 11, 12, 13];

test('nextSquare: the next empty square of the word, skipping filled ones', () => {
  assert.deepEqual(nextSquare(small, one, 0, holds(0)), { entry: one, i: 1 });
  assert.deepEqual(nextSquare(small, one, 0, holds(0, 1, 2)), { entry: one, i: 3 });
});

test('nextSquare: at the end of a word, the first empty square of the next word that has one', () => {
  assert.deepEqual(nextSquare(small, one, 3, holds(0, 1, 2, 3)), { entry: three, i: 11 });
  // 3 across is full: on to 2 down, at its first empty square
  assert.deepEqual(nextSquare(small, one, 3, holds(0, 1, 2, 3, 11, 12, 13)), { entry: two, i: 7 });
  // the last word wraps round to the first
  assert.deepEqual(nextSquare(small, two, 12, holds(...ALL.filter((i) => i !== 1))), { entry: one, i: 1 });
  // the only empty square is before the cursor in this word: the word itself comes last
  assert.deepEqual(nextSquare(small, one, 3, holds(...ALL.filter((i) => i !== 0))), { entry: one, i: 0 });
});

test('nextSquare: everything filled, the next square of the word that is not a hint letter, or stay', () => {
  const full = holds(...ALL);
  assert.deepEqual(nextSquare(small, one, 1, full), { entry: one, i: 2 });
  assert.deepEqual(nextSquare(small, one, 1, full, holds(2)), { entry: one, i: 3 });
  assert.deepEqual(nextSquare(small, one, 3, full), { entry: one, i: 3 });
});

test('prevSquare: one square back in the word, past hint letters; none at the start', () => {
  const cells = [0, 1, 2, 3];
  assert.equal(prevSquare(cells, 2), 1);
  assert.equal(prevSquare(cells, 2, holds(1)), 0);
  assert.equal(prevSquare(cells, 0), null);
  assert.equal(prevSquare(cells, 2, holds(0, 1)), null);
});

test('nextSquare on a real crossword: typing a whole word from its start lands in another word', () => {
  const p = generateCrossword(site.nl.words, '2026-12-20', 'normaal', 'nl');
  const idx = ([r, c]) => r * p.cols + c;
  const filled = new Set();
  const e = p.entries[0];
  let at = { entry: e, i: idx([e.row, e.col]) };
  for (let k = 0; k < e.word.length; k++) {
    assert.equal(at.entry, e);
    filled.add(at.i);
    at = nextSquare(p, at.entry, at.i, (i) => filled.has(i));
  }
  assert.notEqual(at.entry, e, 'on to the next word');
  assert.ok(!filled.has(at.i), 'at an empty square');
});
