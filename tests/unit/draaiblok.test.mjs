// Draaiblok (public/js/klassiek/draaiblok.js): our own figures of blocks, always chiral, truly 3D, a chain
// without loops; the right figure is the left one turned, or its mirror image turned, never both, so every
// item has exactly one right answer; the turns per level; every figure readable in both views; the same seed
// the same series.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as D from '../../public/js/klassiek/draaiblok.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;
const isRotation = (m) => close(D.det(m), 1, 1e-9) && D.mul(m, D.transpose(m)).every((r, i) => r.every((v, j) => close(v, i === j ? 1 : 0, 1e-9)));
const N = Number(process.env.DRAAIBLOK_N) || 100; // series per level (6 items each)

test('draaiblok: the 24 rotations of the cube are proper, different, and a group; the mirror is improper', () => {
  assert.equal(D.ROTATIONS.length, 24);
  assert.equal(new Set(D.ROTATIONS.map((m) => JSON.stringify(m))).size, 24);
  for (const a of D.ROTATIONS) {
    assert.ok(isRotation(a));
    for (const b of D.ROTATIONS) assert.ok(D.ROTATIONS.some((c) => JSON.stringify(c) === JSON.stringify(D.mul(a, b))));
  }
  assert.equal(D.det(D.MIRROR), -1);
  assert.ok(isRotation(D.VIEW));
  assert.equal(Math.round(D.det(D.SCREEN_MIRROR)), -1);
});

test('draaiblok: figures are chains of cubes in straight arms, without loops, in all three directions, and chiral', () => {
  for (const level of D.DRAAIBLOK_LEVELS) {
    const sh = D.SHAPE[level];
    const rng = makeRng(`fig-${level}`);
    const seen = new Set();
    for (let i = 0; i < 600; i++) {
      const { cubes, dirs, lens } = D.makeFigure(rng, level);
      assert.ok(cubes.length >= sh.cubes[0] && cubes.length <= sh.cubes[1], `${level}: ${cubes.length} cubes`);
      assert.equal(dirs.length, sh.arms);
      assert.ok(lens.every((l) => l >= 1 && l <= 4) && lens[0] >= 2 && lens.at(-1) >= 2);
      // each bend a right angle
      for (let k = 1; k < dirs.length; k++) assert.equal(dirs[k][0] * dirs[k - 1][0] + dirs[k][1] * dirs[k - 1][1] + dirs[k][2] * dirs[k - 1][2], 0);
      // connected: each cube one step from the one before
      for (let k = 1; k < cubes.length; k++) assert.equal(cubes[k].reduce((a, v, j) => a + Math.abs(v - cubes[k - 1][j]), 0), 1);
      assert.ok(D.selfAvoiding(cubes));
      assert.equal(D.axesUsed(cubes).size, 3, 'not flat');
      assert.ok(D.isChiral(cubes));
      // chiral checked by brute force too: no rotation of the 24 maps it onto its mirror image (up to a shift)
      const norm = (pts) => { const m = [0, 1, 2].map((j) => Math.min(...pts.map((p) => p[j]))); return pts.map((p) => p.map((v, j) => v - m[j]).join(',')).sort().join(';'); };
      const mir = norm(D.mirrored(cubes));
      assert.ok(D.ROTATIONS.every((r) => norm(cubes.map((c) => D.apply(r, c))) !== mir));
      seen.add(D.canon(cubes));
    }
    assert.ok(seen.size > 30, `${level}: only ${seen.size} different figures`);
  }
});

test('draaiblok: every item has exactly one right answer, from the figures themselves', () => {
  const counts = { same: 0, mirror: 0 };
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (let s = 0; s < N; s++) {
      const series = D.makeSeries(`t${s}`, level);
      assert.equal(series.length, D.SERIES);
      const same = series.filter((it) => it.answer === 'same').length;
      assert.ok(same >= 2 && same <= D.SERIES - 2, `series ${s}: ${same} same`);
      for (const it of series) {
        counts[it.answer] += 1;
        const isSame = D.canon(it.right) === D.canon(it.cubes);
        const isMirror = D.canon(it.right) === D.canon(D.mirrored(it.cubes));
        assert.ok(isSame !== isMirror, 'exactly one of same and mirror');
        assert.equal(it.answer, isSame ? 'same' : 'mirror');
        assert.ok(D.isRight(it, it.answer));
        assert.ok(!D.isRight(it, it.answer === 'same' ? 'mirror' : 'same'));
        // the shown orientations are proper rotations, the start the turn of the base
        for (const m of [it.base, it.start, it.turn, it.end]) assert.ok(isRotation(m));
        const st = D.mul(it.turn, it.base);
        assert.ok(st.every((r, i) => r.every((v, j) => close(v, it.start[i][j], 1e-9))));
      }
    }
  }
  assert.ok(counts.same > 0.4 * (counts.same + counts.mirror) && counts.mirror > 0.4 * (counts.same + counts.mirror), JSON.stringify(counts));
});

