// Patroonraam page (flag 'patroonraam'): a 3 x 3 grid of figures, every row under the same rules, the last
// square a question mark. A tap picks an option, "Kies" (a second tap, or Enter) gives it, so a slip of the
// thumb costs nothing; keys 1-6 or A-F pick. Two gentle hints: which property changes, then one wrong option
// struck out. Afterwards the answer drops into the grid, the rules each in one sentence and the puzzle's own
// difficulty as a fact (how many rules at once). No clock unless the player turns it on (kijken.js); the
// tally stays on this device, and only when the player turns Voortgang on. The next puzzle comes in place, without a reload; a reload keeps the puzzle.
import { PATROON_LEVELS, PATROON_LABELS, makePuzzle, explain, hintAttr, struckOption, layout, shapePath } from './patroonraam.js';
import { loadProgress, saveProgress, formatTime, rememberExtra } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, puzzleUrl } from './shell.js';
import { randomSeed } from './rng.js';
import { msg } from './lang.js';
import { clockSwitch, progressSwitch, progressOn, tally, reducedMotion } from './kijken.js';
import { record } from './groei.js';

const GAME = 'patroonraam';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SVGNS = 'http://www.w3.org/2000/svg';
const count = tally(GAME);

const st = {
  ctx: null,
  p: null, // the puzzle
  choice: -1, // the option given (index), -1 before
  picked: -1, // the option tapped but not yet given
  hints: 0, // 0, 1 (the property named), 2 (a wrong option struck out)
  watch: null,
  clock: null,
  done: false,
};

// ---------- words (every key literal, for the message tables) ----------

function figures(shape, n) {
  switch (shape) {
    case 'cirkel': return msg('{n} {n|cirkel|cirkels}', { n });
    case 'vierkant': return msg('{n} {n|vierkant|vierkanten}', { n });
    case 'driehoek': return msg('{n} {n|driehoek|driehoeken}', { n });
    case 'ster': return msg('{n} {n|ster|sterren}', { n });
    case 'kruis': return msg('{n} {n|kruis|kruisen}', { n });
    case 'pijl': return msg('{n} {n|pijl|pijlen}', { n });
    case 'druppel': return msg('{n} {n|druppel|druppels}', { n });
    default: return msg('{n} {n|halve cirkel|halve cirkels}', { n });
  }
}

function oneShape(shape) {
  switch (shape) {
    case 'cirkel': return msg('een cirkel');
    case 'vierkant': return msg('een vierkant');
    case 'driehoek': return msg('een driehoek');
    case 'ster': return msg('een ster');
    case 'kruis': return msg('een kruis');
    case 'pijl': return msg('een pijl');
    case 'druppel': return msg('een druppel');
    default: return msg('een halve cirkel');
  }
}

function colourWord(c) {
  if (c === 'geel') return msg('geel');
  if (c === 'oranje') return msg('oranje');
  return msg('blauw');
}

/** Where n figures point: "wijst omhoog" for one, "wijzen omhoog" for more. */
function pointing(r, n) {
  if (r === 0) return msg('{n|wijst|wijzen} omhoog', { n });
  if (r === 1) return msg('{n|wijst|wijzen} naar rechts', { n });
  if (r === 2) return msg('{n|wijst|wijzen} omlaag', { n });
  return msg('{n|wijst|wijzen} naar links', { n });
}

/** A direction on its own, as in "één vak wijst omhoog, één naar rechts". */
function dirWord(r) {
  return [msg('omhoog'), msg('naar rechts'), msg('omlaag'), msg('naar links')][r];
}

/** A square in words: "2 driehoeken, blauw" (and where they point, when the direction matters). */
function describe(sq) {
  const what = figures(sq.shape, sq.count);
  const colour = colourWord(sq.colour);
  return st.p.pointed ? msg('{what}, {colour}, {dir}', { what, colour, dir: pointing(sq.rot, sq.count) }) : msg('{what}, {colour}', { what, colour });
}

const list = (xs) => msg('{a}, {b} en {c}', { a: xs[0], b: xs[1], c: xs[2] });

