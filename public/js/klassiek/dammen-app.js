// Dammen page (flag 'dammen', 'preview'; Mark, 22 Dec 2026, docs/plans/new-games-2026-12.md): draughts against the
// computer on 8×8 with the international rules (Brazilian draughts; dammen.js). One board (Mark, 22 Dec: "dammen
// 8 x 8. niet 10x10"). You play the light men and move first.
// Tap one of your men (the ones that must take are lit), then where it goes; a multi-capture is tapped jump by
// jump, the men it takes fade, and its path shows. The computer thinks in a worker (dammen-worker.js, think.js)
// with a budget, so a slow phone never stalls. Levels: Makkelijk (free), Normaal and Sterk (full
// version). Tools: undo (your last move and the computer's answer), a hint (the move Normaal would play),
// resign. A game is kept on the device and goes on where it was left. An endless game: new games only.
// Engine from Bazibo (MIT, same maker): dammen.js, dammen-ai.js, dammen-worker.js, think.js.
import { VARIANTS, BOARD, legalMoves, newGame, play, countPieces, owner, isKing, isDark, sameMove, QUIET_LIMIT, pickTargets, validSaved } from './dammen.js';
import { LEVELS, LABELS, chooseMove, mulberry32, seedOf, PAGE_NODES } from './dammen-ai.js';
import { createThinker } from './think.js';
import { loadProgress, saveProgress, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { msg, tx, word } from './lang.js';
import { showEnd } from './endcard.js';

const GAME = 'dammen';
const YOU = 1;
const CPU = 2;
const CPU_DELAY = 350; // ms before the computer's move shows, so it feels like a turn
const MAX_UNDO = 60;

const st = {
  ctx: null,
  cfg: BOARD,
  g: null, // the rules' game: { board, turn, seen, quiet, over }
  history: [], // games before each of the player's moves (undo)
  plies: 0, // moves played (both sides)
  yourMoves: 0,
  hints: 0,
  last: null, // the last move (either side): its squares are tinted
  sel: null, // { from, steps: [] }
  hint: null, // a move shown by the hint
  cursor: -1, // the keyboard's square
  busy: false, // the computer is thinking
  job: 0,
  done: false,
  resignArmed: 0,
  watch: null,
  thinker: null,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: LEVELS, defaultLevel: 'makkelijk', flag: 'dammen', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, LABELS);
  more();
  const saved = validSaved(loadProgress(GAME, ctx.level, ctx.pick.id));
  let ms = 0;
  if (saved) {
    st.cfg = saved.cfg;
    st.g = saved.game;
    const p = loadProgress(GAME, ctx.level, ctx.pick.id);
    const n = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);
    st.plies = n(p.plies);
    st.yourMoves = n(p.yourMoves);
    st.hints = n(p.hints);
    if (Array.isArray(p.history)) {
      st.history = p.history.map((x) => validSaved({ bord: st.cfg.id, g: x })?.game).filter(Boolean).slice(-MAX_UNDO);
    }
    if (p.last && Array.isArray(p.last.path)) st.last = { from: p.last.from, to: p.last.to, path: p.last.path, captured: p.last.captured ?? [] };
    if (Number.isFinite(p.ms) && p.ms >= 0) ms = p.ms;
    st.done = !!p.done;
    // a game that ended by resigning (the rules would see it go on)
    if (st.done && !st.g.over) st.g.over = p.over?.winner === YOU ? { winner: YOU, reason: 'resign' } : { winner: CPU, reason: 'resign' };
  } else {
    st.cfg = BOARD;
    st.g = newGame(st.cfg);
  }
  st.thinker = createThinker({
    makeWorker: () => new Worker(new URL('./dammen-worker.js', import.meta.url), { type: 'module' }),
    onPage: (r) => chooseMove(r.board, VARIANTS[r.variant], r.player, r.level, mulberry32(r.seed), { nodes: PAGE_NODES }),
  });
  st.watch = stopwatch(ms, (t) => { $('timer').textContent = formatTime(t); });
  $('themName').textContent = `${msg('Computer')} · ${word(LABELS[ctx.level])}`;
  $('youName').textContent = msg('Jij');
  bindTools();
  bindKeys();
  build();
  render();
  if (st.g.over) finish(false);
  else {
    st.watch.start();
    if (st.g.turn === CPU) cpuTurn();
  }
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
}

// ---------- building ----------

