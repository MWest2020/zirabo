// The puzzle home (/puzzels/): one big tile per puzzle, like Bazibo's home. A tap on a tile plays at
// once (a new puzzle, or the new one left unfinished); the small "Dagpuzzel" on it opens today's
// puzzle. No state lines on the tiles. Instellingen (theme, the full version, privacy) sit behind the
// gear: /puzzels/instellingen/ (settings.js).
import { klassiekOpen, registerOffline } from './platform.js';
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
  registerOffline();
  // the code from the buyer's mail (#unlock=) may land here: say what it did
  const linked = await startUnlock(cfg, host);
  watchUnlockLink({ cfg, host }, () => {});
  if (linked) showLinkResult({ cfg, host }, linked, () => {});
  $('app').dataset.ready = 'true';
}

boot();
