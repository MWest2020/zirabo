// Tweeling (public/js/klassiek/tweeling.js): sliding and joining, the score, the new tiles from the
// seed, undo that puts the generator back, the end of a game; the flag and the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  slideLine, slide, move, newGame, canMove, spawn, rand, validState, tone, line, TW_LEVELS, TW_LABELS,
} from '../../public/js/klassiek/tweeling.js';
import { flagOn, freeLevel, needsUnlock } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('a line slides to the wall; equal neighbours join once, from the wall outwards', () => {
  assert.deepEqual(slideLine([0, 2, 0, 2]), { values: [4, 0, 0, 0], gained: 4 });
  assert.deepEqual(slideLine([2, 2, 2, 2]), { values: [4, 4, 0, 0], gained: 8 });
  // a tile made in this move does not join again in the same move
  assert.deepEqual(slideLine([4, 2, 2, 0]), { values: [4, 4, 0, 0], gained: 4 });
  assert.deepEqual(slideLine([2, 2, 4, 8]), { values: [4, 4, 8, 0], gained: 4 });
  assert.deepEqual(slideLine([2, 2, 2, 0]), { values: [4, 2, 0, 0], gained: 4 });
  assert.deepEqual(slideLine([8, 4, 2, 2, 0]), { values: [8, 4, 4, 0, 0], gained: 4 });
  assert.deepEqual(slideLine([2, 4, 8, 16]), { values: [2, 4, 8, 16], gained: 0 });
});

