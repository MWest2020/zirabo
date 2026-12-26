// The code and its devices (Mark, 16 Dec 2026: "Straks moet een aankoop overal onze apps kunnen
// vrijgeven ... En we moeten een mechanisme hebben dat een code niet x keer gebruikt wordt, en daar
// moeten we duidelijk over zijn."). One code (BZB1, from the website, Google Play or the App Store)
// opens Bazibo and Cortibo. A code has a home app, where it was bought (kept by the issuer, not in the
// code): 10 devices there, 3 in each of our other apps (Mark, 16 Dec 2026). Every Bazibo code (bazibo.nl, the
// Bazibo apps) is home bazibo: 10 in Bazibo, 3 here; a Cortibo store purchase gives a code with home
// zirabo: 10 here, 3 in Bazibo. The replies say "home" and the limit for this app; an older issuer
// leaves "home" out (then: bazibo, what most codes entered here are). The issuer revokes a code by
// itself at 50 activations in all. Three calls to the issuer (internetnl-cli, api.westerweel.work),
// each behind its own flag in config.json (`platform.flags`, platform.js `flagOn`):
//
//   code-tellen         POST /bazibo/activate        {code, device, app: "zirabo"}
//   apparaten-vergeten  POST /bazibo/devices/forget  {code, device, app: "zirabo", scope: "others"|"this"}
//   code-ophalen        POST /bazibo/store-claim     {store: "play", package, product, token}
//                                                    {store: "apple", bundle, product, transaction}
//
// Ported from Bazibo (MWest2020/bazibo web/js/unlock-code.js `activate`, `deviceId`), not imported:
// nothing about the player is sent, only the code, a random device id made here (never derived from
// the device) and, for the claim, the store's own purchase proof. Our server being away never keeps
// anyone out: only an explicit 409 "limit", 403 "revoked" or 400 "invalid" refuses a code; anything
// else (no network, 5 s without an answer, 429, 5xx, 503 "off", 403 "origin") opens it, and it is
// counted once more on a later start (platform.js). Never throws, never logs the code.

import { msg, tx } from './lang.js';

export const API_BASE = 'https://api.westerweel.work';
export const ACTIVATE_URL = `${API_BASE}/bazibo/activate`;
export const FORGET_URL = `${API_BASE}/bazibo/devices/forget`;
export const CLAIM_URL = `${API_BASE}/bazibo/store-claim`;
/** Which address each flag lets the page reach (the CSP allows exactly these, per flag). */
export const FLAG_URLS = Object.freeze({
  'code-tellen': ACTIVATE_URL,
  'apparaten-vergeten': FORGET_URL,
  'code-ophalen': CLAIM_URL,
});
export const TIMEOUT_MS = 5000;
/** This app's name at the issuer: the devices are counted per app (Bazibo 10, Cortibo 10). */
export const APP = 'zirabo';
export const HOMES = Object.freeze(['bazibo', 'zirabo']);
/** A code's home app as the issuer said it, else bazibo (an older issuer; most codes are Bazibo's). */
export const homeOf = (home) => (HOMES.includes(home) ? home : 'bazibo');
/** localStorage key of the random device id: Cortibo's own, never Bazibo's, never in a save. */
export const DEVICE_KEY = 'zirabo:v1:device';

/** The Android app's Google Play purchase (billing-native.js PRODUCT_ID). */
export const PLAY = Object.freeze({ package: 'work.westerweel.zirabo', product: 'full_unlock' });
/** The App Store purchase: there is no Cortibo iOS app yet. Fill in both when there is; until then an
 *  Apple proof makes no call (claimBody returns null). */
export const APPLE = Object.freeze({ bundle: null, product: null });

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** A random 128-bit device id, made once and kept in localStorage. Never derived from the device. */
export function deviceId(ls, rand = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n))) {
  let store = ls;
  try {
    // reading localStorage itself can throw where storage is blocked
    if (store === undefined) store = globalThis.localStorage;
    const had = store?.getItem(DEVICE_KEY);
    if (typeof had === 'string' && /^[0-9a-f]{32}$/.test(had)) return had;
  } catch {
    store = null; // blocked storage: a fresh id for this call
  }
  const id = hex(rand(16));
  try {
    store?.setItem(DEVICE_KEY, id);
  } catch {
    /* not kept: the next call sends another random id */
  }
  return id;
}

/** The counts in an answer, when it has them: { devices, limit }. */
function counts(body) {
  const out = {};
  if (Number.isInteger(body?.devices) && body.devices >= 0) out.devices = body.devices;
  if (Number.isInteger(body?.limit) && body.limit > 0) out.limit = body.limit;
  if (Number.isInteger(body?.forgotten) && body.forgotten >= 0) out.forgotten = body.forgotten;
  if (HOMES.includes(body?.home)) out.home = body.home;
  return out;
}

