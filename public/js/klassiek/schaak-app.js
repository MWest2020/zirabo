// Schaak page (flag 'schaak', 'preview'; Mark, 24 Dec 2026: "chess and backgammon are coming right?";
// docs/plans/new-games-2026-12.md): chess against the computer with the full rules (schaak.js, from Bazibo):
// castling, taking in passing, promotion with a choice, check, mate, stalemate and the automatic draws
// (threefold repetition, fifty moves, too little material). You play white or black ("Speel als", in the
// switch with the levels); the board shows your side at the foot unless you turn it (Draai bord).
// Tap a piece (its moves get a dot, a capture a ring), then where it goes. The computer thinks in a worker
// (schaak-worker.js through think.js) with a budget of positions and time, so a slow phone never stalls.
// Levels: Makkelijk (free), Normaal and Sterk (full version). Tools: undo (your last move and the computer's
// answer), a hint (the move Normaal would play, as an arrow; counted in the end card), turn the board,
// resign (two taps). The move list folds open under the tools. A game is kept on the device as its moves and
// goes on where it was left. An endless game: new games only.
import { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, legalMoves, play, isCheck, kindOf, colorOf, squareName, isLight, moveText, sameMove, san, replay, FIFTY_PLIES } from './schaak.js';
import { LEVELS, LABELS, chooseMove, hintMove, mulberry32, seedOf, noteGame, PAGE_NODES, PAGE_MS } from './schaak-ai.js';
import { pieceSvg } from './schaak-pieces.js';
import { createThinker } from './think.js';
import { loadProgress, saveProgress, loadPref, savePref, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, puzzleUrl, stopwatch, puzzleFinished } from './shell.js';
import { randomSeed } from './rng.js';
import { tx, word, lang } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'schaak';
const CPU_DELAY = 350; // ms before the computer's move shows, so it feels like a turn
const SIDE_PREF = 'kant:schaak';
const PROMOS = [QUEEN, ROOK, BISHOP, KNIGHT];

const NAMES = {
  nl: { [PAWN]: ['pion', 'witte', 'zwarte'], [KNIGHT]: ['paard', 'wit', 'zwart'], [BISHOP]: ['loper', 'witte', 'zwarte'], [ROOK]: ['toren', 'witte', 'zwarte'], [QUEEN]: ['dame', 'witte', 'zwarte'], [KING]: ['koning', 'witte', 'zwarte'] },
  en: { [PAWN]: ['pawn', 'white', 'black'], [KNIGHT]: ['knight', 'white', 'black'], [BISHOP]: ['bishop', 'white', 'black'], [ROOK]: ['rook', 'white', 'black'], [QUEEN]: ['queen', 'white', 'black'], [KING]: ['king', 'white', 'black'] },
};
const pieceName = (p) => {
  const [name, w, b] = NAMES[lang() === 'en' ? 'en' : 'nl'][kindOf(p)];
  return `${colorOf(p) === WHITE ? w : b} ${name}`;
};

