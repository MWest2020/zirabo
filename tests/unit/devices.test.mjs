// The code's calls to the issuer (public/js/klassiek/devices.js) and how platform.js uses them behind
// the flags code-tellen, apparaten-vergeten and code-ophalen. Every fetch here is a stand-in: the
// issuer is never reached from the tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ACTIVATE_URL, FORGET_URL, CLAIM_URL, FLAG_URLS, DEVICE_KEY, APP, PLAY, APPLE, activate, forgetDevices, claimBody,
  storeClaim, deviceId, countLine, wording, homeOf,
} from '../../public/js/klassiek/devices.js';
import { b64urlEncode } from '../../public/js/klassiek/unlock-code.js';
import { purchaseProof } from '../../public/js/klassiek/billing-native.js';
import { appConfig, appCsp, APP_CSP } from '../../scripts/build-app.mjs';

const cfg = JSON.parse(readFileSync(new URL('../../public/config.json', import.meta.url)));
const FLAGS = ['code-tellen', 'code-ophalen', 'apparaten-vergeten'];

/** A stand-in fetch: answers from `replies` in turn (a status and a body, or 'throw'), records each call. */
function fakeFetch(...replies) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    const r = replies.length > 1 ? replies.shift() : replies[0];
    if (r === 'throw') throw new TypeError('Failed to fetch');
    if (r === 'hang') return new Promise(() => {});
    return { status: r[0], json: async () => { if (r[1] === undefined) throw new SyntaxError('no json'); return r[1]; } };
  };
  fn.calls = calls;
  return fn;
}

function memoryStorage() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// ---------- the requests ----------

test('activate: one POST with exactly code, device and app "zirabo"; nothing else about the player', async () => {
  const f = fakeFetch([200, { status: 'ok', devices: 2, limit: 3, home: 'bazibo' }]);
  const r = await activate('BZB1.x.y', 'ab'.repeat(16), { fetchFn: f });
  assert.deepEqual(r, { result: 'ok', devices: 2, limit: 3, home: 'bazibo' });
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, 'https://api.westerweel.work/bazibo/activate');
  assert.equal(ACTIVATE_URL, f.calls[0].url);
  assert.deepEqual(Object.keys(f.calls[0].body), ['code', 'device', 'app']);
  assert.deepEqual(f.calls[0].body, { code: 'BZB1.x.y', device: 'ab'.repeat(16), app: 'zirabo' });
  assert.equal(APP, 'zirabo');
  const init = f.calls[0].init;
  assert.equal(init.method, 'POST');
  assert.equal(init.credentials, 'omit');
  assert.equal(init.referrerPolicy, 'no-referrer');
  assert.deepEqual(init.headers, { 'Content-Type': 'application/json' });
});

test('activate: only 409, 403 "revoked" and 400 refuse; anything else opens (offline)', async () => {
  const cases = [
    [[409, { error: 'limit', devices: 3, limit: 3, home: 'bazibo' }], { result: 'limit', devices: 3, limit: 3, home: 'bazibo' }],
    [[403, { error: 'revoked' }], { result: 'revoked' }],
    [[400, { error: 'invalid' }], { result: 'invalid' }],
    [[403, { error: 'origin' }], { result: 'offline' }],
    [[403, undefined], { result: 'offline' }],
    [[429, { error: 'rate' }], { result: 'offline' }],
    [[503, { error: 'off' }], { result: 'offline' }],
    [[500, undefined], { result: 'offline' }],
    ['throw', { result: 'offline' }],
    // an older issuer: no home, no counts
    [[200, { status: 'ok' }], { result: 'ok' }],
    // odd values are not passed on
    [[200, { status: 'ok', devices: -1, limit: 'x', home: 'nines' }], { result: 'ok' }],
  ];
  for (const [reply, want] of cases) assert.deepEqual(await activate('c', 'd', { fetchFn: fakeFetch(reply) }), want, JSON.stringify(reply));
  assert.deepEqual(await activate('c', 'd', { fetchFn: fakeFetch('hang'), timeoutMs: 20 }), { result: 'offline' }, 'no answer in time');
  assert.deepEqual(await activate('c', 'd', { fetchFn: null }), { result: 'offline' });
});

