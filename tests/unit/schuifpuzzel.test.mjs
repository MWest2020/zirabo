// Schuifpuzzel (flag 'schuifpuzzel', 'preview'): the deal is always solvable (checked against a full
// search of every 3×3 board), the slide (one tile or a line of them), the arrows, the picture's parts,
// free and €1, the flag, and the page's wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SCHUIF_LEVELS, SCHUIF_LABELS, MODES, sizeOf, solved, isSolved, misplaced, solvable, validTiles, generateSchuif, rc,
  slideLine, slide, tileForArrow, slideDirection, pictureSlice,
} from '../../public/js/klassiek/schuifpuzzel.js';
import { PICTURES } from '../../public/js/klassiek/legpuzzel.js';
import { flagOn, freeLevel, needsUnlock } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const SEEDS = ['layout01', 'a1b2c3d4', 'zz000001', 'k9k9k9k9', 'schuif42', 'abc12345', '00000000', 'zzzzzzzz'];

/** Every 3×3 board that can be reached from the solved one (a breadth-first search over the slides). */
function reachable3() {
  const start = solved(3).join('');
  const seen = new Set([start]);
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const tiles = [...queue[q]].map(Number);
    const e = tiles.indexOf(0);
    const { row, col } = rc(e, 3);
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r > 2 || c < 0 || c > 2) continue;
      const next = slide(tiles, 3, r * 3 + c).tiles.join('');
      if (!seen.has(next)) { seen.add(next); queue.push(next); }
    }
  }
  return seen;
}

test('levels, labels, looks', () => {
  assert.deepEqual(SCHUIF_LEVELS, ['3', '4', '5']);
  assert.deepEqual(SCHUIF_LABELS, { 3: '3×3', 4: '4×4', 5: '5×5' });
  assert.deepEqual(MODES, ['plaat', 'cijfers']);
  assert.equal(sizeOf('4'), 4);
  assert.throws(() => sizeOf('6'));
  assert.deepEqual(solved(3), [1, 2, 3, 4, 5, 6, 7, 8, 0]);
  assert.equal(isSolved(solved(4)), true);
  assert.equal(isSolved([1, 2, 3, 4, 5, 6, 7, 0, 8]), false);
  assert.equal(misplaced([1, 2, 3, 4, 5, 6, 0, 7, 8]), 2);
});

