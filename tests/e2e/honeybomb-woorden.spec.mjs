// Honeybomb: the round's words in the result card (flag honeybomb-woorden, 'preview': on at localhost;
// Mark, 18 Dec 2026: "honeybomb ook na afloop de woorden laten zien"). After Finish the card lists the words
// found, the words missed (short to long, a tap shows its place) and the bonus words, in English and Dutch,
// inside the window at four sizes; the pill row above the comb steps aside; a reload shows them again. Flag
// off: the card as before and the pill row stays.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { puzzleNumber, backlogIndex } from '../../public/js/daily.js';
import { gameConfig, puzzleFileName } from '../../public/js/difficulty.js';
import { speedBonus } from '../../public/js/game.js';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));
const G = gameConfig(cfg, 'normal');
const START = new Date('2026-12-20T09:00:00+01:00');

function puzzleFor(lang, level = 'normal') {
  const data = JSON.parse(readFileSync(new URL(`../../public/puzzles/${puzzleFileName(lang, level)}`, import.meta.url)));
  const n = puzzleNumber(START.getTime(), cfg.daily);
  return { n, puzzle: data.puzzles[backlogIndex(n, data.count)] };
}

async function open(page, path = '/honeybomb/?lang=en') {
  await page.clock.install({ time: START });
  await page.goto(path);
  await page.locator('.tile').first().waitFor();
  // pause a moment after the page's own now (a busy machine may take more than a second to load)
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 200);
}

async function toGo(page) {
  await page.locator('#playBtn').click();
  await expect(page.locator('#app')).toHaveAttribute('data-phase', 'ready');
  await page.clock.runFor(G.previewReadyMs + G.previewSetMs + 50);
  await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
}

async function tileXY(page, i) {
  const box = await page.locator(`.tile[data-i="${i}"] polygon`).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Swipes along tile indices: CDP touch on Chromium touch, synthetic touch pointers on WebKit touch, mouse otherwise. */
async function swipe(page, path, project) {
  const pts = [];
  for (const i of path) pts.push(await tileXY(page, i));
  const isTouch = project.use.hasTouch;
  if (isTouch && project.name.includes('chromium')) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0].x, y: pts[0].y }] });
    for (let k = 1; k < pts.length; k++) {
      for (let s = 1; s <= 4; s++) {
        const x = pts[k - 1].x + ((pts[k].x - pts[k - 1].x) * s) / 4;
        const y = pts[k - 1].y + ((pts[k].y - pts[k - 1].y) * s) / 4;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
      }
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else if (isTouch) {
    await page.evaluate((points) => {
      const grid = document.getElementById('grid');
      const ev = (type, p) => grid.dispatchEvent(new PointerEvent(type, {
        bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: p.x, clientY: p.y,
      }));
      ev('pointerdown', points[0]);
      for (let k = 1; k < points.length; k++) {
        for (let s = 1; s <= 4; s++) {
          ev('pointermove', {
            x: points[k - 1].x + ((points[k].x - points[k - 1].x) * s) / 4,
            y: points[k - 1].y + ((points[k].y - points[k - 1].y) * s) / 4,
          });
        }
      }
      ev('pointerup', points[points.length - 1]);
    }, pts);
  } else {
    await page.mouse.move(pts[0].x, pts[0].y);
    await page.mouse.down();
    for (let k = 1; k < pts.length; k++) await page.mouse.move(pts[k].x, pts[k].y, { steps: 4 });
    await page.mouse.up();
  }
}

const BASE = '/honeybomb/?lang=en';

