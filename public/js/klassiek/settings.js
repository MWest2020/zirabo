// Instellingen (/puzzels/instellingen/), behind the gear on the home: Weergave (light, dark or the
// system's), the full version (buy, restore, a code, what is free) and Over Cortibo (privacy, licences).
import {
  klassiekOpen, isUnlocked, unlockMode, previewLock, registerOffline, loadPref, savePref,
  unlockSource, storePrice, onUnlockChange, isNativeApp, isIosApp, byStore, flagOn, keptCode, codeRefusal, forgetCodeDevices, testBuildText,
  claimStoreCode,
} from './platform.js';
import {
  $, h, loadJson, openUnlock, startUnlock, watchUnlockLink, showLinkResult, openCodeCard, runStore,
  wordingLine, forgetText, kissOn, markKiss, codePageLink, OTHER_APPS, ONE_CODE, ONE_CODE_SETTINGS, OTHER_APPS_TIP,
} from './shell.js';
import { countLine } from './devices.js';
import { msg, startLang, tx, lang, keptLang, saveLang, LANGS, MORE, UKR, NAMES, gameInLang } from './lang.js';
import { progressOn, setProgress } from './kijken.js';
import { GROEI_FLAG, readHistory } from './groei.js';

async function boot() {
  bindSettings();
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    startLang(false);
    $('full').textContent = 'Kon niet laden. Herlaad de pagina.';
    return;
  }
  const host = location.hostname;
  const langOn = flagOn(cfg, 'taal-en', host);
  const more = langOn && flagOn(cfg, 'taal-defres', host);
  const uk = langOn && flagOn(cfg, 'taal-uk', host);
  await startLang(langOn, { more, uk });
  if (langOn) bindLang(more, uk);
  if (!klassiekOpen(cfg, host)) {
    location.replace('/honeybomb/');
    return;
  }
  registerOffline();
  if (flagOn(cfg, GROEI_FLAG, host)) bindProgress();
  if (kissOn(cfg, host)) {
    markKiss();
    // the line under the switch becomes the popover of "Automatisch"
    const auto = document.querySelector('#themeSwitch [data-choice="auto"]');
    if (auto) auto.dataset.tip = 'Volgt je telefoon of computer';
  }
  // the app: Google Play's answer (the price, a purchase made elsewhere) redraws the card
  const linked = await startUnlock(cfg, host, { onStore: () => renderFull(cfg, host) });
  onUnlockChange(() => renderFull(cfg, host));
  renderFull(cfg, host);
  const again = () => renderFull(cfg, host);
  watchUnlockLink({ cfg, host }, again);
  if (linked) showLinkResult({ cfg, host }, linked, again);
}

// ---------- Instellingen › Voortgang (flag 'groei'): the games' one switch, and the way to Groei ----------

/**
 * The card Voortgang: Uit or Aan, the same switch as in the games (kijken.js; off forgets), and the link to Groei, shown
 * only while Voortgang is on. Uit asks once more when Groei holds kept days (a year of them may be there).
 */
function bindProgress() {
  const card = $('progressCard');
  if (!card) return;
  card.hidden = false;
  const buttons = [...card.querySelectorAll('#progressSwitch button')];
  const show = () => {
    const on = progressOn();
    for (const b of buttons) b.setAttribute('aria-pressed', String((b.dataset.choice === 'aan') === on));
    $('groeiLink').hidden = !on;
  };
  const ask = (open) => {
    $('progressAsk').hidden = !open;
    if (open) $('progressOffNo').focus({ preventScroll: true });
  };
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const on = b.dataset.choice === 'aan';
      if (on === progressOn()) { ask(false); return; }
      if (!on && Object.keys(readHistory()).length) { ask(true); return; }
      setProgress(on);
      ask(false);
      show();
    });
  }
  $('progressOffYes').addEventListener('click', () => {
    setProgress(false);
    ask(false);
    show();
    card.querySelector('[data-choice="uit"]').focus({ preventScroll: true });
  });
  $('progressOffNo').addEventListener('click', () => {
    ask(false);
    card.querySelector('[data-choice="aan"]').focus({ preventScroll: true });
  });
  show();
}

// ---------- Instellingen: light, dark or the system's (js/theme.js applies it on every page) ----------

const THEMES = ['auto', 'licht', 'donker'];

/** js/theme.js applies it (data-theme, the browser bar); the same rule if that script did not run. */
function applyTheme(choice, root = document.documentElement) {
  if (root === document.documentElement && typeof window.ziraboTheme === 'function') { window.ziraboTheme(choice); return; }
  if (choice === 'licht') root.setAttribute('data-theme', 'light');
  else if (choice === 'donker') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
}