test('forget: scope others or this, exact keys; 404 is "unknown"; a bad scope sends nothing', async () => {
  const f = fakeFetch([200, { status: 'ok', forgotten: 4, devices: 1, limit: 10, home: 'zirabo' }]);
  assert.deepEqual(await forgetDevices('c', 'd', 'others', { fetchFn: f }), { result: 'ok', forgotten: 4, devices: 1, limit: 10, home: 'zirabo' });
  assert.equal(f.calls[0].url, FORGET_URL);
  assert.equal(FORGET_URL, 'https://api.westerweel.work/bazibo/devices/forget');
  assert.deepEqual(Object.keys(f.calls[0].body), ['code', 'device', 'app', 'scope']);
  assert.deepEqual(f.calls[0].body, { code: 'c', device: 'd', app: 'zirabo', scope: 'others' });
  const g = fakeFetch([404, { error: 'unknown' }]);
  assert.deepEqual(await forgetDevices('c', 'd', 'this', { fetchFn: g }), { result: 'unknown' });
  assert.equal(g.calls[0].body.scope, 'this');
  for (const [reply, want] of [[[403, { error: 'revoked' }], 'revoked'], [[400, {}], 'invalid'], [[503, { error: 'off' }], 'offline'], ['throw', 'offline']]) {
    assert.equal((await forgetDevices('c', 'd', 'others', { fetchFn: fakeFetch(reply) })).result, want);
  }
  const none = fakeFetch([200, {}]);
  assert.deepEqual(await forgetDevices('c', 'd', 'all', { fetchFn: none }), { result: 'invalid' });
  assert.equal(none.calls.length, 0);
});

test('store-claim: the Play body; the Apple body only once there is an iOS app; replies in labels', async () => {
  assert.deepEqual(claimBody({ store: 'play', token: 'tok' }), { store: 'play', package: 'work.westerweel.zirabo', product: 'full_unlock', token: 'tok' });
  assert.deepEqual(PLAY, { package: 'work.westerweel.zirabo', product: 'full_unlock' });
  assert.equal(APPLE.bundle, null, 'no Cortibo iOS app yet');
  assert.equal(claimBody({ store: 'apple', transaction: '1000' }), null, 'Apple sends nothing until APPLE is filled in');
  assert.deepEqual(claimBody({ store: 'apple', transaction: '1000' }, { apple: { bundle: 'work.westerweel.zirabo', product: 'full_unlock' } }),
    { store: 'apple', bundle: 'work.westerweel.zirabo', product: 'full_unlock', transaction: '1000' });
  for (const p of [null, {}, { store: 'play' }, { store: 'play', token: '' }, { store: 'x', token: 't' }]) assert.equal(claimBody(p), null);

  const f = fakeFetch([200, { code: 'BZB1.abc', home: 'zirabo' }]);
  assert.deepEqual(await storeClaim({ store: 'play', token: 'tok' }, { fetchFn: f }), { result: 'ok', code: 'BZB1.abc', home: 'zirabo' });
  assert.equal(f.calls[0].url, CLAIM_URL);
  assert.equal(CLAIM_URL, 'https://api.westerweel.work/bazibo/store-claim');
  assert.deepEqual(Object.keys(f.calls[0].body), ['store', 'package', 'product', 'token']);
  const cases = [
    [[200, { code: 'BZB1.abc' }], { result: 'ok', code: 'BZB1.abc' }],
    [[200, { code: 'nope' }], { result: 'offline' }],
    [[400, { error: 'invalid' }], { result: 'invalid' }],
    [[400, { error: 'product' }], { result: 'product' }],
    [[402, { error: 'not-paid' }], { result: 'not-paid' }],
    [[410, { error: 'refunded' }], { result: 'refunded' }],
    [[429, { error: 'rate' }], { result: 'rate' }],
    [[502, { error: 'store' }], { result: 'store' }],
    [[503, { error: 'off' }], { result: 'off' }],
    [[500, undefined], { result: 'offline' }],
    ['throw', { result: 'offline' }],
  ];
  for (const [reply, want] of cases) assert.deepEqual(await storeClaim({ store: 'play', token: 't' }, { fetchFn: fakeFetch(reply) }), want, JSON.stringify(reply));
  const none = fakeFetch([200, {}]);
  assert.deepEqual(await storeClaim(null, { fetchFn: none }), { result: 'no-proof' });
  assert.equal(none.calls.length, 0);
});

