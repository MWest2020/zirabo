// Schijn page (flag 'schijn'): a series of six classic illusions (schijn.js). 'Kies': look, pick an answer, then
// the context fades and the two parts come together, so the eye sees how it really is; one sentence says the
// truth and names the figure. 'Schuif': set one part until it LOOKS equal; afterwards the page says how far the
// setting was from equal, a fact about the player's own eyes (kept on this device, never compared with anyone).
// Calm: no clock unless the player turns it on (kijken.js), one slow fade and one slow move per reveal, none
// under reduced motion; nothing blinks. Every text through lang.js.
import {
  SCHIJN_LEVELS, SCHIJN_LABELS, MODES, OPTIONS, SERIES, W, H, SLIDE_STOPS, makeSeries, scene, isRight, settingOf, points,
} from './schijn.js';
import { loadProgress, saveProgress, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, stopwatch, puzzleFinished } from './shell.js';
import { msg, locale } from './lang.js';
import { clockSwitch, tally, reducedMotion, progressSwitch, progressOn } from './kijken.js';
import { record } from './groei.js';
import { showEnd } from './endcard.js';

const GAME = 'schijn';
const SVGNS = 'http://www.w3.org/2000/svg';
const HISTORY = (level) => `schijn:schuif:${level}`; // the last settings per family and level, on this device

const st = {
  ctx: null,
  mode: 'kies',
  items: [],
  i: 0,
  answers: [], // kies: the choice per item; schuif: the stop the player settled on
  stop: 0, // schuif: the slider's stop of the item in play
  moved: false, // schuif: the slider moved on this item (Klaar waits for it: the start is not the player's)
  watch: null,
  clock: null,
  tally: tally(GAME),
};

const item = () => st.items[st.i];
const answered = (i = st.i) => st.answers[i] !== undefined && st.answers[i] !== null;

// ---------- words ----------

const QUESTION = {
  kies: {
    ml: () => msg('Welke lijn is langer?'),
    po: () => msg('Welke lijn is langer?'),
    eb: () => msg('Welke middelste cirkel is groter?'),
    co: () => msg('Welk grijs vlakje is lichter?'),
    cw: () => msg('Lopen de grijze voegen evenwijdig?'),
  },
  schuif: {
    ml: () => msg('Schuif tot de onderste lijn even lang lijkt.'),
    po: () => msg('Schuif tot de onderste lijn even lang lijkt.'),
    eb: () => msg('Schuif tot de rechter cirkel even groot lijkt.'),
    co: () => msg('Schuif tot het rechter vlakje even licht lijkt.'),
  },
};

const ANSWER = {
  boven: () => msg('De bovenste'),
  onder: () => msg('De onderste'),
  links: () => msg('De linker'),
  rechts: () => msg('De rechter'),
  ja: () => msg('Ja, evenwijdig'),
  nee: () => msg('Nee, scheef'),
  even: (f) => (f === 'eb' ? msg('Even groot') : f === 'co' ? msg('Even licht') : msg('Even lang')),
};

/** The answer as a sign, for the slim rail of a phone on its side. */
const SHORT = {
  boven: () => '↑', onder: () => '↓', links: () => '←', rechts: () => '→', even: () => '=', ja: () => msg('Ja'), nee: () => msg('Nee'),
};

/** The figure in words, for a screen reader; it never gives the answer away. */
function describe(it) {
  switch (it.family) {
    case 'ml': return it.p.outTop
      ? msg('Twee liggende lijnen onder elkaar: de bovenste met open vorkjes aan de uiteinden, de onderste met pijlpunten aan de uiteinden.')
      : msg('Twee liggende lijnen onder elkaar: de bovenste met pijlpunten aan de uiteinden, de onderste met open vorkjes aan de uiteinden.');
    case 'po': return msg('Twee schuine lijnen lopen naar boven naar elkaar toe, als rails. Daartussen twee liggende lijnen: een hoog, een laag.');
    case 'eb': return it.p.smallRing === 1
      ? msg('Twee cirkels naast elkaar: de linker in een kring van grote cirkels, de rechter in een kring van kleine.')
      : msg('Twee cirkels naast elkaar: de linker in een kring van kleine cirkels, de rechter in een kring van grote.');
    case 'co': return it.p.darkSide === 0
      ? msg('Twee grijze vlakjes naast elkaar: het linker op een donkere achtergrond, het rechter op een lichte.')
      : msg('Twee grijze vlakjes naast elkaar: het linker op een lichte achtergrond, het rechter op een donkere.');
    default: return msg('Een muur van donkere en lichte stenen in rijen, elke rij een stukje verschoven, met grijze voegen ertussen.');
  }
}