function bindSettings() {
  const buttons = [...document.querySelectorAll('#themeSwitch button')];
  const show = (choice) => { for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.choice === choice)); };
  const kept = loadPref('theme', 'auto');
  show(THEMES.includes(kept) ? kept : 'auto');
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const choice = b.dataset.choice;
      savePref('theme', choice);
      // light to dark (or back) at once turns the whole screen over in one frame: where the browser can,
      // the two cross-fade (a quarter of a second, the browser's view transition); with reduced motion, at once
      const swap = () => { applyTheme(choice); show(choice); };
      const calm = typeof document.startViewTransition === 'function' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (calm) document.startViewTransition(swap);
      else swap();
    });
  }
}

// ---------- Instellingen › Taal (flag taal-en, lang.js): Automatisch, Nederlands, English ----------
// With the flag taal-defres also Deutsch, Français and Español, each in its own language (made here,
// so the switch is as before where the flag is off); three to a row. With the flag taal-uk also Українська.

function bindLang(more = false, uk = false) {
  const card = $('langCard');
  if (!card) return;
  card.hidden = false;
  const box = $('langSwitch');
  if (more && box && !box.querySelector('[data-choice="de"]')) {
    for (const l of MORE) box.append(h('button', { type: 'button', 'data-choice': l, 'aria-pressed': 'false', lang: l, 'data-no-swap': true }, NAMES[l]));
    box.dataset.more = '';
  }
  if (uk && box && !box.querySelector('[data-choice="uk"]')) {
    for (const l of UKR) box.append(h('button', { type: 'button', 'data-choice': l, 'aria-pressed': 'false', lang: l, 'data-no-swap': true }, NAMES[l]));
    box.dataset.more = '';
  }
  const buttons = [...card.querySelectorAll('button[data-choice]')];
  const kept = keptLang(more, uk);
  for (const b of buttons) {
    b.setAttribute('aria-pressed', String(b.dataset.choice === kept));
    b.addEventListener('click', () => {
      if (b.dataset.choice === keptLang(more, uk)) return;
      saveLang(b.dataset.choice);
      location.reload(); // every word of the page in the new language at once
    });
  }
  // the links to Honeybomb's pages in the same language
  for (const a of document.querySelectorAll('a[href^="/about?lang="]')) {
    a.href = `/about?lang=${LANGS.includes(lang()) ? lang() : 'en'}`;
    // Honeybomb waits for its word lists in German, French and Spanish (lang.js GAME_LANGS): no link to it there
    if (!gameInLang('honeybomb')) (a.closest('li') ?? a).hidden = true;
  }
}

const FREE = 'Gratis: elke dag de dagpuzzel van elk spel, en zo vaak je wilt een nieuwe puzzel op het makkelijkste niveau.';

const REFUSED = {
  limit: 'Je code is van dit apparaat gehaald: hij stond al op het hoogste aantal apparaten met Cortibo.',
  revoked: 'Je code is van dit apparaat gehaald: hij is ingetrokken.',
};

