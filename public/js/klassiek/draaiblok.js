// Draaiblok (flag 'draaiblok'; Mark, mail 29 Dec 2026): two figures of blocks, the second one turned. Is it the
// same figure, or its mirror image? Our own generator of figures in the classic manner of the mental-rotation
// task (Shepard & Metzler 1971: a chain of cubes in straight arms with right-angle bends; drawn here orthographically):
// no figure set of anyone else is used, every figure is made here from the seed.
//
// Why there is always exactly one right answer: every figure is chiral. No proper rotation maps it onto its
// mirror image (checked on its canonical form under the 24 rotations of the cube; a rotation that maps one set
// of lattice cubes with arms along all three axes onto another must map the axes onto the axes, so the 24 are
// all there are). The right figure is either the left one turned (a proper rotation, "same") or its mirror image
// turned ("mirror"), never both.
//
// Pure maths only (no DOM): the page (draaiblok-app.js) draws what project() returns.
import { makeRng } from './rng.js';

export const DRAAIBLOK_LEVELS = ['makkelijk', 'normaal', 'moeilijk'];
export const DRAAIBLOK_LABELS = { makkelijk: 'Makkelijk', normaal: 'Normaal', moeilijk: 'Moeilijk' };
/** Items in one series (one puzzle). */
export const SERIES = 6;

/**
 * Per level: arms (straight runs after the first cube), cubes in all, and the turn. The arms run 1 to 4 steps,
 * the two ends at least 2 (a short middle arm is a kink). Chiral and without a turn of their own, that gives 62
 * different figures on Makkelijk, 136 on Normaal and 226 on Moeilijk (31, 68 and 113 shapes, each in both hands),
 * before the ways each can lie.
 *   makkelijk: four arms, 8 or 9 cubes, a turn about the upright axis of 40–140°
 *   normaal:   four arms, 9 or 10 cubes, a turn about one main axis (upright, across or towards you) of 60–180°
 *   moeilijk:  five arms, 10 cubes, a turn about any axis in space of 60–180°
 */
export const SHAPE = Object.freeze({
  makkelijk: { arms: 4, cubes: [8, 9], turn: 'upright', angle: [40, 140] },
  normaal: { arms: 4, cubes: [9, 10], turn: 'main', angle: [60, 180] },
  moeilijk: { arms: 5, cubes: [10, 10], turn: 'any', angle: [60, 180] },
});

// ---------- small linear algebra (3 × 3 matrices as arrays of rows) ----------

export const mul = (a, b) => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
export const apply = (m, v) => [0, 1, 2].map((i) => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]);
export const transpose = (m) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => m[j][i]));
export const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
  - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