/** The figure's classic name and what it does, after the reveal. */
const NAME = {
  ml: () => msg('De Müller-Lyer-illusie (1889): pijlpunten laten een lijn korter lijken, open vorkjes langer.'),
  po: () => msg('De Ponzo-illusie (1911): tussen lijnen die naar elkaar toe lopen, lijkt de lijn dicht bij waar ze samenkomen langer.'),
  eb: () => msg('De Ebbinghaus-illusie: tussen grote cirkels lijkt een cirkel kleiner, tussen kleine cirkels groter.'),
  co: () => msg('Gelijktijdig contrast: op een donkere achtergrond lijkt grijs lichter, op een lichte achtergrond donkerder.'),
  cw: () => msg('De cafémuur-illusie (Gregory en Heard, 1979): verschoven stenen laten rechte voegen scheef lijken.'),
};

/** A size as a whole percentage; a grey (L* / 100) as whole points on the scale from black (0) to white (100). */
const pct = (x) => Math.round(Math.abs(x) * 100);
const degrees = (a) => new Intl.NumberFormat(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(a));

/** The truth of a 'kies' item in one sentence. */
function truth(it) {
  const p = pct(it.diff);
  if (it.family === 'cw') {
    return it.diff ? msg('De voegen liepen echt scheef: de schuinste {a} graden.', { a: degrees(it.diff) }) : msg('De voegen liepen precies evenwijdig.');
  }
  if (!it.diff) return it.family === 'eb' ? msg('Ze waren precies even groot.') : it.family === 'co' ? msg('Ze waren precies even licht.') : msg('Ze waren precies even lang.');
  const first = it.diff > 0;
  if (it.family === 'eb') return first ? msg('De linker cirkel was {p}% groter in doorsnede.', { p }) : msg('De rechter cirkel was {p}% groter in doorsnede.', { p });
  if (it.family === 'co') return first ? msg('Het linker vlakje was {p} punten lichter, op een schaal van zwart (0) tot wit (100).', { p })
    : msg('Het rechter vlakje was {p} punten lichter, op een schaal van zwart (0) tot wit (100).', { p });
  return first ? msg('De bovenste lijn was {p}% langer.', { p }) : msg('De onderste lijn was {p}% langer.', { p });
}

/**
 * Which way the context pushes the part the player sets (the bottom line, the right circle or patch): +1 when
 * it makes that part look smaller/shorter/darker (so a fooled player sets it larger), −1 the other way.
 */
function push(it) {
  if (it.family === 'ml') return it.p.outTop ? 1 : -1; // forks on top: the bottom (arrowheads) looks shorter
  if (it.family === 'po') return 1; // the bottom bar, far from the rails' point, looks shorter
  if (it.family === 'eb') return it.p.smallRing === 1 ? -1 : 1; // among small circles the right one looks bigger
  return it.p.darkSide === 1 ? -1 : 1; // on the dark side the right patch looks lighter
}

/** The player's setting in 'schuif' as a fact about their own eyes: what they set, then which way that was. */
function setting(it, s) {
  const p = pct(s);
  if (!p) return msg('Jij zette ze precies gelijk: de illusie hield jou niet voor de gek.');
  const up = s > 0;
  let what;
  if (it.family === 'eb') what = up ? msg('Jij zette de rechter cirkel {p}% groter in doorsnede.', { p }) : msg('Jij zette de rechter cirkel {p}% kleiner in doorsnede.', { p });
  else if (it.family === 'co') what = up ? msg('Jij zette het rechter vlakje {p} punten lichter (van 0 tot 100).', { p }) : msg('Jij zette het rechter vlakje {p} punten donkerder (van 0 tot 100).', { p });
  else what = up ? msg('Jij zette de onderste lijn {p}% langer.', { p }) : msg('Jij zette de onderste lijn {p}% korter.', { p });
  const withIt = Math.sign(s) === push(it);
  return `${what} ${withIt ? msg('Zo sterk werkte de illusie bij jou.') : msg('Dat is de andere kant op dan de illusie werkt.')}`;
}

