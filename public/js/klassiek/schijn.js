// Schijn (flag 'schijn'; Mark, mail 29 Dec 2026): five classic, static visual illusions from our own generator
// and our own drawings, in greys. No code from elsewhere: the geometry is rebuilt from the papers that describe
// each figure (docs/plans/kijken-schijn.md):
//   - Müller-Lyer (1889): a shaft with fins; fins pointing in make it look shorter, out longer. Restle & Decker
//     (1977): the effect grows with the fins' length (up to about a third of the shaft) and as the angle between
//     fin and shaft gets smaller.
//   - Ebbinghaus / Titchener: a circle among large circles looks smaller, among small ones larger. Roberts,
//     Harris & Yates (2005): the size of the surrounding circles and their distance both set the strength.
//   - Ponzo (1911): of two equal bars between converging lines, the one nearer the meeting point looks longer.
//   - The café wall (Gregory & Heard 1979): rows of dark and light tiles, each row shifted against the next, with
//     a thin mortar line of a grey between the two: straight, parallel mortar lines look tilted.
//   - Simultaneous contrast: the same grey looks lighter on a dark surround than on a light one.
// Two modes: 'kies' (a question, one right answer, then the truth) and 'schuif' (the player sets one target
// until it LOOKS equal; the setting says how strong the illusion was for this player, a fact about the
// player's own eyes, never a score against anyone). Pure functions: no DOM.
import { makeRng } from './rng.js';

export const SCHIJN_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const SCHIJN_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
export const MODES = ['kies', 'schuif'];
export const FAMILIES = ['ml', 'eb', 'po', 'cw', 'co'];
/** The families a slider makes sense for (the café wall's tilt is not one size to set). */
export const SLIDE_FAMILIES = ['ml', 'eb', 'po', 'co'];
export const SERIES = 6;
/** The drawing's size (SVG user units). */
export const W = 320;
export const H = 220;

/**
 * The true difference of a 'kies' item: zero, or at least `min` and at most `max` (relative for sizes, L*
 * points / 100 for greys, the relative widening of the rows across the wall for the café wall).
 */
export const DIFF = {
  makkelijk: { min: 0.12, max: 0.2 },
  normaal: { min: 0.06, max: 0.1 },
  moeilijk: { min: 0.03, max: 0.05 },
};
/**
 * The café wall's 'nee' items: the middle mortar line really tilts by this many degrees (the others less, the
 * top and bottom edges stay level, so the wall's outline gives nothing away).
 */
export const CW_ANGLE = {
  makkelijk: { min: 2.5, max: 4 },
  normaal: { min: 1.4, max: 2.2 },
  moeilijk: { min: 0.8, max: 1.2 },
};
/** The contrast figure's shared grey after the reveal (L*): darker than any patch of a 'kies' item. */
export const SHARED_L = 30;
/** Ebbinghaus on Moeilijk: at least 4% (3% of a small circle's width is about one pixel on a phone). */
const EB_MOEILIJK = { min: 0.04, max: 0.06 };
/** The band of true differences of a family at a level. */
export const band = (level, family) => (family === 'eb' && level === 'moeilijk' ? EB_MOEILIJK : DIFF[level]);
/** How often the context pushes against the truth (the part that looks bigger is the smaller one). */
export const AGAINST = { makkelijk: 0.4, normaal: 0.5, moeilijk: 0.75 };
/** In 'schuif' the level sets how strong the context is: 1 the classic figure, less a subtler one. */
export const STRENGTH = { makkelijk: 1, normaal: 0.75, moeilijk: 0.5 };
/** The slider: integer stops, each SLIDE_STEP (0.5 % of a size, or 0.5 L* point of a grey). */
export const SLIDE_STOPS = 120;
export const SLIDE_STEP = 0.005;

