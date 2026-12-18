// Kiezels (flag 'kiezels'): Cortibo's calm falling-pebbles game. The seven groups of four pebbles in a
// tray of 11 by 18, turns with small shifts against walls, a seeded bag of seven, full rows clear and
// the rows above move down as a whole, a fixed pace, saved games of the old format refused.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  W, H, SHAPES, SHAPE_NAMES, COLOURS, KZ_LEVELS, KZ_SPEED, ROW_POINTS, LOCK_POINTS, SAVE_VERSION,
  cellsOf, pieceAt, fits, newGame, nextPiece, move, rotate, step, drop, fullRows, clearRows, rowPoints, snapshot, restore, spawnPlace,
} from '../../public/js/klassiek/kiezels.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** A board from strings (top first, aligned to the bottom): '.' empty, 1..7 a colour. */
function board(rows) {
  const b = new Array(W * H).fill(0);
  rows.forEach((row, k) => [...row].forEach((ch, c) => { b[(H - rows.length + k) * W + c] = ch === '.' ? 0 : Number(ch); }));
  return b;
}
const rowOf = (b, r) => b.slice(r * W, r * W + W).map((v) => (v ? String(v) : '.')).join('');
const norm = (cells) => {
  const r0 = Math.min(...cells.map(([r]) => r));
  const c0 = Math.min(...cells.map(([, c]) => c));
  return JSON.stringify(cells.map(([r, c]) => [r - r0, c - c0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]));
};
/** Four cells joined side by side (no diagonal joins). */
function connected(cells) {
  const key = ([r, c]) => `${r},${c}`;
  const all = new Set(cells.map(key));
  const seen = new Set([key(cells[0])]);
  const todo = [cells[0]];
  while (todo.length) {
    const [r, c] = todo.pop();
    for (const n of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
      if (all.has(key(n)) && !seen.has(key(n))) { seen.add(key(n)); todo.push(n); }
    }
  }
  return seen.size === cells.length;
}
const place = (g, shape, rot, r, c) => { g.piece = { shape, rot, colour: SHAPES[shape].colour, cells: cellsOf(shape, rot), r, c }; };

test('the tray is 11 wide and 18 high', () => {
  assert.equal(W, 11);
  assert.equal(H, 18);
  assert.equal(newGame('x').board.length, 11 * 18);
});

test('the seven groups: four connected cells each, all seven different, never fewer pebbles', () => {
  assert.equal(SHAPE_NAMES.length, 7);
  assert.equal(COLOURS, 7);
  const kinds = new Set();
  for (const name of SHAPE_NAMES) {
    const { n, cells, colour } = SHAPES[name];
    assert.equal(cells.length, 4, name);
    assert.equal(new Set(cells.map(String)).size, 4, `${name}: four different cells`);
    assert.ok(connected(cells), `${name}: joined side by side`);
    assert.ok(cells.every(([r, c]) => r >= 0 && r < n && c >= 0 && c < n), `${name}: inside its box`);
    assert.ok(colour >= 1 && colour <= 7);
    // its four turns, as shapes regardless of place: one group can never turn into another
    for (let rot = 0; rot < 4; rot++) kinds.add(`${name}:${norm(cellsOf(name, rot))}`);
  }
  // each group its own colour
  assert.equal(new Set(SHAPE_NAMES.map((s) => SHAPES[s].colour)).size, 7);
  // no two groups share a turn: seven different shapes
  const owner = new Map();
  for (const k of kinds) {
    const [name, shape] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)];
    assert.ok(!owner.has(shape) || owner.get(shape) === name, `${name} and ${owner.get(shape)} look alike`);
    owner.set(shape, name);
  }
  // exactly the 19 fixed shapes of four cells (the square has one, the straight four, s and z two, the others four)
  assert.equal(owner.size, 19);
  // a long run of a seeded game never deals anything else
  for (let i = 0; i < 700; i++) assert.equal(pieceAt('abc', i).cells.length, 4);
});

test('turns: four quarter turns are a full turn; the other way undoes it; the square stays a square', () => {
  for (const name of SHAPE_NAMES) {
    const g = newGame(name);
    place(g, name, 0, 6, 4);
    const start = norm(g.piece.cells);
    for (let k = 0; k < 4; k++) assert.ok(rotate(g), `${name} turn ${k + 1}`);
    assert.equal(g.piece.rot, 0);
    assert.deepEqual([g.piece.r, g.piece.c], [6, 4], `${name}: free turns do not wander`);
    assert.equal(norm(g.piece.cells), start);
    assert.ok(rotate(g, 1));
    assert.ok(rotate(g, -1));
    assert.equal(g.piece.rot, 0);
    assert.equal(norm(g.piece.cells), start);
  }
  assert.equal(norm(cellsOf('o', 1)), norm(cellsOf('o', 0)));
  assert.equal(norm(cellsOf('i', 1)), norm([[0, 0], [1, 0], [2, 0], [3, 0]]));
  assert.equal(norm(cellsOf('t', 2)), norm([[0, 0], [0, 1], [0, 2], [1, 1]]));
});