test('the purchase proof: Google Play\'s purchase token, the App Store\'s original transaction id', () => {
  const C = { Platform: { GOOGLE_PLAY: 'android-playstore', APPLE_APPSTORE: 'ios-appstore' } };
  const product = { id: 'full_unlock' };
  const play = { get: () => product, findInLocalReceipts: () => ({ purchaseId: 'play-token', products: [product] }) };
  assert.deepEqual(purchaseProof(play, C, C.Platform.GOOGLE_PLAY), { store: 'play', token: 'play-token' });
  const older = { get: () => undefined, localReceipts: [{ platform: 'android-playstore', transactions: [{ products: [{ id: 'full_unlock' }], nativePurchase: { purchaseToken: 'native' } }] }] };
  assert.deepEqual(purchaseProof(older, C, C.Platform.GOOGLE_PLAY), { store: 'play', token: 'native' });
  const apple = { get: () => product, findInLocalReceipts: () => ({ transactionId: '2', originalTransactionId: '1' }) };
  assert.deepEqual(purchaseProof(apple, C, C.Platform.APPLE_APPSTORE), { store: 'apple', transaction: '1' });
  assert.equal(purchaseProof({ get: () => product, findInLocalReceipts: () => undefined }, C, C.Platform.GOOGLE_PLAY), null);
  assert.equal(purchaseProof(null, C, C.Platform.GOOGLE_PLAY), null);
});

test('the device id: random 128 bits, kept under Cortibo\'s own key, never derived from the device', () => {
  const ls = memoryStorage();
  const id = deviceId(ls);
  assert.match(id, /^[0-9a-f]{32}$/);
  assert.equal(DEVICE_KEY, 'zirabo:v1:device');
  assert.equal(ls.getItem(DEVICE_KEY), id);
  assert.equal(deviceId(ls), id, 'kept');
  assert.notEqual(deviceId(memoryStorage()), id, 'another device, another id');
  assert.equal(ls.getItem('bubbels.device'), null, 'never Bazibo\'s key');
  ls.setItem(DEVICE_KEY, 'not-an-id');
  assert.match(deviceId(ls), /^[0-9a-f]{32}$/);
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.match(deviceId(blocked), /^[0-9a-f]{32}$/);
  // where reading localStorage itself throws (blocked storage): still an id, never a throw
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    assert.match(deviceId(), /^[0-9a-f]{32}$/);
  } finally {
    delete globalThis.localStorage;
  }
});

test('the wording: a Bazibo code works on 3 devices here, a Cortibo code on 10 (Mark, 16 Dec 2026)', () => {
  assert.equal(wording('bazibo'), 'Deze Bazibo-code werkt op 3 apparaten in Cortibo. Je kunt oude apparaten zelf weghalen.');
  assert.equal(wording(undefined), wording('bazibo'), 'unknown home: Bazibo, what most codes here are');
  assert.equal(homeOf('nines'), 'bazibo');
  assert.equal(wording('zirabo'), 'Werkt op 10 apparaten in Cortibo. In onze andere apps op 3 apparaten per app. Je kunt oude apparaten zelf weghalen.');
  assert.equal(wording('bazibo', { lang: 'en' }), 'This Bazibo code works on 3 devices in Cortibo. You can remove old devices yourself.');
  assert.equal(wording('zirabo', { lang: 'en' }), 'Works on 10 devices in Cortibo. In our other apps, on 3 devices per app. You can remove old devices yourself.');
  assert.equal(wording('bazibo', { forget: false }), 'Deze Bazibo-code werkt op 3 apparaten in Cortibo.', 'without forgetting, no promise of it');
  assert.equal(countLine({ devices: 2, limit: 3 }), 'Dit apparaat is 1 van 2 (max 3).');
  assert.equal(countLine({ devices: 4 }), 'Dit apparaat is 1 van 4.');
  assert.equal(countLine({}), '');
});

// ---------- the flags ----------

