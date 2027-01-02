// The puzzle home (/puzzels/): one big tile per puzzle, like Bazibo's home. A tap on a tile plays at
// once (a new puzzle, or the new one left unfinished); the small "Dagpuzzel" on it opens today's
// puzzle. With KISS (flag 'kiss') there is no "Dagpuzzel": a tap just plays, and Honeybomb's tile
// opens today's honeycomb (home.js simplifyTiles). No state lines on the tiles. Instellingen (theme,
// the full version, privacy) sit behind the gear: /puzzels/instellingen/ (settings.js).
//
// The tiles stand in sections (Mark, 16 Dec 2026: "Aparte secties"): Woorden, Logica, Bordspellen.
// A game that is still behind a flag (`platform.flags`, its tile carries data-flag and starts
// hidden) shows only where its flag is on; a section without an open tile is not shown at all.
// With the flag home-secties off the tiles stand in one grid, as before.
import { klassiekOpen, registerOffline, flagOn } from './platform.js';
import { layoutHome, simplifyTiles } from './home.js';
import { $, loadJson, startUnlock, watchUnlockLink, showLinkResult, kissOn, markKiss } from './shell.js';
import { startLang, lang, LANGS } from './lang.js';

async function boot() {
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    startLang(false);
    return; // the tiles are plain links: they still work
  }
  const host = location.hostname;
  await startLang(flagOn(cfg, 'taal-en', host), { more: flagOn(cfg, 'taal-defres', host), uk: flagOn(cfg, 'taal-uk', host) });
  if (!klassiekOpen(cfg, host)) {
    location.replace('/honeybomb/');
    return;
  }
  layoutHome($('app'), cfg, host);
  if (kissOn(cfg, host)) {
    simplifyTiles($('app'));
    markKiss();
    $('gear').dataset.tip = 'Instellingen';
  }
  // Honeybomb opens in the platform's language (it speaks Dutch and English)
  for (const a of document.querySelectorAll('a[href^="/honeybomb/?lang="]')) a.href = a.getAttribute('href').replace(/lang=nl/, `lang=${LANGS.includes(lang()) ? lang() : 'en'}`);
  registerOffline();
  // the code from the buyer's mail (#unlock=) may land here: say what it did
  const linked = await startUnlock(cfg, host);
  watchUnlockLink({ cfg, host }, () => {});
  if (linked) showLinkResult({ cfg, host }, linked, () => {});
  $('app').dataset.ready = 'true';
}

boot();
