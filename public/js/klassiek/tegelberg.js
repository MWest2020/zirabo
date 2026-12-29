// Tegelberg (flag 'tegelberg', 'preview'; Mark, chat 17, 21 and 29 Dec 2026: "mahjong voor cortibo?"): the
// traditional tile-matching patience. A pile of tiles in layers; take away two equal tiles at a time, but only
// tiles that are free: nothing lies on them (not even partly) and their left or right side is open (no tile of
// the same layer touches it there). Clear the pile. The rules are the old public-domain patience; the layouts,
// the tile drawings (tegelberg-faces.js) and the name are our own.
//
// Positions are in half tiles: a tile at (x, y, z) covers x..x+2 by y..y+2 of layer z. Every deal is solvable by
// construction: it is built backwards, by taking pairs of free places away from the full layout (that order is a
// solution), giving each pair one face. Makkelijk deals every face once (one pair of each), and then any order of
// legal moves wins (taking tiles away only frees others, so the deal's own next pair is always free): the free
// level can never get stuck. Normaal and Moeilijk deal faces four at a time, as in the traditional game, so which
// two of four you take matters: a pile can run dry. Then Schud deals the faces still on the table again over the
// same places, again built backwards, so it is solvable; when the places themselves can no longer be cleared in
// pairs (two left on top of each other), Schud first takes pairs back (undo) until they can. Pure functions, no DOM.
import { makeRng } from './rng.js';

export const TB_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const TB_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
/** How many tiles of one face a deal holds: 2 (one pair, never stuck) or 4 (the traditional set). */
export const COPIES = { makkelijk: 2, normaal: 4, moeilijk: 4 };

/**
 * The faces: three suits of nine (stippen, stokjes, cijfers), four winds (as compass needles) and three
 * "dragons" of our own (a sun, a leaf, a frame). 34 faces; the drawings are in tegelberg-faces.js.
 */
