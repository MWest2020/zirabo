import { ART } from './art.js';
// KISS (Mark, 16 Dec 2026: "too much info in kleine letters overal ... Wat een tooltip kan zijn, of
// een enkele modal voor het spelen is goed"), behind the flag 'kiss'. Like Bazibo's "Zo werkt het":
// one short how-to card per game, shown once before the first play and again from the "?" in the
// header; icon buttons instead of captions, their name in a small popover on hover, keyboard focus
// or a long press (the name stays the button's aria-label for screen readers).

const SEEN = 'honeybomb:v1:klassiek:how:';
const LANG_PREF = 'honeybomb:v1:lang'; // Honeybomb's EN/NL choice (js/storage.js)

// Every line short; at most three, plus a small picture.
export const HOWTO = {
  honeybomb: {
    // the card only shows under the flag kiss, so it tells the open clock (Mark, 17 Dec 2026)
    nl: ['Veeg of typ woorden in de honingraat.', 'De klok loopt: hoe sneller, hoe meer punten.', 'Vind ze allemaal, of tik Afronden.'],
    en: ['Swipe or type words in the honeycomb.', 'The clock runs: the faster, the more points.', 'Find them all, or tap Finish.'],
  },
  woordzoeker: {
    // Mark, 22 Dec 2026: Klein reads the usual way only, Middel also backwards, Groot every way (wordsearch.js)
    nl: ['Zoek de woorden uit de lijst.', 'Veeg van eerste naar laatste letter.', 'Recht, omlaag, schuin; groter ook achteruit.'],
    en: ['Find the words from the list.', 'Swipe from first to last letter.', 'Across, down, diagonal; big: also reversed.'],
  },
  sudoku: {
    nl: ['Vul elk vakje met 1 tot 9.', '1–9 één keer per rij, kolom en blok.', 'Het potlood: notities aan of uit.'],
    en: ['Fill every square with 1 to 9.', '1–9 once per row, column and box.', 'The pencil: notes on or off.'],
  },
  sterren: {
    nl: ['Eén ster in elke rij, kolom en kleur.', 'Nooit naast elkaar, ook niet schuin.', 'Tik: kruisje. Nog eens: ster.'],
    en: ['One star in every row, column and colour.', 'Never touching, not even diagonally.', 'Tap: a cross. Again: a star.'],
  },
  kruiswoord: {
    nl: ['Tik een vakje en typ het woord.', 'Nog eens tikken: de andere richting.', 'Vinkje: controleren. Lampje: een letter.'],
    en: ['Tap a square and type the word.', 'Tap again: the other direction.', 'Tick: check. Bulb: one letter.'],
  },
  tweeling: {
    nl: ['Veeg of gebruik de pijltjes.', 'Alle tegels schuiven mee.', 'Twee gelijke worden er één: dubbel.'],
    en: ['Swipe or use the arrow keys.', 'All tiles slide together.', 'Two matching tiles become one: double.'],
  },
  schenken: {
    nl: ['Tik een buis en dan een andere.', 'De bovenste kleur giet erheen, als het past.', 'Klaar als elke buis één kleur heeft.'],
    en: ['Tap a tube, then another.', 'The top colour pours over, if it fits.', 'Done when every tube holds one colour.'],
  },
  woordraden: {
    nl: ['Raad het woord in zes beurten.', ['right', 'Goede plek'], ['elsewhere', 'Zit erin, andere plek'], ['absent', 'Zit er niet in']],
    en: ['Guess the word in six tries.', ['right', 'Right place'], ['elsewhere', 'In the word, elsewhere'], ['absent', 'Not in the word']],
  },
  kiezels: {
    nl: ['Vul rijen met groepjes van vier kiezels.', 'Meer rijen tegelijk tellen meer.', 'Tik: draai. Sleep: opzij. Veeg omlaag: val.'],
    en: ['Fill rows with groups of four pebbles.', 'More rows at once score more.', 'Tap: turn. Drag: move. Swipe down: drop.'],
  },
  legpuzzel: {
    nl: ['Sleep elk stukje naar zijn plek.', 'Dichtbij klikt het vast.', 'Het oog: de hele plaat even zien.'],
    en: ['Drag each piece to its place.', 'Close by, it clicks into place.', 'The eye: see the whole picture.'],
  },
  trapjes: {
    nl: ['Elk cijfer één keer per rij en kolom.', 'Het trapje wijst naar het kleinste cijfer.', 'Het potlood: notities aan of uit.'],
    en: ['Each digit once per row and column.', 'The step points to the smaller digit.', 'The pencil: notes on or off.'],
  },
  kluis: {
    nl: ['Leg een rij symbolen en tik Probeer.', 'Stip: goede plek. Ring: zit er elders in.', 'Vaag: niet in de code. Houd vast: wegstrepen.'],
    en: ['Fill a row with symbols and tap Try.', 'Dot: right place. Ring: elsewhere.', 'Faded: not in the code. Hold to cross out.'],
  },
  // ---- schijn ----
  schijn: {
    nl: ['Kijk goed: welke is groter?', 'Daarna zie je hoe het echt zit.', 'Schuif: zet ze gelijk zoals jij ze ziet.'],
    en: ['Look closely: which one is bigger?', 'Then you see how it really is.', 'Slide: make them equal as you see them.'],
  },
  // ---- end schijn ----
  // ---- patroonraam ----
  patroonraam: {
    nl: ['Elke rij volgt dezelfde regels.', 'Welk vak hoort op de plek van het vraagteken?', 'Daarna lees je de regels.'],
    en: ['Every row follows the same rules.', 'Which square belongs where the ? is?', 'Then you read the rules.'],
  },
  // ---- end patroonraam ----
  // ---- draaiblok ----
  draaiblok: {
    nl: ['Twee figuren van blokjes.', 'Is de tweede dezelfde, alleen gedraaid?', 'Of is hij gespiegeld?'],
    en: ['Two figures made of blocks.', 'Is the second the same, just turned?', 'Or is it a mirror image?'],
  },
  // ---- end draaiblok ----
  // ---- lichtspoor ----
  lichtspoor: {
    nl: ['Vakjes lichten één voor één op.', 'Tik ze na: zelfde volgorde of achterstevoren.', 'Goed: één erbij. Twee keer mis op rij: klaar.'],
    en: ['Tiles light up one by one.', 'Tap them back: same order or backwards.', 'Right: one more. Two misses in a row: done.'],
  },
  // ---- end lichtspoor ----
  // ---- reeksen ----
  reeksen: {
    nl: ['Een reeks getallen of figuren.', 'Welke komt hierna?', 'Daarna lees je de regel.'],
    en: ['A series of numbers or figures.', 'Which one comes next?', 'Then you read the rule.'],
  },
  // ---- end reeksen ----
  // ---- tegelberg ----
  tegelberg: {
    nl: ['Tik twee gelijke stenen: ze gaan weg.', 'Vrij: niets erop, en links of rechts open.', 'Vast? Hint, ongedaan maken of schudden.'],
    en: ['Tap two matching tiles: they go.', 'Free: nothing on top, one side open.', 'Stuck? Hint, undo or shuffle.'],
  },
  // ---- end tegelberg ----
  // ---- inlegwerk ----
  inlegwerk: {
    nl: ['Sleep elk stuk erin tot het bord vol is.', 'Tik een stuk twee keer: het draait.', 'Vast? Een hint wijst één plek aan.'],
    en: ['Drag every piece in until the board is full.', 'Tap a piece twice: it turns.', 'Stuck? A hint shows one place.'],
  },
  // ---- end inlegwerk ----
  raadsel: {
    nl: ['Lees goed: elk raadsel heeft een truc.', 'Kies het antwoord dat alles verklaart.', 'Daarna lees je waarom.'],
    en: ['Read closely: every riddle hides a trick.', 'Pick the answer that explains it all.', 'Then read why.'],
  },
  logigram: {
    nl: ['Lees de aanwijzingen: wie hoort bij wat?', 'Tik een vakje: kruisje. Nog eens: vinkje.', 'Een vinkje kruist zijn rij en kolom weg.'],
    en: ['Read the clues: who goes with what?', 'Tap a square: a cross. Again: a tick.', 'A tick crosses out its row and column.'],
  },
  rekenpuzzel: {
    nl: ['Elke rij telt op tot zijn som.', 'Geen cijfer dubbel in een rij.', 'Tik een vakje twee keer: rij of kolom.'],
    en: ['Each run adds up to its sum.', 'No repeated digits in a run.', 'Tap a square twice to switch row and column.'],
  },
  groeiwoord: {
    nl: ['Elke trede: dezelfde letters plus één nieuwe.', 'Tik de letters in volgorde tot een woord.', 'Elk echt woord met die letters telt.'],
    en: ['Each step: the same letters plus a new one.', 'Tap the letters in order to make a word.', 'Any real word with those letters counts.'],
  },
  schaak: {
    nl: ['Tik een stuk, dan waar het heen mag.', 'Pion aan de overkant: kies een stuk.', 'Schaakmat wint; pat of herhaling: remise.'],
    en: ['Tap a piece, then where to move it.', 'Pawn on the last rank: pick a piece.', 'Checkmate wins; stalemate, repetition: draw.'],
  },
  backgammon: {
    nl: ['Standaardregels, met de verdubbelingskubus.', 'Gooi, loop naar huis (rechtsonder), speel af.', 'Tik een steen, dan waar hij heen mag.'],
    en: ['Standard rules, with the doubling cube.', 'Roll, run home (bottom right), bear off.', 'Tap a checker, then where it can go.'],
  },
  dammen: {
    nl: ['Tik een schijf, dan waar hij heen gaat.', 'Slaan moet, ook achteruit: zoveel je kunt.', 'Een dam vliegt over de hele lijn.'],
    en: ['Tap a man, then where it goes.', 'You must capture, also back: the most.', 'A king flies along the whole line.'],
  },
  schuifpuzzel: {
    nl: ['Tik of sleep een tegel naar het gat.', 'Zet alles op volgorde, het gat rechtsonder.', '123: cijfers in plaats van de plaat.'],
    en: ['Tap or drag a tile into the gap.', 'Put it all in order, the gap bottom right.', '123: numbers instead of the picture.'],
  },
};