/** The answers per family (keys; the page words them). */
export const OPTIONS = {
  ml: ['boven', 'onder', 'even'],
  po: ['boven', 'onder', 'even'],
  eb: ['links', 'rechts', 'even'],
  co: ['links', 'rechts', 'even'],
  cw: ['ja', 'nee'],
};

const rnd = (rng) => rng.next() / 4294967296;
const between = (rng, a, b) => a + (b - a) * rnd(rng);
const r1 = (v) => Math.round(v * 100) / 100;

/** A grey for a CIE L* lightness (0..100): the sRGB level 0..255 of that grey. */
export function greyOf(L) {
  const Y = L > 8 ? ((L + 16) / 116) ** 3 : L / 903.3;
  const s = Y <= 0.0031308 ? 12.92 * Y : 1.055 * Y ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255)));
}
const hex = (g) => `#${g.toString(16).padStart(2, '0').repeat(3)}`;

/** The six items of a series: in 'kies' every family once plus one more; in 'schuif' the four, plus two. */
export function makeSeries(seed, level, mode) {
  const rng = makeRng(`schijn:${seed}:${level}:${mode}`);
  const fams = mode === 'schuif' ? SLIDE_FAMILIES : FAMILIES;
  const order = rng.shuffle(fams);
  while (order.length < SERIES) {
    const f = rng.pick(fams.filter((x) => x !== order[order.length - 1]));
    order.push(f);
  }
  return order.map((family, i) => makeItem(`${seed}:${mode}:${i}`, level, mode, family));
}

/**
 * One item. Kies: { family, level, mode, diff, answer (an index into OPTIONS[family]), p (the figure's
 * parameters) }. Schuif: also { zero (the stop where the target equals the reference), start (the slider's
 * first stop) }; the answer is the player's setting.
 */
