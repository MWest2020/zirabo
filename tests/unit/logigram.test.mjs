// Logigram (public/js/klassiek/logigram.js): 1,000 generated puzzles over the four levels, each with
// exactly one solution by an independent search that shares no code with the generator, every clue
// true, and solved from an empty grid by the hint chain alone; the levels' difficulty; the words in
// both languages; determinism, timing, wrong marks and the player's solved check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateLogigram, LOGIGRAM_LEVELS, SHAPE, nextHint, isSolved, solutionState, trace, clueText, stepText, intro,
  catLabel, itemLabel, stateSize, cellAt, wrongMarks, EMPTY, CROSS, TICK, AUTO, YES, NO, wrongText, closure,
} from '../../public/js/klassiek/logigram.js';
import { THEMES } from '../../public/js/klassiek/logigram-themes.js';

/**
 * An independent count of the solutions: every category but the first is a permutation of its items
 * over the people, tried one category at a time; a clue is checked once all its categories are placed.
 * Only the clue's meaning is used (who has what, and the order's ranks), nothing of the solver.
 */
export function countSolutions(p, limit = 2) {
  const { k, n } = p;
  const perms = [];
  const permute = (arr, out = [], used = new Array(n).fill(false)) => {
    if (out.length === n) { perms.push(out.slice()); return; }
    for (let v = 0; v < n; v++) {
      if (used[v]) continue;
      used[v] = true; out.push(v); permute(arr, out, used); out.pop(); used[v] = false;
    }
  };
  permute();
  const has = []; // has[c][e]: the item of category c that person e has
  has[0] = [...Array(n).keys()];
  const who = (c, i) => has[c].indexOf(i);
  const cats = (cl) => [cl.a[0], cl.b[0], ...(cl.b2 ? [cl.b2[0]] : []), ...(['lt', 'lt1', 'adj', 'nadj'].includes(cl.t) ? [p.ord] : [])];
  const ok = (cl) => {
    const ea = who(...cl.a);
    const eb = who(...cl.b);
    const rank = (e) => has[p.ord][e];
    if (cl.t === 'is') return ea === eb;
    if (cl.t === 'not') return ea !== eb;
    if (cl.t === 'or') return ea === eb || ea === who(...cl.b2);
    if (cl.t === 'nor') return ea !== eb && ea !== who(...cl.b2);
    if (cl.t === 'nadj') return Math.abs(rank(eb) - rank(ea)) !== 1;
    if (cl.t === 'lt') return rank(ea) < rank(eb);
    if (cl.t === 'lt1') return rank(eb) - rank(ea) === 1;
    if (cl.t === 'adj') return Math.abs(rank(eb) - rank(ea)) === 1;
    throw new Error(cl.t);
  };
  const byLast = Array.from({ length: k }, () => []);
  for (const cl of p.clues) byLast[Math.max(...cats(cl))].push(cl);
  let count = 0;
  const walk = (c) => {
    if (count >= limit) return;
    if (c === k) { count++; return; }
    for (const perm of perms) {
      has[c] = perm;
      if (byLast[c].every(ok)) walk(c + 1);
      if (count >= limit) return;
    }
  };
  if (byLast[0].every(ok)) walk(1);
  return count;
}

const SEEDS = { '3x4': 400, '4x4': 300, '4x5': 200, '5x5': 100 };

/** Plays the hints from an empty grid as a player would: each hint's marks set as ✓ and ✗. */
function playHints(p) {
  const marks = new Int8Array(stateSize(p));
  let hints = 0;
  for (let h = nextHint(p, marks); h; h = nextHint(p, marks)) {
    assert.equal(h.why, 'step');
    for (const [x, v] of h.step.marks) marks[x] = v === YES ? TICK : CROSS;
    hints++;
    if (hints > 2000) throw new Error('hint chain does not end');
  }
  return { marks, hints };
}

for (const level of LOGIGRAM_LEVELS) {
  test(`logigram ${level}: ${SEEDS[level]} seeds, each exactly one solution (independent search), every clue true, solved by the hint chain`, () => {
    const { k, n } = SHAPE[level];
    let sets = 0;
    let gifts = 0;
    for (let s = 0; s < SEEDS[level]; s++) {
      const p = generateLogigram(`seed${s}`, level);
      assert.equal(p.k, k);
      assert.equal(p.n, n);
      // the solution: each category a permutation over the people
      for (let c = 0; c < k; c++) assert.deepEqual([...p.sol[c]].sort(), [...Array(n).keys()]);
      assert.equal(countSolutions(p), 1, `seed${s}: independent count`);
      const { marks } = playHints(p);
      assert.ok(isSolved(p, marks), `seed${s}: the hints solve it`);
      assert.equal(wrongMarks(p, marks).length, 0, `seed${s}: no hint was wrong`);
      // every square ends up marked, and as the solution has it
      const sol = solutionState(p);
      for (let x = 0; x < marks.length; x++) assert.equal(marks[x] === TICK ? YES : NO, sol[x]);
      if (p.grade.sets) sets++;
      // the easiest level never needs the hard step
      if (level === '3x4') assert.ok(trace(p, { hard: false }).solved, `seed${s}: 3x4 without the hard step`);
      if (p.grade.gifts <= 3) gifts++;
    }
    // the hard levels: most puzzles need the hard step at least once
    assert.ok(gifts >= SEEDS[level] * 0.95, `${level}: ${gifts} of ${SEEDS[level]} with at most three give-aways`);
    if (level === '4x5' || level === '5x5') assert.ok(sets >= SEEDS[level] * 0.95, `${level}: ${sets} of ${SEEDS[level]} need the hard step`);
  });
}

