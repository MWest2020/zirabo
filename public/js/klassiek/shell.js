// Shared page parts for the Klassiek games: config, the private-preview gate, the level switch,
// the "Meer puzzels" bar (archive and new puzzles, behind the full version) and the unlock card.
import {
  klassiekOpen, unlockMode, isUnlocked, previewUnlock, archiveDates, dateLabel, pickPuzzle, needsUnlock,
  today, doneEntry, formatTime, registerOffline, loadPref, savePref,
} from './platform.js';
import { randomSeed } from './rng.js';

export const $ = (id) => document.getElementById(id);

export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v === null || v === undefined) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) node.append(c);
  return node;
}

export async function loadJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

/**
 * Starts a Klassiek page: loads the config, applies the gate, works out which puzzle and level to
 * show. Returns null when the page must not show (gate closed, or a locked puzzle without the
 * full version: then the unlock card is shown instead).
 */
export async function startPage({ game, levels, defaultLevel }) {
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    fatal('De puzzel kon niet laden. Herlaad de pagina.');
    return null;
  }
  const host = location.hostname;
  if (!klassiekOpen(cfg, host)) {
    fatal('Klassiek is nog niet open. Speel zolang Honeybomb.', '/');
    return null;
  }
  registerOffline(); // only where Klassiek is open: never installs a worker on a closed public site
  const params = new URLSearchParams(location.search);
  const saved = loadPref(`level:${game}`, null);
  const level = levels.includes(params.get('niveau')) ? params.get('niveau')
    : levels.includes(saved) ? saved : defaultLevel;
  const date = today(cfg);
  const pick = pickPuzzle(params, date, cfg.platform?.archiveDays ?? 30);
  const ctx = { cfg, host, game, level, levels, date, pick };
  if (needsUnlock(pick) && !isUnlocked(cfg, host)) {
    showLockedPage(ctx);
    return null;
  }
  return ctx;
}

function fatal(text, href) {
  hideOutsideMain();
  const main = document.querySelector('main');
  main.textContent = '';
  main.append(h('p', { class: 'kl-fatal' }, text, href ? h('br') : null, href ? h('a', { href }, 'Naar Honeybomb') : null));
}

/** URL of a puzzle of `game` at `level`: today's, an archive date or an extra seed. */
export function puzzleUrl(game, level, { date, seed } = {}) {
  const q = new URLSearchParams({ niveau: level });
  if (date) q.set('datum', date);
  if (seed) q.set('nr', seed);
  return `/klassiek/${game}/?${q}`;
}

/** "Puzzel van vandaag · ma 14 dec", "Archief · …" or "Extra puzzel". */
export function puzzleTitle(pick) {
  if (pick.kind === 'daily') return `Puzzel van vandaag · ${dateLabel(pick.date)}`;
  if (pick.kind === 'archive') return `Archief · ${dateLabel(pick.date)}`;
  return 'Extra puzzel';
}

/** Fills the level switch (buttons with data-level) and navigates on a change. */
export function bindLevels(ctx, labels, groupId = 'levels') {
  const group = $(groupId);
  group.textContent = '';
  for (const lvl of ctx.levels) {
    const done = ctx.pick.kind !== 'extra' && doneEntry(ctx.game, lvl, ctx.pick.id);
    const b = h('button', { type: 'button', 'data-level': lvl, 'aria-pressed': String(lvl === ctx.level) },
      labels[lvl], done ? h('span', { class: 'kl-tick', 'aria-hidden': 'true' }, ' ✓') : null,
      done ? h('span', { class: 'sr-only' }, ' (klaar)') : null);
    b.addEventListener('click', () => {
      if (lvl === ctx.level) return;
      savePref(`level:${ctx.game}`, lvl);
      const p = ctx.pick;
      // Extra puzzles have no fixed counterpart at another level: switch to a fresh one.
      location.href = puzzleUrl(ctx.game, lvl, p.kind === 'archive' ? { date: p.date } : p.kind === 'extra' ? { seed: p.seed } : {});
    });
    group.append(b);
  }
  savePref(`level:${ctx.game}`, ctx.level);
}

const LOCK = '🔒';

