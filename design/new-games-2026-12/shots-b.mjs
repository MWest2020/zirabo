// Screenshots of designer B's mockups (speurwerk, rekenpuzzel, trapjes, kluis, groeiwoord, landschap).
// From the worktree root, with the static server on :8812 serving the worktree:
//   systemd-run --user --scope -q -p MemoryMax=1500M node design/new-games-2026-12/shots-b.mjs [id ...]
// Writes design/new-games-2026-12/shots/<id>-390.png and -1280.png (the viewport, light theme), the home
// tile as <id>-tegel.png, and the short-landscape mockups at 640x360 and 844x390.
import { chromium } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = 'http://127.0.0.1:8812/design/new-games-2026-12/';
const games = ['speurwerk', 'rekenpuzzel', 'trapjes', 'kluis', 'groeiwoord'];
const only = process.argv.slice(2);
const want = (id) => !only.length || only.includes(id);
const jobs = [];
for (const id of games) {
  if (!want(id)) continue;
  jobs.push([`${id}.html`, `${id}-390`, 390, 844, true]);
  jobs.push([`${id}.html`, `${id}-1280`, 1280, 800, false]);
  jobs.push([`${id}.html#tegel`, `${id}-tegel`, 240, 260, false]);
}
if (want('landschap')) {
  jobs.push(['landschap.html', 'landschap-640', 640, 360, true]);
  jobs.push(['landschap.html', 'landschap-844', 844, 390, true]);
  jobs.push(['landschap.html#meer', 'landschap-640-meer', 640, 360, true]);
  jobs.push(['landschap-sudoku.html', 'landschap-sudoku-640', 640, 360, true]);
  jobs.push(['landschap-sudoku.html', 'landschap-sudoku-844', 844, 390, true]);
}
const browser = await chromium.launch();
for (const [file, name, width, height, phone] of jobs) {
  const ctx = await browser.newContext({ viewport: { width, height }, isMobile: phone, hasTouch: phone, colorScheme: 'light', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(base + file);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
  // what the layout test would say: does the page fit its window, does anything stick out sideways?
  const fit = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth }));
  const note = !name.endsWith("-tegel") && (fit.h > height || fit.w > width ) ? `  DOES NOT FIT: page ${fit.w}x${fit.h}` : '';
  await page.screenshot({ path: path.join(here, 'shots', `${name}.png`) });
  console.log(`${name}.png ${width}x${height}${note}`);
  await ctx.close();
}
await browser.close();