/** One rule as a sentence. */
function sentence(r) {
  const name = (v) => (r.attr === 'shape' ? oneShape(v) : r.attr === 'colour' ? colourWord(v) : r.attr === 'rot' ? dirWord(v) : String(v));
  // numbers and directions in their own order (1, 2 en 4; up, right, down)
  const order = r.values && (r.attr === 'count' || r.attr === 'rot') ? [...r.values].sort((a, b) => a - b) : r.values;
  const values = order ? list(order.map(name)) : '';
  if (r.attr === 'shape') return r.kind === 'row' ? msg('Vorm: in elke rij één vorm, per rij een andere.') : msg('Vorm: elke rij heeft {list}, elk één keer.', { list: values });
  if (r.attr === 'colour') return r.kind === 'row' ? msg('Kleur: in elke rij één kleur, per rij een andere.') : msg('Kleur: elke rij heeft {list}, elk één keer.', { list: values });
  if (r.attr === 'count') {
    if (r.kind === 'row') return msg('Aantal: in elke rij hetzelfde aantal, per rij een ander.');
    if (r.kind === 'dist') return msg('Aantal: elke rij heeft {list}, elk één keer.', { list: values });
    return r.step > 0 ? msg('Aantal: in elke rij komt er telkens één bij.') : msg('Aantal: in elke rij gaat er telkens één af.');
  }
  if (r.kind === 'row') return msg('Richting: in elke rij wijst alles dezelfde kant op, per rij een andere.');
  if (r.kind === 'dist') {
    const [a, b, c] = order.map(dirWord);
    return msg('Richting: in elke rij wijst één vak {a}, één {b} en één {c}.', { a, b, c });
  }
  return r.step > 0 ? msg('Richting: in elke rij draait elk vak een kwartslag verder, met de klok mee.') : msg('Richting: in elke rij draait elk vak een kwartslag verder, tegen de klok in.');
}

function hintText(attr) {
  if (attr === 'shape') return msg('Hint: kijk naar de vorm.');
  if (attr === 'count') return msg('Hint: kijk naar het aantal.');
  if (attr === 'rot') return msg('Hint: kijk naar de richting.');
  return msg('Hint: kijk naar de kleur.');
}

// ---------- drawing ----------

function svg(tag, attrs = {}) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/** The figures of a square as an SVG (100 x 100), hidden from screen readers (the square's label says it). */
function drawSquare(sq) {
  const s = svg('svg', { viewBox: '0 0 100 100', class: 'pr-fig', 'aria-hidden': 'true', focusable: 'false' });
  const { r, at } = layout(sq.count);
  const d = shapePath(sq.shape, r);
  for (const [x, y] of at) s.append(svg('path', { d, class: `pr-shape pr-${sq.colour}`, transform: `translate(${x} ${y}) rotate(${sq.rot * 90})` }));
  return s;
}

// ---------- the page ----------

