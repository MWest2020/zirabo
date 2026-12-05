#!/usr/bin/env node
// Renders the static parts of the share image once, at build time, and writes them as data for
// the OG Pages Function (functions/_lib/og-assets.js) plus the default image
// (public/img/og-default.png). The function then only stamps digits, a level badge and coloured
// squares on a copy of the base picture, which keeps it fast and free of font or image libraries.
//
//   node scripts/build-og-assets.mjs        (needs Playwright's Chromium; output is committed)
//
// The glyphs are drawn with DejaVu Sans Bold (Bitstream Vera licence: free to use, and here
// only rendered into pixels, the font itself is not shipped).
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from '../functions/_lib/png.js';
import { DIFFICULTIES, DIFFICULTY_LABELS } from '../public/js/difficulty.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const W = 1200;
const H = 627;
const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const GLYPHS = '0123456789#/.·savg ';

const COLORS = {
  honey: '#f5b428',
  honeyDeep: '#e3a019',
  comb: '#fbd679',
  edge: '#c98612',
  cream: '#fff4d6',
  ink: '#2b1a07',
  inkSoft: '#6b4a1c',
  good: '#3a9d5d',
  slow: '#e0ac00',
  miss: '#3a332b',
  level: '#a86400',
};

// Where the function draws (all inside the cream card, which is one flat colour).
const LAYOUT = {
  card: { x: 412, y: 70, w: 744, h: 487 },
  numberX: 0, // filled in after measuring "Honeybomb "
  numberY: 116, // top of the glyph box for line 1
  line2X: 456,
  line2Y: 214,
  squaresX: 456,
  squaresY: 300,
  sq: 70,
  gap: 14,
  glyphSize: 60,
  // Level badge (pips + name, e.g. "●●○ Normaal") between the squares and the closing line.
  levelX: 456,
  levelY: 398,
  levelSize: 40,
  closingY: 468,
};

// One badge per language and level: 1, 2 or 3 filled hexagons out of 3, then the name.
const BADGES = Object.entries(DIFFICULTY_LABELS).flatMap(([lang, labels]) =>
  DIFFICULTIES.map((level, i) => ({ key: `${lang}:${level}`, pips: i + 1, text: labels[level] })));

