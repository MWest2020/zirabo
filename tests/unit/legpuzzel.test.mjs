// Legpuzzel (flag 'legpuzzel', 'preview'): the grids, the piece shapes (our own generator), the table's
// layout, the scatter, the snap, the pictures with their provenance, and the page's wiring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import {
  LEG_LEVELS, LEG_LABELS, PICTURES, PAD, gridFor, generateLegpuzzel, pieceSegments, piecePath, pieceBox, outlinePoints,
  tableLayout, trayFit, packTray, inBox, MIN_CELL, clampCentre, targetCentre, snapDistance, snaps, cellAt, validPlaced, pictureUrl,
  LEVEL_MIN_CELL, SHAPES, boardCell, levelsThatFit, fallbackLevel,
} from '../../public/js/klassiek/legpuzzel.js';
import { flagOn, freeLevel, needsUnlock } from '../../public/js/klassiek/platform.js';
import { appConfig } from '../../scripts/build-app.mjs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const SEEDS = ['layout01', 'a1b2c3d4', 'zz000001', 'k9k9k9k9', 'legpuz42'];

/** The area of a closed outline (shoelace). */
function area(pts) {
  let s = 0;
  for (let k = 0; k < pts.length; k++) {
    const [x1, y1] = pts[k];
    const [x2, y2] = pts[(k + 1) % pts.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}
function inside([x, y], pts) {
  let yes = false;
  for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
    const [xa, ya] = pts[a];
    const [xb, yb] = pts[b];
    if ((ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) yes = !yes;
  }
  return yes;
}
const extent = (pts) => ({
  minX: Math.min(...pts.map((p) => p[0])), maxX: Math.max(...pts.map((p) => p[0])),
  minY: Math.min(...pts.map((p) => p[1])), maxY: Math.max(...pts.map((p) => p[1])),
});

test('levels: 16, 32 and 64 pieces; the grid follows the picture (8×4 wide, 4×8 tall)', () => {
  assert.deepEqual(LEG_LEVELS, ['16', '32', '64']);
  assert.equal(LEG_LABELS[16], '16 stukjes');
  const wide = { w: 1152, h: 864 };
  const tall = { w: 864, h: 1152 };
  assert.deepEqual(gridFor('16', wide), { cols: 4, rows: 4 });
  assert.deepEqual(gridFor('32', wide), { cols: 8, rows: 4 });
  assert.deepEqual(gridFor('32', tall), { cols: 4, rows: 8 });
  assert.deepEqual(gridFor('64', tall), { cols: 8, rows: 8 });
  assert.throws(() => gridFor('20', wide));
  assert.throws(() => generateLegpuzzel('x', '12'));
  for (const level of LEG_LEVELS) {
    for (const seed of SEEDS) {
      const pz = generateLegpuzzel(seed, level);
      assert.equal(pz.pieces.length, Number(level));
      assert.equal(pz.cols * pz.rows, Number(level));
      assert.deepEqual([...pz.order].sort((a, b) => a - b), pz.pieces.map((p) => p.i), 'the tray holds every piece once');
    }
  }
});

test('the same seed gives the same puzzle; other seeds other pictures and shapes', () => {
  assert.deepEqual(generateLegpuzzel('layout01', '32'), generateLegpuzzel('layout01', '32'));
  assert.equal(piecePath(generateLegpuzzel('a1', '64'), 27), piecePath(generateLegpuzzel('a1', '64'), 27));
  const pics = new Set(Array.from({ length: 60 }, (_, k) => generateLegpuzzel(`s${k}`, '16').picture.id));
  assert.equal(pics.size, PICTURES.length, 'every picture comes up');
  assert.notEqual(piecePath(generateLegpuzzel('s1', '16'), 5), piecePath(generateLegpuzzel('s2', '16'), 5));
});

test('the pieces tile the picture: no gap, no overlap (their areas add up to the picture)', () => {
  for (const level of LEG_LEVELS) {
    for (const seed of SEEDS) {
      const pz = generateLegpuzzel(seed, level);
      const total = pz.pieces.reduce((s, p) => s + area(outlinePoints(pz, p.i, 24)), 0);
      const pic = pz.picture.w * pz.picture.h;
      assert.ok(Math.abs(total - pic) / pic < 0.002, `${seed}/${level}: ${total} vs ${pic}`);
      // clockwise in screen coordinates (y down): positive area for every piece
      for (const p of pz.pieces) assert.ok(area(outlinePoints(pz, p.i, 12)) > 0.5 * pz.cw * pz.ch, `${seed}/${level} piece ${p.i}`);
    }
  }
});

test('every inner edge: a tab on one piece, the matching blank on the other; the outer edges are straight', () => {
  for (const level of LEG_LEVELS) {
    for (const seed of SEEDS) {
      const pz = generateLegpuzzel(seed, level);
      const m = Math.min(pz.cw, pz.ch);
      const ext = pz.pieces.map((p) => extent(outlinePoints(pz, p.i, 16)));
      const at = (col, row) => row * pz.cols + col;
      for (const p of pz.pieces) {
        const e = ext[p.i];
        const x0 = p.col * pz.cw;
        const y0 = p.row * pz.ch;
        // the outer sides lie on the picture's border
        if (p.row === 0) assert.ok(Math.abs(e.minY) < 1e-6);
        if (p.col === 0) assert.ok(Math.abs(e.minX) < 1e-6);
        if (p.row === pz.rows - 1) assert.ok(Math.abs(e.maxY - pz.picture.h) < 1e-6);
        if (p.col === pz.cols - 1) assert.ok(Math.abs(e.maxX - pz.picture.w) < 1e-6);
        // a piece stays inside its box (the cell and the pad)
        const b = pieceBox(pz, p.i);
        assert.ok(e.minX >= b.x - 1e-6 && e.maxX <= b.x + b.w + 1e-6 && e.minY >= b.y - 1e-6 && e.maxY <= b.y + b.h + 1e-6, `piece ${p.i} in its box`);
        // the edge under this piece (between row and row + 1)
        if (p.row < pz.rows - 1) {
          const t = pz.edges.h[p.row + 1][p.col];
          const below = ext[at(p.col, p.row + 1)];
          const y = y0 + pz.ch;
          if (t.s > 0) { // the tab hangs down from this piece into the one below
            assert.ok(e.maxY > y + 0.2 * m, 'tab down');
            assert.ok(below.minY > y - 0.05 * m, 'blank in the piece below');
          } else {
            assert.ok(below.minY < y - 0.2 * m, 'tab up');
            assert.ok(e.maxY < y + 0.05 * m, 'blank in this piece');
          }
        }
        if (p.col < pz.cols - 1) {
          const t = pz.edges.v[p.row][p.col + 1];
          const right = ext[at(p.col + 1, p.row)];
          const x = x0 + pz.cw;
          if (t.s > 0) assert.ok(e.maxX > x + 0.2 * m && right.minX > x - 0.05 * m, 'tab right');
          else assert.ok(right.minX < x - 0.2 * m && e.maxX < x + 0.05 * m, 'tab left');
        }
      }
    }
  }
});

test('the tab of one piece lies in the blank of its neighbour (they interlock)', () => {
  const pz = generateLegpuzzel('layout01', '16');
  const m = Math.min(pz.cw, pz.ch);
  const outline = pz.pieces.map((p) => outlinePoints(pz, p.i, 24));
  for (const p of pz.pieces) {
    if (p.col === pz.cols - 1) continue;
    const t = pz.edges.v[p.row][p.col + 1];
    const x = (p.col + 1) * pz.cw;
    const y = p.row * pz.ch + t.c * pz.ch;
    // a point just inside the tab's head
    const probe = [x + t.s * t.ht * m * 0.7, y];
    const owner = t.s > 0 ? p.i : p.i + 1;
    const other = t.s > 0 ? p.i + 1 : p.i;
    assert.ok(inside(probe, outline[owner]), `the head belongs to piece ${owner}`);
    assert.ok(!inside(probe, outline[other]), `and is cut out of piece ${other}`);
  }
  // and the edges between rows
  for (const p of pz.pieces) {
    if (p.row === pz.rows - 1) continue;
    const t = pz.edges.h[p.row + 1][p.col];
    const y = (p.row + 1) * pz.ch;
    const x = p.col * pz.cw + t.c * pz.cw;
    const probe = [x, y + t.s * t.ht * m * 0.7];
    const below = p.i + pz.cols;
    const owner = t.s > 0 ? p.i : below;
    const other = t.s > 0 ? below : p.i;
    assert.ok(inside(probe, outline[owner]), `the head belongs to piece ${owner}`);
    assert.ok(!inside(probe, outline[other]), `and is cut out of piece ${other}`);
  }
});

test('edge pieces: 12 of 16, 20 of 32, 28 of 64', () => {
  const counts = { 16: 12, 32: 20, 64: 28 };
  for (const level of LEG_LEVELS) {
    const pz = generateLegpuzzel('layout01', level);
    assert.equal(pz.pieces.filter((p) => p.edge).length, counts[level]);
  }
});

test('a piece path is a closed SVG path of cubic curves; the pad holds the tabs', () => {
  const pz = generateLegpuzzel('layout01', '64');
  const d = piecePath(pz, 9);
  assert.match(d, /^M[\d. -]+(C[\d. -]+)+Z$/);
  assert.equal(pieceSegments(pz, 9).length, 24, 'four sides with a tab: six curves each');
  const corner = pieceSegments(pz, 0);
  assert.equal(corner.length, 1 + 6 + 6 + 1, 'a corner: two straight sides and two with a tab');
  assert.equal(pz.pad, PAD * Math.min(pz.cw, pz.ch));
});

test('the table: the board keeps the picture\'s shape, the tray is the rest, nothing overlaps', () => {
  for (const [W, H] of [[344, 300], [358, 470], [728, 600], [664, 650], [900, 420]]) {
    for (const a of [4 / 3, 3 / 4]) {
      const lay = tableLayout(W, H, a);
      const { board: b, trayBox: t } = lay;
      assert.ok(Math.abs(b.w / b.h - a) < 1e-9, 'the picture\'s shape');
      assert.ok(b.x >= -1e-9 && b.y >= -1e-9 && b.x + b.w <= W + 1e-9 && b.y + b.h <= H + 1e-9, 'the board on the table');
      assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.w <= W + 1e-9 && t.y + t.h <= H + 1e-9, 'the tray on the table');
      assert.ok(t.x >= b.x + b.w || t.y >= b.y + b.h, 'the tray beside or under the board');
      assert.ok(b.w * b.h >= 0.25 * W * H, `${W}x${H}: the board takes a fair share`);
      // finished: the picture as big as the table allows, in the middle
      const done = tableLayout(W, H, a, { done: true }).board;
      assert.ok(Math.abs(done.w / done.h - a) < 1e-9 && (Math.abs(done.w - W) < 1e-9 || Math.abs(done.h - H) < 1e-9));
      assert.ok(Math.abs(done.x * 2 + done.w - W) < 1e-9 && Math.abs(done.y * 2 + done.h - H) < 1e-9);
    }
  }
  assert.equal(tableLayout(358, 470, 4 / 3).dir, 'below');
  assert.equal(tableLayout(900, 420, 4 / 3).dir, 'side');
  assert.ok(Number.isFinite(tableLayout(0, 0, 4 / 3).board.w), 'a table not measured yet gives no NaN');
});

test('the tray: pieces in rows without gaps, inside the tray, off the board, faces apart; in turns when they do not fit', () => {
  for (const level of LEG_LEVELS) {
    for (const seed of SEEDS) {
      const pz = generateLegpuzzel(seed, level);
      for (const [W, H] of [[344, 300], [358, 470], [664, 650], [1000, 520]]) {
        const lay = tableLayout(W, H, pz.picture.w / pz.picture.h);
        const k = lay.board.w / pz.picture.w;
        const piece = { cellW: lay.board.w / pz.cols, cellH: lay.board.h / pz.rows, pad: pz.pad * k };
        const n = pz.pieces.length;
        const { scale, perPage } = trayFit(n, lay.trayBox, piece);
        assert.ok(scale <= 1 && scale > 0, `scale ${scale}`);
        // never smaller than a cell of MIN_CELL pixels (unless the board's own cells are smaller)
        assert.ok(Math.min(piece.cellW, piece.cellH) * scale >= Math.min(MIN_CELL, Math.min(piece.cellW, piece.cellH)) - 1e-6, `${seed}/${level} ${W}x${H}: pieces too small`);
        assert.ok(perPage >= 1);
        const m = Math.min(n, perPage);
        const at = packTray(m, lay.trayBox, piece, scale, W, H);
        assert.deepEqual(at, packTray(m, lay.trayBox, piece, scale, W, H));
        const cw = piece.cellW * scale;
        const ch = piece.cellH * scale;
        for (const p of at) {
          assert.ok(p.x - cw / 2 >= -1e-6 && p.x + cw / 2 <= W + 1e-6 && p.y - ch / 2 >= -1e-6 && p.y + ch / 2 <= H + 1e-6, `${level} ${W}x${H}: a piece off the table`);
          assert.ok(inBox(p, lay.trayBox) && !inBox(p, lay.board), `${seed}/${level} ${W}x${H}: a piece outside the tray`);
          // the face and a tab's reach stay off the board
          const reach = piece.pad * scale * 0.9;
          const b = lay.board;
          assert.ok(p.x - cw / 2 - reach >= b.x + b.w - 1e-6 || p.y - ch / 2 - reach >= b.y + b.h - 1e-6, `${seed}/${level} ${W}x${H}: a tab on the board`);
        }
        // faces never overlap: two middles at least a cell apart one way
        for (let a = 0; a < at.length; a++) {
          for (let c = a + 1; c < at.length; c++) {
            const apart = Math.abs(at[a].x - at[c].x) >= cw - 1e-6 || Math.abs(at[a].y - at[c].y) >= ch - 1e-6;
            assert.ok(apart, `${seed}/${level} ${W}x${H}: two faces overlap`);
          }
        }
        // no gaps: the rows are full but the last
        const rows = [...new Set(at.map((p) => Math.round(p.y)))];
        const per = rows.map((y) => at.filter((p) => Math.round(p.y) === y).length);
        assert.ok(per.slice(0, -1).every((c) => c === per[0]) && per.at(-1) <= per[0], `rows ${per}`);
      }
    }
  }
  // a phone with 64 pieces: in turns, at a size a finger can take
  const pz = generateLegpuzzel('layout01', '64');
  const lay = tableLayout(358, 470, pz.picture.w / pz.picture.h);
  const k = lay.board.w / pz.picture.w;
  const fit = trayFit(64, lay.trayBox, { cellW: lay.board.w / 8, cellH: lay.board.h / 8, pad: pz.pad * k });
  assert.ok(fit.perPage < 64, 'turns');
  assert.equal(fit.scale, 1, 'the pieces at the board\'s size');
  assert.deepEqual(clampCentre({ x: -50, y: 900 }, 40, 30, 300, 200), { x: 20, y: 185 });
});

test('the snap: close to its place it snaps in, further away it does not; the cell under a point', () => {
  const pz = generateLegpuzzel('layout01', '16');
  const board = { x: 10, y: 20, w: 320, h: 240 };
  const t = targetCentre(pz, 5, board);
  const { col, row } = pz.pieces[5];
  assert.deepEqual(t, { x: 10 + (col + 0.5) * 80, y: 20 + (row + 0.5) * 60 });
  const d = snapDistance(board, pz);
  assert.equal(d, 30, 'half a 60px cell');
  assert.ok(snaps(pz, 5, t, board));
  assert.ok(snaps(pz, 5, { x: t.x + 20, y: t.y - 20 }, board));
  assert.ok(!snaps(pz, 5, { x: t.x + 22, y: t.y + 22 }, board));
  assert.ok(!snaps(pz, 6, t, board), 'another piece\'s place');
  // small cells get 18 px (a fingertip's error) but never more than 65% of the cell; big ones at most 40 px
  assert.equal(snapDistance({ x: 0, y: 0, w: 248, h: 248 }, generateLegpuzzel('x', '64')), 18, '31 px cells');
  assert.equal(snapDistance({ x: 0, y: 0, w: 160, h: 120 }, generateLegpuzzel('x', '64')), 15 * 0.65, '15 px cells');
  assert.equal(snapDistance({ x: 0, y: 0, w: 1200, h: 900 }, pz), 40);
  assert.deepEqual(cellAt(pz, { x: 10 + 85, y: 20 + 125 }, board), { col: 1, row: 2, i: 9 });
  assert.equal(cellAt(pz, { x: 5, y: 30 }, board), null);
  // 32 pieces on a phone (Mark, 18 Dec 2026: "32 stukjes werkt niet"): a 334 × 250 board of 8 × 4 has cells of
  // 41.75 × 62.5 px; the old 40% (16.7 px) missed a finger that lands 19 px off, now it snaps in
  const p32 = generateLegpuzzel('cseed123', '32');
  assert.deepEqual([p32.cols, p32.rows], [8, 4]);
  const b32 = { x: 0, y: 0, w: 334, h: 250 };
  const t32 = targetCentre(p32, 9, b32);
  assert.equal(snapDistance(b32, p32), 334 / 8 / 2);
  assert.ok(snaps(p32, 9, { x: t32.x + 19, y: t32.y }, b32), 'a fingertip off');
  assert.ok(snaps(p32, 9, { x: t32.x, y: t32.y - 20 }, b32));
  assert.ok(!snaps(p32, 9, { x: t32.x + 30, y: t32.y }, b32), 'well into the next cell');
  // a 312 × 234 board of 4 × 8 (a tall picture on a 360 px phone): cells of 31 px get the 18 px floor
  assert.equal(snapDistance({ x: 0, y: 0, w: 124, h: 248 }, generateLegpuzzel('aseed123', '32')), 18);
  assert.equal(cellAt(pz, { x: 10 + 320, y: 30 }, board), null);
});

test('a small screen never offers pieces that get too small: 64 needs a 36px cell, 32 a 30px cell, 16 always', () => {
  assert.deepEqual(LEVEL_MIN_CELL, { 32: 30, 64: 36 });
  // every shape our pictures have is checked (a level must fit the least favourable)
  assert.deepEqual(new Set(PICTURES.map((p) => p.w / p.h)), new Set(SHAPES));
  // the tables the page really has (CSS pixels, measured in Chromium at these windows)
  const tables = [
    [[272, 286], ['16']], // 320×568
    [[312, 358], ['16', '32']], // 360×640
    [[334, 462], ['16', '32']], // 390×844
    [[356, 533], ['16', '32']], // 412×915
    [[624, 280], ['16', '32']], // 844×390, a phone on its side
    [[616, 642], ['16', '32', '64']], // 768×1024
    [[664, 665], ['16', '32', '64']], // 1280×800
  ];
  for (const [[W, H], want] of tables) {
    assert.deepEqual(levelsThatFit(W, H), want, `${W}×${H}`);
    for (const l of LEG_LEVELS) {
      const fits = SHAPES.every((a) => boardCell(l, W, H, a) >= (LEVEL_MIN_CELL[l] ?? 0));
      assert.equal(want.includes(l), fits, `${W}×${H} ${l}`);
    }
  }
  // a tiny table still offers 16
  assert.deepEqual(levelsThatFit(10, 10), ['16']);
  assert.deepEqual(levelsThatFit(0, 0), ['16']);
  // the cell is the board's, for the grid of that level and shape
  assert.equal(Math.round(boardCell('64', 664, 665, 4 / 3)), 50);
  // instead of a level that does not fit: the biggest that does, never a bigger one
  assert.equal(fallbackLevel('64', ['16', '32']), '32');
  assert.equal(fallbackLevel('64', ['16']), '16');
  assert.equal(fallbackLevel('32', ['16']), '16');
  assert.equal(fallbackLevel('32', ['16', '32', '64']), '32');
  assert.equal(fallbackLevel('16', ['16']), '16');
  assert.equal(fallbackLevel('nonsense', ['16', '32']), '16');
});

test('a saved game: only distinct pieces of this puzzle', () => {
  const pz = generateLegpuzzel('layout01', '16');
  assert.ok(validPlaced([], pz));
  assert.ok(validPlaced([0, 5, 15], pz));
  assert.ok(!validPlaced([0, 0], pz));
  assert.ok(!validPlaced([16], pz));
  assert.ok(!validPlaced(['1'], pz));
  assert.ok(!validPlaced(null, pz));
});

/** The size of a baseline JPEG from its SOF marker. */
function jpegSize(buf) {
  let k = 2;
  while (k < buf.length) {
    if (buf[k] !== 0xff) { k += 1; continue; }
    const marker = buf[k + 1];
    const len = buf.readUInt16BE(k + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { h: buf.readUInt16BE(k + 5), w: buf.readUInt16BE(k + 7) };
    k += 2 + len;
  }
  return null;
}

test('the pictures: our own, 4:3 or 3:4, the size the code says, small enough, each with its provenance', () => {
  const prov = read('data/legpuzzel/PROVENANCE.md');
  for (const p of PICTURES) {
    const file = new URL(`../../public${pictureUrl(p)}`, import.meta.url);
    const buf = readFileSync(file);
    assert.deepEqual(jpegSize(buf), { w: p.w, h: p.h }, p.id);
    assert.ok(p.w * 3 === p.h * 4 || p.w * 4 === p.h * 3, `${p.id}: 4:3 or 3:4`);
    assert.ok(statSync(file).size < 400_000, `${p.id}: ${statSync(file).size} bytes`);
    assert.ok(prov.includes(`${p.id}.jpg`), `${p.id} in PROVENANCE.md`);
    assert.ok(p.nl && p.en && p.nl !== p.en, `${p.id}: a name in Dutch and in English`);
  }
});

test("free and €1: 16 pieces free as often as you like, 32 and 64 in the full version", () => {
  assert.equal(freeLevel(LEG_LEVELS), '16');
  const extra = { kind: 'extra', seed: 'abc' };
  assert.equal(needsUnlock(extra, '16', LEG_LEVELS), false);
  assert.equal(needsUnlock(extra, '32', LEG_LEVELS), true);
  assert.equal(needsUnlock(extra, '64', LEG_LEVELS), true);
});

test("the flag 'legpuzzel' is 'on' since 21 Dec 2026 (Mark, 19 Dec: 'mooi werk, mag maandag live'): the website and the apps", () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.legpuzzel, 'on');
  for (const h of ['puzzels2.honeybomb.pages.dev', 'localhost', 'cortibo.nl', 'www.cortibo.nl']) assert.equal(flagOn(cfg, 'legpuzzel', h), true, h);
  assert.equal(appConfig(cfg).platform.flags.legpuzzel, 'on');
  const preview = structuredClone(cfg);
  preview.platform.flags['legpuzzel'] = 'preview';
  assert.equal(flagOn(preview, 'legpuzzel', 'cortibo.nl'), false, "'preview' never on the public domain");
  assert.equal(appConfig(preview).platform.flags.legpuzzel, 'off');
});

