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
// one set of series per level, made once and shared by the tests below (making them is the slow part)
const made = new Map();
const seriesOf = (level) => {
  if (!made.has(level)) made.set(level, Array.from({ length: N }, (_, s) => D.makeSeries(`t${s}`, level)));
  return made.get(level);
};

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
      // no turn of its own: only the identity maps it onto itself, so no pose has a look-alike nearer by
      assert.equal(D.symmetries(cubes).length, 1);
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
    for (const [s, series] of seriesOf(level).entries()) {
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
        // the shown orientations are proper rotations, the start the turn of the end pose
        for (const m of [it.base, it.start, it.turn, it.end]) assert.ok(isRotation(m));
        const st = D.mul(it.turn, it.end);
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
    for (const series of seriesOf(level)) {
      for (const it of series) {
        assert.ok(it.angle >= sh.angle[0] && it.angle <= sh.angle[1], `${level}: ${it.angle}`);
        // the turn the player sees is really that big, for both answers: from the start to where the reveal ends
        assert.ok(close(D.angleBetween(it.end, it.start), it.angle, 0.01), `${level} ${it.answer}: ${D.angleBetween(it.end, it.start)} vs ${it.angle}`);
        // and about that axis: start = turn · end
        const st = D.mul(it.turn, it.end);
        assert.ok(st.every((r, i) => r.every((v, j) => close(v, it.start[i][j], 1e-9))));
        if (level === 'makkelijk') {
          // upright only, for "same" and "mirror" alike: the turn keeps the world's upright axis where it is
          assert.deepEqual(it.axis, [0, 1, 0]);
          const up = D.apply(D.mul(it.start, D.transpose(it.end)), [0, 1, 0]);
          assert.ok(close(up[1], 1, 1e-9), `${it.answer}: up becomes ${up}`);
        }
        if (level === 'normaal') assert.ok([[0, 1, 0], D.VIEW[0], D.VIEW[2]].some((a) => a === it.axis || JSON.stringify(a) === JSON.stringify(it.axis)));
        if (level === 'moeilijk' && Math.abs(it.axis[1]) < 0.9) offAxis += 1;
      }
    }
    if (level === 'moeilijk') assert.ok(offAxis > 200, `moeilijk: ${offAxis} turns about a slanted axis`);
  }
});

test('draaiblok: both figures read clearly (no arm pointing at the viewer, every cube showing); the reveal ends right', () => {
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (const [s, series] of seriesOf(level).slice(0, 40).entries()) {
      for (const it of series) {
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
        assert.ok(isRotation(it.end));
      }
    }
  }
});

test('draaiblok: no shortcuts: a mirror image is never a plain flip of the picture; no figure twice in a series', () => {
  const flipY = (it) => D.mul(D.SCREEN_FLIP_Y, D.mul(it.base, D.MIRROR));
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (const [s, series] of seriesOf(level).entries()) {
      const shapes = new Set();
      for (const it of series) {
        // the right figure starts at least MIN_TURN from every pose that would give the answer at a glance
        assert.ok(D.angleBetween(it.start, it.end) >= D.MIN_TURN - 1e-6);
        if (it.answer === 'mirror') {
          assert.ok(D.angleBetween(it.start, flipY(it)) >= D.MIN_TURN - 1e-6, `${level} ${s}: close to a top-bottom flip`);
          // nor near a front-back flip (the very same outline, seen from behind)
          const flipZ = D.mul(D.SCREEN_FLIP_Z, D.mul(it.base, D.MIRROR));
          assert.ok(isRotation(flipZ));
          assert.ok(D.angleBetween(it.start, flipZ) >= D.MIN_TURN - 1e-6, `${level} ${s}: close to a front-back flip`);
          // a top-bottom flip is a proper pose of the mirror image: a real check, not an empty one
          assert.ok(isRotation(flipY(it)));
        }
        const c = [D.canon(it.cubes), D.canon(D.mirrored(it.cubes))].sort().join('|');
        assert.ok(!shapes.has(c), `${level} ${s}: a figure twice`);
        shapes.add(c);
      }
    }
  }
});

test('draaiblok: the answer is not given away by the turn: per axis and per 20° the mirror share stays near half', () => {
  const bins = new Map();
  let mirror = 0;
  let all = 0;
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (const series of seriesOf(level)) {
      for (const it of series) {
        const ax = level === 'moeilijk' ? 'any' : level === 'makkelijk' ? 'upright' : [[0, 1, 0], D.VIEW[0], D.VIEW[2]].findIndex((a) => JSON.stringify(a) === JSON.stringify(it.axis));
        const k = `${level} ${ax} ${Math.floor(it.angle / 20) * 20}`;
        const b = bins.get(k) ?? { m: 0, n: 0 };
        b.n += 1;
        if (it.answer === 'mirror') { b.m += 1; mirror += 1; }
        all += 1;
        bins.set(k, b);
      }
    }
  }
  // within 35–65%, or within three standard deviations of a fair coin where a bin is small (before the fix the
  // line-of-sight turns of 140° and more were 207 "same" against 4 "mirror")
  for (const [k, b] of bins) {
    if (b.n < 20) continue;
    const off = Math.max(0.15, 3 * Math.sqrt(0.25 / b.n));
    assert.ok(Math.abs(b.m / b.n - 0.5) <= off, `${k}: ${b.m} of ${b.n} mirrored`);
  }
  assert.ok(mirror / all > 0.42 && mirror / all < 0.58, `${mirror} of ${all}`);
});

