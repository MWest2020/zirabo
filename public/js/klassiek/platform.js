// The puzzle platform around Honeybomb: the "Klassiek" section (woordzoeker, sudoku, later the
// kruiswoordraadsel), the puzzle of the day per game, local progress and the full-version unlock.
//
// Free (Mark, 16 Dec 2026: "mensen moeten zo vaak kunnen spelen als ze willen"): today's puzzle of
// every game at every level, and as many new puzzles as anyone likes at each game's easiest level.
// The full version (€1 once) adds new puzzles at every level and the archive (the puzzles of earlier
// days). Nothing leaves the device: progress
// and the unlock (a preview flag, the kept code, or the Android app's last Google Play answer) live
// in localStorage only.

import { zonedDate } from '../daily.js';
import { verifyCode, UNLOCK_PUBLIC_KEY } from './unlock-code.js';
import { REVOKED } from './revoked.js';

const PREFIX = 'honeybomb:v1:klassiek:';
const DAY_MS = 86400000;

// ---------- the gate: Klassiek stays private until Mark says live ----------

const normHost = (h) => String(h ?? '').toLowerCase().replace(/\.$/, '');

/**
 * The Android app (Capacitor, docs/how-to/android.md): the same pages, served from inside the app
 * at https://localhost. Its bridge says so before any module runs.
 */
export function isNativeApp(win = globalThis.window) {
  return !!win?.Capacitor?.isNativePlatform?.() && win.Capacitor.getPlatform?.() === 'android';
}

/** Local and preview hosts (Cloudflare Pages previews sit behind Access). Everything else counts as public. */
export function isPreviewHost(hostname) {
  const h = normHost(hostname);
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h.endsWith('.pages.dev');
}

/** True when the Klassiek pages may show: on previews and in the Android app always, elsewhere only once klassiekPublic is true. */
export function klassiekOpen(cfg, hostname) {
  return cfg.platform?.klassiekPublic === true || isPreviewHost(hostname) || isNativeApp();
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
  return new Intl.DateTimeFormat('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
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
// The Android app is always "store" (unless `unlock.app` is "off"): the Google Play in-app product
// (billing-native.js), plus a code the player already has, checked offline as on the site. Never the
// stub, never the site's payment link (Google Play's Payments policy, docs/how-to/android.md).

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
export async function loadUnlock(cfg, hostname) {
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
    return { owned: true };
  }
  if (r.reason !== 'unsupported') write('unlock', undefined);
  return { owned: storeOwned, reason: r.reason };
}

export function isUnlocked(cfg, hostname) {
  const mode = unlockMode(cfg, hostname);
  if (mode === 'stub') return read('unlock', null)?.kind === 'preview';
  if (mode === 'code') return codeOwned;
  if (mode === 'store') return codeOwned || storeOwned;
  return false;
}

/** What keeps the full version open: 'code', 'store' or null (the stub's preview flag counts as null). */
export function unlockSource(cfg, hostname) {
  const mode = unlockMode(cfg, hostname);
  if (takesCode(mode) && codeOwned) return 'code';
  if (mode === 'store' && storeOwned) return 'store';
  return null;
}

/**
 * A code that was typed, pasted or opened from a link. Resolves the verifyCode result, plus
 * `already: true` when this device was open already (its own code or purchase stays) and reason
 * 'storage' when the browser will not keep it. Code and store mode only ('off' otherwise).
 */
export async function redeemCode(cfg, hostname, input) {
  if (!takesCode(unlockMode(cfg, hostname))) return { ok: false, reason: 'off' };
  const r = await verifyCode(input, codeOptions(hostname));
  if (!r.ok) return r;
  if (codeOwned || storeOwned) return { ok: true, already: true };
  if (!write('unlock', { kind: 'code', code: r.code, at: new Date().toISOString().slice(0, 10) })) return { ok: false, reason: 'storage' };
  codeOwned = true;
  return { ok: true };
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
  adapter.onOwnedChange(setStoreOwned);
  const r = await adapter.start().catch(() => ({ ok: false, reason: 'error' }));
  // no store (offline, a profile without Google Play): the kept answer stays as it is
  if (r.ok) setStoreOwned(r.owned);
  return r;
}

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
