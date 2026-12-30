// Lichtspoor page (flag 'lichtspoor'): a round of tries on one board. Start shows the trail: the tiles light up
// one by one, calmly (one a second, a soft fade in and out, never a blink); then the player taps them again, in
// the same order (Vooruit) or from the last to the first (Achterstevoren, the switch beside the levels). Each tap
// shows its number on the tile; Wis takes the last one back; Klaar checks. Right: one tile more. A miss: one more
// try at that length; a second miss in a row ends the round, with a card (the longest trail, the tries). No clock
// unless the player turns it on, the longest trail kept on this device only when the player keeps progress
// (kijken.js). The method is named after the first answer, and on the card.
import { LICHT_LEVELS, LICHT_LABELS, MODES, BOARDS, PACE, makeBoard, trailAt, expected, isRight, replay } from './lichtspoor.js';
import { loadProgress, saveProgress, markDone, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { msg } from './lang.js';
import { showEnd } from './endcard.js';
import { clockSwitch, progressSwitch, progressOn } from './kijken.js';
import { record } from './groei.js';

const GAME = 'lichtspoor';
const SPAN = 'span:lichtspoor'; // the longest trail per level and order, only while the player keeps progress

const st = {
  ctx: null,
  mode: 'vooruit',
  board: null,
  answers: [], // true / false per try of this round
  state: null, // lichtspoor.js replay(): len, miss, best, trials, over
  seq: [], // the trail of the try on the board now
  taps: [],
  phase: 'ready', // 'ready' (Start), 'show' (the trail lights up), 'input' (tapping), 'result' (the verdict), 'over'
  timers: [],
  lastTap: { i: -1, t: 0 }, // a bounce on a phone (the same tile again within 300 ms) is no second tap
  checkedAt: 0, // Volgende waits a moment after Klaar, so a double tap never skips the verdict
  complete: false,
  watch: null,
  clock: null,
};

const backwards = () => st.mode === 'achteruit';

// ---------- start ----------

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LICHT_LEVELS, defaultLevel: 'makkelijk', flag: 'lichtspoor', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  const want = loadPref('lichtspoor:mode', 'vooruit');
  st.mode = MODES.includes(want) ? want : 'vooruit';
  $('app').dataset.mode = st.mode;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LICHT_LABELS);
  renderMore(ctx);
  bindModes();
  st.board = makeBoard(ctx.pick.seed, ctx.level);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id)?.[st.mode];
  st.answers = Array.isArray(saved?.answers) ? saved.answers.filter((a) => typeof a === 'boolean') : [];
  st.state = replay(ctx.level, st.answers);
  st.answers = st.answers.slice(0, st.state.trials.length);
  const lastTaps = Array.isArray(saved?.taps) ? saved.taps.filter((t) => Number.isInteger(t) && t >= 0 && t < st.board.tiles.length) : [];
  st.complete = saved?.done === true;
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
  // turned on after a round: that round's longest trail is kept too; on or off, the card's line follows
  progressSwitch($('progressBtn'), (on) => {
    if (st.complete && on) keepBest();
    if (st.phase === 'over') bestLine();
  });
  buildBoard();
  $('goBtn').addEventListener('click', go);
  $('undoBtn').addEventListener('click', undo);
  $('doneBtn').addEventListener('click', check);
  bindKeys();
  window.addEventListener('pagehide', persist);
  // a trail shown while the player looks away (the menu, the how-to card, another app) is shown again from the start
  const interrupt = () => { if (st.phase === 'show') { st.watch.rest(); ready(); status(msg('Het spoor werd onderbroken. Druk op Start om het opnieuw te zien.')); } };
  document.addEventListener('zb:how', (e) => { if (e.detail === 'open') interrupt(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); });
  if (st.state.over) {
    // a finished round opened again: its last try stays on the board under the card
    st.seq = trailOf(st.state.trials.length - 1);
    st.taps = lastTaps.length === st.seq.length ? lastTaps : [];
    finish();
  } else {
    // a try is never resumed half-way: the trail of this try shows again from the start
    if (st.answers.length) $('method').hidden = false;
    ready();
  }
  $('app').dataset.ready = 'true';
}

function bindModes() {
  for (const b of $('modes').querySelectorAll('button')) {
    const m = b.dataset.mode;
    b.setAttribute('aria-pressed', String(m === st.mode));
    b.setAttribute('aria-label', m === 'vooruit' ? msg('Vooruit: tik in dezelfde volgorde') : msg('Achterstevoren: tik van de laatste naar de eerste'));
    b.addEventListener('click', () => {
      if (m === st.mode) return;
      persist();
      savePref('lichtspoor:mode', m);
      location.reload();
    });
  }
}

