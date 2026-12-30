// Shared by Schijn, Patroonraam, Draaiblok, Lichtspoor and Reeksen (flags schijn, patroonraam, draaiblok,
// lichtspoor, reeksen; Mark, mails 29 Dec 2026):
// calm puzzles without a clock unless the player wants one, motion only where reduced motion allows it, and a
// tally kept on this device only, and only when the player turns it on (Mark, mail 29 Dec 2026 13:06 CET:
// "Progress bijhouden optioneel"). Nothing here is sent anywhere; the words speak of the puzzle and the player's
// own play, never of a score for the brain (no IQ, no brain age, no comparison with others).
import { loadPref, savePref } from './platform.js';
import { msg } from './lang.js';

/** True when the player asked the system for less motion: reveals jump to their end. */
export const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

/**
 * The optional clock: off by default (the timer stays hidden and the end line names no time). The button
 * `btn` (aria-pressed) turns it on or off for this game on this device; `onChange(on)` is called at once and
 * on every change. Returns { on() }.
 */
export function clockSwitch(game, btn, timer, onChange = () => {}) {
  const key = `klok:${game}`;
  let on = loadPref(key, false) === true;
  const apply = () => {
    if (timer) timer.hidden = !on;
    if (btn) {
      // the name stays "Klok" for a screen reader (aria-pressed says on or off); the popover says it in words
      btn.setAttribute('aria-pressed', String(on));
      if (btn.dataset.tip !== undefined) btn.dataset.tip = on ? msg('Klok aan') : msg('Klok uit');
    }
    onChange(on);
  };
  btn?.addEventListener('click', () => {
    on = !on;
    savePref(key, on);
    apply();
  });
  apply();
  return { on: () => on };
}

// ---------- keeping progress: optional, off by default, one switch for all five games ----------

const PROGRESS = 'kijken:voortgang';
/** Groei's per-day history (groei.js, flag 'groei'), kept under the same switch. */
export const GROEI_KEY = 'groei:dagen';
/** The keys this device keeps progress under (the tallies, Lichtspoor's longest sequences, Schijn's settings and Groei's days); cleared when it is turned off. */
const PROGRESS_KEYS = ['tally:schijn', 'tally:patroonraam', 'tally:draaiblok', 'tally:tegelberg', 'tally:inlegwerk', 'tally:reeksen', 'span:lichtspoor', 'schijn:schuif:makkelijk', 'schijn:schuif:normaal', 'schijn:schuif:moeilijk', GROEI_KEY];

/** True when the player chose to keep progress on this device (off by default). */
export const progressOn = () => loadPref(PROGRESS, false) === true;

/** Forgets every kept tally, setting and Groei day of the games on this device (Voortgang itself stays as it is). */
export function clearProgress() {
  for (const k of PROGRESS_KEYS) savePref(k, undefined); // undefined removes the key
}

/** True when Groei (groei.js) holds kept days on this device; never with the flag 'groei' off, which writes none. */
function keptDays() {
  const h = loadPref(GROEI_KEY, null);
  return !!h && typeof h === 'object' && Object.keys(h).length > 0;
}

/** Keeps progress on this device, or stops and forgets it at once (the game's switch and Instellingen › Voortgang). */
export function setProgress(on) {
  savePref(PROGRESS, on === true);
  if (on !== true) clearProgress();
}

/**
 * The switch "Voortgang bijhouden" (a button with aria-pressed): off by default; on keeps the tally and Schijn's
 * last settings on this device only; turning it off forgets them at once. `onChange(on)` is called at once and on
 * every change.
 */
export function progressSwitch(btn, onChange = () => {}) {
  const apply = () => {
    const on = progressOn();
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      if (btn.dataset.tip !== undefined) btn.dataset.tip = on ? msg('Voortgang aan (alleen op dit toestel)') : msg('Voortgang uit');
    }
    onChange(on);
  };
  btn?.addEventListener('click', () => {
    const on = !progressOn();
    // Groei's kept days (flag 'groei') may be a year of play: turning off here asks once more, as in Instellingen
    if (!on && keptDays() && !globalThis.confirm?.(msg('Voortgang uitzetten wist alles wat bewaard is, ook je groei. Dit kan niet terug.'))) return;
    setProgress(on);
    apply();
  });
  apply();
  return { on: progressOn };
}

/**
 * The tally of one game on this device, per level: { right, all, best } (best: the longest run of right
 * answers). `add(level, right)` counts one answer and returns the new tally. Only while the player keeps progress
 * (progressOn): otherwise nothing is stored, `add` returns null and `of` returns zeros.
 */
export function tally(game) {
  const key = `tally:${game}`;
  const all = () => {
    const t = loadPref(key, {});
    return t && typeof t === 'object' ? t : {};
  };
  const of = (level) => {
    const t = all()[level];
    return { right: Number(t?.right) || 0, all: Number(t?.all) || 0, run: Number(t?.run) || 0, best: Number(t?.best) || 0 };
  };
  return {
    of,
    add(level, right) {
      if (!progressOn()) return null;
      const t = of(level);
      t.all += 1;
      if (right) { t.right += 1; t.run += 1; } else t.run = 0;
      t.best = Math.max(t.best, t.run);
      savePref(key, { ...all(), [level]: t });
      return t;
    },
    clear() { savePref(key, {}); },
  };
}