const st = {
  ctx: null,
  you: WHITE,
  cpu: BLACK,
  flip: false, // the board turned: the computer's side at the foot
  moves: [], // the game's moves from the start, as texts ('e2e4', 'e7e8q'): what is kept
  game: null, // the rules' game: { pos, keys, over }
  positions: [], // every position of the game, the start first
  played: [], // the moves played (objects)
  sans: [], // the moves in notation, in the page's language
  over: null, // the end: the rules' outcome, or a resignation
  hints: 0,
  last: null, // the last move (either side): its squares are tinted
  sel: -1, // the picked piece's square
  hint: null, // a move shown by the hint (arrow)
  promo: null, // { moves } while the promotion choice is open
  cursor: -1, // the keyboard's square
  busy: false, // the computer is thinking
  hinting: false,
  job: 0,
  done: false,
  resignArmed: 0,
  watch: null,
  thinker: null,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LEVELS, defaultLevel: 'makkelijk', flag: 'schaak', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LABELS);
  more();
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  const r = saved && saved.v === 1 && (saved.side === 'w' || saved.side === 'b') ? replay(saved.moves) : null;
  let ms = 0;
  if (r) {
    st.you = saved.side === 'b' ? BLACK : WHITE;
    st.flip = saved.flip === true;
    st.moves = saved.moves.slice();
    st.hints = Number.isInteger(saved.hints) && saved.hints >= 0 ? saved.hints : 0;
    if (Number.isFinite(saved.ms) && saved.ms >= 0) ms = saved.ms;
    load(r);
    if (saved.done && !st.game.over) st.over = { winner: saved.over?.winner === st.you ? st.you : other(st.you), reason: 'resign' };
    st.done = !!st.over;
  } else {
    st.you = loadPref(SIDE_PREF, 'w') === 'b' ? BLACK : WHITE;
    st.moves = [];
    load(replay([]));
  }
  st.cpu = other(st.you);
  st.thinker = createThinker({
    makeWorker: () => new Worker(new URL('./schaak-worker.js', import.meta.url), { type: 'module' }),
    onPage: (q) => {
      const g = replay(q.moves);
      if (!g) return null;
      noteGame(q.moves);
      const pos = g.positions[g.positions.length - 1];
      const opts = { history: g.positions.slice(0, -1), plies: g.played.length, nodes: PAGE_NODES, ms: PAGE_MS };
      return q.hint ? hintMove(pos, mulberry32(q.seed), opts) : chooseMove(pos, q.level, mulberry32(q.seed), opts);
    },
  });
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  $('themName').textContent = `Computer · ${word(LABELS[ctx.level])}`;
  $('youName').textContent = tx('Jij', 'You');
  // on a wide screen the move list stands open in the rail; on a phone it waits folded under the tools
  if (matchMedia('(min-width: 960px) and (min-aspect-ratio: 5/4)').matches) $('moves').open = true;
  bindSides();
  bindTools();
  bindKeys();
  build();
  render();
  if (st.over) finish(false);
  else {
    st.watch.start();
    if (st.game.pos.turn === st.cpu) cpuTurn();
  }
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

const other = (c) => (c === WHITE ? BLACK : WHITE);

/** Takes over a replayed game (replay()). */
function load(r) {
  st.game = r.game;
  st.positions = r.positions;
  st.played = r.played;
  st.sans = r.played.map((m, i) => san(r.positions[i], m, lang()));
  st.last = r.played.length ? r.played[r.played.length - 1] : null;
  st.over = r.game.over;
}

// ---------- building ----------

/** The bar under the game: "Nieuw spel" (a board game has games, not puzzles). */
function more() {
  renderMore(st.ctx);
  const b = $('newPuzzle');
  if (b) b.textContent = b.textContent.replace(/Nieuwe puzzel|New puzzle/, tx('Nieuw spel', 'New game'));
}

/** White at the foot (your side, unless the board is turned). */
const whiteBelow = () => (st.you === WHITE) !== st.flip;
/** The square shown at place `d` (0 top left .. 63 bottom right). */
const squareAt = (d) => (whiteBelow() ? d : 63 - d);

function build() {
  const board = $('board');
  board.textContent = '';
  const below = whiteBelow();
  $('panel').toggleAttribute('data-flip', st.flip);
  $('flipBtn').setAttribute('aria-pressed', String(st.flip));
  for (let d = 0; d < 64; d++) {
    const i = squareAt(d);
    const b = h('button', { type: 'button', class: `sk-sq ${isLight(i) ? 'sk-l' : 'sk-d'}`, 'data-sq': String(i), tabindex: '-1', role: 'gridcell' });
    // the coordinates: the rank on the left column, the file on the bottom row
    if (d % 8 === 0) b.append(h('span', { class: 'sk-rank', 'aria-hidden': 'true' }, squareName(i)[1]));
    if (d >= 56) b.append(h('span', { class: 'sk-file', 'aria-hidden': 'true' }, squareName(i)[0]));
    b.append(h('span', { class: 'sk-p', 'aria-hidden': 'true' }));
    b.addEventListener('click', () => tap(i));
    board.append(b);
  }
  // the hint's arrow over the squares (an SVG needs its own namespace: parsed, not made with h)
  const wrap = document.createElement('div');
  wrap.innerHTML = '<svg class="sk-arrow" id="arrow" viewBox="0 0 800 800" aria-hidden="true" focusable="false"></svg>';
  board.append(wrap.firstChild);
  if (st.cursor < 0) st.cursor = below ? 52 : 11; // your king's pawn
  // the dots of the side lines: the colours you and the computer play
  $('youDot').className = `sk-dot ${st.you === WHITE ? 'sk-w' : 'sk-b'}`;
  $('themDot').className = `sk-dot ${st.cpu === WHITE ? 'sk-w' : 'sk-b'}`;
}

// ---------- drawing ----------