test('the flags are "preview": on the website\'s previews only, off on the public domain and in the app; "web" on the website only', async () => {
  const { flagOn } = await import('../../public/js/klassiek/platform.js');
  // code-tellen: "web" since 24 Dec 2026 (Mark: "Code live"): the website counts a code, the store builds not yet
  // (store/forms.md step 11 and App Privacy still say "no data")
  assert.equal(cfg.platform.flags['code-tellen'], 'web');
  for (const h of ['cortibo.nl', 'www.cortibo.nl', 'feat-x.honeybomb.pages.dev', 'localhost']) assert.equal(flagOn(cfg, 'code-tellen', h), true, h);
  for (const name of FLAGS.filter((n) => n !== 'code-tellen')) {
    assert.equal(cfg.platform.flags[name], 'preview', `${name} stays 'preview' until Mark says live`);
    assert.equal(flagOn(cfg, name, 'feat-x.honeybomb.pages.dev'), true);
    assert.equal(flagOn(cfg, name, 'localhost'), true);
    for (const h of ['honeybomb.westerweel.work', 'zirabo.westerweel.work', 'example.com', '']) assert.equal(flagOn(cfg, name, h), false, h);
  }
  const on = structuredClone(cfg);
  on.platform.flags['code-tellen'] = 'on';
  assert.equal(flagOn(on, 'code-tellen', 'honeybomb.westerweel.work'), true);
  assert.equal(flagOn({}, 'code-tellen', 'localhost'), false, 'no flag: off');
  // the app: a 'preview' flag is off unless the build made it 'on'
  globalThis.window = { Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' } };
  try {
    assert.equal(flagOn(cfg, 'code-ophalen', 'localhost'), false);
    assert.equal(flagOn(appConfig(cfg, { testFlags: true }), 'code-ophalen', 'localhost'), true);
    assert.equal(flagOn(cfg, 'code-tellen', 'localhost'), false, '"web": never in the app');
    assert.equal(appConfig(cfg).platform.flags['code-tellen'], 'off', '"web": off in a store build');
    assert.equal(appConfig(cfg, { testFlags: true }).platform.flags['code-tellen'], 'on');
  } finally {
    delete globalThis.window;
  }
});

test('the app build: "preview" flags are off, on only in a test build; the policy allows exactly what is on', () => {
  const live = appConfig(cfg);
  for (const name of FLAGS) assert.equal(live.platform.flags[name], 'off', name);
  assert.equal(appCsp(live), APP_CSP);
  assert.match(APP_CSP, /connect-src 'self';/);
  const test1 = appConfig(cfg, { testFlags: true });
  for (const name of FLAGS) assert.equal(test1.platform.flags[name], 'on', name);
  assert.equal(appCsp(test1), APP_CSP.replace("connect-src 'self'",
    "connect-src 'self' https://api.westerweel.work/bazibo/activate https://api.westerweel.work/bazibo/devices/forget https://api.westerweel.work/bazibo/store-claim"));
  const one = structuredClone(cfg);
  one.platform.flags = { 'code-tellen': 'on', 'code-ophalen': 'off', 'apparaten-vergeten': 'preview' };
  assert.match(appCsp(appConfig(one)), /connect-src 'self' https:\/\/api\.westerweel\.work\/bazibo\/activate; /);
  assert.deepEqual(Object.keys(FLAG_URLS).sort(), [...FLAGS].sort());
});

test('_headers: the previews allow exactly the website\'s two addresses; the public domain only once a flag is "on"', () => {
  const h = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  const csp = (block) => {
    const m = new RegExp(`^${block.replace(/[.*/:]/g, '\\$&')}\\n(?:  .*\\n)*?  Content-Security-Policy: (.*)$`, 'm').exec(h);
    assert.ok(m, block);
    return /connect-src ([^;]*)/.exec(m[1])[1];
  };
  // the website's flags only (the store-claim is the app's): exactly the addresses of those that are on there
  const WEB = ['code-tellen', 'apparaten-vergeten'];
  const allowed = (values) => ["'self'", ...WEB.filter((n) => values.includes(cfg.platform.flags[n])).map((n) => FLAG_URLS[n])].join(' ');
  for (const block of ['https://honeybomb.pages.dev/*', 'https://:branch.honeybomb.pages.dev/*']) {
    assert.equal(csp(block), allowed(['on', 'web', 'preview']), block);
  }
  assert.equal(csp('/*'), allowed(['on', 'web']), 'the public domain: only the addresses of flags that are "on" or "web"');
  assert.equal(csp('/*'), "'self' https://api.westerweel.work/bazibo/activate", 'code-tellen is on (Mark, 24 Dec 2026: "Code live"); forgetting is not yet');
  assert.doesNotMatch(h, /api\.westerweel\.work\/bazibo\/store-claim/, 'the store-claim is the app\'s only');
});

// ---------- platform.js: the calls behind the flags ----------

const ED = { name: 'Ed25519' };
const keys = await crypto.subtle.generateKey(ED, true, ['sign', 'verify']);
const PUB = b64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey)));
async function signCode(id = 7) {
  const payload = new Uint8Array(16);
  payload.set([1, 1, 0, 0, 0x4f, 0xd5]);
  payload.fill(id, 6);
  const data = new Uint8Array([...new TextEncoder().encode('bazibo-unlock-v1'), ...payload]);
  const sig = new Uint8Array(await crypto.subtle.sign(ED, keys.privateKey, data));
  return `BZB1.${b64urlEncode(payload)}.${b64urlEncode(sig)}`;
}
const UNLOCK = 'honeybomb:v1:klassiek:unlock';

