// Kiezels (flag 'kiezels'): Zirabo's own falling-pebbles game. Groups of one to three pebbles, a full
// row clears, a full row in one colour counts three times, loose pebbles roll down after a clear.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  W, H, SHAPES, KZ_LEVELS, KZ_SPEED, ROW_POINTS, MONO_FACTOR, LOCK_POINTS,
  pieceAt, turned, fits, newGame, nextPiece, move, rotate, step, drop, fullRows, cascade, resolve, snapshot, restore,
} from '../../public/js/klassiek/kiezels.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

/** A board from strings (top first, aligned to the bottom): '.' empty, 1..4 a colour. */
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

test('our own pieces: exactly four groups of one to three pebbles, never a group of four', () => {
  assert.deepEqual(Object.keys(SHAPES).sort(), ['drie', 'een', 'hoek', 'twee']);
  assert.deepEqual(Object.values(SHAPES).map((s) => s.length).sort(), [1, 2, 3, 3]);
  // every group is connected and its turns stay within the same group
  for (const [name, cells] of Object.entries(SHAPES)) {
    const seen = new Set([norm(cells)]);
    let t = cells;
    for (let k = 0; k < 4; k++) { t = turned(t); seen.add(norm(t)); }
    assert.ok(seen.size <= 4, name);
    assert.equal(norm(t), norm(cells), `${name}: four quarter turns are a full turn`);
  }
  // a long run of a seeded game never deals anything else
  for (let i = 0; i < 700; i++) {
    const p = pieceAt('abc', i);
    assert.ok(p.cells.length >= 1 && p.cells.length <= 3);
    assert.ok(p.colour >= 1 && p.colour <= 4);
  }
});

test('the levels are fixed calm speeds; the easiest one is free; the flag is preview and off in the app', () => {
  assert.deepEqual(KZ_LEVELS, ['rustig', 'gewoon', 'vlot']);
  assert.ok(KZ_SPEED.rustig > KZ_SPEED.gewoon && KZ_SPEED.gewoon > KZ_SPEED.vlot && KZ_SPEED.vlot >= 400);
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.kiezels, 'preview');
  assert.equal(flagOn(cfg, 'kiezels', 'feat-kiezels.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'kiezels', 'honeybomb.westerweel.work'), false);
  assert.equal(appConfig(cfg).platform.flags.kiezels, 'off');
  // the app's code: no speed-up anywhere during a game
  assert.doesNotMatch(read('public/js/klassiek/kiezels-app.js'), /st\.speed\s*[-*/]?=(?!=)[^;]*(rows|score)/);
});

test('the order of the groups and their colours follow from the seed', () => {
  const a = Array.from({ length: 30 }, (_, i) => pieceAt('seed1', i));
  const b = Array.from({ length: 30 }, (_, i) => pieceAt('seed1', i));
  const c = Array.from({ length: 30 }, (_, i) => pieceAt('seed2', i));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.map((p) => `${p.shape}${p.colour}`), c.map((p) => `${p.shape}${p.colour}`));
  // every bag of eight holds every group twice
  for (let bag = 0; bag < 5; bag++) {
    const names = Array.from({ length: 8 }, (_, k) => pieceAt('seed1', bag * 8 + k).shape).sort();
    assert.deepEqual(names, ['drie', 'drie', 'een', 'een', 'hoek', 'hoek', 'twee', 'twee']);
  }
  const g = newGame('seed1');
  assert.equal(g.piece.shape, a[0].shape);
  assert.equal(nextPiece(g).shape, a[1].shape);
});

test('moving and turning: walls and pebbles stop it; a turn against a wall shifts it over', () => {
  const g = newGame('walls');
  g.piece = { shape: 'drie', colour: 1, cells: SHAPES.drie.map((x) => x.slice()), r: 5, c: 3 };
  for (let k = 0; k < 10; k++) move(g, -1);
  assert.equal(g.piece.c, 1, 'a straight three stops at the left wall');
  assert.equal(move(g, -1), false);
  // upright against the wall, then turned flat again: it shifts away from the wall
  assert.ok(rotate(g));
  for (let k = 0; k < 10; k++) move(g, -1);
  assert.equal(g.piece.c, 0);
  assert.ok(rotate(g), 'turning flat next to the wall nudges it');
  assert.ok(g.piece.cells.every(([dr, dc]) => g.piece.c + dc >= 0 && g.piece.c + dc < W));
  // a pebble in the way blocks a sideways move
  g.board[5 * W + 5] = 2;
  g.piece = { shape: 'een', colour: 1, cells: [[0, 0]], r: 5, c: 4 };
  assert.equal(move(g, 1), false);
  assert.equal(rotate(g), false, 'a single pebble has nothing to turn');
  assert.equal(fits(g.board, [[0, 0]], 5, 5), false);
  // at the very top a straight three still turns upright: it shifts a row down
  const top = newGame('top');
  top.piece = { shape: 'drie', colour: 1, cells: SHAPES.drie.map((x) => x.slice()), r: 0, c: 3 };
  assert.ok(rotate(top));
  assert.ok(top.piece.cells.every(([dr]) => top.piece.r + dr >= 0));
  // against the right wall, upright then flat: it shifts left
  for (let k = 0; k < 10; k++) move(top, 1);
  assert.equal(top.piece.c, W - 1);
  assert.ok(rotate(top));
  assert.ok(top.piece.cells.every(([, dc]) => top.piece.c + dc < W));
  // the pair and the bent three turn through four quarters and come back
  for (const shape of ['twee', 'hoek']) {
    const t = newGame(shape);
    t.piece = { shape, colour: 2, cells: SHAPES[shape].map((x) => x.slice()), r: 6, c: 3 };
    for (let k = 0; k < 4; k++) assert.ok(rotate(t), `${shape} turn ${k + 1}`);
    assert.deepEqual(t.piece.cells, SHAPES[shape]);
  }
  // boxed in on every side: no turn
  const boxed = newGame('boxed');
  boxed.board = board(Array.from({ length: H }, () => '1111.111'));
  boxed.piece = { shape: 'twee', colour: 2, cells: [[0, 0], [1, 0]], r: 5, c: 4 };
  boxed.board[5 * W + 4] = 0;
  boxed.board[6 * W + 4] = 0;
  assert.equal(rotate(boxed), false);
});

