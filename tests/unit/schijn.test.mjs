// Schijn (public/js/klassiek/schijn.js; flag 'schijn', Mark, mail 29 Dec 2026): five classic illusions from our
// own generator. Every 'kies' item has exactly one right answer by construction: the true difference is exactly
// zero or at least the level's threshold, and the drawing really has that difference (measured from the figure
// itself, not taken from the generator's word). Everything stays inside the drawing before and after the
// reveal, the reveal puts the two parts where the eye can compare them, a series covers the families, the same
// seed gives the same series, and the slider's equal point is never in the same place. No claims beyond the
// puzzle in any text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SCHIJN_LEVELS, MODES, FAMILIES, SLIDE_FAMILIES, OPTIONS, SERIES, W, H, DIFF, AGAINST, SLIDE_STOPS, CW_ANGLE, SHARED_L,
  makeSeries, makeItem, scene, points, band, fanAngle, settingOf, offsetAt, isRight, greyOf,
} from '../../public/js/klassiek/schijn.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const N = 1500;
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('schijn: levels, modes, the flag (on since 29 Dec 2026), the page and its styles', () => {
  assert.deepEqual(SCHIJN_LEVELS, ['makkelijk', 'normaal', 'moeilijk']);
  assert.deepEqual(MODES, ['kies', 'schuif']);
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.schijn, 'on'); // Mark, mail 29 Dec 2026 18:29 CET: 'Please live asap and stores'
  const html = read('public/klassiek/schijn/index.html');
  assert.match(html, /<link rel="stylesheet" href="\/css\/kiss\.css">\n {2}<link rel="stylesheet" href="\/css\/schijn\.css">/);
  assert.match(html, /<span class="kl-timer" id="timer" role="timer" aria-label="Tijd" hidden>/);
  assert.match(html, /id="clockBtn" data-icon="clock" aria-pressed="false">Klok</);
  assert.ok(HOWTO.schijn.nl.length && HOWTO.schijn.en.length);
  const app = read('public/js/klassiek/schijn-app.js');
  assert.match(app, /startPage\(\{ game: GAME, levels: SCHIJN_LEVELS, defaultLevel: 'makkelijk', flag: 'schijn', archive: false \}\)/);
  assert.match(app, /clockSwitch\(GAME, \$\('clockBtn'\), \$\('timer'\)\)/);
});

/** The measured truth of a drawn 'kies' item: which option the figure itself makes right. */
function measuredAnswer(it) {
  const sc = scene(it);
  const m = sc.measure;
  if (it.family === 'cw') return fanAngle(sc) === 0 ? 0 : 1;
  if (it.family === 'co') {
    // the drawn greys: equal, or the lighter one in its own drawn colour
    const g = sc.targets.map((t) => parseInt(t.prims[0].fill.slice(1, 3), 16));
    if (g[0] === g[1]) return 2;
    return g[0] > g[1] ? 0 : 1;
  }
  // lengths (ml, po) and radii (eb), measured from the primitives
  const size = sc.targets.map((t) => {
    const p = t.prims[0];
    return p.k === 'line' ? Math.hypot(p.x2 - p.x1, p.y2 - p.y1) : p.r;
  });
  if (near(size[0], size[1], 1e-6)) return 2;
  return size[0] > size[1] ? 0 : 1;
}

