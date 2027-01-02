// Shared page parts for the Klassiek games: config, the private-preview gate, the level switch,
// the "Meer puzzels" bar (new puzzles, today's puzzle, the archive) and the unlock card.
// KISS step 2 (flag 'kiss'): no puzzle of the day in these games. A page plays a new puzzle; free at
// the easiest level as often as you like, every level and the archive with the full version.
import {
  klassiekOpen, unlockMode, isUnlocked, previewUnlock, archiveDates, dateLabel, pickPuzzle, needsUnlock,
  today, doneEntry, formatTime, registerOffline, loadPref, savePref, loadUnlock, redeemCode,
  startStore, buyStore, restoreStore, storePrice, onUnlockChange, isNativeApp, isIosApp, byStore, freeLevel, lastExtra,
  rememberExtra, forgetExtra, flagOn, forgetCodeDevices,
} from './platform.js';
import { countLine, wording } from './devices.js';
import { createNativeBilling } from './billing-native.js';
import { randomSeed } from './rng.js';
import { takeUnlockParam } from './unlock-code.js';
import { showHowTo, howSeen, helpButton, iconize, iconButton, initTips } from './howto.js';
import { msg, startLang, tx, word, lang, gameInLang } from './lang.js';
import { useGroei, GROEI_FLAG } from './groei.js';

export const $ = (id) => document.getElementById(id);

/**
 * KISS (flag 'kiss', howto.js): no small print on the pages; a how-to card per game, a "?" to open
 * it again, icon buttons with a popover. Off: every page as it was.
 */
export const kissOn = (cfg, host) => flagOn(cfg, 'kiss', host);
/** This page runs under KISS (set by startPage). */
let kissPage = false;

/** Marks a page KISS (the CSS hides the small print for the eye, not for screen readers) and starts the popovers. */
export function markKiss(root = $('app')) {
  root?.setAttribute('data-kiss', '');
  initTips();
}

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
 *
 * `?nieuw` (the home's tile): play at once. The new puzzle left unfinished is continued; otherwise
 * a fresh one, at the remembered level with the full version, else at the easiest level (free).
 * The address becomes that puzzle's own (`?niveau=…&nr=…`), so a reload keeps it.
 */
export async function startPage({ game, levels, defaultLevel, flag, archive = true }) {
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    startLang(false);
    fatal('De puzzel kon niet laden. Herlaad de pagina.');
    return null;
  }
  const host = location.hostname;
  // the platform's language (flags taal-en, taal-defres, taal-uk): Dutch, English, German, French, Spanish or Ukrainian, before anything is drawn
  await startLang(flagOn(cfg, 'taal-en', host), { more: flagOn(cfg, 'taal-defres', host), uk: flagOn(cfg, 'taal-uk', host) });
  if (!klassiekOpen(cfg, host)) {
    fatal('Klassiek is nog niet open. Speel zolang Honeybomb.', '/honeybomb/');
    return null;
  }
  // a new game behind its flag (platform.flags): where it is off, the page sends the player home;
  // so does a game of words in a language it has no words for yet (lang.js GAME_LANGS)
  if ((flag && !flagOn(cfg, flag, host)) || !gameInLang(game)) {
    location.replace('/puzzels/');
    return null;
  }
  registerOffline(); // only where Klassiek is open: never installs a worker on a closed public site
  // Groei (flag 'groei'): the games write their per-day rows only where it is on, and only with Voortgang
  useGroei(flagOn(cfg, GROEI_FLAG, host));
  const kiss = kissOn(cfg, host);
  kissPage = kiss;
  if (kiss) markKiss();
  const linked = await startUnlock(cfg, host);
  let params = new URLSearchParams(location.search);
  // a game without an archive (archive: false, an endless game) never opens a day from it
  if (!archive) params.delete('datum');
  const saved = loadPref(`level:${game}`, null);
  const days = cfg.platform?.archiveDays ?? 30;
  // KISS step 2 (Mark, 17 Dec 2026: "Dagpuzzel mag ook weg"): no puzzle of the day in these games;
  // an address without a puzzle of its own (no `nr`, no archive date) plays, like the tile
  // An endless game (archive: false) never has one either.
  const daily = !kiss && archive;
  if (params.has('nieuw') || (!daily && pickPuzzle(params, today(cfg), days).kind === 'daily')) {
    const open = isUnlocked(cfg, host);
    const last = lastExtra(game);
    const asked = params.get('niveau');
    const want = levels.includes(asked) ? asked : levels.includes(saved) ? saved : defaultLevel;
    const next = last && levels.includes(last.level) && (open || last.level === freeLevel(levels))
      ? last
      : { level: open ? want : freeLevel(levels), seed: randomSeed() };
    history.replaceState(history.state, '', puzzleUrl(game, next.level, { seed: next.seed }) + location.hash);
    params = new URLSearchParams(location.search);
  }
  const level = levels.includes(params.get('niveau')) ? params.get('niveau')
    : levels.includes(saved) ? saved : defaultLevel;
  const date = today(cfg);
  const pick = pickPuzzle(params, date, days);
  const ctx = { cfg, host, game, level, levels, date, pick, kiss, archive, daily, focus: focusOn(cfg, host) };
  watchUnlockLink(ctx);
  // ctx's level and levels: a game may play another level than asked for (Legpuzzel on a small screen)
  const locked = () => needsUnlock(pick, ctx.level, ctx.levels);
  if (locked() && !isUnlocked(cfg, host)) {
    showLockedPage(ctx);
    if (linked) showLinkResult(ctx, linked);
    // the app: Google Play's answer came in after the start and opens this puzzle
    onUnlockChange((open) => { if (open && !$('unlockDialog')?.open) location.reload(); });
    return null;
  }
  if (pick.kind === 'extra') rememberExtra(game, level, pick.seed);
  if (kiss) {
    iconize();
    helpButton(game, { into: document.querySelector('.kl-top') });
    // once, before the first play; never on top of what a code from a link did
    if (!linked && !howSeen(game)) showHowTo(game, { auto: true });
  }
  if (ctx.focus) startFocus(ctx);
  onUnlockChange((open) => {
    // Google Play said "not owned" after the page opened (a refund): a paid puzzle closes again
    if (!open && locked()) { location.reload(); return; }
    if ($('more')?.childElementCount) renderMore(ctx);
    if ($('levels')?.childElementCount) bindLevels(ctx, ctx.labels ?? {});
  });
  // the page is drawn open already: closing the result needs no reload
  if (linked) setTimeout(() => showLinkResult(ctx, linked, () => {}), 0);
  return ctx;
}

