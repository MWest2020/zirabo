// Honeybomb's open clock (flag kiss, 'preview': on at localhost; Mark, 17 Dec 2026: "Honeycomb: de tijd
// maar openhouden, dus score op snel oplossen in plaats van sluiten"). No fuse ends the round: the clock
// counts up, a fast word scores more, the round ends when every word is found or the player taps
// Afronden / Finish. With the flag off the fuse works as before. Time is driven with Playwright's clock.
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

test.describe('Honeybomb: the open clock (flag kiss on)', () => {
  test('waiting far past the old fuse does not end the round; the clock counts up, calm', async ({ page }) => {
    await open(page);
    await expect(page.locator('#app')).toHaveAttribute('data-clock', 'open');
    await expect(page.locator('#fuse')).toBeHidden();
    await expect(page.locator('#clock')).toHaveText('0:00');
    await expect(page.locator('#stopBtn')).toBeHidden();
    await expect(page.locator('#tagline')).toHaveText('Sniff out every word, as fast as you can.');
    await toGo(page);
    await expect(page.locator('#stopBtn')).toBeVisible();
    await expect(page.locator('#stopBtn')).toHaveText('Finish');
    await page.clock.runFor(G.perWordTimerMs * 5); // 70 s: the old fuse would have gone off long ago
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await expect(page.locator('#clock')).toHaveText('1:10');
    await expect(page.locator('#result')).toBeHidden();
    // calm: nothing flashes or wobbles in the bar
    const anim = await page.locator('.hud').evaluate((hud) => [...hud.querySelectorAll('*')]
      .filter((el) => el.checkVisibility?.() !== false && getComputedStyle(el).animationName !== 'none').length);
    expect(anim).toBe(0);
  });

  test('finding every word ends the round with the time and the points', async ({ page, context }, info) => {
    if (info.project.name.includes('chromium')) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { n, puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    let expected = 0;
    const gaps = [1000, 20_000]; // fast, then far slower than the old fuse
    for (const [k, w] of puzzle.words.entries()) {
      const gap = gaps[k] ?? 2000;
      await page.clock.runFor(gap);
      await swipe(page, w.path, info.project);
      await expect(page.locator('.slot.found')).toHaveCount(k + 1);
      expected += w.word.length * G.pointsPerLetter;
    }
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'over');
    await page.clock.runFor(G.endRevealDelayMs + 100);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result h2')).toHaveText('All words found!');
    await expect(page.locator('#resFound b')).toHaveText(`${puzzle.words.length}/${puzzle.words.length}`);
    await expect(page.locator('#resTime b')).toHaveText(/^\d+:\d\d$/);
    const [m, s] = (await page.locator('#resTime b').textContent()).split(':').map(Number);
    const total = gaps.slice(0, puzzle.words.length).reduce((a, b) => a + b, 0) + 2000 * Math.max(0, puzzle.words.length - 2);
    expect(m * 60 + s).toBeGreaterThanOrEqual(Math.floor(total / 1000));
    expect(m * 60 + s).toBeLessThanOrEqual(Math.floor(total / 1000) + 3); // a few frames of input
    const points = Number(await page.locator('#resScore b').textContent());
    expect(points).toBe(Number(await page.locator('#score').textContent()));
    // letters plus a bonus per word: more than the letters, at most the full bonus each
    expect(points).toBeGreaterThan(expected);
    expect(points).toBeLessThanOrEqual(expected + puzzle.words.length * speedBonus(0, G));
    await expect(page.locator('#stopBtn')).toBeHidden();
    await expect(page.locator('.slot.missed')).toHaveCount(0);
    // the share line keeps its format: no x when every word was found, a slow word is yellow
    await page.evaluate(() => { navigator.share = undefined; });
    await page.locator('#shareBtn').click();
    const shared = await page.evaluate(() => window.__honeybombLastShare);
    const sp = new URL(shared.url).searchParams.get('s');
    expect(sp).toMatch(new RegExp(`^${puzzle.words.length}-${puzzle.words.length}-\\d+-gy[gy]*$`));
    expect(shared.text).toMatch(new RegExp(`^💣 Honeybomb #${n} · Normal · ${puzzle.words.length}/${puzzle.words.length} · \\d+\\.\\ds avg\\n`, 'u'));
    // one play per day, as before: a reload shows the result and the time
    await page.reload();
    await page.locator('.tile').first().waitFor();
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#clock')).toHaveText(`${m}:${String(s).padStart(2, '0')}`);
    await expect(page.locator('#streak')).toContainText('Streak: 1');
  });

  test('Finish ends the round and shows the missed words', async ({ page }, info) => {
    const { puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    const w = puzzle.words[0];
    await page.clock.runFor(1500);
    await swipe(page, w.path, info.project);
    await expect(page.locator('.slot.found')).toHaveCount(1);
    await page.clock.runFor(40_000);
    await page.locator('#stopBtn').click();
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'over');
    await page.clock.runFor(G.endRevealDelayMs + 100);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#result h2')).toHaveText('Finished');
    await expect(page.locator('#resFound b')).toHaveText(`1/${puzzle.words.length}`);
    await expect(page.locator('#resTime b')).toHaveText(/^0:4[12]$/);
    await expect(page.locator('.slot.missed')).toHaveCount(puzzle.words.length - 1);
    // the missed words in the card (flag honeybomb-woorden, on at localhost; off: the line '#result .missed')
    await expect(page.locator('#result #resWords .ew-missed h3')).toContainText('Missed words');
    for (const x of puzzle.words.slice(1)) await expect(page.locator('#result #resWords .ew-missed')).toContainText(x.word.toUpperCase());
    await expect(page.locator('#result .emoji-row')).toHaveText(new RegExp(`^🟩⬛{${puzzle.words.length - 1}}$`, 'u'));
    // the clock stands still now
    const shown = await page.locator('#clock').textContent();
    await page.clock.runFor(5000);
    await expect(page.locator('#clock')).toHaveText(shown);
  });

  test('keyboard: Enter on a focused Finish submits a typed word first, then finishes', async ({ page }, info) => {
    test.skip(!!info.project.use.hasTouch, 'typing is a desktop input');
    const { puzzle } = puzzleFor('en');
    const bonus = (puzzle.bonus || []).find((w) => !puzzle.words.some((x) => x.word.startsWith(w))) ?? puzzle.bonus[0];
    await open(page);
    await toGo(page);
    await page.locator('#stopBtn').focus();
    await page.keyboard.type(bonus, { delay: 10 });
    await page.keyboard.press('Enter');
    await expect(page.locator('#toast')).toContainText('Bonus word');
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await expect(page.locator('#stopBtn')).toBeFocused();
    await page.keyboard.press('Enter'); // nothing typed: Enter presses Finish
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'over');
  });

  test('Dutch: Afronden, the time label and the false start on the clock', async ({ page }, info) => {
    const { puzzle } = puzzleFor('nl');
    await open(page, '/honeybomb/?lang=nl');
    await page.locator('#playBtn').click();
    await page.clock.runFor(G.previewReadyMs + 100);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'set');
    if (info.project.use.hasTouch) await swipe(page, puzzle.words[0].path.slice(0, 2), info.project);
    else await page.keyboard.press(puzzle.grid[0]);
    await expect(page.locator('#toast')).toHaveText(`Valse start! +${G.falseStartPenaltyMs / 1000}s op de klok`);
    await page.clock.runFor(G.previewSetMs);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await expect(page.locator('#clock')).toHaveText(`0:0${G.falseStartPenaltyMs / 1000}`);
    await expect(page.locator('#clockLabel')).toHaveText('tijd');
    await expect(page.locator('#stopBtn')).toHaveText('Afronden');
    await page.locator('#stopBtn').click();
    await page.clock.runFor(G.endRevealDelayMs + 100);
    await expect(page.locator('#result h2')).toHaveText('Afgerond');
    await expect(page.locator('.slot.missed')).toHaveCount(puzzle.words.length);
  });

  test('Vrij spel works the same: no end by the clock, Afronden, then another puzzle', async ({ page }, info) => {
    await open(page, '/honeybomb/?lang=nl&nieuw=1');
    await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
    const grid = (await page.locator('.tile text').allTextContents()).join('').toLowerCase();
    const data = JSON.parse(readFileSync(new URL(`../../public/puzzles/${puzzleFileName('nl', 'easy')}`, import.meta.url)));
    const puzzle = data.puzzles.find((p) => p.grid === grid);
    expect(puzzle).toBeTruthy();
    await toGo(page);
    await page.clock.runFor(30_000);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await swipe(page, puzzle.words[0].path, info.project);
    await expect(page.locator('.slot.found')).toHaveCount(1);
    await page.locator('#stopBtn').click();
    await page.clock.runFor(G.endRevealDelayMs + 100);
    await expect(page.locator('#resTime b')).toHaveText(/^0:3\d$/);
    await expect(page.locator('#againBtn')).toBeVisible();
    await expect(page.locator('#shareBtn')).toHaveCount(0);
  });
});