export const IDENTITY = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/** The mirror: x becomes −x (an improper map, determinant −1). */
export const MIRROR = [[-1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** The rotation by `deg` degrees about the unit vector `axis` (right-handed). */
export function axisAngle(axis, deg) {
  const [x, y, z] = axis;
  const n = Math.hypot(x, y, z) || 1;
  const [u, v, w] = [x / n, y / n, z / n];
  const t = (deg * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const k = 1 - c;
  return [
    [c + u * u * k, u * v * k - w * s, u * w * k + v * s],
    [v * u * k + w * s, c + v * v * k, v * w * k - u * s],
    [w * u * k - v * s, w * v * k + u * s, c + w * w * k],
  ];
}

/** The 24 proper rotations of the cube (integer matrices, determinant +1). */
export const ROTATIONS = (() => {
  const out = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  for (const p of perms) {
    for (let signs = 0; signs < 8; signs++) {
      const m = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (j === p[i] ? ((signs >> i) & 1 ? -1 : 1) : 0)));
      if (det(m) === 1) out.push(m);
    }
  }
  return out;
})();

// quaternions [w, x, y, z] for the calm turn of the reveal
export function toQuat(m) {
  const tr = m[0][0] + m[1][1] + m[2][2];
  let q;
  if (tr > 0) {
    const s = Math.sqrt(tr + 1) * 2;
    q = [0.25 * s, (m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s];
  } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
    const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2;
    q = [(m[2][1] - m[1][2]) / s, 0.25 * s, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s];
  } else if (m[1][1] > m[2][2]) {
    const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2;
    q = [(m[0][2] - m[2][0]) / s, (m[0][1] + m[1][0]) / s, 0.25 * s, (m[1][2] + m[2][1]) / s];
  } else {
    const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2;
    q = [(m[1][0] - m[0][1]) / s, (m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, 0.25 * s];
  }
  const n = Math.hypot(...q);
  return q.map((x) => x / n);
}

export function fromQuat([w, x, y, z]) {
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
}

/** The rotation a fraction `t` of the way from `a` to `b` (both rotation matrices), along the shortest arc. */
export function slerp(a, b, t) {
  const p = toQuat(a);
  let q = toQuat(b);
  let d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3];
  if (d < 0) { q = q.map((x) => -x); d = -d; }
  if (d > 0.9995) return fromQuat(p.map((x, i) => x + (q[i] - x) * t));
  const th = Math.acos(Math.min(1, d));
  const s = Math.sin(th);
  const k0 = Math.sin((1 - t) * th) / s;
  const k1 = Math.sin(t * th) / s;
  return fromQuat(p.map((x, i) => x * k0 + q[i] * k1));
}

/** A rotation drawn evenly from all rotations (a unit quaternion from four normal numbers, Box–Muller). */
export function randomQuat(rng) {
  const u = () => (rng.next() + 1) / (2 ** 32 + 1);
  const g = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
  const q = [g(), g(), g(), g()];
  const n = Math.hypot(...q) || 1;
  return q.map((x) => x / n);
}

/** The angle in degrees between two rotations. */
export function angleBetween(a, b) {
  const r = mul(transpose(a), b);
  const c = Math.max(-1, Math.min(1, (r[0][0] + r[1][1] + r[2][2] - 1) / 2));
  return (Math.acos(c) * 180) / Math.PI;
}

// ---------- the camera ----------

/**
 * The fixed camera: a three-quarter view from the upper right (turned 32° about the upright axis, then tilted
 * 24° towards you), not exactly isometric so no two edges fall on one line. View coordinates: x right, y up,
 * z towards the viewer.
 */
export const VIEW = mul(axisAngle([1, 0, 0], 24), axisAngle([0, 1, 0], -32));
/** A mirror in the picture itself (left becomes right), in world coordinates: VIEWᵀ · diag(−1, 1, 1) · VIEW. */
export const SCREEN_MIRROR = mul(transpose(VIEW), mul(MIRROR, VIEW));
/** Top and bottom swapped in the picture, VIEWᵀ · diag(1, −1, 1) · VIEW: a mirror pose no item may come close to. */
export const SCREEN_FLIP_Y = mul(transpose(VIEW), mul([[1, 0, 0], [0, -1, 0], [0, 0, 1]], VIEW));
/** Front and back swapped (z negated), VIEWᵀ · diag(1, 1, −1) · VIEW: the same outline as the example, seen from behind. */
export const SCREEN_FLIP_Z = mul(transpose(VIEW), mul([[1, 0, 0], [0, 1, 0], [0, 0, -1]], VIEW));

// ---------- figures ----------

const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const key = (p) => p.join(',');

/** The cubes a chain of arms makes: from the origin, `len[i]` steps along `dirs[i]`. */
export function chain(dirs, lens) {
  const out = [[0, 0, 0]];
  let at = [0, 0, 0];
  dirs.forEach((d, i) => {
    for (let s = 0; s < lens[i]; s++) {
      at = [at[0] + d[0], at[1] + d[1], at[2] + d[2]];
      out.push(at);
    }
  });
  return out;
}

/**
 * The cube set moved to the origin and written as one string: each cube a number (x · 1024 + y · 32 + z, the
 * coordinates of a figure are 0 … 31 after the move), sorted. Two sets are the same up to a shift iff their
 * strings are equal.
 */
function normal(pts) {
  let mx = Infinity;
  let my = Infinity;
  let mz = Infinity;
  for (const p of pts) { if (p[0] < mx) mx = p[0]; if (p[1] < my) my = p[1]; if (p[2] < mz) mz = p[2]; }
  return pts.map((p) => (p[0] - mx) * 1024 + (p[1] - my) * 32 + (p[2] - mz)).sort((a, b) => a - b).join(',');
}

// a figure is asked for its form again and again while a series is made: kept per cube list
const canonCache = new WeakMap();

/** The figure's canonical form: the least of its 24 turned copies, each moved to the origin. */
export function canon(cubes) {
  const kept = canonCache.get(cubes);
  if (kept) return kept;
  let best = null;
  for (const r of ROTATIONS) {
    const s = normal(cubes.map((c) => apply(r, c)));
    if (best === null || s < best) best = s;
  }
  canonCache.set(cubes, best);
  return best;
}

const mirrorCache = new WeakMap();
/** The mirror image (x becomes −x); the same list for the same figure, so its form is worked out once. */
export const mirrored = (cubes) => {
  let m = mirrorCache.get(cubes);
  if (!m) { m = cubes.map((c) => apply(MIRROR, c)); mirrorCache.set(cubes, m); }
  return m;
};
/** True when no rotation turns the figure into its own mirror image. */
export const isChiral = (cubes) => canon(cubes) !== canon(mirrored(cubes));

/**
 * The proper rotations (of the 24) that map the figure onto itself: only the identity for an asymmetric figure.
 * A figure with a turn of its own (a 2-fold symmetry) looks the same in two poses, so a turn that seems big could
 * be small; such figures are not used.
 */
export function symmetries(cubes) {
  const self = normal(cubes);
  return ROTATIONS.filter((r) => normal(cubes.map((c) => apply(r, c))) === self);
}

/** True when every cube is new and only neighbours along the chain touch face to face (no loop, no clump). */
export function selfAvoiding(cubes) {
  const seen = new Map(cubes.map((c, i) => [key(c), i]));
  if (seen.size !== cubes.length) return false;
  for (const [i, c] of cubes.entries()) {
    for (const d of AXES) {
      const j = seen.get(key([c[0] + d[0], c[1] + d[1], c[2] + d[2]]));
      if (j !== undefined && Math.abs(j - i) !== 1) return false;
    }
  }
  return true;
}

/** The axes (0, 1, 2) the figure's arms run along: all three for a figure that is truly three-dimensional. */
export function axesUsed(cubes) {
  const used = new Set();
  for (let i = 1; i < cubes.length; i++) {
    const d = cubes[i].map((v, k) => v - cubes[i - 1][k]);
    used.add(d.findIndex((v) => v !== 0));
  }
  return used;
}

/** Arm lengths that add up to `total` steps: each 1 to 4, the first and the last at least 2. */
function armLengths(rng, arms, total) {
  for (let t = 0; t < 400; t++) {
    const lens = Array.from({ length: arms }, (_, i) => (i === 0 || i === arms - 1 ? 2 + rng.int(3) : 1 + rng.int(4)));
    if (lens.reduce((a, b) => a + b, 0) === total) return lens;
  }
  return null;
}

/** A chiral, self-avoiding, truly 3D figure for `level` (a list of integer cube positions along the chain). */
export function makeFigure(rng, level) {
  const sh = SHAPE[level];
  for (let tries = 0; tries < 500; tries++) {
    const n = sh.cubes[0] + rng.int(sh.cubes[1] - sh.cubes[0] + 1);
    const lens = armLengths(rng, sh.arms, n - 1);
    if (!lens) continue;
    const dirs = [rng.pick(AXES)];
    while (dirs.length < sh.arms) {
      const prev = dirs[dirs.length - 1];
      // each bend a right angle: the next arm runs along another axis
      dirs.push(rng.pick(AXES.filter((d) => d[0] * prev[0] + d[1] * prev[1] + d[2] * prev[2] === 0)));
    }
    const cubes = chain(dirs, lens);
    if (!selfAvoiding(cubes) || axesUsed(cubes).size !== 3 || !isChiral(cubes) || symmetries(cubes).length !== 1) continue;
    return { cubes, dirs, lens };
  }
  throw new Error('draaiblok: no figure');
}

/** The figure moved so its middle (the mean of its cube centres) is at the origin: it turns about that point. */
export function centred(cubes) {
  const c = [0, 1, 2].map((i) => cubes.reduce((a, p) => a + p[i], 0) / cubes.length);
  return cubes.map((p) => p.map((v, i) => v - c[i]));
}

/** The radius of the ball that holds the figure in every orientation (centre to the farthest cube corner). */
export function radius(cubes) {
  const pts = centred(cubes);
  let r = 0;
  for (const p of pts) for (const sx of [-0.5, 0.5]) for (const sy of [-0.5, 0.5]) for (const sz of [-0.5, 0.5]) r = Math.max(r, Math.hypot(p[0] + sx, p[1] + sy, p[2] + sz));
  return r;
}

// ---------- the picture: orthographic projection, painter's order ----------

const FACES = [
  { n: [1, 0, 0], c: [[0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5]] },
  { n: [-1, 0, 0], c: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
  { n: [0, 1, 0], c: [[-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5]] },
  { n: [0, -1, 0], c: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] },
  { n: [0, 0, 1], c: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
  { n: [0, 0, -1], c: [[-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5]] },
];
/** The default light, from the upper left and towards the viewer (view coordinates). */
export const LIGHT = (() => { const l = [-0.45, 0.8, 0.55]; const n = Math.hypot(...l); return l.map((x) => x / n); })();
/** The lights an item may pick from: from above and in front, any side (view coordinates, unit length). */
export const LIGHTS = (() => {
  const out = [];
  for (let el = 25; el <= 70; el += 15) {
    for (let az = -75; az <= 75; az += 15) {
      const e = (el * Math.PI) / 180;
      const a = (az * Math.PI) / 180;
      // elevation above the picture's horizon, azimuth left (−) to right (+) of the line of sight
      out.push([Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]);
    }
  }
  return out;
})();

/** A face's tone, 0 (dark) to 100 (lit): how much it faces `light`, as the page mixes it (draaiblok-app.js). */
export const tone = (litness) => Math.round(Math.min(1, Math.max(0, (litness - 0.1) / 0.8)) * 50) * 2;

/**
 * How far apart the tones of the face directions the viewer sees are, at the worst pair (0–100): a cube shows
 * up to three directions, and two of them in nearly one tone let the depth flip (a Necker cube). Directions seen
 * almost edge-on (a sliver) do not count.
 */
export function toneSpread(rot, light = LIGHT, view = VIEW) {
  const m = mul(view, rot);
  const tones = [];
  for (const f of FACES) {
    const nv = apply(m, f.n);
    if (nv[2] <= 0.15) continue;
    tones.push(tone(Math.max(0, nv[0] * light[0] + nv[1] * light[1] + nv[2] * light[2])));
  }
  tones.sort((a, b) => a - b);
  let spread = 100;
  for (let i = 1; i < tones.length; i++) spread = Math.min(spread, tones[i] - tones[i - 1]);
  return spread;
}
/** The least spread of tones an item's figures show, at their starts and at the reveal's end. */
export const MIN_SPREAD = 25;

/**
 * The faces to draw of `cubes` (object coordinates, any order) turned by `rot` (world) and seen by `view`:
 * [{ pts: [[x, y] × 4] (screen units: x right, y down), light (0 dark … 1 lit), cube (index), z }], far ones
 * first. Only faces turned towards the viewer whose neighbour cell is empty. Equal cubes on one grid, seen
 * orthographically: drawing them far to near by their centres' depth is a correct painter's order.
 */
export function project(cubes, rot, view = VIEW, light = LIGHT) {
  const m = mul(view, rot);
  const pts = centred(cubes);
  const has = new Set(cubes.map(key));
  const order = pts.map((p, i) => ({ i, z: apply(m, p)[2] })).sort((a, b) => a.z - b.z);
  const out = [];
  for (const { i, z } of order) {
    for (const f of FACES) {
      const nv = apply(m, f.n);
      if (nv[2] <= 1e-6) continue;
      if (has.has(key(cubes[i].map((v, k) => v + f.n[k])))) continue;
      const corners = f.c.map((c) => apply(m, [pts[i][0] + c[0], pts[i][1] + c[1], pts[i][2] + c[2]]));
      const lit = Math.max(0, nv[0] * light[0] + nv[1] * light[1] + nv[2] * light[2]);
      out.push({ pts: corners.map((p) => [p[0], -p[1]]), light: lit, cube: i, z });
    }
  }
  return out;
}

function inside(pt, poly) {
  let ok = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) ok = !ok;
  }
  return ok;
}

