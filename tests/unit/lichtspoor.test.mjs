// Lichtspoor (public/js/klassiek/lichtspoor.js): our own boards (irregular, spread out, no tile on another,
// big enough to tap), trails of different tiles that are never a plain run, the order forwards and backwards with
// exactly one right way to tap a trail, the length that grows after a right answer and the round that ends after
// two misses in a row, the pace (far under three flashes a second); and the page: its flag, levels, modes, no
// clock by default, progress only when asked, the method line, no claims about the brain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../../public/js/klassiek/lichtspoor.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const SEEDS = 600;

test('lichtspoor: boards: the right number of tiles, inside the board, none touching another, every row and column used', () => {
  for (const level of L.LICHT_LEVELS) {
    const b = L.BOARDS[level];
    const layouts = new Set();
    for (let s = 0; s < SEEDS; s++) {
      const board = L.makeBoard(`b${s}`, level);
      assert.equal(board.tiles.length, b.tiles);
      layouts.add(JSON.stringify(board.tiles.map((t) => [t.x.toFixed(3), t.y.toFixed(3)])));
      for (const t of board.tiles) {
        assert.ok(t.x - t.size / 2 >= 0 && t.x + t.size / 2 <= 1, `${level} b${s}: a tile sticks out left or right`);
        assert.ok(t.y - t.size / 2 >= 0 && t.y + t.size / 2 <= 1, `${level} b${s}: a tile sticks out at the top or bottom`);
      }
      // no two tiles touch: a clear gap of at least a tenth of a cell between any two
      const cell = 1 / Math.max(b.cols, b.rows);
      for (let i = 0; i < board.tiles.length; i++) {
        for (let j = i + 1; j < board.tiles.length; j++) {
          const p = board.tiles[i];
          const q = board.tiles[j];
          const gap = Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) - p.size;
          assert.ok(gap >= cell * 0.1 - 1e-9, `${level} b${s}: tiles ${i} and ${j} ${gap.toFixed(3)} apart`);
        }
      }
      assert.equal(new Set(board.tiles.map((t) => t.cell[0])).size, b.rows, `${level} b${s}: an empty row`);
      assert.equal(new Set(board.tiles.map((t) => t.cell[1])).size, b.cols, `${level} b${s}: an empty column`);
      // reading order: row by row, left to right
      for (let i = 1; i < board.tiles.length; i++) {
        const [r0, c0] = board.tiles[i - 1].cell;
        const [r1, c1] = board.tiles[i].cell;
        assert.ok(r1 > r0 || (r1 === r0 && c1 > c0), `${level} b${s}: not in reading order`);
      }
    }
    assert.ok(layouts.size > SEEDS * 0.9, `${level}: only ${layouts.size} different boards of ${SEEDS}`);
  }
});

test('lichtspoor: a tile is at least 43 px on a 360 px phone (a board of 304 px, measured), above WCAG 2.5.8\'s 24 px', () => {
  for (const level of L.LICHT_LEVELS) {
    const b = L.BOARDS[level];
    const side = L.makeBoard('px', level).tiles[0].size * 304;
    assert.ok(side >= 43, `${level}: ${side.toFixed(1)} px`);
    assert.ok(b.tiles <= b.cols * b.rows);
  }
});

