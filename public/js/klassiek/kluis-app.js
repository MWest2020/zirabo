// Kluis page (flag 'kluis'): the codebreaker. Seven or eight rows (the level's); lay a symbol in every
// place of the row, then Probeer. Each place gets its own mark, on the symbol (Mark, 24 Dec 2026): a
// filled dot and a green edge when it is in the right place, an open ring and an amber edge when it is in
// the code elsewhere, the symbol faded when it is not in the code. Two variants per level: every symbol at most once in the code (1×) or repeats allowed
// (2×). Hint: a whole row that fits every answer so far. A long press on a symbol of the tray (a right click,
// Shift + its number) crosses it out: the player's own note that it is not in the code; it can still be laid.
import {
  makeCode, score, hintGuess, replay, rowsFor, KLUIS_LEVELS, KLUIS_LABELS, SYMBOLS, VARIANTS, DEFAULT_VARIANT, shapeOf, HIT, NEAR,
} from './kluis.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx, lang } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'kluis';

/** Each symbol's drawing in a 24 × 24 box: a colour and a shape (kluis.js SYMBOLS has their names). */
const SHAPES = [
  '<circle cx="12" cy="12" r="9.5"/>',
  '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/>',
  '<path d="M12 2.6c.8 0 1.5.4 1.9 1.1l8 14c.8 1.4-.2 3.1-1.9 3.1H4c-1.7 0-2.7-1.7-1.9-3.1l8-14c.4-.7 1.1-1.1 1.9-1.1z"/>',
  '<path d="M12 1.8c.6 0 1.1.2 1.5.7l8 8.1c.8.8.8 2 0 2.8l-8 8.1c-.8.9-2.2.9-3 0l-8-8.1c-.8-.8-.8-2 0-2.8l8-8.1c.4-.5.9-.7 1.5-.7z"/>',
  '<path d="M10.9 2.3c.7-.4 1.5-.4 2.2 0l7 4c.7.4 1.1 1.1 1.1 1.9v7.6c0 .8-.4 1.5-1.1 1.9l-7 4c-.7.4-1.5.4-2.2 0l-7-4c-.7-.4-1.1-1.1-1.1-1.9V8.2c0-.8.4-1.5 1.1-1.9z"/>',
  '<path class="ks-round" d="M12 1.8l2.9 6.4 7 .8-5.2 4.7 1.5 6.9L12 17.1l-6.2 3.5 1.5-6.9L2.1 9l7-.8z"/>',
  '<path class="ks-round" d="M9 2.8h6v6.2h6.2v6H15v6.2H9V15H2.8V9H9z"/>',
  '<path d="M12 21.2s-9-5.6-9-11.9C3 6 5.5 3.6 8.4 3.6c1.6 0 2.8.7 3.6 1.9.8-1.2 2-1.9 3.6-1.9C18.5 3.6 21 6 21 9.3c0 6.3-9 11.9-9 11.9z"/>',
];

const st = {
  ctx: null,
  level: '4',
  len: 4,
  syms: 6,
  max: 7, // the level's rows
  variant: 'u',
  code: [],
  rows: [], // [{ guess, exact, near }]
  cur: [], // the row being laid: a symbol per place, -1 empty
  at: 0, // the place the next symbol goes to
  out: new Set(), // the symbols the player crossed out on the tray (a note only: the game never uses it)
  hints: 0,
  watch: null,
  done: false, // false | 'won' | 'lost'
};

const symName = (s) => SYMBOLS[s]?.[lang() === 'en' ? 'en' : 'nl'] ?? '';

/** A symbol as a small drawing (aria-hidden: its button or row says its name). */
function symbol(s) {
  const span = document.createElement('span');
  span.innerHTML = `<svg class="ks-sym s${s}" viewBox="0 0 24 24" aria-hidden="true">${SHAPES[s]}</svg>`;
  return span.firstChild;
}

