#!/usr/bin/env node
// Screenshots for Cortibo's Play listing (store/screenshots/<lang>/<device>/), the pages as the app shows
// them: tests/fake-play.mjs stands in for the app with the full version owned (so no level is locked and
// the home sells nothing), every how-to card already seen, the platform in Dutch (nl) or English (en).
//   phone   1080×1920 (360×640 at 3×), 9:16 as Play asks for phone screenshots
//   tablet  1920×1200 (1280×800 at 1.5×), landscape; used for both 7-inch and 10-inch tablets
// With --ios: the App Store's sizes for the iOS app (docs/how-to/ios.md), the stand-in in its iOS form
// (tests/fake-play.mjs platform 'ios', the full version kept), into store/app-store/<lang>/<device>/:
//   iphone  1320×2868 (440×956 at 3×), the 6.9-inch iPhone
//   ipad    2064×2752 (1032×1376 at 2×), the 13-inch iPad
// and store/app-store/iap-review.png, the offer as a buyer sees it (the in-app purchase's review screenshot).
// Needs a running server (npm run dev) or HB_URL.
//   node scripts/store-screenshots.mjs [--ios] [out-dir]
// Fixed seeds and a fixed day far from today, so two runs show the same boards and no shot spoils a
// puzzle someone is about to play.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { installFakeApp } from '../tests/fake-play.mjs';
import { puzzleNumber, backlogIndex } from '../public/js/daily.js';
import { gameConfig, puzzleFileName } from '../public/js/difficulty.js';

const IOS = process.argv.includes('--ios');
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) || (IOS ? 'store/app-store' : 'store/screenshots');
const base = process.env.HB_URL || 'http://localhost:8788';
const cfg = JSON.parse(readFileSync(new URL('../public/config.json', import.meta.url)));
const when = new Date('2027-01-14T10:00:00+01:00');
const GAMES = ['honeybomb', 'woordzoeker', 'sudoku', 'sterren', 'kruiswoord', 'woordraden', 'kiezels', 'tweeling', 'schenken'];

export const DEVICES = {
  phone: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, isMobile: false, hasTouch: true },
};
export const IOS_DEVICES = {
  iphone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

// The shots, in the order Play shows them. Names are the file names (without .png).
export const SHOTS = ['1-puzzels', '2-honeybomb', '3-kruiswoord', '4-woordraden', '5-sterren', '6-schenken', '7-verdubbel', '8-kiezels'];

function storage(lang) {
  const kv = { 'honeybomb:v1:lang': JSON.stringify(lang), 'honeybomb:v1:klassiek:pref:taal': JSON.stringify(lang) };
  for (const g of GAMES) kv[`honeybomb:v1:klassiek:how:${g}`] = '1';
  kv['honeybomb:v1:klassiek:pref:kruiswoord:taal'] = JSON.stringify(lang);
  kv['honeybomb:v1:klassiek:pref:woordraden:taal'] = JSON.stringify(lang);
  // the iOS app keeps the App Store's last "owned" (StoreKit reports no earlier purchase at a start)
  if (IOS) kv['honeybomb:v1:klassiek:store'] = JSON.stringify({ owned: true, at: '2027-01-10' });
  return kv;
}

async function ready(p) {
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => document.fonts.ready);
}