test('lichtspoor: trails: different tiles, the asked length, never a plain run in reading order; the same seed the same trail', () => {
  for (const level of L.LICHT_LEVELS) {
    const b = L.BOARDS[level];
    const firsts = new Map();
    for (let s = 0; s < SEEDS; s++) {
      for (let len = b.start; len <= b.max; len++) {
        const seq = L.makeSequence(`t${s}`, level, len - b.start, len);
        assert.equal(seq.length, len);
        assert.equal(new Set(seq).size, len, `${level} t${s}: a tile twice`);
        for (const i of seq) assert.ok(Number.isInteger(i) && i >= 0 && i < b.tiles);
        if (len >= 3) {
          const run = (d) => seq.every((v, k) => k === 0 || v - seq[k - 1] === d);
          assert.ok(!run(1) && !run(-1), `${level} t${s}: a plain run ${seq}`);
        }
        assert.deepEqual(L.makeSequence(`t${s}`, level, len - b.start, len), seq);
      }
      const f = L.makeSequence(`t${s}`, level, 0, b.start)[0];
      firsts.set(f, (firsts.get(f) ?? 0) + 1);
    }
    // every tile starts a trail now and then (no favourite corner)
    assert.equal(firsts.size, b.tiles, `${level}: tiles never first`);
    for (const [, n] of firsts) assert.ok(n > (SEEDS / b.tiles) * 0.4, `${level}: a tile starts a trail too seldom`);
  }
  // another try or another seed, another trail
  assert.notDeepEqual(L.makeSequence('a', 'makkelijk', 0, 5), L.makeSequence('a', 'makkelijk', 1, 5));
  assert.notDeepEqual(L.makeSequence('a', 'makkelijk', 0, 5), L.makeSequence('b', 'makkelijk', 0, 5));
});

test('lichtspoor: each order has trails of its own; a second chance is never the trail just shown', () => {
  let same = 0;
  for (const level of L.LICHT_LEVELS) {
    const b = L.BOARDS[level];
    for (let s = 0; s < SEEDS; s++) {
      const f = L.makeSequence(`m${s}`, level, 0, b.start, 'vooruit');
      const r = L.makeSequence(`m${s}`, level, 0, b.start, 'achteruit');
      if (f.join() === r.join()) same++;
      // a miss, then a miss: the two tries at that length differ
      for (const mode of L.MODES) {
        const t0 = L.trailAt(`m${s}`, level, mode, [false, false], 0);
        const t1 = L.trailAt(`m${s}`, level, mode, [false, false], 1);
        assert.equal(t0.length, t1.length);
        assert.notDeepEqual(t0, t1, `${level} m${s} ${mode}: the second chance repeats the first`);
        // trailAt follows the lengths of the answers
        assert.equal(L.trailAt(`m${s}`, level, mode, [true, true], 2).length, b.start + 2);
      }
    }
  }
  assert.ok(same < 30, `${same} boards with the same first trail in both orders`);
});

test('lichtspoor: exactly one right way to tap a trail, forwards and backwards', () => {
  for (let s = 0; s < 300; s++) {
    const seq = L.makeSequence(`o${s}`, 'normaal', 0, 5);
    assert.ok(L.isRight(seq, 'vooruit', seq));
    assert.ok(L.isRight(seq, 'achteruit', [...seq].reverse()));
    assert.ok(!L.isRight(seq, 'achteruit', seq), 'a trail is never its own reverse (different tiles)');
    assert.ok(!L.isRight(seq, 'vooruit', [...seq].reverse()));
    // one swap, one tile short, one tile more: wrong
    const swapped = [...seq];
    [swapped[1], swapped[2]] = [swapped[2], swapped[1]];
    assert.ok(!L.isRight(seq, 'vooruit', swapped));
    assert.ok(!L.isRight(seq, 'vooruit', seq.slice(0, -1)));
    assert.ok(!L.isRight(seq, 'vooruit', [...seq, (seq[0] + 1) % 12]));
  }
  assert.deepEqual(L.expected([3, 1, 4], 'achteruit'), [4, 1, 3]);
  assert.deepEqual(L.expected([3, 1, 4], 'vooruit'), [3, 1, 4]);
});