test('a group falls row by row and rests on the floor; the next one comes', () => {
  const g = newGame('fall');
  const first = g.piece.shape;
  let r;
  let n = 0;
  do { r = step(g); n++; } while (r.moved);
  assert.ok(n >= H - 2);
  assert.equal(r.settled, true);
  assert.equal(r.points, LOCK_POINTS);
  assert.equal(g.i, 1);
  assert.equal(g.board.filter(Boolean).length, SHAPES[first].length);
  assert.ok(g.board.slice((H - 1) * W).some(Boolean), 'it rests on the floor');
});

test('a full row clears; a full row in one colour counts three times', () => {
  const b = board(['1234123.', '1111111.']);
  assert.deepEqual(fullRows(b), []);
  b[(H - 1) * W + 7] = 1;
  b[(H - 2) * W + 7] = 4;
  assert.deepEqual(fullRows(b), [{ row: H - 2, mono: false }, { row: H - 1, mono: true }]);
  const steps = resolve(b);
  assert.equal(steps.length, 1);
  assert.deepEqual(steps[0], { rows: [H - 2, H - 1], mono: 1, points: (1 + MONO_FACTOR) * ROW_POINTS });
  assert.equal(b.filter(Boolean).length, 0);
});

test('after a clear every loose pebble rolls down on its own, and a chain counts again', () => {
  // the bottom row clears; the pebbles above fall into its gaps column by column and fill a row again
  const b = board([
    '..3.....',
    '2.3.....',
    '22.33333',
    '11111111',
  ]);
  const steps = resolve(b);
  assert.equal(steps.length, 2, 'a chain of two');
  assert.equal(steps[0].points, MONO_FACTOR * ROW_POINTS); // one colour
  assert.equal(steps[1].points, 2 * ROW_POINTS); // the second step counts twice
  assert.equal(rowOf(b, H - 1), '2.3.....');
  // a loose pebble with a hole under it rolls down by itself after a clear
  const c = board(['4.......', '........', '11111111']);
  resolve(c);
  assert.equal(rowOf(c, H - 1), '4.......');
  assert.equal(cascade(board(['1.', '..'])).filter(Boolean).length, 1);
});

test('settling a group that fills a row scores it; the game ends when no new group fits', () => {
  const g = newGame('score');
  g.board = board(['1111111.']);
  g.piece = { shape: 'een', colour: 1, cells: [[0, 0]], r: 0, c: 7 };
  const r = drop(g);
  assert.equal(r.rows, 1);
  assert.equal(r.points, LOCK_POINTS + MONO_FACTOR * ROW_POINTS);
  assert.equal(g.score, r.points);
  assert.equal(g.rows, 1);
  // a tray filled up to the top: the next group has no room
  const full = newGame('over');
  full.board = board(Array.from({ length: H }, (_, k) => (k % 2 ? '1.1.1.1.' : '.2.2.2.2')));
  full.piece = { shape: 'een', colour: 3, cells: [[0, 0]], r: 0, c: 0 };
  full.board[0] = 0;
  const end = drop(full);
  assert.equal(end.over, true);
  assert.equal(full.over, true);
  assert.equal(move(full, 1), false);
  assert.equal(step(full).moved, false);
});

test('a game is kept and picked up again; a tampered save starts afresh', () => {
  const g = newGame('keep');
  drop(g); drop(g); rotate(g); move(g, 1);
  const saved = JSON.parse(JSON.stringify(snapshot(g)));
  const back = restore(saved, 'keep');
  assert.deepEqual(back.board, g.board);
  assert.equal(back.i, g.i);
  assert.equal(back.score, g.score);
  assert.deepEqual([back.piece.r, back.piece.c, norm(back.piece.cells)], [g.piece.r, g.piece.c, norm(g.piece.cells)]);
  assert.equal(restore(saved, 'other'), null);
  assert.equal(restore({ ...saved, board: saved.board.map(() => 9) }, 'keep'), null);
  // a tampered score or row count never counts
  for (const bad of [Infinity, -5, 1.5, '99', null]) {
    const r = restore({ ...saved, score: bad, rows: bad }, 'keep');
    assert.equal(r.score, 0, String(bad));
    assert.equal(r.rows, 0, String(bad));
  }
  // a falling group with another shape than the counter says is put back at the top
  const odd = restore({ ...saved, piece: { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], r: 3, c: 0 } }, 'keep');
  assert.equal(odd.piece.cells.length, pieceAt('keep', saved.i).cells.length);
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