async function boot() {
  const ctx = await startPage({ game: GAME, levels: KLUIS_LEVELS, defaultLevel: '5', flag: 'kluis' });
  if (!ctx) return;
  st.ctx = ctx;
  st.level = ctx.level;
  ({ len: st.len, syms: st.syms } = shapeOf(ctx.level));
  const want = loadPref(`kluis:herhaling:${ctx.level}`, DEFAULT_VARIANT[ctx.level]);
  st.variant = VARIANTS.includes(want) ? want : DEFAULT_VARIANT[ctx.level];
  st.code = makeCode(ctx.pick.seed, ctx.level, st.variant);
  const all = loadProgress(GAME, ctx.level, ctx.pick.id);
  const saved = all?.[st.variant];
  st.max = rowsFor(ctx.level, saved?.guesses);
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, KLUIS_LABELS);
  renderMore(ctx);
  bindVariants();
  const app = $('app');
  app.dataset.len = String(st.len);
  app.dataset.variant = st.variant;
  $('board').style.setProperty('--len', String(st.len));
  app.style.setProperty('--ks-rows', String(st.max));
  app.style.setProperty('--ks-half', String(Math.ceil(st.max / 2)));
  rulesLine();
  $('tray').style.setProperty('--syms', String(st.syms));

  st.rows = replay(st.code, ctx.level, st.variant, saved?.guesses, st.max);
  st.cur = new Array(st.len).fill(-1);
  if (Array.isArray(saved?.cur) && saved.cur.length === st.len) {
    saved.cur.forEach((s, i) => { if (Number.isInteger(s) && s >= 0 && s < st.syms) st.cur[i] = s; });
    if (st.variant === 'u') st.cur = st.cur.map((s, i) => (st.cur.indexOf(s) === i ? s : -1));
  }
  st.at = Math.max(0, st.cur.indexOf(-1));
  st.hints = Number.isInteger(saved?.hints) ? saved.hints : 0;
  if (Array.isArray(saved?.out)) st.out = new Set(saved.out.filter((s) => Number.isInteger(s) && s >= 0 && s < st.syms));
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildTray();
  bindTools();
  bindKeys();
  const last = st.rows[st.rows.length - 1];
  if (last && last.exact === st.len) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish('won', Number(saved?.ms) || done?.ms || 0, false);
  } else if (st.rows.length >= st.max) {
    finish('lost', Number(saved?.ms) || 0, false);
  } else {
    render();
    st.watch.start();
    status(rowLine());
  }
  window.addEventListener('pagehide', persist);
}

function bindVariants() {
  for (const b of $('variants').querySelectorAll('button')) {
    const v = b.dataset.variant;
    b.setAttribute('aria-pressed', String(v === st.variant));
    b.setAttribute('aria-label', v === 'd' ? tx('Een symbool mag vaker in de code', 'A symbol may repeat in the code')
      : tx('Elk symbool hoogstens één keer in de code', 'Each symbol at most once in the code'));
    b.addEventListener('click', () => {
      if (v === st.variant) return;
      persist();
      savePref(`kluis:herhaling:${st.level}`, v);
      location.reload();
    });
  }
}

function buildTray() {
  const tray = $('tray');
  tray.textContent = '';
  for (let s = 0; s < st.syms; s++) {
    const b = h('button', { type: 'button', class: 'ks-key', 'data-s': s, 'aria-label': symName(s) });
    b.append(symbol(s));
    holdToStrike(b, s);
    tray.append(b);
  }
}

const HOLD_MS = 450;

/**
 * A tap lays the symbol; a long press (or a right click) crosses it out on the tray, or brings it back. The
 * click that ends a long press is swallowed, and the browser's own menu never opens.
 */
function holdToStrike(b, s) {
  let timer = 0;
  let down = false; // a finger or the main button is down on this key
  let held = false; // this press already crossed out: its click lays nothing
  let x = 0;
  let y = 0;
  const stop = () => { clearTimeout(timer); down = false; };
  b.addEventListener('pointerdown', (e) => {
    held = false;
    if (e.button !== 0) return;
    down = true;
    x = e.clientX;
    y = e.clientY;
    clearTimeout(timer);
    timer = setTimeout(() => { held = true; strike(s); }, HOLD_MS);
  });
  b.addEventListener('pointermove', (e) => { if (down && Math.hypot(e.clientX - x, e.clientY - y) > 12) stop(); });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, stop);
  b.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    // a touch's long press: the menu event may come before or after the timer, never both
    if (down) {
      clearTimeout(timer);
      if (!held) { held = true; strike(s); }
      return;
    }
    strike(s);
  });
  b.addEventListener('click', () => {
    if (held) { held = false; return; }
    lay(s);
  });
}

