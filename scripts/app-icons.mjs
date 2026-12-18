#!/usr/bin/env node
// The Android app's icons and launch screens, and the Play listing's icon and feature graphics, rendered
// from the drawings in design/app/ (background.svg, foreground.svg: Cortibo's icon, variant A "Raster"
// of design/app/variants/, chosen from scripts/icon-sheet.mjs). The feature graphics use Cortibo's fonts
// (public/fonts/) and the home's tiles with their pictures (public/puzzels/index.html, the colours of
// public/css/zirabo.css and the picture rules of public/css/klassiek.css). Run after changing a drawing, then commit the PNGs:
//
//   npm run app:icons        (Playwright's Chromium renders; npx playwright install chromium first)
//   node scripts/app-icons.mjs --feature   (only the two feature graphics, e.g. after the home's tiles changed)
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
const PAPER = '#f4f1ea';
const font = (file) => `data:font/woff2;base64,${readFileSync(join(ROOT, 'public/fonts', file)).toString('base64')}`;
const FONTS = `<style>
  @font-face { font-family: "Cortibo Serif"; src: url(${font('zirabo-serif.woff2')}) format("woff2"); font-weight: 500 700; }
  @font-face { font-family: "Cortibo Sans"; src: url(${font('zirabo-sans.woff2')}) format("woff2"); font-weight: 400 800; }
</style>`;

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
  const radius = shape === 'round' ? '50%' : `${size * (shape === 'splash' ? 0.22 : 0.18)}px`;
  return `<div style="width:${size}px;height:${size}px;overflow:hidden;border-radius:${radius};position:relative">
    <img src="${BG}" style="position:absolute;left:${off}px;top:${off}px;width:${inner}px;height:${inner}px">
    <img src="${FG}" style="position:absolute;left:${off}px;top:${off}px;width:${inner}px;height:${inner}px"></div>`;
};
const layer = (size, src) => `<img src="${src}" style="display:block;width:${size}px;height:${size}px">`;
const splash = (w, h) => {
  const mark = Math.round(Math.min(w, h) * 0.5);
  return `<div style="width:${w}px;height:${h}px;background:${PAPER};display:flex;align-items:center;justify-content:center">
    ${icon(Math.round(mark * 0.62), 'splash')}</div>`;
};
// The feature graphic (1024x500): the icon, the name and line, and the home's four tiles with their
// pictures, drawn by the site's own rules (light theme).
const HOME = readFileSync(join(ROOT, 'public/puzzels/index.html'), 'utf8');
const ART = Object.fromEntries([...HOME.matchAll(/data-game="([a-z]+)"[\s\S]*?(<svg class="z-art"[\s\S]*?<\/svg>)/g)].map((m) => [m[1], m[2]]));
const KL = readFileSync(join(ROOT, 'public/css/klassiek.css'), 'utf8');
// the pictures' own rules: the block under "the pictures", and every other top-level .z-art rule (the
// newer games keep theirs next to their page's styles)
const ART_CSS = KL.slice(KL.indexOf('/* the pictures (inline'), KL.indexOf('/* ---------- Instellingen'))
  + (KL.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, '').match(/(?:^|\n)[^{}\n]*\.z-art[^{}]*\{[^}]*\}/g) ?? []).join('\n');
const ZCSS = readFileSync(join(ROOT, 'public/css/zirabo.css'), 'utf8').replace(/@import[^;]+;/, '').replace(/@media \(prefers-color-scheme: dark\)[\s\S]*?\n\}\n/, '').replace(/:root\[data-theme="dark"\][\s\S]*?\n\}\n/, '');
// Six of the nine games (18 Dec 2026, the first production version): one from every section and the
// new ones; each tile's edge is its game's own colour (zirabo.css), as on the home.
const GAMES = ['honeybomb', 'kruiswoord', 'woordraden', 'sterren', 'schenken', 'tweeling'];
const feature = (line, names) => `${FONTS}<style>${ZCSS}${ART_CSS}</style><div style="width:1024px;height:500px;position:relative;overflow:hidden;background:${PAPER};color:#1c2130">
  <div style="position:absolute;left:64px;top:52px">${icon(128, 'square')}</div>
  <div style="position:absolute;left:220px;top:54px;right:40px">
    <div style="font-family:'Cortibo Serif';font-weight:700;font-size:88px;line-height:1;letter-spacing:-1px">Cortibo</div>
    <div style="font-family:'Cortibo Sans';font-size:29px;font-weight:600;margin-top:16px;color:#4d5363;white-space:nowrap">${line}</div>
  </div>
  <div style="position:absolute;left:48px;right:48px;top:248px;display:flex;gap:16px">
    ${GAMES.map((id, i) => `<div data-game="${id}" style="flex:1;height:196px;border-radius:24px;background:#fffdf8;box-shadow:0 6px 0 color-mix(in srgb, var(--accent) 55%, #fffdf8),0 14px 26px -16px rgba(28,33,48,.55);display:flex;flex-direction:column;align-items:center;padding-top:16px;box-sizing:border-box">
      <div style="width:112px;height:112px">${ART[id].replace('<svg class="z-art"', '<svg class="z-art" style="width:112px;height:112px"')}</div>
      <div style="font-family:'Cortibo Serif';font-weight:650;font-size:24px;margin-top:14px;white-space:nowrap">${names[i]}</div></div>`).join('')}
  </div></div>`;

async function shoot(page, html, w, h, file) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<!doctype html><body style="margin:0;background:transparent">${html}</body>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } }));
}

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
const featureOnly = process.argv.includes('--feature');
if (!featureOnly) {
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
}
await shoot(page, feature('Negen puzzels, zo vaak je wilt, zonder reclame', ['Honeybomb', 'Kruiswoord', 'Woordraden', 'Sterren', 'Schenken', 'Verdubbel']), 1024, 500, join(ROOT, 'store/feature-graphic-1024x500.png'));
await shoot(page, feature('Nine puzzles, as often as you like, no ads', ['Honeybomb', 'Crossword', 'Word Guess', 'Stars', 'Pour', 'Double Up']), 1024, 500, join(ROOT, 'store/feature-graphic-en-1024x500.png'));
await browser.close();
console.log('icons, launch screens, Play icon and feature graphic written');
