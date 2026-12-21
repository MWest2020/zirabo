#!/usr/bin/env node
// Screenshots of every Cortibo page at four sizes, light and dark, Dutch and English, for a visual
// review (alignment, spacing, overflow). Needs a running server (npm run dev) or ZB_URL.
//   node scripts/page-shots.mjs <out-dir> [page-filter]
// ZB_SIZES=s360,s1280 ZB_THEMES=light ZB_LANGS=nl narrow it down.
// Writes <out-dir>/<page>-<size>-<theme>-<lang>.png. The puzzles are fixed seeds, so two runs
// (before and after a change) show the same boards.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const out = process.argv[2] || 'shots';
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
const base = process.env.ZB_URL || 'http://localhost:8788';
mkdirSync(out, { recursive: true });

export const SIZES = {
  s360: { width: 360, height: 640, touch: true },
  s390: { width: 390, height: 844, touch: true },
  s768: { width: 768, height: 1024, touch: true },
  s1280: { width: 1280, height: 800, touch: false },
};

const PAGES = [
  ['home', '/puzzels/'],
  ['instellingen', '/puzzels/instellingen/'],
  ['honeybomb', '/honeybomb/?nieuw=0'],
  ['woordzoeker', '/klassiek/woordzoeker/?niveau=klein&nr=layout01'],
  ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
  ['sterren', '/klassiek/sterren/?niveau=6&nr=layout01'],
  ['kruiswoord', '/klassiek/kruiswoord/?niveau=klein&nr=layout01'],
  ['woordraden', '/klassiek/woordraden/?niveau=4&nr=layout01'],
  ['schenken', '/klassiek/schenken/?niveau=4&nr=layout01'],
  ['tweeling', '/klassiek/tweeling/?niveau=4&nr=layout01'],
  ['kiezels', '/klassiek/kiezels/?niveau=rustig&nr=layout01'],
  ['legpuzzel', '/klassiek/legpuzzel/?niveau=16&nr=layout01'],
  ['schuifpuzzel', '/klassiek/schuifpuzzel/?niveau=4&nr=layout01'],
  ['unlock', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01', async (p) => {
    await p.locator('#levels [data-locked="true"]').first().click();
    await p.locator('#unlockDialog[open]').waitFor();
  }],
];

const GAMES = ['honeybomb', 'woordzoeker', 'sudoku', 'sterren', 'kruiswoord', 'woordraden', 'kiezels', 'tweeling', 'schenken', 'legpuzzel', 'schuifpuzzel'];

function storage(lang) {
  const kv = { 'honeybomb:v1:lang': JSON.stringify(lang) };
  for (const g of GAMES) kv[`honeybomb:v1:klassiek:how:${g}`] = '1';
  kv['honeybomb:v1:klassiek:pref:kruiswoord:taal'] = JSON.stringify(lang);
  kv['honeybomb:v1:klassiek:pref:woordraden:taal'] = JSON.stringify(lang);
  kv['honeybomb:v1:klassiek:pref:lang'] = JSON.stringify(lang);
  return kv;
}

const pick = (env, all) => (process.env[env] ? process.env[env].split(',') : all);
const b = await chromium.launch();
for (const [sizeName, s] of Object.entries(SIZES)) {
  if (!pick('ZB_SIZES', Object.keys(SIZES)).includes(sizeName)) continue;
  for (const theme of pick('ZB_THEMES', ['light', 'dark'])) {
    for (const lang of pick('ZB_LANGS', ['nl', 'en'])) {
      const ctx = await b.newContext({
        viewport: { width: s.width, height: s.height },
        hasTouch: s.touch,
        isMobile: s.touch && s.width < 700,
        deviceScaleFactor: 1,
        colorScheme: theme,
        locale: lang === 'en' ? 'en-GB' : 'nl-NL',
      });
      await ctx.addInitScript((kv) => {
        if (sessionStorage.getItem('zb-shots')) return;
        sessionStorage.setItem('zb-shots', '1');
        for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v);
      }, storage(lang));
      const p = await ctx.newPage();
      p.on('pageerror', (e) => console.log(`pageerror ${sizeName}: ${e.message}`));
      for (const [name, path, after] of PAGES) {
        if (only && !only.test(name)) continue;
        const sep = path.includes('?') ? '&' : '?';
        await p.goto(`${base}${path}${name === 'honeybomb' ? `${sep}lang=${lang}` : ''}`);
        await p.waitForLoadState('networkidle');
        await p.evaluate(() => document.fonts.ready);
        if (after) await after(p);
        await p.waitForTimeout(250);
        await p.screenshot({ path: `${out}/${name}-${sizeName}-${theme}-${lang}.png`, fullPage: true });
      }
      await ctx.close();
    }
  }
}
await b.close();
console.log(`shots in ${out}`);