function site(flags = {}) {
  const ls = memoryStorage();
  globalThis.window = { localStorage: ls, __hbUnlockTestKey: PUB, __zbTestFlags: flags };
  globalThis.localStorage = ls;
  return ls;
}
function done() {
  delete globalThis.window;
  delete globalThis.localStorage;
}

test('flags off: a code opens with no network call at all, and forgetting sends nothing', async () => {
  const P = await import('../../public/js/klassiek/platform.js');
  const ls = site({ 'code-tellen': false, 'apparaten-vergeten': false, 'code-ophalen': false });
  try {
    const f = fakeFetch([200, { status: 'ok' }]);
    await P.loadUnlock(cfg, 'localhost', { fetchFn: f });
    assert.deepEqual(await P.redeemCode(cfg, 'localhost', await signCode(), { fetchFn: f }), { ok: true });
    assert.deepEqual(Object.keys(JSON.parse(ls.getItem(UNLOCK))).sort(), ['at', 'code', 'kind']);
    await P.loadUnlock(cfg, 'localhost', { fetchFn: f });
    await P.countRetry();
    assert.deepEqual(await P.forgetCodeDevices(cfg, 'localhost', 'others', { fetchFn: f }), { result: 'off' });
    assert.deepEqual(await P.claimStoreCode(cfg, 'localhost', { fetchFn: f }), { result: 'off' });
    assert.equal(f.calls.length, 0);
    assert.equal(ls.getItem(DEVICE_KEY), null, 'not even a device id is made');
  } finally {
    done();
  }
});