/** Crosses a symbol out on the tray, or brings it back. */
function strike(s) {
  if (st.done) return;
  const out = !st.out.has(s);
  if (out) st.out.add(s);
  else st.out.delete(s);
  render();
  persist();
  status(out
    ? tx(`${cap(symName(s))} weggestreept als niet in de code.`, `${cap(symName(s))} marked as not in the code.`)
    : tx(`${cap(symName(s))} weer in het spel.`, `${cap(symName(s))} back in play.`));
}

function bindTools() {
  $('eraseBtn').addEventListener('click', () => erase());
  $('hintBtn').addEventListener('click', () => hint());
  $('tryBtn').addEventListener('click', () => submit());
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const k = e.key;
    const shifted = e.shiftKey && /^(?:Digit|Numpad)([1-9])$/.exec(e.code ?? '');
    if (shifted && Number(shifted[1]) <= st.syms) { e.preventDefault(); strike(Number(shifted[1]) - 1); return; }
    if (/^[1-9]$/.test(k) && Number(k) <= st.syms) { e.preventDefault(); lay(Number(k) - 1); return; }
    if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); erase(); return; }
    // Enter is Probeer; on a symbol or a place too once the row is full (else a key's own Enter would lay
    // its symbol again into the full row); with places left, Enter on a button stays that button's own
    const onPiece = e.target?.closest?.('.ks-key, .ks-slot') && !st.cur.includes(-1);
    if (k === 'Enter' && (onPiece || !e.target?.closest?.('button, a'))) { e.preventDefault(); submit(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') {
      e.preventDefault();
      st.at = Math.min(st.len - 1, Math.max(0, st.at + (k === 'ArrowLeft' ? -1 : 1)));
      render();
    }
  });
}

// ---------- playing ----------

/** A symbol into the row, at the chosen place; then on to the next empty place. */
function lay(s) {
  if (st.done) return;
  if (st.variant === 'u' && st.cur.includes(s) && st.cur[st.at] !== s) {
    status(tx(`${cap(symName(s))} staat al in deze rij: elk symbool één keer.`, `${cap(symName(s))} is already in this row: use each symbol once.`));
    shake();
    return;
  }
  st.cur[st.at] = s;
  const next = nextEmpty(st.at);
  if (next >= 0) st.at = next;
  changed();
}

/** The first empty place after `from` (round the row), or -1 when the row is full. */
function nextEmpty(from) {
  for (let k = 1; k <= st.len; k++) {
    const i = (from + k) % st.len;
    if (st.cur[i] < 0) return i;
  }
  return -1;
}

/** A tap on a place of the row being laid: that place is next (a symbol in it comes out). */
function pick(i) {
  if (st.done) return;
  if (st.cur[i] >= 0) st.cur[i] = -1;
  st.at = i;
  changed();
}

/** Wissen and Backspace: the symbol at the chosen place, else the one before it. */
function erase() {
  if (st.done) return;
  let i = st.at;
  if (st.cur[i] < 0) {
    i = -1;
    for (let k = st.at - 1; k >= 0; k--) if (st.cur[k] >= 0) { i = k; break; }
    if (i < 0) for (let k = st.len - 1; k > st.at; k--) if (st.cur[k] >= 0) { i = k; break; }
  }
  if (i < 0) return;
  st.cur[i] = -1;
  st.at = i;
  changed();
}

function hint() {
  if (st.done) return;
  const g = hintGuess(st.level, st.variant, st.rows, st.cur, st.ctx.pick.seed);
  if (!g) return;
  st.cur = g.slice();
  st.at = st.len - 1;
  st.hints += 1;
  changed();
  status(tx('Hint: deze rij past bij elk antwoord tot nu toe. Probeer maar.', 'Hint: this row fits every clue so far. Give it a try.'));
}