/** A finished puzzle: a new puzzle is done with, so the tile starts a fresh one next time. */
export function puzzleFinished(ctx) {
  if (ctx.pick.kind === 'extra') forgetExtra(ctx.game);
}

/** Another puzzle on this page's place in the history: the back button still goes to the home. */
const go = (url) => location.replace(url);

/** A link to another puzzle that takes this page's place (a plain click; a new tab stays a new tab). */
function replacing(a) {
  a.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(a.href);
  });
  return a;
}

// ---------- the code: the link from the mail, the code card ----------

/**
 * Every Klassiek page start: the `#unlock=` link taken from the address first (before anything else
 * reads it), then the kept code checked offline, then the linked code redeemed. Resolves the linked
 * code's result, or null when the address had none.
 */
export async function startUnlock(cfg, host, { onStore } = {}) {
  const linked = takeUnlockParam(window);
  await loadUnlock(cfg, host);
  // the app: Google Play answers in the background (the kept answer and a kept code open at once)
  if (unlockMode(cfg, host) === 'store') startStore(cfg, host, createNativeBilling()).then((r) => onStore?.(r));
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
  limit: 'Deze code staat al op het hoogste aantal apparaten met Cortibo.',
  invalid: 'Deze code wordt nu niet geaccepteerd. Probeer het later nog eens.',
  revoked: 'Deze code is ingetrokken. Klopt dat niet? Mail mark@westerweel.work.',
  unsupported: 'Deze browser is te oud voor codes; probeer Chrome, Firefox of Safari (bijgewerkt).',
  storage: 'Je browser blokkeert opslag hier, dus de code kan niet onthouden worden.',
};
// The Android app has no browser to switch to: the WebView itself is updated through Google Play.
const APP_CODE_PROBLEM = {
  unsupported: 'Deze versie van Android System WebView is te oud voor codes. Werk "Android System WebView" bij via Google Play.',
  storage: 'De app kan de code nu niet bewaren. Probeer het nog eens.',
};
// The iOS app: Ed25519 in WKWebView's WebCrypto needs iOS 17 or newer (the app runs from iOS 16).
const IOS_UNSUPPORTED = 'Werk je iPhone of iPad bij naar iOS 17 of nieuwer om een code te gebruiken.';
const codeProblem = (reason) => (isIosApp() && reason === 'unsupported' ? IOS_UNSUPPORTED : null)
  ?? (isNativeApp() ? APP_CODE_PROBLEM[reason] : null)
  ?? CODE_PROBLEM[reason] ?? 'Dit is geen geldige code. Kijk of je hem helemaal hebt gekopieerd.';

/**
 * On the website, where a code opened Cortibo: "Zie welke apps", a link to westerweel.work's page about the one code for
 * all our apps (flag code-andere-apps; Mark, 23 and 24 Dec 2026: "Deze code werkt bij meerdere apps, zie link"). Never
 * in the app, not even the address as text: the page names the websites, which sell the code (Google Play Payments
 * policy section 4, App Store 3.1.1(a)/3.1.3; scripts/build-app.mjs removes unlock.codePage from the app's config).
 * null otherwise.
 */
export function codePageLink(ctx) {
  if (isNativeApp() || !flagOn(ctx.cfg, 'code-andere-apps', ctx.host)) return null;
  const page = ctx.cfg.platform?.unlock?.codePage ?? {};
  const href = lang() === 'nl' ? page.nl : page[lang()] ?? page.en;
  if (typeof href !== 'string' || !/^https:\/\/westerweel\.work\/(en\/)?code\/$/.test(href)) return null;
  return h('p', { class: 'kl-hint', id: 'codePage' },
    h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, msg('Zie welke apps')));
}

/** With code-andere-apps: the line that a code works in several of our apps, no single app named (Mark, 24 Dec 2026). */
export const OTHER_APPS = 'Deze code werkt in meerdere apps van ons.';
/** The same for Over Cortibo. */
export const ONE_CODE = 'Eén code voor meerdere apps: met de code van de volledige versie open je ook onze andere apps.';
/** The website before a code (the offer, the code card, Instellingen), with 'code-andere-apps': no single app named
 *  (Mark's mail of 24 Dec 2026, "Niet 1 app noemen"); never in the app (mode 'store' has its own lines). */
