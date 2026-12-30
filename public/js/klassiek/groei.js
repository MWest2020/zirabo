// Groei (flag 'groei', issue #130; Mark, mail 29 Dec 2026: "what I REALLY like is the reference"): the player's own
// course per game over time, only when the player keeps Voortgang (kijken.js) and only on this device. Per game,
// level and calendar day one compact row: answers, right answers, answers with the clock on, their time, and the
// longest trail (Lichtspoor). Nothing is sent anywhere. No score for a brain, no norm, no comparison with anyone:
// the view (groei-app.js) shows only the player's own days, one after the other.
//
// The flag decides two things: whether the games write these rows (useGroei, set by shell.js startPage) and whether
// the view and its card in Instellingen show. With the flag off nothing here stores anything.
import { loadPref, savePref, isDate } from './platform.js';
import { progressOn, GROEI_KEY } from './kijken.js';

export const GROEI_FLAG = 'groei';
/** The most days kept per game and level (the oldest go first): a year and a bit, a few kB at most. */
export const MAX_DAYS = 400;
/**
 * One round counts three hours at most: the games' clocks already rest while the page is hidden, so this only keeps a
 * clock left running in view (a laptop left open overnight) from turning a day into nonsense; a long Logigram 5 × 5 or
 * Mahjong Moeilijk still counts as long as it took.
 */
export const MAX_ROUND_MS = 3 * 3600 * 1000;
/** The play days a chart shows. */
export const SHOWN_DAYS = 30;

let on = false;
/** Turns the writing of Groei's rows on or off for this page (shell.js: the flag 'groei'). */
export function useGroei(value) { on = value === true; }
/** True when this page writes Groei's rows (the flag is on); the player's Voortgang decides as well. */
export const groeiOn = () => on;

// ---------- the games and their areas (the home's sections) ----------

const LEVELS3 = ['makkelijk', 'normaal', 'moeilijk'];

/**
 * Every game Groei follows, by the kind of course it has:
 *   answer  right or not, one answer at a time (the chart: the share right per day);
 *   solve   a whole puzzle, done with or without help (the chart: the share done without help);
 *   span    Lichtspoor's longest trail per day, per order (vooruit, achteruit).
 * `levels` is the game's own order; Lichtspoor's backwards rounds are levels of their own ('makkelijk:achteruit').
 */
export const GAMES = Object.freeze({
  schijn: { kind: 'answer', levels: LEVELS3, token: 'seem' },
  draaiblok: { kind: 'answer', levels: LEVELS3, token: 'spin' },
  patroonraam: { kind: 'answer', levels: LEVELS3, token: 'matrix' },
  reeksen: { kind: 'answer', levels: LEVELS3, token: 'series' },
  raadsel: { kind: 'answer', levels: LEVELS3, token: 'riddle' },
  logigram: { kind: 'solve', levels: ['3x4', '4x4', '4x5', '5x5'], token: 'logic' },
  lichtspoor: { kind: 'span', levels: [...LEVELS3, ...LEVELS3.map((l) => `${l}:achteruit`)], token: 'trail', max: { makkelijk: 9, normaal: 10, moeilijk: 12 } },
  tegelberg: { kind: 'solve', levels: LEVELS3, token: 'tile' },
  inlegwerk: { kind: 'solve', levels: LEVELS3, token: 'inlay' },
});

/** The areas in the home's order, each with its games in the home's order. */
export const AREAS = Object.freeze([
  { id: 'kijken', games: ['schijn', 'draaiblok'] },
  { id: 'logica', games: ['patroonraam', 'reeksen', 'raadsel', 'logigram'] },
  { id: 'onthouden', games: ['lichtspoor'] },
  { id: 'klassiekers', games: ['tegelberg', 'inlegwerk'] },
]);

// ---------- the rows ----------

