#!/usr/bin/env node
// The landscape rule (the first <style> of landschap.html) laid over the REAL Legpuzzel and Sudoku pages at
// 640x360 and 844x390, to show the CSS alone already brings every control above the fold.
//   node design/new-games-2026-12/landscape-proof.mjs   (needs public/ served at ZB_URL, default :8811)
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, 'landschap.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1];
const base = process.env.ZB_URL || 'http://127.0.0.1:8811';
const b = await chromium.launch();
for (const [game, path] of [['legpuzzel', '/klassiek/legpuzzel/?niveau=16&nr=layout01'], ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01']]) {
  for (const [w, h] of [[640, 360], [844, 390]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'nl-NL' });
    await ctx.addInitScript((g) => { try { localStorage.setItem(`honeybomb:v1:klassiek:how:${g}`, '1'); } catch {} }, game);
    const p = await ctx.newPage();
    await p.goto(base + path);
    await p.addStyleTag({ content: css });
    await p.waitForLoadState('networkidle');
    await p.evaluate(() => window.dispatchEvent(new Event('resize')));
    await p.waitForTimeout(600);
    const m = await p.evaluate(() => {
      const below = [...document.querySelectorAll('button, .kl-panel')].filter((e) => e.offsetParent && e.getBoundingClientRect().bottom > innerHeight + 1).map((e) => e.id || e.className);
      return { scrollH: document.documentElement.scrollHeight, below };
    });
    console.log(game, `${w}x${h}`, JSON.stringify(m));
    await p.screenshot({ path: join(here, 'shots', `proof-${game}-${w}.png`) });
    await ctx.close();
  }
}
await b.close();