test('draaiblok: the turns cover the level: Makkelijk 40–140° with small and big turns, Normaal each main axis a fair share', () => {
  const mk = seriesOf('makkelijk').flat().map((it) => it.angle);
  const share = (f) => mk.filter(f).length / mk.length;
  assert.ok(share((a) => a < 60) >= 0.1, `Makkelijk below 60°: ${share((a) => a < 60)}`);
  assert.ok(share((a) => a > 120) >= 0.1, `Makkelijk above 120°: ${share((a) => a > 120)}`);
  const nm = seriesOf('normaal').flat();
  for (const [name, axis] of [['upright', [0, 1, 0]], ['across', D.VIEW[0]], ['line of sight', D.VIEW[2]]]) {
    const n = nm.filter((it) => JSON.stringify(it.axis) === JSON.stringify(axis)).length / nm.length;
    assert.ok(n >= 0.25 && n <= 0.42, `Normaal ${name}: ${n}`);
  }
  // the one check on a turn alone (a mirror image never starts near a top-bottom flip) holds for every item
  for (const level of D.DRAAIBLOK_LEVELS) for (const it of seriesOf(level).flat()) assert.ok(D.flipDistance(it.turn) >= D.MIN_TURN);
});

test('draaiblok: a cube\'s visible sides stay clearly apart in tone in every pose shown (no Necker flip)', () => {
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (const it of seriesOf(level).flat()) {
      for (const p of [it.base, it.start, it.end]) assert.ok(D.toneSpread(p, it.light) >= D.MIN_SPREAD, `${level}: ${D.toneSpread(p, it.light)}`);
      // the page draws with that light: the faces' tones are the ones measured
      const tones = new Set(D.project(it.cubes, it.base, D.VIEW, it.light).map((f) => D.tone(f.light)));
      assert.ok(tones.size >= 2);
    }
  }
  // the light shines from above and in front
  for (const l of D.LIGHTS) { assert.ok(l[1] > 0.4 && l[2] > 0); assert.ok(Math.abs(Math.hypot(...l) - 1) < 1e-9); }
});

test('draaiblok: the reveal takes the shortest turn: it turns by the stated angle and never further', () => {
  for (const level of D.DRAAIBLOK_LEVELS) {
    for (const series of seriesOf(level).slice(0, 20)) {
      for (const it of series) {
        // the figure has no symmetry, so its pose has no look-alike: the turn to make is angleBetween itself
        assert.equal(D.symmetries(it.cubes).length, 1);
        let walked = 0;
        let prev = it.start;
        for (let k = 1; k <= 20; k++) {
          const q = D.slerp(it.start, it.end, k / 20);
          walked += D.angleBetween(prev, q);
          prev = q;
        }
        assert.ok(Math.abs(walked - it.angle) < 0.05, `${level}: walked ${walked} for ${it.angle}`);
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

// the figures' marks (WCAG 1.4.11): every edge at least 3:1 against every face tone and against the stage behind the
// figure, in light and in dark (the face tones are mixes of the game's colour, draaiblok.css)
test('draaiblok: edges at least 3:1 against every face and the stage, light and dark', () => {
  const z = read('public/css/zirabo.css');
  const css = read('public/css/draaiblok.css');
  const tok = (block) => Object.fromEntries([...block.matchAll(/--(z-[a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2].toLowerCase()]));
  const light = tok(z.slice(z.indexOf(':root {'), z.indexOf('@media (prefers-color-scheme: dark)')));
  const dark = { ...light, ...tok(z.slice(z.indexOf(':root[data-theme="dark"]'), z.indexOf('[data-game]'))) };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (c) => { const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const value = (set, expr) => {
    const v = expr.trim();
    const mix = /^color-mix\(in srgb, var\(--([\w-]+)\) (\d+)%, var\(--([\w-]+)\)\)$/.exec(v);
    const name = (n) => (n === 'accent' ? 'z-spin' : n === 'accent-ink' ? 'z-spin-ink' : n);
    if (mix) { const a = rgb(set[name(mix[1])]); const b = rgb(set[name(mix[3])]); const w = Number(mix[2]) / 100; return a.map((x, i) => Math.round(x * w + b[i] * (1 - w))); }
    const plain = /^var\(--([\w-]+)\)$/.exec(v);
    return rgb(set[name(plain[1])]);
  };
  const vars = (rule) => Object.fromEntries([...rule.matchAll(/--(db-[a-z]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));
  const lightVars = vars(/\n\.db-svg \{ (--db-hi[^}]*)\}/.exec(css)[1]);
  const darkVars = vars(/:root\[data-theme="dark"\] \.db-svg \{ ([^}]*)\}/.exec(css)[1]);
  assert.deepEqual(vars(/:root:not\(\[data-theme="light"\]\) \.db-svg \{ ([^}]*)\}/.exec(css)[1]), darkVars, 'the system dark and the chosen dark agree');
  for (const [name, set, v] of [['light', light, lightVars], ['dark', dark, darkVars]]) {
    const edge = value(set, v['db-edge']);
    for (const face of ['db-hi', 'db-lo']) {
      const r = ratio(edge, value(set, v[face]));
      assert.ok(r >= 3, `${name}: edge on ${face} ${r.toFixed(2)}:1`);
    }
    const stage = rgb(set['z-bg']);
    assert.ok(ratio(edge, stage) >= 3, `${name}: edge on the stage ${ratio(edge, stage).toFixed(2)}:1`);
    // the lit and the dark side of a cube tell apart
    assert.ok(ratio(value(set, v['db-hi']), value(set, v['db-lo'])) >= 1.6, `${name}: hi and lo too alike`);
  }
  assert.match(css, /\.db-svg \{[^}]*background: var\(--z-bg\)/);
});