test('wiring: the page, its tile in Klassiekers, offline, its mark and colour, the how-to card', () => {
  const app = read('public/js/klassiek/legpuzzel-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: LEG_LEVELS, defaultLevel: '16', flag: 'legpuzzel', archive: false \}\)/);
  const home = read('public/puzzels/index.html');
  const sec = home.slice(home.indexOf('data-section="klassiekers"'));
  assert.match(sec.slice(0, sec.indexOf('</section>')), /<div class="z-tile" data-game="legpuzzel" data-flag="legpuzzel" hidden>/);
  assert.match(home, /id="tileLegpuzzel" href="\/klassiek\/legpuzzel\/\?nieuw=1"/);
  const sw = read('public/sw.js');
  for (const f of ['/klassiek/legpuzzel/', '/js/klassiek/legpuzzel.js', '/js/klassiek/legpuzzel-app.js']) assert.ok(sw.includes(`'${f}'`), f);
  assert.match(read('public/img/marks.svg'), /<symbol id="legpuzzel" viewBox="0 0 48 48">/);
  assert.match(read('public/css/zirabo.css'), /\[data-game="legpuzzel"\] \{ --accent: var\(--z-jig\);/);
  const page = read('public/klassiek/legpuzzel/index.html');
  for (const icon of ['peek', 'edges', 'ghost']) assert.match(page, new RegExp(`data-icon="${icon}"`));
  // the level switch follows the table the page has
  assert.match(app, /const fits = tw && th \? levelsThatFit\(tw, th\) : LEG_LEVELS;/);
  assert.match(app, /offerLevels\(levelsThatFit\(W, H\)\)/);
});
