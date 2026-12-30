// Draaiblok page (flag 'draaiblok'): a series of six figures. First the example, then a figure turned in space:
// the same one, or its mirror image? No clock unless the player turns it on (kijken.js). After an answer the
// right figure turns calmly back (1.2 s; at once under reduced motion): onto the example when it is the same,
// beside it as its mirror image across a dashed line when it is not. Then the player may turn it by hand
// (drag, or the arrow keys on the figure) and put it back. The series ends with a card: how many were right
// and at which turns. Progress stays on this device.
import {
  DRAAIBLOK_LEVELS, DRAAIBLOK_LABELS, SERIES, makeSeries, isRight, project, radius, slerp, mul, axisAngle, VIEW, endPose, tone,
} from './draaiblok.js';
import { loadProgress, saveProgress, markDone, formatTime } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { msg, num, locale } from './lang.js';
import { showEnd } from './endcard.js';
import { clockSwitch, progressSwitch, progressOn, reducedMotion, tally } from './kijken.js';
import { record } from './groei.js';

const GAME = 'draaiblok';
const SVGNS = 'http://www.w3.org/2000/svg';
const TURN_MS = 1200;
/** The fastest a drag turns the figure (degrees a second). */
const MAX_TURN_PER_S = 120;

const st = {
  ctx: null,
  items: [],
  at: 0, // the item on screen
  answers: [], // 'same' | 'mirror', one per answered item
  rot: null, // the right figure's orientation now
  turned: false, // the player turned it by hand since the reveal
  complete: false, // the sixth answer given: counted once (complete())
  anim: 0,
  watch: null,
  clock: null,
  tally: tally(GAME),
};

const item = () => st.items[st.at];
const answered = () => st.answers.length > st.at;