/** The bar under a game: today's puzzle, the archive and "Nieuwe puzzel". */
export function renderMore(ctx, container = $('more')) {
  const unlocked = isUnlocked(ctx.cfg, ctx.host);
  const lock = unlocked ? '' : ` ${LOCK}`;
  container.textContent = '';
  const days = ctx.cfg.platform?.archiveDays ?? 30;
  const select = h('select', { id: 'archive', 'aria-label': 'Archief: kies een dag' },
    h('option', { value: '' }, `Archief${lock}`),
    archiveDates(ctx.date, days).map((d) => {
      const done = doneEntry(ctx.game, ctx.level, d);
      return h('option', { value: d, selected: ctx.pick.date === d && ctx.pick.kind === 'archive' },
        `${dateLabel(d)}${done ? ` ✓ ${formatTime(done.ms)}` : ''}`);
    }));
  select.addEventListener('change', () => {
    if (!select.value) return;
    if (!unlocked) { select.value = ''; openUnlock(ctx); return; }
    location.href = puzzleUrl(ctx.game, ctx.level, { date: select.value });
  });
  const extra = h('button', { type: 'button', class: 'kl-btn', id: 'newPuzzle' }, `Nieuwe puzzel${lock}`);
  extra.addEventListener('click', () => {
    if (!unlocked) { openUnlock(ctx); return; }
    location.href = puzzleUrl(ctx.game, ctx.level, { seed: randomSeed() });
  });
  if (ctx.pick.kind !== 'daily') container.append(h('a', { class: 'kl-btn', href: puzzleUrl(ctx.game, ctx.level) }, 'Vandaag'));
  container.append(select, extra);
  if (!unlocked) {
    container.append(h('p', { class: 'kl-hint' }, `De puzzel van vandaag is gratis. Archief en nieuwe puzzels horen bij de volledige versie.`));
  }
}

/** The unlock card in a <dialog id="unlockDialog">. */
export function openUnlock(ctx, { after } = {}) {
  const dlg = $('unlockDialog');
  const mode = unlockMode(ctx.cfg, ctx.host);
  const price = ctx.cfg.platform?.unlock?.price ?? '€1';
  dlg.textContent = '';
  const close = h('button', { type: 'button', class: 'kl-btn' }, 'Later');
  close.addEventListener('click', () => dlg.close());
  const body = [
    h('h2', {}, 'Volledige versie'),
    h('p', {}, `Eén keer ${price}, voor altijd: alle dagen uit het archief en onbeperkt nieuwe puzzels, in elk spel en op elk niveau. Geen account, geen reclame.`),
  ];
  const actions = h('div', { class: 'kl-actions' });
  if (mode === 'stub') {
    body.push(h('p', { class: 'kl-preview-note' }, 'Preview: betalen is nog niet ingebouwd. Deze knop opent alles op dit apparaat, zonder te betalen.'));
    const go = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'previewUnlock' }, 'Open alles (preview)');
    go.addEventListener('click', () => {
      if (!previewUnlock(ctx.cfg, ctx.host)) {
        go.disabled = true;
        go.after(h('p', { class: 'kl-hint', role: 'alert' }, 'Je browser blokkeert opslag hier, dus openen kan niet onthouden worden.'));
        return;
      }
      dlg.close();
      if (after) after(); else location.reload();
    });
    actions.append(go);
  } else {
    body.push(h('p', {}, 'Binnenkort te koop.'));
  }
  actions.append(close);
  dlg.append(...body, actions);
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}

function hideOutsideMain() {
  for (const id of ['pad', 'tools', 'more', 'words', 'levels']) { const el = $(id); if (el) el.hidden = true; }
}

function showLockedPage(ctx) {
  hideOutsideMain();
  const main = document.querySelector('main');
  main.textContent = '';
  const open = h('button', { type: 'button', class: 'kl-btn kl-primary' }, 'Volledige versie');
  open.addEventListener('click', () => openUnlock(ctx));
  main.append(h('div', { class: 'kl-locked' },
    h('p', {}, `${LOCK} ${puzzleTitle(ctx.pick)} hoort bij de volledige versie.`),
    h('div', { class: 'kl-actions' }, h('a', { class: 'kl-btn', href: puzzleUrl(ctx.game, ctx.level) }, 'Puzzel van vandaag'), open)));
}

/**
 * A stopwatch that only runs while the page is visible. `elapsed` starts at the saved value.
 * onTick(ms) is called about once a second.
 */
export function stopwatch(startMs, onTick) {
  let base = startMs;
  let since = null;
  let timer = 0;
  const now = () => performance.now();
  const value = () => base + (since === null ? 0 : now() - since);
  const run = () => {
    if (since !== null) return;
    since = now();
    timer = setInterval(() => onTick(value()), 1000);
    onTick(value());
  };
  const pause = () => {
    if (since === null) return;
    base = value();
    since = null;
    clearInterval(timer);
    onTick(base);
  };
  document.addEventListener('visibilitychange', () => {
    if (stopped) return;
    if (document.hidden) pause(); else run();
  });
  let stopped = false;
  return {
    start: () => { if (!document.hidden) run(); },
    stop: () => { stopped = true; pause(); return base; },
    pause,
    value,
    get stopped() { return stopped; },
  };
}
