#!/usr/bin/env node
// Screenshots for Cortibo's Play listing (store/screenshots/<lang>/<device>/), the pages as the app shows
// them: tests/fake-play.mjs stands in for the app with the full version owned (so no level is locked and
// the home sells nothing), every how-to card already seen, the platform in Dutch (nl) or English (en),
// always light (colorScheme), focus on as in the build (config.json). Only the local server: no request
// to cortibo.nl.
//   phone   1080×1920, 9:16 as Play asks for phone screenshots: the page laid out as on a Galaxy S23
//           (360×780), drawn 1920 high and centred on the page's own background (Play refuses a side
//           more than twice the other, so 1080×2340 would not do)
//   tablet  1920×1200 (1280×800 at 1.5×), landscape; used for both 7-inch and 10-inch tablets
// With --ios: the App Store's sizes for the iOS app (docs/how-to/ios.md), the stand-in in its iOS form
// (tests/fake-play.mjs platform 'ios', the full version kept), into store/app-store/<lang>/<device>/:
//   iphone  1320×2868 (440×956 at 3×), the 6.9-inch iPhone
//   ipad    2064×2752 (1032×1376 at 2×), the 13-inch iPad
// and store/app-store/iap-review.png, the offer as a buyer sees it (the in-app purchase's review screenshot).
// Needs a running server (npm run dev) or HB_URL.
//   node scripts/store-screenshots.mjs [--ios] [--flags=kluis,schaak,...] [out-dir]
// --flags: these flags count as 'on' (forced on the local server, window.__zbTestFlags), for the listing of
// the next release before its flags go 'on' in config.json (tests/unit/store-listing.test.mjs,
// STORE_LISTING_FLAGS). Each shot of a game whose flag is not on falls back to the next game in its slot, so the
// set always shows games of the build.
// Fixed seeds and a fixed day far from today, so two runs show the same boards and no shot spoils a
// puzzle someone is about to play.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { installFakeApp } from '../tests/fake-play.mjs';
import { puzzleNumber, backlogIndex } from '../public/js/daily.js';
import { gameConfig, puzzleFileName } from '../public/js/difficulty.js';
import { makePuzzle } from '../public/js/klassiek/groeiwoord.js';
import { generateTrapjes } from '../public/js/klassiek/trapjes.js';
import { generateRekenpuzzel, SQUARE } from '../public/js/klassiek/rekenpuzzel.js';
import { makeCode } from '../public/js/klassiek/kluis.js';
import { makeSeries } from '../public/js/klassiek/schijn.js';
import { deal } from '../public/js/klassiek/tegelberg.js';
import { trailAt, PACE } from '../public/js/klassiek/lichtspoor.js';

const IOS = process.argv.includes('--ios');
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) || (IOS ? 'store/app-store' : 'store/screenshots');
const base = process.env.HB_URL || 'http://localhost:8788';
const cfg = JSON.parse(readFileSync(new URL('../public/config.json', import.meta.url)));
const when = new Date('2027-01-14T10:00:00+01:00');
const GAMES = ['honeybomb', 'woordzoeker', 'sudoku', 'sterren', 'kruiswoord', 'woordraden', 'kiezels', 'tweeling', 'schenken',
  'legpuzzel', 'schuifpuzzel', 'dammen', 'trapjes', 'groeiwoord', 'kluis', 'rekenpuzzel', 'schaak', 'backgammon',
  'schijn', 'patroonraam', 'draaiblok', 'lichtspoor', 'reeksen', 'tegelberg'];
const FORCED = (process.argv.find((a) => a.startsWith('--flags=')) ?? '--flags=').slice(8).split(',').filter(Boolean);
const shows = (flag) => !flag || cfg.platform.flags[flag] === 'on' || FORCED.includes(flag);