async function boot() {
  const ctx = await startPage({ game: GAME, levels: DRAAIBLOK_LEVELS, defaultLevel: 'makkelijk', flag: 'draaiblok', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, DRAAIBLOK_LABELS);
  renderMore(ctx);
  st.items = makeSeries(ctx.pick.seed, ctx.level);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  st.answers = Array.isArray(saved?.answers) ? saved.answers.filter((a) => a === 'same' || a === 'mirror').slice(0, SERIES) : [];
  st.at = Math.max(0, Math.min(Number.isInteger(saved?.at) ? saved.at : st.answers.length, SERIES - 1, st.answers.length));
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
  // keeping progress is the player's choice (off by default, this device only): the tally line shows only then
  progressSwitch($('progressBtn'), () => { if ($('app').dataset.done === 'true') tallyLine(); });
  $('sameBtn').addEventListener('click', () => answer('same'));
  $('mirrorBtn').addEventListener('click', () => answer('mirror'));
  $('nextBtn').addEventListener('click', next);
  $('resetBtn').addEventListener('click', () => { stopAnim(); setTurned(false); st.rot = end(); draw(); });
  bindKeys();
  bindDrag();
  show(false);
  st.complete = saved?.done === true;
  if (st.answers.length >= SERIES) finish(); else st.watch.start();
  window.addEventListener('pagehide', persist);
  $('app').dataset.ready = 'true';
}

/** Whether the figures stand one above the other (a tall phone): the mirror line is then level. */
/** The right figure's orientation after the reveal: on the example, or as its mirror image (left and right swapped). */
const end = () => endPose(item());

/** Whether the player turned the figure by hand: only then can Terugzetten put it back. */
function setTurned(on) {
  st.turned = on;
  $('resetBtn').disabled = !on;
}

/** Draws the item `st.at`: before its answer, or after it (the reveal at its end, or played when `fresh`). */
function show(fresh) {
  stopAnim();
  const it = item();
  const done = answered();
  const app = $('app');
  app.toggleAttribute('data-answered', done);
  const r = radius(it.cubes) + 0.15;
  for (const id of ['figLeft', 'figRight']) $(id).setAttribute('viewBox', `${-r} ${-r} ${2 * r} ${2 * r}`);
  paint($('figLeft'), it.cubes, it.base);
  $('figLeft').setAttribute('aria-label', msg('Het voorbeeld: een figuur van {n} blokjes.', { n: it.cubes.length }));
  setTurned(false);
  st.rot = done && !fresh ? end() : it.start;
  draw();
  labelRight();
  dots();
  $('sameBtn').hidden = done;
  $('mirrorBtn').hidden = done;
  $('resetBtn').hidden = !done;
  $('nextBtn').hidden = !done;
  $('nextBtn').textContent = st.at === SERIES - 1 ? msg('Uitslag') : msg('Volgende');
  $('stage').toggleAttribute('data-mirror', done && it.answer === 'mirror');
  $('rightCap').textContent = done ? (it.answer === 'same' ? msg('Dezelfde') : msg('Spiegelbeeld')) : msg('Gedraaid');
  const fig = $('figRight');
  fig.tabIndex = done ? 0 : -1;
  // a figure that turns with the arrow keys says so (browse mode would read a plain picture)
  // role application once it turns: a screen reader's browse mode then hands the arrow keys to the figure
  fig.setAttribute('role', done ? 'application' : 'img');
  if (done) fig.setAttribute('aria-roledescription', msg('draaibare figuur')); else fig.removeAttribute('aria-roledescription');
  if (done) {
    verdict(fresh);
    if (fresh) turnTo(end());
  } else {
    $('question').textContent = msg('Dezelfde figuur, alleen gedraaid? Of gespiegeld?');
    delete $('question').dataset.right;
    status(msg('Figuur {i} van {n}', { i: st.at + 1, n: SERIES }));
  }
}

/** The right figure in its current orientation, with the words for a screen reader. */
function draw() {
  const it = item();
  paint($('figRight'), it.right, st.rot);
}

/** The right figure's words for a screen reader: once per item and once when it is answered, never per frame. */
function labelRight() {
  const it = item();
  $('figRight').setAttribute('aria-label', answered()
    ? msg('{what}. Sleep de figuur, of gebruik de pijltjes, om hem zelf te draaien.', { what: it.answer === 'same' ? msg('Dezelfde figuur') : msg('Het spiegelbeeld') })
    : msg('Een figuur van {n} blokjes, gedraaid. Is het dezelfde als het voorbeeld, of het spiegelbeeld?', { n: it.right.length }));
}

/** The faces of `cubes` turned by `rot` into the <svg> `svg`, lit from the upper left. */
function paint(svg, cubes, rot) {
  // the item's own light: chosen so a cube's visible sides stay clearly apart in tone (draaiblok.js toneSpread)
  const faces = project(cubes, rot, VIEW, item().light);
  svg.textContent = '';
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('class', 'db-cubes');
  for (const f of faces) {
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', `M${f.pts.map((q) => `${q[0].toFixed(3)} ${q[1].toFixed(3)}`).join('L')}Z`);
    // light 0 … 1, mixed smoothly between the game's dark and light tone: a face that turns changes its tone
    // gradually, so turning the figure never makes a face blink (the edges draw every face: colour is no cue)
    const lit = tone(f.light);
    p.style.fill = `color-mix(in srgb, var(--db-hi) ${lit}%, var(--db-lo))`;
    g.append(p);
  }
  svg.append(g);
}

function dots() {
  const ol = $('dots');
  ol.textContent = '';
  for (let i = 0; i < SERIES; i++) {
    const a = st.answers[i];
    const right = a ? isRight(st.items[i], a) : null;
    const li = h('li', { class: `db-dot${i === st.at ? ' now' : ''}${right === true ? ' right' : right === false ? ' wrong' : ''}` },
      right === true ? '✓' : right === false ? '✗' : String(i + 1));
    li.setAttribute('aria-label', right === true ? msg('{i}: goed', { i: i + 1 }) : right === false ? msg('{i}: fout', { i: i + 1 }) : i === st.at ? msg('{i}: nu', { i: i + 1 }) : String(i + 1));
    if (i === st.at) li.setAttribute('aria-current', 'step');
    ol.append(li);
  }
}

function answer(choice) {
  if (answered() || st.answers.length >= SERIES) return;
  const it = item();
  const right = isRight(it, choice);
  st.answers.push(choice);
  st.tally.add(st.ctx.level, right);
  record(GAME, st.ctx.level, { n: 1, r: right ? 1 : 0 }); // Groei: per day (the time with the whole series)
  if (st.answers.length >= SERIES) complete();
  persist();
  show(true);
  $('nextBtn').focus({ preventScroll: true });
}

/** The verdict, in the panel where the question stood (read out: aria-live), so it shows on every screen. */
function verdict() {
  const it = item();
  const right = isRight(it, st.answers[st.at]);
  const deg = Math.round(it.angle);
  const what = it.answer === 'same'
    ? msg('Het was dezelfde figuur, {deg}° gedraaid.', { deg })
    : msg('Het was het spiegelbeeld, {deg}° gedraaid: geen draaiing maakt er het voorbeeld van.', { deg });
  const q = $('question');
  q.textContent = '';
  q.append(h('strong', { class: 'db-verdict' }, right ? msg('Goed!') : msg('Net niet.')), ' ', what);
  q.dataset.right = String(right);
  // the second figure can now be turned by hand: said under the panel (it is in the tab order from now on)
  status(msg('Sleep de tweede figuur, of gebruik de pijltjes, om hem zelf te draaien.'));
}

function next() {
  if (!answered()) return;
  if (st.at >= SERIES - 1) { finish(); return; }
  st.at += 1;
  persist();
  show(false);
  $('sameBtn').focus({ preventScroll: true });
}

/** The end of the series: how many were right, at which turns; the card offers a new series. */
/**
 * The series is done, at the sixth answer (not at Uitslag): the clock stops, the series counts as played and the
 * home's tile starts a new one; once only, kept in the saved progress, so a reload before Uitslag counts nothing
 * twice and never sends the player back into a finished series.
 */
function complete() {
  if (st.complete) return;
  st.complete = true;
  const { ctx } = st;
  const ms = st.watch.stop();
  if (ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  // Groei: with the clock on, the series' time for its answers (once, like the rest of complete)
  if (st.clock?.on()) record(GAME, ctx.level, { timed: SERIES, ms });
  puzzleFinished(ctx);
}

/** The end card (again, after "Figuren bekijken" or a reload: it counts nothing). */
function finish() {
  stopAnim();
  complete();
  const { ctx } = st;
  // a reload of a finished series opens its page again (shell.js remembers it): forget it again, so the tile
  // starts a new one
  puzzleFinished(ctx);
  const ms = st.watch.value();
  $('app').dataset.done = 'true';
  persist();
  const right = st.items.filter((it, i) => isRight(it, st.answers[i]));
  const wrong = st.items.filter((it, i) => !isRight(it, st.answers[i]));
  const list = (xs) => {
    const ds = xs.map((it) => Math.round(it.angle)).sort((a, b) => a - b).map((d) => `${num(d)}°`);
    try { return new Intl.ListFormat(locale(), { type: 'conjunction' }).format(ds); } catch { return ds.join(', '); }
  };
  const note = wrong.length === 0
    ? msg('Alles goed, ook de grootste draaiing: {deg}°.', { deg: Math.max(...st.items.map((it) => Math.round(it.angle))) })
    : right.length === 0
      ? msg('Gemist bij {wrong}.', { wrong: list(wrong) })
      : msg('Goed bij {right}; gemist bij {wrong}.', { right: list(right), wrong: list(wrong) });
  const lines = [[msg('Goed'), msg('{n} van {all}', { n: right.length, all: SERIES })]];
  if (st.clock.on()) lines.push([msg('Tijd'), formatTime(ms)]);
  const card = showEnd({ title: msg('Reeks klaar'), lines, kind: 'won', note });
  // there is no board here: the card steps aside to look at the last figures again; Uitslag brings it back
  const peek = card?.querySelector('#endPeek');
  if (peek) {
    peek.textContent = msg('Figuren bekijken');
    // the card steps aside: the last figure can be turned again, and the line under the panel says so
    peek.addEventListener('click', () => status(msg('Sleep de tweede figuur, of gebruik de pijltjes, om hem zelf te draaien.')));
  }
  // the method, named with its source (the classic task; our own figures)
  card?.append(h('p', { class: 'kl-method', id: 'method' }, msg('Mentale rotatie, zoals in het onderzoek van Shepard en Metzler (1971). Eigen figuren.')));
  tallyLine();
  bindLevels(ctx, DRAAIBLOK_LABELS);
  renderMore(ctx);
}

// ---------- turning ----------

function stopAnim() {
  if (st.anim) cancelAnimationFrame(st.anim);
  st.anim = 0;
}

/** Turns the right figure calmly to `to` (at once under reduced motion). */
function turnTo(to) {
  stopAnim();
  const from = st.rot;
  if (reducedMotion()) { st.rot = to; draw(); return; }
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / TURN_MS);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // ease in and out
    st.rot = slerp(from, to, e);
    draw();
    st.anim = t < 1 ? requestAnimationFrame(step) : 0;
  };
  st.anim = requestAnimationFrame(step);
}

