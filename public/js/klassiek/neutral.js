// English for the US and the UK (flag 'en-neutraal', 2 Jan 2027): words that read the same in both countries.
// Woordzoeker and Kruiswoord have their own neutral English lists; Honeybomb, Woordraden and Groeiwoord leave out
// the words of data/en/regional.txt (a US or UK spelling, or a word one country does not use) as a hidden word,
// answer or rung. Both spellings still count as a guess. Days before `daily.enNeutralFrom` never change.
import { flagOn } from './platform.js';

export const NEUTRAL_FLAG = 'en-neutraal';

/** Whether the flag is on here (the page's config and host). */
export const neutralOn = (cfg, host) => flagOn(cfg, NEUTRAL_FLAG, host);

/**
 * Whether this English puzzle takes the neutral list: the flag on, and a new puzzle (a seed) or a day from
 * `daily.enNeutralFrom` on. A day before it keeps the puzzle it always had.
 */
export function useNeutral(ctx, lang) {
  if (lang !== 'en' || !neutralOn(ctx.cfg, ctx.host)) return false;
  if (ctx.pick.kind === 'extra') return true;
  const from = ctx.cfg.daily?.enNeutralFrom;
  return typeof from === 'string' && typeof ctx.pick.date === 'string' && ctx.pick.date >= from;
}