export const ONE_CODE_BEFORE = 'Eén code voor meerdere apps: de code opent de puzzels en ook onze andere apps. Een code die je al hebt van een van onze apps, werkt hier ook.';
export const ONE_CODE_SETTINGS = 'Eén code voor meerdere apps: heb je al een code van een van onze apps, dan opent die ook de puzzels.';
export const OTHER_APPS_CODE = 'Een code van onze andere apps werkt ook.';
export const OTHER_APPS_TIP = 'Ook een code van onze andere apps';

/** The line about the device limits for a code's home app, wherever a code is entered or shown; '' while codes are not counted. */
export function wordingLine(ctx, home) {
  if (!flagOn(ctx.cfg, 'code-tellen', ctx.host)) return '';
  return wording(home, { lang: lang(), forget: flagOn(ctx.cfg, 'apparaten-vergeten', ctx.host) });
}

/**
 * The line on the empty code field. In the app other apps are named only after a code was accepted
 * or claimed (Bazibo docs/reference/store-compliance.md): there only the neutral sentence, if any.
 */
function entryLine(ctx) {
  if (!flagOn(ctx.cfg, 'code-tellen', ctx.host)) return '';
  if (!isNativeApp()) return wordingLine(ctx);
  return flagOn(ctx.cfg, 'apparaten-vergeten', ctx.host) ? 'Je kunt oude apparaten zelf weghalen.' : '';
}

const FORGET_PROBLEM = {
  unknown: 'Dit apparaat telde nog niet mee voor deze code.',
  revoked: CODE_PROBLEM.revoked,
  off: 'Dat kan hier nog niet.',
};
/** What a forget call did, in words. */
export function forgetText(scope, r) {
  if (r.result === 'ok') {
    const gone = scope === 'this' ? 'Dit apparaat is vergeten; de code is van dit apparaat gehaald.'
      : r.forgotten === 1 ? msg('1 ander apparaat is vergeten.') : Number.isInteger(r.forgotten)
        ? msg('{forgotten} andere apparaten zijn vergeten.', { forgotten: r.forgotten })
        : msg('De andere apparaten zijn vergeten.');
    return scope === 'this' ? gone : [gone, countLine(r)].filter(Boolean).join(' ');
  }
  if (scope === 'this' && r.result === 'unknown') return 'Dit apparaat telde nog niet mee; de code is van dit apparaat gehaald.';
  return FORGET_PROBLEM[r.result] ?? 'Dat lukt nu niet. Probeer het later nog eens.';
}

/**
 * A code refused because it is on 10 devices already (409): say so, and (flag apparaten-vergeten)
 * offer to forget the other devices of that code, then try this one again.
 */
function showLimit(ctx, r, after) {
  const dlg = $('unlockDialog');
  dlg.textContent = '';
  const close = h('button', { type: 'button', class: 'kl-btn', id: 'codeDone' }, 'Sluiten');
  close.addEventListener('click', () => dlg.close());
  const note = h('p', { class: 'kl-hint', id: 'forgetResult', role: 'status' });
  const full = Number.isInteger(r.limit) ? msg('Deze code staat al op {limit} apparaten met Cortibo.', { limit: r.limit }) : codeProblem('limit');
  const body = [h('h2', {}, 'Volledige versie'), h('p', { id: 'codeResult', role: 'status' }, full)];
  const line = wordingLine(ctx, r.home);
  if (line) body.push(h('p', { class: 'kl-hint', id: 'codeWording' }, line));
  const actions = h('div', { class: 'kl-actions' });
  if (flagOn(ctx.cfg, 'apparaten-vergeten', ctx.host) && r.code) {
    body.push(h('p', {}, 'Gebruik je de code niet meer op een ander apparaat? Vergeet de andere apparaten; dit apparaat gaat dan open.'));
    const others = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'forgetOthers' }, 'Andere apparaten vergeten');
    others.addEventListener('click', async () => {
      others.disabled = true;
      note.textContent = 'Even bezig…';
      const f = await forgetCodeDevices(ctx.cfg, ctx.host, 'others', { code: r.code });
      if (f.result !== 'ok') { others.disabled = false; note.textContent = forgetText('others', f); return; }
      showLinkResult(ctx, await redeemCode(ctx.cfg, ctx.host, r.code), after);
    });
    actions.append(others);
  }
  actions.append(close);
  dlg.append(...body, note, actions);
  showDialog(dlg);
}

function showDialog(dlg) {
  if (dlg.open) return;
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}

/** What a code from a link did, in the unlock dialog. Closing it reloads (or calls `after`) when it opened something. */
export function showLinkResult(ctx, r, after, okText) {
  if (!r.ok && r.reason === 'limit') { showLimit(ctx, r, after); return; }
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
  const text = r.ok && okText ? okText : r.ok
    ? (r.already ? 'Je hebt de volledige versie al op dit apparaat.'
      : flagOn(ctx.cfg, 'code-andere-apps', ctx.host) ? `Gelukt: alle puzzels zijn open op dit apparaat. ${OTHER_APPS}`
        : 'Gelukt: alle puzzels zijn open op dit apparaat. Dezelfde code opent ook Bazibo.')
    : codeProblem(r.reason);
  const extra = [];
  // a code that was counted (or tried): never under a Google Play purchase or restore
  if (opened && 'activated' in r) {
    const count = countLine(r);
    if (count) extra.push(h('p', { id: 'codeCount' }, count));
    const line = wordingLine(ctx, r.home);
    if (line) extra.push(h('p', { class: 'kl-hint', id: 'codeWording' }, line));
  }
  // a code (not a Google Play purchase) that opened everything: which other apps take it
  const page = opened && !okText ? codePageLink(ctx) : null;
  if (page) extra.push(page);
  dlg.append(h('h2', {}, 'Volledige versie'), h('p', { id: 'codeResult', role: 'status' }, text), ...extra, h('div', { class: 'kl-actions' }, ok));
  showDialog(dlg);
}