export function makeItem(seed, level, mode, family) {
  const rng = makeRng(`schijn-item:${seed}:${level}:${family}`);
  const k = mode === 'schuif' ? STRENGTH[level] : 1;
  const d = band(level, family);
  // the truth: a third of the items (half of the café walls) exactly equal
  const equal = mode === 'kies' && rnd(rng) < (family === 'cw' ? 0.5 : 1 / 3);
  const size = mode === 'kies' && !equal ? r1(between(rng, d.min, d.max) * 1000) / 1000 : 0;
  // which way the context pushes: side 0 is the one the context makes look bigger/longer/lighter
  const against = rnd(rng) < AGAINST[level];
  const item = { family, level, mode, k, diff: 0, answer: -1, p: {} };
  const flip = rnd(rng) < 0.5; // which side the 'big-looking' context stands on
  if (family === 'ml' || family === 'po') {
    // the shafts/bars: top and bottom. For Müller-Lyer, `flip` puts the fins out (looks longer) on top or bottom;
    // for Ponzo the top bar always looks longer (near the apex), `flip` is unused
    const looksLonger = family === 'po' ? 0 : flip ? 1 : 0; // 0 top, 1 bottom
    let longer = -1; // which is really longer (-1: equal)
    if (size) longer = against ? 1 - looksLonger : looksLonger;
    // Ponzo's bars stay clear of the rails (at least 5 units from a rail's edge, at the largest difference)
    const base = r1(family === 'ml' ? between(rng, 136, 150) : between(rng, 80, 90));
    const len = [base, base];
    if (longer >= 0) len[longer] = Math.ceil(base * (1 + size) * 100) / 100;
    item.p = {
      len: len.map(r1),
      outTop: family === 'ml' ? looksLonger === 0 : undefined,
      shift: r1(between(rng, -14, 14)), // the bottom one's horizontal offset: no endpoints straight under each other
    };
    // signed: how much longer the longer one is than the shorter, + the top, − the bottom
    // from the drawn (rounded) lengths, so the stated per cent is the figure's own
    item.diff = longer < 0 ? 0 : longer === 0 ? len[0] / len[1] - 1 : -(len[1] / len[0] - 1);
    item.answer = longer < 0 ? 2 : longer;
  } else if (family === 'eb') {
    // the small-ring side makes its centre look bigger
    const smallRing = flip ? 1 : 0; // 0 left, 1 right
    let bigger = -1;
    if (size) bigger = against ? 1 - smallRing : smallRing;
    const base = r1(between(rng, 15, 17));
    const r = [base, base];
    if (bigger >= 0) r[bigger] = Math.ceil(base * (1 + size) * 100) / 100;
    item.p = { r: r.map(r1), smallRing };
    item.diff = bigger < 0 ? 0 : bigger === 0 ? r[0] / r[1] - 1 : -(r[1] / r[0] - 1);
    item.answer = bigger < 0 ? 2 : bigger;
  } else if (family === 'co') {
    // the patch on the dark surround looks lighter
    const darkSide = flip ? 1 : 0;
    let lighter = -1;
    if (size) lighter = against ? 1 - darkSide : darkSide;
    const base = Math.round(between(rng, 46, 58) * 2) / 2;
    const L = [base, base];
    // greys: the size in L* points (a 0.12 difference is 12 points of lightness)
    if (lighter >= 0) L[lighter] = base + Math.round(size * 100 * 2) / 2;
    item.p = { L, darkSide };
    item.diff = lighter < 0 ? 0 : (L[0] - L[1]) / 100;
    item.answer = lighter < 0 ? 2 : lighter;
  } else {
    // café wall: 'nee' items tilt the inner mortar lines (the middle one by `tilt` degrees, + up to the right)
    const rows = level === 'makkelijk' ? 6 : 7;
    const a = CW_ANGLE[level];
    const tilt = equal ? 0 : (flip ? 1 : -1) * Math.round(between(rng, a.min, a.max) * 10) / 10;
    item.p = { rows, tilt, phase: rng.int(4) };
    item.diff = tilt; // degrees
    item.answer = tilt === 0 ? 0 : 1;
  }
  if (mode === 'schuif') {
    item.zero = 40 + rng.int(41); // where on the track the true equality lies: anywhere in its middle third
    // an even number of stops away (10–20%), so the −/+ buttons (2 stops) can reach exactly equal; never clamped
    const away = 2 * (10 + rng.int(11)) * (rnd(rng) < 0.5 ? -1 : 1);
    item.start = Math.max(0, Math.min(SLIDE_STOPS, item.zero + away));
  }
  return item;
}

/** A slider stop as the adjusted target's offset: a relative size, or L* points / 100. */
export const offsetAt = (item, stop) => (stop - item.zero) * SLIDE_STEP;

/** Whether a 'kies' answer is right. */
export const isRight = (item, choice) => choice === item.answer;

// ---------- the drawing ----------
// A scene: { stage, ctx, targets, rulers, label } of primitives
//   { k: 'line', x1, y1, x2, y2, c } | { k: 'circle', cx, cy, r, c } | { k: 'rect', x, y, w, h, c, fill? }
//   | { k: 'poly', pts: [[x, y], ...], fill }
// c: a class ('ink' a line or shape in the page's ink, 'mid' a quieter shape, 'ruler' the reveal's measure);
// fill: a fixed grey for the figures made of greys. `ctx` fades away at the reveal; each target moves by its
// `move` [dx, dy]; `rulers` appear. Everything stays inside 0..W x 0..H, before and after.

const line = (x1, y1, x2, y2, c = 'ink') => ({ k: 'line', x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), c });
const circ = (cx, cy, r, c = 'ink') => ({ k: 'circle', cx: r1(cx), cy: r1(cy), r: r1(r), c });

/** The figure of `item`; `stop` the slider's stop in 'schuif' (the adjusted target follows it). */
export function scene(item, stop = item.start) {
  const adj = item.mode === 'schuif' ? offsetAt(item, stop) : 0;
  return DRAW[item.family](item, adj);
}

