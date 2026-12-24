// The code and its devices (flags code-tellen, apparaten-vergeten, code-ophalen; devices.js): the
// issuer at api.westerweel.work is mocked here (page.route), never reached. The CSP of localhost is the
// public domain's (connect-src 'self'), so these tests bypass it; tests/unit/devices.test.mjs checks
// that the previews' and the app's policies allow exactly these addresses. One browser is enough.
import { test, expect } from '@playwright/test';
import { b64urlEncode } from '../../public/js/klassiek/unlock-code.js';
import { installFakeApp } from '../fake-play.mjs';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

test.use({ serviceWorkers: 'block', bypassCSP: true });
test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'one browser is enough');

const START = new Date('2026-12-20T09:00:00+01:00');
const API = 'https://api.westerweel.work/bazibo/';
const ED = { name: 'Ed25519' };
const keys = await crypto.subtle.generateKey(ED, true, ['sign', 'verify']);
const TEST_KEY = b64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey)));
async function signCode(id = 7) {
  const payload = new Uint8Array(16);
  payload.set([1, 1, 0, 0, 0x4f, 0xd5]);
  payload.fill(id, 6);
  const data = new Uint8Array([...new TextEncoder().encode('bazibo-unlock-v1'), ...payload]);
  const sig = new Uint8Array(await crypto.subtle.sign(ED, keys.privateKey, data));
  return `BZB1.${b64urlEncode(payload)}.${b64urlEncode(sig)}`;
}


/** The issuer, mocked: `answers[path]` is a list of [status, body] used in turn (the last one repeats). */
async function mockIssuer(page, answers) {
  const calls = [];
  await page.route(`${API}**`, async (route) => {
    const req = route.request();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST' };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const path = new URL(req.url()).pathname.replace('/bazibo/', '');
    calls.push({ path, body: req.postDataJSON() });
    const list = answers[path] ?? [[503, { error: 'off' }]];
    const [status, body] = list.length > 1 ? list.shift() : list[0];
    return route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return calls;
}

async function openSite(page, path, flags) {
  await page.clock.install({ time: START });
  await page.addInitScript(([key, f]) => { window.__hbUnlockTestKey = key; window.__zbTestFlags = f; }, [TEST_KEY, flags]);
  await page.goto(path);
}

const ON = { 'code-tellen': true, 'apparaten-vergeten': true, 'code-ophalen': true };
const OFF = { 'code-tellen': false, 'apparaten-vergeten': false, 'code-ophalen': false };
const BAZIBO_LINE = 'Deze Bazibo-code werkt op 3 apparaten in Cortibo. Je kunt oude apparaten zelf weghalen.';

async function enterCode(page, code) {
  await page.locator('#codeBtn').click();
  await expect(page.locator('#codeWording')).toHaveText(BAZIBO_LINE);
  await page.locator('#codeInput').fill(code);
  await page.locator('#codeSubmit').click();
}

test('code-tellen: a code counts this device once, says "1 van N", and Instellingen can forget devices', async ({ page }) => {
  const calls = await mockIssuer(page, {
    activate: [[200, { status: 'ok', devices: 2, limit: 3, home: 'bazibo' }]],
    'devices/forget': [[200, { status: 'ok', forgotten: 1, devices: 1, limit: 3, home: 'bazibo' }], [200, { status: 'ok', forgotten: 1, devices: 0, limit: 3 }]],
  });
  const code = await signCode(21);
  await openSite(page, '/puzzels/instellingen/', ON);
  await enterCode(page, code);
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await expect(page.locator('#codeCount')).toHaveText('Dit apparaat is 1 van 2 (max 3).');
  await expect(page.locator('#unlockDialog #codeWording')).toHaveText(BAZIBO_LINE);
  expect(calls).toHaveLength(1);
  expect(calls[0].path).toBe('activate');
  expect(Object.keys(calls[0].body)).toEqual(['code', 'device', 'app']);
  expect(calls[0].body.code).toBe(code);
  expect(calls[0].body.app).toBe('zirabo');
  expect(calls[0].body.device).toMatch(/^[0-9a-f]{32}$/);
  expect(await page.evaluate(() => localStorage.getItem('zirabo:v1:device'))).toBe(calls[0].body.device);
  await page.locator('#codeDone').click();

  // Instellingen: the count, the line, and the two ways to forget
  await expect(page.locator('#fullCount')).toHaveText('Dit apparaat is 1 van 2 (max 3).');
  await expect(page.locator('#fullWording')).toHaveText(BAZIBO_LINE);
  await page.reload();
  await expect(page.locator('#forgetOthers')).toBeVisible();
  expect(calls).toHaveLength(1); // a counted code is never sent again
  await page.locator('#forgetOthers').click();
  await expect(page.locator('#forgetResult')).toHaveText('1 ander apparaat is vergeten. Dit apparaat is 1 van 1 (max 3).');
  expect(calls[1]).toEqual({ path: 'devices/forget', body: { code, device: calls[0].body.device, app: 'zirabo', scope: 'others' } });
  await page.locator('#dialogClose').click();
  await expect(page.locator('#fullCount')).toHaveText('Dit apparaat is 1 van 1 (max 3).');
  await page.locator('#forgetThis').click();
  await expect(page.locator('#forgetResult')).toContainText('Dit apparaat is vergeten');
  expect(calls[2].body.scope).toBe('this');
  await page.locator('#dialogClose').click();
  await expect(page.locator('#fullBtn')).toBeVisible();
});

test('code-tellen: on 3 devices already (409) the code is refused, and forgetting the others opens this one', async ({ page }) => {
  const calls = await mockIssuer(page, {
    activate: [[409, { error: 'limit', devices: 3, limit: 3, home: 'bazibo' }], [200, { status: 'ok', devices: 1, limit: 3, home: 'bazibo' }]],
    'devices/forget': [[200, { status: 'ok', forgotten: 3, devices: 0, limit: 3 }]],
  });
  const code = await signCode(22);
  await openSite(page, '/puzzels/instellingen/', ON);
  await enterCode(page, code);
  await expect(page.locator('#codeResult')).toHaveText('Deze code staat al op 3 apparaten met Cortibo.');
  await expect(page.locator('#codeWording')).toHaveText(BAZIBO_LINE);
  await expect(page.locator('#forgetThis')).toHaveCount(0);
  await page.locator('#forgetOthers').click();
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await expect(page.locator('#codeCount')).toHaveText('Dit apparaat is 1 van 1 (max 3).');
  expect(calls.map((c) => c.path)).toEqual(['activate', 'devices/forget', 'activate']);
  expect(calls[1].body).toEqual({ code, device: calls[0].body.device, app: 'zirabo', scope: 'others' });
});

test('code-tellen: our server away opens the code anyway', async ({ page }) => {
  await mockIssuer(page, { activate: [[503, { error: 'off' }]] });
  await openSite(page, '/puzzels/instellingen/', ON);
  await enterCode(page, await signCode(23));
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await expect(page.locator('#codeCount')).toHaveCount(0);
});

test('flags off: a code opens with no call to the issuer, no line and no forget buttons', async ({ page }) => {
  const calls = await mockIssuer(page, {});
  const requests = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) requests.push(r.url()); });
  await openSite(page, '/puzzels/instellingen/', OFF);
  await page.locator('#codeBtn').click();
  await expect(page.locator('#codeWording')).toHaveCount(0);
  await page.locator('#codeInput').fill(await signCode(24));
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await page.locator('#codeDone').click();
  await expect(page.locator('#full')).toContainText('met je code');
  await expect(page.locator('#forgetOthers')).toHaveCount(0);
  await expect(page.locator('#forgetThis')).toHaveCount(0);
  expect(calls).toHaveLength(0);
  expect(requests).toEqual([]);
});

