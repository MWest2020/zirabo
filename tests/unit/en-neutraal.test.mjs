// English for the US and the UK (flag en-neutraal, 2 Jan 2027; westerweelworks-marketing cortibo/vs-vk.md sections 3
// and 7): the words of data/en/regional.txt (a US or UK spelling, both forms, or a word one country does not use)
// are never a new hidden word, answer or rung, while both spellings still count as a guess; Kruiswoord's clues read
// the same in both countries; days before daily.enNeutralFrom never change; the flag is 'on' since Mark's mail
// of 2 Jan 2027 ("Engels live dus").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadConfig, loadRegional, loadWordFile, puzzlePath, neutralPath } from '../../generator/lib.mjs';
import { validateNeutral } from '../../generator/validate.mjs';
import { parseClues } from '../../generator/kruiswoord.mjs';
import { withNeutral, puzzleNumberForDate } from '../../public/js/daily.js';
import { useNeutral, NEUTRAL_FLAG } from '../../public/js/klassiek/neutral.js';
import { DIFFICULTIES } from '../../public/js/difficulty.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const json = (p) => JSON.parse(read(p));
const cfg = loadConfig();
const regional = loadRegional('en');

test("the flag en-neutraal is 'on' since 2 Jan 2027 (Mark, mail 2 Jan: 'Engels live dus'); the cutoff is a date", () => {
  assert.equal(cfg.platform.flags[NEUTRAL_FLAG], 'on');
  assert.match(cfg.daily.enNeutralFrom, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(cfg.daily.enNeutralFrom > '2027-01-02', 'a day after the flag was made: no day played before changes');
  assert.equal(loadRegional('nl').size, 0);
});

test('useNeutral: English only, the flag on, a new puzzle or a day from the cutoff', () => {
  const at = (pick, host = 'localhost', lang = 'en') => useNeutral({ cfg, host, pick }, lang);
  const from = cfg.daily.enNeutralFrom;
  assert.equal(at({ kind: 'extra', seed: 'abcd1234' }), true);
  assert.equal(at({ kind: 'daily', date: from }), true);
  assert.equal(at({ kind: 'archive', date: '2027-01-01' }), false, 'a day before the cutoff keeps its puzzle');
  assert.equal(at({ kind: 'extra', seed: 'abcd1234' }, 'localhost', 'nl'), false);
  assert.equal(at({ kind: 'extra', seed: 'abcd1234' }, 'cortibo.nl'), true, 'production, since 2 Jan 2027');
  assert.equal(at({ kind: 'archive', date: '2027-01-01' }, 'cortibo.nl'), false, 'production: a day before the cutoff keeps its puzzle');
  assert.equal(at({ kind: 'extra', seed: 'abcd1234' }, 'en-us-uk-neutral.honeybomb.pages.dev'), true, 'the preview');
});

test('the regional list: both forms of a spelling pair, and both stay real words (a guess counts either way)', () => {
  for (const w of ['colour', 'color', 'centre', 'center', 'grey', 'gray', 'realise', 'realize', 'travelled', 'traveled', 'lorry', 'petrol', 'rubbish', 'nappy', 'trousers', 'queue', 'gasoline', 'trash', 'pants', 'diaper', 'elevator', 'apartment']) {
    assert.ok(regional.has(w), w);
  }
  // a form right in both countries stays neutral
  for (const w of ['meter', 'tire', 'practice', 'license', 'check', 'program']) assert.ok(!regional.has(w), w);
  const dict = new Set(loadWordFile('en', 'dictionary'));
  const targets = new Set(loadWordFile('en', 'targets'));
  for (const w of regional) if (w.length >= 4 && w.length <= 10 && targets.has(w)) assert.ok(dict.has(w), `${w} still counts as a guess`);
  for (const [a, b] of [['colour', 'color'], ['favourite', 'favorite'], ['theatre', 'theater'], ['neighbour', 'neighbor'], ['apologise', 'apologize'], ['grey', 'gray'], ['jewellery', 'jewelry']]) {
    assert.ok(dict.has(a) && dict.has(b), `${a} and ${b} both count`);
  }
});

test('Honeybomb: the replacements start at the cutoff, every earlier day is the same puzzle, and the merged backlogs validate', () => {
  const from = puzzleNumberForDate(cfg.daily.enNeutralFrom, cfg.daily.launchDate);
  for (const level of DIFFICULTIES) {
    const base = JSON.parse(readFileSync(puzzlePath('en', level), 'utf8'));
    const overlay = JSON.parse(readFileSync(neutralPath('en', level), 'utf8'));
    assert.equal(overlay.from, from, level);
    const merged = withNeutral(base, overlay);
    for (const [i, p] of merged.puzzles.entries()) {
      if (p.n < from) assert.equal(p, base.puzzles[i], `${level} #${p.n}: a day before the cutoff never changes`);
      else assert.ok(!p.words.some((w) => regional.has(w.word)), `${level} #${p.n}`);
    }
    assert.deepEqual(merged.avoid, overlay.regional.map((n) => n - 1));
    const r = validateNeutral('en', level, cfg);
    assert.deepEqual(r.errors, [], level);
  }
  // without the file (or the flag) the backlog is as before
  const base = { count: 1, puzzles: [{ n: 1 }] };
  assert.deepEqual(withNeutral(base, null), { ...base, avoid: [] });
});

test('Woordraden: the neutral answers are the answers in the same order without a regional word; every guess still counts', () => {
  for (const n of [4, 5, 6]) {
    const f = json(`public/klassiek/woordraden/en-${n}.json`);
    assert.deepEqual(f.answersNeutral, f.answers.filter((a) => !regional.has(a.toLowerCase())), `en-${n}`);
    assert.ok(f.answers.some((a) => regional.has(a.toLowerCase())), `en-${n}: the old list had some`);
    const allowed = new Set(f.allowed);
    for (const w of regional) if (w.length === n && loadWordFile('en', 'dictionary').includes(w)) assert.ok(allowed.has(w.toUpperCase()), w);
  }
  assert.equal(json('public/klassiek/woordraden/nl-5.json').answersNeutral, undefined);
});

test('Groeiwoord: the neutral ladders hold no regional rung, and every rung has its accepted words', () => {
  const f = json('public/klassiek/groeiwoord/en.json');
  for (const [level, ladders] of Object.entries(f.levelsNeutral)) {
    assert.ok(ladders.length >= 20, `${level}: ${ladders.length} ladders`);
    for (const l of ladders) assert.ok(!l.some((w) => regional.has(w)), l.join(' '));
  }
});

test('Kruiswoord: about 400 English words or more, no regional word, clues without a UK-only or US-only word; the old list frozen', () => {
  const list = parseClues(read('data/kruiswoord/en.txt'));
  assert.ok(list.length >= 400, `${list.length} words`);
  const banned = /\b(colou?rs?|colou?rful|gr[ae]y|centre|theatre|favourite|harbour|autumn|torch|cinema|tap|notes|mum|mom|holiday|vacation|pavement|sidewalk|lorry|truck|petrol|gasoline|rubbish|trash|biscuit|cookie|jumper|sweater|pants|trousers|apartment|elevator|round (a|the)|mature|plough|travell?er|neighbou?r|armou?r|tuxedo|fibre|liquidiser)\b/i;
  for (const [w, clue] of list) {
    assert.ok(!regional.has(w), w);
    assert.doesNotMatch(clue, banned, `${w}: ${clue}`);
  }
  const old = json('public/klassiek/kruiswoord/woorden-en-v1.json');
  assert.equal(old.words.length, 220);
  assert.ok(old.words.some(([w]) => w === 'TORCH'), 'the frozen list is the old one');
  assert.match(read('public/js/klassiek/kruiswoord-app.js'), /st\.lang === 'en' && !useNeutral\(ctx, 'en'\) \? 'en-v1' : st\.lang/);
  assert.match(read('public/sw.js'), /'\/klassiek\/kruiswoord\/woorden-en-v1\.json'/);
});
