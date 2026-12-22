// Smoke tests for the game in real browser engines. Time is driven with Playwright's fake
// clock, so the Ready/Set/Go preview, the fuse and the timeout are exact.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { puzzleNumber, backlogIndex } from '../../public/js/daily.js';
import { tileCenter, tileCount } from '../../public/js/hex.js';
import { gameConfig, puzzleFileName } from '../../public/js/difficulty.js';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));
const G = gameConfig(cfg, 'normal'); // the default level
const START = new Date('2026-12-20T09:00:00+01:00');
const PAUSE = new Date('2026-12-20T09:00:02+01:00');

function puzzleFor(lang, when = START, level = 'normal') {
  const data = JSON.parse(readFileSync(new URL(`../../public/puzzles/${puzzleFileName(lang, level)}`, import.meta.url)));
  const n = puzzleNumber(when.getTime(), cfg.daily);
  return { n, puzzle: data.puzzles[backlogIndex(n, data.count)] };
}

async function open(page, lang = 'en', path = '/honeybomb/') {
  await page.clock.install({ time: START });
  // the fuse is the live behaviour: flag kiss off (its open clock: honeybomb-open.spec.mjs). A test's own flags, set before, stay.
  await page.addInitScript(() => { window.__zbTestFlags = { kiss: false, ...(window.__zbTestFlags ?? {}) }; });
  await page.goto(`${path}?lang=${lang}`);
  await page.locator('.tile').first().waitFor();
  await page.clock.pauseAt(PAUSE);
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

/** Swipes along tile indices with real input: CDP touch on Chromium touch devices, a
 *  synthetic touch PointerEvent stream on WebKit touch (no touch-move API there), mouse otherwise. */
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

test.describe('Honeybomb', () => {
  test('loads only its own files (no analytics, fonts or scripts from elsewhere)', async ({ page, baseURL }) => {
    const foreign = [];
    page.on('request', (r) => { if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) foreign.push(r.url()); });
    await open(page);
    await toGo(page);
    expect(foreign).toEqual([]);
  });

  test('same date gives the same puzzle on two devices in different time zones', async ({ browser }) => {
    const grids = [];
    for (const opts of [
      { timezoneId: 'America/New_York', viewport: { width: 1280, height: 800 } },
      { timezoneId: 'Asia/Tokyo', viewport: { width: 390, height: 844 }, isMobile: !browser.browserType().name().includes('firefox') },
    ]) {
      const ctx = await browser.newContext(opts);
      const page = await ctx.newPage();
      await open(page);
      grids.push({
        n: await page.locator('#puzzleNo').textContent(),
        letters: (await page.locator('.tile text').allTextContents()).join(''),
      });
      await ctx.close();
    }
    const { n, puzzle } = puzzleFor('en');
    expect(grids[0]).toEqual(grids[1]);
    expect(grids[0].n).toBe(`#${n}`);
    expect(grids[0].letters).toBe(puzzle.grid.toUpperCase());
  });

  test('typing finds a word, marks it and resets the fuse', async ({ page }, info) => {
    test.skip(!!info.project.use.hasTouch, 'typing is a desktop input');
    const { puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    await page.clock.runFor(1500);
    const leftBefore = Number(await page.locator('#fuse').getAttribute('data-left'));
    expect(leftBefore).toBeLessThan(G.perWordTimerMs - 1000);
    await page.keyboard.type(puzzle.words[0].word, { delay: 10 });
    await expect(page.locator('.slot.found')).toHaveCount(1);
    await expect(page.locator('#fuse')).toHaveAttribute('data-resets', '1');
    await page.clock.runFor(100);
    const leftAfter = Number(await page.locator('#fuse').getAttribute('data-left'));
    expect(leftAfter).toBeGreaterThan(G.perWordTimerMs - 500);
    expect(Number(await page.locator('#score').textContent())).toBeGreaterThan(0);
  });

  test('swiping finds a word', async ({ page }, info) => {
    const { puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    const w = puzzle.words.find((x) => x.word.length >= 5) || puzzle.words[0];
    await swipe(page, w.path, info.project);
    await expect(page.locator('.slot.found')).toHaveCount(1);
    await expect(page.locator('.slot.found').first()).toHaveText(w.word.toUpperCase());
    await expect(page.locator('#fuse')).toHaveAttribute('data-resets', '1');
  });

  test('a false start costs the penalty on the first fuse', async ({ page }, info) => {
    const { puzzle } = puzzleFor('en');
    await open(page);
    await page.locator('#playBtn').click();
    await page.clock.runFor(G.previewReadyMs + 100);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'set');
    if (info.project.use.hasTouch) await swipe(page, puzzle.words[0].path.slice(0, 2), info.project);
    else await page.keyboard.press(puzzle.grid[0]);
    await expect(page.locator('#app')).toHaveAttribute('data-false-start', 'true');
    await page.clock.runFor(G.previewSetMs);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await expect(page.locator('#fuse')).toHaveAttribute('data-fuse-ms', String(G.perWordTimerMs - G.falseStartPenaltyMs));
    // The round now blows up after the shortened fuse.
    await page.clock.runFor(G.perWordTimerMs - G.falseStartPenaltyMs + 50);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'over');
  });

  test('the fuse runs out: boom, result, missed words revealed, one play per day', async ({ page }) => {
    const { puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    await page.clock.runFor(G.perWordTimerMs - 100);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await page.clock.runFor(200);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'over');
    await page.clock.runFor(G.endRevealDelayMs + 100);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#resFound b')).toHaveText(`0/${puzzle.words.length}`);
    await expect(page.locator('.slot.missed')).toHaveCount(puzzle.words.length);
    await page.reload();
    await page.locator('.tile').first().waitFor();
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#intro')).toBeHidden();
  });

  test('after midnight (Amsterdam) the next puzzle loads by itself', async ({ page }) => {
    const { n } = puzzleFor('en');
    await open(page);
    await toGo(page);
    await page.clock.runFor(G.perWordTimerMs + G.endRevealDelayMs + 200);
    await expect(page.locator('#countdown')).toContainText(/\d\d:\d\d:\d\d/);
    await page.clock.fastForward('15:00:00'); // 09:00 + 15 h = past midnight
    await page.clock.runFor(1100);
    await expect(page.locator('#puzzleNo')).toHaveText(`#${n + 1}`);
    await expect(page.locator('#intro')).toBeVisible();
  });

  test('share text and link carry no words or letters of the solution', async ({ page, context }, info) => {
    if (info.project.name.includes('chromium')) await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const { n, puzzle } = puzzleFor('en');
    await open(page);
    await toGo(page);
    if (info.project.use.hasTouch) await swipe(page, puzzle.words[0].path, info.project);
    else await page.keyboard.type(puzzle.words[0].word);
    await expect(page.locator('.slot.found')).toHaveCount(1);
    await page.clock.runFor(G.perWordTimerMs + G.endRevealDelayMs + 200);
    await page.evaluate(() => { navigator.share = undefined; });
    await page.locator('#shareBtn').click();
    const shared = await page.evaluate(() => window.__honeybombLastShare);
    expect(shared.text).toMatch(new RegExp(`^💣 Honeybomb #${n} · Normal · 1/${puzzle.words.length} · \\d+\\.\\ds avg\\n[🟩🟨]⬛+$`, 'u'));
    const url = new URL(shared.url);
    expect(url.pathname).toBe(`/r/${n}`);
    expect(url.searchParams.get('s')).toMatch(/^1-\d-\d+-[gy]x+$/);
    expect(url.searchParams.get('d')).toBe('normal');
    for (const { word } of puzzle.words) {
      expect(shared.text.toLowerCase()).not.toContain(word);
      expect(shared.url.toLowerCase()).not.toContain(word);
    }
  });

  test('teaser page and OG image are served without JavaScript', async ({ request }) => {
    const res = await request.get('/r/12?s=6-8-38-ggygggxx&d=hard&l=nl');
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain('<meta property="og:image" content="http://localhost:8788/og/12.png?s=6-8-38-ggygggxx&amp;d=hard&amp;l=nl">');
    expect(html).toContain('<h1>Honeybomb #12 · Moeilijk</h1>');
    expect(html).toContain('href="/honeybomb/?lang=nl&amp;d=hard"');
    expect(html).toContain('Play today’s Honeybomb');
    const img = await request.get('/og/12.png?s=6-8-38-ggygggxx&d=hard&l=nl');
    expect(img.status()).toBe(200);
    expect(img.headers()['content-type']).toBe('image/png');
    const body = await img.body();
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(627);
    // Link-preview crawlers may probe with HEAD first.
    expect((await request.head('/og/12.png?s=6-8-38-ggygggxx')).status()).toBe(200);
    expect((await request.head('/r/12?s=6-8-38-ggygggxx')).status()).toBe(200);
    expect((await request.get('/licenses.txt')).status()).toBe(200);
  });

  test('embed: allowed on Mark\'s site and Honeybomb itself, blocked elsewhere', async ({ page, browserName, baseURL }) => {
    test.skip(browserName === 'webkit', 'frame blocking is checked in Chromium and Firefox');
    const csp = (await page.request.get('/embed/')).headers()['content-security-policy'];
    expect(csp).toContain("frame-ancestors 'self' https://westerweel.work https://www.westerweel.work https://honeybomb.westerweel.work");
    const host = (frameSrc) => `<!doctype html><title>host</title><iframe id="f" src="${frameSrc}" width="360" height="700"></iframe>`;
    // Pretend pages on other origins, served by Playwright (no network): Mark's site, a stranger,
    // and Honeybomb itself at an https origin, proxied to the local server with its real headers.
    // (Proxying avoids the browser's mixed-content and local-network rules for http://localhost.)
    const HB = 'https://honeybomb.test';
    await page.context().route(`${HB}/**`, async (r) => {
      const u = new URL(r.request().url());
      const res = await r.fetch({ url: `${baseURL}${u.pathname}${u.search}` });
      await r.fulfill({ response: res });
    });
    await page.route('https://www.westerweel.work/hb-test', (r) => r.fulfill({ contentType: 'text/html', body: host(`${HB}/embed/`) }));
    await page.route('https://example.org/hb-test', (r) => r.fulfill({ contentType: 'text/html', body: host(`${HB}/embed/`) }));
    const playIn = async () => {
      const frame = page.frames().find((f) => f !== page.mainFrame());
      if (!frame) return 0;
      // A refused frame can hang on some engines; treat no answer within 3 s as "not loaded".
      const timeout = new Promise((resolve) => { setTimeout(() => resolve(0), 3000); });
      return Promise.race([frame.locator('#playBtn').count().catch(() => 0), timeout]);
    };
    await page.goto('https://www.westerweel.work/hb-test');
    await expect.poll(playIn, { timeout: 10_000 }).toBe(1);
    await page.goto('https://example.org/hb-test');
    await page.waitForTimeout(1500);
    expect(await playIn()).toBe(0);
    // Pages other than /embed may not be framed by Mark's site either.
    await page.route('https://westerweel.work/hb-test2', (r) => r.fulfill({ contentType: 'text/html', body: host(`${HB}/`) }));
    await page.goto('https://westerweel.work/hb-test2');
    await page.waitForTimeout(1500);
    expect(await playIn()).toBe(0);
  });

  test('works at 320 px wide (embed) without horizontal scroll; the start screen fits the board', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 640 } });
    const page = await ctx.newPage();
    await open(page, 'nl', '/embed/');
    for (const level of ['normal', 'easy']) {
      if (level !== 'normal') {
        await page.locator(`#levelSwitch button[data-level="${level}"]`).click();
        await expect(page.locator('#levelSwitch button[aria-pressed="true"]')).toHaveAttribute('data-level', level);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      const board = await page.locator('.board').boundingBox();
      for (const sel of ['#levelSwitch', '#playBtn']) {
        const b = await page.locator(sel).boundingBox();
        expect(b.y, sel).toBeGreaterThanOrEqual(board.y - 1);
        expect(b.y + b.height, sel).toBeLessThanOrEqual(board.y + board.height + 1);
      }
    }
    await expect(page.locator('#playBtn')).toHaveText('Spelen');
    await expect(page.locator('#levelSwitch button[data-level="hard"]')).toHaveText('Moeilijk');
    // The header (number, level badge, EN/NL, ?) fits at common phone widths too.
    for (const width of [320, 375, 412]) {
      await page.setViewportSize({ width, height: 700 });
      await page.locator('#levelSwitch button[data-level="easy"]').click(); // longest Dutch name
      const about = await page.locator('#aboutLink').boundingBox();
      expect(about.x + about.width, `width ${width}`).toBeLessThanOrEqual(width);
    }
    await ctx.close();
  });

  test('levels: Normal by default, the choice loads its own puzzle and fuse and is remembered', async ({ page }) => {
    const { puzzle: normal } = puzzleFor('en');
    const { puzzle: easy } = puzzleFor('en', START, 'easy');
    await open(page);
    await expect(page.locator('#levelSwitch button[aria-pressed="true"]')).toHaveAttribute('data-level', 'normal');
    await expect(page.locator('#levelBadge')).toHaveText('Normal');
    expect((await page.locator('.tile text').allTextContents()).join('')).toBe(normal.grid.toUpperCase());
    const E = gameConfig(cfg, 'easy');
    await expect(page.locator('#levelInfo')).toContainText(`${G.perWordTimerMs / 1000} s per word`);
    await page.locator('#levelSwitch button[data-level="easy"]').click();
    await expect(page.locator('#levelBadge')).toHaveText('Easy');
    await expect(page.locator('#levelInfo')).toContainText(`${E.perWordTimerMs / 1000} s per word`);
    await expect(page.locator('#levelInfo')).toContainText(`${tileCount(easy.rings)} tiles`);
    await expect(page.locator('.tile')).toHaveCount(tileCount(easy.rings));
    expect((await page.locator('.tile text').allTextContents()).join('')).toBe(easy.grid.toUpperCase());
    await page.reload();
    await page.locator('.tile').first().waitFor();
    await expect(page.locator('#levelSwitch button[aria-pressed="true"]')).toHaveAttribute('data-level', 'easy');
    // The easy fuse is longer; let it run out, then the result offers the other levels.
    await page.locator('#playBtn').click();
    await page.clock.runFor(E.previewReadyMs + E.previewSetMs + 50);
    await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
    await expect(page.locator('#fuse')).toHaveAttribute('data-fuse-ms', String(E.perWordTimerMs));
    await page.clock.runFor(E.perWordTimerMs + E.endRevealDelayMs + 200);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#resultLevels button[data-level="easy"]')).toHaveAttribute('data-played', 'true');
    await page.locator('#resultLevels button[data-level="hard"]').click();
    await expect(page.locator('#intro')).toBeVisible();
    await expect(page.locator('#levelBadge')).toHaveText('Hard');
    await expect(page.locator('.tile')).toHaveCount(37);
  });

  test('storage blocked: the round still plays and the result marks the level just played', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
    });
    await page.addInitScript(() => { window.__zbTestFlags = { kiss: true }; });
    await open(page);
    // nothing can be kept: the how-to card (flag kiss, forced on here) comes every time
    await page.locator('#howOk').click();
    await expect(page.locator('#storageNote')).toBeVisible();
    await toGo(page);
    await page.locator('#stopBtn').click(); // the open clock: the player ends the round
    await page.clock.runFor(G.endRevealDelayMs + 200);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#resultLevels button[data-level="normal"]')).toHaveAttribute('data-played', 'true');
    await expect(page.locator('#streak')).toHaveCount(0);
  });

  test('a shared link opens the game at the shared level (?d=)', async ({ page }) => {
    await page.clock.install({ time: START });
    await page.goto('/honeybomb/?lang=nl&d=hard');
    await page.locator('.tile').first().waitFor();
    await expect(page.locator('#levelBadge')).toHaveText('Moeilijk');
    await expect(page.locator('.tile')).toHaveCount(37);
  });
});

test('tile geometry used by the tests matches the game', () => {
  expect(tileCenter({ q: 0, r: 0 }, 50)).toEqual({ x: 0, y: 0 });
});