/** The bar under the game: "Nieuw spel" (a board game has games, not puzzles). */
function more() {
  renderMore(st.ctx);
  const b = $('newPuzzle');
  if (b) b.textContent = b.textContent.replace(msg('Nieuwe puzzel'), msg('Nieuw spel')).replace(/Nieuwe puzzel|New puzzle/, msg('Nieuw spel'));
}

function build() {
  const board = $('board');
  board.textContent = '';
  const n = st.cfg.size;
  board.dataset.n = String(n);
  board.style.setProperty('--n', String(n));
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    if (!isDark(st.cfg, i)) {
      board.append(h('span', { class: 'dm-sq dm-l', 'aria-hidden': 'true' }));
      continue;
    }
    const b = h('button', { type: 'button', class: 'dm-sq dm-d', 'data-i': String(i), tabindex: '-1', role: 'gridcell' });
    b.addEventListener('click', () => tap(i));
    board.append(b);
    if (st.cursor < 0 && r === n - 1) st.cursor = i;
  }
}

// ---------- drawing ----------

const squareName = (i) => {
  const n = st.cfg.size;
  return `${String.fromCharCode(97 + (i % n))}${n - Math.floor(i / n)}`;
};

function render() {
  const { board } = st.g;
  const mine = st.done || st.busy || st.g.turn !== YOU ? [] : legalMoves(board, st.cfg, YOU);
  const mustTake = mine.length && mine[0].captured.length;
  const movable = new Set(mine.map((m) => m.from));
  const pick = st.sel ? pickTargets(mine, st.sel.from, st.sel.steps) : { targets: [] };
  const targets = new Set(pick.targets);
  const stepped = new Set(st.sel?.steps ?? []);
  // the men a chosen capture takes so far: faded
  const taking = new Set();
  if (st.sel?.steps.length) {
    const m = mine.find((x) => x.from === st.sel.from && st.sel.steps.every((s, k) => x.path[k] === s));
    if (m) for (const c of m.captured.slice(0, st.sel.steps.length)) taking.add(c);
  }
  const lastSq = new Set(st.last ? [st.last.from, st.last.to] : []);
  const hintSq = new Set(st.hint ? [st.hint.from, ...st.hint.path] : []);
  for (const el of $('board').querySelectorAll('.dm-d')) {
    const i = Number(el.dataset.i);
    const v = board[i];
    const at = st.sel && (st.sel.steps.length ? st.sel.steps[st.sel.steps.length - 1] : st.sel.from) === i;
    // only what changed is touched: a square's content swapped during a tap makes mobile Safari drop the click
    const cls = ['dm-sq', 'dm-d', lastSq.has(i) && 'last', targets.has(i) && 'target', stepped.has(i) && 'step', hintSq.has(i) && 'hint'].filter(Boolean).join(' ');
    if (el.className !== cls) el.className = cls;
    const tab = i === st.cursor ? 0 : -1;
    if (el.tabIndex !== tab) el.tabIndex = tab;
    // the moving man stands where the taps took it
    const shown = at && st.sel?.steps.length ? board[st.sel.from] : st.sel && i === st.sel.from && st.sel.steps.length ? 0 : v;
    const man = shown ? `dm-man dm-${owner(shown) === YOU ? 'light' : 'dark'}${isKing(shown) ? ' king' : ''}${at ? ' picked' : ''}${taking.has(i) ? ' taken' : ''}${!st.sel && mustTake && movable.has(i) ? ' must' : ''}` : '';
    const cur = el.firstElementChild;
    if (!man) { if (cur) cur.remove(); }
    else if (!cur) el.append(h('span', { class: man, 'aria-hidden': 'true' }));
    else if (cur.className !== man) cur.className = man;
    el.setAttribute('aria-label', label(i, shown, targets.has(i), movable.has(i)));
  }
  const [, you, them] = countPieces(board);
  $('youCount').textContent = msg('{you} {you|schijf|schijven}', { you });
  $('themCount').textContent = msg('{them} {them|schijf|schijven}', { them });
  $('thinking').hidden = !st.busy;
  $('yourTurn').hidden = st.busy || st.done || st.g.turn !== YOU;
  $('undoBtn').disabled = st.done || !st.history.length;
  $('hintBtn').disabled = st.done || st.busy || st.g.turn !== YOU;
  $('resignBtn').disabled = st.done;
  if (!st.done && !st.busy && st.g.turn === YOU && mustTake && !st.sel && !st.hint && !st.resignArmed) {
    const most = mine[0].captured.length;
    status(most === 1 ? msg('Slaan is verplicht.') : msg('Slaan is verplicht: je slaat {most} schijven.', { most }));
  }
}