// the phone's frame: Play's 9:16 (`frame`), the page drawn at the S23's 360×780 to the frame's height
const PHONE_FRAME = { width: 1080, height: 1920 };
export const DEVICES = {
  phone: { viewport: { width: 360, height: 780 }, deviceScaleFactor: PHONE_FRAME.height / 780, isMobile: true, hasTouch: true, frame: PHONE_FRAME },
  tablet: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, isMobile: false, hasTouch: true },
};
export const IOS_DEVICES = {
  iphone: { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1032, height: 1376 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

// The shots, in the order the stores show them (Play: at most eight): per slot the games in order of choice,
// the first one the build shows (its flag, or no flag) is taken. Names are the file names (without .png);
// scripts/play-listing.py and scripts/app-store.py read the same list from the folder.
// Since 29 Dec 2026 (1.4.0) the three games of Kijken and Patroonraam took slots 3 to 5 (before: Schaak,
// Trapjes/Backgammon, Kluis), Schaak and Kluis moved down, Rekenpuzzel and Groeiwoord left the set. Since 30 Dec
// 2026 (1.5.0) Mahjong (the full pile of 144), Lichtspoor and Reeksen take slots 3, 5 and 6; Schijn stays (4),
// Schaak and Legpuzzel close the set; Draaiblok, Patroonraam and Kluis are the fallbacks. A shot's file name is the
// game's name as the home shows it, lower case (store-listing.test.mjs): Mahjong's page is still 'tegelberg'.
const SLOTS = [
  [['puzzels']], [['honeybomb']],
  [['mahjong', 'tegelberg'], ['schijn', 'schijn'], ['dammen']],
  [['schijn', 'schijn'], ['draaiblok', 'draaiblok'], ['trapjes']],
  [['lichtspoor', 'lichtspoor'], ['draaiblok', 'draaiblok'], ['kruiswoord']],
  [['reeksen', 'reeksen'], ['patroonraam', 'patroonraam'], ['schenken']],
  [['schaak', 'schaak'], ['kluis', 'kluis'], ['groeiwoord']], [['legpuzzel']],
];
export const SHOTS = SLOTS.map((slot, i) => `${i + 1}-${slot.find(([, flag]) => shows(flag))[0]}`);
const WORDS = (lang) => JSON.parse(readFileSync(new URL(`../public/klassiek/groeiwoord/${lang}.json`, import.meta.url)));

function storage(lang) {
  const kv = { 'honeybomb:v1:lang': JSON.stringify(lang), 'honeybomb:v1:klassiek:pref:taal': JSON.stringify(lang) };
  for (const g of GAMES) kv[`honeybomb:v1:klassiek:how:${g}`] = '1';
  kv['honeybomb:v1:klassiek:pref:kruiswoord:taal'] = JSON.stringify(lang);
  kv['honeybomb:v1:klassiek:pref:woordraden:taal'] = JSON.stringify(lang);
  kv['honeybomb:v1:klassiek:pref:groeiwoord:taal'] = JSON.stringify(lang);
  // a game of chess under way: a few pieces taken on both sides, the last move marked
  kv['honeybomb:v1:klassiek:p:schaak:makkelijk:x-store001'] = JSON.stringify({
    v: 1, side: 'w', flip: false, hints: 0, ms: 214000, done: false, over: null,
    moves: ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'd5a5', 'd2d4', 'g8f6', 'g1f3', 'c8f5', 'f3e5', 'b8d7', 'e5d7', 'f6d7'],
  });
  // backgammon mid-game, your turn to play a 6 and a 4
  const side = (m) => {
    const a = new Array(26).fill(0);
    for (const [k, n] of Object.entries(m)) a[Number(k)] = n;
    a[0] = 15 - a.reduce((x, y) => x + y, 0);
    return a;
  };
  kv['honeybomb:v1:klassiek:p:backgammon:makkelijk:x-store001'] = JSON.stringify({
    v: 1, target: 1, score: [0, 0], gameNo: 0, draws: 4, phase: 'move', roll: [6, 4],
    start: { s: [side({ 24: 1, 21: 1, 13: 4, 8: 3, 6: 4, 5: 2 }), side({ 24: 2, 13: 3, 9: 2, 8: 2, 6: 4, 3: 2 })] },
    taken: [], log: [{ g: 0, w: 'o', d: [5, 3] }, { g: 0, w: 0, d: [6, 4] }], lastCpu: [], hints: 0, ms: 185000, over: null, game: null,
  });
  // the vault: three rows tried, the fourth being laid, one symbol crossed out on the tray
  const code = makeCode('store001', '4', 'u');
  const guesses = [[0, 1, 2, 3], [1, 0, 4, 5], [2, 4, 1, 0]].map((g) => (g.join() === code.join() ? g.slice().reverse() : g));
  const none = [0, 1, 2, 3, 4, 5].find((s) => !code.includes(s));
  kv['honeybomb:v1:klassiek:p:kluis:4:x-store001'] = JSON.stringify({
    u: { guesses, cur: [code[0], -1, -1, -1], hints: 0, ms: 96000, out: none == null ? [] : [none] },
  });
  // the iOS app keeps the App Store's last "owned" (StoreKit reports no earlier purchase at a start)
  if (IOS) kv['honeybomb:v1:klassiek:store'] = JSON.stringify({ owned: true, at: '2027-01-10' });
  return kv;
}

async function ready(p) {
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => document.fonts.ready);
}

