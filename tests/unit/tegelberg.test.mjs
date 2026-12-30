// Mahjong (page and flag 'tegelberg'): layouts, the free rule, deals solvable by construction (checked here with a free
// rule of this file's own), Makkelijk that can never get stuck, Schud that always leaves a solvable pile, hints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TB_LEVELS, LAYOUTS, FACES, COPIES, places, geometry, isFree, freeTiles, freePairs, deal, reshuffle, shuffleState, solve, hint,
  validOn, validFaces, layoutById, TRIES, randomWins, layersOf,
} from '../../public/js/klassiek/tegelberg.js';
import { faceSvg } from '../../public/js/klassiek/tegelberg-faces.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

/** This file's own free rule, from the places alone: nothing overlapping one layer up, and a side with no neighbour. */
function freeHere(pl, on, i) {
  const a = pl[i];
  let left = false; let right = false;
  for (let j = 0; j < pl.length; j++) {
    if (j === i || !on[j]) continue;
    const b = pl[j];
    const ox = Math.abs(a.x - b.x) < 2; const oy = Math.abs(a.y - b.y) < 2;
    if (b.z === a.z + 1 && ox && oy) return false;
    if (b.z === a.z && oy && b.x === a.x - 2) left = true;
    if (b.z === a.z && oy && b.x === a.x + 2) right = true;
  }
  return !(left && right);
}

/** True when `order` clears the pile from `on` with `faces`, by this file's own rule. */
function clears(pl, on0, faces, order) {
  const on = on0.slice();
  for (const [a, b] of order) {
    if (a === b || !on[a] || !on[b] || faces[a] !== faces[b]) return false;
    if (!freeHere(pl, on, a) || !freeHere(pl, on, b)) return false;
    on[a] = false; on[b] = false;
  }
  return !on.some(Boolean);
}

/** Random legal play until no free pair is left; returns the state and the moves. */
function playRandom(d, rng, stopAfter = Infinity) {
  const on = d.places.map(() => true);
  const undo = [];
  let k = 0;
  for (; k < stopAfter; k++) {
    const ps = freePairs(on, d.faces, d.geo);
    if (!ps.length) break;
    const [a, b] = rng.pick(ps);
    on[a] = false; on[b] = false;
    undo.push({ p: [a, b] });
  }
  return { on, undo };
}