const UI = {
  nl: { title: 'Zo werkt het', ok: 'Spelen', gotIt: 'OK', help: 'Hoe werkt het?' },
  en: { title: 'How to play', ok: 'Play', gotIt: 'OK', help: 'How to play' },
};

/**
 * The cards of another language (flag taal-defres: German, French, Spanish), from its table in
 * lang-<l>.js, which lang.js loads: `cards` per game, `ui` the card's own words.
 */
export function addHowTo(l, cards = {}, ui = null) {
  for (const [game, lines] of Object.entries(cards)) if (HOWTO[game]) HOWTO[game][l] = lines;
  if (ui) UI[l] = ui;
}

/** The "?" button's name. */
export const helpLabel = (lang) => (UI[lang] ?? UI.nl).help;

/**
 * NL or EN for the card: the platform's language where the flag taal-en is on; else Honeybomb's EN/NL
 * choice on this device, else the page's own language (Dutch).
 */
export function howLang(win = globalThis.window) {
  // the platform's language (flag taal-en, lang.js startLang) decides when it is on
  const page = win?.document?.documentElement?.dataset?.zbLang;
  if (page === 'en' || page === 'nl' || (page && UI[page])) return page;
  try {
    const kept = JSON.parse(win.localStorage.getItem(LANG_PREF) ?? 'null');
    if (kept === 'en' || kept === 'nl') return kept;
  } catch { /* storage blocked */ }
  return String(win?.document?.documentElement?.lang ?? '').toLowerCase().startsWith('en') ? 'en' : 'nl';
}

