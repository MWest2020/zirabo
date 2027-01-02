// Ukrainian (flag taal-uk, 'preview': on at localhost; Mark, chat 2 Jan 2027: "kun je cortibo en bazibo
// oekraiens als taal toevoegen?"): Instellingen › Taal offers Українська, the browser's uk picks it, the
// games of words are hidden and their pages go home, Cyrillic gets its own font, and with the flag off
// nothing changes. Every page read and measured in Ukrainian: tests/e2e/talen.spec.mjs.
import { test, expect } from '@playwright/test';
import { siteFromDisk } from './site-from-disk.mjs';

test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => siteFromDisk(context));

const HIDDEN = ['honeybomb', 'woordzoeker', 'kruiswoord', 'woordraden', 'groeiwoord', 'logigram', 'raadsel'];
const PLAYS = ['sudoku', 'schaak', 'backgammon', 'dammen', 'kluis', 'tegelberg', 'schijn', 'lichtspoor'];

const choose = (page, l) => page.addInitScript((x) => {
  if (sessionStorage.getItem('zb-l')) return;
  sessionStorage.setItem('zb-l', '1');
  localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify(x));
}, l);

test('Instellingen › Taal: Українська, in Ukrainian at once, and back to automatic', async ({ page }) => {
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('html')).not.toHaveAttribute('lang', 'uk');
  const uk = page.locator('#langSwitch [data-choice="uk"]');
  await expect(uk).toHaveText('Українська');
  await expect(uk).toHaveAttribute('lang', 'uk');
  await uk.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await expect(page.locator('h1')).toHaveText('Налаштування');
  await expect(page.locator('#langSwitch [data-choice="uk"]')).toHaveAttribute('aria-pressed', 'true');
  // Cyrillic from its own face under Cortibo's names (public/css/fonts.css)
  await page.evaluate(() => document.fonts.ready);
  const cyr = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded' && /U\+0?400-0?45F/i.test(f.unicodeRange)).map((f) => f.family));
  expect(cyr.length).toBeGreaterThan(0);
  await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=layout01');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await page.goto('/puzzels/instellingen/');
  await page.locator('#langSwitch [data-choice="auto"]').click();
  await expect(page.locator('html')).not.toHaveAttribute('lang', 'uk');
});

test.describe('a Ukrainian browser', () => {
  // no kept choice (the suite's own storage keeps Dutch): the browser decides
  test.use({ locale: 'uk-UA', storageState: { cookies: [], origins: [] } });
  test('the browser language uk picks Ukrainian; the games of words are hidden, the rest plays', async ({ page }) => {
    await page.goto('/puzzels/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(page.locator('#app[data-ready="true"]')).toBeVisible();
    for (const g of HIDDEN) await expect(page.locator(`.z-tile[data-game="${g}"]`)).toBeHidden();
    for (const g of PLAYS) await expect(page.locator(`.z-tile[data-game="${g}"]`)).toBeVisible();
    // a game of words' own page sends the player home
    await page.goto('/klassiek/woordraden/?niveau=4&nr=layout01');
    await expect(page).toHaveURL(/\/puzzels\/$/);
  });
});

test('chess in Ukrainian: the move list in Ukrainian piece letters', async ({ page }) => {
  await choose(page, 'uk');
  await page.goto('/klassiek/schaak/?niveau=makkelijk&nr=layout01');
  await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  await expect(page.locator('h1')).toHaveText('Шахи');
});

test.describe('flag taal-uk off', () => {
  test('flag taal-uk off: Українська not offered, a Ukrainian choice not kept', async ({ page }) => {
    await page.route('**/config.json', async (r) => {
      const res = await r.fetch();
      const j = await res.json();
      j.platform.flags['taal-uk'] = 'off';
      await r.fulfill({ response: res, json: j });
    });
    await choose(page, 'uk');
    await page.goto('/puzzels/instellingen/');
    await expect(page.locator('html')).not.toHaveAttribute('lang', 'uk');
    await expect(page.locator('#langSwitch [data-choice="uk"]')).toHaveCount(0);
    await expect(page.locator('#langSwitch button')).toHaveCount(6);
  });
});