test('layouts: three per level, whole tiles only, every tile resting fully on tiles below, at most 8 x 8', () => {
  const ids = new Set();
  for (const lv of TB_LEVELS) {
    assert.equal(LAYOUTS[lv].length, 3, lv);
    for (const l of LAYOUTS[lv]) {
      assert.ok(!ids.has(l.id), `${l.id} twice`);
      ids.add(l.id);
      assert.equal(layoutById(l.id), l);
      assert.ok(l.nl && l.en, `${l.id}: names`);
      for (const layer of l.layers) {
        assert.equal((layer.dx ?? 0) % 2, 0, `${l.id}: dx on whole tiles`);
        assert.equal((layer.dy ?? 0) % 2, 0, `${l.id}: dy on whole tiles`);
        assert.ok(layer.rows.every((r) => /^[x.]*$/.test(r)), `${l.id}: rows`);
      }
      const pl = places(l);
      const g = geometry(pl);
      assert.equal(pl.length % 2, 0, `${l.id}: an even number of tiles`);
      assert.ok(g.w <= 16 && g.h <= 16, `${l.id}: ${g.w / 2} x ${g.h / 2}`);
      assert.ok(pl.length <= (COPIES[lv] === 2 ? 2 * FACES.length : 4 * FACES.length), `${l.id}: enough faces`);
      for (let i = 0; i < pl.length; i++) {
        for (let j = i + 1; j < pl.length; j++) {
          const overlap = pl[i].z === pl[j].z && Math.abs(pl[i].x - pl[j].x) < 2 && Math.abs(pl[i].y - pl[j].y) < 2;
          assert.ok(!overlap, `${l.id}: two tiles in one place`);
        }
        const p = pl[i];
        if (p.z === 0) continue;
        for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const held = pl.some((b) => b.z === p.z - 1 && p.x + qx >= b.x && p.x + qx < b.x + 2 && p.y + qy >= b.y && p.y + qy < b.y + 2);
          assert.ok(held, `${l.id}: a tile at ${p.x},${p.y},${p.z} hangs over nothing`);
        }
      }
    }
  }
  // no cliffs: a visible tile never has a stack two layers higher just right of it, under it or diagonally right
  // under it (each layer up is drawn up and to the left, so such a stack would cover part of its drawing)
  for (const lv of TB_LEVELS) {
    for (const l of LAYOUTS[lv]) {
      const top = new Map();
      for (const p of places(l)) top.set(`${p.x},${p.y}`, Math.max(top.get(`${p.x},${p.y}`) ?? 0, p.z + 1));
      for (const [k, hgt] of top) {
        const [x, y] = k.split(',').map(Number);
        for (const [dx, dy] of [[2, 0], [0, 2], [2, 2]]) {
          const n = top.get(`${x + dx},${y + dy}`) ?? 0;
          assert.ok(n - hgt < 2, `${l.id}: a cliff at ${x / 2},${y / 2}`);
        }
      }
    }
  }
  // the levels grow (Mark, mail 29 Dec 2026: more tiles): Makkelijk 72 (every face once), Normaal over a hundred,
  // Moeilijk the full pile of 144 (every face four times); each a multiple of four at Normaal and Moeilijk
  const size = (lv) => LAYOUTS[lv].map((l) => places(l).length);
  assert.deepEqual(size('makkelijk'), [72, 72, 72]);
  assert.ok(Math.min(...size('normaal')) >= 100 && size('normaal').every((n) => n % 4 === 0), `normaal ${size('normaal')}`);
  assert.deepEqual(size('moeilijk'), [144, 144, 144]);
  assert.ok(Math.max(...size('normaal')) < Math.min(...size('moeilijk')));
  // a height map and its layers say the same
  for (const lv of TB_LEVELS) for (const l of LAYOUTS[lv]) assert.deepEqual(l.layers, layersOf(l.heights), l.id);
});

test('the free rule: nothing on top, and the left or the right side open', () => {
  // a row of three with one tile on the middle: the ends are free, the middle is not (covered), and once the top
  // goes the middle is still shut in on both sides
  const pl = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 2, y: 0, z: 1 }];
  const g = geometry(pl);
  const on = [true, true, true, true];
  assert.deepEqual(freeTiles(on, g), [0, 2, 3]);
  on[3] = false;
  assert.equal(isFree(1, on, g), false);
  on[0] = false;
  assert.equal(isFree(1, on, g), true);
  // half a tile down still touches a side
  const pl2 = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 1, z: 0 }, { x: 4, y: 0, z: 0 }];
  assert.deepEqual(freeTiles([true, true, true], geometry(pl2)), [0, 2]);
  // half a tile up, one layer higher, still covers
  const pl3 = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }];
  assert.deepEqual(freeTiles([true, true], geometry(pl3)), [1]);
  // a removed tile blocks nothing; the module agrees with this file's rule everywhere on a real layout
  const d = deal('regel', 'moeilijk');
  const rng = makeRng('regel');
  const st = playRandom(d, rng, 20);
  for (let i = 0; i < d.places.length; i++) assert.equal(isFree(i, st.on, d.geo), st.on[i] && freeHere(d.places, st.on, i), `place ${i}`);
});

const SEEDS = { makkelijk: 3000, normaal: 1500, moeilijk: 1000 };

for (const lv of TB_LEVELS) {
  test(`${lv}: ${SEEDS[lv]} deals, each solvable by its own order (checked with this file's rule), faces ${COPIES[lv]} of a kind`, () => {
    const layouts = new Set();
    for (let s = 0; s < SEEDS[lv]; s++) {
      const d = deal(`t${s}`, lv);
      layouts.add(d.layout.id);
      assert.equal(d.faces.length, d.places.length);
      assert.ok(validFaces(d.faces, d.places.length), `${lv} t${s}: faces`);
      assert.equal(d.order.length * 2, d.places.length);
      assert.ok(clears(d.places, d.places.map(() => true), d.faces, d.order), `${lv} t${s}: its order does not clear`);
      const counts = new Map();
      for (const f of d.faces) counts.set(f, (counts.get(f) ?? 0) + 1);
      const cs = [...counts.values()];
      if (COPIES[lv] === 2) assert.ok(cs.every((c) => c === 2), `${lv} t${s}: one pair per face`);
      else assert.ok(cs.every((c) => c === 4), `${lv} t${s}: four of a face`);
      // Moeilijk is the full pile: every face, four times
      if (lv === 'moeilijk') assert.equal(counts.size, FACES.length, `moeilijk t${s}: all ${FACES.length} faces`);
    }
    assert.equal(layouts.size, LAYOUTS[lv].length, `${lv}: every layout dealt`);
  });
}

