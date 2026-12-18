#!/usr/bin/env node
// The iOS app's icon and launch screen (docs/how-to/ios.md), rendered from the same drawings as the
// Android app's (design/app/background.svg and foreground.svg; scripts/app-icons.mjs). Run after
// changing a drawing, then commit the PNGs:
//
//   npm run ios:icons        (Playwright's Chromium renders; npx playwright install chromium first)
//
// Writes ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png (1024 x 1024, square: iOS
// rounds the corners itself) and the three Splash.imageset/splash-2732x2732*.png (the icon in the
// middle of Cortibo's paper colour). The App Store refuses an app icon with an alpha channel, so every
// PNG is written as RGB (opaqueRgb below).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync, inflateSync } from 'node:zlib';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = join(ROOT, 'ios/App/App/Assets.xcassets');
const svg = (name) => readFileSync(join(ROOT, 'design/app', name), 'utf8');
const uri = (text) => `data:image/svg+xml;base64,${Buffer.from(text).toString('base64')}`;
const PAPER = '#f4f1ea';

// A 108-unit layer shown at `size` px: the middle 72 units, as the Android legacy icon (app-icons.mjs).
const icon = (size, radius = 0) => {
  const inner = (size * 108) / 72;
  const off = (size - inner) / 2;
  return `<div style="width:${size}px;height:${size}px;overflow:hidden;border-radius:${radius}px;position:relative">
    <img src="${uri(svg('background.svg'))}" style="position:absolute;left:${off}px;top:${off}px;width:${inner}px;height:${inner}px">
    <img src="${uri(svg('foreground.svg'))}" style="position:absolute;left:${off}px;top:${off}px;width:${inner}px;height:${inner}px"></div>`;
};
const splash = (s) => `<div style="width:${s}px;height:${s}px;background:${PAPER};display:flex;align-items:center;justify-content:center">
  ${icon(Math.round(s * 0.18), Math.round(s * 0.18 * 0.22))}</div>`;

// ---------- PNG: RGBA (what the browser gives) to RGB, so there is no alpha channel ----------

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
const crc32 = (buf) => {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'latin1');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};

/** An 8-bit RGBA PNG as an RGB PNG, composited on white where it is not opaque (an RGB PNG stays as it is). */
export function opaqueRgb(png) {
  let pos = 8;
  let w = 0;
  let h = 0;
  const idat = [];
  while (pos < png.length) {
    const len = png.readUInt32BE(pos);
    const type = png.toString('latin1', pos + 4, pos + 8);
    const data = png.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      if (data[8] === 8 && data[9] === 2) return png; // RGB already: no alpha channel
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('expected an 8-bit RGB or RGBA PNG without interlace');
    } else if (type === 'IDAT') idat.push(data);
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * 4;
  const prev = Buffer.alloc(stride);
  const line = Buffer.alloc(stride);
  const out = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? line[i - 4] : 0;
      const b = prev[i];
      const c = i >= 4 ? prev[i - 4] : 0;
      let v = src[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      line[i] = v & 0xff;
    }
    const o = y * (1 + w * 3);
    out[o] = 0;
    for (let x = 0; x < w; x++) {
      const al = line[x * 4 + 3];
      for (let k = 0; k < 3; k++) out[o + 1 + x * 3 + k] = Math.round((line[x * 4 + k] * al + 255 * (255 - al)) / 255);
    }
    line.copy(prev);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB
  return Buffer.concat([png.subarray(0, 8), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

async function shoot(page, html, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<!doctype html><body style="margin:0;background:#fff">${html}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  writeFileSync(file, opaqueRgb(await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await shoot(page, icon(1024), 1024, join(ASSETS, 'AppIcon.appiconset/AppIcon-512@2x.png'));
  for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
    await shoot(page, splash(2732), 2732, join(ASSETS, 'Splash.imageset', name));
  }
  await browser.close();
  console.log('iOS icon and launch screens written');
}
