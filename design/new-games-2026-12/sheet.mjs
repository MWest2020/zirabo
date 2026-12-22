#!/usr/bin/env node
// The contact sheet of the new-games design round: every mockup at 390x844 beside 1280x800, two games a row,
// and the landscape fix (640x360, 844x390, before and after). Drawn by a headless browser (no image library).
//   node design/new-games-2026-12/sheet.mjs <out.png>
// Reads design/new-games-2026-12/shots/<id>-390.png and <id>-1280.png (written by shots-a.mjs and shots-b.mjs).
import { chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const shots = join(here, 'shots');
const out = process.argv[2] || join(here, 'sheet.png');

const GAMES = [
  ['schaak', 'Schaak'], ['dammen', 'Dammen'], ['backgammon', 'Backgammon'], ['baghchal', 'Bagh-chal'],
  ['glazuur', 'Glazuur (own tile matching)'], ['speurwerk', 'Speurwerk (logic riddles)'],
  ['rekenpuzzel', 'Rekenpuzzel (sum grid)'], ['trapjes', 'Trapjes (inequality grid)'],
  ['kluis', 'Kluis (codebreaker)'], ['groeiwoord', 'Groeiwoord (anagram ladder)'], ['home', 'Home with Bordspellen'],
];
const LAND = [
  ['legpuzzel-640x360-16', 'Today: Legpuzzel 640x360 (page 562 px high)'],
  ['landschap-640', 'Mockup: Legpuzzel 640x360'], ['landschap-640-meer', 'Mockup: "Meer" open'],
  ['landschap-844', 'Mockup: Legpuzzel 844x390'], ['landschap-sudoku-640', 'Mockup: Sudoku 640x360'],
  ['proof-legpuzzel-640', 'The rule on the real Legpuzzel, 640x360'], ['proof-sudoku-640', 'The rule on the real Sudoku, 640x360'],
];

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const src = (f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
const fig = (f, cap, h) => (existsSync(f)
  ? `<figure><img style="height:${h}px" src="${src(f)}"><figcaption>${esc(cap)}</figcaption></figure>`
  : `<figure class="missing" style="height:${h}px;width:${Math.round(h * 0.46)}px"><figcaption>${esc(cap)}: missing</figcaption></figure>`);

const cards = GAMES.map(([id, name]) => `<section><h2>${esc(name)}</h2><div class="pair">${
  fig(join(shots, `${id}-390.png`), '390x844', 520)}${fig(join(shots, `${id}-1280.png`), '1280x800', 520)}</div></section>`).join('');
const land = LAND.map(([id, cap]) => fig(join(shots, `${id}.png`), cap, 230)).join('');

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:24px;background:#ece8de;font:14px system-ui,sans-serif;color:#151927}
h1{margin:0 0 4px;font:600 26px Georgia,serif}p.sub{margin:0 0 20px;color:#3d4353}
.grid{display:grid;grid-template-columns:repeat(2,max-content);gap:20px 28px}
section{background:#fffdf8;border-radius:16px;padding:12px 14px;box-shadow:0 1px 0 #cdc4b0}
h2{margin:0 0 8px;font:600 18px Georgia,serif}
.pair,.land{display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap}
figure{margin:0}img{display:block;width:auto;border:1px solid #cbc3b0;border-radius:6px}
figcaption{font-size:12px;color:#3d4353;margin-top:3px}
.missing{border:1px dashed #b3261e;border-radius:6px;display:flex;align-items:center;justify-content:center}
.wide{grid-column:1/-1}
</style><h1>Cortibo: new games, design round (22 Dec 2026)</h1>
<p class="sub">Static mockups in the Cortibo design system (zirabo.css, klassiek.css); no game logic. docs/plans/new-games-2026-12.md</p>
<div class="grid">${cards}<section class="wide"><h2>The phone on its side</h2><div class="land">${land}</div></section></div>`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 2000, height: 1000 } });
await p.setContent(html);
const w = await p.evaluate(() => document.querySelector('.grid').scrollWidth + 48);
await p.setViewportSize({ width: w, height: 1000 });
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out);