/** A turn of the right figure by the player: `dx`, `dy` degrees about the picture's upright and across axes. */
function turnBy(dx, dy) {
  if (!answered()) return;
  stopAnim();
  setTurned(true);
  const up = VIEW[1]; // the picture's upright axis, in the world
  const across = VIEW[0];
  st.rot = mul(axisAngle(across, dy), mul(axisAngle(up, dx), st.rot));
  draw();
}

function bindDrag() {
  const fig = $('figRight');
  let last = null;
  let lastT = 0;
  fig.addEventListener('pointerdown', (e) => {
    if (!answered()) return;
    last = [e.clientX, e.clientY];
    lastT = performance.now();
    fig.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
  fig.addEventListener('pointermove', (e) => {
    if (!last) return;
    const box = fig.getBoundingClientRect();
    const k = 200 / Math.max(120, box.width); // a drag across the figure turns it a little over half round
    // at most 120° a second, however often the screen reports a move (60 or 120 times a second): even a fast
    // swipe turns the figure calmly, so light and dark never sweep a spot quickly
    const now = performance.now();
    const most = (MAX_TURN_PER_S * Math.min(100, Math.max(0, now - lastT))) / 1000;
    lastT = now;
    const cap = (d) => Math.max(-most, Math.min(most, d));
    turnBy(cap((e.clientX - last[0]) * k), cap((e.clientY - last[1]) * k));
    last = [e.clientX, e.clientY];
  });
  const end = () => { last = null; };
  fig.addEventListener('pointerup', end);
  fig.addEventListener('pointercancel', end);
  let lastKey = 0;
  fig.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key];
    if (!d || !answered()) return;
    e.preventDefault();
    // a key held down turns it at most three steps a second (a calm turn, never a flicker)
    if (e.repeat && performance.now() - lastKey < 340) return;
    lastKey = performance.now();
    turnBy(...d);
  });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    // the end card open: its own buttons; stepped aside ("Figuren bekijken"): N or Uitslag brings it back
    if (e.ctrlKey || e.metaKey || e.altKey || $('endCard')) return;
    const k = e.key.toLowerCase();
    if (!answered()) {
      // 1 / Z (zelfde) / S (same); 2 / G (gespiegeld) / M (mirror)
      if (['1', 'z', 's'].includes(k)) { e.preventDefault(); answer('same'); }
      else if (['2', 'g', 'm'].includes(k)) { e.preventDefault(); answer('mirror'); }
    } else if (k === 'n' && !e.target?.closest?.('svg')) {
      e.preventDefault();
      next();
    }
  });
}

/** Under the end card: the tally of this level, only while the player keeps progress; else nothing. */
function tallyLine() {
  if (!progressOn()) { status(''); return; }
  const t = st.tally.of(st.ctx.level);
  status(msg('Op dit niveau (dit toestel): {right} van {all} goed.', { right: t.right, all: t.all }));
}

function status(text) {
  $('status').textContent = text;
}

function persist() {
  const { ctx } = st;
  if (!ctx) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { answers: st.answers, at: st.at, ms: Math.round(st.watch.value()), done: st.complete === true });
}

boot();