const DRAW = {
  ml(item, adj) {
    const { k } = item;
    const len = [item.p.len[0], item.p.len[1] * (1 + adj)];
    // fins: about 0.28 of the shaft at 32° in the classic figure; subtler (shorter, wider) with less strength
    const finLen = 40 * (0.55 + 0.45 * k);
    const ang = ((32 + (1 - k) * 56) * Math.PI) / 180;
    const fx = Math.cos(ang) * finLen;
    const fy = Math.sin(ang) * finLen;
    const ys = [78, 150];
    const xs = [r1(W / 2 - len[0] / 2), r1(W / 2 - len[1] / 2 + item.p.shift)];
    const ctx = [];
    const targets = [];
    for (const i of [0, 1]) {
      const x1 = xs[i];
      const x2 = xs[i] + len[i];
      const y = ys[i];
      const out = (i === 0) === item.p.outTop;
      // out: the fins open away from the shaft (><-like ends: >---<); in: arrowheads (<--->)
      const dx = out ? -fx : fx;
      ctx.push(line(x1, y, x1 + dx, y - fy), line(x1, y, x1 + dx, y + fy), line(x2, y, x2 - dx, y - fy), line(x2, y, x2 - dx, y + fy));
      targets.push({ prims: [line(x1, y, r1(x1 + len[i]), y)], move: [0, 0] });
    }
    // reveal: the bottom shaft comes up under the top one, its left end under the top's left end
    targets[1].move = [r1(xs[0] - xs[1]), r1(ys[0] + 26 - ys[1])];
    const rulers = [line(xs[0], ys[0] - 14, xs[0], ys[0] + 40, 'ruler'), line(xs[0] + len[0], ys[0] - 14, xs[0] + len[0], ys[0] + 40, 'ruler')];
    return { ctx, targets, rulers, measure: { a: len[0], b: len[1], revealA: [xs[0], xs[0] + len[0]], revealB: [xs[1] + targets[1].move[0], xs[1] + targets[1].move[0] + len[1]] } };
  },
  po(item, adj) {
    const { k } = item;
    const len = [item.p.len[0], item.p.len[1] * (1 + adj)];
    // the rails meet above the figure; less strength: they lean in less
    const lean = 92 * k + 20 * (1 - k);
    const ctx = [line(W / 2 - 128, 212, W / 2 - 128 + lean, 10), line(W / 2 + 128, 212, W / 2 + 128 - lean, 10)];
    const ys = [64, 168];
    const xs = [r1(W / 2 - len[0] / 2), r1(W / 2 - len[1] / 2 + item.p.shift * 0.6)];
    const targets = [0, 1].map((i) => ({ prims: [line(xs[i], ys[i], r1(xs[i] + r1(len[i])), ys[i])], move: [0, 0] }));
    targets[1].move = [r1(xs[0] - xs[1]), r1(ys[0] + 26 - ys[1])];
    const rulers = [line(xs[0], ys[0] - 14, xs[0], ys[0] + 40, 'ruler'), line(xs[0] + len[0], ys[0] - 14, xs[0] + len[0], ys[0] + 40, 'ruler')];
    return { ctx, targets, rulers, measure: { a: len[0], b: len[1], revealA: [xs[0], xs[0] + len[0]], revealB: [xs[1] + targets[1].move[0], xs[1] + targets[1].move[0] + len[1]] } };
  },
  eb(item, adj) {
    const { k } = item;
    const r = [item.p.r[0], item.p.r[1] * (1 + adj)];
    const cy = 110;
    const centres = item.p.smallRing === 0 ? [82, 232] : [88, 238];
    const ctx = [];
    for (const i of [0, 1]) {
      const small = i === item.p.smallRing;
      // large: about 1.6 times the target's radius, five of them; small: 0.4 times, eight, close by
      const R = small ? 16 * (0.38 + 0.3 * (1 - k)) : 16 * (1.6 - 0.45 * (1 - k));
      const gap = small ? 4 + 4 * (1 - k) : 6 + 6 * (1 - k);
      const n = small ? 8 : 5;
      // never closer than the inducers allow: neighbours apart by at least 1.5 units, however small the target
      const ring = Math.max(r[i] + gap + R, (R + 0.75) / Math.sin(Math.PI / n));
      for (let j = 0; j < n; j++) {
        const a = (j / n) * 2 * Math.PI + (small ? 0 : -Math.PI / 2);
        ctx.push(circ(centres[i] + ring * Math.cos(a), cy + ring * Math.sin(a), R, 'mid'));
      }
    }
    const targets = [0, 1].map((i) => ({ prims: [circ(centres[i], cy, r[i])], move: [0, 0] }));
    // reveal: side by side in the middle, 8 apart
    const to = [W / 2 - 4 - r[0], W / 2 + 4 + r[1]];
    targets[0].move = [r1(to[0] - centres[0]), 0];
    targets[1].move = [r1(to[1] - centres[1]), 0];
    const top = cy - r[0];
    const bot = cy + r[0];
    const rulers = [line(W / 2 - 4 - 2 * r[0] - 10, top, W / 2 + 4 + 2 * Math.max(r[0], r[1]) + 10, top, 'ruler'),
      line(W / 2 - 4 - 2 * r[0] - 10, bot, W / 2 + 4 + 2 * Math.max(r[0], r[1]) + 10, bot, 'ruler')];
    return { ctx, targets, rulers, measure: { a: r[0], b: r[1], revealA: [to[0], cy], revealB: [to[1], cy] } };
  },
  co(item, adj) {
    const { k } = item;
    const L = [item.p.L[0], Math.max(2, Math.min(98, item.p.L[1] + adj * 100))];
    const dark = 50 - 42 * k;
    const light = 50 + 44 * k;
    const shared = SHARED_L;
    const halves = [0, 1].map((i) => (i === item.p.darkSide ? dark : light));
    // the surrounds fade; the shared grey under them stays
    const stage = [{ k: 'rect', x: 0, y: 0, w: W, h: H, fill: hex(greyOf(shared)) }];
    const ctx = [0, 1].map((i) => ({ k: 'rect', x: i * (W / 2), y: 0, w: W / 2, h: H, fill: hex(greyOf(halves[i])) }));
    const s = 62;
    const xs = [W / 4 - s / 2, (3 * W) / 4 - s / 2];
    const y = H / 2 - s / 2;
    const targets = [0, 1].map((i) => ({ prims: [{ k: 'rect', x: r1(xs[i]), y: r1(y), w: s, h: s, fill: hex(greyOf(L[i])) }], move: [0, 0] }));
    // reveal: the two patches meet in the middle, on the one shared grey
    targets[0].move = [r1(W / 2 - s - xs[0]), 0];
    targets[1].move = [r1(W / 2 - xs[1]), 0];
    // a light frame round the two joined patches: neither can melt into the shared grey
    const frame = { k: 'rect', x: W / 2 - s - 3, y: r1(y - 3), w: 2 * s + 6, h: s + 6, c: 'frame' };
    return { stage, ctx, targets, rulers: [frame], measure: { a: L[0], b: L[1], greys: L.map(greyOf), revealA: [W / 2 - s, W / 2], revealB: [W / 2, W / 2 + s] } };
  },
  cw(item) {
    const { rows, tilt, phase } = item.p;
    const x0 = 16;
    const x1 = W - 16;
    const top = 22;
    const rowH = (H - 2 * top) / rows;
    const cx = W / 2;
    const mortar = 2.4;
    // mortar line j (0..rows) as a straight line; on a 'nee' wall the inner lines tilt, the outer two stay level
    // line j tilts by tilt · sin(πj/rows), scaled so the steepest inner line has exactly `tilt`; 0 and rows stay level
    const peak = Math.max(...Array.from({ length: rows + 1 }, (_, j) => Math.sin((Math.PI * j) / rows)));
    const slope = (j) => Math.tan((tilt * Math.PI) / 180) * (Math.sin((Math.PI * j) / rows) / peak);
    const yAt = (j, x) => H / 2 + (j - rows / 2) * rowH - slope(j) * (x - cx);
    const tw = 36;
    // each row shifted against the next: a third of a tile, back and forth (the wedges of the classic wall)
    const SHIFT = [0, 1 / 3, 2 / 3, 1 / 3];
    const ctx = [];
    const lines = [];
    for (let j = 0; j < rows; j++) {
      const off = SHIFT[(j + phase) % 4] * tw;
      for (let c = -1; c * tw + off < x1 - x0; c++) {
        const a = Math.max(x0, x0 + c * tw + off);
        const b = Math.min(x1, x0 + (c + 1) * tw + off);
        if (b - a < 0.5) continue;
        const dark = (c & 1) === 0;
        ctx.push({ k: 'poly', fill: dark ? '#1e1e1e' : '#f2f2f2',
          pts: [[a, yAt(j, a) + mortar / 2], [b, yAt(j, b) + mortar / 2], [b, yAt(j + 1, b) - mortar / 2], [a, yAt(j + 1, a) - mortar / 2]].map(([x, y]) => [r1(x), r1(y)]) });
      }
    }
    for (let j = 0; j <= rows; j++) lines.push(line(x0, yAt(j, x0), x1, yAt(j, x1), 'ruler'));
    // the wall's mortar: one grey between the dark and the light tiles
    const yTop = Math.min(yAt(0, x0), yAt(0, x1)) - mortar / 2;
    const yBot = Math.max(yAt(rows, x0), yAt(rows, x1)) + mortar / 2;
    const stage = [{ k: 'poly', fill: '#8a8a8a', pts: [[x0, yAt(0, x0) - mortar / 2], [x1, yAt(0, x1) - mortar / 2], [x1, yAt(rows, x1) + mortar / 2], [x0, yAt(rows, x0) + mortar / 2]].map(([x, y]) => [r1(x), r1(y)]) }];
    const slopes = [];
    for (const l of lines) slopes.push((l.y2 - l.y1) / (l.x2 - l.x1));
    return { stage, ctx, targets: [], rulers: lines, measure: { slopes, yTop, yBot, rows } };
  },
};