function label(i, v, target, movable) {
  const where = squareName(i);
  if (!v) return target ? msg('{where}, leeg, hierheen', { where }) : msg('{where}, leeg', { where });
  const whose = owner(v) === YOU ? msg('jouw') : msg('computer:');
  const what = isKing(v) ? msg('dam') : msg('schijf');
  return `${where}, ${whose} ${what}${movable ? msg(', kan zetten') : ''}`;
}

function status(text) { $('status').textContent = text; }
function say(text) { $('say').textContent = text; }

// ---------- playing ----------

function tap(i) {
  st.cursor = i;
  if (st.done || st.busy || st.g.turn !== YOU) return;
  st.resignArmed = 0;
  $('resignBtn').setAttribute('aria-pressed', 'false');
  const mine = legalMoves(st.g.board, st.cfg, YOU);
  if (st.sel) {
    const { targets } = pickTargets(mine, st.sel.from, st.sel.steps);
    if (targets.includes(i)) {
      st.sel.steps.push(i);
      const { done } = pickTargets(mine, st.sel.from, st.sel.steps);
      if (done) { yourMove(done); return; }
      render();
      return;
    }
    // tapped the picked man again (before a jump): let go
    if (i === st.sel.from && !st.sel.steps.length) { st.sel = null; status(''); render(); return; }
    // in the middle of a capture another man cannot take over
    if (st.sel.steps.length) { status(msg('Maak de slag af: tik het volgende veld.')); return; }
  }
  if (mine.some((m) => m.from === i)) {
    st.sel = { from: i, steps: [] };
    st.hint = null;
    const most = mine[0].captured.length;
    status(most ? (most === 1 ? msg('Tik waar hij slaat.') : msg('Tik de sprongen een voor een ({most} schijven).', { most })) : '');
    render();
    return;
  }
  st.sel = null;
  render();
  if (st.g.board[i] && owner(st.g.board[i]) === YOU) {
    const caps = mine.length && mine[0].captured.length;
    status(caps ? msg('Slaan is verplicht: kies een van de oplichtende schijven.') : msg('Deze schijf kan nu niet zetten.'));
  }
}

function yourMove(move) {
  st.history.push(st.g);
  if (st.history.length > MAX_UNDO) st.history.shift();
  st.sel = null;
  st.hint = null;
  st.yourMoves += 1;
  apply(move);
  if (!st.g.over) cpuTurn();
}

function apply(move) {
  st.g = play(st.g, st.cfg, move);
  st.plies += 1;
  st.last = move;
  status(move.promote ? (owner(st.g.board[move.to]) === YOU ? msg('Je schijf is een dam.') : msg('De computer heeft een dam.')) : '');
  say(`${owner(st.g.board[move.to]) === YOU ? msg('Jij') : msg('Computer')}: ${squareName(move.from)}${move.captured.length ? '×' : '-'}${squareName(move.to)}`);
  render();
  persist();
  if (st.g.over) finish(true);
}

function cpuTurn() {
  st.busy = true;
  render();
  const job = ++st.job;
  const started = performance.now();
  const req = { board: st.g.board, variant: st.cfg.id, player: CPU, level: st.ctx.level, seed: seedOf(st.ctx.pick.seed, st.plies) };
  st.thinker.ask(job, req).then((move) => {
    if (job !== st.job) return; // undone or a new game meanwhile
    const wait = Math.max(0, CPU_DELAY - (performance.now() - started));
    setTimeout(() => {
      if (job !== st.job) return;
      st.busy = false;
      // a move the rules know (never trust a reply blindly)
      const legal = legalMoves(st.g.board, st.cfg, CPU).find((m) => move && sameMove(m, move));
      apply(legal ?? legalMoves(st.g.board, st.cfg, CPU)[0]);
    }, wait);
  });
}

// ---------- tools ----------