const yourTurn = () => !st.done && !st.busy && !st.hinting && !st.promo && st.game.pos.turn === st.you;

function render() {
  const { pos } = st.game;
  const mine = yourTurn() ? legalMoves(pos) : [];
  const movable = new Set(mine.map((m) => m.from));
  const targets = new Map();
  if (st.sel >= 0) for (const m of mine) if (m.from === st.sel) targets.set(m.to, m);
  const lastSq = new Set(st.last ? [st.last.from, st.last.to] : []);
  const hintSq = new Set(st.hint ? [st.hint.from, st.hint.to] : []);
  // the king in check
  const checked = !st.done || st.over?.reason === 'mate' ? (isCheck(pos) ? pos.board.indexOf(pos.turn === WHITE ? KING : KING + 8) : -1) : -1;
  for (const el of $('board').querySelectorAll('.sk-sq')) {
    const i = Number(el.dataset.sq);
    const p = pos.board[i];
    const t = targets.get(i);
    const cls = ['sk-sq', isLight(i) ? 'sk-l' : 'sk-d', lastSq.has(i) && 'last', hintSq.has(i) && 'hint', i === st.sel && 'sel',
      t && (t.captured && p ? 'cap' : 'target'), i === checked && 'check', movable.has(i) && 'can'].filter(Boolean).join(' ');
    // only what changed is touched: a square's content swapped during a tap makes mobile Safari drop the click
    if (el.className !== cls) el.className = cls;
    const tab = i === st.cursor ? 0 : -1;
    if (el.tabIndex !== tab) el.tabIndex = tab;
    const holder = el.querySelector('.sk-p');
    const code = String(p);
    if (holder.dataset.p !== code) {
      holder.dataset.p = code;
      holder.innerHTML = p ? pieceSvg(kindOf(p), colorOf(p)) : '';
    }
    el.setAttribute('aria-label', label(i, p, t, movable.has(i)));
  }
  drawArrow();
  taken();
  moveList();
  $('thinking').hidden = !st.busy;
  $('yourTurn').hidden = !yourTurn();
  $('undoBtn').disabled = st.done || st.hinting || undoTarget() < 0;
  $('hintBtn').disabled = !yourTurn();
  $('resignBtn').disabled = st.done;
  if (yourTurn() && st.sel < 0 && !st.hint && !st.resignArmed && !st.promo) status(isCheck(pos) ? tx('Schaak! Zet je koning veilig.', 'Check! Get your king to safety.') : '');
}

function label(i, p, target, movable) {
  const where = squareName(i);
  if (!p) return target ? tx(`${where}, leeg, hierheen`, `${where}, empty, move here`) : tx(`${where}, leeg`, `${where}, empty`);
  const what = pieceName(p);
  if (target) return tx(`${where}, ${what}, slaan`, `${where}, ${what}, capture`);
  return `${where}, ${what}${movable ? tx(', kan zetten', ', can move') : ''}`;
}

/** The hint as an arrow from the piece to its square. */
function drawArrow() {
  const svg = $('arrow');
  if (!svg) return;
  if (!st.hint) {
    if (svg.childElementCount) svg.textContent = '';
    return;
  }
  const at = (i) => {
    const d = whiteBelow() ? i : 63 - i;
    return [(d % 8) * 100 + 50, Math.floor(d / 8) * 100 + 50];
  };
  const [x1, y1] = at(st.hint.from);
  const [x2, y2] = at(st.hint.to);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  // the shaft stops at the head; the head's tip in the middle of the square
  const hx = x2 - ux * 34;
  const hy = y2 - uy * 34;
  const px = -uy * 22;
  const py = ux * 22;
  svg.innerHTML = `<path class="sk-shaft" d="M${x1 + ux * 18} ${y1 + uy * 18}L${hx} ${hy}"/><path class="sk-head" d="M${x2} ${y2}L${hx + px} ${hy + py}L${hx - px} ${hy - py}z"/>`;
}

const START_COUNT = { [PAWN]: 8, [KNIGHT]: 2, [BISHOP]: 2, [ROOK]: 2, [QUEEN]: 1 };