async function honeybomb(p, lang, dir) {
  // mid-round: two words found, a third being swiped
  const level = 'normal';
  const data = JSON.parse(readFileSync(new URL(`../public/puzzles/${puzzleFileName(lang, level)}`, import.meta.url)));
  const G = gameConfig(cfg, level);
  const puzzle = data.puzzles[backlogIndex(puzzleNumber(when.getTime(), cfg.daily), data.count)];
  await p.goto(`${base}/honeybomb/?lang=${lang}&d=${level}`);
  await p.waitForSelector('.tile');
  await ready(p);
  await p.click('#playBtn');
  await p.clock.runFor(G.previewReadyMs + G.previewSetMs + 100);
  for (const w of puzzle.words.slice(0, 2)) {
    await p.clock.runFor(2500);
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
  await p.screenshot({ path: `${dir}/2-honeybomb.png` });
  await p.mouse.up();
}

const b = await chromium.launch();
for (const lang of ['nl', 'en']) {
  for (const [device, opts] of Object.entries(IOS ? IOS_DEVICES : DEVICES)) {
    const dir = `${out}/${lang}/${device}`;
    mkdirSync(dir, { recursive: true });
    const ctx = await b.newContext({ ...opts, locale: lang === 'en' ? 'en-GB' : 'nl-NL', serviceWorkers: 'block' });
    await ctx.addInitScript((kv) => {
      if (sessionStorage.getItem('zb-store-shots')) return;
      sessionStorage.setItem('zb-store-shots', '1');
      for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v);
    }, storage(lang));
    await ctx.addInitScript(installFakeApp, IOS ? { owned: true, platform: 'ios', price: '€ 0,99' } : { owned: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log(`pageerror ${lang}/${device}:`, e.message));
    await p.clock.install({ time: when });
    const shot = async (name) => {
      await p.clock.runFor(600);
      await p.screenshot({ path: `${dir}/${name}.png` });
    };
    const page = async (path, name, after) => {
      await p.goto(`${base}${path}`);
      await ready(p);
      if (after) await after();
      await shot(name);
    };

    await page('/puzzels/', '1-puzzels', () => p.waitForSelector('#app[data-ready="true"]'));
    await honeybomb(p, lang, dir);
    await page('/klassiek/kruiswoord/?niveau=normaal&nr=store001', '3-kruiswoord', async () => {
      // the first square chosen, so the clue shows
      const sq = p.locator('#grid [data-cell], #grid button, #grid input').first();
      if (await sq.count()) await sq.click().catch(() => {});
    });
    await page('/klassiek/woordraden/?niveau=5&nr=store001', '4-woordraden', async () => {
      // two guesses on the board
      for (const w of lang === 'en' ? ['house', 'plant'] : ['kamer', 'stoel']) {
        await p.keyboard.type(w, { delay: 40 });
        await p.keyboard.press('Enter');
        await p.clock.runFor(2500);
      }
    });
    await page('/klassiek/sterren/?niveau=8&nr=store001', '5-sterren');
    await page('/klassiek/schenken/?niveau=8&nr=store001', '6-schenken');
    await page('/klassiek/tweeling/?niveau=4&nr=store001', '7-verdubbel', async () => {
      for (const k of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown']) {
        await p.keyboard.press(k);
        await p.clock.runFor(250);
      }
    });
    await page('/klassiek/kiezels/?niveau=rustig&nr=store001', '8-kiezels', async () => {
      // a few pieces fallen and moved, so the tray is not empty
      for (const [turns, shift] of [[0, -4], [1, 4], [0, -1], [2, 2], [1, -3], [0, 3], [3, 0]]) {
        for (let i = 0; i < turns; i++) await p.keyboard.press('ArrowUp');
        for (let i = 0; i < Math.abs(shift); i++) await p.keyboard.press(shift < 0 ? 'ArrowLeft' : 'ArrowRight');
        await p.keyboard.press(' ');
        await p.clock.runFor(800);
      }
      await p.clock.runFor(1500);
    });
    await ctx.close();
    console.log(`${dir}: ${SHOTS.length} shots`);
  }
}
if (IOS) {
  // the purchase's review screenshot: the offer in the iPhone app, Dutch, nothing bought yet
  const ctx = await b.newContext({ ...IOS_DEVICES.iphone, locale: 'nl-NL', serviceWorkers: 'block' });
  await ctx.addInitScript((kv) => { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }, { 'honeybomb:v1:klassiek:pref:taal': '"nl"' });
  await ctx.addInitScript(installFakeApp, { platform: 'ios', price: '€ 0,99' });
  const p = await ctx.newPage();
  await p.clock.install({ time: when });
  await p.goto(`${base}/puzzels/instellingen/`);
  await ready(p);
  await p.locator('#fullBtn').click();
  await p.locator('#storeBuy').waitFor();
  await p.clock.runFor(600);
  await p.screenshot({ path: `${out}/iap-review.png` });
  await ctx.close();
  console.log(`${out}/iap-review.png`);
}
await b.close();