/**
 * The largest angle (degrees) between two mortar lines of a café wall, measured on the drawn lines (the
 * rulers lie on them): 0 when they all run parallel.
 */
export function fanAngle(sc) {
  const a = sc.rulers.map((l) => (Math.atan((l.y2 - l.y1) / (l.x2 - l.x1)) * 180) / Math.PI);
  return Math.max(...a) - Math.min(...a);
}

/**
 * The player's setting in 'schuif' as a fact: the adjusted target's offset from the reference when they
 * looked equal (relative for sizes, L* points / 100 for greys). Positive: set larger/longer/lighter.
 */
export const settingOf = (item, stop) => r1(offsetAt(item, stop) * 1000) / 1000;

/** Every point of a scene (the tests check they stay inside the drawing, before and after the reveal). */
export function points(sc, revealed = false) {
  const out = [];
  const add = (p, [dx, dy] = [0, 0]) => {
    if (p.k === 'line') out.push([p.x1 + dx, p.y1 + dy], [p.x2 + dx, p.y2 + dy]);
    else if (p.k === 'circle') out.push([p.cx - p.r + dx, p.cy - p.r + dy], [p.cx + p.r + dx, p.cy + p.r + dy]);
    else if (p.k === 'rect') out.push([p.x + dx, p.y + dy], [p.x + p.w + dx, p.y + p.h + dy]);
    else for (const q of p.pts) out.push([q[0] + dx, q[1] + dy]);
  };
  for (const p of [...(sc.stage ?? []), ...(revealed ? sc.rulers : [...sc.ctx])]) add(p);
  for (const t of sc.targets) for (const p of t.prims) add(p, revealed ? t.move : [0, 0]);
  return out;
}