/** The trail of try `i` of this round (its length from the answers before it). */
function trailOf(i) {
  return trailAt(st.ctx.pick.seed, st.ctx.level, st.mode, st.answers, i);
}

// ---------- the board ----------

function buildBoard() {
  const board = $('board');
  board.textContent = '';
  board.dataset.tiles = String(st.board.tiles.length);
  st.board.tiles.forEach((t, i) => {
    const b = h('button', { type: 'button', class: 'lsp-tile', 'data-i': i },
      h('span', { class: 'lsp-num', 'aria-hidden': 'true' }));
    b.style.left = `${((t.x - t.size / 2) * 100).toFixed(3)}%`;
    b.style.top = `${((t.y - t.size / 2) * 100).toFixed(3)}%`;
    b.style.width = `${(t.size * 100).toFixed(3)}%`;
    b.style.height = `${(t.size * 100).toFixed(3)}%`;
    b.addEventListener('click', () => tap(i));
    board.append(b);
  });
  paint();
}

const tiles = () => [...$('board').children];

/** Every tile's look and words for the phase: its number when tapped or when the right order is shown. */
function paint() {
  const done = st.phase === 'result' || st.phase === 'over';
  const want = done ? expected(st.seq, st.mode) : [];
  const right = done && isRight(st.seq, st.mode, st.taps);
  for (const b of tiles()) {
    const i = Number(b.dataset.i);
    const tapAt = st.taps.indexOf(i);
    const wantAt = want.indexOf(i);
    const num = b.querySelector('.lsp-num');
    b.classList.remove('lit');
    b.classList.toggle('tapped', !done && tapAt >= 0);
    // afterwards: the right order on the board, each tile with its number; a wrong tap marked apart
    b.classList.toggle('good', done && wantAt >= 0 && (right || st.taps[wantAt] === i));
    b.classList.toggle('want', done && wantAt >= 0 && !right && st.taps[wantAt] !== i);
    b.classList.toggle('miss', done && !right && tapAt >= 0 && wantAt !== tapAt);
    num.textContent = done ? (wantAt >= 0 ? String(wantAt + 1) : tapAt >= 0 ? '✗' : '') : tapAt >= 0 ? String(tapAt + 1) : '';
    // before and during the trail no tile can be tapped; afterwards they stay in the tab order (their names say
    // the right order) but a tap does nothing
    b.disabled = st.phase === 'ready' || st.phase === 'show';
    if (done) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    let label = msg('vakje {n}', { n: i + 1 });
    if (!done && tapAt >= 0) label = msg('vakje {n}, getikt als {k}', { n: i + 1, k: tapAt + 1 });
    if (done && wantAt >= 0) label = msg('vakje {n}: nummer {k} in de goede volgorde', { n: i + 1, k: wantAt + 1 });
    else if (done && tapAt >= 0) label = msg('vakje {n}: hoorde niet bij het spoor', { n: i + 1 });
    b.setAttribute('aria-label', label);
  }
  $('board').dataset.phase = st.phase;
}

// ---------- a try ----------

/** Before a try: the board at rest, the line says what comes, Start shows the trail. */
function ready() {
  stopShow();
  st.phase = 'ready';
  st.taps = [];
  st.seq = trailOf(st.state.trials.length);
  info();
  paint();
  tools();
  const n = st.state.len;
  status(st.state.miss
    ? msg('Nog een kans met {n} vakjes. Druk op Start en kijk goed.', { n })
    : msg('{n} vakjes lichten één voor één op. Druk op Start en kijk goed.', { n }));
}

/** The line over the board: the length of this try and the order, a second try said as such. */
function info() {
  const n = st.state.len;
  const order = backwards() ? msg('achterstevoren') : msg('vooruit');
  $('info').textContent = st.state.miss ? msg('{n} vakjes · {order} · tweede kans', { n, order }) : msg('{n} vakjes · {order}', { n, order });
}

function go() {
  if (st.phase === 'show') return;
  if (st.phase === 'ready') show();
  else if (st.phase === 'result') {
    if (performance.now() - st.checkedAt < 400) return;
    // Volgende shows the next trail at once (the pause before its first tile gives time to look)
    if (st.state.over) finish();
    else { ready(); show(); }
  }
}

/** The trail lights up: one tile a second, a soft fade in and out (lichtspoor.css); taps wait till it is over. */
function show() {
  stopShow();
  st.phase = 'show';
  st.watch.start();
  paint();
  tools();
  status(msg('Kijk goed…'));
  const els = tiles();
  let t = PACE.lead;
  st.seq.forEach((i) => {
    st.timers.push(setTimeout(() => {
      els[i].classList.add('lit');
      say(msg('vakje {n}', { n: i + 1 }));
    }, t));
    st.timers.push(setTimeout(() => els[i].classList.remove('lit'), t + PACE.on));
    t += PACE.on + PACE.off;
  });
  st.timers.push(setTimeout(startInput, t - PACE.off + 200));
}