function submit() {
  if (st.done) return;
  const empty = st.cur.filter((s) => s < 0).length;
  if (empty) {
    status(tx(`Vul eerst alle ${st.len} plekken (nog ${empty}).`, `Fill all ${st.len} slots first (${empty} left).`));
    shake();
    return;
  }
  const guess = st.cur.slice();
  const s = score(st.code, guess);
  st.rows.push({ guess, ...s });
  st.cur = new Array(st.len).fill(-1);
  st.at = 0;
  persist();
  if (s.exact === st.len) { finish('won', st.watch.stop(), true); return; }
  if (st.rows.length >= st.max) { finish('lost', st.watch.stop(), true); return; }
  render();
  status(answerLine(s), placesLine(guess, s.marks));
}

function changed() {
  render();
  persist();
  if (!st.done) status(rowLine());
}

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

/** What a row's answer says, in words. */
const answerText = ({ exact, near }) => tx(`${exact} op de goede plek, ${near} elders in de code`, `${exact} in the right place, ${near} elsewhere in the code`);

/** A place's mark in words (its symbol's label in a played row). */
const markText = (m) => (m === HIT ? tx('goede plek', 'right place') : m === NEAR ? tx('zit elders in de code', 'elsewhere in the code') : tx('niet in de code', 'not in the code'));

/** The rules line above the board, with the level's rows. */
function rulesLine() {
  const n = st.max;
  $('rules').textContent = tx(
    `Kraak de code in ${n} pogingen. Elk symbool krijgt een teken: een stip op de goede plek, een ring als het elders in de code zit, vaag als het er niet in zit.`,
    `Crack the code in ${n} tries. Each symbol gets a mark: a dot means the right place, a ring means elsewhere in the code, and faded means not in the code.`);
}

function answerLine(s) {
  const left = st.max - st.rows.length;
  return `${cap(answerText(s))}. ${tx(`Nog ${left} ${left === 1 ? 'poging' : 'pogingen'}.`, `${left} ${left === 1 ? 'try' : 'tries'} left.`)}`;
}

/** Each place's mark in words, for a screen reader (the count alone ties no mark to a place). */
const placesLine = (guess, marks) => `${guess.map((g, i) => `${symName(g)}: ${markText(marks[i])}`).join(', ')}.`;

function rowLine() {
  const n = st.rows.length + 1;
  const empty = st.cur.filter((s) => s < 0).length;
  if (!empty) return tx(`Poging ${n} van ${st.max}: klaar om te proberen.`, `Try ${n} of ${st.max}: ready to submit.`);
  return tx(`Poging ${n} van ${st.max}.`, `Try ${n} of ${st.max}.`);
}

function shake() {
  const row = $('board').querySelector('.ks-row.now');
  if (!row) return;
  row.classList.remove('shake');
  void row.offsetWidth;
  row.classList.add('shake');
}

// ---------- drawing ----------

/** A place's mark on its symbol: a filled dot (HIT), an open ring (NEAR), nothing (MISS, the symbol fades). */
const MARK_CLASS = { [HIT]: 'hit', [NEAR]: 'near', 0: 'miss' };