async function render() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const logo = readFileSync(join(ROOT, 'public/img/logo.svg'), 'utf8');
  await page.setContent('<!doctype html><canvas id="c"></canvas>');
  const out = await page.evaluate(async ({ W, H, FONT, GLYPHS, C, L, logo, BADGES }) => {
    const c = document.getElementById('c');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const hexPath = (cx, cy, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 180) * (60 * i - 30);
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };
    const drawBase = (withCardText, closing = 'Can you beat it?') => {
      ctx.fillStyle = C.honey;
      ctx.fillRect(0, 0, W, H);
      // A faint honeycomb across the background.
      ctx.strokeStyle = C.honeyDeep;
      ctx.lineWidth = 3;
      const r = 46;
      for (let row = -1; row < 10; row++) {
        for (let col = -1; col < 16; col++) {
          const x = col * r * Math.sqrt(3) + (row % 2 ? r * Math.sqrt(3) / 2 : 0);
          const y = row * r * 1.5;
          hexPath(x, y, r);
          ctx.stroke();
        }
      }
      // Card.
      const { x, y, w, h } = L.card;
      ctx.fillStyle = C.cream;
      ctx.strokeStyle = C.edge;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 28);
      ctx.fill();
      ctx.stroke();
      // Footer line on the honey.
      ctx.fillStyle = C.ink;
      ctx.font = `bold 30px ${FONT}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText('Sniff out the words before it blows.', 48, 604);
      if (withCardText) {
        ctx.font = `bold ${L.glyphSize}px ${FONT}`;
        ctx.textBaseline = 'top';
        ctx.fillStyle = C.ink;
        ctx.fillText('Honeybomb ', L.line2X, L.numberY);
        ctx.font = `bold 46px ${FONT}`;
        ctx.fillStyle = C.inkSoft;
        ctx.fillText(closing, L.line2X, L.closingY);
      }
    };
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(logo);
    await img.decode();

    drawBase(true);
    ctx.drawImage(img, 44, 128, 320, 320);
    ctx.font = `bold ${L.glyphSize}px ${FONT}`;
    const numberX = L.line2X + ctx.measureText('Honeybomb ').width;
    const base = ctx.getImageData(0, 0, W, H).data;

    // Default image: same picture with a line of its own instead of a score.
    drawBase(true, 'New puzzle every day.');
    ctx.drawImage(img, 44, 128, 320, 320);
    ctx.font = `bold 50px ${FONT}`;
    ctx.fillStyle = C.ink;
    ctx.textBaseline = 'top';
    ctx.fillText('A daily word game', L.line2X, 224);
    ctx.fillText('on a honeycomb.', L.line2X, 290);
    const fallback = ctx.getImageData(0, 0, W, H).data;

    // Glyphs: white on transparent, alpha = coverage.
    ctx.clearRect(0, 0, W, H);
    ctx.font = `bold ${L.glyphSize}px ${FONT}`;
    ctx.textBaseline = 'top';
    const glyphs = {};
    const gh = Math.ceil(L.glyphSize * 1.25);
    for (const ch of GLYPHS) {
      const adv = Math.ceil(ctx.measureText(ch).width);
      ctx.clearRect(0, 0, 200, 200);
      ctx.fillStyle = '#fff';
      ctx.fillText(ch, 0, 0);
      const d = ctx.getImageData(0, 0, Math.max(1, adv), gh).data;
      const alpha = [];
      for (let i = 3; i < d.length; i += 4) alpha.push(d[i]);
      glyphs[ch] = { w: Math.max(1, adv), h: gh, adv, alpha };
    }
    // Rounded square mask for the result squares.
    ctx.clearRect(0, 0, 200, 200);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(0, 0, L.sq, L.sq, 12);
    ctx.fill();
    const sd = ctx.getImageData(0, 0, L.sq, L.sq).data;
    const square = [];
    for (let i = 3; i < sd.length; i += 4) square.push(sd[i]);
    // Level badges: coverage masks like the glyphs.
    const badges = {};
    const bh = Math.ceil(L.levelSize * 1.3);
    for (const b of BADGES) {
      ctx.clearRect(0, 0, W, 200);
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      const r = L.levelSize * 0.36;
      let x = r + 3;
      for (let i = 0; i < 3; i++) {
        if (i < b.pips) { hexPath(x, bh / 2, r + 2); ctx.fill(); } else { hexPath(x, bh / 2, r); ctx.stroke(); }
        x += r * 2 + 4;
      }
      x += 10;
      ctx.font = `bold ${L.levelSize}px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(b.text, x, bh / 2 + 2);
      const w = Math.ceil(x + ctx.measureText(b.text).width + 2);
      const d = ctx.getImageData(0, 0, w, bh).data;
      const alpha = [];
      for (let i = 3; i < d.length; i += 4) alpha.push(d[i]);
      badges[b.key] = { w, h: bh, alpha };
    }
    return { base: Array.from(base), fallback: Array.from(fallback), glyphs, square, badges, numberX };
  }, { W, H, FONT, GLYPHS, C: COLORS, L: LAYOUT, logo, BADGES });
  await browser.close();
  return out;
}

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** Median-cut quantisation of RGBA pixels to at most `k` colours. Returns [palette, indices]. */
function quantise(rgba, k) {
  const counts = new Map();
  for (let i = 0; i < rgba.length; i += 4) {
    const key = (rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2];
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  let boxes = [[...counts.entries()].map(([key, n]) => [key >> 16, (key >> 8) & 255, key & 255, n])];
  const range = (box, c) => {
    let lo = 255; let hi = 0;
    for (const p of box) { if (p[c] < lo) lo = p[c]; if (p[c] > hi) hi = p[c]; }
    return hi - lo;
  };
  while (boxes.length < k) {
    let best = -1; let bestScore = 0; let bestC = 0;
    boxes.forEach((b, i) => {
      if (b.length < 2) return;
      for (let c = 0; c < 3; c++) {
        const score = range(b, c) * Math.log2(1 + b.reduce((a, p) => a + p[3], 0));
        if (score > bestScore) { bestScore = score; best = i; bestC = c; }
      }
    });
    if (best < 0) break;
    const b = boxes[best].sort((p, q) => p[bestC] - q[bestC]);
    const total = b.reduce((a, p) => a + p[3], 0);
    let acc = 0; let cut = 1;
    for (let i = 0; i < b.length; i++) { acc += b[i][3]; if (acc >= total / 2) { cut = Math.max(1, Math.min(b.length - 1, i + 1)); break; } }
    boxes.splice(best, 1, b.slice(0, cut), b.slice(cut));
  }
  const palette = boxes.map((b) => {
    const n = b.reduce((a, p) => a + p[3], 0);
    return [0, 1, 2].map((c) => Math.round(b.reduce((a, p) => a + p[c] * p[3], 0) / n));
  });
  const cache = new Map();
  const nearest = (r, g, bl) => {
    const key = (r << 16) | (g << 8) | bl;
    if (cache.has(key)) return cache.get(key);
    let bi = 0; let bd = Infinity;
    palette.forEach(([pr, pg, pb], i) => {
      const d = (pr - r) ** 2 + (pg - g) ** 2 + (pb - bl) ** 2;
      if (d < bd) { bd = d; bi = i; }
    });
    cache.set(key, bi);
    return bi;
  };
  const idx = new Uint8Array(rgba.length / 4);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) idx[j] = nearest(rgba[i], rgba[i + 1], rgba[i + 2]);
  return [palette, idx, nearest];
}