function stopShow() {
  for (const id of st.timers) clearTimeout(id);
  st.timers = [];
  for (const b of tiles()) b.classList.remove('lit');
  say('');
}

function startInput() {
  st.timers = [];
  st.phase = 'input';
  st.taps = [];
  say('');
  paint();
  tools();
  const n = st.seq.length;
  status(backwards()
    ? msg('Tik de {n} vakjes achterstevoren na: de laatste eerst.', { n })
    : msg('Tik de {n} vakjes na, in dezelfde volgorde.', { n }));
  // a keyboard goes on from the first tile
  if (document.activeElement === $('goBtn') || document.activeElement === document.body) tiles()[0]?.focus({ preventScroll: true });
}

function tap(i) {
  if (st.phase !== 'input') return;
  const now = performance.now();
  // a bounce would take the tap just made back: only then is it ignored
  const bounce = st.lastTap.i === i && now - st.lastTap.t < 300 && st.taps.at(-1) === i;
  st.lastTap = { i, t: now };
  if (bounce) return;
  const at = st.taps.indexOf(i);
  if (at >= 0) {
    // the last tap tapped again takes it back; an earlier one stays
    if (at === st.taps.length - 1) undo();
    else status(msg('Elk vakje komt maar één keer voor. Wis haalt de laatste tik weg.'));
    return;
  }
  if (st.taps.length >= st.seq.length) {
    status(msg('Alle {n} getikt. Druk op Klaar, of Wis.', { n: st.seq.length }));
    return;
  }
  st.taps.push(i);
  paint();
  tools();
  if (st.taps.length === st.seq.length) {
    status(msg('Alle {n} getikt. Druk op Klaar, of Wis.', { n: st.seq.length }));
    // a keyboard goes on to Klaar
    if (document.activeElement?.classList?.contains('lsp-tile')) $('doneBtn').focus({ preventScroll: true });
  }
  else status(msg('{k} van {n} getikt.', { k: st.taps.length, n: st.seq.length }));
}

function undo() {
  if (st.phase !== 'input' || !st.taps.length) return;
  st.taps.pop();
  paint();
  tools();
  status(msg('{k} van {n} getikt.', { k: st.taps.length, n: st.seq.length }));
}

function check() {
  if (st.phase !== 'input' || st.taps.length !== st.seq.length) return;
  const right = isRight(st.seq, st.mode, st.taps);
  const n = st.seq.length;
  st.checkedAt = performance.now();
  st.answers.push(right);
  st.state = replay(st.ctx.level, st.answers);
  st.phase = 'result';
  if (st.state.over) complete();
  persist();
  paint();
  tools();
  $('method').hidden = false;
  const max = BOARDS[st.ctx.level].max;
  let line;
  if (right && st.state.over) line = msg('Goed! Dat was het langste spoor: {n} vakjes.', { n: max });
  else if (right) line = msg('Goed! Nu {n} vakjes.', { n: st.state.len });
  else if (st.state.over) line = msg('Net niet. De nummers tonen de goede volgorde. De ronde is klaar.');
  else line = msg('Net niet. De nummers tonen de goede volgorde. Nog een kans met {n} vakjes.', { n });
  $('app').dataset.right = String(right);
  status(line);
  $('goBtn').focus({ preventScroll: true });
}

/** The row at the foot: Start (or Volgende, Uitslag), or Wis and Klaar while tapping. */
function tools() {
  const input = st.phase === 'input';
  $('undoBtn').hidden = !input;
  $('doneBtn').hidden = !input;
  $('goBtn').hidden = input;
  $('undoBtn').disabled = !st.taps.length;
  $('doneBtn').disabled = st.taps.length !== st.seq.length;
  // during the trail Start keeps the focus (aria-disabled, not disabled: the focus does not fall to the page)
  $('goBtn').setAttribute('aria-disabled', String(st.phase === 'show'));
  $('goBtn').textContent = st.phase === 'show' ? msg('Kijk…')
    : st.phase === 'result' ? (st.state.over ? msg('Uitslag') : msg('Volgende'))
      : msg('Start');
}

// ---------- the end of a round ----------

/**
 * The round is over: the clock stops, the round counts as played (the tile starts a new one), the longest trail
 * is kept when the player keeps progress. Once only (kept in the saved state), so a reload counts nothing twice.
 */