test('the parity rule says exactly which 3×3 boards can be solved (a full search agrees)', () => {
  const ok = reachable3();
  assert.equal(ok.size, 181440); // half of 9!
  // every permutation of 0..8
  const all = [];
  const perm = (pre, rest) => {
    if (!rest.length) { all.push(pre); return; }
    rest.forEach((x, i) => perm([...pre, x], [...rest.slice(0, i), ...rest.slice(i + 1)]));
  };
  perm([], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(all.length, 362880);
  for (const t of all) assert.equal(solvable(t, 3), ok.has(t.join('')), t.join(''));
});

test('the parity rule on 4×4 and 5×5: a slide never changes it, one swap of two tiles does', () => {
  for (const n of [4, 5]) {
    let tiles = solved(n);
    assert.equal(solvable(tiles, n), true);
    // a random walk of slides stays solvable
    let x = 7;
    for (let k = 0; k < 400; k++) {
      x = (x * 1103515245 + 12345) % 2147483648;
      const e = tiles.indexOf(0);
      const opts = [e - 1, e + 1, e - n, e + n].filter((i) => i >= 0 && i < n * n && (Math.floor(i / n) === Math.floor(e / n) || i % n === e % n));
      tiles = slide(tiles, n, opts[x % opts.length]).tiles;
      assert.equal(solvable(tiles, n), true);
    }
    // the classic: 14 and 15 swapped (Sam Loyd's 15 puzzle) can never be solved
    const swapped = solved(n);
    [swapped[n * n - 3], swapped[n * n - 2]] = [swapped[n * n - 2], swapped[n * n - 3]];
    assert.equal(solvable(swapped, n), false);
  }
});

test('a deal: seeded, solvable, never solved, at least half the tiles out of place; the picture from the seed', () => {
  const ok = reachable3();
  for (const level of SCHUIF_LEVELS) {
    const n = Number(level);
    for (const seed of SEEDS) {
      const p = generateSchuif(seed, level);
      assert.deepEqual(generateSchuif(seed, level), p, 'the same seed gives the same puzzle');
      assert.equal(p.n, n);
      assert.equal(validTiles(p.tiles, n), true);
      assert.equal(solvable(p.tiles, n), true);
      assert.equal(isSolved(p.tiles), false);
      assert.ok(misplaced(p.tiles) >= Math.ceil((n * n - 1) / 2));
      if (n === 3) assert.ok(ok.has(p.tiles.join('')), `${seed} reachable`);
      assert.ok(PICTURES.includes(p.picture));
      // the same picture at every size
      assert.equal(generateSchuif(seed, '5').picture.id, generateSchuif(seed, '3').picture.id);
    }
  }
  // many seeds, every size: always solvable
  for (let k = 0; k < 300; k++) {
    for (const level of SCHUIF_LEVELS) assert.equal(solvable(generateSchuif(`s${k}`, level).tiles, Number(level)), true);
  }
  assert.throws(() => generateSchuif('x', '7'));
});

test('a slide: the tile beside the empty place, or a line of tiles in its row or column; nothing else', () => {
  // 1 2 3 / 4 0 5 / 6 7 8
  const t = [1, 2, 3, 4, 0, 5, 6, 7, 8];
  assert.deepEqual(slideLine(t, 3, 3), [3]);
  assert.deepEqual(slide(t, 3, 3), { tiles: [1, 2, 3, 0, 4, 5, 6, 7, 8], moved: 1 });
  assert.deepEqual(slide(t, 3, 1), { tiles: [1, 0, 3, 4, 2, 5, 6, 7, 8], moved: 1 });
  assert.equal(slide(t, 3, 0), null); // a corner, not in line
  assert.equal(slide(t, 3, 4), null); // the empty place itself
  assert.deepEqual(slideLine(t, 3, 8), []);
  // a line: 0 1 2 3 on the top row of a 4×4, the 3 at the end takes 1 and 2 with it
  const u = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
  assert.deepEqual(slideLine(u, 4, 3), [1, 2, 3]);
  assert.deepEqual(slide(u, 4, 3), { tiles: [1, 2, 3, 0, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], moved: 3 });
  assert.deepEqual(slide(u, 4, 12), { tiles: [4, 1, 2, 3, 8, 5, 6, 7, 12, 9, 10, 11, 0, 13, 14, 15], moved: 3 });
  assert.equal(slideDirection(u, 4, 3), 'left');
  assert.equal(slideDirection(u, 4, 12), 'up');
  assert.equal(slideDirection(t, 3, 5), 'left');
  assert.equal(slideDirection(t, 3, 3), 'right');
  assert.equal(slideDirection(t, 3, 7), 'up');
  assert.equal(slideDirection(t, 3, 1), 'down');
  assert.equal(slideDirection(t, 3, 0), '');
  // never across a row's end: the place after the last of a row is the next row's first
  const w = [1, 2, 0, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(slideLine(w, 3, 3), []);
});

test('the arrows move the tile beside the empty place the way they point', () => {
  const t = [1, 2, 3, 4, 0, 5, 6, 7, 8];
  assert.equal(tileForArrow(t, 3, 'ArrowLeft'), 5); // the tile right of the gap goes left
  assert.equal(tileForArrow(t, 3, 'ArrowRight'), 3);
  assert.equal(tileForArrow(t, 3, 'ArrowUp'), 7);
  assert.equal(tileForArrow(t, 3, 'ArrowDown'), 1);
  assert.equal(tileForArrow(t, 3, 'Enter'), -1);
  const corner = [1, 2, 3, 4, 5, 6, 7, 8, 0];
  assert.equal(tileForArrow(corner, 3, 'ArrowLeft'), -1);
  assert.equal(tileForArrow(corner, 3, 'ArrowUp'), -1);
  assert.equal(tileForArrow(corner, 3, 'ArrowRight'), 7);
  assert.equal(tileForArrow(corner, 3, 'ArrowDown'), 5);
  // an arrow's slide is the slide of that tile
  for (const k of ['ArrowRight', 'ArrowDown']) assert.equal(isSolved(slide(slide(corner, 3, tileForArrow(corner, 3, k)).tiles, 3, 8).tiles), true);
});

test('a saved board: n² distinct numbers', () => {
  assert.equal(validTiles(solved(3), 3), true);
  assert.equal(validTiles([1, 2, 3, 4, 5, 6, 7, 8, 8], 3), false);
  assert.equal(validTiles([1, 2, 3, 4, 5, 6, 7, 8], 3), false);
  assert.equal(validTiles([1, 2, 3, 4, 5, 6, 7, 8, 9], 3), false);
  assert.equal(validTiles([1, 2, 3, 4, 5, 6, 7, 8, '0'], 3), false);
  assert.equal(validTiles(null, 3), false);
});

test("the picture's parts: a square from the middle, cut in n × n", () => {
  const wide = { w: 1200, h: 900 };
  const tall = { w: 900, h: 1200 };
  // 3×3 of a 4:3 picture: the picture is 4/3 of three tiles wide, the square starts half a tile in
  assert.deepEqual(pictureSlice(wide, 3, 1), { size: '400% 300%', position: '16.667% 0%' });
  assert.deepEqual(pictureSlice(wide, 3, 9 - 1), { size: '400% 300%', position: '50% 100%' });
  // the empty place's part is the bottom right one
  assert.deepEqual(pictureSlice(wide, 3, 0), { size: '400% 300%', position: '83.333% 100%' });
  assert.deepEqual(pictureSlice(tall, 3, 1), { size: '300% 400%', position: '0% 16.667%' });
  // a square picture: the plain grid
  assert.deepEqual(pictureSlice({ w: 100, h: 100 }, 4, 6), { size: '400% 400%', position: '33.333% 33.333%' });
  // every part lies inside the picture (0..100%)
  for (const p of PICTURES) {
    for (const n of [3, 4, 5]) {
      for (let t = 0; t < n * n; t++) {
        for (const v of pictureSlice(p, n, t).position.split(' ').map(parseFloat)) assert.ok(v >= 0 && v <= 100, `${p.id} ${n} ${t}`);
      }
    }
  }
});

test('free and €1: 3×3 free as often as you like, 4×4 and 5×5 in the full version', () => {
  assert.equal(freeLevel(SCHUIF_LEVELS), '3');
  const extra = { kind: 'extra', seed: 'abc' };
  assert.equal(needsUnlock(extra, '3', SCHUIF_LEVELS), false);
  assert.equal(needsUnlock(extra, '4', SCHUIF_LEVELS), true);
  assert.equal(needsUnlock(extra, '5', SCHUIF_LEVELS), true);
});

test("the flag 'schuifpuzzel' is 'on' since 21 Dec 2026 (Mark, 19 Dec: 'mooi werk, mag maandag live'): the website and the apps", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.schuifpuzzel, 'on');
  for (const h of ['puzzels2.honeybomb.pages.dev', 'localhost', 'cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'schuifpuzzel', h), true, h);
  assert.equal(appConfig(cfg).platform.flags.schuifpuzzel, 'on');
  const preview = structuredClone(cfg);
  preview.platform.flags['schuifpuzzel'] = 'preview';
  assert.equal(flagOn(preview, 'schuifpuzzel', 'cortibo.nl'), false, "'preview' never on the public domain");
  assert.equal(appConfig(preview).platform.flags.schuifpuzzel, 'off');
});

test('wiring: the page, its tile in Klassiekers, offline, its mark and colour, the how-to card, the tools', () => {
  const app = read('public/js/klassiek/schuifpuzzel-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: SCHUIF_LEVELS, defaultLevel: '3', flag: 'schuifpuzzel', archive: false \}\)/);
  const home = read('public/puzzels/index.html');
  const sec = home.slice(home.indexOf('data-section="klassiekers"'));
  assert.match(sec.slice(0, sec.indexOf('</section>')), /<div class="z-tile" data-game="schuifpuzzel" data-flag="schuifpuzzel" hidden>/);
  assert.match(home, /id="tileSchuifpuzzel" href="\/klassiek\/schuifpuzzel\/\?nieuw=1"/);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/schuifpuzzel/', '/js/klassiek/schuifpuzzel.js', '/js/klassiek/schuifpuzzel-app.js']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('public/img/marks.svg'), /<symbol id="schuifpuzzel" viewBox="0 0 48 48">/);
  assert.match(read('public/css/zirabo.css'), /\[data-game="schuifpuzzel"\] \{ --accent: var\(--z-slide\);/);
  const page = read('public/klassiek/schuifpuzzel/index.html');
  for (const icon of ['undo', 'peek', 'numbers']) assert.match(page, new RegExp(`data-icon="${icon}"`));
  assert.match(read('public/js/klassiek/howto.js'), /numbers: '<path/);
});