export const SUITS = ['s', 'b', 'c'];
export const FACES = [
  ...SUITS.flatMap((s) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${s}${n}`)),
  'wn', 'wo', 'wz', 'ww',
  'dz', 'db', 'dr',
];

// ---------- layouts ----------
// Each layer: rows of 'x' (a tile) and '.' (none), one character per whole tile, moved right by dx and down by dy
// half tiles (a row that starts with '>' half a tile further right). Our layouts keep every layer on whole tiles, so
// a tile on top covers the one under it fully and no drawing is ever half hidden; every tile rests fully on tiles
// below; and no stack is two layers higher than a visible tile above or to the left of it (each layer up is drawn a
// little up and to the left, so a cliff of two layers would cover part of that tile's drawing). All checked in
// tests/unit/tegelberg.test.mjs. At most eight tiles across and eight down: a 390 px phone shows them about 40 px
// wide without zooming.

const L = (id, nl, en, layers) => ({ id, nl, en, layers });

export const LAYOUTS = {
  makkelijk: [
    L('heuvel', 'Heuvel', 'Hill', [
      { rows: ['xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx'] },
      { dx: 2, dy: 2, rows: ['xxxx', 'xxxx', 'xxxx'] },
      { dx: 4, dy: 4, rows: ['xx'] },
    ]),
    L('brug', 'Brug', 'Bridge', [
      { rows: ['xxxxxxx', 'xx...xx', 'xx...xx', 'xxxxxxx'] },
      { rows: ['.xxxxx.', 'xx...xx', 'xx...xx', '.xxxxx.'] },
      { rows: ['..xxx..', '.......', '.......', '..xxx..'] },
    ]),
    L('bloem', 'Bloem', 'Flower', [
      { rows: ['..xx..', '.xxxx.', 'xxxxxx', 'xxxxxx', '.xxxx.', '..xx..'] },
      { dx: 2, dy: 2, rows: ['xxxx', 'xxxx', 'xxxx', 'xxxx'] },
      { dx: 4, dy: 4, rows: ['xx', 'xx'] },
    ]),
  ],
  normaal: [
    L('golf', 'Golf', 'Wave', [
      { rows: ['xxxxx...', 'xxxxxx..', 'xxxxxxx.', 'xxxxxxxx', '.xxxxxxx', '..xxxxxx', '...xxxxx'] },
      { rows: ['........', '.xxx....', '.xxxx...', '..xxxx..', '...xxxx.', '....xxx.'] },
    ]),
    L('toren', 'Toren', 'Tower', [
      { rows: ['xxxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx', 'xxxxxxx'] },
      { dx: 2, dy: 2, rows: ['xxxxx', 'xxxxx', 'xxxxx', 'xxxxx', 'xxxxx'] },
      { dx: 4, dy: 4, rows: ['xxx', 'xxx', 'xxx'] },
      { dx: 6, dy: 6, rows: ['x'] },
    ]),
    L('poort', 'Poort', 'Gate', [
      { rows: ['xxxxxxxx', 'xxxxxxxx', 'xxx..xxx', 'xxx..xxx', 'xxx..xxx', 'xxxxxxxx', 'xxxxxxxx'] },
      { rows: ['........', '.xxxxxx.', '.xx..xx.', '.xx..xx.', '.xx..xx.', '.xxxxxx.'] },
    ]),
  ],
  moeilijk: [
    L('muur', 'Muur', 'Wall', [
      { rows: ['xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx'] },
      { rows: ['........', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx'] },
      { rows: ['........', '........', '........', '.xxxxxx.', '.xxxxxx.'] },
    ]),
    L('piramide', 'Piramide', 'Pyramid', [
      { rows: ['.xxxxxx.', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', '.xxxxxx.'] },
      { dx: 2, dy: 2, rows: ['xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx', 'xxxxxx'] },
      { dx: 4, dy: 4, rows: ['xxxx', 'xxxx', 'xxxx', 'xxxx'] },
      { dx: 6, dy: 6, rows: ['xx', 'xx'] },
    ]),
    L('kasteel', 'Kasteel', 'Castle', [
      { rows: ['xx.xx.xx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx'] },
      { rows: ['', '', '.xxxxxx.', '.xxxxxx.', '.xxxxxx.', '.xxxxxx.', '.xxxxxx.'] },
      { rows: ['', '', '', '..xxxx..', '..xxxx..', '..xxxx..'] },
      { rows: ['', '', '', '', '...xx...'] },
    ]),
  ],
};

/** The layout with this id at any level, or null. */
export function layoutById(id) {
  for (const lv of TB_LEVELS) for (const l of LAYOUTS[lv]) if (l.id === id) return l;
  return null;
}

/** The places of a layout: [{ x, y, z }], bottom layer first, then top to bottom, left to right. */
export function places(layout) {
  const out = [];
  layout.layers.forEach((layer, z) => {
    layer.rows.forEach((row, r) => {
      const shift = row.startsWith('>') ? 1 : 0;
      [...row.replace(/^>/, '')].forEach((ch, c) => {
        if (ch === 'x') out.push({ x: (layer.dx ?? 0) + shift + 2 * c, y: (layer.dy ?? 0) + 2 * r, z });
      });
    });
  });
  return out;
}

/**
 * Who blocks whom: for every place, the places that lie on it (one layer up, overlapping), and its left and
 * right neighbours (the same layer, touching that side, overlapping in height). Also the layout's size in half tiles.
 */
export function geometry(pl) {
  const above = pl.map(() => []);
  const left = pl.map(() => []);
  const right = pl.map(() => []);
  const under = pl.map(() => []);
  for (let i = 0; i < pl.length; i++) {
    const a = pl[i];
    for (let j = 0; j < pl.length; j++) {
      if (i === j) continue;
      const b = pl[j];
      const overlapX = Math.abs(a.x - b.x) < 2;
      const overlapY = Math.abs(a.y - b.y) < 2;
      if (b.z === a.z + 1 && overlapX && overlapY) { above[i].push(j); under[j].push(i); }
      if (b.z === a.z && overlapY && b.x === a.x - 2) left[i].push(j);
      if (b.z === a.z && overlapY && b.x === a.x + 2) right[i].push(j);
    }
  }
  // every place under a place, however deep (a tile that lies on others keeps them all in: what holds it up cannot
  // go before it does)
  const below = pl.map(() => new Set());
  const order = pl.map((_, i) => i).sort((a, b) => pl[a].z - pl[b].z);
  for (const i of order) for (const j of under[i]) { below[i].add(j); for (const k of below[j]) below[i].add(k); }
  const w = Math.max(...pl.map((p) => p.x)) + 2;
  const hgt = Math.max(...pl.map((p) => p.y)) + 2;
  const depth = Math.max(...pl.map((p) => p.z)) + 1;
  return { n: pl.length, above, left, right, under, below, w, h: hgt, depth };
}

/** True when the tile at i is free among `on` (a boolean per place: a tile lies there). */
export function isFree(i, on, geo) {
  if (!on[i]) return false;
  if (geo.above[i].some((j) => on[j])) return false;
  return !geo.left[i].some((j) => on[j]) || !geo.right[i].some((j) => on[j]);
}

/** The free tiles among `on`. */
export function freeTiles(on, geo) {
  const out = [];
  for (let i = 0; i < geo.n; i++) if (isFree(i, on, geo)) out.push(i);
  return out;
}

/** Two faces match when they are the same face. */
export const matches = (a, b) => a === b;

/** Every pair of free tiles with the same face: [[i, j], ...]. */
export function freePairs(on, faces, geo) {
  const free = freeTiles(on, geo);
  const out = [];
  for (let a = 0; a < free.length; a++) {
    for (let b = a + 1; b < free.length; b++) if (matches(faces[free[a]], faces[free[b]])) out.push([free[a], free[b]]);
  }
  return out;
}

/**
 * An order that takes the tiles at `on` away two free ones at a time, found at random (rng), or null when none
 * was found in `tries` attempts. The order is [[i, j], ...]. Greedy with a little sense: a tile that lies on others or
 * shuts a row in is taken a bit more often, so the last tiles are seldom two on top of each other.
 */
export function clearingOrder(on, geo, rng, tries = 60) {
  const total = on.filter(Boolean).length;
  for (let t = 0; t < tries; t++) {
    const left = on.slice();
    const order = [];
    let count = total;
    while (count > 0) {
      const free = freeTiles(left, geo);
      if (free.length < 2) break;
      // weights: a tile with tiles under it, or with neighbours on both sides, unblocks more
      const weight = (i) => 1 + geo.under[i].filter((j) => left[j]).length + (geo.left[i].some((j) => left[j]) || geo.right[i].some((j) => left[j]) ? 1 : 0);
      const pickOne = (pool) => {
        const ws = pool.map(weight);
        let r = rng.int(ws.reduce((s, x) => s + x, 0));
        for (let k = 0; k < pool.length; k++) { r -= ws[k]; if (r < 0) return pool[k]; }
        return pool[pool.length - 1];
      };
      const a = pickOne(free);
      const b = pickOne(free.filter((i) => i !== a));
      left[a] = false;
      left[b] = false;
      count -= 2;
      order.push([a, b]);
    }
    if (count === 0) return order;
  }
  return null;
}

/** The faces for a deal of `pairs` pairs at this level: a list of pair faces (each entry is one pair). */
function pairFaces(rng, pairs, copies) {
  const kinds = rng.shuffle(FACES);
  const out = [];
  if (copies === 2) {
    for (let k = 0; out.length < pairs; k++) out.push(kinds[k % kinds.length]);
  } else {
    for (let k = 0; out.length < pairs; k++) {
      out.push(kinds[k % kinds.length]);
      if (out.length < pairs) out.push(kinds[k % kinds.length]);
    }
  }
  return rng.shuffle(out);
}

/** Deals tried per seed, the hardest kept (fewest wins by random play): Normaal of two, Moeilijk of six (tegelberg.test.mjs
 * measures the levels apart). Makkelijk keeps the first. */
export const TRIES = { makkelijk: 1, normaal: 2, moeilijk: 6 };
const PROBES = 10;

/** One deal of `layout` from `rng`: { faces, order }. */
function oneDeal(layout, pl, geo, rng, copies) {
  const on = pl.map(() => true);
  const order = clearingOrder(on, geo, rng, 400);
  if (!order) throw new Error(`tegelberg: layout ${layout.id} cannot be cleared`);
  const fs = pairFaces(rng, order.length, copies);
  const faces = new Array(pl.length);
  order.forEach(([a, b], k) => { faces[a] = fs[k]; faces[b] = fs[k]; });
  return { faces, order };
}

/** How many of `probes` random games (any free pair, at random) clear this deal: a measure of how forgiving it is. */
export function randomWins(faces, geo, seed, probes = PROBES) {
  let wins = 0;
  for (let i = 0; i < probes; i++) {
    const rng = makeRng(`${seed}:${i}`);
    const on = faces.map(() => true);
    for (;;) {
      const ps = freePairs(on, faces, geo);
      if (!ps.length) break;
      const [a, b] = rng.pick(ps);
      on[a] = false; on[b] = false;
    }
    if (!on.some(Boolean)) wins += 1;
  }
  return wins;
}

/**
 * A deal: the layout (by seed, unless `layoutId` names one of the level), its places and geometry, a face per place,
 * the order it was built in (a solution) and `k`, which of the tried deals was kept. The same seed gives the same
 * deal in every browser. `keep` (a kept game's k) builds only that one, without trying the others again.
 */
export function deal(seed, level, layoutId = null, keep = null) {
  const rng = makeRng(`tegelberg:${level}:${seed}`);
  const list = LAYOUTS[level] ?? LAYOUTS.makkelijk;
  const layout = list.find((l) => l.id === layoutId) ?? rng.pick(list);
  const pl = places(layout);
  const geo = geometry(pl);
  const copies = COPIES[level] ?? 4;
  const tries = TRIES[level] ?? 1;
  let best = null;
  let bestK = 0;
  let bestWins = Infinity;
  const kept = Number.isInteger(keep) && keep >= 0 && keep < tries;
  if (kept) {
    best = oneDeal(layout, pl, geo, keep ? makeRng(`tegelberg:${level}:${seed}:${keep}`) : rng, copies);
    bestK = keep;
  }
  for (let k = 0; !kept && k < tries; k++) {
    const d = oneDeal(layout, pl, geo, k ? makeRng(`tegelberg:${level}:${seed}:${k}`) : rng, copies);
    if (tries === 1) { best = d; break; }
    const w = randomWins(d.faces, geo, `tegelberg:proef:${seed}:${k}`);
    if (w < bestWins) { best = d; bestK = k; bestWins = w; }
    if (bestWins === 0) break; // none harder
  }
  return { seed, level, layout, places: pl, geo, faces: best.faces, order: best.order, k: bestK };
}

/**
 * Deals the faces at `on` again over the same places, solvable: built backwards like a new deal, with the same
 * faces (each face keeps its count). Returns { faces, order } (order: a way to clear the pile with those faces),
 * or null when the places cannot be cleared in pairs at all.
 */
export function reshuffle(on, faces, geo, rng) {
  const order = clearingOrder(on, geo, rng, 200);
  if (!order) return null;
  const counts = new Map();
  for (let i = 0; i < geo.n; i++) if (on[i]) counts.set(faces[i], (counts.get(faces[i]) ?? 0) + 1);
  const pairs = [];
  for (const [f, c] of counts) for (let k = 0; k < c / 2; k++) pairs.push(f);
  const fs = rng.shuffle(pairs);
  const out = faces.slice();
  order.forEach(([a, b], k) => { out[a] = fs[k]; out[b] = fs[k]; });
  return { faces: out, order };
}

/**
 * Schud: the state after a shuffle. `undo` is the list of moves ({ p: [a, b] } a pair taken, { f } a shuffle).
 * When the places left cannot be cleared in pairs (two left on top of each other, say), the last pairs taken go back
 * first, as few as needed (they leave the undo list). Returns { on, faces, undo, back, order } with the shuffle
 * itself on the undo list, or null when even the start could not be shuffled (never: a deal's start can be cleared).
 */
export function shuffleState(on, faces, undo, geo, rng) {
  const cur = on.slice();
  const list = undo.slice();
  let back = 0;
  for (;;) {
    const res = reshuffle(cur, faces, geo, rng);
    if (res) return { on: cur, faces: res.faces, undo: [...list, { f: faces.slice() }], back, order: res.order };
    const k = list.map((u) => Array.isArray(u.p)).lastIndexOf(true);
    if (k < 0) return null;
    const [u] = list.splice(k, 1);
    for (const i of u.p) cur[i] = true;
    back += 1;
  }
}

/** The key of a position: which places still hold a tile. */
const keyOf = (on) => on.map((v) => (v ? '1' : '0')).join('');

/**
 * Looks for a way to clear the pile from `on`. Returns { result: 'solved', moves } (moves: [[i, j], ...]),
 * { result: 'stuck' } (proved: no way from here), or { result: 'unknown' } (the budget of positions ran out).
 * Safe moves first: the last two of a face, both free, or all four of a face free (taking them never hurts,
 * as taking tiles away only frees others).
 */
export function solve(on, faces, geo, budget = 20000) {
  const seen = new Set();
  let nodes = 0;
  const cur = on.slice();
  const path = [];
  const facesLeft = () => {
    const m = new Map();
    for (let i = 0; i < geo.n; i++) if (cur[i]) m.set(faces[i], (m.get(faces[i]) ?? 0) + 1);
    return m;
  };
  const rec = () => {
    if (!cur.some(Boolean)) return true;
    if (++nodes > budget) throw new Error('budget');
    const k = keyOf(cur);
    if (seen.has(k)) return false;
    seen.add(k);
    const free = freeTiles(cur, geo);
    const byFace = new Map();
    for (const i of free) { if (!byFace.has(faces[i])) byFace.set(faces[i], []); byFace.get(faces[i]).push(i); }
    const left = facesLeft();
    // dead: the last two of a face, one under the other (the top one can only go with its partner, which it holds in)
    const where = new Map();
    for (let i = 0; i < geo.n; i++) if (cur[i]) { if (!where.has(faces[i])) where.set(faces[i], []); where.get(faces[i]).push(i); }
    for (const is of where.values()) {
      if (is.length === 2 && (geo.below[is[0]].has(is[1]) || geo.below[is[1]].has(is[0]))) return false;
    }
    // a safe move: take it and go on, no branching
    for (const [f, is] of byFace) {
      const total = left.get(f);
      if (is.length >= 2 && is.length === total) {
        const moves = [];
        for (let a = 0; a + 1 < is.length; a += 2) moves.push([is[a], is[a + 1]]);
        for (const [a, b] of moves) { cur[a] = false; cur[b] = false; path.push([a, b]); }
        if (rec()) return true;
        for (const [a, b] of moves.reverse()) { cur[a] = true; cur[b] = true; path.pop(); }
        return false;
      }
    }
    const pairs = [];
    for (const is of byFace.values()) {
      for (let a = 0; a < is.length; a++) for (let b = a + 1; b < is.length; b++) pairs.push([is[a], is[b]]);
    }
    // the pair that frees the most first
    const deep = (i) => { let d = 0; for (const j of geo.below[i]) if (cur[j]) d++; return d; };
    const frees = ([a, b]) => deep(a) + deep(b);
    pairs.sort((p, q) => frees(q) - frees(p));
    for (const [a, b] of pairs) {
      cur[a] = false; cur[b] = false; path.push([a, b]);
      if (rec()) return true;
      cur[a] = true; cur[b] = true; path.pop();
    }
    return false;
  };
  try {
    return rec() ? { result: 'solved', moves: path.slice() } : { result: 'stuck' };
  } catch (e) {
    if (e.message === 'budget') return { result: 'unknown' };
    throw e;
  }
}

/**
 * A hint: a pair to take now. The first move of a way to clear the pile when the search finds one ({ pair, sure:
 * true }); otherwise any free pair ({ pair, sure: false }), or { pair: null, stuck } when no free pair is left
 * (stuck: true when the search proved there is no way, which Schud or Ongedaan maken then fix).
 */
export function hint(on, faces, geo, budget = 20000) {
  const pairs = freePairs(on, faces, geo);
  if (!pairs.length) return { pair: null, stuck: true };
  const s = solve(on, faces, geo, budget);
  if (s.result === 'solved') return { pair: s.moves[0], sure: true };
  return { pair: pairs[0], sure: false, stuck: s.result === 'stuck' };
}

/** True when `on` is a valid state for this deal: a boolean per place, an even count. */
export function validOn(on, n) {
  return Array.isArray(on) && on.length === n && on.every((v) => v === true || v === false) && on.filter(Boolean).length % 2 === 0;
}

/** True when `faces` could be faces of this deal (a known face per place, each face an even number of times). */
export function validFaces(faces, n) {
  if (!Array.isArray(faces) || faces.length !== n || !faces.every((f) => FACES.includes(f))) return false;
  const m = new Map();
  for (const f of faces) m.set(f, (m.get(f) ?? 0) + 1);
  return [...m.values()].every((c) => c % 2 === 0);
}