/** A setting's size in the end card: per cent, or points for a grey. */
const amount = (f, x) => (f === 'co' ? msg('{p} punten', { p: pct(x) }) : `${pct(x)}%`);

const FAMILY_NAME = { ml: 'Müller-Lyer', po: 'Ponzo', eb: 'Ebbinghaus', co: () => msg('Contrast'), cw: () => msg('Cafémuur') };
const familyName = (f) => (typeof FAMILY_NAME[f] === 'function' ? FAMILY_NAME[f]() : FAMILY_NAME[f]);

// ---------- start ----------

async function boot() {
  const ctx = await startPage({ game: GAME, levels: SCHIJN_LEVELS, defaultLevel: 'makkelijk', flag: 'schijn', archive: false });
  if (!ctx) return;
  st.ctx = ctx;
  const want = loadPref('schijn:mode', 'kies');
  st.mode = MODES.includes(want) ? want : 'kies';
  st.items = makeSeries(ctx.pick.seed, ctx.level, st.mode);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id)?.[st.mode];
  st.answers = Array.isArray(saved?.answers) ? saved.answers.slice(0, SERIES).map((a, i) => (validAnswer(i, a) ? a : null)) : [];
  // where the player was (an answered item stays on its reveal), else the first item not answered yet
  const open = st.items.findIndex((_, i) => !answered(i));
  const was = Number.isInteger(saved?.i) && saved.i >= 0 && saved.i < SERIES && (answered(saved.i) || saved.i === open) ? saved.i : -1;
  st.i = was >= 0 ? was : open < 0 ? SERIES - 1 : open;
  const same = Number.isInteger(saved?.stop) && saved.stop >= 0 && saved.stop <= SLIDE_STOPS && saved.i === st.i;
  st.stop = same ? saved.stop : item().start ?? 0;
  st.moved = same && saved.moved === true;
  bindLevels(ctx, SCHIJN_LABELS);
  renderMore(ctx);
  bindModes();
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
  // progress is the player's choice (off by default, this device only): the tally and the last settings show
  // only while it is on; turning it off forgets them (kijken.js)
  progressSwitch($('progressBtn'), () => { if (st.items.length && answered()) tallyLine(); });
  bindSlider();
  bindKeys();
  $('app').dataset.mode = st.mode;
  show(false);
  if (open < 0) finish();
  else st.watch.start();
  window.addEventListener('pagehide', persist);
}

function validAnswer(i, a) {
  if (!Number.isInteger(a)) return false;
  return st.mode === 'kies' ? a >= 0 && a < OPTIONS[st.items[i].family].length : a >= 0 && a <= SLIDE_STOPS;
}

function bindModes() {
  for (const b of $('modes').querySelectorAll('button')) {
    const m = b.dataset.mode;
    b.setAttribute('aria-pressed', String(m === st.mode));
    b.setAttribute('aria-label', m === 'kies' ? msg('Kies: kijk en kies een antwoord') : msg('Schuif: zet ze gelijk zoals jij ze ziet'));
    b.addEventListener('click', () => {
      if (m === st.mode) return;
      persist();
      savePref('schijn:mode', m);
      location.reload();
    });
  }
}

// ---------- the drawing ----------

function svgEl(tag, attrs) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  return n;
}

function prim(p) {
  const cls = p.c ? `sj-${p.c}` : null;
  if (p.k === 'line') return svgEl('line', { x1: p.x1, y1: p.y1, x2: p.x2, y2: p.y2, class: cls });
  if (p.k === 'circle') return svgEl('circle', { cx: p.cx, cy: p.cy, r: p.r, class: cls });
  if (p.k === 'rect') return svgEl('rect', { x: p.x, y: p.y, width: p.w, height: p.h, class: cls, fill: p.fill });
  return svgEl('polygon', { points: p.pts.map((q) => q.join(',')).join(' '), class: cls, fill: p.fill });
}

let drawn = 0; // each drawing's number: a reveal queued for an earlier drawing never lands on a later one

