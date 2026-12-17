// The home's layout (/puzzels/, hub.js): which tiles and sections show here. Separate from hub.js so
// the unit tests can run it on a stand-in page.
import { flagOn } from './platform.js';

/**
 * Shows the tiles whose flag (data-flag) is on here, hides a section without an open tile, and
 * picks sections or one grid (flag home-secties). `root` is the home's #app element.
 */
export function layoutHome(root, cfg, host) {
  for (const tile of root.querySelectorAll('.z-tile[data-flag]')) tile.hidden = !flagOn(cfg, tile.dataset.flag, host);
  for (const sec of root.querySelectorAll('.z-section')) sec.hidden = !sec.querySelector('.z-tile:not([hidden])');
  root.toggleAttribute('data-flat', !flagOn(cfg, 'home-secties', host));
  // two a row on a phone: a section's odd last tile stands in the middle (klassiek.css .z-alone)
  for (const sec of root.querySelectorAll('.z-tiles')) {
    const tiles = [...sec.querySelectorAll('.z-tile')];
    const alone = aloneTile(tiles);
    for (const tile of tiles) tile.classList.toggle('z-alone', tile === alone);
  }
}

/** The tile that would stand alone on the last row of two: the last open one of an odd count, else null. */
export function aloneTile(tiles) {
  const open = tiles.filter((t) => !t.hidden);
  return open.length % 2 === 1 ? open.at(-1) : null;
}

/**
 * KISS step 2 (flag 'kiss'; Mark, 17 Dec 2026: "Dagpuzzel mag ook weg"): no "Dagpuzzel" badge, a tap
 * on a tile just plays. Honeybomb's puzzle of the day is the game itself: its tile opens today's
 * puzzle (a new one follows from its result card).
 */
export function simplifyTiles(root) {
  for (const badge of root.querySelectorAll('.z-daily')) badge.remove();
  const hb = root.querySelector('#tileHoneybomb');
  if (hb) hb.setAttribute('href', '/?lang=nl');
}