/** The pieces each side has taken, small beside its name, and the lead in material (+3). */
function taken() {
  const board = st.game.pos.board;
  const count = { [WHITE]: {}, [BLACK]: {} };
  let worth = { [WHITE]: 0, [BLACK]: 0 };
  const VAL = { [PAWN]: 1, [KNIGHT]: 3, [BISHOP]: 3, [ROOK]: 5, [QUEEN]: 9 };
  for (const p of board) {
    if (!p || kindOf(p) === KING) continue;
    const c = colorOf(p);
    count[c][kindOf(p)] = (count[c][kindOf(p)] ?? 0) + 1;
    worth[c] += VAL[kindOf(p)];
  }
  const lost = (c) => [QUEEN, ROOK, BISHOP, KNIGHT, PAWN].flatMap((k) => Array(Math.max(0, START_COUNT[k] - (count[c][k] ?? 0))).fill(k));
  const draw = (id, by) => {
    const el = $(id);
    const victims = lost(other(by));
    const lead = worth[by] - worth[other(by)];
    const key = `${victims.join('')}:${lead}`;
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.innerHTML = victims.map((k) => pieceSvg(k, other(by), 'sk-mini')).join('') + (lead > 0 ? `<b class="sk-lead">+${lead}</b>` : '');
    el.setAttribute('aria-label', victims.length ? tx(`${victims.length} genomen`, `${victims.length} captured`) : '');
  };
  draw('youTaken', st.you);
  draw('themTaken', st.cpu);
}

/** The move list: one row per move number, white's and black's move; the last move in the summary. */
function moveList() {
  const list = $('moveList');
  const n = st.sans.length;
  if (list.dataset.n === String(n) && list.dataset.l === lang()) return;
  list.dataset.n = String(n);
  list.dataset.l = lang();
  list.textContent = '';
  // a game from the start: white moved first
  for (let k = 0; k < n; k += 2) {
    list.append(h('li', {}, h('span', { class: 'sk-no' }, `${k / 2 + 1}.`), h('span', {}, st.sans[k]), h('span', {}, st.sans[k + 1] ?? '')));
  }
  // "12. e4" after white's move, "12… e5" after black's
  $('movesLast').textContent = n ? `${Math.floor((n - 1) / 2) + 1}${n % 2 ? '.' : '…'} ${st.sans[n - 1]}` : '';
  if ($('moves').open) list.lastElementChild?.scrollIntoView({ block: 'nearest' });
}

function status(text) { $('status').textContent = text; }
function say(text) { $('say').textContent = text; }

// ---------- playing ----------

function tap(i) {
  st.cursor = i;
  // a tap beside the promotion card lets go of the pawn
  if (st.promo) { closePromotion(); st.sel = -1; render(); return; }
  if (!yourTurn()) return;
  disarm();
  const mine = legalMoves(st.game.pos);
  if (st.sel >= 0) {
    const options = mine.filter((m) => m.from === st.sel && m.to === i);
    if (options.length > 1) { choosePromotion(options); return; }
    if (options.length === 1) { yourMove(options[0]); return; }
    if (i === st.sel) { st.sel = -1; status(''); render(); return; }
  }
  if (mine.some((m) => m.from === i)) {
    st.sel = i;
    st.hint = null;
    status('');
    render();
    return;
  }
  const p = st.game.pos.board[i];
  st.sel = -1;
  render();
  if (p && colorOf(p) === st.you) {
    status(isCheck(st.game.pos) ? tx('Je staat schaak: dit stuk helpt niet.', 'You are in check: this piece has no legal moves.') : tx('Dit stuk kan nu niet zetten.', 'This piece has no legal moves.'));
  }
}

function disarm() {
  st.resignArmed = 0;
  $('resignBtn').setAttribute('aria-pressed', 'false');
}

/** A pawn on the last row: four buttons over the board (queen first); Escape or a tap beside lets go. */
function choosePromotion(options) {
  st.promo = { options };
  const box = $('promo');
  box.textContent = '';
  for (const k of PROMOS) {
    const m = options.find((x) => x.promo === k);
    if (!m) continue;
    const b = h('button', { type: 'button', class: 'sk-promo-btn', 'data-k': String(k), 'aria-label': NAMES[lang() === 'en' ? 'en' : 'nl'][k][0] });
    b.innerHTML = pieceSvg(k, st.you);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!st.promo) return;
      closePromotion();
      disarm();
      yourMove(m);
      focusCursor();
    });
    box.append(b);
  }
  const cancel = h('button', { type: 'button', class: 'sk-promo-x', 'aria-label': tx('Terug', 'Back') }, '×');
  cancel.addEventListener('click', (e) => { e.stopPropagation(); closePromotion(); st.sel = -1; render(); focusCursor(); });
  box.append(cancel);
  box.hidden = false;
  render(); // the tools wait while the card is open
  status(tx('Je pion is aan de overkant: kies een stuk.', 'Your pawn has reached the last rank: choose a piece to promote to.'));
  box.querySelector('button')?.focus();
}