// ---------- the app: a Google Play buyer's own code ----------

async function openApp(page, path, flags, options = {}) {
  await page.clock.install({ time: START });
  await page.addInitScript(installFakeApp, options);
  await page.addInitScript(([key, f]) => { window.__hbUnlockTestKey = key; window.__zbTestFlags = f; }, [TEST_KEY, flags]);
  await page.goto(path);
}

test('app, code-ophalen: a Google Play buyer gets the code as plain text; no link, no price, nothing about buying', async ({ page }) => {
  const code = await signCode(31);
  const calls = await mockIssuer(page, { 'store-claim': [[200, { code, home: 'zirabo' }]] });
  await openApp(page, '/puzzels/instellingen/', ON, { owned: true, token: 'tok-play-1' });
  await expect(page.locator('#full')).toContainText('gekocht via Google Play', { timeout: 15_000 });
  await expect(page.locator('#claimBtn')).toHaveText('Mijn code voor andere apparaten');
  await page.locator('#claimBtn').click();
  await expect(page.locator('#claimCode')).toHaveValue(code);
  await expect(page.locator('#claimWording')).toHaveText('Werkt op 10 apparaten in Cortibo. In onze andere apps op 3 apparaten per app. Je kunt oude apparaten zelf weghalen.');
  expect(calls).toEqual([{ path: 'store-claim', body: { store: 'play', package: 'work.westerweel.zirabo', product: 'full_unlock', token: 'tok-play-1' } }]);
  const dialog = page.locator('#unlockDialog');
  await expect(dialog.locator('a')).toHaveCount(0);
  const text = await dialog.innerText();
  for (const w of [/€/, /prijs/i, /kopen/i, /betal/i, /Stripe/, /iDEAL/, /https?:/, /\.nl\b|\.work\b/]) expect(text).not.toMatch(w);
  await page.locator('#claimCopy').click();
  await expect(page.locator('#claimCopied')).not.toBeEmpty();
  // the same code again without a second call
  await page.locator('#dialogClose').click();
  await page.locator('#claimBtn').click();
  await expect(page.locator('#claimCode')).toHaveValue(code);
  expect(calls).toHaveLength(1);
});