const out = await render();
const BASE_COLORS = 176;
const [basePalette, baseIdx, nearest] = quantise(out.base, BASE_COLORS);
while (basePalette.length < BASE_COLORS) basePalette.push([0, 0, 0]);
// The card colour must be exact so the ramps blend into it.
const cream = hexToRgb(COLORS.cream);
const creamIdx = nearest(...cream);
basePalette[creamIdx] = cream;
const ramp = (to) => Array.from({ length: 16 }, (_, k) => cream.map((c, i) => Math.round(c + (to[i] - c) * (k / 15))));
const RAMPS = { level: 176, ink: 192, good: 208, slow: 224, miss: 240 };
const palette = [
  ...basePalette,
  ...ramp(hexToRgb(COLORS.level)),
  ...ramp(hexToRgb(COLORS.ink)),
  ...ramp(hexToRgb(COLORS.good)),
  ...ramp(hexToRgb(COLORS.slow)),
  ...ramp(hexToRgb(COLORS.miss)),
];
const pack4 = (alpha) => {
  // 4-bit coverage, two pixels per byte.
  const bytes = new Uint8Array(Math.ceil(alpha.length / 2));
  alpha.forEach((a, i) => {
    const v = Math.round(a / 17);
    bytes[i >> 1] |= i & 1 ? v : v << 4;
  });
  return Buffer.from(bytes).toString('base64');
};
const glyphs = {};
for (const [ch, g] of Object.entries(out.glyphs)) glyphs[ch] = { w: g.w, h: g.h, adv: g.adv, data: pack4(g.alpha) };
const badges = {};
for (const [k, b] of Object.entries(out.badges)) badges[k] = { w: b.w, h: b.h, data: pack4(b.alpha) };
const layout = { ...LAYOUT, numberX: Math.round(out.numberX), ramps: RAMPS, width: W, height: H };

const js = `// Generated by scripts/build-og-assets.mjs. Do not edit by hand.
// Base picture of the share image as palette indices (zlib), its palette, glyph coverage masks
// (4 bits per pixel) for the characters the function writes, the level badges, and the layout.
export const LAYOUT = ${JSON.stringify(layout)};
export const BADGES = ${JSON.stringify(badges)};
export const PALETTE = '${Buffer.from(palette.flat()).toString('base64')}';
export const BASE = '${deflateSync(Buffer.from(baseIdx), { level: 9 }).toString('base64')}';
export const GLYPHS = ${JSON.stringify(glyphs)};
export const SQUARE = '${pack4(out.square)}';
`;
mkdirSync(join(ROOT, 'functions/_lib'), { recursive: true });
writeFileSync(join(ROOT, 'functions/_lib/og-assets.js'), js);

// Default share image (static file), quantised the same way.
const [fbPalette, fbIdx] = quantise(out.fallback, 256);
const png = await encodePng(W, H, fbPalette, fbIdx);
mkdirSync(join(ROOT, 'public/img'), { recursive: true });
writeFileSync(join(ROOT, 'public/img/og-default.png'), png);
console.log(`og-assets.js ${(js.length / 1024).toFixed(0)} KB, og-default.png ${(png.length / 1024).toFixed(0)} KB`);