/** The keyboard's square gets the focus back (after the promotion card). */
function focusCursor() {
  $('board').querySelector(`[data-sq="${st.cursor}"]`)?.focus({ preventScroll: true });
}

function closePromotion() {
  st.promo = null;
  $('promo').hidden = true;
  status('');
}

function yourMove(m) {
  st.hinting = false;
  st.sel = -1;
  st.hint = null;
  apply(m);
  if (!st.over) cpuTurn();
}

function apply(m) {
  const before = st.game.pos;
  const text = san(before, m, lang());
  st.game = play(st.game, m);
  st.moves.push(moveText(m));
  st.positions.push(st.game.pos);
  st.played.push(m);
  st.sans.push(text);
  st.last = m;
  st.over = st.game.over;
  const who = colorOf(m.piece) === st.you ? tx('Jij', 'You') : 'Computer';
  say(`${who}: ${text}`);
  if (colorOf(m.piece) === st.cpu && isCheck(st.game.pos) && !st.over) status(tx('Schaak! Zet je koning veilig.', 'Check! Get your king to safety.'));
  render();
  persist();
  if (st.over) finish(true);
}

function cpuTurn() {
  st.busy = true;
  render();
  const job = ++st.job;
  const started = performance.now();
  const req = { moves: st.moves.slice(), level: st.ctx.level, seed: seedOf(st.ctx.pick.seed, st.moves.length) };
  st.thinker.ask(job, req).then((move) => {
    if (job !== st.job) return; // undone, resigned or a new game meanwhile
    const wait = Math.max(0, CPU_DELAY - (performance.now() - started));
    setTimeout(() => {
      if (job !== st.job) return;
      st.busy = false;
      // a move the rules know (never trust a reply blindly)
      const legal = legalMoves(st.game.pos);
      apply(legal.find((m) => move && sameMove(m, move)) ?? legal[0]);
    }, wait);
  });
}

/** How many moves stay after an undo: back to before your last move; -1 when there is none to take back. */
function undoTarget() {
  for (let i = st.moves.length - 1; i >= 0; i--) if (st.positions[i].turn === st.you) return i;
  return -1;
}

// ---------- tools ----------

function bindTools() {
  $('undoBtn').addEventListener('click', () => {
    const k = undoTarget();
    if (st.done || st.hinting || k < 0) return;
    st.job += 1;
    st.thinker.cancel();
    st.busy = false;
    st.moves = st.moves.slice(0, k);
    load(replay(st.moves));
    st.sel = -1;
    st.hint = null;
    if (st.promo) closePromotion();
    disarm();
    status('');
    render();
    persist();
  });
  $('hintBtn').addEventListener('click', () => {
    if (!yourTurn()) return;
    disarm();
    // the move the Normaal computer would play for you, in the worker
    st.hinting = true;
    st.sel = -1;
    status(tx('Even kijken…', 'Thinking…'));
    render();
    const job = ++st.job;
    st.thinker.ask(job, { moves: st.moves.slice(), level: 'normaal', hint: true, seed: seedOf(st.ctx.pick.seed, 1000 + st.moves.length) }).then((move) => {
      if (job !== st.job) return;
      st.hinting = false;
      const m = legalMoves(st.game.pos).find((x) => move && sameMove(x, move));
      if (!m) { status(''); render(); return; }
      st.hints += 1;
      st.hint = m;
      render();
      status(tx(`Hint: ${san(st.game.pos, m, 'nl')}, van ${squareName(m.from)} naar ${squareName(m.to)}.`, `Hint: ${san(st.game.pos, m, 'en')}, from ${squareName(m.from)} to ${squareName(m.to)}.`));
      persist();
    });
  });
  $('flipBtn').addEventListener('click', () => {
    st.flip = !st.flip;
    build();
    render();
    persist();
  });
  $('resignBtn').addEventListener('click', () => {
    if (st.done) return;
    // twice, so a stray tap never ends a game
    if (!st.resignArmed || Date.now() - st.resignArmed > 5000) {
      st.resignArmed = Date.now();
      $('resignBtn').setAttribute('aria-pressed', 'true');
      status(tx('Tik nog eens op de vlag om op te geven.', 'Tap the flag again to resign.'));
      return;
    }
    st.job += 1;
    st.thinker.cancel();
    st.busy = false;
    st.hinting = false;
    if (st.promo) closePromotion();
    st.over = { winner: st.cpu, reason: 'resign' };
    finish(true);
  });
  $('moves').addEventListener('toggle', () => { if ($('moves').open) $('moveList').lastElementChild?.scrollIntoView({ block: 'nearest' }); });
}