export function howSeen(game, win = globalThis.window) {
  try { return win.localStorage.getItem(SEEN + game) === '1'; } catch { return false; }
}

function markSeen(game, win = globalThis.window) {
  try { win.localStorage.setItem(SEEN + game, '1'); } catch { /* storage blocked: shown again next time */ }
}

const SVGNS = 'http://www.w3.org/2000/svg';

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

/** The card's picture: the puzzle's own drawing (the home's tile) where the page has its colours, else the mark. */
function art(game) {
  const box = el('div', { class: 'how-art', 'aria-hidden': 'true' });
  const zirabo = !!document.querySelector('.kl');
  if (game === 'honeybomb' && !zirabo) {
    box.append(el('img', { src: '/img/logo.svg', alt: '', width: '52', height: '52' }));
    return box;
  }
  if (ART[game] && zirabo) {
    const doc = new DOMParser().parseFromString(ART[game].replace('<svg ', `<svg xmlns="${SVGNS}" `), 'image/svg+xml');
    if (doc.documentElement.nodeName === 'svg') {
      box.classList.add('how-pic');
      box.append(document.importNode(doc.documentElement, true));
      return box;
    }
  }
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'how-mark');
  const use = document.createElementNS(SVGNS, 'use');
  use.setAttribute('href', `/img/marks.svg#${game}`);
  svg.append(use);
  box.append(svg);
  return box;
}