/**
 * The code card: how to buy, and the field for a code or its link. In the
 * Android app (store mode) only the field: no price, no steps, no payment link, no website (Google
 * Play's Payments policy: the app never leads to buying outside Google Play).
 */
export function openCodeCard(ctx, { after } = {}) {
  const dlg = $('unlockDialog');
  const unlock = ctx.cfg.platform?.unlock ?? {};
  const price = unlock.price ?? '€1';
  const app = unlockMode(ctx.cfg, ctx.host) === 'store';
  const payUrl = !app && typeof unlock.payUrl === 'string' && /^https:\/\/buy\.stripe\.com\/(?!test_)/.test(unlock.payUrl) ? unlock.payUrl : '';
  dlg.textContent = '';
  const kiss = kissOn(ctx.cfg, ctx.host);
  const body = [h('h2', {}, 'Code invullen')];
  if (payUrl && kiss) {
    body.push(
      h('ol', { class: 'kl-steps' },
        h('li', {}, msg('Betaal {price} bij Stripe.', { price })),
        h('li', {}, 'Je code staat op het scherm en in je mail.'),
        h('li', {}, 'Plak hem hieronder.')),
      h('a', { class: 'kl-btn', id: 'payLink', href: payUrl, target: '_blank', rel: 'noopener noreferrer' }, msg('Naar betalen ({price})', { price })),
    );
  } else if (payUrl) {
    body.push(
      h('ol', { class: 'kl-steps' },
        h('li', {}, msg('Tik op "Naar betalen ({price})": je gaat naar Stripe.', { price })),
        h('li', {}, msg('Betaal {price} (bijvoorbeeld iDEAL of kaart) en vul je e-mailadres in.', { price })),
        h('li', {}, 'Na het betalen zie je je code meteen op het scherm. Je krijgt hem ook per mail.'),
        h('li', {}, 'Kopieer de code (of de link uit de mail) en plak hem hieronder.')),
      h('a', { class: 'kl-btn', id: 'payLink', href: payUrl, target: '_blank', rel: 'noopener noreferrer' }, msg('Naar betalen ({price})', { price })),
    );
  }
  // the website only (never the app): with 'code-andere-apps' no single app named (Mark's mail of 24 Dec 2026, "Niet 1 app noemen")
  const others = flagOn(ctx.cfg, 'code-andere-apps', ctx.host);
  if (kiss && !app) body.push(h('p', {}, others ? OTHER_APPS_CODE : 'Een Bazibo-code werkt ook.'));
  else body.push(h('p', { class: 'kl-hint' }, app
    ? 'Heb je al een code voor de volledige versie? Vul hem hier in.' // no other app named before a code is accepted (store-compliance.md)
    : others ? ONE_CODE_BEFORE : 'Eén code voor alles: de code opent de puzzels en Bazibo. Een Bazibo-code die je al hebt, werkt hier ook.'));
  const line = entryLine(ctx);
  if (line) body.push(h('p', { class: 'kl-hint', id: 'codeWording' }, line));
  const input = h('textarea', { id: 'codeInput', rows: '3', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': app ? 'Je code' : 'Je code of de link uit de mail', placeholder: 'BZB1.…' });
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
    if (!r.ok && r.reason !== 'limit') { note.textContent = codeProblem(r.reason); return; }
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

/**
 * "Puzzel van vandaag · ma 14 dec", "Archief · …" or "Nieuwe puzzel". With KISS (`kiss`) a new
 * puzzle has no line: it is simply what the page plays.
 */
export function puzzleTitle(pick, kiss = kissPage) {
  if (pick.kind === 'daily') return `${msg('Puzzel van vandaag')} · ${dateLabel(pick.date)}`;
  if (pick.kind === 'archive') return `${msg('Archief')} · ${dateLabel(pick.date)}`;
  return kiss ? '' : msg('Nieuwe puzzel');
}

/**
 * Fills the level switch (buttons with data-level) and goes to that level's puzzle on a change. On a
 * new puzzle without the full version, the levels above the easiest carry a lock and open the
 * unlock card instead (today's puzzle is free at every level).
 */
export function bindLevels(ctx, labels, groupId = 'levels') {
  ctx.labels = labels;
  const group = $(groupId);
  group.textContent = '';
  const open = isUnlocked(ctx.cfg, ctx.host);
  for (const lvl of ctx.levels) {
    const done = ctx.pick.kind !== 'extra' && doneEntry(ctx.progressGame ?? ctx.game, lvl, ctx.pick.id);
    const shut = !open && ctx.pick.kind === 'extra' && lvl !== freeLevel(ctx.levels);
    const b = h('button', { type: 'button', 'data-level': lvl, 'aria-pressed': String(lvl === ctx.level), 'data-locked': shut ? 'true' : null },
      labels[lvl], done ? h('span', { class: 'kl-tick', 'aria-hidden': 'true' }, ' ✓') : null,
      done ? h('span', { class: 'sr-only' }, ' (klaar)') : null,
      shut ? lockIcon() : null,
      shut ? h('span', { class: 'sr-only' }, ' (volledige versie)') : null);
    b.addEventListener('click', () => {
      if (lvl === ctx.level) return;
      if (shut) {
        // once open, straight to the level that was tapped
        openUnlock(ctx, {
          after: () => {
            if (!isUnlocked(ctx.cfg, ctx.host)) { location.reload(); return; }
            savePref(`level:${ctx.game}`, lvl);
            go(puzzleUrl(ctx.game, lvl, { seed: ctx.pick.seed }));
          },
        });
        return;
      }
      savePref(`level:${ctx.game}`, lvl);
      const p = ctx.pick;
      // A new puzzle has no fixed counterpart at another level: the same seed makes a fresh one there.
      go(puzzleUrl(ctx.game, lvl, p.kind === 'archive' ? { date: p.date } : p.kind === 'extra' ? { seed: p.seed } : {}));
    });
    group.append(b);
  }
  savePref(`level:${ctx.game}`, ctx.level);
  // focus (the menu holds the switch): no chip
  if (!ctx.focus) levelChip(ctx, labels, group);
}

// ---------- a phone on its side (klassiek.css, "short landscape") ----------
// Landscape and at most 500px high: the level switch folds into a chip in the header and the bar under
// the game behind one "Meer" button at the foot of the tool rail. Both open a small card; the CSS shows
// the chip and "Meer" only in that size class, so elsewhere nothing changes.

export const SHORT_LANDSCAPE = '(orientation: landscape) and (max-height: 500px)';

const folds = [];
let foldsBound = false;
/** Opens and closes `card` from `trigger` (data-open, aria-expanded); one card open at a time. */
function folding(trigger, card) {
  const set = (open) => {
    if (open) for (const f of folds) if (f.card !== card) f.set(false);
    if (open) card.setAttribute('data-open', ''); else card.removeAttribute('data-open');
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      // the card under (chip) or beside (Meer) its button, inside the page's box
      const app = $('app').getBoundingClientRect();
      const r = trigger.getBoundingClientRect();
      card.style.setProperty('--ls-x', `${Math.round(r.left - app.left)}px`);
    }
  };
  folds.push({ trigger, card, set });
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    set(!card.hasAttribute('data-open'));
    if (card.hasAttribute('data-open')) card.querySelector('button, a, select')?.focus({ preventScroll: true });
  });
  // a choice in the card closes it (a level goes to its puzzle, a locked one opens the unlock card)
  card.addEventListener('click', (e) => { if (e.target.closest('button, a')) set(false); });
  if (foldsBound) return;
  foldsBound = true;
  const closeAll = (focus) => {
    for (const f of folds) {
      if (!f.card.hasAttribute('data-open')) continue;
      f.set(false);
      if (focus) f.trigger.focus({ preventScroll: true });
    }
  };
  document.addEventListener('click', (e) => { if (!folds.some((f) => f.card.contains(e.target))) closeAll(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(true); });
  // turned back upright: the switch and the bar stand in their own rows again
  matchMedia(SHORT_LANDSCAPE).addEventListener?.('change', () => closeAll(false));
}

const CHEVRON = '<svg class="kl-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

/** The level chip in the header: the chosen level; it opens the switch (and a puzzle's language) as a card. */
function levelChip(ctx, labels, group) {
  const top = document.querySelector('.kl-top');
  if (!top || ctx.levels.length < 2) return;
  const card = group.closest('.kl-switches') ?? group;
  if (!card.id) card.id = 'switches';
  let chip = $('levelChip');
  if (!chip) {
    chip = h('button', { type: 'button', class: 'ls-chip', id: 'levelChip', 'aria-expanded': 'false', 'aria-controls': card.id });
    top.insertBefore(chip, top.querySelector(':scope > .kl-timer, :scope > .kl-help') ?? null);
    folding(chip, card);
  }
  const name = word(labels[ctx.level] ?? ctx.level);
  chip.innerHTML = CHEVRON;
  chip.prepend(h('span', {}, name));
  // the switch's name is swapped by lang.js; the level's name is put in here already in the page's language
  chip.setAttribute('aria-label', `${word(group.getAttribute('aria-label') ?? 'Niveau')}: ${name}`);
}

/** "Meer" at the foot of the tool rail: it opens the bar under the game (new puzzle, own photo, archive). */
function moreButton(container) {
  if ($('moreBtn') || !container?.id) return;
  const app = $('app');
  let rail = app?.querySelector(':scope > .sd-tools#tools');
  if (!rail) {
    rail = h('div', { class: 'ls-rail', id: 'rail' });
    app.insertBefore(rail, container);
  }
  const more = h('button', { type: 'button', class: 'kl-btn ls-more', id: 'moreBtn', 'data-icon': 'dots', 'data-label': msg('Meer'), 'aria-expanded': 'false', 'aria-controls': container.id }, msg('Meer'));
  rail.append(more);
  iconButton(more);
  folding(more, container);
}

// ---------- focus: while a game is played, only the game (Mark, 22 Dec 2026; flag 'focus') ----------
// "Met de game bezig zijn moet enkel de game tonen. Niet moeilijkheidsgraad of whatever. Keyboard, evt
// timer. Tooltip. Rest kan met een keer terug of na het spel." While a game is in progress the page shows
// the header (back, name, timer, "?"), the board and the game's own controls (keys, digits, tools, word
// list). The level switch, the line above the board and the bar under the game (Nieuwe puzzel, Archief,
// Eigen foto) wait behind one menu button in the header's corner; when the game is over
// (`#app[data-done]`) they stand on the page again, under the end card. The CSS hides them
// (klassiek.css, "focus"); the menu borrows the very same nodes while it is open, so every game keeps its
// own switch, ids and handlers. It replaces the level chip and "Meer" of a phone on its side.

/** The page plays with only the game in view (flag 'focus'). */
export const focusOn = (cfg, host) => flagOn(cfg, 'focus', host);

const MENU_ICON = '<svg class="kl-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M4.5 12h15M4.5 17h15"/></svg>';
const CLOSE_ICON = '<svg class="kl-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';

/** The parts of the page that wait in the menu while a game is played (in their order there). */
function menuParts() {
  const app = $('app');
  return [
    app.querySelector(':scope > .kl-meta'),
    app.querySelector(':scope > .kl-switches') ?? app.querySelector(':scope > .kl-levels'),
    app.querySelector(':scope > .kl-more'),
  ].filter((el) => el && !el.hidden);
}

/** Marks the page for focus and puts the menu button in the header's corner (after the "?"). */
function startFocus(ctx) {
  const app = $('app');
  const top = app.querySelector('.kl-top');
  if (!top || $('menuBtn')) return;
  app.setAttribute('data-focus', '');
  const label = msg('Menu: niveau en nieuwe puzzel');
  const btn = h('button', {
    type: 'button', class: 'kl-back kl-menu-btn', id: 'menuBtn', 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
    'aria-controls': 'gameMenu', 'aria-label': label, 'data-tip': msg('Menu'),
  });
  btn.innerHTML = MENU_ICON;
  top.append(btn);
  const dlg = h('dialog', { id: 'gameMenu', class: 'z-menu', 'aria-labelledby': 'menuTitle' });
  app.append(dlg);
  btn.addEventListener('click', () => openMenu(ctx));
}

/** Opens the menu: the game's switch, the line about the puzzle and the bar, then Instellingen. */
export function openMenu(ctx) {
  const dlg = $('gameMenu');
  const btn = $('menuBtn');
  if (!dlg || dlg.open) return;
  dlg.textContent = '';
  const close = h('button', { type: 'button', class: 'kl-back z-menu-close', id: 'menuClose', 'aria-label': msg('Menu sluiten') });
  close.innerHTML = CLOSE_ICON;
  const title = document.querySelector('.kl-top h1')?.textContent ?? '';
  const body = h('div', { class: 'z-menu-body' });
  const kept = [];
  for (const part of menuParts()) {
    const mark = document.createComment('menu');
    part.before(mark);
    kept.push([part, mark]);
    body.append(part);
  }
  const links = h('p', { class: 'z-menu-links' },
    h('a', { href: '/puzzels/instellingen/', id: 'menuSettings' }, msg('Instellingen')));
  dlg.append(h('div', { class: 'z-menu-head' }, h('h2', { id: 'menuTitle' }, title), close), body, links);

  const done = () => {
    // every part back in its own place on the page
    for (const [part, mark] of kept) mark.replaceWith(part);
    kept.length = 0;
    btn.setAttribute('aria-expanded', 'false');
    document.dispatchEvent(new CustomEvent('zb:how', { detail: 'close' }));
    if (!document.querySelector('dialog[open]')) btn.focus({ preventScroll: true });
  };
  const shut = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', done, { once: true });
  close.addEventListener('click', shut);
  // a tap beside the card (on the backdrop) closes it
  dlg.addEventListener('click', (e) => { if (e.target === dlg) shut(); });
  // a choice closes it: a level goes to its puzzle, a locked one opens the unlock card over the page
  body.addEventListener('click', (e) => { if (e.target.closest('button, a')) setTimeout(shut, 0); });
  body.addEventListener('change', (e) => { if (e.target.closest('select')) setTimeout(shut, 0); });
  btn.setAttribute('aria-expanded', 'true');
  // the card under its button (a phone held upright shows it as a sheet from the bottom: klassiek.css)
  const r = btn.getBoundingClientRect();
  dlg.style.setProperty('--menu-top', `${Math.round(r.bottom + 8)}px`);
  dlg.style.setProperty('--menu-right', `${Math.max(8, Math.round(document.documentElement.clientWidth - r.right))}px`);
  // the clock and a falling game wait while the menu is open, as for the how-to card
  document.dispatchEvent(new CustomEvent('zb:how', { detail: 'open' }));
  showDialog(dlg);
  // the chosen level first, else the first thing in the card
  const first = body.querySelector('.kl-levels button[aria-pressed="true"]') ?? body.querySelector('button, a, select') ?? close;
  first.focus({ preventScroll: true });
}


/** A small drawn lock for a level button (the emoji differs per phone and is too big beside the label). */
export function lockIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'kl-lock');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7zm1.8 0h3.4V5a1.7 1.7 0 0 0-3.4 0z');
  svg.append(path);
  return svg;
}