test('draaiblok: the turn per level: upright only and 40–140° (makkelijk), a main axis (normaal), any axis (moeilijk)', () => {
  for (const level of D.DRAAIBLOK_LEVELS) {
    const sh = D.SHAPE[level];
    let offAxis = 0;
    for (let s = 0; s < 60; s++) {
      for (const it of D.makeSeries(`a${s}`, level)) {
        assert.ok(it.angle >= sh.angle[0] && it.angle <= sh.angle[1], `${level}: ${it.angle}`);
        // the turn is really that big (the angle between start and base)
        assert.ok(close(D.angleBetween(it.base, it.start), it.angle, 0.01), `${level}: ${D.angleBetween(it.base, it.start)} vs ${it.angle}`);
        if (level === 'makkelijk') assert.deepEqual(it.axis, [0, 1, 0]);
        if (level === 'normaal') assert.ok([[0, 1, 0], D.VIEW[0], D.VIEW[2]].some((a) => a === it.axis || JSON.stringify(a) === JSON.stringify(it.axis)));
        if (level === 'moeilijk' && Math.abs(it.axis[1]) < 0.9) offAxis += 1;
      }
    }
    if (level === 'moeilijk') assert.ok(offAxis > 120, `moeilijk: ${offAxis} turns about a slanted axis`);
  }
});

test('draaiblok: both figures read clearly (no arm pointing at the viewer, every cube showing); the reveal ends right', () => {
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (let s = 0; s < 40; s++) {
      for (const it of D.makeSeries(`v${s}`, level)) {
        assert.ok(D.readable(it.cubes, it.base));
        assert.ok(D.readable(it.right, it.start));
        // the faces are drawn far to near
        const f = D.project(it.right, it.start);
        for (let k = 1; k < f.length; k++) assert.ok(f[k].z >= f[k - 1].z);
        // after the reveal: "same" lies exactly on the example; "mirror" is the example mirrored in the picture
        const left = D.project(it.cubes, it.base).map((x) => x.pts);
        const right = D.project(it.right, it.end).map((x) => x.pts);
        const key = (polys, flip) => polys.map((p) => p.map(([x, y]) => `${Math.round((flip ? -x : x) * 1e3) + 0},${Math.round(y * 1e3) + 0}`).sort().join(' ')).sort().join('|');
        assert.equal(key(right, it.answer === 'mirror'), key(left, false), `${level} ${s} ${it.index} ${it.answer}`);
        // one above the other: mirrored top to bottom
        const keyY = (polys, flip) => polys.map((p) => p.map(([x, y]) => `${Math.round(x * 1e3) + 0},${Math.round((flip ? -y : y) * 1e3) + 0}`).sort().join(' ')).sort().join('|');
        const below = D.project(it.right, D.endPose(it, true)).map((x) => x.pts);
        assert.equal(keyY(below, it.answer === 'mirror'), keyY(left, false));
        assert.ok(isRotation(D.endPose(it, true)));
      }
    }
  }
});

test('draaiblok: the same seed gives the same series; another seed another', () => {
  const a = JSON.stringify(D.makeSeries('same1', 'normaal'));
  assert.equal(a, JSON.stringify(D.makeSeries('same1', 'normaal')));
  assert.notEqual(a, JSON.stringify(D.makeSeries('same2', 'normaal')));
});

test('draaiblok: slerp turns along the shortest arc and ends on its target', () => {
  const a = D.axisAngle([0, 1, 0], 10);
  const b = D.axisAngle([1, 1, 0], 150);
  for (const t of [0, 0.25, 0.5, 1]) assert.ok(isRotation(D.slerp(a, b, t)));
  assert.ok(D.angleBetween(D.slerp(a, b, 1), b) < 1e-3);
  assert.ok(Math.abs(D.angleBetween(a, D.slerp(a, b, 0.5)) - D.angleBetween(a, b) / 2) < 1e-3);
});

test('draaiblok: the page: its flag, levels, no clock by default, local progress only, no claims about the brain', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.ok(['preview', 'on'].includes(cfg.platform.flags.draaiblok));
  const app = read('public/js/klassiek/draaiblok-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: DRAAIBLOK_LEVELS, defaultLevel: 'makkelijk', flag: 'draaiblok', archive: false \}\)/);
  assert.match(app, /clockSwitch\(GAME/);
  assert.match(app, /reducedMotion\(\)/);
  assert.doesNotMatch(app, /fetch\(|sendBeacon|XMLHttpRequest/);
  const html = read('public/klassiek/draaiblok/index.html');
  assert.match(html, /<span class="kl-timer" id="timer" role="timer" aria-label="Tijd" hidden>/);
  assert.match(html, /<link rel="stylesheet" href="\/css\/kiss\.css">\n {2}<link rel="stylesheet" href="\/css\/draaiblok\.css">/);
  for (const text of [app, html, read('public/js/klassiek/draaiblok.js')]) assert.doesNotMatch(text, /\bIQ\b|brein|hersen|brain/i);
});