/** One POST with a 5 s limit. Resolves { status, body } or null (no answer). */
async function post(url, payload, { fetchFn = globalThis.fetch, timeoutMs = TIMEOUT_MS } = {}) {
  if (typeof fetchFn !== 'function') return null;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const late = new Promise((done) => {
    timer = setTimeout(() => {
      ctrl?.abort();
      done(null);
    }, timeoutMs);
  });
  try {
    return await Promise.race([
      (async () => {
        const res = await fetchFn(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          signal: ctrl?.signal,
        });
        let body = null;
        try {
          body = await res.json();
        } catch {
          body = null;
        }
        return { status: res?.status, body };
      })(),
      late,
    ]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Counts this device for the code. Resolves { result, devices?, limit? }:
 *   'ok'       200 {"status":"ok","devices":n,"limit":10}
 *   'limit'    409 {"error":"limit"}: on 10 Cortibo devices already
 *   'revoked'  403 {"error":"revoked"}
 *   'invalid'  400 {"error":"invalid"}
 *   'offline'  anything else (no network, timeout, 429, 5xx, 503 "off", 403 "origin"): opens anyway.
 */
export async function activate(code, device, opts) {
  const r = await post(ACTIVATE_URL, { code, device, app: APP }, opts);
  return { result: refusal(r) ?? (r?.status === 200 ? 'ok' : 'offline'), ...counts(r?.body) };
}

/** 409, 403 "revoked" and 400 are the only refusals; a 403 without "revoked" is "origin": ours. */
function refusal(r) {
  if (r?.status === 409) return 'limit';
  if (r?.status === 400) return 'invalid';
  if (r?.status === 403 && r.body?.error === 'revoked') return 'revoked';
  return null;
}

export const SCOPES = Object.freeze(['others', 'this']);

/**
 * Forgets devices of this code in Cortibo: scope "others" (every other device; this one stays) or
 * "this". Resolves { result, forgotten?, devices?, limit? }: 'ok', 'unknown' (404: this device was
 * never counted), 'limit' | 'revoked' | 'invalid' (as activate), else 'offline'.
 */
export async function forgetDevices(code, device, scope, opts) {
  if (!SCOPES.includes(scope)) return { result: 'invalid' };
  const r = await post(FORGET_URL, { code, device, app: APP, scope }, opts);
  if (r?.status === 200) return { result: 'ok', ...counts(r.body) };
  if (r?.status === 404) return { result: 'unknown' };
  return { result: refusal(r) ?? 'offline', ...counts(r?.body) };
}

/**
 * The claim's request body for a store's purchase proof, or null when there is nothing to send.
 *   { store: 'play', token }          -> {"store","package","product","token"}
 *   { store: 'apple', transaction }   -> {"store","bundle","product","transaction"} (once APPLE is filled in)
 */
export function claimBody(proof, { play = PLAY, apple = APPLE } = {}) {
  const ok = (s) => typeof s === 'string' && s.length > 0 && s.length <= 4096;
  if (proof?.store === 'play' && ok(proof.token)) {
    return { store: 'play', package: play.package, product: play.product, token: proof.token };
  }
  if (proof?.store === 'apple' && ok(proof.transaction) && ok(apple.bundle) && ok(apple.product)) {
    return { store: 'apple', bundle: apple.bundle, product: apple.product, transaction: proof.transaction };
  }
  return null;
}

const CLAIM_ERRORS = { 402: 'not-paid', 410: 'refunded', 429: 'rate', 502: 'store', 503: 'off' };

/**
 * Asks the issuer for the code that belongs to a store purchase (the same code on every ask).
 * Resolves { result: 'ok', code, home? } or { result }: 'invalid' | 'product' (400), 'not-paid' (402),
 * 'refunded' (410), 'rate' (429), 'store' (502: the store did not answer), 'off' (503), 'offline'
 * (anything else), 'no-proof' (nothing to send). The labels are for the page, never shown as such.
 */
export async function storeClaim(proof, opts = {}) {
  const body = claimBody(proof, opts);
  if (!body) return { result: 'no-proof' };
  const r = await post(CLAIM_URL, body, opts);
  if (r?.status === 200) {
    if (!(typeof r.body?.code === 'string' && r.body.code.startsWith('BZB1.'))) return { result: 'offline' };
    return { result: 'ok', code: r.body.code, ...(HOMES.includes(r.body.home) ? { home: r.body.home } : {}) };
  }
  if (r?.status === 400) return { result: r.body?.error === 'product' ? 'product' : 'invalid' };
  return { result: CLAIM_ERRORS[r?.status] ?? 'offline' };
}

/** "Dit apparaat is 1 van 3 (max 10)" from the counts an answer brought (its limit is this app's), or ''. */
export function countLine({ devices, limit } = {}) {
  if (!Number.isInteger(devices) || devices < 1) return '';
  return Number.isInteger(limit) ? msg('Dit apparaat is 1 van {devices} (max {limit}).', { devices, limit }) : msg('Dit apparaat is 1 van {devices}.', { devices });
}

/**
 * What we say wherever a code is entered or shown (Mark, 16 Dec 2026: "daar moeten we duidelijk over
 * zijn"), for the code's home app (homeOf: bazibo when the issuer did not say). A code works on 10
 * devices in its home app and on 3 in each of our other apps; no other app is named as an example (Mark, 24 Dec
 * 2026: "Niet 1 app noemen"). Without the forget flag
 * (`forget: false`) the last sentence would not be true yet, so it is left out.
 */
export function wording(home, { lang = 'nl', forget = true } = {}) {
  const own = homeOf(home) === APP;
  // Dutch and English as asked; another language (the page's) from its table (lang.js tx)
  const say = (nl, en) => (lang === 'en' ? en : lang === 'nl' ? nl : tx(nl, en));
  const t = [own ? say('Werkt op 10 apparaten in Cortibo. In onze andere apps op 3 apparaten per app.', 'Works on 10 devices in Cortibo. In our other apps, on 3 devices per app.')
    : say('Deze Bazibo-code werkt op 3 apparaten in Cortibo.', 'This Bazibo code works on 3 devices in Cortibo.')];
  if (forget) t.push(say('Je kunt oude apparaten zelf weghalen.', 'You can remove old devices yourself.'));
  return t.join(' ');
}
