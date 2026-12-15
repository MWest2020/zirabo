// The puzzle platform around Honeybomb: the "Klassiek" section (woordzoeker, sudoku, later the
// kruiswoordraadsel), the puzzle of the day per game, local progress and the full-version unlock.
//
// Free: today's puzzle of every game at every level. The full version (€1 once) adds the archive
// (the puzzles of earlier days) and endless new puzzles. Nothing leaves the device: progress
// and the unlock (a preview flag or the kept code) live in localStorage only.

import { zonedDate } from '../daily.js';
import { verifyCode, UNLOCK_PUBLIC_KEY } from './unlock-code.js';
import { REVOKED } from './revoked.js';

const PREFIX = 'honeybomb:v1:klassiek:';
const DAY_MS = 86400000;

// ---------- the gate: Klassiek stays private until Mark says live ----------

const normHost = (h) => String(h ?? '').toLowerCase().replace(/\.$/, '');

/** Local and preview hosts (Cloudflare Pages previews sit behind Access). Everything else counts as public. */
export function isPreviewHost(hostname) {
  const h = normHost(hostname);
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h.endsWith('.pages.dev');
}

/** True when the Klassiek pages may show: on previews always, elsewhere only once klassiekPublic is true. */
export function klassiekOpen(cfg, hostname) {
  return cfg.platform?.klassiekPublic === true || isPreviewHost(hostname);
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

/** Archive and extra puzzles need the full version; today's puzzle never does. */
export const needsUnlock = (pick) => pick.kind !== 'daily';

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

export function unlockMode(cfg, hostname) {
  const unlock = cfg.platform?.unlock ?? {};
  const mode = unlock.mode ?? 'off';
  // Allowlists: any other domain is "off" unless the config says otherwise for the code.
  if (mode === 'stub' && isPreviewHost(hostname)) return 'stub';
  if (mode === 'code' && (isPreviewHost(hostname) || unlock.codePublic === true)) return 'code';
  return 'off';
}

/** Localhost only (never a preview or public host): the e2e tests sign codes with a key of their own. */
const isLocalHost = (hostname) => ['localhost', '127.0.0.1', '[::1]', '::1'].includes(normHost(hostname));

function codeOptions(hostname) {
  const w = typeof window === 'undefined' ? {} : window;
  const testKey = isLocalHost(hostname) && typeof w.__hbUnlockTestKey === 'string' ? w.__hbUnlockTestKey : null;
  const testRevoked = isLocalHost(hostname) && Array.isArray(w.__hbUnlockTestRevoked) ? w.__hbUnlockTestRevoked : [];
  return { publicKey: testKey ?? UNLOCK_PUBLIC_KEY, revoked: [...REVOKED, ...testRevoked] };
}

/** Whether the kept code checked out at this page's start (loadUnlock); code mode only. */
let codeOwned = false;

/**
 * At every page start, before anything asks isUnlocked: the kept code is checked offline again.
 * A code that no longer verifies (tampered, revoked, another key) is removed and opens nothing;
 * one that this browser cannot check ('unsupported') is kept for a newer browser.
 * Resolves { owned, reason }.
 */
export async function loadUnlock(cfg, hostname) {
  codeOwned = false;
  if (unlockMode(cfg, hostname) !== 'code') return { owned: false };
  const kept = read('unlock', null);
  if (kept?.kind !== 'code' || typeof kept.code !== 'string') return { owned: false };
  const r = await verifyCode(kept.code, codeOptions(hostname));
  if (r.ok) {
    codeOwned = true;
    return { owned: true };
  }
  if (r.reason !== 'unsupported') write('unlock', undefined);
  return { owned: false, reason: r.reason };
}

export function isUnlocked(cfg, hostname) {
  const mode = unlockMode(cfg, hostname);
  if (mode === 'stub') return read('unlock', null)?.kind === 'preview';
  if (mode === 'code') return codeOwned;
  return false;
}

/**
 * A code that was typed, pasted or opened from a link. Resolves the verifyCode result, plus
 * `already: true` when this device was open already (its own code stays) and reason 'storage' when
 * the browser will not keep it. Code mode only ('off' otherwise).
 */
export async function redeemCode(cfg, hostname, input) {
  if (unlockMode(cfg, hostname) !== 'code') return { ok: false, reason: 'off' };
  const r = await verifyCode(input, codeOptions(hostname));
  if (!r.ok) return r;
  if (codeOwned) return { ok: true, already: true };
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

// ---------- offline ----------

/** Registers the service worker (network first, cache as fallback). Silently skipped when blocked. */
export function registerOffline() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
}