/**
 * Opens the how-to card of `game` (a <dialog id="howDialog">, made once). Closing it in any way
 * (Spelen, Escape) marks it seen on this device.
 */
export function showHowTo(game, { lang = howLang(), onClose = null, okLabel = null, auto = false } = {}) {
  const text = HOWTO[game]?.[lang] ?? (lang === 'nl' ? null : HOWTO[game]?.en) ?? HOWTO[game]?.nl;
  if (!text) return null;
  const ui = UI[lang] ?? UI.nl;
  let dlg = document.getElementById('howDialog');
  if (dlg?.open) return dlg; // already on screen
  if (!dlg) {
    dlg = el('dialog', { id: 'howDialog', class: 'how', 'aria-labelledby': 'howTitle' });
    (document.getElementById('app') ?? document.body).append(dlg);
  }
  dlg.textContent = '';
  dlg.dataset.game = game;
  dlg.lang = lang; // an English card on a Dutch page is read with an English voice
  const lines = el('ul', { class: 'how-lines' });
  for (const line of text) {
    if (Array.isArray(line)) {
      const [mark, words] = line;
      lines.append(el('li', { class: 'how-mark-line' }, el('span', { class: `wr-tile ${mark}`, 'aria-hidden': 'true' }, 'A'), ` ${words}`));
    } else lines.append(el('li', {}, line));
  }
  const ok = el('button', { type: 'button', class: 'kl-btn kl-primary how-ok', id: 'howOk' }, okLabel === 'gotIt' ? ui.gotIt : ui.ok);
  dlg.append(art(game), el('h2', { id: 'howTitle' }, ui.title), lines, ok);
  const native = typeof dlg.showModal === 'function' && typeof dlg.close === 'function';
  const closed = () => {
    markSeen(game);
    document.dispatchEvent(new CustomEvent('zb:how', { detail: 'close' }));
    onClose?.();
  };
  if (native) {
    dlg.addEventListener('close', closed, { once: true });
    ok.addEventListener('click', () => dlg.close());
  } else {
    ok.addEventListener('click', () => { dlg.removeAttribute('open'); closed(); }, { once: true });
  }
  // a clock on the page waits while the card is open (shell.js stopwatch)
  document.dispatchEvent(new CustomEvent('zb:how', { detail: 'open' }));
  if (native) dlg.showModal(); else dlg.setAttribute('open', '');
  // Enter closes the card; shown by itself, no focus ring for a finger or a mouse
  ok.focus(auto ? { preventScroll: true, focusVisible: false } : { preventScroll: true });
  return dlg;
}