test('logigram: the same seed and level give the same puzzle; another seed another', () => {
  for (const level of LOGIGRAM_LEVELS) {
    assert.deepEqual(generateLogigram('2026-12-25', level), generateLogigram('2026-12-25', level));
    assert.notDeepEqual(generateLogigram('2026-12-25', level).clues, generateLogigram('2026-12-26', level).clues);
  }
  assert.throws(() => generateLogigram('x', '9x9'));
});

test('logigram: a 5x5 puzzle is made in well under a second on a laptop (in a worker on the page)', () => {
  let worst = 0;
  for (let s = 0; s < 30; s++) {
    const t0 = performance.now();
    generateLogigram(`time${s}`, '5x5');
    worst = Math.max(worst, performance.now() - t0);
  }
  assert.ok(worst < 900, `worst ${worst.toFixed(0)} ms`);
});

test('logigram: every clue, label and step reads as a sentence in Dutch and English', () => {
  const bad = /undefined|null|NaN|\s{2}|\s[,.]|,,|\.\./;
  const themes = new Set();
  for (const level of LOGIGRAM_LEVELS) {
    for (let s = 0; s < 40; s++) {
      const p = generateLogigram(`words${s}`, level);
      themes.add(p.theme);
      for (const lang of ['nl', 'en']) {
        const { text, note } = intro(p, lang);
        assert.ok(text.length > 10 && !bad.test(text), text);
        if (p.ord >= 0) assert.ok(note.length > 10);
        for (let c = 0; c < p.k; c++) {
          assert.ok(catLabel(p, c, lang));
          for (let i = 0; i < p.n; i++) {
            const label = itemLabel(p, c, i, lang);
            assert.ok(label && label.length <= 10, `label "${label}"`);
          }
        }
        for (const cl of p.clues) {
          const t = clueText(p, cl, lang);
          assert.match(t, /^[A-Z€0-9].*[a-z0-9€]\.$/, t);
          assert.ok(!bad.test(t), t);
        }
        for (const st of trace(p).steps) {
          const t = stepText(p, st, lang);
          assert.match(t, /^[A-Z€0-9].*\.$/, t);
          assert.ok(!bad.test(t), t);
        }
      }
    }
  }
  assert.equal(themes.size, 4, 'every world shows up');
  // no name is also a thing's name (a clue would read two ways: "Iris" and "een iris")
  for (const th of THEMES) {
    const names = new Set(th.cats[0].items.map((it) => it.label.nl.toLowerCase()));
    for (const c of th.cats.slice(1)) for (const it of c.items) for (const l of ['nl', 'en']) assert.ok(!names.has(it.label[l].toLowerCase()), `${th.id}: ${it.label[l]}`);
  }
  assert.ok(wrongText('nl') && wrongText('en'));
});

test('logigram: a hint takes a wrong mark away first (a wrong ✓ before a wrong ✗); the solved check needs every ✓', () => {
  const p = generateLogigram('hint', '4x4');
  const sol = solutionState(p);
  const marks = new Int8Array(stateSize(p));
  const yes = [...sol.keys()].filter((x) => sol[x] === YES);
  const no = [...sol.keys()].filter((x) => sol[x] === NO);
  marks[yes[0]] = CROSS; // wrong ✗
  marks[no[0]] = TICK; // wrong ✓
  assert.deepEqual(nextHint(p, marks), { why: 'wrong', x: no[0] });
  marks[no[0]] = EMPTY;
  assert.deepEqual(nextHint(p, marks), { why: 'wrong', x: yes[0] });
  marks[yes[0]] = AUTO; // an auto ✗ counts as a ✗
  assert.deepEqual(nextHint(p, marks), { why: 'wrong', x: yes[0] });
  marks.fill(EMPTY);
  // every ✓ in place solves it, the ✗ may stay open; one ✓ missing does not
  for (const x of yes) marks[x] = TICK;
  assert.ok(isSolved(p, marks));
  marks[yes[1]] = EMPTY;
  assert.ok(!isSolved(p, marks));
  // a hint's step names its clue when it uses one, and only marks open squares
  marks.fill(EMPTY);
  const h = nextHint(p, marks);
  assert.equal(h.why, 'step');
  assert.ok(h.step.marks.every(([x]) => marks[x] === EMPTY));
  const { c1, c2 } = cellAt(p, h.step.marks[0][0]);
  assert.ok(c1 < c2);
});

test('logigram: the rules notice a wrong mark (a contradiction), and none with right marks', () => {
  const p = generateLogigram('clash', '4x4');
  const sol = solutionState(p);
  assert.equal(closure(p, new Int8Array(stateSize(p))).contradiction, false);
  const m = new Int8Array(stateSize(p));
  m[[...sol.keys()].find((x) => sol[x] === YES)] = NO;
  assert.equal(closure(p, m).contradiction, true);
});

test("the flag 'logigram' is 'on' since 28 Dec 2026 (Mark: 'Daarna mogen beide live'): cortibo.nl, the previews and the next store build", async () => {
  const { readFileSync } = await import('node:fs');
  const { flagOn } = await import('../../public/js/klassiek/platform.js');
  const { appConfig } = await import('../../scripts/build-app.mjs');
  const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url), 'utf8'));
  assert.equal(cfg.platform.flags.logigram, 'on');
  for (const host of ['cortibo.nl', 'www.cortibo.nl', 'localhost', 'logigram-preview.honeybomb.pages.dev']) assert.equal(flagOn(cfg, 'logigram', host), true, host);
  assert.equal(appConfig(cfg).platform.flags.logigram, 'on');
  assert.match(cfg.platform.flags._comment, /logigram \(Mark, 25 Dec 2026[^]*?'on' since 28 Dec 2026 \(Mark, mail 28 Dec 20:11 CET: 'Daarna mogen beide live'/);
});