/** The screenshot as the store wants it: as is, or (a `frame`) centred on the page's background. */
async function snap(p, path, device) {
  const frame = device.frame;
  if (!frame) return p.screenshot({ path });
  const png = await p.screenshot();
  const bg = await p.evaluate(() => {
    const c = (el) => getComputedStyle(el).backgroundColor;
    const clear = (v) => !v || v === 'transparent' || v === 'rgba(0, 0, 0, 0)';
    return clear(c(document.body)) ? (clear(c(document.documentElement)) ? '#ffffff' : c(document.documentElement)) : c(document.body);
  });
  const ctx = await p.context().browser().newContext({ viewport: frame, deviceScaleFactor: 1 });
  const f = await ctx.newPage();
  await f.setContent(`<body style="margin:0;height:${frame.height}px;background:${bg};display:flex;justify-content:center;align-items:center"><img style="display:block;height:${frame.height}px" src="data:image/png;base64,${png.toString('base64')}"></body>`);
  await f.locator('img').evaluate((img) => img.decode());
  await f.screenshot({ path });
  await ctx.close();
}

async function honeybomb(p, lang, dir, device, name) {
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
  await snap(p, `${dir}/${name}.png`, device);
  await p.mouse.up();
}

const b = await chromium.launch();
for (const lang of ['nl', 'en']) {
  for (const [device, opts] of Object.entries(IOS ? IOS_DEVICES : DEVICES)) {
    const dir = `${out}/${lang}/${device}`;
    mkdirSync(dir, { recursive: true });
    const { frame, ...ctxOpts } = opts;
    const ctx = await b.newContext({ ...ctxOpts, colorScheme: 'light', locale: lang === 'en' ? 'en-GB' : 'nl-NL', serviceWorkers: 'block' });
    if (FORCED.length) await ctx.addInitScript((names) => { window.__zbTestFlags = Object.fromEntries(names.map((n) => [n, true])); }, FORCED);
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
      await snap(p, `${dir}/${name}.png`, opts);
    };
    const page = async (path, name, after) => {
      await p.goto(`${base}${path}`);
      await ready(p);
      if (after) await after();
      await shot(name);
    };

    const SHOOT = {
      puzzels: (name) => page('/puzzels/', name, () => p.waitForSelector('#app[data-ready="true"]')),
      honeybomb: (name) => honeybomb(p, lang, dir, opts, name),
      dammen: (name) => page('/klassiek/dammen/?niveau=normaal&nr=store001', name, async () => {
        // two moves of yours and the computer's answers: your men light, its men dark, the last move marked
        const sq = (r, c) => p.locator(`#board [data-i="${r * 8 + c}"]`);
        for (const [from, to] of [[[5, 2], [4, 3]], [[5, 6], [4, 7]]]) {
          await p.locator('#yourTurn').waitFor({ state: 'visible', timeout: 15_000 });
          await sq(...from).click();
          await sq(...to).click();
          for (let i = 0; i < 40 && !(await p.locator('#yourTurn').isVisible()); i++) {
            await p.clock.runFor(250);
            await p.waitForTimeout(100);
          }
        }
      }),
      groeiwoord: (name) => page('/klassiek/groeiwoord/?niveau=4-7&nr=store001', name, async () => {
        // two rungs climbed, the third being laid
        const pz = makePuzzle(WORDS(lang), 'store001', '4-7');
        for (const rung of pz.rungs.slice(1, 3)) {
          for (const ch of rung.word) await p.keyboard.press(ch);
          await p.clock.runFor(1500);
        }
        for (const ch of pz.rungs[3].word.slice(0, 2)) await p.keyboard.press(ch);
      }),
      trapjes: (name) => page('/klassiek/trapjes/?niveau=5&nr=store001', name, async () => {
        // a few squares filled, each with its right digit
        const pz = generateTrapjes('store001', '5');
        const open = pz.solution.map((d, i) => [d, i]).filter(([, i]) => !pz.givens[i]).slice(0, 7);
        for (const [d, i] of open) {
          await p.locator(`.tr-c[data-i="${i}"]`).click();
          await p.keyboard.press(String(d));
        }
      }),
      legpuzzel: (name) => page('/klassiek/legpuzzel/?niveau=32&nr=store001', name),
      kruiswoord: (name) => page('/klassiek/kruiswoord/?niveau=normaal&nr=store001', name, async () => {
        // the first square chosen, so the clue shows
        const sq = p.locator('#grid [data-cell], #grid button, #grid input').first();
        if (await sq.count()) await sq.click().catch(() => {});
      }),
      schenken: (name) => page('/klassiek/schenken/?niveau=8&nr=store001', name),
      // the game laid in by storage(): a white bishop picked up, its squares lit
      schaak: (name) => page('/klassiek/schaak/?niveau=makkelijk&nr=store001', name, async () => {
        await p.locator('#yourTurn').waitFor({ state: 'visible', timeout: 15_000 });
        await p.locator('#board [data-sq="61"]').click();
      }),
      // the game laid in by storage(): a checker picked up, its targets lit
      backgammon: (name) => page('/klassiek/backgammon/?niveau=makkelijk&nr=store001', name, async () => {
        await p.locator('#hits .bg-hit.src').first().waitFor({ timeout: 15_000 });
        await p.locator('#hits .bg-hit.src').first().click();
      }),
      // the first figure of a series, the Müller-Lyer (seed store004), answered right: the truth shown, with
      // the figure's name and year
      schijn: (name) => page('/klassiek/schijn/?niveau=makkelijk&nr=store004', name, async () => {
        const [first] = makeSeries('store004', 'makkelijk', 'kies');
        await p.locator(`.sj-answer[data-i="${first.answer}"]`).click();
        await p.locator('#stage[data-revealed="true"]').waitFor();
        await p.clock.runFor(2000);
        await p.waitForTimeout(1500); // the reveal's CSS transitions run on real time
      }),
      // two block figures: the same, turned, or mirrored?
      draaiblok: (name) => page('/klassiek/draaiblok/?niveau=normaal&nr=store001', name, () => p.locator('#stage > *').first().waitFor()),
      // the window of nine with its question mark and the squares to choose from
      patroonraam: (name) => page('/klassiek/patroonraam/?niveau=normaal&nr=store001', name, () => p.locator('#grid > *').first().waitFor()),
      kluis: (name) => page('/klassiek/kluis/?niveau=4&nr=store001', name, () => p.locator('.ks-row.played').first().waitFor()),
      // the full pile of 144 (Moeilijk), eight pairs taken by the deal's own order, a free tile picked
      mahjong: (name) => page('/klassiek/tegelberg/?niveau=moeilijk&nr=store001', name, async () => {
        const d = deal('store001', 'moeilijk');
        await p.locator('.tb-tile').first().waitFor();
        for (const [a, b] of d.order.slice(0, 8)) {
          await p.locator(`.tb-tile[data-i="${a}"]`).click();
          await p.locator(`.tb-tile[data-i="${b}"]`).click();
        }
        await p.clock.runFor(400);
        await p.locator(`.tb-tile[data-i="${d.order[8][0]}"]`).click();
      }),
      // Normaal: the trail shown, then the first two tiles tapped back
      lichtspoor: (name) => page('/klassiek/lichtspoor/?niveau=normaal&nr=store001', name, async () => {
        const seq = trailAt('store001', 'normaal', 'vooruit', [], 0);
        await p.locator('#goBtn').click();
        await p.clock.runFor(PACE.lead + seq.length * (PACE.on + PACE.off) + 400);
        await p.locator('#doneBtn').waitFor({ state: 'visible' });
        for (const i of seq.slice(0, 2)) await p.locator(`.lsp-tile[data-i="${i}"]`).click();
      }),
      // a series with its question mark and the four options
      reeksen: (name) => page('/klassiek/reeksen/?niveau=normaal&nr=store001', name, () => p.locator('.rs-opt').first().waitFor()),
      rekenpuzzel: (name) => page('/klassiek/rekenpuzzel/?niveau=6&nr=store001', name, async () => {
        // the first runs filled, each square with its right digit
        const pz = generateRekenpuzzel('store001', '6', SQUARE[6]);
        await p.locator('.rk-c').first().waitFor();
        const open = pz.white.map((w, i) => (w ? i : -1)).filter((i) => i >= 0).slice(0, 9);
        for (const i of open) {
          await p.locator(`.rk-c[data-i="${i}"]`).click();
          await p.locator(`#pad .sd-num[data-d="${pz.solution[i]}"]`).click();
        }
      }),
    };
    for (const name of SHOTS) await SHOOT[name.replace(/^\d+-/, '')](name);
    await ctx.close();
    console.log(`${dir}: ${SHOTS.length} shots`);
  }
}
if (IOS) {
  // the purchase's review screenshot: the offer in the iPhone app, Dutch, nothing bought yet
  const ctx = await b.newContext({ ...IOS_DEVICES.iphone, colorScheme: 'light', locale: 'nl-NL', serviceWorkers: 'block' });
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