/** The round "?" button that opens the card again (`into`: where it goes; `before`: the node it precedes). */
export function helpButton(game, { lang = howLang(), into, before = null, className = 'kl-back kl-help' } = {}) {
  const label = (UI[lang] ?? UI.nl).help;
  const b = el('button', { type: 'button', class: className, id: 'howBtn', lang, 'aria-label': label, 'data-tip': label }, '?');
  b.addEventListener('click', () => showHowTo(game, { lang }));
  into.insertBefore(b, before);
  return b;
}

// ---------- icon buttons ----------

const ICONS = {
  note: '<path d="M4 20l4.2-1 10.6-10.6-3.2-3.2L5 15.8z"/><path d="M14 7l3 3"/>',
  erase: '<path d="M9 5h11v14H9l-6-7z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  cross: '<path d="M7 7l10 10M17 7L7 17"/>',
  hint: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  clear: '<path d="M4 7h16M10 4h4M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  turn: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M17.5 3.5v4h-4"/>',
  drop: '<path d="M12 4v11"/><path d="M7 10.5l5 5 5-5"/><path d="M6 20h12"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 3.5v4h4"/>',
  peek: '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  edges: '<path d="M5.5 3.5h13a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z"/><path d="M8 8h8v8H8z" stroke-dasharray="2 2.4"/>',
  more: '<path d="M4 7h11M4 12h11M4 17h7"/><path d="M16 14l4 3-4 3"/>',
  lens: '<path d="M15.3 15.3l5.2 5.2"/><circle cx="10.5" cy="10.5" r="6.5"/>',
  autox: '<path d="M7.5 12.5l3 3 6-6.5"/><path d="M3 3.5l3 3M6 3.5l-3 3M18 3.5l3 3M21 3.5l-3 3M3 17.5l3 3M6 17.5l-3 3M18 17.5l3 3M21 17.5l-3 3" stroke-width="1.6"/>',
  alert: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10v4.5M12 17.2h.01"/>',
  shuffle: '<path d="M3.5 7.5h3.2c2.6 0 3.9 1.5 5.3 4.5s2.7 4.5 5.3 4.5h3.2"/><path d="M3.5 16.5h3.2c1.3 0 2.3-.4 3.1-1.1M13.9 8.6c.8-.7 1.8-1.1 3.4-1.1h3.2"/><path d="M18 5l2.5 2.5L18 10M18 14l2.5 2.5L18 19"/>',
  cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  flag: '<path d="M6 21V4"/><path d="M6 5h11.5l-2.5 4 2.5 4H6"/>',
  dots: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3.2"/>',
  numbers: '<path d="M4.5 9l2-2v10"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.6-1.2 2.6-2.5 3.8L9.5 17h5"/><path d="M16.5 7.5H21l-2.5 3.5a3 3 0 1 1-2.4 5.2"/>',
  progress: '<path d="M4 20h16"/><path d="M7.5 16v-3.5M12 16V9M16.5 16V5.5"/>',
  clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l2.8 1.8M9.5 2.8h5"/>',
  ghost: '<path d="M5.5 5h13a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M3.5 16.5l5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="9.5" r="1.5"/>',
};

/**
 * The tool buttons with `data-icon` become icon buttons: the caption moves to aria-label and to the
 * popover (data-tip). The row gets data-icons so the CSS draws them square.
 */
export function iconize(root = document) {
  for (const b of root.querySelectorAll('button[data-icon]')) iconButton(b);
}