test('code-tellen: one call at entry; 409 refuses and keeps nothing; offline opens and is counted once on a later start', async () => {
  const P = await import('../../public/js/klassiek/platform.js');
  const ls = site({ 'code-tellen': true, 'apparaten-vergeten': true });
  try {
    await P.loadUnlock(cfg, 'localhost');
    const code = await signCode(3);
    const full = fakeFetch([409, { error: 'limit', devices: 3, limit: 3, home: 'bazibo' }]);
    assert.deepEqual(await P.redeemCode(cfg, 'localhost', code, { fetchFn: full }),
      { ok: false, reason: 'limit', code, devices: 3, limit: 3, home: 'bazibo' });
    assert.deepEqual(full.calls[0].body, { code, device: ls.getItem(DEVICE_KEY), app: 'zirabo' });
    assert.equal(ls.getItem(UNLOCK), null);
    assert.equal(P.isUnlocked(cfg, 'localhost'), false);
    // storage that will not keep the code: refused before the issuer is asked (no place used up there)
    const failing = fakeFetch([200, { status: 'ok' }]);
    const set = ls.setItem;
    ls.setItem = () => { throw new Error('quota'); };
    assert.deepEqual(await P.redeemCode(cfg, 'localhost', code, { fetchFn: failing }), { ok: false, reason: 'storage' });
    ls.setItem = set;
    assert.equal(failing.calls.length, 0);
    for (const [status, reason] of [[403, 'revoked'], [400, 'invalid']]) {
      assert.equal((await P.redeemCode(cfg, 'localhost', code, { fetchFn: fakeFetch([status, { error: reason }]) })).reason, reason);
    }

    // our server away: open now, marked pending
    assert.deepEqual(await P.redeemCode(cfg, 'localhost', code, { fetchFn: fakeFetch('throw') }), { ok: true, activated: false });
    assert.equal(JSON.parse(ls.getItem(UNLOCK)).pending, true);
    // the next start counts it, once, in the background: the limit takes it away again
    const later = fakeFetch([409, { error: 'limit', devices: 3, limit: 3 }]);
    assert.deepEqual(await P.loadUnlock(cfg, 'localhost', { fetchFn: later }), { owned: true });
    const changes = [];
    const off = P.onUnlockChange((o) => changes.push(o));
    await P.countRetry();
    off();
    assert.equal(later.calls.length, 1);
    assert.equal(ls.getItem(UNLOCK), null);
    assert.equal(P.isUnlocked(cfg, 'localhost'), false);
    assert.deepEqual(changes, [false]);
    assert.equal(P.codeRefusal(), 'limit');

    // counted fine at entry: kept with its counts, never sent again
    const ok = fakeFetch([200, { status: 'ok', devices: 2, limit: 3, home: 'bazibo' }]);
    assert.deepEqual(await P.redeemCode(cfg, 'localhost', code, { fetchFn: ok }), { ok: true, activated: true, devices: 2, limit: 3, home: 'bazibo' });
    assert.equal(P.codeRefusal(), null, 'a code that opens clears the old refusal');
    assert.deepEqual(P.keptCode(), { code, devices: 2, limit: 3, home: 'bazibo' });
    const quiet = fakeFetch([200, { status: 'ok' }]);
    await P.loadUnlock(cfg, 'localhost', { fetchFn: quiet });
    await P.countRetry();
    assert.equal(quiet.calls.length, 0);

    // pending, but the retry fails too: marked tried, never sent again by itself
    ls.setItem(UNLOCK, JSON.stringify({ kind: 'code', code, at: '2026-12-16', activated: false, pending: true }));
    const away = fakeFetch([503, { error: 'off' }]);
    await P.loadUnlock(cfg, 'localhost', { fetchFn: away });
    await P.countRetry();
    await P.loadUnlock(cfg, 'localhost', { fetchFn: away });
    await P.countRetry();
    assert.equal(away.calls.length, 1);
    assert.equal(JSON.parse(ls.getItem(UNLOCK)).retried, true);
    assert.equal(P.isUnlocked(cfg, 'localhost'), true);

    // a code kept before counting was on (no pending mark) is never sent
    ls.setItem(UNLOCK, JSON.stringify({ kind: 'code', code, at: '2026-12-15' }));
    const old = fakeFetch([200, { status: 'ok' }]);
    await P.loadUnlock(cfg, 'localhost', { fetchFn: old });
    await P.countRetry();
    assert.equal(old.calls.length, 0);
  } finally {
    done();
  }
});

