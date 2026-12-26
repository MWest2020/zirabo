// The puzzle platform around Honeybomb: the "Klassiek" section (woordzoeker, sudoku, later the
// kruiswoordraadsel), the puzzle of the day per game, local progress and the full-version unlock.
//
// Free (Mark, 16 Dec 2026: "mensen moeten zo vaak kunnen spelen als ze willen"): today's puzzle of
// every game at every level, and as many new puzzles as anyone likes at each game's easiest level.
// The full version (€1 once) adds new puzzles at every level and the archive (the puzzles of earlier
// days). Progress and the unlock (a preview flag, the kept code, or the Android app's last Google Play
// answer) live in localStorage only. The only requests outside the site are the code's own, each
// behind a flag (`platform.flags`, flagOn below; devices.js): counting a device for a code, forgetting
// devices, and the code that belongs to a Google Play purchase.

import { zonedDate } from '../daily.js';
import { verifyCode, UNLOCK_PUBLIC_KEY } from './unlock-code.js';
import { lang, locale } from './lang.js';
import { REVOKED } from './revoked.js';
import { activate, deviceId, forgetDevices, storeClaim, HOMES, APP } from './devices.js';
import { TEST_BUILD } from './test-build.js';
import { testUnlockOn, showTestBadge } from './test-unlock.js';

const PREFIX = 'honeybomb:v1:klassiek:';
const DAY_MS = 86400000;

// ---------- the gate: Klassiek stays private until Mark says live ----------

const normHost = (h) => String(h ?? '').toLowerCase().replace(/\.$/, '');

/**
 * Which of Cortibo's apps this page runs in (Capacitor; the bridge says so before any module runs):
 * 'android' (docs/how-to/android.md, the pages at https://localhost) or 'ios' (docs/how-to/ios.md,
 * capacitor://localhost); null on the website and in any other shell.
 */
export function appPlatform(win = globalThis.window) {
  if (!win?.Capacitor?.isNativePlatform?.()) return null;
  const p = win.Capacitor.getPlatform?.();
  return p === 'android' || p === 'ios' ? p : null;
}

/** The Android or the iOS app: the same pages, served from inside the app. */
export function isNativeApp(win = globalThis.window) {
  return appPlatform(win) !== null;
}

/** The iOS app (App Store rules: docs/how-to/ios.md). */
export const isIosApp = (win = globalThis.window) => appPlatform(win) === 'ios';

/**
 * The app's words for its store: `android` in the Android app (Google Play), `ios` in the iOS app
 * (the App Store). Outside the apps `android`, as before.
 */
export const byStore = (android, ios) => (isIosApp() ? ios : android);

/** Local and preview hosts (Cloudflare Pages previews sit behind Access). Everything else counts as public. */
export function isPreviewHost(hostname) {
  const h = normHost(hostname);
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h.endsWith('.pages.dev');
}

/** True when the Klassiek pages may show: on previews and in the apps always, elsewhere only once klassiekPublic is true. */
export function klassiekOpen(cfg, hostname) {
  return cfg.platform?.klassiekPublic === true || isPreviewHost(hostname) || isNativeApp();
}

// ---------- the test build: everything open on a branch preview (test-unlock.js) ----------

/** Any native shell (Capacitor on Android or iOS): the test build never opens anything there. */
const anyNative = (win = globalThis.window) => isNativeApp(win) || !!win?.Capacitor?.isNativePlatform?.();

/**
 * True when this page is the test build on a branch preview (<branch>.honeybomb.pages.dev): the
 * full version counts as owned. `flag` is for the tests; the page uses its own test-build.js, which
 * is null in everything that ships (docs/how-to/test-build.md).
 */
export function testUnlocked(hostname, flag = TEST_BUILD) {
  return testUnlockOn(flag, { host: hostname, native: anyNative() });
}

/** The test build's own texts ('settings', 'badge', 'title') for the page's language; '' outside it. */
export function testBuildText(hostname, key) {
  return testUnlocked(hostname) ? TEST_BUILD.strings?.[lang()]?.[key] ?? (lang() === 'nl' ? null : TEST_BUILD.strings?.en?.[key]) ?? TEST_BUILD.strings?.nl?.[key] ?? '' : '';
}

