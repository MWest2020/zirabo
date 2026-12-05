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
