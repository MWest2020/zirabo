#!/usr/bin/env node
// The Android app's icons and launch screens, and the Play listing's icon and feature graphic, rendered
// from the drawings in design/app/ (background.svg, foreground.svg: Honeybomb's mark of public/img/logo.svg,
// Zirabo's icon until it has its own). Run after changing a drawing, then commit the PNGs:
//
//   npm run app:icons        (Playwright's Chromium renders; npx playwright install chromium first)
//
// Writes android/app/src/main/res/mipmap-*/ic_launcher{,_round,_foreground}.png, the splash.png files
// in drawable*/ (the sizes Capacitor's template uses), store/play-icon-512.png and
// store/feature-graphic-1024x500.png (Dutch) and store/feature-graphic-en-1024x500.png (English).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RES = join(ROOT, 'android/app/src/main/res');
const svg = (name) => readFileSync(join(ROOT, 'design/app', name), 'utf8');
const uri = (text) => `data:image/svg+xml;base64,${Buffer.from(text).toString('base64')}`;
const BG = uri(svg('background.svg'));
const FG = uri(svg('foreground.svg'));
const CREAM = '#fff4d6';

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const SPLASH = {
  drawable: [480, 320],
  'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280],
  'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800], 'drawable-port-xhdpi': [720, 1280],
  'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920],
};

// A layer of 108 units shown at `size` px. Legacy icons show the middle 72 units (as a launcher's mask does).
const icon = (size, shape) => {
  const inner = (size * 108) / 72;
  const off = (size - inner) / 2;
  const radius = shape === 'round' ? '50%' : `${size * 0.18}px`;
  return `<div style="width:${size}px;height:${size}px;overflow:hidden;border-radius:${radius};position:relative">
    <img src="${BG}" style="position:absolute;left:${off}px;top:${off}px;width:${inner}px;height:${inner}px">
    <img src="${FG}" style="position:absolute;left:${off}px;top:${off}px;width:${inner}px;height:${inner}px"></div>`;
};
const layer = (size, src) => `<img src="${src}" style="display:block;width:${size}px;height:${size}px">`;
const splash = (w, h) => {
  const mark = Math.round(Math.min(w, h) * 0.5);
  return `<div style="width:${w}px;height:${h}px;background:${CREAM};display:flex;align-items:center;justify-content:center">
    <img src="${FG}" style="width:${mark}px;height:${mark}px"></div>`;
};
const feature = (line = 'Elke dag een gratis puzzel', games = 'Honeybomb · woordzoeker · sudoku') => `<div style="width:1024px;height:500px;position:relative;overflow:hidden;font-family:'DejaVu Sans',sans-serif">
  <img src="${BG}" style="position:absolute;left:0;top:-262px;width:1024px;height:1024px">
  <img src="${FG}" style="position:absolute;left:10px;top:20px;width:460px;height:460px">
  <div style="position:absolute;left:420px;top:150px;color:#2b1a07">
    <div style="font-size:78px;font-weight:800;letter-spacing:-1px">Zirabo</div>
    <div style="font-size:34px;margin-top:14px;color:#6b4a1c">${line}</div>
    <div style="font-size:28px;margin-top:10px;color:#8f5600">${games}</div>
  </div></div>`;

async function shoot(page, html, w, h, file) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><body style="margin:0;background:transparent">${html}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } }));
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [d, k] of Object.entries(DENSITIES)) {
  const s = Math.round(48 * k);
  await shoot(page, icon(s, 'square'), s, s, join(RES, `mipmap-${d}/ic_launcher.png`));
  await shoot(page, icon(s, 'round'), s, s, join(RES, `mipmap-${d}/ic_launcher_round.png`));
  const f = Math.round(108 * k);
  await shoot(page, layer(f, FG), f, f, join(RES, `mipmap-${d}/ic_launcher_foreground.png`));
  await shoot(page, layer(f, BG), f, f, join(RES, `mipmap-${d}/ic_launcher_background.png`));
}
for (const [dir, [w, h]] of Object.entries(SPLASH)) await shoot(page, splash(w, h), w, h, join(RES, `${dir}/splash.png`));
await shoot(page, icon(512, 'full').replace(/border-radius:[^;]+;/, ''), 512, 512, join(ROOT, 'store/play-icon-512.png'));
await shoot(page, feature(), 1024, 500, join(ROOT, 'store/feature-graphic-1024x500.png'));
await shoot(page, feature('A free puzzle every day', 'Honeybomb · word search · sudoku'), 1024, 500, join(ROOT, 'store/feature-graphic-en-1024x500.png'));
await browser.close();
console.log('icons, launch screens, Play icon and feature graphic written');
