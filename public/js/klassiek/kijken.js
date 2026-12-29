// Shared by Schijn, Patroonraam and Draaiblok (flags schijn, patroonraam, draaiblok; Mark, mail 29 Dec 2026):
// calm puzzles without a clock unless the player wants one, motion only where reduced motion allows it, and a
// tally kept on this device only. Nothing here is sent anywhere; the words speak of the puzzle and the player's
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

/**
 * The tally of one game on this device, per level: { right, all, best } (best: the longest run of right
 * answers). `add(level, right)` counts one answer and returns the new tally.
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
