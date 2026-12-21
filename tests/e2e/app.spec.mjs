// The Android app's purchase flow, in a browser with a stand-in app (tests/fake-play.mjs: Capacitor's
// bridge and a fake Google Play). The real app is tried on an emulator in the workflow android. One
// browser is enough here: the pages are the website's; only the store mode is new.
import { test, expect } from '@playwright/test';
import { installFakeApp } from '../fake-play.mjs';

test.use({ serviceWorkers: 'block' });
test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'one browser is enough');

const START = new Date('2026-12-20T09:00:00+01:00');
const NUMBERS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
async function passGate(page) {
  const text = await page.locator('#gateQuestion').textContent();
  const [, a, b] = /Hoeveel is (\S+) keer (\S+)\?/.exec(text);
  await page.locator('#gateAnswer').fill(String(NUMBERS.indexOf(a) * NUMBERS.indexOf(b)));
  await page.locator('#gateOk').click();
}
async function openApp(page, path, options = {}) {
  await page.clock.install({ time: START });
  await page.addInitScript(installFakeApp, options);
  await page.goto(path);
}
// Never in the app: a price or a way to buy outside Google Play, the website, the preview stub.
async function noWebsiteSelling(page) {
  const text = await page.locator('body').innerText();
  for (const w of [/Stripe/, /Naar betalen/, /website/i, /preview/i, /Ik heb al een code/, /iDEAL/]) expect(text).not.toMatch(w);
  await expect(page.locator('#payLink')).toHaveCount(0);
}

test('app: the home sells through Google Play, with restore and "Al een code?"', async ({ page }) => {
  await openApp(page, '/puzzels/instellingen/');
  await expect(page.locator('#full')).toContainText('Alles open voor € 1,00');
  await expect(page.locator('#restoreBtn')).toBeVisible();
  await expect(page.locator('#codeBtn')).toHaveText('Al een code? Vul hem hier in');
  await noWebsiteSelling(page);
  await page.locator('#fullBtn').click();
  await expect(page.locator('#storeBuy')).toHaveText('Kopen via Google Play');
  await expect(page.locator('#unlockDialog')).toContainText('Eén keer € 1,00');
  await noWebsiteSelling(page);
  await page.locator('#storeBuy').click();
  await expect(page.locator('#unlockDialog')).toContainText('Voor volwassenen');
  await passGate(page);
  await expect(page.locator('#codeResult')).toHaveText('Gelukt: alle puzzels zijn open op dit apparaat.');
  await page.locator('#codeDone').click();
  await expect(page.locator('#full')).toContainText('gekocht via Google Play');
  // the next start: open at once, and Google Play still says so
  await page.reload();
  await expect(page.locator('#full')).toContainText('gekocht via Google Play');
  // a new puzzle at the hardest level opens now (flag kiss, on in the app since 18 Dec 2026: the line
  // above the board says nothing for a new puzzle)
  await page.goto('/klassiek/sudoku/?niveau=moeilijk&nr=abcd1234');
  await expect(page.locator('#levels [aria-pressed="true"]')).not.toHaveAttribute('data-locked', 'true');
  await expect(page.locator('.kl-locked')).toHaveCount(0);
  await expect(page.locator('#meta')).toHaveText('');
  // an archive day opens now
  await page.goto('/klassiek/sudoku/?datum=2026-12-18');
  await expect(page.locator('#meta')).toContainText('Archief');
});

test('app: without Google Play the offer says so and leads to the code field, never to a payment', async ({ page }) => {
  await openApp(page, '/puzzels/instellingen/', { play: false });
  await expect(page.locator('#full')).toContainText('Alles open');
  await page.locator('#fullBtn').click();
  await page.locator('#storeBuy').click();
  await passGate(page);
  await expect(page.locator('#storeStatus')).toContainText('Google Play is nu niet bereikbaar', { timeout: 30_000 });
  await page.locator('#storeCode').click();
  await expect(page.locator('#codeInput')).toBeVisible();
  await expect(page.locator('#unlockDialog')).toContainText('Heb je al een code voor de volledige versie? Vul hem hier in.');
  await expect(page.locator('#unlockDialog')).not.toContainText('Bazibo'); // no other app named on the empty field (store-compliance.md)
  await noWebsiteSelling(page);
  await page.locator('#codeInput').fill('BZB1.dit-is-geen-code');
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeStatus')).toContainText('geen geldige code');
});