/** The dialog, with a title, a status line and a close button; returns the status line. */
function dialogWith(title, ...content) {
  const dlg = $('unlockDialog');
  dlg.textContent = '';
  const close = h('button', { type: 'button', class: 'kl-btn', id: 'dialogClose' }, 'Sluiten');
  close.addEventListener('click', () => dlg.close());
  dlg.append(h('h2', {}, title), ...content, h('div', { class: 'kl-actions' }, close));
  if (!dlg.open) { if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', ''); }
  return dlg;
}

/**
 * Forget devices (flag apparaten-vergeten): "Andere apparaten vergeten"
 * (this device stays) and, for a code kept on this device, "Dit apparaat vergeten".
 */
function forgetButtons(cfg, host, { code, thisDevice }, again) {
  if (!flagOn(cfg, 'apparaten-vergeten', host)) return null;
  const run = async (scope) => {
    const status = h('p', { id: 'forgetResult', role: 'status' }, 'Even bezig…');
    dialogWith(scope === 'this' ? 'Dit apparaat vergeten' : 'Andere apparaten vergeten', status);
    const r = await forgetCodeDevices(cfg, host, scope, { code });
    again();
    if (!status.isConnected) return;
    status.textContent = forgetText(scope, r);
  };
  const others = h('button', { type: 'button', class: 'kl-btn', id: 'forgetOthers' }, 'Andere apparaten vergeten');
  others.addEventListener('click', () => run('others'));
  const row = h('div', { class: 'kl-actions' }, others);
  if (thisDevice) {
    const mine = h('button', { type: 'button', class: 'kl-btn', id: 'forgetThis' }, 'Dit apparaat vergeten');
    mine.addEventListener('click', () => run('this'));
    row.append(mine);
  }
  return row;
}

/**
 * The app, a Google Play purchase (flag code-ophalen): the code that belongs to it, to use on other
 * devices. Plain text only: no link, no price, nothing about buying anywhere else (Google Play's
 * Payments policy; Apple 3.1.1 and 3.1.3(b) when there is an iOS app). Other apps and the website are
 * named only once the code is shown, never on the button (Bazibo docs/reference/store-compliance.md).
 */
function claimButton(cfg, host, again) {
  // not in the iOS app: the issuer has no App Store claim for Cortibo (devices.js APPLE is empty)
  if (isIosApp() || !flagOn(cfg, 'code-ophalen', host)) return null;
  const btn = h('button', { type: 'button', class: 'kl-btn', id: 'claimBtn' }, 'Mijn code voor andere apparaten');
  btn.addEventListener('click', async () => {
    const status = h('p', { id: 'claimStatus', role: 'status' }, 'Even ophalen…');
    const dlg = dialogWith('Je code', status);
    const r = await claimStoreCode(cfg, host);
    if (!status.isConnected) return; // the dialog was closed or replaced meanwhile
    if (r.result !== 'ok') { status.textContent = CLAIM_PROBLEM[r.result] ?? CLAIM_PROBLEM.offline; return; }
    status.textContent = 'Dit is de code bij je aankoop. Vul hem in op een ander apparaat.';
    const field = h('textarea', { id: 'claimCode', rows: '3', readonly: true, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Je code' });
    field.value = r.code;
    const copied = h('p', { class: 'kl-hint', id: 'claimCopied', role: 'status' });
    const copy = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'claimCopy' }, 'Kopieer');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(r.code);
        copied.textContent = 'Gekopieerd.';
      } catch {
        field.select();
        copied.textContent = 'Selecteer de code en kopieer hem.';
      }
    });
    const line = wordingLine({ cfg, host }, r.home);
    status.after(field, h('div', { class: 'kl-actions' }, copy), copied, ...(line ? [h('p', { class: 'kl-hint', id: 'claimWording' }, line)] : []));
    const forget = forgetButtons(cfg, host, { code: r.code, thisDevice: false }, again);
    if (forget) dlg.querySelector('.kl-actions:last-child').before(forget);
  });
  return btn;
}

const CLAIM_PROBLEM = {
  'not-paid': 'Google Play heeft de aankoop nog niet helemaal afgerond. Probeer het over een minuut nog eens.',
  refunded: 'Deze aankoop is terugbetaald; er hoort geen code meer bij.',
  invalid: 'Deze aankoop kon niet worden gecontroleerd. Probeer "Aankoop herstellen" en daarna nog eens.',
  product: 'Deze aankoop kon niet worden gecontroleerd. Probeer "Aankoop herstellen" en daarna nog eens.',
  'no-proof': 'Google Play is nu niet bereikbaar. Probeer het later nog eens.',
  unsupported: 'Deze versie van Android System WebView is te oud voor codes. Werk "Android System WebView" bij via Google Play.',
  off: 'Dat kan hier nog niet.',
  offline: 'Dat lukt nu niet. Probeer het later nog eens.',
};

/**
 * Over Cortibo: one code for several apps (flag code-andere-apps; Mark's mail of 24 Dec 2026: "En ook ergens in de over
 * ons pagina in de app. Niet 1 app noemen."). The website always, with "Zie welke apps" to westerweel.work's page; the
 * app only once the full version is open, and text only: no link, no address (Bazibo docs/reference/store-compliance.md
 * rules 4 and 6).
 */
function renderAboutCode(cfg, host) {
  const head = $('aboutHead');
  const card = head?.closest('section');
  if (!card) return;
  const show = flagOn(cfg, 'code-andere-apps', host) && (!isNativeApp() || isUnlocked(cfg, host));
  $('aboutCode')?.remove();
  if (!show) return;
  const link = codePageLink({ cfg, host })?.querySelector('a'); // null in the app
  const p = h('p', { id: 'aboutCode' }, ONE_CODE);
  if (link) p.append(' ', link);
  (card.querySelector('p') ?? head).after(p);
}

