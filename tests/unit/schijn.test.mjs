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
  SCHIJN_LEVELS, MODES, FAMILIES, SLIDE_FAMILIES, OPTIONS, SERIES, W, H, DIFF, AGAINST, SLIDE_STOPS,
  makeSeries, makeItem, scene, points, fanAngle, settingOf, offsetAt, isRight, greyOf,
} from '../../public/js/klassiek/schijn.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { HOWTO } from '../../public/js/klassiek/howto.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const N = 1500;
const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('schijn: levels, modes, the flag on previews only, the page and its styles', () => {
  assert.deepEqual(SCHIJN_LEVELS, ['makkelijk', 'normaal', 'moeilijk']);
  assert.deepEqual(MODES, ['kies', 'schuif']);
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.schijn, 'preview');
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
  if (near(size[0], size[1], 0.025)) return 2; // the drawing rounds each end to 0.01
  return size[0] > size[1] ? 0 : 1;
}

for (const level of SCHIJN_LEVELS) {
  test(`schijn ${level}: every 'kies' item has exactly one right answer, and the drawing has that difference`, () => {
    const { min, max } = DIFF[level];
    const count = { equal: 0, all: 0, against: 0, unequal: 0 };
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
        count.unequal += 1;
        if (family === 'cw') {
          // a fanned wall: its rows grow by at least the threshold across the wall, and the lines visibly part
          assert.ok(Math.abs(it.diff) >= min * 2.2 - 1e-9 && Math.abs(it.diff) <= max * 2.2 + 1e-9, `cw ${it.diff}`);
          assert.ok(fanAngle(sc) >= 0.9, `cw angle ${fanAngle(sc)}`);
          continue;
        }
        assert.ok(Math.abs(it.diff) >= min - 1e-9 && Math.abs(it.diff) <= max + 0.006, `${family} ${level} ${it.diff}`);
        if (family === 'co') {
          // greys: at least two levels apart on the screen
          const g = sc.measure.greys;
          assert.ok(Math.abs(g[0] - g[1]) >= 2, `co greys ${g}`);
        } else {
          const m = sc.measure;
          const measured = m.a > m.b ? m.a / m.b - 1 : -(m.b / m.a - 1);
          assert.ok(near(measured, it.diff, 0.002), `${family} measured ${measured} vs ${it.diff}`);
        }
        // the context: on 'against' items the part that looks bigger is the smaller one
        const looksBig = family === 'ml' ? (it.p.outTop ? 0 : 1) : family === 'po' ? 0 : family === 'eb' ? it.p.smallRing : it.p.darkSide;
        if (it.answer !== looksBig) count.against += 1;
      }
    }
    const share = count.equal / count.all;
    assert.ok(share > 0.28 && share < 0.42, `equal share ${share}`);
    const against = count.against / (count.unequal - count.unequal / 5); // the café wall has no 'against'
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

test('schijn: the reveal puts the two parts where the eye can compare them', () => {
  for (let n = 0; n < 300; n++) {
    for (const family of ['ml', 'po']) {
      const sc = scene(makeItem(`r${n}`, 'normaal', 'kies', family));
      // the shafts: left ends one above the other, 26 apart
      assert.ok(near(sc.measure.revealA[0], sc.measure.revealB[0], 0.02), `${family} left ends`);
      const [t0, t1] = sc.targets;
      assert.ok(near(t0.prims[0].y1 + t0.move[1] + 26, t1.prims[0].y1 + t1.move[1], 0.02));
      assert.equal(sc.rulers.length, 2);
    }
    const eb = scene(makeItem(`r${n}`, 'normaal', 'kies', 'eb'));
    const [a, b] = eb.targets.map((t) => ({ x: t.prims[0].cx + t.move[0], y: t.prims[0].cy + t.move[1], r: t.prims[0].r }));
    assert.equal(a.y, b.y);
    assert.ok(near(b.x - b.r - (a.x + a.r), 8, 0.05), 'circles 8 apart');
    const co = scene(makeItem(`r${n}`, 'normaal', 'kies', 'co'));
    // the patches meet on the one shared grey that stays when the surrounds fade
    const [p, q] = co.targets.map((t) => ({ x: t.prims[0].x + t.move[0], w: t.prims[0].w }));
    assert.ok(near(p.x + p.w, q.x, 0.02));
    assert.equal(co.stage.length, 1);
    assert.equal(co.stage[0].fill, `#${greyOf(50).toString(16).padStart(2, '0').repeat(3)}`);
    assert.equal(co.ctx.length, 2);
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
      assert.ok(Math.abs(it.start - it.zero) >= 20 && it.start >= 0 && it.start <= SLIDE_STOPS);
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