test('honeybomb-woorden: after Finish the card shows the words found, missed and bonus; inside the window at four sizes; a reload too', async ({ page }, info) => {
  const { puzzle } = puzzleFor('en');
  await open(page, BASE);
  await toGo(page);
  const [w] = puzzle.words;
  await page.clock.runFor(1500);
  await swipe(page, w.path, info.project);
  await expect(page.locator('.slot.found')).toHaveCount(1);
  // a bonus word, typed (a keyboard is a desktop input)
  const bonus = info.project.use.hasTouch ? null
    : (puzzle.bonus || []).find((b) => !puzzle.words.some((x) => x.word.startsWith(b))) ?? null;
  if (bonus) {
    await page.keyboard.type(bonus, { delay: 10 });
    await page.keyboard.press('Enter');
    await expect(page.locator('#toast')).toContainText('Bonus word');
  }
  await page.locator('#stopBtn').click();
  await page.clock.runFor(G.endRevealDelayMs + 100);
  const card = page.locator('#result');
  await expect(card).toBeVisible();
  const words = card.locator('#resWords');
  await expect(words).toBeVisible();
  await expect(words).toHaveAttribute('aria-label', 'The words');
  const found = words.locator('.ew-found');
  await expect(found.locator('h3')).toHaveText('Found words 1');
  await expect(found.locator('li')).toHaveText([w.word.toUpperCase()]);
  const missed = puzzle.words.slice(1).map((x) => x.word).sort((a, b) => a.length - b.length || a.localeCompare(b));
  await expect(words.locator('.ew-missed h3')).toHaveText(`Missed words ${missed.length}`);
  await expect(words.locator('.ew-missed li')).toHaveText(missed.map((x) => x.toUpperCase()));
  if (bonus) await expect(words.locator('.ew-bonus li')).toHaveText([bonus.toUpperCase()]);
  else await expect(words.locator('.ew-bonus')).toHaveCount(0);
  // every word stands once: the pill row above the comb steps aside, the old lines are gone
  await expect(page.locator('#slots')).toBeHidden();
  await expect(card.locator('p.missed, p.bonus-list')).toHaveCount(0);
  const vp = page.viewportSize();
  if (vp.width >= 960 && vp.width / vp.height >= 5 / 4) {
    // the comb beside the card: a missed word is a button that shows its place on the comb
    const first = puzzle.words.find((x) => x.word === missed[0]);
    const b = words.locator('.ew-missed li button').first();
    await expect(words.locator('.ew-missed li button')).toHaveCount(missed.length);
    await expect(b).toHaveAttribute('aria-label', `${missed[0].toUpperCase()}: show it on the comb`);
    await b.click();
    await expect(page.locator('.tile.active')).toHaveCount(new Set(first.path).size);
  } else {
    // the card lies over the comb: plain words
    await expect(words.locator('.ew-missed li button')).toHaveCount(0);
  }
  // the comb in sight or not follows the window: buttons on a wide one, plain words on a phone
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(words.locator('.ew-missed li button')).toHaveCount(missed.length);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(words.locator('.ew-missed li button')).toHaveCount(0);
  await expect(words.locator('.ew-missed li')).toHaveCount(missed.length);
  // readable at four sizes: inside the window, no word cut off
  for (const [vw, vh] of [[360, 640], [390, 844], [768, 1024], [1280, 800]]) {
    await page.setViewportSize({ width: vw, height: vh });
    await words.scrollIntoViewIfNeeded();
    const r = await words.boundingBox();
    expect(r.x, `${vw}×${vh}`).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width, `${vw}×${vh}`).toBeLessThanOrEqual(vw + 1);
    const cut = await words.locator('li > *').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
    expect(cut, `${vw}×${vh}`).toBe(0);
    const size = await words.locator('li > *').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(size).toBeGreaterThanOrEqual(15);
  }
  // one play per day: a reload shows the card with the same words
  await page.reload();
  await page.locator('.tile').first().waitFor();
  await expect(page.locator('#result #resWords .ew-found li')).toHaveText([w.word.toUpperCase()]);
  await expect(page.locator('#result #resWords .ew-missed li')).toHaveCount(missed.length);
  await expect(page.locator('#slots')).toBeHidden();
});

test('honeybomb-woorden: in Dutch', async ({ page }, info) => {
  const { puzzle } = puzzleFor('nl');
  await open(page, '/honeybomb/?lang=nl');
  await toGo(page);
  await page.clock.runFor(1500);
  await swipe(page, puzzle.words[0].path, info.project);
  await expect(page.locator('.slot.found')).toHaveCount(1);
  await page.locator('#stopBtn').click();
  await page.clock.runFor(G.endRevealDelayMs + 100);
  const words = page.locator('#result #resWords');
  await expect(words).toHaveAttribute('aria-label', 'De woorden');
  await expect(words.locator('.ew-found h3')).toHaveText('Gevonden woorden 1');
  await expect(words.locator('.ew-missed h3')).toHaveText(`Gemiste woorden ${puzzle.words.length - 1}`);
});

test('honeybomb-woorden: no word found: the missed words only', async ({ page }) => {
  const { puzzle } = puzzleFor('en');
  await open(page, BASE);
  await toGo(page);
  await page.locator('#stopBtn').click();
  await page.clock.runFor(G.endRevealDelayMs + 100);
  const words = page.locator('#result #resWords');
  await expect(words.locator('.ew-found')).toHaveCount(0);
  await expect(words.locator('.ew-missed li')).toHaveCount(puzzle.words.length);
  // the same after a reload (the stored result)
  await page.reload();
  await page.locator('.tile').first().waitFor();
  await expect(page.locator('#result #resWords .ew-found')).toHaveCount(0);
  await expect(page.locator('#result #resWords .ew-missed li')).toHaveCount(puzzle.words.length);
});

test('honeybomb-woorden: flag off, the card as before and the pill row stays', async ({ page }) => {
  await page.addInitScript(() => { window.__zbTestFlags = { 'honeybomb-woorden': false }; });
  const { puzzle } = puzzleFor('en');
  await open(page, BASE);
  await toGo(page);
  await page.locator('#stopBtn').click();
  await page.clock.runFor(G.endRevealDelayMs + 100);
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#resWords')).toHaveCount(0);
  await expect(page.locator('#slots')).toBeVisible();
  await expect(page.locator('.slot.missed')).toHaveCount(puzzle.words.length);
});