test('app: restore that finds nothing offers the code; a cancelled purchase just closes', async ({ page }) => {
  await openApp(page, '/puzzels/instellingen/', { order: 'cancel' });
  await page.locator('#restoreBtn').click();
  await passGate(page);
  await expect(page.locator('#storeStatus')).toContainText('Er is geen aankoop gevonden');
  await expect(page.locator('#storeCode')).toBeVisible();
  await page.locator('#storeClose').click();
  await page.locator('#fullBtn').click();
  await page.locator('#storeBuy').click();
  await passGate(page);
  await expect(page.locator('#unlockDialog')).not.toBeVisible();
  await expect(page.locator('#full')).toContainText('Alles open voor');
});

test('app: a locked archive day opens by itself when Google Play says the account owns it', async ({ page }) => {
  await openApp(page, '/klassiek/sudoku/?datum=2026-12-18', { owned: true });
  await expect(page.locator('#meta')).toContainText('Archief', { timeout: 15_000 });
  await expect(page.locator('.kl-locked')).toHaveCount(0);
});

test('app: a purchase that arrives late says it waits, then opens in the same dialog', async ({ page }) => {
  await openApp(page, '/puzzels/instellingen/', { arriveMs: 10_000 });
  await page.locator('#fullBtn').click();
  await page.locator('#storeBuy').click();
  await passGate(page);
  await expect(page.locator('#storeStatus')).toContainText('wacht nog op Google Play', { timeout: 20_000 });
  await expect(page.locator('#codeResult')).toHaveText('Gelukt: alle puzzels zijn open op dit apparaat.', { timeout: 20_000 });
  await page.locator('#codeDone').click();
  await expect(page.locator('#full')).toContainText('gekocht via Google Play');
});

test('app: the gear leads to Instellingen; Honeybomb\'s Vrij spel opens every level once Google Play says owned', async ({ page }) => {
  await openApp(page, '/puzzels/', { owned: true });
  await page.locator('#gear').click();
  await expect(page.locator('#full')).toContainText('gekocht via Google Play', { timeout: 15_000 });
  await noWebsiteSelling(page);
  await page.goBack();
  // the tile opens today's honeycomb (flag kiss); Vrij spel is the new-puzzle address
  await page.locator('#tileHoneybomb').click();
  await expect(page.locator('#puzzleNo')).toHaveText(/^#\d+$/);
  await page.goto('/honeybomb/?lang=nl&nieuw=1');
  await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
  await expect(page.locator('#levelSwitch [data-level="hard"]')).not.toHaveAttribute('data-locked', 'true');
  await page.locator('#levelSwitch [data-level="hard"]').click();
  await expect(page.locator('#levelSwitch [data-level="hard"]')).toHaveAttribute('aria-pressed', 'true');
});

test('app: Vrij spel without the full version keeps the easiest level, and opens when Google Play answers late', async ({ page }) => {
  await openApp(page, '/honeybomb/?lang=nl&nieuw=1');
  await expect(page.locator('#levelSwitch [data-level="hard"]')).toHaveAttribute('data-locked', 'true');
  await page.locator('#levelSwitch [data-level="hard"]').click();
  await expect(page.locator('#practiceNote')).toContainText('horen bij de volledige versie');
  // bought on another device: the page starts with the kept answer (not owned), then Google Play says owned
  await page.evaluate(() => {
    window.__fakePlay.owned = true;
    sessionStorage.setItem('__fakePlay', JSON.stringify(window.__fakePlay));
  });
  await page.reload();
  await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
  await expect(page.locator('#levelSwitch [data-level="hard"]')).not.toHaveAttribute('data-locked', 'true', { timeout: 15_000 });
  await page.locator('#levelSwitch [data-level="hard"]').click();
  await expect(page.locator('#levelSwitch [data-level="hard"]')).toHaveAttribute('aria-pressed', 'true');
});
