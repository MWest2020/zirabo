// Reeksen page (flag 'reeksen'): a row of numbers or figures, made from one rule, and a question mark. A tap picks
// an option, "Kies" (a second tap, or Enter) gives it, so a slip of the thumb costs nothing; keys 1-6 or A-F pick.
// Two gentle hints: the steps between the numbers (for figures: look at the arrow, or at the dots), then one wrong
// option struck out. Afterwards the answer drops into the question mark, the rule in a sentence or two, the sum that
// gives the answer, and how many rules the series had. No clock unless the player turns it on (kijken.js); the tally
// stays on this device, and only when the player turns Voortgang on. The next series comes in place, without a
// reload; a reload keeps the series and the answer.
import {
  REEKS_LEVELS, REEKS_LABELS, makePuzzle, isAnswer, hintAttr, struckOption, steps, computation, angle, dotLayout,
} from './reeksen.js';
import { loadProgress, saveProgress, formatTime, rememberExtra } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, puzzleUrl } from './shell.js';
import { randomSeed } from './rng.js';
import { msg, num } from './lang.js';
import { clockSwitch, progressSwitch, progressOn, tally, reducedMotion } from './kijken.js';
import { record } from './groei.js';

const GAME = 'reeksen';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SVGNS = 'http://www.w3.org/2000/svg';
const MINUS = '\u2212';
const count = tally(GAME);

const st = {
  ctx: null,
  p: null, // the puzzle
  choice: -1, // the option given (index), -1 before
  picked: -1, // the option tapped but not yet given
  hints: 0, // 0, 1 (the steps, or the attribute named), 2 (a wrong option struck out)
  watch: null,
  clock: null,
  done: false,
};

// ---------- words (every key literal, for the message tables) ----------

/** A step as it is written: +3, −2, ×2. */
function opText(op) {
  if (op.o === '×') return `×${num(op.v)}`;
  if (op.o === ':') return `:${num(op.v)}`;
  if (op.v === 0) return '0';
  return op.v < 0 ? `${MINUS}${num(-op.v)}` : `+${num(op.v)}`;
}

/** Where an arrow points, in words. */
function dirWord(d) {
  switch (d) {
    case 0: return msg('omhoog');
    case 1: return msg('naar rechtsboven');
    case 2: return msg('naar rechts');
    case 3: return msg('naar rechtsonder');
    case 4: return msg('omlaag');
    case 5: return msg('naar linksonder');
    case 6: return msg('naar links');
    default: return msg('naar linksboven');
  }
}

/** A figure in words: "pijl naar rechts, 3 stippen". */
const describeFig = (f) => msg('pijl {dir}, {n} {n|stip|stippen}', { dir: dirWord(f.dir), n: f.dots });
const describe = (v) => (st.p.kind === 'getal' ? num(v) : describeFig(v));

/** A turn of the arrow in words (d eighths, with the clock when positive). */
function turnWord(d) {
  const a = Math.abs(d);
  if (d > 0) return a === 1 ? msg('een achtste slag met de klok mee') : a === 2 ? msg('een kwartslag met de klok mee') : msg('drie achtste slag met de klok mee');
  return a === 1 ? msg('een achtste slag tegen de klok in') : a === 2 ? msg('een kwartslag tegen de klok in') : msg('drie achtste slag tegen de klok in');
}

/** The rule of a number series in one sentence. */
function numberRule(rule) {
  if (rule.type === 'step') return msg('Telkens {op}.', { op: opText({ o: '+', v: rule.d }) });
  if (rule.type === 'factor') return rule.op.o === ':' ? msg('Telkens gedeeld door {k}.', { k: rule.op.v }) : msg('Telkens {op}.', { op: opText(rule.op) });
  if (rule.type === 'alt') return msg('Om en om {a} en {b}.', { a: opText(rule.ops[0]), b: opText(rule.ops[1]) });
  if (rule.type === 'grow') {
    const first = [0, 1, 2, 3].map((i) => opText({ o: '+', v: rule.d + rule.dd * i })).join(', ');
    return msg('Het verschil wordt telkens {dd} groter: {list}, …', { dd: rule.dd, list: first });
  }
  const sub = (r) => msg('telkens {op}', { op: r.type === 'factor' ? opText(r.op) : opText({ o: '+', v: r.d }) });
  return msg('Twee reeksen door elkaar: op plek 1, 3, 5 … {a}; op plek 2, 4, 6 … {b}.', { a: sub(rule.a), b: sub(rule.b) });
}