test('turns against a wall, the floor or other pebbles shift a little; boxed in, no turn', () => {
  // the straight four upright against the left wall, turned flat: it shifts right to fit
  const g = newGame('walls');
  place(g, 'i', 1, 6, 0);
  for (let k = 0; k < 10; k++) move(g, -1);
  assert.equal(g.piece.c + Math.min(...g.piece.cells.map(([, c]) => c)), 0, 'against the left wall');
  assert.ok(rotate(g), 'a turn flat next to the wall shifts it');
  assert.ok(g.piece.cells.every(([dr, dc]) => g.piece.c + dc >= 0 && g.piece.c + dc < W && g.piece.r + dr < H));
  // and against the right wall
  place(g, 'i', 1, 6, 4);
  for (let k = 0; k < 10; k++) move(g, 1);
  assert.equal(g.piece.c + Math.max(...g.piece.cells.map(([, c]) => c)), W - 1, 'against the right wall');
  assert.ok(rotate(g));
  assert.ok(g.piece.cells.every(([, dc]) => g.piece.c + dc < W));
  // a bent four at the very top turns: it shifts down a row when its turn reaches above the tray
  const top = newGame('top');
  place(top, 'i', 0, -1, 4);
  assert.ok(rotate(top));
  assert.ok(top.piece.cells.every(([dr]) => top.piece.r + dr >= 0));
  // on the floor: a turn that would reach through it shifts up
  const floor = newGame('floor');
  place(floor, 't', 0, H - 2, 4);
  assert.ok(rotate(floor));
  assert.ok(floor.piece.cells.every(([dr]) => floor.piece.r + dr < H));
  // the straight four flat on the floor or on a flat stack turns upright (it shifts up two rows),
  // in every turn, both ways; upside down in the top row it turns too (it shifts down)
  for (const [rot, dir] of [[0, 1], [0, -1], [2, 1], [2, -1]]) {
    const low = newGame('low');
    place(low, 'i', rot, 0, 3);
    while (fits(low.board, low.piece.cells, low.piece.r + 1, low.piece.c)) low.piece.r += 1;
    assert.equal(low.piece.r + low.piece.cells[0][0], H - 1, `flat on the floor (rot ${rot})`);
    assert.ok(rotate(low, dir), `on the floor: rot ${rot} turns ${dir}`);
    assert.ok(low.piece.cells.every(([dr]) => low.piece.r + dr < H));
    const stack = newGame('stack');
    stack.board = board(['1111.111111', '22222.22222', '33333.33333']);
    place(stack, 'i', rot, H - 4 - cellsOf('i', rot)[0][0], 3);
    assert.ok(fits(stack.board, stack.piece.cells, stack.piece.r, stack.piece.c));
    assert.equal(fits(stack.board, stack.piece.cells, stack.piece.r + 1, stack.piece.c), false, 'resting on the stack');
    assert.ok(rotate(stack, dir), `on a stack: rot ${rot} turns ${dir}`);
  }
  const high = newGame('high');
  place(high, 'i', 2, -2, 3); // upside down, its pebbles in the top row
  assert.ok(fits(high.board, high.piece.cells, high.piece.r, high.piece.c));
  assert.ok(rotate(high, 1));
  assert.ok(high.piece.cells.every(([dr]) => high.piece.r + dr >= 0));
  // walled in by pebbles on both sides: no turn, nothing moves
  const boxed = newGame('boxed');
  boxed.board = board(Array.from({ length: H }, () => '1111.111111'));
  place(boxed, 'i', 1, 4, 2); // upright in column 4
  const before = JSON.stringify(boxed.piece);
  assert.equal(rotate(boxed), false);
  assert.equal(JSON.stringify(boxed.piece), before);
  assert.equal(move(boxed, 1), false);
  assert.equal(move(boxed, -1), false);
  assert.equal(fits(boxed.board, [[0, 0]], 0, 0), false);
});