test('app, code-ophalen: a refunded purchase gets a plain sentence, never the issuer\'s label', async ({ page }) => {
  await mockIssuer(page, { 'store-claim': [[410, { error: 'refunded' }]] });
  await openApp(page, '/puzzels/instellingen/', ON, { owned: true });
  await page.locator('#claimBtn').click({ timeout: 15_000 });
  await expect(page.locator('#claimStatus')).toHaveText('Deze aankoop is terugbetaald; er hoort geen code meer bij.');
});

test('app: the empty code field names no other app, only the neutral line; the accepted code does', async ({ page }) => {
  await mockIssuer(page, { activate: [[200, { status: 'ok', devices: 1, limit: 3, home: 'bazibo' }]] });
  await openApp(page, '/puzzels/instellingen/', ON);
  await page.locator('#codeBtn').click({ timeout: 15_000 });
  await expect(page.locator('#codeWording')).toHaveText('Je kunt oude apparaten zelf weghalen.');
  await expect(page.locator('#unlockDialog')).not.toContainText('Bazibo');
  await page.locator('#codeInput').fill(await signCode(32));
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await expect(page.locator('#codeWording')).toHaveText(BAZIBO_LINE);
});

test('app, flags off (as the app is built): no code button and no call', async ({ page }) => {
  const calls = await mockIssuer(page, {});
  await openApp(page, '/puzzels/instellingen/', OFF, { owned: true });
  await expect(page.locator('#full')).toContainText('gekocht via Google Play', { timeout: 15_000 });
  await expect(page.locator('#claimBtn')).toHaveCount(0);
  expect(calls).toHaveLength(0);
});

// ---------- code-andere-apps: which apps take the code (Mark, 23 Dec 2026) ----------

test('code-andere-apps, the website: after a code and in Instellingen a link to westerweel.work/code/, nothing loaded from it', async ({ page }) => {
  const requests = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) requests.push(r.url()); });
  await openSite(page, '/puzzels/instellingen/', { ...OFF, 'code-andere-apps': true });
  await page.locator('#codeBtn').click();
  await expect(page.locator('#codePage')).toHaveCount(0, { timeout: 1000 });
  await page.locator('#codeInput').fill(await signCode(40));
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeResult')).toHaveText('Gelukt: alle puzzels zijn open op dit apparaat. Deze code werkt in meerdere apps van ons.');
  await expect(page.locator('#unlockDialog')).not.toContainText('Bazibo'); // Mark, 24 Dec 2026: "Niet 1 app noemen"
  const link = page.locator('#codePage a');
  await expect(link).toHaveText('Zie welke apps');
  await expect(link).toHaveAttribute('href', 'https://westerweel.work/code/');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await page.locator('#codeDone').click();
  await expect(page.locator('#full')).toContainText('met je code. Deze code werkt in meerdere apps van ons.');
  await expect(page.locator('#full')).not.toContainText('opent ook Bazibo');
  await expect(page.locator('#full #codePage a')).toHaveAttribute('href', 'https://westerweel.work/code/');
  expect(requests).toEqual([]);
});

test('code-andere-apps off: no link', async ({ page }) => {
  await openSite(page, '/puzzels/instellingen/', { ...OFF, 'code-andere-apps': false });
  await page.locator('#codeBtn').click();
  await page.locator('#codeInput').fill(await signCode(41));
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await expect(page.locator('#codeResult')).toContainText('Dezelfde code opent ook Bazibo.'); // as before, until the flag
  await expect(page.locator('#codePage')).toHaveCount(0);
  await expect(page.locator('#aboutCode')).toHaveCount(0);
});

test('code-andere-apps, the app: the line without naming an app, never the link or the address', async ({ page }) => {
  await openApp(page, '/puzzels/instellingen/', { ...OFF, 'code-andere-apps': true });
  await page.locator('#codeBtn').click({ timeout: 15_000 });
  // nothing in Over Cortibo before the full version is open (Bazibo store-compliance.md rule 6)
  await expect(page.locator('#aboutCode')).toHaveCount(0);
  await page.locator('#codeInput').fill(await signCode(42));
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeResult')).toHaveText('Gelukt: alle puzzels zijn open op dit apparaat. Deze code werkt in meerdere apps van ons.');
  await expect(page.locator('#codePage')).toHaveCount(0);
  await expect(page.locator('#unlockDialog a')).toHaveCount(0);
  await expect(page.locator('#unlockDialog')).not.toContainText('westerweel.work');
  await page.locator('#codeDone').click();
  // Over Cortibo, once open: the text only
  const about = page.locator('#aboutCode');
  await expect(about).toHaveText('Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps.');
  await expect(about.locator('a')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('westerweel.work/code');
});

test('code-andere-apps, the website: Over Cortibo says one code for several apps, with the link, also before a code', async ({ page }) => {
  await openSite(page, '/puzzels/instellingen/', { ...OFF, 'code-andere-apps': true });
  const about = page.locator('#aboutCode');
  await expect(about).toContainText('Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps.');
  await expect(about).not.toContainText('Bazibo');
  const link = about.locator('a');
  await expect(link).toHaveText('Zie welke apps');
  await expect(link).toHaveAttribute('href', 'https://westerweel.work/code/');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});
