// Shared page parts for the Klassiek games: config, the private-preview gate, the level switch,
// the "Meer puzzels" bar (archive and new puzzles, behind the full version) and the unlock card.
import {
  klassiekOpen, unlockMode, isUnlocked, previewUnlock, archiveDates, dateLabel, pickPuzzle, needsUnlock,
  today, doneEntry, formatTime, registerOffline, loadPref, savePref, loadUnlock, redeemCode,
} from './platform.js';
import { randomSeed } from './rng.js';
import { takeUnlockParam } from './unlock-code.js';
import { makeQuestion, isAnswer, MAX_TRIES } from './gate.js';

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
  const linked = await startUnlock(cfg, host);
  const params = new URLSearchParams(location.search);
  const saved = loadPref(`level:${game}`, null);
  const level = levels.includes(params.get('niveau')) ? params.get('niveau')
    : levels.includes(saved) ? saved : defaultLevel;
  const date = today(cfg);
  const pick = pickPuzzle(params, date, cfg.platform?.archiveDays ?? 30);
  const ctx = { cfg, host, game, level, levels, date, pick };
  watchUnlockLink(ctx);
  if (needsUnlock(pick) && !isUnlocked(cfg, host)) {
    showLockedPage(ctx);
    if (linked) showLinkResult(ctx, linked);
    return null;
  }
  // the page is drawn open already: closing the result needs no reload
  if (linked) setTimeout(() => showLinkResult(ctx, linked, () => {}), 0);
  return ctx;
}

// ---------- the code: the link from the mail, the adult question, the code card ----------

/**
 * Every Klassiek page start: the `#unlock=` link taken from the address first (before anything else
 * reads it), then the kept code checked offline, then the linked code redeemed. The link needs no
 * adult question: whoever opens it took it from the buyer's mail or the claim page. Resolves the
 * linked code's result, or null when the address had none.
 */
export async function startUnlock(cfg, host) {
  const linked = takeUnlockParam(window);
  await loadUnlock(cfg, host);
  if (linked === null) return null;
  return redeemCode(cfg, host, linked);
}

/** A link opened in a tab that already shows a Klassiek page (only the fragment changes). */
export function watchUnlockLink(ctx, after) {
  window.addEventListener('hashchange', async () => {
    const code = takeUnlockParam(window);
    if (code === null) return;
    showLinkResult(ctx, await redeemCode(ctx.cfg, ctx.host, code), after);
  });
}

const CODE_PROBLEM = {
  off: 'Een code invullen kan hier nog niet.',
  revoked: 'Deze code is ingetrokken. Klopt dat niet? Mail mark@westerweel.work.',
  unsupported: 'Deze browser is te oud voor codes; probeer Chrome, Firefox of Safari (bijgewerkt).',
  storage: 'Je browser blokkeert opslag hier, dus de code kan niet onthouden worden.',
};
const codeProblem = (reason) => CODE_PROBLEM[reason] ?? 'Dit is geen geldige code. Kijk of je hem helemaal hebt gekopieerd.';

function showDialog(dlg) {
  if (dlg.open) return;
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}

/** What a code from a link did, in the unlock dialog. Closing it reloads (or calls `after`) when it opened something. */
export function showLinkResult(ctx, r, after) {
  const dlg = $('unlockDialog');
  dlg.textContent = '';
  const ok = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'codeDone' }, 'Verder');
  const opened = r.ok && !r.already;
  const finish = () => { if (opened) { if (after) after(); else location.reload(); } };
  // also when the dialog is closed with Escape
  const native = typeof dlg.close === 'function' && typeof dlg.showModal === 'function';
  if (native) dlg.addEventListener('close', finish, { once: true });
  ok.addEventListener('click', () => {
    if (native) dlg.close();
    else { dlg.removeAttribute('open'); finish(); }
  });
  const text = r.ok
    ? (r.already ? 'Je hebt de volledige versie al op dit apparaat.' : 'Gelukt: alle puzzels zijn open op dit apparaat. Dezelfde code opent ook Bazibo.')
    : codeProblem(r.reason);
  dlg.append(h('h2', {}, 'Volledige versie'), h('p', { id: 'codeResult', role: 'status' }, text), h('div', { class: 'kl-actions' }, ok));
  showDialog(dlg);
}

/**
 * The adult question, in the unlock dialog: a multiplication in words, typed in digits. Passing
 * calls `onPass`; after MAX_TRIES wrong answers the dialog closes.
 */
