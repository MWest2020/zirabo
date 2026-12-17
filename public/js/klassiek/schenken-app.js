// Schenken page: tubes with coloured layers, behind the flag `schenken`. Tap a tube, then another:
// the top layers of one colour pour over (onto an empty tube or the same colour, as many as fit).
// Solved when every tube holds one colour. Every colour has its own shape, so colour is never the
// only way to tell layers apart. An endless game: new puzzles only (no puzzle of the day, no archive).
import { generateSchenken, SCHENKEN_LEVELS, SCHENKEN_LABELS, COLOURS, SHAPES, CAPACITY, pour, pourAmount, isSolved, legalMoves } from './schenken.js';
import { loadProgress, saveProgress, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, puzzleUrl } from './shell.js';
import { randomSeed } from './rng.js';

const GAME = 'schenken';
const MAX_UNDO = 300;
const SVGNS = 'http://www.w3.org/2000/svg';


const st = {
  ctx: null,
  start: null, // the puzzle's tubes as dealt
  tubes: [],
  undo: [],
  moves: 0,
  picked: -1, // the tube picked to pour from
  focus: 0,
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: SCHENKEN_LEVELS, defaultLevel: '4', flag: 'schenken', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, SCHENKEN_LABELS);
  renderMore(ctx);
  const p = generateSchenken(ctx.pick.seed, ctx.level);
  st.start = p.tubes;
  st.tubes = p.tubes.map((t) => t.slice());
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  if (saved && validTubes(saved.tubes, p)) {
    st.tubes = saved.tubes.map((t) => t.slice());
    st.moves = Number.isInteger(saved.moves) ? saved.moves : 0;
    if (Array.isArray(saved.undo)) st.undo = saved.undo.filter((u) => validTubes(u?.tubes, p)).slice(-MAX_UNDO);
  }
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildTubes();
  bindTools();
  bindKeys();
  render();
  if (isSolved(st.tubes)) {
    finish(Number(saved?.ms) || 0, false);
  } else {
    st.watch.start();
    status('');
  }
  window.addEventListener('pagehide', persist);
}

/** A saved position belongs to this puzzle: the same layers, the same number of tubes, none too full. */
function validTubes(tubes, p) {
  if (!Array.isArray(tubes) || tubes.length !== p.tubes.length) return false;
  const count = (ts) => ts.flat().slice().sort((a, b) => a - b).join(',');
  return tubes.every((t) => Array.isArray(t) && t.length <= CAPACITY && t.every((c) => Number.isInteger(c)))
    && count(tubes) === count(p.tubes);
}

// ---------- building ----------

function buildTubes() {
  const box = $('tubes');
  box.textContent = '';
  box.dataset.n = String(st.tubes.length);
  st.tubes.forEach((_, i) => {
    const b = h('button', { type: 'button', class: 'sc-tube', 'data-i': i, tabindex: '-1' });
    b.addEventListener('click', () => { st.focus = i; tap(i); });
    box.append(b);
  });
}

function layer(c) {
  const d = h('span', { class: `sc-layer pr${c}`, 'data-colour': String(c) });
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('class', 'sc-shape');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = SHAPES[c];
  d.append(svg);
  return d;
}

function bindTools() {
  $('undoBtn').addEventListener('click', () => undo());
  $('restartBtn').addEventListener('click', () => restart());
  // the level being played is open (free, or the full version): a fresh puzzle there
  $('doneNew').addEventListener('click', () => location.replace(puzzleUrl(GAME, st.ctx.level, { seed: randomSeed() })));
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    const k = e.key;
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || !st.tubes.length) return;
    // 1..9 and 0 (the tenth): that tube, anywhere on the page
    if (/^[0-9]$/.test(k)) {
      const i = k === '0' ? 9 : Number(k) - 1;
      if (i < st.tubes.length) { e.preventDefault(); st.focus = i; tap(i); focusTube(); }
      return;
    }
    if (k === 'Escape' && st.picked >= 0) { st.picked = -1; render(); return; }
    // the arrows and Enter only while a tube has the focus: elsewhere they scroll and press as usual
    if (!e.target?.classList?.contains('sc-tube')) return;
    const n = st.tubes.length;
    const perRow = rowLength();
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -perRow, ArrowDown: perRow };
    if (k in moves) {
      e.preventDefault();
      const to = st.focus + moves[k];
      if (to >= 0 && to < n) st.focus = to;
      render();
      focusTube();
      return;
    }
    if (k === ' ' || k === 'Enter') { e.preventDefault(); tap(st.focus); focusTube(); }
  });
}