function bindTools() {
  $('undoBtn').addEventListener('click', () => {
    if (st.done || !st.history.length) return;
    st.job += 1;
    st.thinker.cancel();
    st.busy = false;
    st.g = st.history.pop();
    st.sel = null;
    st.hint = null;
    st.last = null;
    status('');
    render();
    persist();
  });
  $('hintBtn').addEventListener('click', async () => {
    if (st.done || st.busy || st.g.turn !== YOU) return;
    // the move the Normaal computer would play for you, on the page with its own small budget
    const move = chooseMove(st.g.board, st.cfg, YOU, 'normaal', mulberry32(seedOf(st.ctx.pick.seed, 1000 + st.plies)), { nodes: PAGE_NODES, ms: 800 });
    if (!move) return;
    st.hints += 1;
    st.hint = move;
    st.sel = null;
    render();
    status(msg('Hint: {squareName} naar {squareName2}.', { squareName: squareName(move.from), squareName2: squareName(move.to) }));
    persist();
  });
  $('resignBtn').addEventListener('click', () => {
    if (st.done) return;
    // twice, so a stray tap never ends a game
    if (!st.resignArmed || Date.now() - st.resignArmed > 5000) {
      st.resignArmed = Date.now();
      $('resignBtn').setAttribute('aria-pressed', 'true');
      status(msg('Tik nog eens op de vlag om op te geven.'));
      return;
    }
    st.job += 1;
    st.thinker.cancel();
    st.busy = false;
    st.g = { ...st.g, over: { winner: CPU, reason: 'resign' } };
    finish(true);
  });
}

function bindKeys() {
  const board = $('board');
  board.addEventListener('keydown', (e) => {
    const n = st.cfg.size;
    const k = e.key;
    const r = Math.floor(st.cursor / n);
    const c = st.cursor % n;
    const go = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
    if (go) {
      e.preventDefault();
      // dark squares only: a step up or down goes to the dark square beside it, sideways two squares
      const [dr, dc] = go;
      const nr = r + dr;
      let nc;
      if (dr) nc = c + 1 < n && isDark(st.cfg, nr * n + c + 1) ? c + 1 : c - 1;
      else nc = c + 2 * dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n || !isDark(st.cfg, nr * n + nc)) return;
      st.cursor = nr * n + nc;
      render();
      board.querySelector(`[data-i="${st.cursor}"]`)?.focus();
      return;
    }
    if (k === 'Escape' && st.sel && !st.sel.steps.length) { st.sel = null; status(''); render(); }
  });
}

// ---------- the end ----------

function finish(fresh) {
  st.done = true;
  st.sel = null;
  st.hint = null;
  st.watch.stop();
  const ms = st.watch.value();
  $('timer').textContent = formatTime(ms);
  puzzleFinished(st.ctx);
  persist();
  const o = st.g.over;
  const won = o?.winner === YOU;
  $('app').dataset.done = won ? 'won' : 'true';
  render();
  bindLevels(st.ctx, LABELS);
  more();
  $('tools').hidden = true;
  if (!fresh) return;
  const title = o?.draw ? msg('Remise') : won ? msg('Gewonnen') : msg('Verloren');
  const why = o?.draw
    ? (o.reason === 'repeat' ? msg('Dezelfde stand voor de derde keer.') : msg('{v} zetten met alleen dammen, niets geslagen.', { v: QUIET_LIMIT / 2 }))
    : o?.reason === 'resign' ? msg('Je hebt opgegeven.')
      : won ? msg('De computer kan niet meer zetten.') : msg('Je kunt niet meer zetten.');
  const lines = [[msg('Zetten'), st.yourMoves], [msg('Tijd'), formatTime(ms)]];
  if (st.hints) lines.push([msg('Hints'), st.hints]);
  showEnd({ title, lines, kind: won ? 'won' : 'over', note: why });
  const again = $('endNew');
  if (again) again.textContent = msg('Nieuw spel');
  say(`${title}. ${why}`);
  status(why);
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.g || !st.watch) return;
  const strip = (g) => ({ board: g.board, turn: g.turn, seen: g.seen, quiet: g.quiet });
  saveProgress(GAME, ctx.level, ctx.pick.id, {
    bord: st.cfg.id,
    g: strip(st.g),
    history: st.history.slice(-20).map(strip),
    plies: st.plies,
    yourMoves: st.yourMoves,
    hints: st.hints,
    last: st.last ? { from: st.last.from, to: st.last.to, path: st.last.path, captured: st.last.captured } : null,
    ms: Math.round(st.watch.value()),
    done: st.done,
    over: st.g.over ?? null,
  });
}

if (typeof document !== 'undefined' && document.getElementById('board')) boot();