test('the board slides in all four directions', () => {
  const n = 4;
  const b = [
    2, 0, 2, 0,
    0, 4, 0, 0,
    0, 0, 0, 0,
    2, 0, 0, 4,
  ];
  assert.deepEqual(slide(b, n, 'left').cells, [4, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 2, 4, 0, 0]);
  assert.deepEqual(slide(b, n, 'right').cells, [0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 2, 4]);
  assert.deepEqual(slide(b, n, 'up').cells, [4, 4, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(slide(b, n, 'down').cells, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 2, 4]);
  assert.equal(slide(b, n, 'left').gained, 4);
  // nothing moves: moved is false and the cells are the same
  const stuck = [2, 4, 0, 0, 4, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  assert.equal(slide(stuck, n, 'left').moved, false);
  assert.equal(slide(stuck, n, 'up').moved, false);
  assert.deepEqual(line(3, 'down', 1), [7, 4, 1]);
});

test('a move adds the joined values to the score and puts one new tile on an empty square', () => {
  const s = { n: 4, cells: [2, 2, 0, 0, ...new Array(12).fill(0)], score: 10, rng: 99, moves: 0 };
  const next = move(s, 'left');
  assert.equal(next.score, 14);
  assert.equal(next.moves, 1);
  assert.equal(next.cells[0], 4);
  assert.equal(next.cells.filter(Boolean).length, 2);
  assert.ok([2, 4].includes(next.cells[next.last]));
  assert.notEqual(next.last, 0);
  assert.deepEqual(next.merged, [0]);
  // a move that changes nothing is no move: no new tile, no score
  assert.equal(move({ ...s, cells: [2, 4, 0, 0, ...new Array(12).fill(0)] }, 'left'), null);
});

test('new tiles: 2 mostly, 4 now and then, always on an empty square, the same for the same seed', () => {
  const a = newGame('abcd1234', '4');
  const b = newGame('abcd1234', '4');
  assert.deepEqual(a, b);
  assert.equal(a.cells.filter(Boolean).length, 2);
  assert.notDeepEqual(newGame('abcd1235', '4').cells, a.cells);
  assert.equal(newGame('x', '6').cells.length, 36);
  let fours = 0;
  let state = 1;
  for (let k = 0; k < 4000; k++) {
    const cells = new Array(16).fill(0);
    cells[3] = 8;
    const r = spawn(cells, state);
    assert.equal(r.cells[3], 8);
    assert.notEqual(r.at, 3);
    if (r.cells[r.at] === 4) fours += 1; else assert.equal(r.cells[r.at], 2);
    state = r.rng;
  }
  assert.ok(fours > 250 && fours < 550, `${fours} fours in 4000`);
  assert.equal(spawn(new Array(4).fill(2), 7), null);
  assert.equal(rand(0)[1], 0x6d2b79f5);
});

test('undo puts the generator back: the same move again brings the same new tile', () => {
  let s = newGame('undo1234', '4');
  const dir = ['left', 'right', 'up', 'down'].find((d) => move(s, d));
  const once = move(s, dir);
  // the page keeps the state before the move (board, score and the generator) and puts it back
  const back = { ...s };
  const again = move(back, dir);
  assert.deepEqual(again, once);
  // a whole game from a seed is the same every time
  const play = () => {
    let g = newGame('repeat01', '5');
    for (let k = 0; k < 200; k++) {
      const d = ['left', 'up', 'right', 'down'][k % 4];
      g = move(g, d) ?? g;
    }
    return g;
  };
  assert.deepEqual(play(), play());
  s = play();
  assert.ok(s.score > 0);
});

test('the game ends only when no move changes the board', () => {
  const full = [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2];
  assert.equal(canMove(full, 4), false);
  for (const d of ['left', 'right', 'up', 'down']) assert.equal(move({ n: 4, cells: full, score: 0, rng: 1, moves: 0 }, d), null);
  const pair = full.slice();
  pair[15] = 4; // next to the 4 above it
  assert.equal(canMove(pair, 4), true);
  const side = full.slice();
  side[1] = 2; // next to the 2 on its left
  assert.equal(canMove(side, 4), true);
  const hole = full.slice();
  hole[5] = 0;
  assert.equal(canMove(hole, 4), true);
  // random play on every size always ends, and every value on the board is a power of two
  for (const lvl of TW_LEVELS) {
    let g = newGame(`end-${lvl}`, lvl);
    let k = 0;
    while (canMove(g.cells, g.n) && k < 20000) {
      g = ['down', 'left', 'right', 'up'].map((d) => move(g, d)).find(Boolean);
      k += 1;
    }
    assert.equal(canMove(g.cells, g.n), false, lvl);
    assert.ok(validState(g, g.n));
  }
});

test('a saved game is checked before it is used', () => {
  const g = newGame('saved123', '4');
  assert.deepEqual(validState(JSON.parse(JSON.stringify(g)), 4), g);
  assert.equal(validState(g, 5), null);
  assert.equal(validState({ ...g, cells: g.cells.map((v, i) => (i === 0 ? 3 : v)) }, 4), null);
  assert.equal(validState({ ...g, score: -1 }, 4), null);
  assert.equal(validState(null, 4), null);
  assert.deepEqual([tone(0), tone(2), tone(4), tone(1024), tone(2048), tone(8192)], [0, 1, 2, 10, 11, 11]);
});

test('levels: 4×4 free as often as you like, 5×5 and 6×6 with the full version; the flag is on, in the app too', () => {
  assert.deepEqual(TW_LEVELS, ['4', '5', '6']);
  assert.deepEqual(Object.values(TW_LABELS), ['4×4', '5×5', '6×6']);
  assert.equal(freeLevel(TW_LEVELS), '4');
  const extra = { kind: 'extra', seed: 'abcd1234' };
  assert.equal(needsUnlock(extra, '4', TW_LEVELS), false);
  assert.equal(needsUnlock(extra, '5', TW_LEVELS), true);
  assert.equal(needsUnlock(extra, '6', TW_LEVELS), true);
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.tweeling, 'on'); // live since 18 Dec 2026 (issue #46)
  assert.equal(flagOn(cfg, 'tweeling', 'feat-tweeling.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'tweeling', 'honeybomb.westerweel.work'), true);
  assert.equal(appConfig(cfg).platform.flags.tweeling, 'on');
  const app = read('public/js/klassiek/tweeling-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: TW_LEVELS, defaultLevel: '4', flag: 'tweeling', archive: false \}\)/);
  const html = read('public/puzzels/index.html');
  const section = html.slice(html.indexOf('data-section="klassiekers"'));
  assert.match(section, /<h2 class="z-section-title" id="secKlassiekers">Klassiekers<\/h2>/);
  assert.match(section, /<div class="z-tile" data-game="tweeling" data-flag="tweeling" hidden>/);
  assert.match(section, /id="tileTweeling" href="\/klassiek\/tweeling\/\?nieuw=1"/);
  assert.equal(read('public/img/marks.svg').match(/<symbol id="tweeling"/g)?.length, 1);
  assert.doesNotMatch(read('public/img/marks.svg'), /<!--[^>]*<symbol/);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/tweeling/', '/js/klassiek/tweeling.js', '/js/klassiek/tweeling-app.js']) assert.ok(sw.includes(`'${f}'`), f);
});
