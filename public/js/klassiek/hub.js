// The puzzle home (/puzzels/): Honeybomb and the Klassiek section, with today's state per game.
import {
  klassiekOpen, today, doneEntry, loadProgress, formatTime, isUnlocked, unlockMode, previewLock, registerOffline, loadPref,
  unlockSource, storePrice, onUnlockChange, isNativeApp,
} from './platform.js';
import { WS_SIZES, themeForDate } from './wordsearch.js';
import { SUDOKU_LABELS } from './sudoku.js';
import { puzzleNumber } from '../daily.js';
import { loadStats, playedEntry } from '../storage.js';
import { difficultyLabel, DIFFICULTIES } from '../difficulty.js';
import { $, h, loadJson, openUnlock, startUnlock, watchUnlockLink, showLinkResult, openGate, openCodeCard, runStore } from './shell.js';

async function boot() {
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    $('hubStatus').textContent = 'Kon niet laden. Herlaad de pagina.';
    return;
  }
  const host = location.hostname;
  if (!klassiekOpen(cfg, host)) {
    location.replace('/');
    return;
  }
  registerOffline();
  // the app: Google Play's answer (the price, a purchase made elsewhere) redraws the card
  const linked = await startUnlock(cfg, host, { onStore: () => renderFull(cfg, host) });
  onUnlockChange(() => renderFull(cfg, host));
  const date = today(cfg);

  // Honeybomb: which levels were played today (Dutch stats).
  const n = puzzleNumber(Date.now(), cfg.daily);
  const stats = loadStats('nl');
  const played = DIFFICULTIES.filter((l) => playedEntry(stats, n, l)).map((l) => difficultyLabel('nl', l));
  $('hbState').textContent = played.length ? `Vandaag gespeeld: ${played.join(', ')}` : `Puzzel #${n} staat klaar`;

  // Woordzoeker: theme of the day and the state at the remembered size.
  try {
    const { themes } = await loadJson('/klassiek/woordzoeker/thema-nl.json');
    $('wsTheme').textContent = `Thema van vandaag: ${themeForDate(themes, date).title}`;
  } catch { /* offline without cache: the card still links */ }
  $('wsState').textContent = stateLine('woordzoeker', loadPref('level:woordzoeker', 'middel'), date, WS_SIZES, (p) => `${p.found?.length ?? 0} woorden gevonden`);
  $('sdState').textContent = stateLine('sudoku', loadPref('level:sudoku', 'normaal'), date, Object.fromEntries(Object.entries(SUDOKU_LABELS).map(([k, label]) => [k, { label }])), () => 'bezig');

  renderFull(cfg, host);
  const again = () => renderFull(cfg, host);
  watchUnlockLink({ cfg, host }, again);
  if (linked) showLinkResult({ cfg, host }, linked, again);
}

function stateLine(game, level, date, labels, busy) {
  const label = labels[level]?.label ?? '';
  const done = doneEntry(game, level, date);
  if (done) return `${label}: klaar in ${formatTime(done.ms)}`;
  const p = loadProgress(game, level, date);
  if (p) return `${label}: ${busy(p)} · ${formatTime(p.ms ?? 0)}`;
  return `${label}: nog niet gespeeld`;
}

function renderFull(cfg, host) {
  const box = $('full');
  box.textContent = '';
  const mode = unlockMode(cfg, host);
  // the app shows Google Play's price only (none when it has not answered), never the website's
  const price = mode === 'store' || isNativeApp() ? storePrice() : cfg.platform?.unlock?.price ?? '€1';
  const again = () => renderFull(cfg, host);
  if (isUnlocked(cfg, host)) {
    if (mode === 'store' && unlockSource(cfg, host) === 'store') {
      box.append(h('h2', {}, 'Volledige versie'), h('p', {}, 'Alles is open op dit apparaat, gekocht via Google Play.'));
      return;
    }
    if (mode === 'code' || mode === 'store') {
      const forget = h('button', { type: 'button', class: 'kl-btn', id: 'forgetCode' }, 'Code van dit apparaat verwijderen');
      forget.addEventListener('click', () => { previewLock(); again(); });
      box.append(h('h2', {}, 'Volledige versie'),
        h('p', {}, 'Alles is open op dit apparaat, met je code. Dezelfde code opent ook Bazibo.'), forget);
      return;
    }
    const lock = h('button', { type: 'button', class: 'kl-btn' }, 'Preview: weer op slot');
    lock.addEventListener('click', () => { previewLock(); again(); });
    box.append(h('h2', {}, 'Volledige versie'), h('p', {}, 'Alles is open op dit apparaat (preview, zonder betaling).'), lock);
    return;
  }
  const btn = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'fullBtn' }, price ? `Alles open voor ${price}` : 'Alles open');
  btn.addEventListener('click', () => openUnlock({ cfg, host }, { after: again }));
  box.append(
    h('h2', {}, 'Volledige versie'),
    h('p', {}, `Elke dag is er per spel een gratis puzzel. ${price ? `Eén keer ${price}` : 'Eén keer betalen'} opent het archief en onbeperkt nieuwe puzzels.`),
  );
  if (mode === 'off') {
    box.append(h('p', { class: 'kl-hint' }, 'Binnenkort te koop.'));
    return;
  }
  if (mode === 'store') {
    // the app: Google Play first; a code the player already has as a quiet way in (never a price or a link for it)
    const restore = h('button', { type: 'button', class: 'kl-btn', id: 'restoreBtn' }, 'Aankoop herstellen');
    restore.addEventListener('click', () => openGate(() => runStore({ cfg, host }, 'restore', { after: again })));
    const has = h('button', { type: 'button', class: 'kl-link', id: 'codeBtn' }, 'Al een code? Vul hem hier in');
    has.addEventListener('click', () => openGate(() => openCodeCard({ cfg, host }, { after: again })));
    box.append(h('div', { class: 'kl-actions' }, btn, restore), h('p', {}, has));
    return;
  }
  if (mode === 'code') {
    box.append(h('p', { class: 'kl-hint' }, 'Eén code voor alles: heb je Bazibo met een code gekocht, dan opent die code ook de puzzels.'));
    const has = h('button', { type: 'button', class: 'kl-btn', id: 'codeBtn' }, 'Ik heb al een code');
    has.addEventListener('click', () => openGate(() => openCodeCard({ cfg, host }, { after: again })));
    box.append(h('div', { class: 'kl-actions' }, btn, has));
    return;
  }
  box.append(btn);
}

boot();