for (const level of SCHIJN_LEVELS) {
  test(`schijn ${level}: every 'kies' item has exactly one right answer, and the drawing has that difference`, () => {
    const count = { equal: 0, all: 0, against: 0, directional: 0 };
    for (let n = 0; n < N; n++) {
      for (const family of FAMILIES) {
        const it = makeItem(`t${n}`, level, 'kies', family);
        count.all += 1;
        assert.ok(Number.isInteger(it.answer) && it.answer >= 0 && it.answer < OPTIONS[family].length, `${family} ${n}`);
        // one right answer: only the answer is right
        assert.equal(OPTIONS[family].filter((_, i) => isRight(it, i)).length, 1);
        assert.equal(measuredAnswer(it), it.answer, `${family} t${n}: the drawing says otherwise`);
        const sc = scene(it);
        if (it.diff === 0) { count.equal += 1; continue; }
        if (family === 'cw') {
          // a tilted wall: the steepest drawn mortar line has the stated angle, within the level's band
          const a = CW_ANGLE[level];
          assert.ok(Math.abs(it.diff) >= a.min - 1e-9 && Math.abs(it.diff) <= a.max + 1e-9, `cw ${it.diff}`);
          assert.ok(near(fanAngle(sc), Math.abs(it.diff), 0.02), `cw drawn ${fanAngle(sc)} vs ${it.diff}`);
          continue;
        }
        count.directional += 1;
        const b = band(level, family);
        assert.ok(Math.abs(it.diff) >= b.min - 1e-9 && Math.abs(it.diff) <= b.max + 0.006, `${family} ${level} ${it.diff}`);
        if (family === 'co') {
          // greys: at least two levels apart on the screen
          const g = sc.measure.greys;
          assert.ok(Math.abs(g[0] - g[1]) >= 2, `co greys ${g}`);
        } else {
          const m = sc.measure;
          const measured = m.a > m.b ? m.a / m.b - 1 : -(m.b / m.a - 1);
          assert.ok(near(measured, it.diff, 1e-9), `${family} measured ${measured} vs ${it.diff}`);
        }
        // the context: on 'against' items the part that looks bigger is the smaller one
        const looksBig = family === 'ml' ? (it.p.outTop ? 0 : 1) : family === 'po' ? 0 : family === 'eb' ? it.p.smallRing : it.p.darkSide;
        if (it.answer !== looksBig) count.against += 1;
      }
    }
    const share = count.equal / count.all;
    assert.ok(share > 0.28 && share < 0.42, `equal share ${share}`);
    const against = count.against / count.directional; // the café wall has no 'against'
    assert.ok(Math.abs(against - AGAINST[level]) < 0.06, `against ${against} vs ${AGAINST[level]}`);
  });
}

test('schijn: everything inside the drawing, before and after the reveal, at every slider stop', () => {
  const inside = (pts, what) => {
    for (const [x, y] of pts) assert.ok(x >= -0.01 && x <= W + 0.01 && y >= -0.01 && y <= H + 0.01, `${what}: ${x},${y}`);
  };
  for (const level of SCHIJN_LEVELS) {
    for (let n = 0; n < 400; n++) {
      for (const family of FAMILIES) {
        const it = makeItem(`b${n}`, level, 'kies', family);
        inside(points(scene(it)), `${level} ${family} b${n}`);
        inside(points(scene(it), true), `${level} ${family} b${n} revealed`);
      }
      for (const family of SLIDE_FAMILIES) {
        const it = makeItem(`b${n}`, level, 'schuif', family);
        for (const stop of [0, it.start, it.zero, SLIDE_STOPS]) {
          inside(points(scene(it, stop)), `${level} ${family} schuif ${stop}`);
          inside(points(scene(it, stop), true), `${level} ${family} schuif ${stop} revealed`);
        }
      }
    }
  }
});

test('schijn: the café wall\'s outline never gives the answer away: level top and bottom, a rectangle', () => {
  for (const level of SCHIJN_LEVELS) {
    for (let n = 0; n < 400; n++) {
      const sc = scene(makeItem(`w${n}`, level, 'kies', 'cw'));
      const first = sc.rulers[0];
      const last = sc.rulers.at(-1);
      assert.equal(first.y1, first.y2);
      assert.equal(last.y1, last.y2);
      const ys = sc.stage[0].pts.map((q) => q[1]);
      assert.equal(ys[0], ys[1]);
      assert.equal(ys[2], ys[3]);
      // every brick lies between two neighbouring mortar lines, half the mortar's width off each
      const yOn = (l, x) => l.y1 + ((x - l.x1) / (l.x2 - l.x1)) * (l.y2 - l.y1);
      for (const brick of sc.ctx) {
        const [tl, tr, br, bl] = brick.pts;
        const j = sc.rulers.findIndex((l) => near(tl[1], yOn(l, tl[0]) + 1.2, 0.03));
        assert.ok(j >= 0 && j < sc.rulers.length - 1, `${level} w${n}: a brick off every line`);
        assert.ok(near(tr[1], yOn(sc.rulers[j], tr[0]) + 1.2, 0.03));
        assert.ok(near(br[1], yOn(sc.rulers[j + 1], br[0]) - 1.2, 0.03));
        assert.ok(near(bl[1], yOn(sc.rulers[j + 1], bl[0]) - 1.2, 0.03));
      }
      // rows never collapse: every pair of neighbouring lines at least 20 units apart at both ends
      for (let j = 1; j < sc.rulers.length; j++) {
        assert.ok(sc.rulers[j].y1 - sc.rulers[j - 1].y1 >= 20 && sc.rulers[j].y2 - sc.rulers[j - 1].y2 >= 20);
      }
    }
  }
});