/**
 * The bar under a game: "Nieuwe puzzel" first (free at the easiest level, every level with the full
 * version), today's puzzle when this is another one, and the archive (not for a game started with
 * `archive: false`).
 */
export function renderMore(ctx, container = $('more')) {
  // focus (the menu holds the bar): no "Meer"
  if (!ctx.focus) moreButton(container);
  const unlocked = isUnlocked(ctx.cfg, ctx.host);
  const free = freeLevel(ctx.levels);
  container.textContent = '';
  // without the full version a new puzzle at a higher level is one at the easiest level
  const newLevel = unlocked || ctx.level === free ? ctx.level : free;
  const label = newLevel === ctx.level ? 'Nieuwe puzzel' : `${msg('Nieuwe puzzel')} · ${word(ctx.labels?.[free] ?? free)}`;
  const extra = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'newPuzzle' }, label);
  extra.addEventListener('click', () => go(puzzleUrl(ctx.game, newLevel, { seed: randomSeed() })));
  container.append(extra);
  // KISS, or an endless game: no puzzle of the day to go back to
  if (ctx.pick.kind !== 'daily' && ctx.daily !== false) {
    container.append(replacing(h('a', { class: 'kl-btn', id: 'dailyPuzzle', href: puzzleUrl(ctx.game, ctx.level) }, 'Puzzel van vandaag')));
  }
  if (ctx.archive === false) {
    // an endless game: new puzzles only
    if (!unlocked) {
      const easy = word(ctx.labels?.[free] ?? free).toLowerCase();
      container.append(h('p', { class: 'kl-hint' }, msg('Gratis: zo vaak je wilt op {easy}. De andere niveaus horen bij de volledige versie.', { easy })));
    }
    return;
  }
  const days = ctx.cfg.platform?.archiveDays ?? 30;
  // the lock of the free version is drawn beside the chevron (klassiek.css), not an emoji in the text
  // locked: the drawn lock is for the eye; the name says it for a screen reader
  const select = h('select', { id: 'archive', 'aria-label': unlocked ? 'Archief: kies een dag' : 'Archief (volledige versie): kies een dag', 'data-locked': unlocked ? null : '' },
    h('option', { value: '' }, msg('Archief')),
    archiveDates(ctx.date, days).map((d) => {
      const done = doneEntry(ctx.progressGame ?? ctx.game, ctx.level, d);
      return h('option', { value: d, selected: ctx.pick.date === d && ctx.pick.kind === 'archive' },
        `${dateLabel(d)}${done ? ` ✓ ${formatTime(done.ms)}` : ''}`);
    }));
  select.addEventListener('change', () => {
    if (!select.value) return;
    if (!unlocked) { select.value = ''; openUnlock(ctx); return; }
    go(puzzleUrl(ctx.game, ctx.level, { date: select.value }));
  });
  container.append(select);
  if (!unlocked) {
    const easy = word(ctx.labels?.[free] ?? free).toLowerCase();
    container.append(h('p', { class: 'kl-hint' }, ctx.kiss
      ? msg('Gratis: zo vaak je wilt een nieuwe puzzel op {easy}. Elk niveau en het archief horen bij de volledige versie.', { easy })
      : msg('Gratis: elke dag de puzzel van vandaag, en zo vaak je wilt een nieuwe puzzel op {easy}. Andere niveaus en het archief horen bij de volledige versie.', { easy })));
  }
}

