// The home's layout (/puzzels/, hub.js): which tiles and sections show here. Separate from hub.js so
// the unit tests can run it on a stand-in page.
import { flagOn } from './platform.js';
import { gameInLang, lang } from './lang.js';

/**
 * Shows the tiles whose flag (data-flag) is on here and whose game plays in the page's language `l`
 * (lang.js GAME_LANGS: a game of words waits for its word lists), hides a section without an open
 * tile, and picks sections or one grid (flag home-secties). `root` is the home's #app element.
 */
export function layoutHome(root, cfg, host, l = lang()) {
  for (const tile of root.querySelectorAll('.z-tile[data-flag]')) tile.hidden = !flagOn(cfg, tile.dataset.flag, host);
  for (const tile of root.querySelectorAll('.z-tile[data-game]')) if (!gameInLang(tile.dataset.game, l)) tile.hidden = true;
  for (const sec of root.querySelectorAll('.z-section')) sec.hidden = !sec.querySelector('.z-tile:not([hidden])');
  root.toggleAttribute('data-flat', !flagOn(cfg, 'home-secties', host));
}

/**
 * KISS step 2 (flag 'kiss'; Mark, 17 Dec 2026: "Dagpuzzel mag ook weg"): no "Dagpuzzel" badge, a tap
 * on a tile just plays. Honeybomb's puzzle of the day is the game itself: its tile opens today's
 * puzzle (a new one follows from its result card).
 */
export function simplifyTiles(root) {
  for (const badge of root.querySelectorAll('.z-daily')) badge.remove();
  const hb = root.querySelector('#tileHoneybomb');
  if (hb) hb.setAttribute('href', '/honeybomb/?lang=nl');
}
