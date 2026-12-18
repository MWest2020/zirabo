// The iOS app's purchase flow (docs/how-to/ios.md), in a browser with a stand-in app (tests/fake-play.mjs
// with platform 'ios': Capacitor's bridge on iOS and a fake App Store). The App Store's rules: the only
// way to buy is Apple's in-app purchase, restore is always within reach, nothing stands next to the buy
// button, and a code the player already has goes in Instellingen only (Guidelines 3.1.1, 3.1.3(b)).
import { test, expect } from '@playwright/test';
import { installFakeApp } from '../fake-play.mjs';

test.use({ serviceWorkers: 'block', locale: 'nl-NL' }); // the Dutch words below (taal-en follows the browser)
test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'one browser is enough');

const START = new Date('2026-12-20T09:00:00+01:00');
const NUMBERS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
async function passGate(page) {
  const text = await page.locator('#gateQuestion').textContent();
  const [, a, b] = /Hoeveel is (\S+) keer (\S+)\?/.exec(text);
  await page.locator('#gateAnswer').fill(String(NUMBERS.indexOf(a) * NUMBERS.indexOf(b)));
  await page.locator('#gateOk').click();
}
async function openIos(page, path, options = {}) {
  await page.clock.install({ time: START });
  await page.addInitScript(installFakeApp, { platform: 'ios', price: '€ 0,99', ...options });
  await page.goto(path);
}
// Never in the iOS app: Google Play, a price or a way to buy outside the App Store, the preview stub.
async function noOtherStore(page) {
  const text = await page.locator('body').innerText();
  for (const w of [/Google/, /Stripe/, /Naar betalen/, /website/i, /preview/i, /iDEAL/]) expect(text).not.toMatch(w);
  await expect(page.locator('#payLink')).toHaveCount(0);
}

test('iOS: Instellingen sells through the App Store, with restore; the offer has nothing beside Apple\'s button', async ({ page }) => {
  await openIos(page, '/puzzels/instellingen/');
  await expect(page.locator('#full')).toContainText('Alles open voor € 0,99');
  await expect(page.locator('#restoreBtn')).toBeVisible();
  // the code: in Instellingen only
  await expect(page.locator('#codeBtn')).toHaveText('Al een code? Vul hem hier in');
  await noOtherStore(page);
  await page.locator('#fullBtn').click();
  await expect(page.locator('#storeBuy')).toHaveText('Kopen via de App Store');
  await expect(page.locator('#storeRestore')).toBeVisible();
  await expect(page.locator('#appCodeBtn')).toHaveCount(0);
  await noOtherStore(page);
  await page.locator('#storeBuy').click();
  await passGate(page);
  await expect(page.locator('#codeResult')).toHaveText('Gelukt: alle puzzels zijn open op dit apparaat.');
  await page.locator('#codeDone').click();
  await expect(page.locator('#full')).toContainText('gekocht via de App Store');
  // the next start: StoreKit does not report the purchase by itself; the kept answer keeps it open
  await page.reload();
  await expect(page.locator('#full')).toContainText('gekocht via de App Store');
  await page.goto('/klassiek/sudoku/?niveau=moeilijk&nr=abcd1234');
  await expect(page.locator('#levels [aria-pressed="true"]')).not.toHaveAttribute('data-locked', 'true');
  await expect(page.locator('.kl-locked')).toHaveCount(0);
});

test('iOS: a locked puzzle offers Apple\'s purchase and restore only', async ({ page }) => {
  await openIos(page, '/klassiek/sudoku/?niveau=moeilijk&nr=abcd1234');
  await page.locator('.kl-locked .kl-primary').click();
  await expect(page.locator('#storeBuy')).toHaveText('Kopen via de App Store');
  await expect(page.locator('#appCodeBtn')).toHaveCount(0);
  await noOtherStore(page);
});

test('iOS: a restore that finds nothing says so, with no code and no payment', async ({ page }) => {
  await openIos(page, '/puzzels/instellingen/');
  await page.locator('#restoreBtn').click();
  await passGate(page);
  await expect(page.locator('#storeStatus')).toHaveText('Er is geen aankoop gevonden bij dit Apple Account.', { timeout: 30_000 });
  await expect(page.locator('#storeCode')).toHaveCount(0);
  await noOtherStore(page);
});

test('iOS: without the App Store the offer says so, with no code and no payment', async ({ page }) => {
  await openIos(page, '/puzzels/instellingen/', { play: false });
  await page.locator('#fullBtn').click();
  await page.locator('#storeBuy').click();
  await passGate(page);
  await expect(page.locator('#storeStatus')).toContainText('De App Store is nu niet bereikbaar', { timeout: 30_000 });
  await expect(page.locator('#storeCode')).toHaveCount(0);
  await noOtherStore(page);
});
