// Inlegwerk (flag 'inlegwerk'): the set (our own rule: every piece its own mirror image), the boards, the generator
// (every puzzle solvable, and with one solution, checked by a second solver written here), the hint, the table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PIECES, TURNS, IW_LEVELS, IW_DIAL, SIDES, board, generate, solve, taken, turned, turnCell, nextTurn, cellsOf, layOn, hint, same,
  outline, boxOf, tableLayout,
} from '../../public/js/klassiek/inlegwerk.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const K = ([q, r]) => `${q},${r}`;
const norm = (cells) => {
  const s = [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return s.map(([q, r]) => K([q - s[0][0], r - s[0][1]])).join(' ');
};

/**
 * A second solver, on purpose another way than inlegwerk.js: plain sets of cell names, the first empty cell in reading
 * order, every piece in every turn with every one of its cells on it. Counts up to `limit` solutions.
 */
function countAll(pz, placed = [], limit = 2) {
  const empty = new Set(pz.board.cells.map(K));
  for (const p of [...pz.given, ...placed]) for (const c of cellsOf(p)) assert.ok(empty.delete(K(c)), 'pieces overlap or leave the board');
  const shapes = PIECES.map((p) => {
    const seen = new Map(); let c = p.cells;
    for (let t = 0; t < 6; t++) { seen.set(norm(c), c); c = c.map(turnCell); }
    return [...seen.values()];
  });
  const order = pz.board.cells;
  let found = 0;
  const go = (left) => {
    const at = order.find((c) => empty.has(K(c)));
    if (!at) { if (!left.length) found += 1; return; }
    for (const i of left) {
      for (const shape of shapes[i]) {
        for (const [a, b] of shape) {
          const cs = shape.map(([q, r]) => K([q - a + at[0], r - b + at[1]]));
          if (!cs.every((c) => empty.has(c))) continue;
          cs.forEach((c) => empty.delete(c));
          go(left.filter((x) => x !== i));
          cs.forEach((c) => empty.add(c));
          if (found >= limit) return;
        }
      }
    }
  };
  go(pz.left.filter((i) => !placed.some((p) => p.i === i)));
  return found;
}

test('inlegwerk: twelve different pieces of two to five joined cells, each its own mirror image', () => {
  assert.equal(PIECES.length, 12);
  assert.equal(PIECES.reduce((n, p) => n + p.cells.length, 0), 47);
  const seen = new Set();
  PIECES.forEach((p, i) => {
    assert.ok(p.cells.length >= 2 && p.cells.length <= 5, p.id);
    // joined
    const has = new Set(p.cells.map(K)); const todo = [p.cells[0]]; const got = new Set([K(p.cells[0])]);
    while (todo.length) { const [q, r] = todo.pop(); for (const [a, b] of SIDES) { const c = [q + a, r + b]; if (has.has(K(c)) && !got.has(K(c))) { got.add(K(c)); todo.push(c); } } }
    assert.equal(got.size, p.cells.length, `${p.id} is one piece`);
    const turns = [0, 1, 2, 3, 4, 5].map((t) => norm(turned(i, t)));
    assert.ok(turns.includes(norm(p.cells.map(([q, r]) => [q + r, -r]))), `${p.id} needs no flipping`);
    for (const t of new Set(turns)) { assert.ok(!seen.has(t), `${p.id} is another piece turned`); seen.add(t); }
    assert.deepEqual(TURNS[i], Array.from({ length: new Set(turns).size }, (_, k) => k), `${p.id}: the turns that differ`);
    // turning on goes round all of them, and back
    let t = 0; for (let k = 0; k < TURNS[i].length; k++) t = nextTurn(i, t);
    assert.equal(t, 0);
    assert.equal(nextTurn(i, nextTurn(i, 0), -1), 0);
  });
});

test('inlegwerk: one dial: the board and the number of pieces to place grow', () => {
  assert.deepEqual(IW_LEVELS.map((l) => board(l).cells.length), [24, 37, 44]);
  assert.deepEqual(IW_LEVELS.map((l) => IW_DIAL[l].place), [4, 7, 8]);
});

for (const [level, n] of [['makkelijk', 400], ['normaal', 200], ['moeilijk', 100]]) {
  test(`inlegwerk ${level}: ${n} puzzles: two or more pieces lie there, solvable, with exactly one solution (a second solver)`, () => {
    const seen = new Set();
    for (let k = 0; k < n; k++) {
      const pz = generate(`unit${k}`, level);
      const all = [...pz.given.map((p) => p.i), ...pz.left];
      assert.equal(new Set(all).size, all.length, 'each piece once');
      assert.ok(pz.given.length >= 2 && pz.given.length <= 3 && pz.left.length === IW_DIAL[level].place);
      // the finished board: every cell once, the given pieces in it
      assert.deepEqual(pz.solution.flatMap(cellsOf).map(K).sort(), pz.board.cells.map(K).sort());
      assert.ok(pz.given.every((p) => pz.solution.includes(p)));
      assert.equal(countAll(pz), 1, `${level} unit${k}`);
      pz.left.forEach((i, j) => assert.ok(TURNS[i].includes(pz.turns[j])));
      seen.add(JSON.stringify(pz.given));
    }
    assert.ok(seen.size > n * 0.95, 'puzzles differ');
  });
}

test('inlegwerk: the same seed gives the same puzzle', () => {
  for (const l of IW_LEVELS) assert.deepEqual(generate('vast', l), generate('vast', l));
});

test('inlegwerk: the solver says no when a wrong piece closes the way, and never runs over its budget', () => {
  const pz = generate('nee', 'normaal');
  const i = pz.left[0];
  const right = pz.solution.find((p) => p.i === i);
  const t = taken(pz.board, pz.given);
  const wrong = pz.board.lays[i].find((l) => !same(l, right) && !(l.lo & t.lo) && !(l.hi & t.hi));
  assert.deepEqual(solve(pz.board, [...pz.given, wrong], pz.left.slice(1)).solutions, []);
  assert.equal(countAll(pz, [wrong]), 0);
  assert.equal(solve(pz.board, [], pz.solution.map((p) => p.i), { budget: 1, limit: 9 }).sure, false);
  assert.equal(taken(pz.board, [right, right]), null);
  assert.equal(layOn(pz.board, { i, t: 0, q: 99, r: 0 }), null);
});

test('inlegwerk: following the hints solves every puzzle; a wrong piece is pointed out first', () => {
  for (const level of IW_LEVELS) {
    for (let k = 0; k < 40; k++) {
      const pz = generate(`hint${k}`, level);
      const placed = [];
      for (let n = 0; n < pz.left.length; n++) {
        const { lay } = hint(pz, placed);
        assert.ok(taken(pz.board, [...pz.given, ...placed, lay]), 'the hinted place is free');
        placed.push(lay);
      }
      assert.equal(hint(pz, placed), null);
      const i = pz.left[1];
      assert.equal(hint(pz, [], i).lay.i, i, 'the picked piece first');
      const right = pz.solution.find((p) => p.i === i);
      const wrong = pz.board.lays[i].find((l) => !same(l, right));
      assert.deepEqual(hint(pz, [placed.find((p) => p.i !== i), wrong]), { lift: i });
    }
  }
});

test('inlegwerk: an outline closes round its cells; every piece fits its tray slot in every turn, at every size of table', () => {
  PIECES.forEach((p) => {
    const pts = outline(p.cells);
    let inner = 0;
    for (const [q, r] of p.cells) for (const [a, b] of SIDES) if (p.cells.some((c) => c[0] === q + a && c[1] === r + b)) inner += 1;
    assert.equal(pts.length, p.cells.length * 6 - inner, p.id);
  });
  for (const [W, H] of [[328, 420], [342, 560], [360, 640], [696, 690], [560, 280], [900, 700]]) {
    for (const level of IW_LEVELS) {
      const pz = generate('tafel', level);
      const { board: b, slots, s } = tableLayout(W, H, pz.board, pz.left.length);
      const at = `${W}x${H} ${level}`;
      assert.ok(b.x >= -0.01 && b.y >= -0.01 && b.x + b.w <= W + 0.01 && b.y + b.h <= H + 0.01, `${at}: the board on the table`);
      assert.equal(slots.length, pz.left.length);
      slots.forEach((q, k) => {
        assert.ok(q.x >= -0.01 && q.y >= -0.01 && q.x + q.w <= W + 0.01 && q.y + q.h <= H + 0.01, `${at}: slot ${k} on the table`);
        assert.ok(q.w >= 44 && q.h >= 44, `${at}: slot ${k} a finger wide (${q.w.toFixed(0)}x${q.h.toFixed(0)})`);
        for (const t of TURNS[pz.left[k]]) {
          const box = boxOf(turned(pz.left[k], t));
          assert.ok(box.w * b.u * s <= q.w + 0.5 && box.h * b.u * s <= q.h + 0.5, `${at}: piece ${pz.left[k]} in its slot`);
        }
      });
    }
  }
});

test('inlegwerk: the flag is \'on\' since 31 Dec 2026 (Mark, mail 31 Dec: "Inleg live"): on cortibo.nl and in the store apps', () => {
  const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url), 'utf8'));
  assert.equal(cfg.platform.flags.inlegwerk, 'on');
  assert.equal(flagOn(cfg, 'inlegwerk', 'cortibo.nl'), true);
  assert.equal(flagOn(cfg, 'inlegwerk', 'www.cortibo.nl'), false);
  assert.equal(flagOn(cfg, 'inlegwerk', 'inlegwerk-preview.honeybomb.pages.dev'), true);
  assert.equal(appConfig(cfg).platform.flags.inlegwerk, 'on');
});