export function openGate(onPass) {
  const dlg = $('unlockDialog');
  let tries = 0;
  let q = makeQuestion();
  dlg.textContent = '';
  const ask = h('p', { id: 'gateQuestion' }, q.text);
  const input = h('input', { id: 'gateAnswer', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '3', 'aria-labelledby': 'gateQuestion' });
  const note = h('p', { class: 'kl-hint', id: 'gateStatus', role: 'status' });
  const cancel = h('button', { type: 'button', class: 'kl-btn' }, 'Annuleren');
  cancel.addEventListener('click', () => dlg.close());
  const form = h('form', { class: 'kl-gate' },
    h('h2', {}, 'Voor volwassenen'), h('p', {}, 'Beantwoord eerst deze vraag, in cijfers.'), ask, input, note,
    h('div', { class: 'kl-actions' }, h('button', { type: 'submit', class: 'kl-btn kl-primary', id: 'gateOk' }, 'Verder'), cancel));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isAnswer(q, input.value)) { onPass(); return; }
    tries += 1;
    if (tries >= MAX_TRIES) { dlg.close(); return; }
    q = makeQuestion();
    ask.textContent = q.text;
    input.value = '';
    note.textContent = 'Dat klopt niet. Hier is een nieuwe vraag.';
    input.focus();
  });
  dlg.append(form);
  showDialog(dlg);
  input.focus();
}

/** The code card (after the adult question): how to buy, and the field for a code or its link. */
export function openCodeCard(ctx, { after } = {}) {
  const dlg = $('unlockDialog');
  const unlock = ctx.cfg.platform?.unlock ?? {};
  const price = unlock.price ?? '€1';
  const payUrl = typeof unlock.payUrl === 'string' && /^https:\/\/buy\.stripe\.com\/(?!test_)/.test(unlock.payUrl) ? unlock.payUrl : '';
  dlg.textContent = '';
  const body = [h('h2', {}, 'Code invullen')];
  if (payUrl) {
    body.push(
      h('ol', { class: 'kl-steps' },
        h('li', {}, `Tik op "Naar betalen (${price})": je gaat naar Stripe.`),
        h('li', {}, `Betaal ${price} (bijvoorbeeld iDEAL of kaart) en vul je e-mailadres in.`),
        h('li', {}, 'Na het betalen zie je je code meteen op het scherm. Je krijgt hem ook per mail.'),
        h('li', {}, 'Kopieer de code (of de link uit de mail) en plak hem hieronder.')),
      h('a', { class: 'kl-btn', id: 'payLink', href: payUrl, target: '_blank', rel: 'noopener noreferrer' }, `Naar betalen (${price})`),
    );
  }
  body.push(h('p', { class: 'kl-hint' }, 'Eén code voor alles: de code opent de puzzels en Bazibo. Een Bazibo-code die je al hebt, werkt hier ook.'));
  const input = h('textarea', { id: 'codeInput', rows: '3', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Je code of de link uit de mail', placeholder: 'BZB1.…' });
  const note = h('p', { class: 'kl-hint', id: 'codeStatus', role: 'status' });
  const go = h('button', { type: 'submit', class: 'kl-btn kl-primary', id: 'codeSubmit' }, 'Ontgrendel');
  const cancel = h('button', { type: 'button', class: 'kl-btn' }, 'Annuleren');
  cancel.addEventListener('click', () => dlg.close());
  const form = h('form', { class: 'kl-code' }, h('label', { for: 'codeInput' }, 'Je code'), input, note, h('div', { class: 'kl-actions' }, go, cancel));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    go.disabled = true;
    note.textContent = 'Even controleren…';
    const r = await redeemCode(ctx.cfg, ctx.host, input.value);
    go.disabled = false;
    if (!r.ok) { note.textContent = codeProblem(r.reason); return; }
    showLinkResult(ctx, r, after);
  });
  dlg.append(...body, form);
  showDialog(dlg);
  input.focus();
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
  if (mode === 'code') {
    body.push(h('p', {}, 'Eén code voor alles: dezelfde code opent ook de volledige versie van Bazibo, en een Bazibo-code die je al hebt, opent ook de puzzels.'));
    const go = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'codeStart' }, 'Kopen of code invullen');
    go.addEventListener('click', () => openGate(() => openCodeCard(ctx, { after })));
    actions.append(go);
  } else if (mode === 'stub') {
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
  showDialog(dlg);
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