/** "Speel als": white or black; another side starts a new game (the side is kept for the next ones). */
function bindSides() {
  for (const b of $('sides').querySelectorAll('button')) {
    const side = b.dataset.side;
    b.setAttribute('aria-pressed', String((side === 'b') === (st.you === BLACK)));
    b.addEventListener('click', () => {
      savePref(SIDE_PREF, side);
      if ((side === 'b') === (st.you === BLACK)) return;
      location.replace(puzzleUrl(GAME, st.ctx.level, { seed: randomSeed() }));
    });
  }
}

function bindKeys() {
  const board = $('board');
  board.addEventListener('keydown', (e) => {
    const go = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (go) {
      e.preventDefault();
      // in the board's own view: up is up on the screen
      const d = whiteBelow() ? st.cursor : 63 - st.cursor;
      const r = Math.floor(d / 8) + go[0];
      const c = (d % 8) + go[1];
      if (r < 0 || r > 7 || c < 0 || c > 7) return;
      st.cursor = squareAt(r * 8 + c);
      render();
      board.querySelector(`[data-sq="${st.cursor}"]`)?.focus();
      return;
    }
    if (e.key === 'Escape' && st.promo) { closePromotion(); st.sel = -1; render(); return; }
    if (e.key === 'Escape' && st.sel >= 0) { st.sel = -1; status(''); render(); }
  });
  $('promo').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closePromotion(); st.sel = -1; render(); board.querySelector(`[data-sq="${st.cursor}"]`)?.focus(); }
  });
}

// ---------- the end ----------

function finish(fresh) {
  st.done = true;
  st.sel = -1;
  st.hint = null;
  st.watch.stop();
  const ms = st.watch.value();
  $('timer').textContent = formatTime(ms);
  puzzleFinished(st.ctx);
  persist();
  const o = st.over;
  const won = o?.winner === st.you;
  $('app').dataset.done = won ? 'won' : 'true';
  render();
  bindLevels(st.ctx, LABELS);
  more();
  $('tools').hidden = true;
  if (!fresh) return;
  const title = o?.draw ? tx('Remise', 'Draw') : won ? tx('Gewonnen', 'You won') : tx('Verloren', 'You lost');
  const why = {
    mate: won ? tx('Schaakmat: de computer kan niets meer.', 'Checkmate: the computer has no way out.') : tx('Schaakmat: je koning kan nergens heen.', 'Checkmate: your king has no way out.'),
    stalemate: tx('Pat: wie aan zet is kan niet zetten, maar staat niet schaak.', 'Stalemate: the side to move has no legal moves, but is not in check.'),
    material: tx('Te weinig stukken om nog mat te zetten.', 'Insufficient material to checkmate.'),
    repeat: tx('Dezelfde stand voor de derde keer.', 'Threefold repetition: the same position three times.'),
    fifty: tx(`${FIFTY_PLIES / 2} zetten zonder slaan of pionzet.`, `${FIFTY_PLIES / 2} moves without a capture or a pawn move.`),
    resign: tx('Je hebt opgegeven.', 'You resigned.'),
  }[o?.reason] ?? '';
  const yours = st.played.filter((m) => colorOf(m.piece) === st.you).length;
  const lines = [[tx('Zetten', 'Moves'), yours], [tx('Tijd', 'Time'), formatTime(ms)]];
  if (st.hints) lines.push([tx('Hints', 'Hints'), st.hints]);
  showEnd({ title, lines, kind: won ? 'won' : 'over', note: why });
  const again = $('endNew');
  if (again) again.textContent = tx('Nieuw spel', 'New game');
  say(`${title}. ${why}`);
  status(why);
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.game || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    v: 1,
    side: st.you === BLACK ? 'b' : 'w',
    flip: st.flip,
    moves: st.moves,
    hints: st.hints,
    ms: Math.round(st.watch.value()),
    done: st.done,
    over: st.over ?? null,
  });
}

if (typeof document !== 'undefined' && document.getElementById('board')) boot();