test('lichtspoor: the length grows after a right answer; a miss gets one more try; two misses in a row end the round', () => {
  for (const level of L.LICHT_LEVELS) {
    const b = L.BOARDS[level];
    let s = L.startState(level);
    assert.equal(s.len, b.start);
    s = L.advance(s, true, level);
    assert.equal(s.len, b.start + 1);
    assert.equal(s.best, b.start);
    s = L.advance(s, false, level);
    assert.equal(s.len, b.start + 1);
    assert.equal(s.miss, 1);
    assert.equal(s.over, false);
    s = L.advance(s, true, level); // the second try right: on
    assert.equal(s.len, b.start + 2);
    assert.equal(s.miss, 0);
    s = L.advance(s, false, level);
    s = L.advance(s, false, level);
    assert.equal(s.over, true);
    assert.equal(s.best, b.start + 1);
    assert.equal(s.trials.length, 5);
    // all right: the round ends at the longest length
    let t = L.startState(level);
    let n = 0;
    while (!t.over) { t = L.advance(t, true, level); n++; }
    assert.equal(t.best, b.max);
    assert.equal(n, b.max - b.start + 1);
    // the longest length fits on the board
    assert.ok(b.max <= b.tiles);
    // replay gives the same state
    assert.deepEqual(L.replay(level, [true, false, true, false, false]), s);
    // a round never lasts for ever: at most two tries per length
    assert.ok(L.replay(level, Array(100).fill(false)).trials.length === 2);
  }
});

test('lichtspoor: the pace: one tile a second, lit for less than a second: under three changes of light a second', () => {
  const period = L.PACE.on + L.PACE.off;
  assert.ok(period >= 1000, `a tile every ${period} ms`);
  assert.ok(L.PACE.on >= 500 && L.PACE.off >= 250);
  assert.ok(L.PACE.lead >= 500, 'a pause before the first tile');
  // a flash is a pair of opposite changes; one tile on and off per second is one flash a second
  assert.ok(1000 / period <= 1);
  const css = read('public/css/lichtspoor.css');
  // the light comes and goes in a fade, no animation, no glare in white
  assert.match(css, /\.lsp-tile \{[^}]*transition: background-color \.18s/);
  assert.doesNotMatch(css, /@keyframes|animation:/);
  assert.match(css, /\.lsp-tile\.lit::after \{ opacity: 1; \}/, 'a dot in the lit tile: a cue that is no colour');
});

test('lichtspoor: the page: its flag, levels and modes, no clock by default, progress only when asked, the method, no claims about the brain', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.ok(['preview', 'on'].includes(cfg.platform.flags.lichtspoor));
  const app = read('public/js/klassiek/lichtspoor-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: LICHT_LEVELS, defaultLevel: 'makkelijk', flag: 'lichtspoor', archive: false \}\)/);
  assert.match(app, /clockSwitch\(GAME, \$\('clockBtn'\), \$\('timer'\)\)/);
  assert.match(app, /progressSwitch\(\$\('progressBtn'\)/);
  // the longest trail is stored only while progress is kept
  assert.match(app, /function keepBest\(\) \{\n\s+if \(!progressOn\(\)\) return;\n\s+const all = loadPref\(SPAN/);
  assert.match(read('public/js/klassiek/kijken.js'), /'span:lichtspoor'/);
  const html = read('public/klassiek/lichtspoor/index.html');
  assert.match(html, /<span class="kl-timer" id="timer" role="timer" aria-label="Tijd" hidden>/);
  assert.match(html, /data-mode="vooruit" aria-pressed="true">Vooruit</);
  assert.match(html, /data-mode="achteruit" aria-pressed="false">Achterstevoren</);
  assert.match(html, /<link rel="stylesheet" href="\/css\/kiss\.css">\n {2}<link rel="stylesheet" href="\/css\/lichtspoor\.css">/);
  assert.match(html, /Corsi, 1972; Kessels e\.a\., 2000\); achterstevoren naar Kessels e\.a\. \(2008\)/);
  for (const text of [app, html, read('public/js/klassiek/lichtspoor.js'), read('public/css/lichtspoor.css')]) {
    assert.doesNotMatch(text, /\bIQ\b|brein|hersen|brain|geheugentraining|train je/i);
  }
  // the free level is the first: Makkelijk
  assert.equal(L.LICHT_LEVELS[0], 'makkelijk');
});