function complete() {
  if (st.complete) return;
  st.complete = true;
  const { ctx } = st;
  const ms = st.watch.stop();
  if (ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  keepBest();
  // Groei: the round's tries and its longest trail, per order (no time: the trail itself sets the pace)
  const trials = st.state.trials ?? [];
  record(GAME, backwards() ? `${ctx.level}:achteruit` : ctx.level, { n: trials.length, r: trials.filter((t) => t.right).length, best: st.state.best });
}

/** Keeps this round's longest trail on this device, only while the player keeps progress (kijken.js). */
function keepBest() {
  if (!progressOn()) return;
  const all = loadPref(SPAN, {});
  const key = `${st.ctx.level}:${st.mode}`;
  const kept = all && typeof all === 'object' ? all : {};
  if ((Number(kept[key]) || 0) < st.state.best) savePref(SPAN, { ...kept, [key]: st.state.best });
}

function finish() {
  stopShow();
  complete();
  const { ctx } = st;
  puzzleFinished(ctx);
  st.phase = 'over';
  paint();
  tools();
  $('goBtn').hidden = true;
  $('method').hidden = false;
  $('app').dataset.done = 'true';
  persist();
  const best = st.state.best;
  const tries = st.state.trials.length;
  const right = st.state.trials.filter((t) => t.right).length;
  const max = BOARDS[ctx.level].max;
  const note = best === 0
    ? msg('Deze ronde nog geen spoor goed. De volgende begint weer kort.')
    : best >= max
      ? msg('Alles goed, tot het langste spoor van {n} vakjes.', { n: max })
      : backwards()
        ? msg('Je tikte een spoor van {n} vakjes achterstevoren na.', { n: best })
        : msg('Je tikte een spoor van {n} vakjes na.', { n: best });
  const lines = [[msg('Langste spoor'), msg('{n} {n|vakje|vakjes}', { n: best })], [msg('Pogingen goed'), msg('{n} van {all}', { n: right, all: tries })]];
  if (st.clock.on()) lines.push([msg('Tijd'), formatTime(st.watch.value())]);
  const card = showEnd({ title: msg('Ronde klaar'), lines, kind: best > 0 ? 'won' : 'over', note });
  const peek = card?.querySelector('#endPeek');
  if (peek) peek.textContent = msg('Bord bekijken');
  // the method stands under the board (since the first answer); on a phone the card has no room for it as well.
  // The longest trail kept on this device: one more row of the card's list (a sentence would not fit a phone)
  const row = h('p', { class: 'z-end-line', id: 'bestLine', hidden: '' }, h('span', {}, msg('Langste op dit toestel')), ' ', h('strong', {}));
  const rows = card?.querySelectorAll('.z-end-line');
  if (rows?.length) rows[rows.length - 1].after(row);
  bestLine();
  bindLevels(ctx, LICHT_LABELS);
  renderMore(ctx);
}

/** Under the card: the longest trail on this device at this level and order, only while progress is kept. */
function bestLine() {
  const on = progressOn();
  const all = loadPref(SPAN, {});
  const n = Number(all?.[`${st.ctx.level}:${st.mode}`]) || 0;
  const text = !on ? '' : backwards()
    ? msg('Je langste spoor op dit niveau, achterstevoren (dit toestel): {n}.', { n })
    : msg('Je langste spoor op dit niveau, vooruit (dit toestel): {n}.', { n });
  // on the card while it is open (the line under the board hides behind it), under the board once it steps aside
  const line = $('bestLine');
  if (line) {
    line.querySelector('strong').textContent = msg('{n} {n|vakje|vakjes}', { n });
    line.hidden = !on;
  }
  status(text);
}

// ---------- keys ----------

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || $('endCard')) return;
    const k = e.key;
    if (st.phase === 'input') {
      // 1-9 tap the tiles in reading order (on the board of nine)
      if (/^[1-9]$/.test(k) && st.board.tiles.length <= 9) { e.preventDefault(); tiles()[Number(k) - 1]?.focus({ preventScroll: true }); tap(Number(k) - 1); return; }
      if (k === 'Backspace') { e.preventDefault(); undo(); return; }
      // Enter on a tile taps it (its own click); elsewhere it checks a complete trail
      if (k === 'Enter' && st.taps.length === st.seq.length && !e.target?.closest?.('button, a')) { e.preventDefault(); check(); }
    }
  });
}

function status(text) { $('status').textContent = text; }
/** Says a lit tile for a screen reader (the trail in words); empty once the trail is over. */
function say(text) { $('say').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx) return;
  const was = loadProgress(GAME, ctx.level, ctx.pick.id);
  const all = was && typeof was === 'object' && !Array.isArray(was) ? was : {};
  // the taps of the last try, so a finished round reopened shows them as they were
  const taps = st.phase === 'result' || st.phase === 'over' ? st.taps : [];
  all[st.mode] = { answers: st.answers, taps, ms: Math.round(st.watch?.value() ?? 0), done: st.complete === true };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