/** The unlock card in a <dialog id="unlockDialog">. */
export function openUnlock(ctx, { after } = {}) {
  const dlg = $('unlockDialog');
  const mode = unlockMode(ctx.cfg, ctx.host);
  // the app shows Google Play's price only (none when it has not answered), never the website's
  const price = mode === 'store' || isNativeApp() ? storePrice() : ctx.cfg.platform?.unlock?.price ?? '€1';
  dlg.textContent = '';
  const close = h('button', { type: 'button', class: 'kl-btn' }, 'Later');
  close.addEventListener('click', () => dlg.close());
  const kiss = kissOn(ctx.cfg, ctx.host);
  const body = [
    h('h2', {}, 'Volledige versie'),
    h('p', {}, kiss
      ? (price ? msg('Eén keer {price}: elk niveau en het archief, in elk spel.', { price }) : msg('Eén keer betalen: elk niveau en het archief, in elk spel.'))
      : (price ? msg('Eén keer {price}, voor altijd: onbeperkt nieuwe puzzels op elk niveau en alle dagen uit het archief, in elk spel. Geen account, geen reclame.', { price })
        : msg('Eén keer betalen, voor altijd: onbeperkt nieuwe puzzels op elk niveau en alle dagen uit het archief, in elk spel. Geen account, geen reclame.'))),
  ];
  const actions = h('div', { class: 'kl-actions' });
  if (mode === 'store') {
    const buy = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'storeBuy' }, byStore('Kopen via Google Play', 'Kopen via de App Store'));
    buy.addEventListener('click', () => runStore(ctx, 'buy', { after }));
    const restore = h('button', { type: 'button', class: 'kl-btn', id: 'storeRestore' }, 'Aankoop herstellen');
    restore.addEventListener('click', () => runStore(ctx, 'restore', { after }));
    actions.append(buy, restore);
    // the iOS app: nothing stands next to Apple's buy button; a code only in Instellingen
    // (App Store Review Guidelines 3.1.1 and 3.1.3(b), docs/how-to/ios.md)
    if (!isIosApp()) {
      const code = h('button', { type: 'button', class: 'kl-link', id: 'appCodeBtn' }, 'Al een code? Vul hem hier in');
      code.addEventListener('click', () => openCodeCard(ctx, { after }));
      body.push(h('p', {}, code));
    }
  } else if (mode === 'code') {
    if (!kiss) body.push(h('p', {}, flagOn(ctx.cfg, 'code-andere-apps', ctx.host) ? ONE_CODE_BEFORE
      : 'Eén code voor alles: dezelfde code opent ook de volledige versie van Bazibo, en een Bazibo-code die je al hebt, opent ook de puzzels.'));
    const go = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'codeStart' }, 'Kopen of code invullen');
    go.addEventListener('click', () => openCodeCard(ctx, { after }));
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