function render() {
  const board = $('board');
  // a place had the focus: it goes to the chosen place of the new board (else it would fall to the page)
  const slotFocus = !!document.activeElement?.closest?.('#board .ks-slot');
  board.textContent = '';
  const nowRow = st.done ? -1 : st.rows.length;
  for (let r = 0; r < st.max; r++) {
    const played = st.rows[r];
    const row = h('div', { class: `ks-row${played ? ' played' : r === nowRow ? ' now' : ' todo'}`, 'data-row': r });
    if (played) {
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tx(`Poging ${r + 1}`, `Try ${r + 1}`));
      played.guess.forEach((s, i) => {
        const m = played.marks[i];
        const slot = h('span', { class: `ks-slot set ${MARK_CLASS[m]}`, role: 'img', 'aria-label': `${symName(s)}: ${markText(m)}` });
        slot.append(symbol(s), h('i', { class: 'ks-m', 'aria-hidden': 'true' }));
        row.append(slot);
      });
    } else if (r === nowRow) {
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', tx(`Poging ${r + 1}, nu aan de beurt`, `Try ${r + 1}, current`));
      for (let i = 0; i < st.len; i++) {
        const s = st.cur[i];
        const slot = h('button', {
          type: 'button', class: `ks-slot${s >= 0 ? ' set' : ''}${i === st.at ? ' next' : ''}`, 'data-i': i,
          'aria-label': `${tx('plek', 'slot')} ${i + 1}: ${s >= 0 ? symName(s) : tx('leeg', 'empty')}`,
          'aria-current': i === st.at ? 'true' : null,
        });
        if (s >= 0) slot.append(symbol(s));
        slot.addEventListener('click', () => pick(i));
        row.append(slot);
      }
    } else {
      row.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < st.len; i++) row.append(h('span', { class: 'ks-slot' }));
    }
    board.append(row);
  }
  board.setAttribute('aria-label', tx(`De pogingen: ${st.rows.length} van de ${st.max} gebruikt.`, `Your tries: ${st.rows.length} of ${st.max} used.`));
  if (slotFocus) board.querySelector(`.ks-row.now .ks-slot[data-i="${st.at}"]`)?.focus();
  for (const b of $('tray').children) {
    const s = Number(b.dataset.s);
    b.classList.toggle('used', st.variant === 'u' && st.cur.includes(s));
    b.classList.toggle('out', st.out.has(s));
    b.setAttribute('aria-label', st.out.has(s) ? tx(`${symName(s)}, weggestreept`, `${symName(s)}, crossed out`) : symName(s));
    b.disabled = !!st.done;
  }
  const full = !st.cur.includes(-1);
  $('tryBtn').disabled = !!st.done;
  $('tryBtn').dataset.ready = String(full);
  $('eraseBtn').disabled = !!st.done;
  $('hintBtn').disabled = !!st.done;
}

/** The code itself, as a row of symbols (the end card and the status line after the last try). */
function codeRow() {
  const row = h('span', { class: 'ks-code', role: 'img', 'aria-label': st.code.map(symName).join(', ') });
  for (const s of st.code) row.append(symbol(s));
  return row;
}

function finish(result, ms, fresh) {
  st.done = result;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  const won = result === 'won';
  if (fresh && won && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = result;
  render();
  const n = st.rows.length;
  status(won
    ? tx(`Gekraakt in ${n} ${n === 1 ? 'poging' : 'pogingen'}, in ${formatTime(ms)}.`, `Cracked in ${n} ${n === 1 ? 'try' : 'tries'} (${formatTime(ms)}).`)
    : tx('De kluis blijft dicht. De code was:', 'The vault stays shut. The code was:'));
  if (!won) $('status').append(' ', codeRow());
  bindLevels(ctx, KLUIS_LABELS);
  renderMore(ctx);
  if (!fresh) return;
  const card = showEnd(won
    ? { title: tx('Gekraakt', 'Cracked'), lines: [[tx('Pogingen', 'Tries'), `${n} / ${st.max}`], [tx('Tijd', 'Time'), formatTime(ms)], ['Hints', st.hints || 0]] }
    : { title: tx('Niet gekraakt', 'Not cracked'), kind: 'over', lines: [[tx('Tijd', 'Time'), formatTime(ms)], ['Hints', st.hints || 0]] });
  if (card && !won) {
    const line = h('p', { class: 'z-end-line ks-end-code' }, h('span', {}, tx('De code', 'The code')), ' ', codeRow());
    card.querySelector('h2')?.after(line);
  }
}

/** The status line; `spoken`, if given, is read out after it but not shown (each place's mark). */
function status(text, spoken = '') {
  const el = $('status');
  const fill = () => {
    el.textContent = text;
    if (spoken) el.append(' ', h('span', { class: 'sr-only' }, spoken));
  };
  // the same line twice (the same refused symbol) is still read out again
  if (el.textContent === (spoken ? `${text} ${spoken}` : text)) { el.textContent = ''; requestAnimationFrame(fill); return; }
  fill();
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.watch) return;
  const all = loadProgress(GAME, ctx.level, ctx.pick.id) ?? {};
  all[st.variant] = { guesses: st.rows.map((r) => r.guess), cur: st.cur, hints: st.hints, ms: Math.round(st.watch.value()), out: [...st.out] };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
