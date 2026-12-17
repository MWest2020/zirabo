#!/usr/bin/env node
// A contact sheet from screenshots: rows of images with a caption, drawn by a headless browser
// (no image library needed).
//   node scripts/contact-sheet.mjs <out.png> <title> <row-label>=<img>,<img>,... [<row-label>=...]
// Every image is scaled to the same height per row; captions are the file names.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const [out, title, ...rows] = process.argv.slice(2);
if (!out || !rows.length) {
  console.error('usage: contact-sheet.mjs <out.png> <title> <label>=<a.png>,<b.png> ...');
  process.exit(2);
}
const H = Number(process.env.SHEET_ROW_H || 420);
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const img = (f) => `<figure><img src="data:image/png;base64,${readFileSync(f).toString('base64')}"><figcaption>${esc(basename(f, '.png'))}</figcaption></figure>`;
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:16px;background:#fff;font:14px system-ui,sans-serif;color:#111}
h1{margin:0 0 12px;font-size:20px}
.row{display:flex;gap:12px;align-items:flex-start;margin-bottom:16px}
.row>b{writing-mode:vertical-rl;transform:rotate(180deg);font-size:16px;padding:4px}
figure{margin:0}img{display:block;height:${H}px;width:auto;border:1px solid #bbb;object-fit:contain;object-position:top}
figcaption{font-size:12px;color:#555;margin-top:2px}
</style><h1>${esc(title)}</h1>${rows.map((r) => {
  const [label, files] = r.split('=');
  return `<div class="row"><b>${esc(label)}</b>${files.split(',').filter(Boolean).map(img).join('')}</div>`;
}).join('')}`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 800 } });
await p.setContent(html);
const w = await p.evaluate(() => Math.max(...[...document.querySelectorAll('.row')].map((r) => r.scrollWidth)) + 40);
await p.setViewportSize({ width: Math.max(800, w), height: 800 });
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out);
