#!/usr/bin/env node
// A contact sheet of the app icon variants in design/app/variants/ (<id>-background.svg,
// <id>-foreground.svg), so Mark can choose: each variant as Android shows it (round and squircle
// masks, launcher size and small), on a light and a dark home screen, and as the Play icon.
// The chosen one is copied to design/app/background.svg and foreground.svg (npm run app:icons).
//
//   node scripts/icon-sheet.mjs [out.png]        (default: icon-sheet.png in the current folder)
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'design/app/variants');
const out = process.argv[2] || 'icon-sheet.png';
const uri = (file) => `data:image/svg+xml;base64,${readFileSync(join(DIR, file)).toString('base64')}`;
const NAMES = { a: 'A · Raster', b: 'B · Tegels', c: 'C · Monogram' };
const chosen = readFileSync(join(ROOT, 'design/app/foreground.svg'), 'utf8');

const ids = [...new Set(readdirSync(DIR).map((f) => f.split('-')[0]))].sort();
const icon = (id, size, radius) => {
  const inner = (size * 108) / 72;
  const off = (size - inner) / 2;
  return `<div class="ic" style="width:${size}px;height:${size}px;border-radius:${radius}">
    <img src="${uri(`${id}-background.svg`)}" style="left:${off}px;top:${off}px;width:${inner}px;height:${inner}px">
    <img src="${uri(`${id}-foreground.svg`)}" style="left:${off}px;top:${off}px;width:${inner}px;height:${inner}px"></div>`;
};
const row = (id) => {
  const isChosen = readFileSync(join(DIR, `${id}-foreground.svg`), 'utf8').replace(/<!--[\s\S]*?-->/g, '').trim()
    === chosen.replace(/<!--[\s\S]*?-->/g, '').trim();
  return `<section><h2>${NAMES[id] ?? id}${isChosen ? ' <em>gekozen (standaard)</em>' : ''}</h2>
  <div class="row">
    <div class="wall light">${icon(id, 128, '50%')}${icon(id, 128, '30%')}${icon(id, 48, '50%')}<span>Cortibo</span></div>
    <div class="wall dark">${icon(id, 128, '50%')}${icon(id, 128, '30%')}${icon(id, 48, '50%')}<span>Cortibo</span></div>
    <div class="play">${icon(id, 192, '20%')}<small>Play 512 (verkleind)</small></div>
  </div></section>`;
};

const html = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; padding: 28px; width: 1100px; background: #f4f1ea; font: 16px/1.4 "DejaVu Sans", sans-serif; color: #1c2130; }
  h1 { margin: 0 0 18px; font-size: 26px; }
  h2 { margin: 18px 0 10px; font-size: 19px; }
  h2 em { font-style: normal; font-size: 14px; background: #1d6a44; color: #fff; padding: 2px 8px; border-radius: 99px; margin-left: 8px; }
  .row { display: flex; gap: 16px; align-items: stretch; }
  .wall { display: flex; gap: 22px; align-items: center; padding: 22px; border-radius: 18px; }
  .wall span { font-size: 13px; }
  .light { background: linear-gradient(135deg, #cfe0f2, #f1e4d4); }
  .dark { background: linear-gradient(135deg, #10131c, #2b2f44); color: #fff; }
  .play { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px; background: #fff; border-radius: 18px; }
  .ic { position: relative; overflow: hidden; box-shadow: 0 2px 6px rgba(0,0,0,.25); flex: none; }
  .ic img { position: absolute; display: block; }
</style><h1>Cortibo · app-icoon, drie varianten</h1>${ids.map(row).join('')}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1156, height: 400 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`contact sheet: ${out}`);
