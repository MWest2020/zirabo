// The Android app (docs/how-to/android.md): the app's copy of the site (scripts/build-app.mjs), the
// store mode in platform.js, the Google Play adapter and the back button.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, statSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { build, appPage, appConfig, APP_CSP, LEFT_OUT, FORBIDDEN } from '../../scripts/build-app.mjs';
import {
  unlockMode, klassiekOpen, isNativeApp, loadUnlock, isUnlocked, unlockSource, startStore, buyStore, restoreStore,
  storePrice, redeemCode, onUnlockChange,
} from '../../public/js/klassiek/platform.js';
import { createNativeBilling, PRODUCT_ID } from '../../public/js/klassiek/billing-native.js';
import { b64urlEncode } from '../../public/js/klassiek/unlock-code.js';
import { backAction } from '../../public/js/native.js';
import { installFakeApp } from '../fake-play.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;
const cfg = JSON.parse(readFileSync(join(ROOT, 'public/config.json'), 'utf8'));

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else yield p;
  }
}

test('the app build: every page with the policy and the back button; no frames, worker or payment link', () => {
  const out = mkdtempSync(join(tmpdir(), 'hb-app-'));
  try {
    const { pages } = build({ out });
    assert.ok(pages >= 5);
    for (const gone of LEFT_OUT) assert.equal(existsSync(join(out, gone)), false, gone);
    for (const f of files(out)) {
      const text = readFileSync(f, 'utf8');
      assert.doesNotMatch(text, /buy\.stripe\.com/, relative(out, f));
      if (f.endsWith('.html')) {
        assert.ok(text.includes(`content="${APP_CSP}"`), `${relative(out, f)}: the policy`);
        assert.ok(text.includes('<script type="module" src="/js/native.js"></script>'), `${relative(out, f)}: native.js`);
        assert.doesNotMatch(text, /https?:\/\/(?!westerweel\.work)[^"'\s]*\.(js|css)/, `${relative(out, f)}: nothing from elsewhere`);
      }
    }
    const appCfg = JSON.parse(readFileSync(join(out, 'config.json'), 'utf8'));
    assert.equal(appCfg.platform.unlock.payUrl, undefined);
    assert.doesNotMatch(JSON.stringify(appCfg), /_comment|stripe/i);
    assert.equal(appCfg.daily.launchDate, cfg.daily.launchDate);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the app build: a page without <meta charset> stops it; the config keeps everything but the link', () => {
  assert.throws(() => appPage('<html><head></head></html>', 'x.html'), /x\.html/);
  const c = appConfig(cfg);
  assert.equal(c.platform.unlock.price, cfg.platform.unlock.price);
  assert.equal(c.platform.unlock.payUrl, undefined);
  assert.ok(cfg.platform.unlock.payUrl, 'the website keeps its link');
  // code-andere-apps: westerweel.work's page about the code names the websites (which sell the code): never in the app
  assert.equal(c.platform.unlock.codePage, undefined);
  assert.deepEqual(cfg.platform.unlock.codePage, { nl: 'https://westerweel.work/code/', en: 'https://westerweel.work/en/code/' });
  assert.ok(FORBIDDEN.some((re) => re.test('https://westerweel.work/code/')) && FORBIDDEN.some((re) => re.test('https://westerweel.work/en/code/')));
  // live since 24 Dec 2026 (Mark: "Code live"): in the app the line only, never the page (codePage removed above)
  assert.equal(cfg.platform.flags['code-andere-apps'], 'on');
  assert.equal(c.platform.flags['code-andere-apps'], 'on');
});

test('the back button: a dialog first, then the page before, then out of the app', () => {
  assert.equal(backAction({ dialogOpen: true, canGoBack: true }), 'close-dialog');
  assert.equal(backAction({ dialogOpen: false, canGoBack: true }), 'back');
  assert.equal(backAction({ dialogOpen: false, canGoBack: false }), 'exit');
});

// ---------- store mode: a stand-in app (Capacitor's bridge, a fake Google Play) ----------

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function app(options = {}, storage = memoryStorage()) {
  globalThis.window = { localStorage: storage, document: { addEventListener() {} } };
  installFakeApp(options, globalThis.window);
  return globalThis.window;
}

test('outside the app nothing changes: the website keeps its modes', () => {
  delete globalThis.window;
  assert.equal(isNativeApp(), false);
  assert.equal(unlockMode(cfg, 'cortibo.nl'), 'code');
  assert.equal(unlockMode(cfg, 'feat-x.honeybomb.pages.dev'), 'code');
  const priv = structuredClone(cfg);
  priv.platform.unlock.codePublic = false;
  assert.equal(unlockMode(priv, 'cortibo.nl'), 'off');
});

test('in the app: Klassiek open, the store mode on every host, never the stub or the website code', () => {
  app();
  assert.equal(isNativeApp(), true);
  assert.equal(klassiekOpen(cfg, 'localhost'), true);
  for (const host of ['localhost', 'honeybomb.westerweel.work', 'x.pages.dev']) assert.equal(unlockMode(cfg, host), 'store');
  const stub = structuredClone(cfg);
  stub.platform.unlock.mode = 'stub';
  assert.equal(unlockMode(stub, 'localhost'), 'store');
  const off = structuredClone(cfg);
  off.platform.unlock.app = 'off';
  assert.equal(unlockMode(off, 'localhost'), 'off');
  // the iOS app is an app too (docs/how-to/ios.md); any other bridge is not
  globalThis.window.Capacitor.getPlatform = () => 'ios';
  assert.equal(isNativeApp(), true);
  assert.equal(unlockMode(cfg, 'localhost'), 'store');
  globalThis.window.Capacitor.getPlatform = () => 'electron';
  assert.equal(isNativeApp(), false);
  delete globalThis.window;
});

test('the iOS app: the App Store product, a start never relocks a purchase, a restore that finds nothing does', async () => {
  const storage = memoryStorage();
  const win = app({ platform: 'ios' }, storage);
  await loadUnlock(cfg, 'localhost');
  await startStoreFresh(cfg, win);
  assert.equal(isUnlocked(cfg, 'localhost'), false);
  assert.deepEqual(win.__fakePlay.registered, [{ id: PRODUCT_ID, type: 'non consumable', platform: 'ios-appstore' }]);
  assert.deepEqual(win.__fakePlay.initialized, [{ platform: 'ios-appstore', options: { needAppReceipt: false } }]);

  // bought on this device: open, and kept
  const fresh = await import(`../../public/js/klassiek/platform.js?ios=${Math.random()}`);
  const billing = await import(`../../public/js/klassiek/billing-native.js?ios=${Math.random()}`);
  await fresh.loadUnlock(cfg, 'localhost');
  await fresh.startStore(cfg, 'localhost', billing.createNativeBilling(win));
  const r = await fresh.buyStore();
  assert.equal(r.owned, true);
  await loadUnlock(cfg, 'localhost');
  assert.equal(isUnlocked(cfg, 'localhost'), true);

  // the next start: StoreKit does not report the earlier purchase, the kept answer stays
  const win2 = app({ platform: 'ios', owned: true }, storage); // the account owns it
  await startStoreFresh(cfg, win2);
  assert.equal(isUnlocked(cfg, 'localhost'), true, 'a start in the iOS app never relocks');

  // "Aankoop herstellen" finds it (StoreKit hands it over): still open
  const f2 = await import(`../../public/js/klassiek/platform.js?ios2=${Math.random()}`);
  const b2 = await import(`../../public/js/klassiek/billing-native.js?ios2=${Math.random()}`);
  await f2.loadUnlock(cfg, 'localhost');
  await f2.startStore(cfg, 'localhost', b2.createNativeBilling(win2));
  assert.equal((await f2.restoreStore()).store, true);

  // a refund: the restore finds nothing and closes it again
  win2.__fakePlay.owned = false;
  const f3 = await import(`../../public/js/klassiek/platform.js?ios3=${Math.random()}`);
  const b3 = await import(`../../public/js/klassiek/billing-native.js?ios3=${Math.random()}`);
  await f3.loadUnlock(cfg, 'localhost');
  await f3.startStore(cfg, 'localhost', b3.createNativeBilling(win2, { orderWaitMs: 50 }));
  assert.equal((await f3.restoreStore()).store, false);
  await loadUnlock(cfg, 'localhost');
  assert.equal(isUnlocked(cfg, 'localhost'), false);
  delete globalThis.window;
});

test('the iOS app: cancelling the sign-in of a restore is no failure; on Android it stays "failed"', async () => {
  for (const [platform, reason] of [['ios', 'cancelled'], ['android', 'failed']]) {
    const win = app({ platform, restore: 'cancel' });
    const billing = createNativeBilling(win);
    await billing.start();
    assert.deepEqual(await billing.restore(), { ok: false, reason });
  }
  delete globalThis.window;
});

test('in the app: a purchase opens everything, is kept for offline starts, and a refund closes it again', async () => {
  const storage = memoryStorage();
  const win = app({}, storage);
  await loadUnlock(cfg, 'localhost');
  assert.equal(isUnlocked(cfg, 'localhost'), false);
  const changes = [];
  onUnlockChange((open) => changes.push(open));
  const s = await startStore(cfg, 'localhost', createNativeBilling(win));
  assert.deepEqual(s, { ok: true, owned: false });
  assert.equal(storePrice(), '€ 1,00');
  assert.deepEqual(win.__fakePlay.registered, [{ id: PRODUCT_ID, type: 'non consumable', platform: 'android-playstore' }]);
  const r = await buyStore();
  assert.equal(r.ok, true);
  assert.equal(r.owned, true);
  assert.equal(isUnlocked(cfg, 'localhost'), true);
  assert.equal(unlockSource(cfg, 'localhost'), 'store');
  assert.deepEqual(changes, [true]);

  // the next start without Google Play (offline): the kept answer opens it
  app({ play: false }, storage);
  await loadUnlock(cfg, 'localhost');
  assert.equal(isUnlocked(cfg, 'localhost'), true);

  // a start where Google Play says "not owned" (a refund): closed again, the kept answer gone
  const win3 = app({ owned: false }, storage);
  await loadUnlock(cfg, 'localhost');
  assert.equal(isUnlocked(cfg, 'localhost'), true);
  await startStoreFresh(cfg, win3);
  assert.equal(isUnlocked(cfg, 'localhost'), false);
  assert.equal(storage.getItem('honeybomb:v1:klassiek:store'), null);
  delete globalThis.window;
});

// platform.js keeps one adapter per page; a fresh module stands for the next page start
async function startStoreFresh(c, win) {
  const fresh = await import(`../../public/js/klassiek/platform.js?start=${Math.random()}`);
  const billing = await import(`../../public/js/klassiek/billing-native.js?start=${Math.random()}`);
  await fresh.loadUnlock(c, 'localhost');
  await fresh.startStore(c, 'localhost', billing.createNativeBilling(win));
  // the shared storage is what the next page reads
  await loadUnlock(c, 'localhost');
}

test('in the app: a code the player has opens it too, and Google Play saying "not owned" never relocks it', async () => {
  const ED = { name: 'Ed25519' };
  const keys = await crypto.subtle.generateKey(ED, true, ['sign', 'verify']);
  const payload = new Uint8Array(16);
  payload.set([1, 1, 0, 0, 0x4f, 0xd5]);
  payload.fill(5, 6);
  const sig = new Uint8Array(await crypto.subtle.sign(ED, keys.privateKey, new Uint8Array([...new TextEncoder().encode('bazibo-unlock-v1'), ...payload])));
  const code = `BZB1.${b64urlEncode(payload)}.${b64urlEncode(sig)}`;
  const storage = memoryStorage();
  const win = app({ owned: false }, storage);
  // the test key is taken on localhost with a port only (the dev server), never in the real app
  win.__hbUnlockTestKey = b64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey)));
  globalThis.location = { port: '8788' };
  await loadUnlock(cfg, 'localhost');
  const r = await redeemCode(cfg, 'localhost', code);
  assert.equal(r.ok, true);
  assert.equal(unlockSource(cfg, 'localhost'), 'code');
  await startStoreFresh(cfg, win);
  assert.equal(isUnlocked(cfg, 'localhost'), true);
  assert.equal(unlockSource(cfg, 'localhost'), 'code');
  // the real app (https://localhost, no port) never takes the test key
  globalThis.location = { port: '' };
  await loadUnlock(cfg, 'localhost');
  assert.equal(unlockSource(cfg, 'localhost'), null, 'a code signed with another key opens nothing in the real app');
  delete globalThis.location;
  delete globalThis.window;
});

