// The test build (docs/how-to/test-build.md) on the hosts it is about. The browser asks for
// https://<host>/…; every request is answered from the local server (wrangler pages dev), so the page
// runs with the real hostname. `on` serves scripts/test-build.on.js as js/klassiek/test-build.js, as
// scripts/stage-preview.sh does for a branch preview. Nothing leaves the machine (other hosts: aborted).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const ON = readFileSync(new URL('../../scripts/test-build.on.js', import.meta.url), 'utf8');
const LOCAL = `http://localhost:${Number(process.env.HB_PORT) || 8788}`;
const START = new Date('2026-12-20T09:00:00+01:00');
const PREVIEW = 'https://feat-test-unlock.honeybomb.pages.dev';
// every game, with its highest level (never free: the first level is)
const GAMES = {
  woordzoeker: 'groot', sudoku: 'moeilijk', sterren: '10', kruiswoord: 'groot',
  woordraden: '6', schenken: '10', tweeling: '6', kiezels: 'vlot', legpuzzel: '64', schuifpuzzel: '5',
};

test.use({ serviceWorkers: 'block' });

/** The page as served on `origin`, with the test build when `on`. */
async function as(page, origin, { on }) {
  await page.clock.install({ time: START });
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    // Legpuzzel's pictures from disk (tests/e2e/pictures.mjs: the dev server is spared the big files)
    if (/^\/klassiek\/legpuzzel\/img\/[a-z]+\.jpg$/.test(url.pathname)) {
      return route.fulfill({ path: fileURLToPath(new URL(`../../public${url.pathname}`, import.meta.url)), contentType: 'image/jpeg' }).catch(() => {});
    }
    if (on && url.pathname === '/js/klassiek/test-build.js') {
      return route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: ON });
    }
    const response = await route.fetch({ url: `${LOCAL}${url.pathname}${url.search}` }).catch(() => null);
    // a request still running when the test ends (a prefetch, a font) just goes
    return response ? route.fulfill({ response }).catch(() => {}) : route.abort().catch(() => {});
  });
}

test.afterEach(async ({ page }) => page.unrouteAll({ behavior: 'ignoreErrors' }));

const badge = (page) => page.locator('#zbTestBadge');

test('a branch preview with the test build: the badge, every game at every level, the archive, Honeybomb', async ({ page }) => {
  await as(page, PREVIEW, { on: true });
  await page.goto(`${PREVIEW}/puzzels/`);
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(badge(page)).toHaveText('Testversie');
  await expect(badge(page)).toBeVisible();
  // Instellingen: the test build's own words, nothing to buy
  await page.goto(`${PREVIEW}/puzzels/instellingen/`);
  await expect(page.locator('#testBuildNote')).toBeVisible();
  await expect(page.locator('#fullBtn')).toHaveCount(0);
  await expect(page.locator('#codeBtn')).toHaveCount(0);
  await expect(badge(page)).toBeVisible();
  // every game plays a new puzzle at its highest level (without the full version: the easiest), no level locked
  for (const [game, level] of Object.entries(GAMES)) {
    await page.goto(`${PREVIEW}/klassiek/${game}/?niveau=${level}`);
    // Legpuzzel offers 64 only where the screen holds it (a phone plays 32); a phone has no Woordzoeker Groot
    const asked = { legpuzzel: '(64|32)', woordzoeker: '(groot|middel)' }[game] ?? level;
    await expect(page, game).toHaveURL(new RegExp(`niveau=${asked}&nr=[a-z0-9]+`));
    // (attached: on a preview host the focus layout keeps the switch in the menu while playing)
    await expect(page.locator('#levels button').first(), game).toBeAttached();
    await expect(page.locator('#levels [data-locked]'), game).toHaveCount(0);
    await expect(page.locator('.kl-locked'), game).toHaveCount(0);
    await expect(badge(page), game).toBeVisible();
  }
  // a new puzzle at the highest level, and the archive
  await page.goto(`${PREVIEW}/klassiek/woordzoeker/?niveau=groot&nr=abcd1234`);
  await expect(page.locator('.ws-cell').first()).toBeVisible();
  await expect(page.locator('.kl-locked')).toHaveCount(0);
  await page.goto(`${PREVIEW}/klassiek/woordzoeker/?datum=2026-12-18`);
  await expect(page.locator('.ws-cell').first()).toBeVisible();
  await expect(page.locator('.kl-locked')).toHaveCount(0);
  await page.goto(`${PREVIEW}/klassiek/sudoku/?niveau=moeilijk&datum=2026-12-01`);
  await expect(page.locator('#levels button').first()).toBeAttached();
  await expect(page.locator('.kl-locked')).toHaveCount(0);
  // Honeybomb's Vrij spel: every level
  await page.goto(`${PREVIEW}/honeybomb/?lang=nl&nieuw=1`);
  await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
  await expect(page.locator('#levelSwitch [data-level="hard"]')).not.toHaveAttribute('data-locked', 'true');
  await expect(badge(page)).toBeVisible();
});

for (const [name, origin] of [['honeybomb.pages.dev (production)', 'https://honeybomb.pages.dev'], ['cortibo.nl', 'https://cortibo.nl']]) {
  test(`${name}: the test build itself opens nothing there, whatever the address says`, async ({ page }) => {
    await as(page, origin, { on: true });
    await page.goto(`${origin}/honeybomb/?lang=nl&nieuw=1&test=1&testversie=1#testversie`);
    await expect(page.locator('#playBtn')).toBeVisible();
    await expect(badge(page)).toHaveCount(0);
    // Klassiek is public on cortibo.nl since 21 Dec 2026: the same locks as production
    await expect(page.locator('#levelSwitch [data-level="hard"]')).toHaveAttribute('data-locked', 'true');
    await page.goto(`${origin}/klassiek/woordzoeker/?niveau=groot&nr=abcd1234&test=1`);
    await expect(page.locator('.kl-locked')).toBeVisible();
    await page.goto(`${origin}/klassiek/sudoku/?niveau=moeilijk`);
    await expect(page).toHaveURL(/niveau=makkelijk&nr=[a-z0-9]+/);
    await expect(badge(page)).toHaveCount(0);
    await page.goto(`${origin}/puzzels/instellingen/`);
    await expect(page.locator('#fullBtn')).toBeVisible();
    await expect(page.locator('#testBuildNote')).toHaveCount(0);
    // the address itself is the home
    await page.goto(`${origin}/`);
    await expect(page).toHaveURL(`${origin}/puzzels/`);
    await expect(badge(page)).toHaveCount(0);
  });
}

test('a branch preview without the test build (TEST_BUILD = null, as in production): locked, no badge', async ({ page }) => {
  await as(page, PREVIEW, { on: false });
  await page.goto(`${PREVIEW}/klassiek/woordzoeker/?niveau=groot&nr=abcd1234`);
  await expect(page.locator('.kl-locked')).toBeVisible();
  await expect(badge(page)).toHaveCount(0);
  await page.goto(`${PREVIEW}/puzzels/`);
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(badge(page)).toHaveCount(0);
});
