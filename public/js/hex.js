// Hex geometry shared by the game (browser) and the generator/validator (Node).
// Tiles live on a hexagon of `rings` rings around a centre tile, in axial
// coordinates (q, r). Tile indices are row-major: by r, then by q.
//   rings 2 -> 19 tiles, rings 3 -> 37 tiles.

export const DIRECTIONS = [
  [1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1],
];

const layoutCache = new Map();

/** Tiles and adjacency for a hexagon with `rings` rings. Cached per ring count. */
export function layout(rings) {
  if (layoutCache.has(rings)) return layoutCache.get(rings);
  const tiles = [];
  for (let r = -rings; r <= rings; r++) {
    for (let q = -rings; q <= rings; q++) {
      const s = -q - r;
      if (Math.abs(s) <= rings) tiles.push({ q, r });
    }
  }
  const index = new Map(tiles.map((t, i) => [`${t.q},${t.r}`, i]));
  const neighbours = tiles.map(({ q, r }) =>
    DIRECTIONS.map(([dq, dr]) => index.get(`${q + dq},${r + dr}`)).filter((i) => i !== undefined),
  );
  const result = { rings, tiles, neighbours, size: tiles.length };
  layoutCache.set(rings, result);
  return result;
}

export function tileCount(rings) {
  return 3 * rings * (rings + 1) + 1;
}

export function areAdjacent(lay, a, b) {
  return lay.neighbours[a].includes(b);
}

/** Pixel centre of a tile for pointy-top hexes of circumradius `size`. */
export function tileCenter(tile, size) {
  return {
    x: size * Math.sqrt(3) * (tile.q + tile.r / 2),
    y: size * 1.5 * tile.r,
  };
}

/** Corner points of a pointy-top hex at (cx, cy). */
export function hexCorners(cx, cy, size) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    pts.push([cx + size * Math.cos(a), cy + size * Math.sin(a)]);
  }
  return pts;
}

/** True when `path` is a valid word path on `grid`: adjacent steps, no tile twice, letters spell `word`. */
export function isValidPath(lay, grid, path, word) {
  if (!Array.isArray(path) || path.length !== word.length) return false;
  const seen = new Set();
  for (let i = 0; i < path.length; i++) {
    const t = path[i];
    if (!Number.isInteger(t) || t < 0 || t >= lay.size || seen.has(t)) return false;
    if (grid[t] !== word[i]) return false;
    if (i > 0 && !areAdjacent(lay, path[i - 1], t)) return false;
    seen.add(t);
  }
  return true;
}

/**
 * Find a path on `grid` spelling `word` (each tile at most once). Returns the
 * tile indices or null. `prefer` (optional) is a path to stay close to: a path
 * that extends it is tried first, which keeps typed highlights stable.
 */
export function findPath(lay, grid, word, prefer = null) {
  if (!word) return [];
  if (prefer && prefer.length && prefer.length <= word.length) {
    const head = word.slice(0, prefer.length);
    if (isValidPath(lay, grid, prefer, head)) {
      const rest = extend(lay, grid, word, [...prefer], new Set(prefer));
      if (rest) return rest;
    }
  }
  for (let start = 0; start < lay.size; start++) {
    if (grid[start] !== word[0]) continue;
    const found = extend(lay, grid, word, [start], new Set([start]));
    if (found) return found;
  }
  return null;
}

function extend(lay, grid, word, path, used) {
  if (path.length === word.length) return path;
  const last = path[path.length - 1];
  const want = word[path.length];
  for (const n of lay.neighbours[last]) {
    if (used.has(n) || grid[n] !== want) continue;
    path.push(n);
    used.add(n);
    const done = extend(lay, grid, word, path, used);
    if (done) return done;
    path.pop();
    used.delete(n);
  }
  return null;
}
