// Draws the share image for a puzzle number and a decoded result: the build-time base picture
// plus the number, the level badge, "6/8 · 3.8s avg" and one square per word. Only digits, fixed characters
// and colours are drawn: nothing from the puzzle itself.
import { LAYOUT, PALETTE, BASE, GLYPHS, SQUARE, BADGES } from './og-assets.js';
import { encodePngRaw, toScanlines, zlibInflate } from './png.js';

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

let cached = null;
async function assets() {
  if (cached) return cached;
  const pal = b64(PALETTE);
  const palette = [];
  for (let i = 0; i < pal.length; i += 3) palette.push([pal[i], pal[i + 1], pal[i + 2]]);
  // Kept as PNG scanlines (a filter byte before each row) so a request only copies and stamps.
  const base = toScanlines(LAYOUT.width, LAYOUT.height, await zlibInflate(b64(BASE)));
  const glyphs = {};
  for (const [ch, g] of Object.entries(GLYPHS)) glyphs[ch] = { ...g, bits: b64(g.data) };
  const badges = {};
  for (const [k, g] of Object.entries(BADGES)) badges[k] = { ...g, bits: b64(g.data) };
  cached = { palette, base, glyphs, badges, square: b64(SQUARE) };
  return cached;
}

const coverage = (bits, i) => (i & 1 ? bits[i >> 1] & 15 : bits[i >> 1] >> 4);

function stamp(img, W, bits, w, h, x0, y0, rampStart) {
  const H = LAYOUT.height;
  for (let y = 0; y < h; y++) {
    if (y0 + y < 0 || y0 + y >= H) continue;
    for (let x = 0; x < w; x++) {
      if (x0 + x < 0 || x0 + x >= W) continue; // never touch the next row or its filter byte
      const c = coverage(bits, y * w + x);
      if (c) img[(y0 + y) * (W + 1) + 1 + x0 + x] = rampStart + c;
    }
  }
}

function text(img, A, s, x, y) {
  const W = LAYOUT.width;
  for (const ch of s) {
    const g = A.glyphs[ch];
    if (!g) continue;
    stamp(img, W, g.bits, g.w, g.h, x, y, LAYOUT.ramps.ink);
    x += g.adv;
  }
  return x;
}

/**
 * @param result null or { found, total, avgTenths, statuses } (from decodeResult)
 * @param level null or a level id (from decodeLevel); lang picks the language of its name
 */
export async function renderOg(n, result, level = null, lang = 'en') {
  const A = await assets();
  const img = new Uint8Array(A.base);
  text(img, A, `#${n}`, LAYOUT.numberX, LAYOUT.numberY);
  const badge = level && (A.badges[`${lang}:${level}`] || A.badges[`en:${level}`]);
  if (badge) stamp(img, LAYOUT.width, badge.bits, badge.w, badge.h, LAYOUT.levelX, LAYOUT.levelY, LAYOUT.ramps.level);
  if (result) {
    const avg = result.found ? ` · ${(result.avgTenths / 10).toFixed(1)}s avg` : '';
    text(img, A, `${result.found}/${result.total}${avg}`, LAYOUT.line2X, LAYOUT.line2Y);
    const ramp = { g: LAYOUT.ramps.good, y: LAYOUT.ramps.slow, x: LAYOUT.ramps.miss };
    // Eight squares fit on the card; decodeResult accepts at most MAX_WORDS (8) words.
    const step = LAYOUT.sq + LAYOUT.gap;
    [...result.statuses].forEach((st, i) => {
      stamp(img, LAYOUT.width, A.square, LAYOUT.sq, LAYOUT.sq, LAYOUT.squaresX + i * step, LAYOUT.squaresY, ramp[st]);
    });
  }
  return encodePngRaw(LAYOUT.width, LAYOUT.height, A.palette, img);
}