test('apparaten-vergeten: others keeps this device open; this removes the code here; a refused code\'s own others', async () => {
  const P = await import('../../public/js/klassiek/platform.js');
  const ls = site({ 'code-tellen': true, 'apparaten-vergeten': true });
  try {
    await P.loadUnlock(cfg, 'localhost');
    const code = await signCode(5);
    await P.redeemCode(cfg, 'localhost', code, { fetchFn: fakeFetch([200, { status: 'ok', devices: 3, limit: 3 }]) });
    const f = fakeFetch([200, { status: 'ok', forgotten: 2, devices: 1, limit: 3, home: 'bazibo' }]);
    assert.deepEqual(await P.forgetCodeDevices(cfg, 'localhost', 'others', { fetchFn: f }), { result: 'ok', forgotten: 2, devices: 1, limit: 3, home: 'bazibo' });
    assert.deepEqual(f.calls[0].body, { code, device: ls.getItem(DEVICE_KEY), app: 'zirabo', scope: 'others' });
    assert.equal(P.isUnlocked(cfg, 'localhost'), true);
    assert.equal(P.keptCode().devices, 1);

    const t = fakeFetch([200, { status: 'ok', forgotten: 1, devices: 0, limit: 3 }]);
    assert.equal((await P.forgetCodeDevices(cfg, 'localhost', 'this', { fetchFn: t })).result, 'ok');
    assert.equal(t.calls[0].body.scope, 'this');
    assert.equal(ls.getItem(UNLOCK), null, 'this device forgotten: the code is gone from it');
    assert.equal(P.isUnlocked(cfg, 'localhost'), false);

    // nothing kept: nothing to send, unless the caller passes the code refused at entry (409)
    const none = fakeFetch([200, {}]);
    assert.deepEqual(await P.forgetCodeDevices(cfg, 'localhost', 'others', { fetchFn: none }), { result: 'off' });
    assert.equal(none.calls.length, 0);
    const own = fakeFetch([200, { status: 'ok', forgotten: 3, devices: 0, limit: 3 }]);
    assert.equal((await P.forgetCodeDevices(cfg, 'localhost', 'others', { code, fetchFn: own })).result, 'ok');
    assert.equal(own.calls[0].body.code, code);
  } finally {
    done();
  }
});

test('code-ophalen: only in the app, only for a Google Play purchase; the answer is checked offline and kept', async () => {
  const P = await import('../../public/js/klassiek/platform.js');
  const ls = memoryStorage();
  globalThis.window = {
    localStorage: ls, __hbUnlockTestKey: PUB, __zbTestFlags: { 'code-ophalen': true },
    Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
  };
  globalThis.localStorage = ls;
  globalThis.location = { port: '8788' }; // the e2e stand-in app (the real app has no port)
  try {
    let owned = false;
    const adapter = {
      start: async () => ({ ok: true, owned }),
      onOwnedChange() {},
      proof: async () => (owned ? { store: 'play', token: 'tok-1' } : null),
    };
    await P.loadUnlock(cfg, 'localhost');
    const f = fakeFetch([200, { code: await signCode(8), home: 'zirabo' }]);
    assert.deepEqual(await P.claimStoreCode(cfg, 'localhost', { fetchFn: f }), { result: 'off' }, 'no purchase');
    owned = true;
    await P.startStore(cfg, 'localhost', adapter);
    const r = await P.claimStoreCode(cfg, 'localhost', { fetchFn: f });
    assert.equal(r.result, 'ok');
    assert.equal(r.home, 'zirabo');
    assert.deepEqual(f.calls[0].body, { store: 'play', package: 'work.westerweel.zirabo', product: 'full_unlock', token: 'tok-1' });
    assert.deepEqual(await P.claimStoreCode(cfg, 'localhost', { fetchFn: f }), r, 'kept: no second call');
    assert.equal(f.calls.length, 1);
    ls.removeItem('honeybomb:v1:klassiek:claim');
    const older = fakeFetch([200, { code: await signCode(9) }]);
    assert.equal((await P.claimStoreCode(cfg, 'localhost', { fetchFn: older })).home, 'zirabo', 'an older issuer without home: a Cortibo purchase is at home here');
    ls.removeItem('honeybomb:v1:klassiek:claim');
    const forged = fakeFetch([200, { code: 'BZB1.AQEAAE_VAQIDBAUGBwgJCg.' + 'A'.repeat(86) }]);
    assert.equal((await P.claimStoreCode(cfg, 'localhost', { fetchFn: forged })).result, 'offline', 'an answer that does not verify is not shown');
    // flag off in the app: no call
    globalThis.window.__zbTestFlags = { 'code-ophalen': false };
    const none = fakeFetch([200, {}]);
    assert.deepEqual(await P.claimStoreCode(cfg, 'localhost', { fetchFn: none }), { result: 'off' });
    assert.equal(none.calls.length, 0);
  } finally {
    delete globalThis.window;
    delete globalThis.localStorage;
    delete globalThis.location;
  }
});