test('schijn: Ebbinghaus circles never overlap, at any slider stop; Ponzo bars keep clear of the rails', () => {
  for (const level of SCHIJN_LEVELS) {
    for (let n = 0; n < 300; n++) {
      const its = [makeItem(`e${n}`, level, 'kies', 'eb')];
      const sl = makeItem(`e${n}`, level, 'schuif', 'eb');
      for (const stop of [0, 30, sl.zero, 90, SLIDE_STOPS]) its.push({ ...sl, stopAt: stop });
      for (const it of its) {
        const sc = scene(it, it.stopAt);
        const all = [...sc.ctx, ...sc.targets.map((t) => t.prims[0])];
        for (let a = 0; a < all.length; a++) {
          for (let b = a + 1; b < all.length; b++) {
            const d = Math.hypot(all[a].cx - all[b].cx, all[a].cy - all[b].cy);
            assert.ok(d >= all[a].r + all[b].r + 1, `${level} e${n}: circles touch (${d} < ${all[a].r + all[b].r})`);
          }
        }
      }
      for (const mode of ['kies', 'schuif']) {
        const it = makeItem(`p${n}`, level, mode, 'po');
        for (const stop of mode === 'kies' ? [undefined] : [0, SLIDE_STOPS]) {
          const sc = scene(it, stop);
          const railX = (rail, y) => rail.x1 + ((y - rail.y1) / (rail.y2 - rail.y1)) * (rail.x2 - rail.x1);
          for (const t of sc.targets) {
            const b = t.prims[0];
            // half a rail's width (1.6) plus 4 units of air
            assert.ok(b.x1 - railX(sc.ctx[0], b.y1) >= 5.6 && railX(sc.ctx[1], b.y1) - b.x2 >= 5.6, `${level} ${mode} p${n}: a bar touches a rail`);
          }
        }
      }
    }
  }
});

test('schijn: the reveal puts the two parts where the eye can compare them, at every level and slider extreme', () => {
  const cases = [];
  for (let n = 0; n < 120; n++) {
    for (const level of SCHIJN_LEVELS) {
      cases.push({ level, mode: 'kies', n });
      for (const stop of [0, SLIDE_STOPS]) cases.push({ level, mode: 'schuif', n, stop });
    }
  }
  for (const { level, mode, n, stop } of cases) {
    const it = (family) => makeItem(`r${n}`, level, mode, family);
    for (const family of ['ml', 'po']) {
      const sc = scene(it(family), stop);
      // the shafts: left ends one above the other, 26 apart
      assert.ok(near(sc.measure.revealA[0], sc.measure.revealB[0], 0.02), `${family} left ends`);
      const [t0, t1] = sc.targets;
      assert.ok(near(t0.prims[0].y1 + t0.move[1] + 26, t1.prims[0].y1 + t1.move[1], 0.02));
      assert.equal(sc.rulers.length, 2);
    }
    const eb = scene(it('eb'), stop);
    const [a, b] = eb.targets.map((t) => ({ x: t.prims[0].cx + t.move[0], y: t.prims[0].cy + t.move[1], r: t.prims[0].r }));
    assert.equal(a.y, b.y);
    assert.ok(near(b.x - b.r - (a.x + a.r), 8, 0.05), 'circles 8 apart');
    const co = scene(it('co'), stop);
    // the patches meet on the one shared grey that stays when the surrounds fade
    const [p, q] = co.targets.map((t) => ({ x: t.prims[0].x + t.move[0], w: t.prims[0].w }));
    assert.ok(near(p.x + p.w, q.x, 0.02));
    assert.equal(co.stage.length, 1);
    assert.equal(co.stage[0].fill, `#${greyOf(SHARED_L).toString(16).padStart(2, '0').repeat(3)}`);
    assert.equal(co.ctx.length, 2);
    // the shared grey is far from every 'kies' patch, and a frame holds the two together
    if (mode === 'kies') for (const L of it('co').p.L) assert.ok(L - SHARED_L >= 15, `patch L* ${L}`);
    assert.equal(co.rulers[0].c, 'frame');
  }
});

