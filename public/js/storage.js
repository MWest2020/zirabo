// Streak and history, stored only on this device. Storage can be blocked (private mode,
// third-party iframes in Safari): then everything still works, just without a streak.

const PREFIX = 'honeybomb:v1:';

export function storageAvailable() {
  try {
    const k = `${PREFIX}probe`;
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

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
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const emptyStats = () => ({ history: {}, streak: 0, maxStreak: 0, lastN: 0 });

// Stats per language: history[n] = { <level>: entry } (one play per level per day) and one
// streak for the language. A day counts for the streak when any level was played, so trying
// another level never breaks it. The key changed with the levels ("stats2"): plays stored
// before (one puzzle per day, since regenerated) are left alone and not shown.
const statsKey = (lang) => `stats2:${lang}`;

/** Stored stats, or empty ones when nothing (or something malformed) is stored. */
export function loadStats(lang) {
  return validStats(read(statsKey(lang), null)) ?? emptyStats();
}

export function validStats(v) {
  const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  if (!isObj(v) || !isObj(v.history)) return null;
  if (![v.streak, v.maxStreak, v.lastN].every(Number.isFinite)) return null;
  if (!Object.values(v.history).every(isObj)) return null;
  return v;
}

/** The stored result of puzzle `n` at `level`, or undefined. */
export function playedEntry(stats, n, level) {
  const day = stats.history[n];
  return day && Object.hasOwn(day, level) ? day[level] : undefined;
}

/**
 * Pure: the stats after playing puzzle `n` at `level` with `entry`. Replaying the same `n` and
 * level changes nothing; a second level on the same day adds the entry but not to the streak.
 */
export function withPlay(stats, n, level, entry) {
  if (playedEntry(stats, n, level)) return stats;
  const day = stats.history[n];
  const history = { ...stats.history, [n]: { ...day, [level]: entry } };
  if (day) return { ...stats, history };
  const streak = stats.lastN === n - 1 ? stats.streak + 1 : 1;
  return {
    history,
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    lastN: Math.max(stats.lastN, n),
  };
}

/** Current streak as seen on day `n`: broken when yesterday was not played. */
export function currentStreak(stats, n) {
  return stats.lastN >= n - 1 ? stats.streak : 0;
}

export function recordPlay(lang, n, level, entry) {
  const next = withPlay(loadStats(lang), n, level, entry);
  write(statsKey(lang), next);
  return next;
}

export function loadPref(name, fallback = null) {
  return read(`pref:${name}`, fallback);
}

export function savePref(name, value) {
  return write(`pref:${name}`, value);
}
