// The puzzle home (/puzzels/): one big tile per puzzle, like Bazibo's home. A tap on a tile plays at
// once (a new puzzle, or the new one left unfinished); the small "Dagpuzzel" on it opens today's
// puzzle. No state lines on the tiles. Instellingen (theme, the full version, privacy) sit behind the
// gear: /puzzels/instellingen/ (settings.js).
//
// The tiles stand in sections (Mark, 16 Dec 2026: "Aparte secties"): Woorden, Logica, Bordspellen.
// A game that is still behind a flag (`platform.flags`, its tile carries data-flag and starts
// hidden) shows only where its flag is on; a section without an open tile is not shown at all.
// With the flag home-secties off the tiles stand in one grid, as before.
import { klassiekOpen, registerOffline, flagOn } from './platform.js';
import { $, loadJson, startUnlock, watchUnlockLink, showLinkResult } from './shell.js';

async function boot() {
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    return; // the tiles are plain links: they still work
  }
  const host = location.hostname;
  if (!klassiekOpen(cfg, host)) {
    location.replace('/');
    return;
  }
  layoutHome($('app'), cfg, host);
  registerOffline();
  // the code from the buyer's mail (#unlock=) may land here: say what it did
  const linked = await startUnlock(cfg, host);
  watchUnlockLink({ cfg, host }, () => {});
  if (linked) showLinkResult({ cfg, host }, linked, () => {});
  $('app').dataset.ready = 'true';
}

/** Shows the tiles whose flag is on here, hides empty sections, and picks sections or one grid. */
export function layoutHome(root, cfg, host) {
  for (const tile of root.querySelectorAll('.z-tile[data-flag]')) tile.hidden = !flagOn(cfg, tile.dataset.flag, host);
  for (const sec of root.querySelectorAll('.z-section')) sec.hidden = !sec.querySelector('.z-tile:not([hidden])');
  root.toggleAttribute('data-flat', !flagOn(cfg, 'home-secties', host));
}

boot();