/**
 * The app: buy or restore through Google Play, with what happened in the
 * unlock dialog. Never a way to buy outside Google Play; a store that cannot be reached offers the
 * code field for a code the player already has.
 */
export async function runStore(ctx, action, { after } = {}) {
  const dlg = $('unlockDialog');
  dlg.textContent = '';
  dlg.append(h('h2', {}, 'Volledige versie'), h('p', { id: 'storeStatus', role: 'status' }, 'Even geduld…'));
  showDialog(dlg);
  const r = action === 'buy' ? await buyStore() : await restoreStore();
  if (r.ok && r.owned) {
    showLinkResult(ctx, { ok: true }, after, 'Gelukt: alle puzzels zijn open op dit apparaat.');
    return r;
  }
  if (!r.ok && r.reason === 'cancelled') {
    if (dlg.open) dlg.close();
    return r;
  }
  let text;
  if (r.ok && r.pending) {
    text = byStore('De betaling wacht nog op Google Play. Zodra die rond is, gaat alles vanzelf open.',
      'De betaling wacht nog op de App Store. Zodra die rond is, gaat alles vanzelf open.');
    // the purchase arrives later: say so in this dialog when it does (closing it then reloads or calls `after`)
    const stop = onUnlockChange((open) => {
      if (!open) return;
      stop();
      if (dlg.open) showLinkResult(ctx, { ok: true }, after, 'Gelukt: alle puzzels zijn open op dit apparaat.');
    });
  }
  else if (r.ok) text = byStore('Er is geen aankoop gevonden bij dit Google-account. Heb je al een code? Vul hem hier in.',
    'Er is geen aankoop gevonden bij dit Apple Account.');
  else if (r.reason === 'failed') text = byStore('Kopen via Google Play lukte nu niet. Probeer het later nog eens.',
    action === 'restore' ? 'Herstellen via de App Store lukte nu niet. Probeer het later nog eens.' : 'Kopen via de App Store lukte nu niet. Probeer het later nog eens.');
  else text = byStore('Google Play is nu niet bereikbaar op dit apparaat (geen internet, of een profiel zonder Google Play). Heb je al een code? Die kun je hier invullen.',
    'De App Store is nu niet bereikbaar. Kijk of je internet hebt en probeer het later nog eens.');
  dlg.textContent = '';
  const code = h('button', { type: 'button', class: 'kl-btn', id: 'storeCode' }, 'Code invullen');
  code.addEventListener('click', () => openCodeCard(ctx, { after }));
  const close = h('button', { type: 'button', class: 'kl-btn', id: 'storeClose' }, 'Sluiten');
  close.addEventListener('click', () => dlg.close());
  dlg.append(h('h2', {}, 'Volledige versie'), h('p', { id: 'storeStatus', role: 'status' }, text),
    h('div', { class: 'kl-actions' }, ...((r.ok && r.pending) || isIosApp() ? [] : [code]), close));
  showDialog(dlg);
  return r;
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
  const free = freeLevel(ctx.levels);
  const text = ctx.pick.kind === 'extra'
    ? `Nieuwe puzzels op dit niveau horen bij de volledige versie. Op het makkelijkste niveau zijn ze gratis.`
    : msg('{puzzleTitle} hoort bij de volledige versie.', { puzzleTitle: puzzleTitle(ctx.pick) });
  const fresh = replacing(h('a', { class: 'kl-btn', id: 'freePuzzle', href: puzzleUrl(ctx.game, free, { seed: randomSeed() }) }, 'Nieuwe puzzel (gratis)'));
  const daily = ctx.daily === false ? null : replacing(h('a', { class: 'kl-btn', href: puzzleUrl(ctx.game, ctx.level) }, 'Puzzel van vandaag'));
  main.append(h('div', { class: 'kl-locked' }, h('h2', {}, 'Volledige versie'), h('p', {}, text), h('div', { class: 'kl-actions' }, open, fresh, daily)));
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
  // KISS (howto.js): the clock waits while the how-to card is open, before the first play or from the "?",
  // and while the focus menu is open (openMenu)
  const howOpen = () => document.getElementById('howDialog')?.open === true || document.getElementById('gameMenu')?.open === true;
  let wanted = false;
  const onVisible = () => {
    if (stopped) return;
    // back in view: on again only if the game had started it (a game waiting for its Start stays at rest)
    if (document.hidden) pause(); else if (wanted && !howOpen()) run();
  };
  const onHow = (e) => {
    if (stopped) return;
    if (e.detail === 'open') pause();
    else if (wanted && !document.hidden && !howOpen()) run();
  };
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('zb:how', onHow);
  let stopped = false;
  return {
    start: () => {
      wanted = true;
      if (!document.hidden && !howOpen()) run();
    },
    // stopped for good: its listeners go too (a game that makes a clock per puzzle does not pile them up)
    stop: () => {
      stopped = true;
      pause();
      document.removeEventListener('visibilitychange', onVisible);
      document.removeEventListener('zb:how', onHow);
      return base;
    },
    pause,
    /** Pauses until the game starts it again (a tab switch or a closed card does not run it meanwhile). */
    rest: () => { wanted = false; pause(); },
    value,
    get stopped() { return stopped; },
  };
}