/** How much of each cube shows (in square units of the picture), measured on a fine raster of the faces. */
export function visibleArea(faces, n, res = 6) {
  const area = new Array(n).fill(0);
  if (!faces.length) return area;
  const box = faces.map((f) => {
    const xs = f.pts.map((p) => p[0]);
    const ys = f.pts.map((p) => p[1]);
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  });
  const [x0, x1, y0, y1] = [Math.min(...box.map((b) => b[0])), Math.max(...box.map((b) => b[1])), Math.min(...box.map((b) => b[2])), Math.max(...box.map((b) => b[3]))];
  const step = 1 / res;
  for (let y = y0 + step / 2; y < y1; y += step) {
    for (let x = x0 + step / 2; x < x1; x += step) {
      for (let k = faces.length - 1; k >= 0; k--) {
        const b = box[k];
        if (x < b[0] || x > b[1] || y < b[2] || y > b[3]) continue;
        if (inside([x, y], faces[k].pts)) { area[faces[k].cube] += step * step; break; }
      }
    }
  }
  return area;
}

/**
 * Whether the figure reads clearly when turned by `rot`: no arm points nearly at the viewer (its picture at
 * least `minArm` of its length) and every cube shows at least `minArea` square units.
 */
export function readable(cubes, rot, { minArm = 0.5, minArea = 0.2, view = VIEW } = {}) {
  const m = mul(view, rot);
  for (const a of [0, 1, 2]) {
    if (![...axesUsed(cubes)].includes(a)) continue;
    const v = apply(m, [0, 1, 2].map((i) => (i === a ? 1 : 0)));
    if (Math.hypot(v[0], v[1]) < minArm) return false;
  }
  const area = visibleArea(project(cubes, rot, view), cubes.length);
  return area.every((x) => x >= minArea);
}