/** Draws the item; `revealed`: the end state; `animate`: get there by the slow fade and move. */
function draw(revealed, animate = false) {
  const mine = ++drawn;
  const it = item();
  const stop = st.mode === 'schuif' ? (answered() ? st.answers[st.i] : st.stop) : undefined;
  const sc = scene(it, stop);
  const svg = $('stage');
  svg.textContent = '';
  svg.dataset.family = it.family;
  svg.removeAttribute('data-revealed');
  svg.removeAttribute('data-animate');
  const [vx, vy, vw, vh] = view(it);
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.style.aspectRatio = `${vw} / ${vh}`;
  svg.append(svgEl('rect', { x: vx, y: vy, width: vw, height: vh, class: 'sj-paper' }));
  const group = (cls, prims) => {
    const g = svgEl('g', { class: cls });
    for (const p of prims) g.append(prim(p));
    svg.append(g);
    return g;
  };
  group('sj-base', sc.stage ?? []);
  group('sj-ctx', sc.ctx);
  const moves = sc.targets.map((t) => [group('sj-tgt', t.prims), t.move]);
  group('sj-rulers', sc.rulers);
  const after = it.family === 'cw' ? msg('Nu zijn de stenen vervaagd en liggen rechte lijnen op de voegen.') : msg('Nu zonder de omgeving, naast elkaar.');
  svg.setAttribute('aria-label', revealed ? `${describe(it)} ${after}` : describe(it));
  if (!revealed) return;
  const end = () => {
    if (mine !== drawn) return; // the player went on before the reveal began
    svg.dataset.revealed = 'true';
    for (const [g, [dx, dy]] of moves) g.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  if (animate && !reducedMotion()) {
    svg.dataset.animate = 'true';
    svg.getBoundingClientRect(); // the start state is painted first, so the change runs as one transition
    requestAnimationFrame(() => requestAnimationFrame(end));
  } else {
    delete svg.dataset.animate;
    end();
  }
}

/**
 * The part of the drawing this item uses (in every state and at every slider stop), with some air: the figure
 * is drawn as large as the panel allows, and keeps that size while the player plays it.
 */
const views = new Map();
function view(it) {
  if (views.has(it)) return views.get(it);
  // in Schuif from fixed settings (−40% and +40%, every setting the slider can reach), never from where equal
  // lies: the crop must not hint at it
  const states = it.mode === 'schuif'
    ? [scene({ ...it, zero: SLIDE_STOPS }, SLIDE_STOPS - 80), scene({ ...it, zero: 0 }, 80)]
    : [scene(it)];
  const pts = states.flatMap((sc) => [...points(sc), ...points(sc, true)]);
  const pad = 24;
  const x0 = Math.max(0, Math.min(...pts.map((q) => q[0])) - pad);
  const x1 = Math.min(W, Math.max(...pts.map((q) => q[0])) + pad);
  const y0 = Math.max(0, Math.min(...pts.map((q) => q[1])) - pad);
  const y1 = Math.min(H, Math.max(...pts.map((q) => q[1])) + pad);
  const v = [x0, y0, x1 - x0, y1 - y0].map((n) => Math.round(n * 10) / 10);
  views.set(it, v);
  return v;
}

// ---------- one item ----------

function show(animate) {
  const it = item();
  const done = answered();
  $('step').textContent = `${st.i + 1}/${SERIES}`;
  $('step').setAttribute('aria-label', msg('Vraag {n} van {all}', { n: st.i + 1, all: SERIES }));
  $('question').textContent = QUESTION[st.mode][it.family]();
  $('app').dataset.family = it.family;
  draw(done, animate);
  const slide = st.mode === 'schuif' && !done;
  $('slide').hidden = !slide;
  $('hint').hidden = true;
  if (slide) {
    const s = $('slider');
    s.value = String(st.stop);
    const [less, more] = it.family === 'eb' ? [msg('Kleiner'), msg('Groter')] : it.family === 'co' ? [msg('Donkerder'), msg('Lichter')] : [msg('Korter'), msg('Langer')];
    $('sjLess').setAttribute('aria-label', less);
    $('sjMore').setAttribute('aria-label', more);
    s.setAttribute('aria-label', QUESTION.schuif[it.family]());
  }
  tools();
  if (done) result(); else {
    $('result').hidden = true;
    // a screen reader hears the new question and what the figure shows
    status(`${$('question').textContent} ${describe(it)}`);
  }
}

/** The row at the foot: the answers (kies), Klaar (schuif), or Volgende once answered. */
function tools() {
  const row = $('tools');
  // the shell's "Meer" (a phone on its side) lives in this row too: only our own buttons go
  for (const c of [...row.children]) if (c.id !== 'moreBtn') c.remove();
  const keep = row.querySelector(':scope > #moreBtn');
  const add = (b) => row.insertBefore(b, keep);
  const it = item();
  if (answered()) {
    const last = st.i === SERIES - 1;
    const words = last ? msg('Uitslag') : msg('Volgende');
    const b = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'nextBtn', 'aria-label': words },
      h('span', { class: 'sj-long', 'aria-hidden': 'true' }, words), h('span', { class: 'sj-short', 'aria-hidden': 'true' }, last ? '✓' : '→'));
    b.addEventListener('click', next);
    add(b);
    return;
  }
  if (st.mode === 'schuif') {
    const words = msg('Klaar');
    // Klaar waits until the player has moved the slider: the start is the page's, not the player's setting
    // (aria-disabled, not disabled: a tap or the focus can still say why)
    const b = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'doneBtn', 'aria-label': words, 'aria-disabled': st.moved ? null : 'true', 'aria-describedby': st.moved ? null : 'hint' },
      h('span', { class: 'sj-long', 'aria-hidden': 'true' }, words), h('span', { class: 'sj-short', 'aria-hidden': 'true' }, '✓'));
    b.addEventListener('click', () => settle());
    add(b);
    return;
  }
  OPTIONS[it.family].forEach((key, i) => {
    const words = ANSWER[key](it.family);
    // a phone on its side has a slim rail: there the answer shows as a sign, its words stay its name
    const b = h('button', { type: 'button', class: 'kl-btn sj-answer', 'data-i': i, 'aria-label': words, 'aria-keyshortcuts': String(i + 1) },
      h('span', { class: 'sj-long', 'aria-hidden': 'true' }, words), h('span', { class: 'sj-short', 'aria-hidden': 'true' }, SHORT[key]()));
    b.addEventListener('click', () => choose(i));
    add(b);
  });
}