test('the Google Play adapter: cancel, refusal, restore, and no store at all', async () => {
  let win = app({ order: 'cancel' });
  let b = createNativeBilling(win);
  assert.deepEqual(await b.buy(), { ok: false, reason: 'cancelled' });
  win = app({ order: 'fail' });
  b = createNativeBilling(win);
  assert.deepEqual(await b.buy(), { ok: false, reason: 'failed' });
  win = app({ order: 'pending' });
  b = createNativeBilling(win);
  assert.deepEqual(await b.buy(), { ok: true, owned: false, pending: true });
  win = app({ owned: true });
  b = createNativeBilling(win);
  assert.deepEqual(await b.restore(), { ok: true, owned: true });
  assert.equal(win.__fakePlay.restores, 1);
  // a refund since the start: buying asks Google Play again instead of trusting the start's answer
  win = app({ owned: true, order: 'cancel' });
  b = createNativeBilling(win);
  assert.deepEqual(await b.start(), { ok: true, owned: true });
  win.__fakePlay.owned = false;
  assert.deepEqual(await b.buy(), { ok: false, reason: 'cancelled' });
  assert.equal(win.__fakePlay.orders, 1);
  // the order answers before the purchase arrives: buy waits for it
  win = app({ arriveMs: 600 });
  b = createNativeBilling(win);
  assert.deepEqual(await b.buy(), { ok: true, owned: true, pending: false });
  // a purchase that does not arrive in time is pending, and the listeners hear it when it does
  win = app({ arriveMs: 400 });
  b = createNativeBilling(win, { orderWaitMs: 100 });
  const heard = [];
  b.onOwnedChange((o) => heard.push(o));
  assert.deepEqual(await b.buy(), { ok: true, owned: false, pending: true });
  await new Promise((r) => setTimeout(r, 500));
  assert.ok(heard.includes(true));
  win = app({ product: false });
  b = createNativeBilling(win);
  assert.deepEqual(await b.start(), { ok: false, reason: 'no-product' });
  win = app({ play: false });
  b = createNativeBilling(win, { pluginWaitMs: 10 });
  assert.deepEqual(await b.buy(), { ok: false, reason: 'no-plugin' });
  delete globalThis.window;
});

test('outside the app the store functions do nothing', async () => {
  delete globalThis.window;
  assert.deepEqual(await startStore(cfg, 'localhost', createNativeBilling({})), { ok: false, reason: 'off' });
});

test('restore in the app counts a code too', async () => {
  const win = app({ owned: false });
  const fresh = await import(`../../public/js/klassiek/platform.js?restore=${Math.random()}`);
  await fresh.loadUnlock(cfg, 'localhost');
  await fresh.startStore(cfg, 'localhost', createNativeBilling(win));
  const r = await fresh.restoreStore();
  assert.equal(r.ok, true);
  assert.equal(r.owned, false);
  assert.equal(typeof restoreStore, 'function');
  delete globalThis.window;
});