// ---------- the items ----------

const ANSWERS = ['same', 'mirror'];
export { ANSWERS };

/**
 * One item: { level, cubes (the left figure), right (the right figure's cubes: the same or the mirror image),
 * answer ('same' | 'mirror'), base (the left figure's orientation), start (the right one's), turn (world
 * rotation: start = turn · base), axis, angle (degrees), end (the right figure's orientation after the reveal:
 * the left one's for "same", its mirror in the picture for "mirror") }.
 */
export function makeItem(seed, level, index = 0, want = null, used = new Set()) {
  const lv = SHAPE[level] ? level : 'makkelijk';
  const sh = SHAPE[lv];
  const rng = makeRng(`draaiblok:${lv}:${seed}:${index}`);
  // the answer and the turn are drawn first, each on its own, and never drawn again because of the figure: so
  // neither can tell anything about the other (no answer is likelier at some angle or axis)
  const answer = want ?? rng.pick(ANSWERS);
  let axis;
  if (sh.turn === 'upright') axis = [0, 1, 0];
  else if (sh.turn === 'main') axis = rng.pick([[0, 1, 0], VIEW[0], VIEW[2]]); // upright, across the picture, along the line of sight
  else {
    // a direction spread evenly over the sphere
    const u = (rng.next() / 2 ** 32) * 2 - 1;
    const t = (rng.next() / 2 ** 32) * 2 * Math.PI;
    const s = Math.sqrt(1 - u * u);
    axis = [s * Math.cos(t), u, s * Math.sin(t)];
  }
  // the axis is kept (so the three main axes stay one third each on Normaal); only the angle is drawn again, in
  // the rare case that no figure reads clearly at it
  for (let turns = 0; turns < 50; turns++) {
    const angle = sh.angle[0] + rng.int(sh.angle[1] - sh.angle[0] + 1);
    const sign = rng.int(2) ? 1 : -1;
    const turn = axisAngle(axis, sign * angle);
    // a turn that would start a mirror image close to a plain flip of the example's picture (top-bottom, or
    // front-back: the same outline) is never used, whatever the answer: that check depends on the turn alone
    // (flipDistance)
    if (flipDistance(turn) < MIN_TURN) continue;
    // then a figure and its lying (base) that read clearly, for this answer, from where they start
    for (let tries = 0; tries < 600; tries++) {
      const { cubes } = makeFigure(rng, lv);
      // never the same figure (or its mirror image) twice in one series
      if (used.has(canon(cubes)) || used.has(canon(mirrored(cubes)))) continue;
      const right = answer === 'same' ? cubes.map((c) => c.slice()) : mirrored(cubes);
      // how the example lies: one of the cube's 24 positions, then turned about the upright axis by any angle (with
      // the camera fixed, a figure square to it reads well only near a quarter turn; a free heading lets every
      // turn of the level find a pose in which both figures read clearly)
      const base = sh.turn === 'upright'
        ? mul(axisAngle([0, 1, 0], rng.int(360)), rng.pick(ROTATIONS))
        // Normaal and Moeilijk: the example lies any way at all (a rotation drawn evenly from all of them)
        : fromQuat(randomQuat(rng));
      const end = endPose({ answer, base });
      const start = mul(turn, end);
      if (!readable(cubes, base) || !readable(right, start)) continue;
      // the light: the one that keeps a cube's visible sides furthest apart in tone, in every pose shown (the
      // example, both possible starts and ends: the tones depend on the pose alone, so this favours no answer)
      const poses = [base, mul(turn, endPose({ answer: 'same', base })), mul(turn, endPose({ answer: 'mirror', base })), endPose({ answer: 'mirror', base })];
      let light = null;
      let best = -1;
      for (const l of LIGHTS) {
        const sp = Math.min(...poses.map((p) => toneSpread(p, l)));
        if (sp > best) { best = sp; light = l; }
      }
      if (best < MIN_SPREAD) continue;
      return { level: lv, index, cubes, right, answer, base, start, turn, axis, angle, end, light, redrawn: turns };
    }
  }
  throw new Error('draaiblok: no item');
}

