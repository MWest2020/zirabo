#!/usr/bin/env node
// Phone screenshots for Zirabo's Play listing (the home's tiles, sudoku, woordzoeker, Honeybomb, the home in dark) (store/screenshots/), the pages as the app shows them
// (tests/fake-play.mjs stands in for the app, so the home sells through Google Play, never the
// website's code card). 1080×1920 (9:16), as Play asks for phone screenshots. Needs a running server
// (npm run dev) or HB_URL.
//   node scripts/store-screenshots.mjs [out-dir]
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { installFakeApp } from '../tests/fake-play.mjs';
import { puzzleNumber, backlogIndex } from '../public/js/daily.js';
import { gameConfig, puzzleFileName } from '../public/js/difficulty.js';

const out = process.argv[2] || 'store/screenshots';
const base = process.env.HB_URL || 'http://localhost:8788';
mkdirSync(out, { recursive: true });
const cfg = JSON.parse(readFileSync(new URL('../public/config.json', import.meta.url)));
// A day far from today, so the screenshots spoil no puzzle someone is about to play.
const when = new Date('2027-01-14T10:00:00+01:00');

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.clock.install({ time: when });
await p.addInitScript(installFakeApp, {});
const shot = async (name) => {
  await p.clock.runFor(500);
  await p.screenshot({ path: `${out}/${name}.png` });
};

// The home with today's sudoku done and the woordzoeker started, so the tiles show both states.
const day = '2027-01-14';
await p.addInitScript((d) => {
  const k = 'honeybomb:v1:klassiek:';
  if (localStorage.getItem(k + 'done')) return;
  localStorage.setItem(k + 'done', JSON.stringify({ [`sudoku:normaal:${d}`]: { ms: 312000, at: d } }));
  localStorage.setItem(k + `p:woordzoeker:middel:${d}`, JSON.stringify({ found: [], ms: 96000 }));
}, day);
await p.goto(`${base}/puzzels/`);
await p.waitForSelector('#sdState[data-state="done"]');
await p.evaluate(() => document.fonts.ready);
await shot('1-puzzels');

await p.goto(`${base}/klassiek/sudoku/`);
await p.waitForSelector('#grid button, #grid [role="gridcell"], #grid > *');
await shot('2-sudoku');

await p.goto(`${base}/klassiek/woordzoeker/`);
await p.waitForSelector('#app main *');
await shot('3-woordzoeker');

// Honeybomb (Dutch), mid-round: two words found, a third being swiped.
const level = 'normal';
const data = JSON.parse(readFileSync(new URL(`../public/puzzles/${puzzleFileName('nl', level)}`, import.meta.url)));
const G = gameConfig(cfg, level);
const puzzle = data.puzzles[backlogIndex(puzzleNumber(when.getTime(), cfg.daily), data.count)];
await p.goto(`${base}/?lang=nl&d=${level}`);
await p.waitForSelector('.tile');
await p.click('#playBtn');
await p.clock.runFor(G.previewReadyMs + G.previewSetMs + 100);
for (const w of puzzle.words.slice(0, 2)) {
  await p.clock.runFor(900);
  for (const ch of w.word) await p.keyboard.press(ch);
}
await p.clock.runFor(1600);
const pts = [];
for (const i of puzzle.words[2].path.slice(0, 3)) {
  const bb = await p.locator(`.tile[data-i="${i}"] polygon`).boundingBox();
  pts.push({ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 });
}
await p.mouse.move(pts[0].x, pts[0].y);
await p.mouse.down();
for (const pt of pts.slice(1)) await p.mouse.move(pt.x, pt.y, { steps: 3 });
await p.screenshot({ path: `${out}/4-honeybomb.png` });
await p.mouse.up();

// The home in dark (Instellingen › Weergave › Donker).
await p.goto(`${base}/puzzels/`);
await p.waitForSelector('#sdState[data-state="done"]');
await p.locator('#themeSwitch [data-choice="donker"]').click();
await p.evaluate(() => window.scrollTo(0, 0));
await shot('5-puzzels-donker');
await b.close();
console.log(`screenshots in ${out}`);
