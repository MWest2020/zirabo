#!/usr/bin/env node
// Screenshots for review mails and the README: phone-sized game (start, mid-round, result),
// the teaser page and /about. Needs a running server (npm run dev) or HB_URL.
//   node scripts/screenshots.mjs <out-dir>
import { chromium, devices } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { puzzleNumber, backlogIndex } from '../public/js/daily.js';
import { gameConfig, puzzleFileName } from '../public/js/difficulty.js';

const out = process.argv[2] || 'screenshots';
const base = process.env.HB_URL || 'http://localhost:8788';
mkdirSync(out, { recursive: true });
const cfg = JSON.parse(readFileSync(new URL('../public/config.json', import.meta.url)));
// A puzzle far from today, so the screenshots do not spoil the puzzle a reviewer is about to play.
const when = new Date(process.env.HB_DATE || '2027-01-14T10:00:00+01:00');
const level = process.env.HB_LEVEL || 'normal';
const lang = process.env.HB_LANG || 'en';
const data = JSON.parse(readFileSync(new URL(`../public/puzzles/${puzzleFileName(lang, level)}`, import.meta.url)));
const G = gameConfig(cfg, level);
const puzzle = data.puzzles[backlogIndex(puzzleNumber(when.getTime(), cfg.daily), data.count)];

const b = await chromium.launch();
const ctx = await b.newContext({ ...devices['Pixel 7'], colorScheme: process.env.HB_DARK ? 'dark' : 'light' });
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.clock.install({ time: when });
await p.goto(`${base}/honeybomb/?lang=${lang}&d=${level}`);
await p.waitForSelector('.tile');
await p.clock.pauseAt(new Date(when.getTime() + 3000));
await p.screenshot({ path: `${out}/1-start.png` });
await p.click('#playBtn');
await p.clock.runFor(G.previewReadyMs + G.previewSetMs + 100);
// Find two words, then start swiping a third so the path highlight shows.
for (const w of puzzle.words.slice(0, 2)) {
  await p.clock.runFor(900);
  await p.evaluate(() => {});
  for (const ch of w.word) await p.keyboard.press(ch);
}
await p.clock.runFor(1600);
const third = puzzle.words[2].path.slice(0, 3);
const pts = [];
for (const i of third) {
  const bb = await p.locator(`.tile[data-i="${i}"] polygon`).boundingBox();
  pts.push({ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 });
}
await p.mouse.move(pts[0].x, pts[0].y);
await p.mouse.down();
for (const pt of pts.slice(1)) await p.mouse.move(pt.x, pt.y, { steps: 3 });
await p.screenshot({ path: `${out}/2-playing.png` });
await p.mouse.up();
await p.clock.runFor(G.perWordTimerMs + G.endRevealDelayMs + 500);
await p.screenshot({ path: `${out}/3-result.png`, fullPage: true });
await p.goto(`${base}/r/1?s=5-7-29-ggyggxx&d=${level}${lang === 'en' ? '' : `&l=${lang}`}`);
await p.screenshot({ path: `${out}/4-teaser.png`, fullPage: true });
await p.goto(`${base}/about?lang=${lang}`);
await p.screenshot({ path: `${out}/5-about.png`, fullPage: true });
await b.close();
console.log(`screenshots in ${out}`);