/**
 * How far a mirror image turned by `turn` starts from the nearest plain flip of the example's picture (degrees):
 * top and bottom swapped, or front and back swapped (which keeps the very outline). The start is
 * turn · SCREEN_MIRROR · base · MIRROR and a flip F · base · MIRROR; base · MIRROR drops out of the angle between
 * them, so it depends on the turn alone (and the same check holds for either answer).
 */
export const flipDistance = (turn) => Math.min(
  angleBetween(mul(turn, SCREEN_MIRROR), SCREEN_FLIP_Y),
  angleBetween(mul(turn, SCREEN_MIRROR), SCREEN_FLIP_Z),
);

/** The least turn between the start of the right figure and any pose that would give the answer away (degrees). */
export const MIN_TURN = 40;

/**
 * The right figure's orientation after the reveal: the example's own for "same"; for "mirror" the example's
 * mirror image in the picture, across an upright line (left and right swapped).
 */
export function endPose({ answer, base }) {
  return answer === 'same' ? base : mul(SCREEN_MIRROR, mul(base, MIRROR));
}

/**
 * The series of one puzzle: SERIES items, at least two of each answer (so neither answer is a safe bet), in an
 * order the seed decides.
 */
export function makeSeries(seed, level) {
  const rng = makeRng(`draaiblok-series:${level}:${seed}`);
  const same = 2 + rng.int(SERIES - 3); // 2 … SERIES-2
  const answers = rng.shuffle(Array.from({ length: SERIES }, (_, i) => (i < same ? 'same' : 'mirror')));
  const used = new Set();
  return answers.map((a, i) => {
    const it = makeItem(seed, level, i, a, used);
    used.add(canon(it.cubes));
    used.add(canon(mirrored(it.cubes)));
    return it;
  });
}

/** Whether `choice` ('same' | 'mirror') is right for `item`, from the figures themselves (not the stored key). */
export function isRight(item, choice) {
  const same = canon(item.right) === canon(item.cubes);
  return choice === (same ? 'same' : 'mirror');
}