async function boot() {
  const ctx = await startPage({ game: GAME, levels: PATROON_LEVELS, defaultLevel: 'makkelijk', flag: GAME, archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, PATROON_LABELS);
  renderMore(ctx);
  st.watch = stopwatch(0, (ms) => { $('timer').textContent = formatTime(ms); });
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
  // keeping progress is the player's choice (off by default, this device only); turned off, the tally goes
  progressSwitch($('progressBtn'), () => { if (st.done) status(doneStatus()); });
  $('hintBtn').addEventListener('click', hint);
  $('pickBtn').addEventListener('click', () => { if (st.picked >= 0) answer(st.picked, true); });
  $('nextBtn').addEventListener('click', next);
  bindKeys();
  load(loadProgress(GAME, ctx.level, ctx.pick.id));
  window.addEventListener('pagehide', persist);
  // a turned phone or a resized window measures the grid afresh
  window.addEventListener('resize', () => document.querySelector('.pr-stage')?.style.removeProperty('--cell'));
}

/** Shows the page's puzzle (ctx.pick), resumed from `saved` when there is one. */
function load(saved) {
  const { ctx } = st;
  st.p = makePuzzle(ctx.pick.seed, ctx.level);
  st.choice = -1;
  st.picked = -1;
  st.done = false;
  st.hints = Math.min(2, Number.isInteger(saved?.hints) ? saved.hints : 0);
  $('app').removeAttribute('data-done');
  document.querySelector('.pr-stage').style.removeProperty('--cell');
  $('app').removeAttribute('data-right');
  $('app').dataset.options = String(st.p.options.length);
  $('result').hidden = true;
  build();
  st.watch.stop();
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  const c = saved?.choice;
  if (Number.isInteger(c) && c >= 0 && c < st.p.options.length) answer(c, false);
  else {
    st.watch.start();
    status(st.hints ? hintStatus() : msg('Zoek de regels per rij en kies het vak dat past.'));
  }
}

function build() {
  const grid = $('grid');
  grid.textContent = '';
  st.p.grid.forEach((row, r) => row.forEach((sq, c) => {
    const last = r === 2 && c === 2;
    const cell = h('div', { class: last ? 'pr-cell pr-missing' : 'pr-cell', role: 'img', 'data-r': r, 'data-c': c });
    if (last) cell.append(h('span', { class: 'pr-q', 'aria-hidden': 'true' }, '?'));
    else cell.append(drawSquare(sq));
    cell.setAttribute('aria-label', last ? msg('rij 3, vak 3: leeg, het vraagteken') : msg('rij {r}, vak {c}: {what}', { r: r + 1, c: c + 1, what: describe(sq) }));
    grid.append(cell);
  }));
  const opts = $('options');
  opts.textContent = '';
  st.p.options.forEach((o, i) => {
    const b = h('button', { type: 'button', class: 'pr-opt', 'data-i': i },
      h('span', { class: 'pr-letter', 'aria-hidden': 'true' }, LETTERS[i]));
    b.append(drawSquare(o));
    // the way it was picked decides the line under it (a tap, a click, a key)
    b.addEventListener('click', (e) => pick(i, howPicked(e)));
    opts.append(b);
  });
  render();
}

function render() {
  const { p } = st;
  const struck = st.hints >= 2 ? struckOption(p) : -1;
  for (const b of $('options').children) {
    const i = Number(b.dataset.i);
    const right = i === p.answerIndex;
    b.classList.toggle('struck', i === struck && !st.done);
    b.classList.toggle('picked', i === st.picked && !st.done);
    b.setAttribute('aria-pressed', String(i === st.picked && !st.done));
    b.classList.toggle('right', st.done && right);
    b.classList.toggle('wrong', st.done && i === st.choice && !right);
    b.classList.toggle('faded', st.done && !right && i !== st.choice);
    b.disabled = st.done || i === struck;
    let label = msg('{l}: {what}', { l: LETTERS[i], what: describe(p.options[i]) });
    if (st.done && right) label += ` (${msg('het goede antwoord')})`;
    else if (st.done && i === st.choice) label += ` (${msg('jouw antwoord')})`;
    else if (i === struck) label += ` (${msg('valt af')})`;
    b.setAttribute('aria-label', label);
  }
  $('hintBtn').disabled = st.done || st.hints >= 2;
  $('pickBtn').disabled = st.picked < 0 || st.done;
  $('pickBtn').textContent = st.picked >= 0 ? msg('Kies {l}', { l: LETTERS[st.picked] }) : msg('Kies');
}

function hintStatus() {
  const first = hintText(hintAttr(st.p));
  return st.hints >= 2 ? `${first} ${msg('Hint: {l} valt af.', { l: LETTERS[struckOption(st.p)] })}` : first;
}

function hint() {
  if (st.done || st.hints >= 2) return;
  st.hints += 1;
  if (st.hints === 2 && st.picked === struckOption(st.p)) st.picked = -1;
  render();
  status(hintStatus());
  persist();
}

/** A tap, a click or a key (a browser without pointerType: a coarse pointer counts as a finger). */
function howPicked(e) {
  if (e.pointerType === 'mouse') return 'mouse';
  if (e.pointerType === 'touch' || e.pointerType === 'pen') return 'touch';
  if (e.detail === 0) return 'key';
  return matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'mouse';
}

/** A tap picks an option; a second tap on the same one gives it (as "Kies" does). */
function pick(i, how = 'touch') {
  if (st.done || (st.hints >= 2 && i === struckOption(st.p))) return;
  if (st.picked === i) { answer(i, true); return; }
  st.picked = i;
  render();
  const l = LETTERS[i];
  if (how === 'key') $('options').querySelector(`[data-i="${i}"]`)?.focus({ preventScroll: true });
  status(how === 'key' ? msg('Druk op Enter om {l} te kiezen.', { l })
    : how === 'mouse' ? msg('Klik {l} nog eens, of druk op Enter.', { l })
      : msg('Tik {l} nog eens, of Kies {l}.', { l }));
}

function answer(i, fresh) {
  if (st.done) return;
  const { ctx, p } = st;
  st.choice = i;
  st.done = true;
  const ms = st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const right = i === p.answerIndex;
  if (fresh) {
    count.add(ctx.level, right); // stores nothing unless the player keeps progress
    record(GAME, ctx.level, { n: 1, r: right ? 1 : 0, timed: st.clock?.on() ? 1 : 0, ms }); // Groei: the same, per day
  }
  // a finished puzzle, also one reopened by a reload: the tile starts a fresh one next time
  puzzleFinished(ctx);
  // the grid keeps the size it had while played (the tools and the bar go, which would let it grow)
  const side = $('grid').querySelector('.pr-cell')?.getBoundingClientRect().width;
  if (side) document.querySelector('.pr-stage').style.setProperty('--cell', `${side}px`);
  $('app').dataset.done = 'true';
  // the answer drops into its square
  const cell = $('grid').querySelector('.pr-missing');
  cell.textContent = '';
  const fig = drawSquare(p.answer);
  if (fresh && !reducedMotion()) fig.classList.add('pr-drop');
  cell.append(fig);
  cell.classList.add('pr-filled');
  cell.setAttribute('aria-label', msg('rij {r}, vak {c}: {what}', { r: 3, c: 3, what: describe(p.answer) }));
  const verdict = right ? msg('Goed!') : msg('Net niet. Het goede antwoord is {l}.', { l: LETTERS[p.answerIndex] });
  $('verdict').textContent = verdict;
  $('app').dataset.right = String(right);
  $('verdict').dataset.right = String(right);
  const rules = $('ruleList');
  rules.textContent = '';
  for (const r of explain(p)) rules.append(h('li', {}, sentence(r)));
  if (p.rules.some((r) => r.kind === 'const' && !(r.attr === 'rot' && !p.pointed))) rules.append(h('li', {}, msg('Al het andere blijft overal gelijk.')));
  $('fact').textContent = p.ruled === 1 ? msg('Deze puzzel had één regel.') : msg('Deze puzzel had {n} regels tegelijk.', { n: p.ruled });
  $('result').hidden = false;
  render();
  status(doneStatus());
  persist();
  bindLevels(ctx, PATROON_LABELS);
  renderMore(ctx);
  if (fresh) {
    showVerdict();
    $('nextBtn').focus({ preventScroll: true });
  }
}

/** The next puzzle at this level, in place: the address becomes its own, so a reload keeps it. */
function next() {
  const { ctx } = st;
  const seed = randomSeed();
  history.replaceState(history.state, '', puzzleUrl(GAME, ctx.level, { seed }) + location.hash);
  ctx.pick = { kind: 'extra', date: null, seed, id: `x-${seed}` };
  rememberExtra(GAME, ctx.level, seed);
  $('meta').textContent = puzzleTitle(ctx.pick);
  load(null);
  bindLevels(ctx, PATROON_LABELS);
  renderMore(ctx);
  $('panel').scrollTop = 0;
  $('side').scrollTop = 0;
  $('options').querySelector('button')?.focus({ preventScroll: true });
}

/**
 * Scrolls the box that holds the result (never the page). In the panel (a phone held upright): the verdict's
 * heading at the bottom edge, with as much of the grid above it as there is room for. In the options column (a
 * wide stage, the grid beside it): the verdict down to "Volgende puzzel" in view; where even that is taller than
 * the column, the verdict at the top.
 */
function showVerdict() {
  const side = $('side');
  const inSide = side.scrollHeight > side.clientHeight + 1;
  const box = inSide ? side : $('panel');
  const at = (el, edge) => el.getBoundingClientRect()[edge] - box.getBoundingClientRect().top + box.scrollTop;
  const verdict = at($('verdict'), 'top');
  let want;
  if (inSide) {
    const end = at($('nextBtn'), 'bottom') + 14; // the button's pressed edge and a little air
    want = Math.min(Math.max(at($('result'), 'top') - 4, end - box.clientHeight), verdict - 8);
  } else {
    want = at($('verdict'), 'bottom') + 16 - box.clientHeight;
    // a verdict that cannot share the view with anything: from the verdict down to Volgende
    if (want > verdict - 8) want = at($('nextBtn'), 'bottom') + 14 - box.clientHeight;
  }
  box.scrollTo?.({ top: Math.max(0, want), behavior: reducedMotion() ? 'auto' : 'smooth' });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const k = e.key.toUpperCase();
    if (k === 'ENTER' && st.picked >= 0 && !e.target?.closest?.('button, a')) { e.preventDefault(); answer(st.picked, true); return; }
    const n = st.p.options.length;
    const i = /^[1-6]$/.test(k) ? Number(k) - 1 : LETTERS.indexOf(k);
    if (i >= 0 && i < n) { e.preventDefault(); pick(i, 'key'); }
  });
}

/**
 * The line after an answer: the verdict first, so a screen reader hears it at once; the tally of this device only
 * when the player keeps progress.
 */
function doneStatus() {
  const { p, ctx } = st;
  const verdict = st.choice === p.answerIndex ? msg('Goed!') : msg('Net niet. Het goede antwoord is {l}.', { l: LETTERS[p.answerIndex] });
  if (!progressOn()) return verdict;
  const t = count.of(ctx.level);
  return `${verdict} ${msg('Op dit niveau: {right} van {all} goed · langste reeks {best}.', { right: t.right, all: t.all, best: t.best })}`;
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { choice: st.choice, hints: st.hints, ms: Math.round(st.watch.value()) });
}

boot();