test('schijn: a series of six covers the families, never the same one twice in a row; the same seed the same series', () => {
  for (const level of SCHIJN_LEVELS) {
    for (let n = 0; n < 300; n++) {
      for (const mode of MODES) {
        const s = makeSeries(`s${n}`, level, mode);
        assert.equal(s.length, SERIES);
        const fams = mode === 'kies' ? FAMILIES : SLIDE_FAMILIES;
        for (const f of fams) assert.ok(s.some((it) => it.family === f), `${mode} lacks ${f}`);
        for (let i = 1; i < s.length; i++) assert.notEqual(s[i].family, s[i - 1].family);
        assert.deepEqual(makeSeries(`s${n}`, level, mode), s);
        if (mode === 'schuif') assert.ok(s.every((it) => it.family !== 'cw' && it.diff === 0));
      }
    }
  }
  assert.notDeepEqual(makeSeries('a1', 'normaal', 'kies'), makeSeries('a2', 'normaal', 'kies'));
});

test('schijn schuif: the equal point is somewhere else each time, the slider starts away from it, and at that stop the parts are equal', () => {
  const zeros = new Set();
  for (let n = 0; n < 500; n++) {
    for (const family of SLIDE_FAMILIES) {
      const it = makeItem(`z${n}`, 'makkelijk', 'schuif', family);
      zeros.add(it.zero);
      assert.ok(it.zero >= 40 && it.zero <= 80);
      // 10–20% away, an even number of stops (the −/+ buttons step by 2 and can reach exactly equal), never clamped
      const away = Math.abs(it.start - it.zero);
      assert.ok(away >= 20 && away <= 40 && away % 2 === 0 && it.start >= 0 && it.start <= SLIDE_STOPS, `away ${away}`);
      assert.equal(settingOf(it, it.zero), 0);
      const m = scene(it, it.zero).measure;
      assert.ok(near(m.a, m.b, 1e-9), `${family}: equal at the zero stop`);
      // a stop up makes the adjusted part larger (or lighter)
      const up = scene(it, it.zero + 10).measure;
      assert.ok(up.b > up.a);
      assert.ok(near(offsetAt(it, it.zero + 10), 0.05));
    }
  }
  assert.ok(zeros.size > 30);
});

test('schijn: the context is subtler at the higher levels of schuif', () => {
  const fin = (level) => {
    const sc = scene(makeItem('k', level, 'schuif', 'ml'));
    const f = sc.ctx[0];
    return Math.abs(f.x2 - f.x1);
  };
  assert.ok(fin('makkelijk') > fin('normaal') && fin('normaal') > fin('moeilijk'));
});

test('schijn: the words speak of the figure and the player\'s own eyes, never of a brain, an IQ or other players', () => {
  const app = read('public/js/klassiek/schijn-app.js');
  const own = Object.entries(EN).filter(([k]) => app.includes(`'${k}'`) || read('public/klassiek/schijn/index.html').includes(k));
  assert.ok(own.length > 40);
  const bad = /\b(iq|brein|brain|hersen\w*|slim\w*|smart\w*|train\w*|intelligen\w*|beter dan|better than|top \d+|percentiel|percentile)\b/i;
  for (const [nl, en] of own) {
    assert.doesNotMatch(nl, bad, nl);
    assert.doesNotMatch(en, bad, en);
  }
  for (const l of ['nl', 'en']) for (const line of HOWTO.schijn[l]) assert.doesNotMatch(line, bad);
});
