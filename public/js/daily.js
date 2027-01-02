// Daily puzzle selection: deterministic by the calendar date in the configured time zone
// (Europe/Amsterdam). Puzzle #1 is the launch date; the number grows by one per day.

const DAY_MS = 86400000;

/** 'YYYY-MM-DD' for instant `ms` in `timeZone`. */
export function zonedDate(ms, timeZone) {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date(ms));
}

function dayIndex(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

/** Puzzle number for a calendar date: launch day is 1. Before launch it is clamped to 1. */
export function puzzleNumberForDate(dateStr, launchDate) {
  return Math.max(1, dayIndex(dateStr) - dayIndex(launchDate) + 1);
}

export function puzzleNumber(ms, daily) {
  return puzzleNumberForDate(zonedDate(ms, daily.timeZone), daily.launchDate);
}

/** Index into the backlog: past the end the backlog repeats (regenerate before that happens). */
export function backlogIndex(n, count) {
  return (n - 1) % count;
}

/** Milliseconds until the date changes in `timeZone` (handles DST days). */
/**
 * A backlog index for Honeybomb's Vrij spel (a random puzzle, as often as you like): never today's
 * (`todayIndex`), none of `seen` (the last ones played) while others are left. `rand` in [0, 1).
 */
export function practiceIndex(count, todayIndex, seen = [], rand = Math.random) {
  const skip = new Set([todayIndex, ...seen]);
  let pool = [];
  for (let i = 0; i < count; i++) if (!skip.has(i)) pool.push(i);
  if (!pool.length) pool = [...Array(count).keys()].filter((i) => i !== todayIndex);
  if (!pool.length) return 0;
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

export function msUntilNextPuzzle(ms, timeZone) {
  const today = zonedDate(ms, timeZone);
  let lo = ms;
  let hi = ms + 26 * 3600000;
  // Binary search to the second for the first instant with a different date.
  while (hi - lo > 1000) {
    const mid = Math.floor((lo + hi) / 2);
    if (zonedDate(mid, timeZone) === today) lo = mid;
    else hi = mid;
  }
  return Math.max(0, hi - ms);
}

export function formatCountdown(ms) {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

/**
 * A backlog with its replacements (flag en-neutraal; public/puzzles/<lang>-<level>-neutral.json): every puzzle
 * from `overlay.from` on that hid a US-only or UK-only word is the replacement with its number; every other
 * puzzle, and every day before `from`, stays as it is. `avoid`: the indices a new puzzle (Vrij spel) skips, the
 * puzzles before `from` that hide such a word (`overlay.regional`).
 */
export function withNeutral(data, overlay) {
  if (!overlay || !Array.isArray(overlay.puzzles) || !Number.isInteger(overlay.from)) return { ...data, avoid: [] };
  const by = new Map(overlay.puzzles.filter((p) => Number.isInteger(p?.n) && p.n >= overlay.from).map((p) => [p.n, p]));
  const puzzles = data.puzzles.map((p) => by.get(p.n) ?? p);
  const avoid = (Array.isArray(overlay.regional) ? overlay.regional : []).map((n) => n - 1).filter((i) => i >= 0 && i < puzzles.length);
  return { ...data, puzzles, avoid };
}