function renderFull(cfg, host) {
  renderAboutCode(cfg, host);
  const box = $('full');
  box.textContent = '';
  const mode = unlockMode(cfg, host);
  // the app shows Google Play's price only (none when it has not answered), never the website's
  const price = mode === 'store' || isNativeApp() ? storePrice() : cfg.platform?.unlock?.price ?? '€1';
  const again = () => renderFull(cfg, host);
  const refused = codeRefusal();
  if (isUnlocked(cfg, host)) {
    // the test build on a branch preview (docs/how-to/test-build.md): its own words, nothing to buy or lock
    if (unlockSource(cfg, host) === 'test') {
      box.append(h('h2', {}, 'Volledige versie'), h('p', { id: 'testBuildNote' }, testBuildText(host, 'settings')));
      return;
    }
    if (mode === 'store' && unlockSource(cfg, host) === 'store') {
      box.append(h('h2', {}, 'Volledige versie'), h('p', {}, byStore('Alles is open op dit apparaat, gekocht via Google Play.', 'Alles is open op dit apparaat, gekocht via de App Store.')));
      const claim = claimButton(cfg, host, again);
      if (claim) box.append(h('div', { class: 'kl-actions' }, claim));
      return;
    }
    if (mode === 'code' || mode === 'store') {
      const forget = h('button', { type: 'button', class: 'kl-btn', id: 'forgetCode' }, 'Code van dit apparaat verwijderen');
      forget.addEventListener('click', () => { previewLock(); again(); });
      box.append(h('h2', {}, 'Volledige versie'),
        h('p', {}, flagOn(cfg, 'code-andere-apps', host) ? `Alles is open op dit apparaat, met je code. ${OTHER_APPS}`
          : 'Alles is open op dit apparaat, met je code. Dezelfde code opent ook Bazibo.'));
      const kept = keptCode();
      const count = countLine(kept ?? {});
      if (count) box.append(h('p', { id: 'fullCount' }, count));
      const line = wordingLine({ cfg, host }, kept?.home);
      if (line) box.append(h('p', { class: 'kl-hint', id: 'fullWording' }, line));
      const page = codePageLink({ cfg, host });
      if (page) box.append(page);
      const devices = kept ? forgetButtons(cfg, host, { code: kept.code, thisDevice: true }, again) : null;
      if (devices) box.append(devices);
      box.append(forget);
      return;
    }
    const lock = h('button', { type: 'button', class: 'kl-btn' }, 'Preview: weer op slot');
    lock.addEventListener('click', () => { previewLock(); again(); });
    box.append(h('h2', {}, 'Volledige versie'), h('p', {}, 'Alles is open op dit apparaat (preview, zonder betaling).'), lock);
    return;
  }
  const btn = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'fullBtn' }, price ? msg('Alles open voor {price}', { price }) : 'Alles open');
  btn.addEventListener('click', () => openUnlock({ cfg, host }, { after: again }));
  const kiss = kissOn(cfg, host);
  box.append(
    h('h2', {}, 'Volledige versie'),
    ...(refused ? [h('p', { id: 'codeRefused', role: 'status' }, REFUSED[refused])] : []),
    // KISS: one line; what is free shows on the games themselves (the locks)
    ...(kiss ? [h('p', {}, (price ? msg('Eén keer {price}: elk niveau en het archief, in elk spel.', { price }) : msg('Eén keer betalen: elk niveau en het archief, in elk spel.')))] : [
      h('p', {}, FREE),
      h('p', {}, (price ? msg('Eén keer {price} opent onbeperkt nieuwe puzzels op elk niveau en het archief.', { price }) : msg('Eén keer betalen opent onbeperkt nieuwe puzzels op elk niveau en het archief.'))),
    ]),
  );
  if (mode === 'off') {
    box.append(h('p', { class: 'kl-hint' }, 'Binnenkort te koop.'));
    return;
  }
  if (mode === 'store') {
    // the app: Google Play first; a code the player already has as a quiet way in (never a price or a link for it)
    const restore = h('button', { type: 'button', class: 'kl-btn', id: 'restoreBtn' }, 'Aankoop herstellen');
    restore.addEventListener('click', () => runStore({ cfg, host }, 'restore', { after: again }));
    const has = h('button', { type: 'button', class: 'kl-link', id: 'codeBtn' }, 'Al een code? Vul hem hier in');
    has.addEventListener('click', () => openCodeCard({ cfg, host }, { after: again }));
    box.append(h('div', { class: 'kl-actions' }, btn, restore), h('p', {}, has));
    return;
  }
  if (mode === 'code') {
    // KISS: for the eye in the popover of "Ik heb al een code"; a screen reader still hears it
    // with 'code-andere-apps' no single app named (Mark's mail of 24 Dec 2026, "Niet 1 app noemen")
    const others = flagOn(cfg, 'code-andere-apps', host);
    box.append(h('p', { class: kiss ? 'kl-hint sr-only' : 'kl-hint' }, others ? ONE_CODE_SETTINGS : 'Eén code voor alles: heb je Bazibo met een code gekocht, dan opent die code ook de puzzels.'));
    const has = h('button', { type: 'button', class: 'kl-btn', id: 'codeBtn', 'data-tip': kiss ? (others ? OTHER_APPS_TIP : 'Ook een Bazibo-code') : null }, 'Ik heb al een code');
    has.addEventListener('click', () => openCodeCard({ cfg, host }, { after: again }));
    box.append(h('div', { class: 'kl-actions' }, btn, has));
    return;
  }
  box.append(btn);
}

boot();