function choose(i) {
  if (answered() || st.mode !== 'kies') return;
  st.answers[st.i] = i;
  const right = isRight(item(), i);
  st.tally.add(st.ctx.level, right);
  record(GAME, st.ctx.level, { n: 1, r: right ? 1 : 0 }); // Groei: per day
  // the series' last answer: with the clock on, its time for the whole series (each answer is given once)
  if (st.clock?.on() && st.answers.filter((a) => a !== null && a !== undefined).length >= SERIES) {
    record(GAME, st.ctx.level, { timed: SERIES, ms: st.watch.value() });
  }
  persist();
  draw(true, true);
  tools();
  result(true);
  $('nextBtn')?.focus({ preventScroll: true });
}

function settle() {
  if (answered() || st.mode !== 'schuif') return;
  if (!st.moved) {
    // Klaar waits: the start is the page's, not the player's setting
    $('hint').hidden = false;
    status(msg('Schuif eerst tot ze voor jou gelijk lijken, dan Klaar.'));
    return;
  }
  const it = item();
  st.answers[st.i] = st.stop;
  st.previous = null;
  if (progressOn()) {
    // the last settings of this figure at this level, kept only while the player keeps progress
    const key = HISTORY(st.ctx.level);
    const hist = loadPref(key, {});
    const list = Array.isArray(hist?.[it.family]) ? hist[it.family] : [];
    st.previous = list.length ? list[list.length - 1] : null;
    savePref(key, { ...(hist && typeof hist === 'object' ? hist : {}), [it.family]: [...list, settingOf(it, st.stop)].slice(-5) });
  }
  persist();
  $('slide').hidden = true;
  draw(true, true);
  tools();
  result(true);
  $('nextBtn')?.focus({ preventScroll: true });
}

/** The verdict, the truth and the figure's name under the drawing. */
function result(fresh = false) {
  const it = item();
  const a = st.answers[st.i];
  $('result').hidden = false;
  if (st.mode === 'kies') {
    const right = isRight(it, a);
    $('verdict').textContent = right ? msg('Goed!') : msg('Net niet.');
    $('verdict').dataset.right = String(right);
    $('truth').textContent = truth(it);
  } else {
    $('verdict').textContent = msg('Zo zag jij het.');
    delete $('verdict').dataset.right;
    const s = settingOf(it, a);
    let line = setting(it, s);
    // the setting before this one, of the same figure at this level (only just after settling: a reload has no "before")
    if (fresh && progressOn() && st.previous !== null && st.previous !== undefined) {
      line += ` ${it.family === 'co' ? msg('Vorige keer: {p} punten.', { p: pct(st.previous) }) : msg('Vorige keer: {p}%.', { p: pct(st.previous) })}`;
    }
    $('truth').textContent = line;
  }
  $('name').textContent = NAME[it.family]();
  tallyLine();
  status(`${$('verdict').textContent} ${$('truth').textContent}`);
}