test('the same seed deals the same pile; another seed another', () => {
  const a = deal('zelfde', 'normaal');
  const b = deal('zelfde', 'normaal');
  assert.deepEqual(a.faces, b.faces);
  assert.equal(a.layout.id, b.layout.id);
  assert.notDeepEqual(deal('ander', 'normaal').faces, a.faces);
  // a kept game rebuilds only the deal that was kept: the same one
  for (let s = 0; s < 40; s++) {
    const d = deal(`kept${s}`, 'moeilijk');
    const again = deal(`kept${s}`, 'moeilijk', null, d.k);
    assert.deepEqual(again.faces, d.faces);
    assert.equal(again.k, d.k);
  }
  assert.equal(deal('x', 'moeilijk', 'krater').layout.id, 'krater');
});

test('the levels play apart: Moeilijk keeps the hardest of six deals, Normaal of two; random play wins less often', () => {
  assert.deepEqual(TRIES, { makkelijk: 1, normaal: 2, moeilijk: 6 });
  const rate = (lv) => {
    let w = 0;
    for (let s = 0; s < 60; s++) {
      const d = deal(`lv${s}`, lv);
      w += randomWins(d.faces, d.geo, `meet${s}`, 10);
    }
    return w / 600;
  };
  const normaal = rate('normaal');
  const moeilijk = rate('moeilijk');
  assert.ok(moeilijk < normaal - 0.15, `random play wins Normaal ${normaal.toFixed(2)}, Moeilijk ${moeilijk.toFixed(2)}`);
  assert.ok(moeilijk < 0.45 && normaal > 0.4, `Normaal ${normaal.toFixed(2)}, Moeilijk ${moeilijk.toFixed(2)}`);
});

test('makkelijk can never get stuck: 1500 random games, any legal move, always to an empty pile', () => {
  for (let s = 0; s < 1500; s++) {
    const d = deal(`m${s}`, 'makkelijk');
    const { on } = playRandom(d, makeRng(`mp${s}`));
    assert.ok(!on.some(Boolean), `makkelijk m${s}: stuck with ${on.filter(Boolean).length} tiles`);
  }
});

test('Schud: 600 stuck games at Normaal and Moeilijk, every shuffle leaves a pile that can be cleared (own check), only shuffled faces', () => {
  let tookBack = 0;
  let stuckGames = 0;
  for (const lv of ['normaal', 'moeilijk']) {
    for (let s = 0; stuckGames < (lv === 'normaal' ? 300 : 600); s++) {
      const d = deal(`s${s}`, lv);
      const rng = makeRng(`sp${s}`);
      const { on, undo } = playRandom(d, rng);
      if (!on.some(Boolean)) continue;
      stuckGames += 1;
      const res = shuffleState(on, d.faces, undo, d.geo, rng);
      assert.ok(res, `${lv} s${s}: no shuffle`);
      if (res.back) tookBack += 1;
      assert.equal(res.undo.length, undo.length - res.back + 1);
      assert.deepEqual(res.undo.at(-1).f, d.faces);
      // the tiles back on the table are exactly those of the last pairs taken
      const back = undo.slice(undo.length - res.back).flatMap((u) => u.p);
      for (let i = 0; i < on.length; i++) assert.equal(res.on[i], on[i] || back.includes(i));
      // faces: the tiles off the table keep theirs; on the table the same faces, as often
      const was = []; const now = [];
      for (let i = 0; i < on.length; i++) {
        if (!res.on[i]) assert.equal(res.faces[i], d.faces[i]);
        else { was.push(d.faces[i]); now.push(res.faces[i]); }
      }
      assert.deepEqual(now.sort(), was.sort());
      assert.ok(clears(d.places, res.on, res.faces, res.order), `${lv} s${s}: the shuffle cannot be cleared`);
    }
  }
  // the take-back is needed now and then (two tiles left on top of each other); it must have been tried here
  assert.ok(tookBack > 0, 'no shuffle needed a take-back in these games');
});