// Mark, 21 Dec 2026 (screenshots on cortibo.nl, iPhone): Finish in the corner beside '#17 · Easy', in honey
// yellow, so it stands out; the "?" did nothing during a round.
test.describe('Honeybomb: Finish in the header, the "?" mid-round (Mark, 21 Dec 2026)', () => {
  const press = (loc, info) => (info.project.use.hasTouch ? loc.tap() : loc.click());

  test('the "?" during a round opens the card; the clock waits while it is open, then goes on', async ({ page }, info) => {
    const { puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    await page.clock.runFor(3000);
    await expect(page.locator('#clock')).toHaveText('0:03');
    await press(page.locator('#aboutLink'), info);
    const card = page.locator('#howDialog');
    await expect(card).toBeVisible();
    await expect(card).toContainText('Find them all, or tap Finish.');
    await expect(page.locator('#grid')).toBeHidden(); // no free look at the comb while the clock waits
    await page.clock.runFor(60_000); // a minute reading the card
    await expect(page.locator('#clock')).toHaveText('0:03');
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await press(page.locator('#howOk'), info);
    await expect(card).toBeHidden();
    await expect(page.locator('#grid')).toBeVisible();
    await page.clock.runFor(2000);
    await expect(page.locator('#clock')).toHaveText('0:05');
    // the round goes on: a word still counts, and its speed does not include the minute with the card
    await swipe(page, puzzle.words[0].path, info.project);
    await expect(page.locator('.slot.found')).toHaveCount(1);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
  });

  test('the "?" during Ready/Set holds the countdown', async ({ page }, info) => {
    await open(page);
    await page.locator('#playBtn').click();
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'ready');
    await press(page.locator('#aboutLink'), info);
    await expect(page.locator('#howDialog')).toBeVisible();
    await page.clock.runFor(G.previewReadyMs + G.previewSetMs + 5000);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'ready');
    await press(page.locator('#howOk'), info);
    await page.clock.runFor(G.previewReadyMs + G.previewSetMs + 50);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await expect(page.locator('#clock')).toHaveText('0:00');
  });

  for (const width of [320, 360, 375, 390, 412]) {
    test(`Finish at ${width} px: a honey pill in the header's second row, in the corner; the bar is time and points`, async ({ page }) => {
      await page.setViewportSize({ width, height: 760 });
      await open(page, '/honeybomb/?lang=nl');
      await toGo(page);
      const stop = page.locator('#stopBtn');
      await expect(stop).toBeVisible();
      await expect(stop).toHaveText('Afronden');
      expect(await stop.evaluate((b) => b.parentElement.classList.contains('top'))).toBe(true);
      const box = async (sel) => page.locator(sel).boundingBox();
      const [s, no, badge, about, lang, clock, score] = await Promise.all(
        ['#stopBtn', '#puzzleNo', '#levelBadge', '#aboutLink', '#langSwitch', '.clock', '.score'].map(box));
      const mid = (b) => b.y + b.height / 2;
      // the second row: the number and the level on the left, Finish in the right corner
      expect(Math.abs(mid(s) - mid(no)), 'Finish on the row of the number').toBeLessThan(14);
      expect(Math.abs(mid(s) - mid(badge)), 'Finish on the row of the level').toBeLessThan(14);
      expect(s.x, 'Finish right of the level').toBeGreaterThan(badge.x + badge.width);
      expect(s.x + s.width, 'Finish inside the window').toBeLessThanOrEqual(width - 8);
      expect(Math.abs((s.x + s.width) - (about.x + about.width)), 'Finish under the "?" corner').toBeLessThan(2);
      // the first row keeps back, the name, NL/EN and "?", all inside the window
      expect(about.y + about.height, 'the "?" above Finish').toBeLessThanOrEqual(s.y);
      expect(Math.abs(mid(lang) - mid(about)), 'NL/EN on the first row').toBeLessThan(6);
      expect(lang.x + lang.width).toBeLessThanOrEqual(about.x);
      expect(about.x + about.width).toBeLessThanOrEqual(width);
      // the bar under it: the time and the points side by side, inside the window
      expect(Math.abs(mid(clock) - mid(score))).toBeLessThan(4);
      expect(clock.x).toBeGreaterThanOrEqual(0);
      expect(score.x + score.width).toBeLessThanOrEqual(width);
      // honey, as the chosen language
      const bg = await stop.evaluate((b) => getComputedStyle(b).backgroundColor);
      expect(bg).toBe(await page.locator('#langSwitch button[aria-pressed="true"]').evaluate((b) => getComputedStyle(b).backgroundColor));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test('flag kiss off (config): the fuse ends the round as before, no clock, no Finish', async ({ page }) => {
  // the public domain's behaviour: the config with the flag off (no network detour: the file on disk)
  const off = structuredClone(cfg);
  off.platform.flags.kiss = 'off';
  await page.route('**/config.json', (r) => r.fulfill({ json: off }));
  const { puzzle } = puzzleFor('en');
  await open(page);
  await expect(page.locator('#app')).not.toHaveAttribute('data-clock', 'open');
  await expect(page.locator('#clock')).toHaveCount(0);
  await expect(page.locator('#stopBtn')).toHaveCount(0);
  await expect(page.locator('#fuse')).toBeVisible();
  await expect(page.locator('#tagline')).toHaveText('Sniff out the words before it blows.');
  await toGo(page);
  await page.clock.runFor(G.perWordTimerMs - 100);
  await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
  await page.clock.runFor(200);
  await expect(page.locator('#app')).toHaveAttribute('data-phase', 'over');
  await page.clock.runFor(G.endRevealDelayMs + 100);
  await expect(page.locator('#result h2')).toHaveText('Boom!');
  await expect(page.locator('#resAvg')).toHaveCount(1);
  await expect(page.locator('#resTime')).toHaveCount(0);
  await expect(page.locator('.slot.missed')).toHaveCount(puzzle.words.length);
});
