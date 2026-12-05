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

export function loadStats(lang) {
  return read(`stats:${lang}`, { history: {}, streak: 0, maxStreak: 0, lastN: 0 });
}

/** Pure: the stats after playing puzzle `n` with `entry`. Replaying the same `n` changes nothing. */
export function withPlay(stats, n, entry) {
  if (stats.history[n]) return stats;
  const streak = stats.lastN === n - 1 ? stats.streak + 1 : 1;
  return {
    history: { ...stats.history, [n]: entry },
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    lastN: Math.max(stats.lastN, n),
  };
}

/** Current streak as seen on day `n`: broken when yesterday was not played. */
export function currentStreak(stats, n) {
  return stats.lastN >= n - 1 ? stats.streak : 0;
}

export function recordPlay(lang, n, entry) {
  const next = withPlay(loadStats(lang), n, entry);
  write(`stats:${lang}`, next);
  return next;
}

export function loadPref(name, fallback = null) {
  return read(`pref:${name}`, fallback);
}

export function savePref(name, value) {
  return write(`pref:${name}`, value);
}