/** The device's own calendar day, YYYY-MM-DD (the player's days, wherever the device is). */
export function dayOf(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A real calendar day YYYY-MM-DD. */
const isDay = (d) => typeof d === 'string' && isDate(d);
/** A game Groei follows, and one of its levels (nothing else is ever kept or read, not even `constructor`). */
const known = (game, level) => Object.hasOwn(GAMES, game) && (level === undefined || GAMES[game].levels.includes(level));
const count = (v) => {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? Math.floor(x) : 0;
};

/** One day's row [answers, right, timed answers, their ms, longest trail], cleaned; null when it holds nothing. */
export function cleanRow(row) {
  if (!Array.isArray(row)) return null;
  const n = count(row[0]);
  const r = Math.min(count(row[1]), n);
  const tn = count(row[2]);
  const tms = tn ? Math.min(count(row[3]), tn * MAX_ROUND_MS) : 0;
  const best = count(row[4]);
  if (!n && !tn && !best) return null;
  return [n, r, tn, tms, best];
}

/** A kept history { game: { level: { day: row } } }, cleaned of anything this code did not write. */
export function cleanHistory(h) {
  const out = {};
  if (!h || typeof h !== 'object' || Array.isArray(h)) return out;
  for (const [game, levels] of Object.entries(h)) {
    if (!known(game) || !levels || typeof levels !== 'object' || Array.isArray(levels)) continue;
    for (const [level, days] of Object.entries(levels)) {
      if (!known(game, level) || !days || typeof days !== 'object' || Array.isArray(days)) continue;
      for (const [day, row] of Object.entries(days)) {
        const clean = isDay(day) ? cleanRow(row) : null;
        if (!clean) continue;
        ((out[game] ??= {})[level] ??= {})[day] = clean;
      }
    }
  }
  return out;
}

/**
 * The history with one round added to `day` (a new object; `h` is left alone):
 *   n      answers in the round, r of them right;
 *   timed  answers played with the clock on, ms their time together (one round counts MAX_ROUND_MS at most);
 *   best   Lichtspoor's longest trail in the round (the day keeps its longest).
 * The oldest days of that game and level go once there are more than MAX_DAYS.
 */
export function addRound(h, game, level, day, { n = 0, r = 0, timed = 0, ms = 0, best = 0 } = {}) {
  if (!known(game, level) || !isDay(day)) return h;
  const answers = count(n);
  const right = Math.min(count(r), answers);
  const tn = Number.isFinite(Number(ms)) && Number(ms) >= 0 ? count(timed) : 0;
  const tms = tn ? Math.min(Math.round(Number(ms)), MAX_ROUND_MS) : 0;
  const longest = count(best);
  if (!answers && !tn && !longest) return h;
  const days = { ...(h?.[game]?.[level] ?? {}) };
  const row = [...(days[day] ?? [0, 0, 0, 0, 0])];
  row[0] += answers;
  row[1] += right;
  row[2] += tn;
  row[3] += tms;
  row[4] = Math.max(row[4], longest);
  days[day] = row;
  const keys = Object.keys(days).sort();
  for (const old of keys.slice(0, Math.max(0, keys.length - MAX_DAYS))) delete days[old];
  return { ...h, [game]: { ...(h?.[game] ?? {}), [level]: days } };
}

/** This device's history, cleaned. */
export const readHistory = () => cleanHistory(loadPref(GROEI_KEY, {}));

/**
 * Adds one round of `game` at `level` to today's row, only when the flag is on and the player keeps Voortgang;
 * otherwise stores nothing and returns null.
 */
export function record(game, level, round, now = new Date()) {
  if (!on || !progressOn()) return null;
  const next = addRound(readHistory(), game, level, dayOf(now), round);
  savePref(GROEI_KEY, next);
  return next;
}

/** Forgets Groei's days on this device. */
export function clearGroei() { savePref(GROEI_KEY, undefined); }

// ---------- what the view shows ----------

/**
 * The last `last` play days of a game at a level, oldest first: { day, n, r, share (r / n, null without answers),
 * tn, msPer (ms per timed answer, null without), best }.
 */
export function course(h, game, level, last = SHOWN_DAYS) {
  const days = h?.[game]?.[level] ?? {};
  return Object.keys(days).sort().slice(-last).map((day) => {
    const [n, r, tn, tms, best] = days[day];
    return { day, n, r, share: n ? r / n : null, tn, msPer: tn ? tms / tn : null, best };
  });
}

/** The levels of a game with at least one kept day, in the game's order: { level, answers, days, lastDay }. */
export function levelsPlayed(h, game) {
  const order = GAMES[game]?.levels ?? [];
  const all = h?.[game] ?? {};
  return order.filter((l) => all[l] && Object.keys(all[l]).length).map((level) => {
    const days = Object.keys(all[level]).sort();
    return { level, answers: days.reduce((s, d) => s + all[level][d][0], 0), days: days.length, lastDay: days[days.length - 1] };
  });
}

/** The level played last (the latest day; on the same day the later level in the game's order). */
export function lastLevel(h, game) {
  let pick = null;
  for (const l of levelsPlayed(h, game)) if (!pick || l.lastDay >= pick.lastDay) pick = l;
  return pick?.level ?? null;
}

/** True when a game has any kept day. */
export const hasDays = (h, game) => levelsPlayed(h, game).length > 0;