// every page that loads the platform shows the badge, as soon as there is a body
if (typeof document !== 'undefined' && testUnlocked(globalThis.location?.hostname)) {
  if (document.body) showTestBadge(TEST_BUILD);
  else document.addEventListener('DOMContentLoaded', () => showTestBadge(TEST_BUILD), { once: true });
}

// ---------- flags: the code's calls to the issuer (devices.js) ----------
//
// `platform.flags` in config.json, one per call:
//   "off"      never.
//   "preview"  on the website's previews and localhost only (isPreviewHost); never on the public
//              domain, and in the Android app only when the app was built with test flags
//              (scripts/build-app.mjs writes "on" or "off" into the app's config for every "preview").
//   "web"      on the website (the public domain too, previews, localhost), never in the app: Mark's "live" for
//              the website while the store forms (store/forms.md step 11, App Privacy) still say "no data", so the
//              store builds keep it off (scripts/build-app.mjs writes "off"; "on" in a test build). code-tellen since
//              24 Dec 2026 (Mark: "Code live").
//   "on"       everywhere: only after Mark's "live" and the store forms (store/forms.md).

export const FLAGS = Object.freeze(['code-tellen', 'code-ophalen', 'apparaten-vergeten']);

export function flagOn(cfg, name, hostname) {
  // the e2e tests (localhost with a port only, never the real app): force a flag on or off
  const w = typeof window === 'undefined' ? {} : window;
  const forced = isLocalHost(hostname) && w.__zbTestFlags && typeof w.__zbTestFlags === 'object' ? w.__zbTestFlags[name] : undefined;
  if (typeof forced === 'boolean') return forced;
  const v = cfg?.platform?.flags?.[name];
  if (v === 'on') return true;
  if (v === 'web') return !isNativeApp();
  if (v === 'preview') return !isNativeApp() && isPreviewHost(hostname);
  return false;
}

// ---------- dates ----------

/** Today as YYYY-MM-DD in the configured time zone (Europe/Amsterdam). */
export const today = (cfg, now = Date.now()) => zonedDate(now, cfg.daily.timeZone);

/** `date` moved by `days` (YYYY-MM-DD in, YYYY-MM-DD out). */
export function addDays(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * DAY_MS).toISOString().slice(0, 10);
}

export const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s;

/** The archive: the `n` days before `date`, newest first. */
export const archiveDates = (date, n) => Array.from({ length: n }, (_, k) => addDays(date, -(k + 1)));

/** "ma 14 dec" for a date string. */
export function dateLabel(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)));
}