/** How many tubes stand in one row on the screen now (for up and down). */
function rowLength() {
  const kids = [...$('tubes').children];
  if (!kids.length) return 1;
  const y = kids[0].offsetTop;
  const n = kids.filter((k) => k.offsetTop === y).length;
  return Math.max(1, n);
}

const focusTube = () => $('tubes').children[st.focus]?.focus();

// ---------- playing ----------

function tap(i) {
  if (st.done) return;
  if (st.picked < 0) {
    if (!st.tubes[i].length) { status('Die buis is leeg.'); return; }
    st.picked = i;
    status('');
    render();
    return;
  }
  if (st.picked === i) { st.picked = -1; render(); return; }
  const from = st.picked;
  st.picked = -1;
  const n = pourAmount(st.tubes, from, i);
  if (!n) {
    status('Dat past daar niet.');
    render();
    return;
  }
  snapshot();
  st.tubes = pour(st.tubes, from, i);
  st.moves += 1;
  changed();
}

function snapshot() {
  st.undo.push({ tubes: st.tubes.map((t) => t.slice()), moves: st.moves });
  if (st.undo.length > MAX_UNDO) st.undo.shift();
}

function undo() {
  if (st.done || !st.undo.length) return;
  const prev = st.undo.pop();
  st.tubes = prev.tubes;
  st.moves = prev.moves;
  st.picked = -1;
  changed();
}

function restart() {
  if (st.done || !st.moves) return;
  snapshot();
  st.tubes = st.start.map((t) => t.slice());
  st.moves = 0;
  st.picked = -1;
  changed();
  status('Opnieuw begonnen. Ongedaan zet het terug.');
}

function changed() {
  render();
  persist();
  if (isSolved(st.tubes)) { finish(st.watch.stop(), true); return; }
  status(legalMoves(st.tubes).length ? '' : 'Vast: geen giet meer mogelijk. Maak een zet ongedaan of begin opnieuw.');
}

// ---------- drawing ----------

const colourName = (c) => `${COLOURS[c].name} ${COLOURS[c].shape}`;

function render() {
  const tubes = $('tubes').children;
  st.tubes.forEach((t, i) => {
    const b = tubes[i];
    b.textContent = '';
    for (const c of t) b.append(layer(c));
    const full = t.length === CAPACITY && t.every((c) => c === t[0]);
    b.classList.toggle('picked', i === st.picked);
    b.classList.toggle('full', full);
    b.setAttribute('aria-pressed', String(i === st.picked));
    const what = t.length ? `van onder naar boven ${t.map(colourName).join(', ')}` : 'leeg';
    b.setAttribute('aria-label', `Buis ${i + 1}: ${what}${full ? ', klaar' : ''}`);
    b.tabIndex = i === st.focus ? 0 : -1;
  });
  $('moves').textContent = `${st.moves} ${st.moves === 1 ? 'zet' : 'zetten'}`;
  $('undoBtn').disabled = st.done || !st.undo.length;
  $('restartBtn').disabled = st.done || !st.moves;
}

function finish(ms, fresh) {
  st.done = true;
  st.picked = -1;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  // one calm card says it all: the counter, the tools and the bar under the game step aside
  status('');
  $('doneLine').textContent = `Opgelost in ${st.moves} ${st.moves === 1 ? 'zet' : 'zetten'}, ${formatTime(ms)}.`;
  $('doneCard').hidden = false;
  $('tools').hidden = true;
  $('more').hidden = true;
  render();
  bindLevels(ctx, SCHENKEN_LABELS);
  if (fresh) $('doneNew').focus({ preventScroll: true });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.tubes.length || !st.watch) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { tubes: st.tubes, moves: st.moves, undo: st.undo.slice(-50), ms: Math.round(st.watch.value()) });
}

boot();