/** The rules of a figure series, one sentence per attribute. */
function figureRules(rules) {
  const out = [];
  const { dir, dots } = rules;
  if (dir.type === 'const') out.push(msg('De pijl wijst steeds dezelfde kant op.'));
  else if (dir.type === 'step') out.push(msg('De pijl draait telkens {turn}.', { turn: turnWord(dir.d) }));
  else if (dir.type === 'alt') out.push(msg('De pijl draait om en om {a} en {b}.', { a: turnWord(dir.ops[0].v), b: turnWord(dir.ops[1].v) }));
  else {
    const sub = (r) => (r.type === 'const' ? msg('wijst de pijl steeds dezelfde kant op') : msg('draait de pijl telkens {turn}', { turn: turnWord(r.d) }));
    out.push(msg('Twee reeksen door elkaar: op plek 1, 3, 5 … {a}; op plek 2, 4, 6 … {b}.', { a: sub(dir.a), b: sub(dir.b) }));
  }
  if (dots.type === 'const') out.push(msg('Het aantal stippen blijft gelijk.'));
  else if (dots.type === 'step') out.push(dots.d > 0 ? msg('Telkens één stip erbij.') : msg('Telkens één stip eraf.'));
  else out.push(msg('De stippen: om en om {a} en {b}.', { a: opText(dots.ops[0]), b: opText(dots.ops[1]) }));
  return out;
}

/** The sum that gives the answer: "48 × 2 = 96". */
function sumText(c) {
  const [a, r] = [num(c.from), num(c.answer)];
  let s;
  if (c.op.o === '×') s = msg('{a} × {b} = {c}', { a, b: num(c.op.v), c: r });
  else if (c.op.o === ':') s = msg('{a} : {b} = {c}', { a, b: num(c.op.v), c: r });
  else if (c.op.v < 0) s = msg('{a} − {b} = {c}', { a, b: num(-c.op.v), c: r });
  else s = msg('{a} + {b} = {c}', { a, b: num(c.op.v), c: r });
  return c.back === 2 ? msg('Twee plekken terug stond {from}: {sum}', { from: a, sum: s }) : s;
}

/** How many rules the series had, as a fact about this puzzle. */
function factText(p) {
  if (p.kind === 'getal') {
    if (p.rule.type === 'weave') return msg('Deze reeks had twee regels door elkaar.');
    if (p.rule.type === 'alt') return msg('Deze reeks had twee stappen om en om.');
    return msg('Deze reeks had één regel.');
  }
  const ruled = ['dir', 'dots'].filter((a) => p.rules[a].type !== 'const');
  if (ruled.length === 2) {
    // three rules at once: the arrow's two (interleaved or in turn) and the dots' own
    if (p.rules.dir.type === 'weave') return msg('De pijl volgde twee regels door elkaar, de stippen nog een derde.');
    if (p.rules.dir.type === 'alt') return msg('De pijl draaide twee stappen om en om, de stippen hadden een eigen regel.');
    return msg('Pijl en stippen hadden elk hun eigen regel.');
  }
  const t = p.rules[ruled[0]].type;
  if (t === 'weave') return msg('Deze reeks had twee regels door elkaar.');
  if (t === 'alt') return msg('Deze reeks had twee stappen om en om.');
  return msg('Deze reeks had één regel.');
}

// ---------- drawing ----------

