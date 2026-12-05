// Result encoding for share links and the text tile. A result holds only counts, an average
// time and one status per word: never a word or a letter of the solution.
//
//   s = <found>-<total>-<avg tenths of a second>-<statuses>
//   statuses: one character per word, in the order found, missed words last:
//     g = found fast, y = found slower, x = missed
//   example: 6-8-38-ggygggxx  ->  6/8, 3.8 s average

export const STATUS_EMOJI = { g: '🟩', y: '🟨', x: '⬛' };
// The share image has room for 8 squares; puzzle.wordsPerPuzzle may not go above this
// (tests/unit/share.test.mjs checks the config against it).
export const MAX_WORDS = 8;
const MAX_AVG_TENTHS = 999;

export function encodeResult({ found, total, avgMs, statuses }) {
  const avg = Math.min(MAX_AVG_TENTHS, Math.round((avgMs || 0) / 100));
  return `${found}-${total}-${avg}-${statuses}`;
}

/** Parses and checks `s`; returns null for anything malformed or inconsistent. */
export function decodeResult(s) {
  if (typeof s !== 'string' || s.length > 40) return null;
  const m = /^(\d{1,2})-(\d{1,2})-(\d{1,3})-([gyx]{1,8})$/.exec(s);
  if (!m) return null;
  const found = Number(m[1]);
  const total = Number(m[2]);
  const avgTenths = Number(m[3]);
  const statuses = m[4];
  if (total < 1 || total > MAX_WORDS || found > total) return null;
  if (statuses.length !== total) return null;
  const foundInStatuses = [...statuses].filter((c) => c !== 'x').length;
  if (foundInStatuses !== found) return null;
  // Found words come first, then the missed ones.
  if (!/^[gy]*x*$/.test(statuses)) return null;
  if (found === 0 && avgTenths !== 0) return null;
  return { found, total, avgMs: avgTenths * 100, avgTenths, statuses };
}

export function formatAvg(avgMs) {
  return `${(Math.round(avgMs / 100) / 10).toFixed(1)}s`;
}

export function emojiRow(statuses) {
  return [...statuses].map((c) => STATUS_EMOJI[c]).join('');
}

export function shareUrl(origin, n, result, lang) {
  const url = new URL(`/r/${n}`, origin);
  url.searchParams.set('s', encodeResult(result));
  if (lang && lang !== 'en') url.searchParams.set('l', lang);
  return url.toString();
}

/** The text tile, e.g. "💣 Honeybomb #123 · 6/8 · 3.8s avg\n🟩🟩🟨🟩🟩🟩⬛⬛". */
export function shareText(n, result, lang) {
  const label = lang && lang !== 'en' ? `Honeybomb ${lang.toUpperCase()}` : 'Honeybomb';
  const avg = result.found ? ` · ${formatAvg(result.avgMs)} avg` : '';
  return `💣 ${label} #${n} · ${result.found}/${result.total}${avg}\n${emojiRow(result.statuses)}`;
}