/** "4:05" or "1:02:03". */
export function formatTime(ms) {
  const s = Math.floor((Number.isFinite(ms) ? Math.max(0, ms) : 0) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/** "Maandag 15 december" for a date string. */
export function longDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  const s = new Intl.DateTimeFormat('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------- which puzzle: ?datum=YYYY-MM-DD (daily) or ?nr=<seed> (extra) ----------

/**
 * Which puzzle a page shows, from its URL parameters. Returns { kind: 'daily'|'archive'|'extra',
 * date, seed, id }. A date in the future or outside the archive (`archiveDays` before today), or
 * a broken parameter, falls back to today.
 */
export function pickPuzzle(params, todayDate, archiveDays = 30) {
  const seed = params.get('nr');
  if (seed && /^[a-z0-9]{4,16}$/.test(seed)) return { kind: 'extra', date: null, seed, id: `x-${seed}` };
  const date = params.get('datum');
  if (isDate(date) && date < todayDate && date >= addDays(todayDate, -archiveDays)) return { kind: 'archive', date, seed: date, id: date };
  return { kind: 'daily', date: todayDate, seed: todayDate, id: todayDate };
}

/** The level whose new puzzles are free: the first (easiest) of a game's levels. */
export const freeLevel = (levels) => levels[0];

/**
 * Whether a puzzle needs the full version: today's puzzle never does (any level), a new puzzle only
 * above the easiest level (`levels`: the game's levels, easiest first), the archive always.
 */
export function needsUnlock(pick, level, levels) {
  if (pick.kind === 'daily') return false;
  if (pick.kind === 'extra') return level !== freeLevel(levels);
  return true;
}

// ---------- local storage ----------

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    if (value === undefined) window.localStorage.removeItem(PREFIX + key);
    else window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Saved state of one puzzle (game-specific shape), or null. */
export const loadProgress = (game, level, id) => read(`p:${game}:${level}:${id}`, null);
export const saveProgress = (game, level, id, state) => write(`p:${game}:${level}:${id}`, state);

/** Finished puzzles: { "<game>:<level>:<id>": { ms, at } }. */
export function loadDone() {
  const v = read('done', {});
  return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
}

export function markDone(game, level, id, ms) {
  const done = loadDone();
  const key = `${game}:${level}:${id}`;
  if (!done[key]) {
    done[key] = { ms: Math.round(ms), at: new Date().toISOString().slice(0, 10) };
    write('done', done);
  }
  return done[key];
}

export const doneEntry = (game, level, id) => loadDone()[`${game}:${level}:${id}`] ?? null;

export const loadPref = (name, fallback) => read(`pref:${name}`, fallback);
export const savePref = (name, value) => write(`pref:${name}`, value);

// ---------- new puzzles: the one a player left unfinished ----------

const SEED = /^[a-z0-9]{4,16}$/;

/** The new puzzle of `game` that is still unfinished ({ level, seed }), or null. */
export function lastExtra(game) {
  const v = read(`pref:extra:${game}`, null);
  return v && typeof v.level === 'string' && SEED.test(v.seed ?? '') ? { level: v.level, seed: v.seed } : null;
}

/**
 * A new puzzle was opened: it is the one the tile continues until it is finished. The saved
 * progress of every other new puzzle of this game goes, so they never pile up on the device.
 */
export function rememberExtra(game, level, seed, store = globalThis.localStorage) {
  write(`pref:extra:${game}`, { level, seed });
  const keep = `${PREFIX}p:${game}:${level}:x-${seed}`;
  const mine = `${PREFIX}p:${game}:`;
  try {
    const old = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith(mine) && k.includes(':x-') && k !== keep) old.push(k);
    }
    for (const k of old) store.removeItem(k);
  } catch { /* storage blocked: nothing kept anyway */ }
}

/** The new puzzle is finished: the tile starts a fresh one next time. */
export function forgetExtra(game) {
  write(`pref:extra:${game}`, undefined);
}

// ---------- the full version ----------
//
// unlock.mode in config.json:
//   "off"   nothing for sale yet: locked puzzles say "binnenkort".
//   "stub"  PREVIEW ONLY: a button unlocks this device without paying, to try the locked parts.
//           Only on local and preview hosts (isPreviewHost); anywhere else it behaves as "off".
//   "code"  one code for everything (Mark, 15 Dec 2026): the signed €1 web code of Bazibo, checked
//           offline (unlock-code.js). On local and preview hosts only, until `unlock.codePublic` is
//           true; anywhere else, before that, it behaves as "off".
// No payment runs on this site: the code is bought through Bazibo's Stripe Payment Link.
//
// The apps are always "store" (unless `unlock.app` is "off"): the in-app product (billing-native.js;
// Google Play in the Android app, the App Store in the iOS app), plus a code the player already has,
// checked offline as on the site. Never the stub, never the site's payment link (Google Play's
// Payments policy, docs/how-to/android.md; App Store Review Guideline 3.1.1, docs/how-to/ios.md).

export function unlockMode(cfg, hostname) {
  const unlock = cfg.platform?.unlock ?? {};
  if (isNativeApp()) return unlock.app === 'off' ? 'off' : 'store';
  const mode = unlock.mode ?? 'off';
  // Allowlists: any other domain is "off" unless the config says otherwise for the code.
  if (mode === 'stub' && isPreviewHost(hostname)) return 'stub';
  if (mode === 'code' && (isPreviewHost(hostname) || unlock.codePublic === true)) return 'code';
  return 'off';
}

/** Localhost only (never a preview or public host, never the real app, which is https://localhost
 *  without a port): the e2e tests sign codes with a key of their own. */
const isLocalHost = (hostname) => ['localhost', '127.0.0.1', '[::1]', '::1'].includes(normHost(hostname))
  && !(isNativeApp() && !globalThis.location?.port);

function codeOptions(hostname) {
  const w = typeof window === 'undefined' ? {} : window;
  const testKey = isLocalHost(hostname) && typeof w.__hbUnlockTestKey === 'string' ? w.__hbUnlockTestKey : null;
  const testRevoked = isLocalHost(hostname) && Array.isArray(w.__hbUnlockTestRevoked) ? w.__hbUnlockTestRevoked : [];
  return { publicKey: testKey ?? UNLOCK_PUBLIC_KEY, revoked: [...REVOKED, ...testRevoked] };
}

/** Whether the kept code checked out at this page's start (loadUnlock); code and store mode. */
let codeOwned = false;
/** The Android app: Google Play's last answer for the in-app product (kept for offline starts). */
let storeOwned = false;
/** The Android app's billing adapter (billing-native.js), once startStore ran. */
let billing = null;
const unlockListeners = new Set();
const takesCode = (mode) => mode === 'code' || mode === 'store';

/** Called with the new state whenever Google Play's answer changes it after the page started. */
export function onUnlockChange(fn) {
  unlockListeners.add(fn);
  return () => unlockListeners.delete(fn);
}

/**
 * Google Play's answer. "Owned" only ever comes from the store; it is kept so the full version
 * stays open offline. A "not owned" answer (a refund, a restore that finds nothing) clears it. A
 * valid code is not touched by it, and the store never relocks a code.
 */
function setStoreOwned(value) {
  const next = !!value;
  write('store', next ? { owned: true, at: new Date().toISOString().slice(0, 10) } : undefined);
  if (!next) write('claim', undefined); // a refund: the claimed code is not shown again
  if (next === storeOwned) return;
  const before = codeOwned || storeOwned;
  storeOwned = next;
  if (before !== (codeOwned || storeOwned)) for (const fn of unlockListeners) fn(codeOwned || storeOwned);
}

/**
 * At every page start, before anything asks isUnlocked: the kept code is checked offline again.
 * A code that no longer verifies (tampered, revoked, another key) is removed and opens nothing;
 * one that this browser cannot check ('unsupported') is kept for a newer browser.
 * Resolves { owned, reason }.
 */
export async function loadUnlock(cfg, hostname, { fetchFn } = {}) {
  codeOwned = false;
  storeOwned = false;
  const mode = unlockMode(cfg, hostname);
  if (mode === 'store') storeOwned = read('store', null)?.owned === true;
  if (!takesCode(mode)) return { owned: false };
  const kept = read('unlock', null);
  if (kept?.kind !== 'code' || typeof kept.code !== 'string') return { owned: storeOwned };
  const r = await verifyCode(kept.code, codeOptions(hostname));
  if (r.ok) {
    codeOwned = true;
    // only a code this version marked as not yet counted: never one kept before counting was on
    const online = globalThis.navigator?.onLine !== false;
    if (flagOn(cfg, 'code-tellen', hostname) && kept.pending === true && kept.retried !== true && online) {
      retrying = new Promise((done) => setTimeout(done, 0)).then(() => retryCount(r.code, fetchFn)).catch(() => {});
    }
    return { owned: true };
  }
  if (r.reason !== 'unsupported') write('unlock', undefined);
  return { owned: storeOwned, reason: r.reason };
}

export function isUnlocked(cfg, hostname) {
  if (testUnlocked(hostname)) return true;
  const mode = unlockMode(cfg, hostname);
  if (mode === 'stub') return read('unlock', null)?.kind === 'preview';
  if (mode === 'code') return codeOwned;
  if (mode === 'store') return codeOwned || storeOwned;
  return false;
}

/** What keeps the full version open: 'test' (the test build), 'code', 'store' or null (the stub's preview flag counts as null). */
export function unlockSource(cfg, hostname) {
  if (testUnlocked(hostname)) return 'test';
  const mode = unlockMode(cfg, hostname);
  if (takesCode(mode) && codeOwned) return 'code';
  if (mode === 'store' && storeOwned) return 'store';
  return null;
}

/**
 * A code that was typed, pasted or opened from a link. Resolves the verifyCode result, plus
 * `already: true` when this device was open already (its own code or purchase stays) and reason
 * 'storage' when the browser will not keep it. Code and store mode only ('off' otherwise).
 * With the flag `code-tellen`: one POST to the issuer counts this device; only reason 'limit' (with
 * `code`, `devices`, `limit`), 'revoked' or 'invalid' refuses, anything else opens (devices.js).
 */
export async function redeemCode(cfg, hostname, input, { fetchFn } = {}) {
  if (!takesCode(unlockMode(cfg, hostname))) return { ok: false, reason: 'off' };
  const r = await verifyCode(input, codeOptions(hostname));
  if (!r.ok) return r;
  if (codeOwned || storeOwned) return { ok: true, already: true };
  const entry = { kind: 'code', code: r.code, at: new Date().toISOString().slice(0, 10) };
  let counted = null;
  if (flagOn(cfg, 'code-tellen', hostname)) {
    // a device that cannot keep the code (or its id) must not use up a place at the issuer
    if (!write('probe', 1) || !write('probe', undefined)) return { ok: false, reason: 'storage' };
    counted = await activate(r.code, deviceId(), { fetchFn });
    const { result, ...n } = counted;
    if (result === 'limit' || result === 'revoked' || result === 'invalid') return { ok: false, reason: result, code: r.code, ...n };
    // not reached (offline, our server away): open now, counted once more on a later start
    Object.assign(entry, { activated: result === 'ok', ...(result === 'ok' ? {} : { pending: true }), ...n });
  }
  if (!write('unlock', entry)) return { ok: false, reason: 'storage' };
  write('refused', undefined);
  codeOwned = true;
  return { ok: true, ...(counted ? { activated: counted.result === 'ok', ...countsOf(entry) } : {}) };
}

const countsOf = (e) => ({
  ...(Number.isInteger(e?.devices) ? { devices: e.devices } : {}),
  ...(Number.isInteger(e?.limit) ? { limit: e.limit } : {}),
  ...(HOMES.includes(e?.home) ? { home: e.home } : {}),
});

/** The code kept on this device and the counts the issuer last gave for it, or null. */
export function keptCode() {
  const kept = read('unlock', null);
  return codeOwned && kept?.kind === 'code' && typeof kept.code === 'string' ? { code: kept.code, ...countsOf(kept) } : null;
}

/** A kept code the issuer refused on the later count (the code was removed): 'limit' | 'revoked', until a code opens again. */
export function codeRefusal() {
  const why = read('refused', null);
  return why === 'limit' || why === 'revoked' ? why : null;
}

let retrying = Promise.resolve();
/** Resolves when the background count of loadUnlock has finished (for the tests). */
export const countRetry = () => retrying;

/**
 * A code opened while the issuer could not be reached (`pending`) is counted once more, in the
 * background, at a later start. 'limit' or 'revoked' then removes it (a purchase from Google Play
 * stays); anything else marks it as tried, so it is never sent again by itself.
 */
async function retryCount(code, fetchFn) {
  const a = await activate(code, deviceId(), { fetchFn });
  const kept = read('unlock', null);
  if (kept?.code !== code) return; // another code meanwhile
  const { result, ...n } = a;
  if (result === 'limit' || result === 'revoked') {
    write('unlock', undefined);
    write('refused', result);
    const before = codeOwned || storeOwned;
    codeOwned = false;
    if (before !== storeOwned) for (const fn of unlockListeners) fn(storeOwned);
    return;
  }
  const { pending, ...rest } = kept;
  write('unlock', { ...rest, activated: result === 'ok' || kept.activated === true, retried: true, ...n });
}

/**
 * Forgets devices of the code at the issuer (flag `apparaten-vergeten`): scope 'others' (this
 * device stays) or 'this'. `code` defaults to the kept one (a code refused at entry passes its own).
 * Forgetting this device also removes the code from it (it no longer counts, so it no longer opens).
 * Resolves devices.js forgetDevices' answer, or { result: 'off' }.
 */
export async function forgetCodeDevices(cfg, hostname, scope, { code, fetchFn } = {}) {
  if (!flagOn(cfg, 'apparaten-vergeten', hostname) || !takesCode(unlockMode(cfg, hostname))) return { result: 'off' };
  const c = code ?? keptCode()?.code;
  if (!c) return { result: 'off' };
  const r = await forgetDevices(c, deviceId(), scope, { fetchFn });
  const kept = read('unlock', null);
  if (kept?.kind === 'code' && kept.code === c) {
    if (scope === 'this' && (r.result === 'ok' || r.result === 'unknown')) {
      const before = codeOwned || storeOwned;
      previewLock();
      if (before !== storeOwned) for (const fn of unlockListeners) fn(storeOwned);
    } else if (r.result === 'ok') {
      write('unlock', { ...kept, ...countsOf(r) });
    }
  }
  return r;
}

/**
 * The code that belongs to this device's Google Play purchase (flag `code-ophalen`, the app only, a
 * purchase only): the store's purchase proof to the issuer, the answer checked offline like any code
 * before it is shown, and kept so the next look needs no network. Resolves { result: 'ok', code } or
 * { result } (devices.js storeClaim, plus 'off' and 'no-proof').
 */
export async function claimStoreCode(cfg, hostname, { fetchFn } = {}) {
  if (!flagOn(cfg, 'code-ophalen', hostname) || unlockMode(cfg, hostname) !== 'store' || !storeOwned) return { result: 'off' };
  const had = read('claim', null);
  if (typeof had?.code === 'string' && (await verifyCode(had.code, codeOptions(hostname))).ok) {
    return { result: 'ok', code: had.code, home: HOMES.includes(had.home) ? had.home : APP };
  }
  const proof = billing?.proof ? await billing.proof().catch(() => null) : null;
  if (!proof) return { result: 'no-proof' };
  const r = await storeClaim(proof, { fetchFn });
  if (r.result !== 'ok') return r;
  const v = await verifyCode(r.code, codeOptions(hostname));
  if (!v.ok) return { result: v.reason === 'unsupported' ? 'unsupported' : 'offline' };
  // a Cortibo purchase's code is at home here, also when an older issuer does not say so
  const home = { home: HOMES.includes(r.home) ? r.home : APP };
  write('claim', { code: v.code, ...home });
  return { result: 'ok', code: v.code, ...home };
}

export function previewUnlock(cfg, hostname) {
  if (unlockMode(cfg, hostname) !== 'stub') return false;
  return write('unlock', { kind: 'preview', at: new Date().toISOString().slice(0, 10) });
}

/** Locks this device again: the preview flag or the kept code. */
export function previewLock() {
  codeOwned = false;
  return write('unlock', undefined);
}

// ---------- the Android app: Google Play ----------

/**
 * Starts the billing adapter (billing-native.js) after loadUnlock, in store mode only. The page does
 * not wait for it: the kept answer and the kept code open things at once, and a later answer from
 * Google Play reaches onUnlockChange. Resolves the adapter's start answer.
 */
export async function startStore(cfg, hostname, adapter) {
  if (unlockMode(cfg, hostname) !== 'store' || !adapter) return { ok: false, reason: 'off' };
  if (billing) return { ok: true, owned: storeOwned };
  billing = adapter;
  adapter.onOwnedChange((owned) => { if (storeSays(owned)) setStoreOwned(owned); });
  const r = await adapter.start().catch(() => ({ ok: false, reason: 'error' }));
  // no store (offline, a profile without Google Play): the kept answer stays as it is
  if (r.ok && storeSays(r.owned)) setStoreOwned(r.owned);
  return r;
}

/**
 * Whether the store's answer outside a restore counts. Google Play lists what the account owns at
 * every start, so "not owned" there is a refund. StoreKit (the plugin's StoreKit 1 bridge, no receipt
 * server) only reports transactions it hands the app: after a restart it does not know an earlier
 * purchase until "Aankoop herstellen", so in the iOS app only "owned" counts, and only a restore that
 * finds nothing closes the full version again. So an App Store refund is not taken back on a device
 * that is open already (docs/how-to/ios.md): a € 0,99 risk, against never relocking a buyer.
 */
const storeSays = (owned) => owned === true || !isIosApp();

/** Buy the in-app product through Google Play. Resolves { ok, owned?, pending?, reason? }. */
export async function buyStore() {
  if (!billing) return { ok: false, reason: 'no-plugin' };
  const r = await billing.buy().catch(() => ({ ok: false, reason: 'error' }));
  if (r.ok && r.owned) setStoreOwned(true);
  return r;
}

/** Ask Google Play again what this account owns. Resolves { ok, owned?, reason? }; owned counts a code too. */
export async function restoreStore() {
  if (!billing) return { ok: false, reason: 'no-plugin' };
  const r = await billing.restore().catch(() => ({ ok: false, reason: 'error' }));
  if (!r.ok) return r;
  setStoreOwned(r.owned);
  return { ...r, owned: storeOwned || codeOwned, store: storeOwned };
}

/** Google Play's price for the product, in the player's currency ('' until the store answered). */
export const storePrice = () => billing?.price?.() || '';

// ---------- offline ----------

/** Registers the service worker (network first, cache as fallback). Silently skipped when blocked. */
export function registerOffline() {
  // the app has every file inside it already
  if (isNativeApp() || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
}