test('the levels are fixed calm speeds; the easiest one is free; the flag is on, in the app too', () => {
  assert.deepEqual(KZ_LEVELS, ['rustig', 'gewoon', 'vlot']);
  assert.ok(KZ_SPEED.rustig > KZ_SPEED.gewoon && KZ_SPEED.gewoon > KZ_SPEED.vlot && KZ_SPEED.vlot >= 400);
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.kiezels, 'on'); // live since 18 Dec 2026 (issue #46)
  assert.equal(flagOn(cfg, 'kiezels', 'feat-kiezels.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'kiezels', 'honeybomb.westerweel.work'), true);
  assert.equal(appConfig(cfg).platform.flags.kiezels, 'on');
  // the app's code: no speed-up anywhere during a game
  assert.doesNotMatch(read('public/js/klassiek/kiezels-app.js'), /st\.speed\s*[-*/]?=(?!=)[^;]*(rows|score)/);
});

test('a bag of seven: every seven in a row hold each group once, in an order fixed by the seed', () => {
  const a = Array.from({ length: 70 }, (_, i) => pieceAt('seed1', i));
  const b = Array.from({ length: 70 }, (_, i) => pieceAt('seed1', i));
  const c = Array.from({ length: 70 }, (_, i) => pieceAt('seed2', i));
  assert.deepEqual(a, b, 'the same seed deals the same');
  assert.notDeepEqual(a.map((p) => p.shape), c.map((p) => p.shape), 'another seed deals otherwise');
  for (const seed of ['seed1', 'seed2', 'x', '12345678']) {
    for (let bag = 0; bag < 20; bag++) {
      const names = Array.from({ length: 7 }, (_, k) => pieceAt(seed, bag * 7 + k).shape).sort();
      assert.deepEqual(names, [...SHAPE_NAMES].sort(), `${seed} bag ${bag}`);
    }
  }
  // fair: never more than 12 others between two of the same group
  const last = {};
  for (let i = 0; i < 700; i++) {
    const s = pieceAt('fair', i).shape;
    if (s in last) assert.ok(i - last[s] <= 13, `${s}: a gap of ${i - last[s]}`);
    last[s] = i;
  }
  // every group in its own colour
  for (const p of a) assert.equal(p.colour, SHAPES[p.shape].colour);
  const g = newGame('seed1');
  assert.equal(g.piece.shape, a[0].shape);
  assert.equal(nextPiece(g).shape, a[1].shape);
});

test('a group enters in the middle of the top row', () => {
  for (const name of SHAPE_NAMES) {
    const g = newGame('enter');
    place(g, name, 0, 0, 0);
    Object.assign(g.piece, spawnPlace(name));
    const rows = g.piece.cells.map(([r]) => g.piece.r + r);
    const cols = g.piece.cells.map(([, c]) => g.piece.c + c);
    assert.equal(Math.min(...rows), 0, name);
    const mid = (Math.min(...cols) + Math.max(...cols)) / 2;
    assert.ok(Math.abs(mid - (W - 1) / 2) <= 0.5, `${name} centred: ${mid}`);
  }
});

test('a group falls row by row and rests on the floor; the next one comes', () => {
  const g = newGame('fall');
  let r;
  let n = 0;
  do { r = step(g); n++; } while (r.moved);
  assert.ok(n >= H - 3);
  assert.equal(r.settled, true);
  assert.equal(r.points, LOCK_POINTS);
  assert.equal(g.i, 1);
  assert.equal(g.board.filter(Boolean).length, 4);
  assert.ok(g.board.slice((H - 1) * W).some(Boolean), 'it rests on the floor');
});

test('full rows clear; the rows above move down as a whole (no pebble rolls by itself); more rows count more', () => {
  const b = board([
    '5..........',
    '.5.........',
    '12345671234',
    '...........',
    '76543217654',
  ]);
  assert.deepEqual(fullRows(b), [H - 3, H - 1]);
  assert.deepEqual(clearRows(b), [H - 3, H - 1]);
  // the two rows above keep their shape (the hole under the first pebble stays a hole), the row in
  // between moves down one, everything lands two rows lower in all
  assert.equal(rowOf(b, H - 1), '...........');
  assert.equal(rowOf(b, H - 2), '.5.........');
  assert.equal(rowOf(b, H - 3), '5..........');
  assert.equal(b.filter(Boolean).length, 2);
  assert.deepEqual(clearRows(b), []);
  assert.deepEqual([1, 2, 3, 4].map(rowPoints), ROW_POINTS.slice(1));
  assert.ok(ROW_POINTS[4] > 2 * ROW_POINTS[2] && ROW_POINTS[2] > 2 * ROW_POINTS[1], 'more rows at once count more');
});

test('a straight four dropped into a well clears four rows at once and scores them', () => {
  const g = newGame('score');
  g.board = board(Array.from({ length: 4 }, () => '1234567123.'));
  place(g, 'i', 1, 0, W - 3); // upright: its column is box column 2
  const r = drop(g);
  assert.equal(r.rows, 4);
  assert.equal(r.points, LOCK_POINTS + ROW_POINTS[4]);
  assert.equal(g.score, r.points);
  assert.equal(g.rows, 4);
  assert.equal(g.board.filter(Boolean).length, 0);
});

test('the game ends when the next group has no room', () => {
  const full = newGame('over');
  // pebbles up to the top in the middle; a square still fits in the top left corner
  full.board = board(Array.from({ length: H }, (_, k) => (k < 2 ? '..3333333..' : k % 2 ? '1.1.1.1.1.1' : '.2.2.2.2.2.')));
  place(full, 'o', 0, 0, 0);
  const end = drop(full);
  assert.equal(end.over, true);
  assert.equal(full.over, true);
  assert.equal(move(full, 1), false);
  assert.equal(rotate(full), false);
  assert.equal(step(full).moved, false);
});

test('a game is kept and picked up again; a tampered save or a save of the old format starts afresh', () => {
  const g = newGame('keep');
  drop(g); drop(g); rotate(g); move(g, 1);
  const saved = JSON.parse(JSON.stringify(snapshot(g)));
  assert.equal(saved.v, SAVE_VERSION);
  const back = restore(saved, 'keep');
  assert.deepEqual(back.board, g.board);
  assert.equal(back.i, g.i);
  assert.equal(back.score, g.score);
  assert.deepEqual([back.piece.shape, back.piece.rot, back.piece.r, back.piece.c], [g.piece.shape, g.piece.rot, g.piece.r, g.piece.c]);
  assert.deepEqual(back.piece.cells, g.piece.cells);
  assert.equal(restore(saved, 'other'), null);
  assert.equal(restore({ ...saved, board: saved.board.map(() => 9) }, 'keep'), null);
  assert.equal(restore({ ...saved, v: undefined }, 'keep'), null);
  // the old format: 8 by 14, groups of one to three, no version: refused, never a broken game
  const old = { seed: 'keep', board: new Array(8 * 14).fill(0), i: 3, score: 40, rows: 2, piece: { cells: [[0, 0]], r: 2, c: 3 } };
  assert.equal(restore(old, 'keep'), null);
  assert.equal(restore({ ...old, v: SAVE_VERSION }, 'keep'), null, 'the old board size even with a version');
  for (const junk of [null, undefined, 'x', 42, [], {}]) assert.equal(restore(junk, 'keep'), null);
  // a tampered score or row count never counts
  for (const bad of [Infinity, -5, 1.5, '99', null]) {
    const r = restore({ ...saved, score: bad, rows: bad }, 'keep');
    assert.equal(r.score, 0, String(bad));
    assert.equal(r.rows, 0, String(bad));
  }
  // a falling group out of place or with a strange turn is put back at the top, in its first turn
  for (const piece of [{ rot: 7, r: 3, c: 0 }, { rot: 1, r: -5, c: 0 }, { rot: 1, r: 3, c: 99 }, { rot: '1', r: 3, c: 3 }, null]) {
    const odd = restore({ ...saved, piece }, 'keep');
    assert.equal(odd.piece.rot, 0, JSON.stringify(piece));
    assert.deepEqual([odd.piece.r, odd.piece.c], [spawnPlace(odd.piece.shape).r, spawnPlace(odd.piece.shape).c]);
  }
});

test('the page: flag, archive off, a how-to card, our own name only', () => {
  const html = read('public/klassiek/kiezels/index.html');
  assert.match(html, /<div class="kl" id="app" data-game="kiezels">/);
  assert.match(html, /<use href="\/img\/marks\.svg#kiezels"\/>/);
  assert.match(read('public/img/marks.svg'), /<symbol id="kiezels" viewBox="0 0 48 48">/);
  const app = read('public/js/klassiek/kiezels-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: KZ_LEVELS, defaultLevel: 'rustig', flag: 'kiezels', archive: false \}\)/);
  const home = read('public/puzzels/index.html');
  assert.match(home, /<section class="z-section" data-section="klassiekers">\s*<h2 class="z-section-title" id="secKlassiekers">Klassiekers<\/h2>/);
  assert.match(home, /<div class="z-tile" data-game="kiezels" data-flag="kiezels" hidden>/);
  assert.match(home, /id="tileKiezels" href="\/klassiek\/kiezels\/\?nieuw=1"/);
  // the test hook exists on localhost with a port only
  assert.match(app, /if \(!\['localhost', '127\.0\.0\.1'\]\.includes\(location\.hostname\) \|\| !location\.port \|\| isNativeApp\(\)\) return;/);
});