test('reshuffle: null only when the places cannot be cleared in pairs', () => {
  const pl = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
  const g = geometry(pl);
  assert.equal(reshuffle([true, true], ['s1', 's1'], g, makeRng('x')), null);
  const r = reshuffle([true, true], ['s1', 's1'], geometry([{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }]), makeRng('x'));
  assert.deepEqual(r.faces, ['s1', 's1']);
});

test('hint: a free equal pair; a sure hint keeps the pile solvable; the solver finds the deals it is given', () => {
  let sure = 0;
  for (let s = 0; s < 120; s++) {
    const lv = s % 2 ? 'normaal' : 'moeilijk';
    const d = deal(`h${s}`, lv);
    const rng = makeRng(`hp${s}`);
    const { on } = playRandom(d, rng, rng.int(d.order.length / 2));
    const res = hint(on, d.faces, d.geo, 12000);
    if (!freePairs(on, d.faces, d.geo).length) { assert.equal(res.pair, null); continue; }
    const [a, b] = res.pair;
    assert.ok(isFree(a, on, d.geo) && isFree(b, on, d.geo) && d.faces[a] === d.faces[b] && a !== b);
    if (res.sure) {
      sure += 1;
      const after = on.slice(); after[a] = false; after[b] = false;
      const r = solve(after, d.faces, d.geo, 40000);
      assert.notEqual(r.result, 'stuck', `${lv} h${s}: a sure hint led to a dead end`);
      if (r.result === 'solved') assert.ok(clears(d.places, after, d.faces, r.moves));
    }
  }
  assert.ok(sure > 60, `only ${sure} sure hints`);
  // from the start every deal is solvable, and the solver says so for nearly all within its budget
  let solved = 0;
  for (let s = 0; s < 60; s++) {
    const d = deal(`v${s}`, 'moeilijk');
    const r = solve(d.places.map(() => true), d.faces, d.geo, 12000);
    assert.notEqual(r.result, 'stuck', `moeilijk v${s}: a solvable deal called stuck`);
    if (r.result === 'solved') { solved += 1; assert.ok(clears(d.places, d.places.map(() => true), d.faces, r.moves)); }
  }
  assert.ok(solved >= 54, `solver found ${solved} of 60`);
});

test('kept games are checked: validOn and validFaces', () => {
  assert.ok(validOn([true, false, true, false], 4));
  assert.ok(!validOn([true, false, true], 4));
  assert.ok(!validOn([true, false, false, false], 4));
  assert.ok(!validOn([1, 0, 1, 0], 4));
  assert.ok(validFaces(['s1', 's1', 'wn', 'wn'], 4));
  assert.ok(!validFaces(['s1', 's2', 'wn', 'wn'], 4));
  assert.ok(!validFaces(['zz', 'zz', 'wn', 'wn'], 4));
});

test('the faces: 36, each its own drawing, no text but the numerals, no ids or styles in the drawings', () => {
  assert.equal(FACES.length, 36);
  assert.equal(new Set(FACES).size, 36);
  const svgs = FACES.map(faceSvg);
  assert.equal(new Set(svgs).size, 36);
  FACES.forEach((f, i) => {
    assert.ok(!/\bid=|style=|url\(/.test(svgs[i]), f);
    if (f[0] === 'c') assert.match(svgs[i], new RegExp(`>${f[1]}</text>`));
    else assert.ok(!svgs[i].includes('<text'), f);
  });
});

test('a Moeilijk deal (six tried, each probed by ten random games) is made quickly, on the page before the first paint', () => {
  const t = performance.now();
  for (let s = 0; s < 20; s++) deal(`snel${s}`, 'moeilijk');
  const per = (performance.now() - t) / 20;
  assert.ok(per < 150, `${per.toFixed(1)} ms a deal`);
});