/** The count at this level on this device, under the truth: only in Kies and only while progress is kept. */
function tallyLine() {
  const el = $('tallyLine');
  const t = st.tally.of(st.ctx.level);
  el.hidden = !(st.mode === 'kies' && progressOn() && t.all > 0);
  el.textContent = el.hidden ? '' : `${msg('Op dit niveau')}: ${msg('{right} van {all}', { right: t.right, all: t.all })}`;
}

function next() {
  if (st.i < SERIES - 1) {
    st.i += 1;
    st.stop = item().start ?? 0;
    st.moved = false;
    persist();
    show(false);
    // a keyboard goes on at once: the slider in Schuif, the first answer in Kies
    (st.mode === 'schuif' ? $('slider') : $('tools').querySelector('button'))?.focus({ preventScroll: true });
    return;
  }
  finish();
}

function finish() {
  const ms = st.watch.stop();
  $('timer').textContent = formatTime(ms);
  puzzleFinished(st.ctx);
  $('app').dataset.done = 'true';
  persist();
  let lines;
  let title;
  let note = '';
  if (st.mode === 'kies') {
    const right = st.items.filter((it, i) => isRight(it, st.answers[i])).length;
    const t = st.tally.of(st.ctx.level);
    title = msg('Reeks klaar');
    lines = [[msg('Goed'), msg('{right} van {all}', { right, all: SERIES })]];
    if (progressOn() && t.all) lines.push([msg('Op dit niveau'), msg('{right} van {all}', { right: t.right, all: t.all })]);
  } else {
    title = msg('Jouw instellingen');
    // per figure the average setting in the illusion's direction: + with the illusion, − against it
    const per = {};
    st.items.forEach((it, i) => { (per[it.family] ??= []).push(settingOf(it, st.answers[i]) * push(it)); });
    lines = Object.entries(per).map(([f, v]) => {
      const mean = v.reduce((x, y) => x + y, 0) / v.length;
      const size = amount(f, mean);
      return [familyName(f), !pct(mean) ? msg('precies gelijk') : `${mean > 0 ? '+' : '\u2212'}${size}`];
    });
    note = msg('Hoe ver jij van gelijk zat, gemiddeld per figuur: + met de illusie mee, − ertegenin. Alleen op dit toestel bewaard.');
  }
  if (st.clock?.on()) lines.push([msg('Tijd'), formatTime(ms)]);
  bindLevels(st.ctx, SCHIJN_LABELS);
  renderMore(st.ctx);
  showEnd({ title, lines, kind: 'won', note });
  status(title);
}

// ---------- the slider ----------

function bindSlider() {
  const s = $('slider');
  s.max = String(SLIDE_STOPS);
  const set = (v) => {
    st.stop = Math.max(0, Math.min(SLIDE_STOPS, v));
    s.value = String(st.stop);
    if (!st.moved) {
      st.moved = true;
      const done = $('doneBtn');
      done?.removeAttribute('aria-disabled');
      done?.removeAttribute('aria-describedby');
      $('hint').hidden = true;
    }
    draw(false);
  };
  s.addEventListener('input', () => set(Number(s.value)));
  s.addEventListener('change', persist);
  // Enter on the slider: Klaar (once it has moved)
  s.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && st.moved) { e.preventDefault(); settle(); }
  });
  $('sjLess').addEventListener('click', () => { set(st.stop - 2); persist(); });
  $('sjMore').addEventListener('click', () => { set(st.stop + 2); persist(); });
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || answered() || st.mode !== 'kies') return;
    const n = Number(e.key);
    if (Number.isInteger(n) && n >= 1 && n <= OPTIONS[item().family].length) {
      e.preventDefault();
      choose(n - 1);
    }
  });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.items.length) return;
  const all = loadProgress(GAME, ctx.level, ctx.pick.id) ?? {};
  all[st.mode] = { i: st.i, answers: st.answers.map((a) => (a === undefined ? null : a)), stop: st.stop, moved: st.moved, ms: Math.round(st.watch?.value() ?? 0) };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