function svg(tag, attrs = {}) {
  const el = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/** A figure (an arrow and its dots) as an SVG of 100 x 100, hidden from screen readers (its box's label says it). */
function drawFigure(f) {
  const s = svg('svg', { viewBox: '0 0 100 100', class: 'rs-fig', 'aria-hidden': 'true', focusable: 'false' });
  s.append(svg('path', { class: 'rs-arrow', d: 'M50 12L67 31H57V64H43V31H33Z', transform: `rotate(${angle(f.dir)} 50 38)` }));
  for (const [x, y] of dotLayout(f.dots)) s.append(svg('circle', { class: 'rs-dot', cx: x, cy: y, r: 5 }));
  return s;
}

/** The face of a term or an option: a number, or a figure. */
const face = (v) => (st.p.kind === 'getal' ? h('span', { class: 'rs-num' }, num(v)) : drawFigure(v));

// ---------- the page ----------

async function boot() {
  const ctx = await startPage({ game: GAME, levels: REEKS_LEVELS, defaultLevel: 'makkelijk', flag: GAME, archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, REEKS_LABELS);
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
  // a turned phone or a resized window measures the row afresh
  window.addEventListener('resize', () => document.querySelector('.rs-stage')?.style.removeProperty('--cell'));
  $('app').dataset.ready = 'true';
}

/** Shows the page's puzzle (ctx.pick), resumed from `saved` when there is one. */
function load(saved) {
  const { ctx } = st;
  st.p = makePuzzle(ctx.pick.seed, ctx.level);
  st.choice = -1;
  st.picked = -1;
  st.done = false;
  st.hints = Math.min(2, Number.isInteger(saved?.hints) ? saved.hints : 0);
  const app = $('app');
  app.removeAttribute('data-done');
  app.removeAttribute('data-right');
  app.dataset.kind = st.p.kind;
  app.dataset.options = String(st.p.options.length);
  app.dataset.len = String(st.p.shown.length + 1);
  document.querySelector('.rs-stage').style.removeProperty('--cell');
  $('result').hidden = true;
  build();
  st.watch.stop();
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  const c = saved?.choice;
  if (Number.isInteger(c) && c >= 0 && c < st.p.options.length) answer(c, false);
  else {
    st.watch.start();
    status(st.hints ? hintStatus() : st.p.kind === 'getal' ? msg('Zoek de regel en kies het getal dat hierna komt.') : msg('Zoek de regel en kies de figuur die hierna komt.'));
  }
}

function build() {
  const { p } = st;
  const row = $('row');
  row.textContent = '';
  // a list item per term: the drawing hidden from screen readers, the words in it for them (a list stays a list)
  p.shown.forEach((v, i) => {
    const li = h('li', { class: 'rs-term' }, h('span', { class: 'sr-only' }, msg('plek {i}: {what}', { i: i + 1, what: describe(v) })));
    const f = face(v);
    f.setAttribute('aria-hidden', 'true');
    li.append(f);
    row.append(li);
  });
  const q = h('li', { class: 'rs-term rs-missing', id: 'missing' },
    h('span', { class: 'sr-only' }, msg('plek {i}: het vraagteken', { i: p.shown.length + 1 })),
    h('span', { class: 'rs-q', 'aria-hidden': 'true' }, '?'));
  row.append(q);
  const opts = $('options');
  opts.textContent = '';
  p.options.forEach((o, i) => {
    const b = h('button', { type: 'button', class: 'rs-opt', 'data-i': i }, h('span', { class: 'rs-letter', 'aria-hidden': 'true' }, LETTERS[i]));
    b.append(face(o));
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
    // a number says it is one, so the label is never the bare "A: 10" in every language
    let label = p.kind === 'getal' ? msg('{l}: het getal {what}', { l: LETTERS[i], what: describe(p.options[i]) }) : msg('{l}: {what}', { l: LETTERS[i], what: describe(p.options[i]) });
    if (st.done && right) label += ` (${msg('het goede antwoord')})`;
    else if (st.done && i === st.choice) label += ` (${msg('jouw antwoord')})`;
    else if (i === struck) label += ` (${msg('valt af')})`;
    b.setAttribute('aria-label', label);
  }
  // the first hint of a number series: the steps between the terms under the row; for two interleaved series the
  // places 1, 3, 5 … marked instead (the steps between neighbours would mix the two)
  const sp = $('steps');
  const weave = p.kind === 'getal' && p.rule.type === 'weave';
  // (the steps only with the second hint: on an easy row the steps are the answer)
  const show = p.kind === 'getal' && !weave && st.hints >= 2;
  sp.hidden = !show;
  sp.textContent = show ? msg('Stappen: {list}', { list: stepList(p) }) : '';
  $('row').querySelectorAll('.rs-term').forEach((li, i) => li.classList.toggle('rs-odd', weave && st.hints >= 1 && i % 2 === 0));
  $('hintBtn').disabled = st.done || st.hints >= 2;
  $('pickBtn').disabled = st.picked < 0 || st.done;
  $('pickBtn').textContent = st.picked >= 0 ? msg('Kies {l}', { l: LETTERS[st.picked] }) : msg('Kies');
}

/** The steps between the shown numbers, as they are written: "+3  −1  +3". */
const stepList = (p) => steps(p).map((d) => opText({ o: '+', v: d })).join('  ');

/** The first hint in words (said in the status line, so a screen reader hears the steps too). */
function hintText() {
  const { p } = st;
  if (p.kind === 'getal') {
    if (p.rule.type === 'weave') return msg('Hint: kijk naar elk tweede getal (plek 1, 3, 5 … en plek 2, 4, 6 …).');
    return msg('Hint: kijk naar de stappen ertussen.');
  }
  if (['dir', 'dots'].every((a) => p.rules[a].type !== 'const')) return msg('Hint: kijk naar de pijl én naar de stippen, elk apart.');
  return hintAttr(p) === 'dir' ? msg('Hint: kijk naar de pijl.') : msg('Hint: kijk naar de stippen.');
}

/** The hints so far in words: the first, then (second hint) the steps themselves, said too, and the struck option. */
function hintStatus() {
  const first = hintText();
  if (st.hints < 2) return first;
  const { p } = st;
  const stepsSaid = p.kind === 'getal' && p.rule.type !== 'weave' ? ` ${msg('Stappen: {list}', { list: steps(p).map((d) => opText({ o: '+', v: d })).join(', ') })}.` : '';
  return `${first}${stepsSaid} ${msg('Hint: {l} valt af.', { l: LETTERS[struckOption(p)] })}`;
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

function verdictText() {
  const { p } = st;
  return isAnswer(p, p.options[st.choice]) ? msg('Goed!') : msg('Net niet. Het goede antwoord is {l}.', { l: LETTERS[p.answerIndex] });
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
  // the row keeps the size it had while played (the tools and the bar go, which would let it grow)
  const side = $('row').querySelector('.rs-term')?.getBoundingClientRect().width;
  if (side) document.querySelector('.rs-stage').style.setProperty('--cell', `${side}px`);
  $('app').dataset.done = 'true';
  // the answer drops into the question mark
  const q = $('missing');
  q.textContent = '';
  const f = face(p.answer);
  f.setAttribute('aria-hidden', 'true');
  if (fresh && !reducedMotion()) f.classList.add('rs-drop');
  q.append(h('span', { class: 'sr-only' }, msg('plek {i}: {what}', { i: p.shown.length + 1, what: describe(p.answer) })), f);
  q.classList.add('rs-filled');
  $('verdict').textContent = verdictText();
  $('app').dataset.right = String(right);
  $('verdict').dataset.right = String(right);
  const rules = $('ruleList');
  rules.textContent = '';
  for (const s of p.kind === 'getal' ? [numberRule(p.rule)] : figureRules(p.rules)) rules.append(h('li', {}, s));
  const c = computation(p);
  $('sum').hidden = !c;
  $('sum').textContent = c ? sumText(c) : '';
  $('fact').textContent = factText(p);
  $('result').hidden = false;
  render();
  status(doneStatus());
  persist();
  bindLevels(ctx, REEKS_LABELS);
  renderMore(ctx);
  if (fresh) {
    showVerdict();
    $('nextBtn').focus({ preventScroll: true });
  }
}

/** The next series at this level, in place: the address becomes its own, so a reload keeps it. */
function next() {
  const { ctx } = st;
  const seed = randomSeed();
  history.replaceState(history.state, '', puzzleUrl(GAME, ctx.level, { seed }) + location.hash);
  ctx.pick = { kind: 'extra', date: null, seed, id: `x-${seed}` };
  rememberExtra(GAME, ctx.level, seed);
  $('meta').textContent = puzzleTitle(ctx.pick);
  load(null);
  bindLevels(ctx, REEKS_LABELS);
  renderMore(ctx);
  $('panel').scrollTop = 0;
  $('side').scrollTop = 0;
  $('options').querySelector('button')?.focus({ preventScroll: true });
}

/**
 * Scrolls the box that holds the result (never the page): the verdict at the bottom edge with as much of the row
 * above it as there is room for, or from the verdict down to "Volgende reeks" when the column beside the row scrolls.
 */
function showVerdict() {
  const side = $('side');
  const inSide = side.scrollHeight > side.clientHeight + 1;
  const box = inSide ? side : $('panel');
  const at = (el, edge) => el.getBoundingClientRect()[edge] - box.getBoundingClientRect().top + box.scrollTop;
  const verdict = at($('verdict'), 'top');
  let want;
  if (inSide) {
    const end = at($('nextBtn'), 'bottom') + 14;
    want = Math.min(Math.max(at($('result'), 'top') - 4, end - box.clientHeight), verdict - 8);
  } else {
    want = at($('nextBtn'), 'bottom') + 14 - box.clientHeight;
    // the row stays in view if it can: never scroll the verdict above the box's top
    want = Math.min(want, verdict - 8);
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
  const verdict = verdictText();
  if (!progressOn()) return verdict;
  const t = count.of(st.ctx.level);
  // turned on after this answer: nothing counted yet, so no "0 van 0"
  if (!t.all) return verdict;
  return `${verdict} ${msg('Op dit niveau: {right} van {all} goed · het vaakst op rij goed: {best}.', { right: t.right, all: t.all, best: t.best })}`;
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { choice: st.choice, hints: st.hints, ms: Math.round(st.watch.value()) });
}

boot();
