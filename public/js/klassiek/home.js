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
}
