// Screenshots for designer A's mockups (schaak, dammen, backgammon, baghchal, glazuur, home).
// Run from the worktree: systemd-run --user --scope -q -p MemoryMax=1500M node design/new-games-2026-12/shots-a.mjs [id ...]
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.BASE || 'http://127.0.0.1:8812/design/new-games-2026-12/';
const all = ['schaak', 'schaak?denkt', 'dammen', 'backgammon', 'baghchal', 'glazuur', 'home'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
const sizes = [
  { name: '390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: '1280', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
];

const browser = await chromium.launch();
for (const size of sizes) {
  const { name, ...opts } = size;
  const ctx = await browser.newContext({ ...opts, colorScheme: 'light' });
  const page = await ctx.newPage();
  for (const id of ids) {
    const [file, query] = id.split('?');
    const url = id.startsWith('http') ? id : `${base}${file}.html${query ? '?' + query : ''}`;
    const out = id.startsWith('http') ? `ref-${id.replace(/[^a-z0-9]+/gi, '-').slice(-40)}` : id.replace('?', '-');
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const m = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight,
      w: innerWidth, h: innerHeight,
    }));
    const flag = (m.sw > m.w || (m.sh > m.h && id !== 'home' && !id.startsWith('http'))) ? '  <-- SCROLLS' : '';
    console.log(`${out}-${name}: page ${m.sw}x${m.sh} in ${m.w}x${m.h}${flag}`);
    if (id === 'home') {
      // the home is longer than the window: the whole page, and the window scrolled to the new tiles
      await page.screenshot({ path: path.join(here, 'shots', `${out}-${name}-full.png`), fullPage: true });
      await page.evaluate(() => {
        const t = document.querySelector('.z-tile[data-game="glazuur"]');
        window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 16);
      });
      await page.waitForTimeout(100);
    }
    await page.screenshot({ path: path.join(here, 'shots', `${out}-${name}.png`) });
  }
  await ctx.close();
}
await browser.close();