/** One button as an icon: its label stays as aria-label and as the popover. */
export function iconButton(b) {
  const path = ICONS[b.dataset.icon];
  if (!path) return;
  const label = b.dataset.label || b.textContent.replace(/^[^\p{L}]+/u, '').trim();
  b.setAttribute('aria-label', label);
  b.dataset.tip = label;
  b.innerHTML = `<svg class="kl-ico" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  b.parentElement?.setAttribute('data-icons', '');
}

// ---------- the popover ----------

let tip = null;
let tipFor = null;
let hoverFor = null;
let hoverTimer = 0;
let pressTimer = 0;
let hideTimer = 0;
let pressed = null; // the control a long press showed: its click is swallowed
let press = null; // { id, x, y } of the finger down now

function place(target) {
  // measured where it has the whole width, then moved
  tip.style.left = '0px';
  tip.style.top = '0px';
  const r = target.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  let left = r.left + r.width / 2 - t.width / 2;
  left = Math.max(8, Math.min(left, vw - t.width - 8));
  let top = r.bottom + 8;
  if (top + t.height > window.innerHeight - 8) top = r.top - t.height - 8;
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(Math.max(8, top))}px`;
}

export function showTip(target) {
  const text = target?.dataset?.tip;
  if (!text || !target.isConnected) return;
  clearTimeout(hideTimer);
  if (!tip) {
    // aria-hidden: the same words are the control's own label already (extra words have an sr-only twin)
    tip = el('div', { class: 'z-tip', id: 'zTip', 'aria-hidden': 'true' });
    document.body.append(tip);
  }
  tip.textContent = text;
  tip.hidden = false;
  tipFor = target;
  place(target);
}

export function hideTip() {
  clearTimeout(hoverTimer);
  clearTimeout(hideTimer);
  hoverFor = null;
  if (tip) tip.hidden = true;
  tipFor = null;
}

/** Hover (with a short delay), keyboard focus and a long press show the popover of a [data-tip] control. */
export function initTips(doc = document) {
  if (doc.documentElement.dataset.tips) return;
  doc.documentElement.dataset.tips = 'on';
  const of = (e) => e.target?.closest?.('[data-tip]');
  doc.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = of(e);
    if (!t || t === tipFor || t === hoverFor) return;
    clearTimeout(hoverTimer);
    hoverFor = t;
    hoverTimer = setTimeout(() => showTip(t), 350);
  });
  doc.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse') return;
    const t = of(e);
    if (t && !t.contains(e.relatedTarget)) hideTip();
  });
  doc.addEventListener('focusin', (e) => {
    const t = of(e);
    if (t && t.matches(':focus-visible')) showTip(t);
  });
  doc.addEventListener('focusout', () => { if (!pressed) hideTip(); });
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
  doc.addEventListener('pointerdown', (e) => {
    pressed = null; // a new touch: whatever a long press showed is over
    clearTimeout(pressTimer);
    hideTip();
    const t = of(e);
    if (!t || e.pointerType === 'mouse' || !e.isPrimary) { press = null; return; }
    press = { id: e.pointerId, x: e.clientX, y: e.clientY };
    pressTimer = setTimeout(() => {
      pressed = t;
      showTip(t);
    }, 450);
  });
  doc.addEventListener('pointermove', (e) => {
    // a finger that slides is scrolling or dragging, not pressing
    if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) clearTimeout(pressTimer);
  });
  doc.addEventListener('pointerup', (e) => {
    if (press && e.pointerId !== press.id) return;
    press = null;
    clearTimeout(pressTimer);
    if (!pressed) return;
    hideTimer = setTimeout(hideTip, 1600);
    // the click that may follow this release is swallowed below; none came: the next tap counts again
    const p = pressed;
    setTimeout(() => { if (pressed === p) pressed = null; }, 400);
  });
  doc.addEventListener('pointercancel', (e) => {
    if (press && e.pointerId !== press.id) return;
    press = null;
    clearTimeout(pressTimer);
    pressed = null;
    hideTip();
  });
  // a long press only shows the name: it never also presses the button, nor opens the browser's menu
  doc.addEventListener('click', (e) => {
    if (!pressed) return;
    const t = pressed;
    pressed = null;
    if (of(e) === t) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  doc.addEventListener('contextmenu', (e) => { if (of(e)) e.preventDefault(); });
  window.addEventListener('scroll', hideTip, { passive: true });
}
