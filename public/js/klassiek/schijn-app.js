// Schijn page (flag 'schijn'): a series of six classic illusions (schijn.js). 'Kies': look, pick an answer, then
// the context fades and the two parts come together, so the eye sees how it really is; one sentence says the
// truth and names the figure. 'Schuif': set one part until it LOOKS equal; afterwards the page says how far the
// setting was from equal, a fact about the player's own eyes (kept on this device, never compared with anyone).
// Calm: no clock unless the player turns it on (kijken.js), one slow fade and one slow move per reveal, none
// under reduced motion; nothing blinks. Every text through lang.js.
import {
  SCHIJN_LEVELS, SCHIJN_LABELS, MODES, OPTIONS, SERIES, W, H, SLIDE_STOPS, makeSeries, scene, isRight, settingOf,
} from './schijn.js';
import { loadProgress, saveProgress, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, stopwatch, puzzleFinished } from './shell.js';
import { msg } from './lang.js';
import { clockSwitch, tally, reducedMotion } from './kijken.js';
import { showEnd } from './endcard.js';

const GAME = 'schijn';
const SVGNS = 'http://www.w3.org/2000/svg';
const HISTORY = 'schijn:schuif'; // the last settings per family, on this device

const st = {
  ctx: null,
  mode: 'kies',
  items: [],
  i: 0,
  answers: [], // kies: the choice per item; schuif: the stop the player settled on
  stop: 0, // schuif: the slider's stop of the item in play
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
      ? msg('Twee liggende lijnen onder elkaar: de bovenste met staartjes naar buiten, de onderste met pijlpunten naar binnen.')
      : msg('Twee liggende lijnen onder elkaar: de bovenste met pijlpunten naar binnen, de onderste met staartjes naar buiten.');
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
  ml: () => msg('De Müller-Lyer-illusie (1889): pijlpunten naar binnen laten een lijn korter lijken, staartjes naar buiten langer.'),
  po: () => msg('De Ponzo-illusie (1911): tussen lijnen die naar elkaar toe lopen, lijkt de lijn dicht bij hun punt langer.'),
  eb: () => msg('De Ebbinghaus-illusie: tussen grote cirkels lijkt een cirkel kleiner, tussen kleine cirkels groter.'),
  co: () => msg('Gelijktijdig contrast: op een donkere achtergrond lijkt grijs lichter, op een lichte achtergrond donkerder.'),
  cw: () => msg('De café-muur-illusie (Gregory en Heard, 1979): verschoven stenen laten rechte voegen scheef lijken.'),
};

const pct = (x) => Math.round(Math.abs(x) * 100);

/** The truth of a 'kies' item in one sentence. */
function truth(it) {
  const p = pct(it.diff);
  if (it.family === 'cw') {
    if (!it.diff) return msg('De voegen liepen precies evenwijdig.');
    return it.diff > 0 ? msg('De voegen liepen echt scheef: naar rechts werden de rijen {p}% hoger.', { p })
      : msg('De voegen liepen echt scheef: naar links werden de rijen {p}% hoger.', { p });
  }
  if (!it.diff) return it.family === 'eb' ? msg('Ze waren precies even groot.') : it.family === 'co' ? msg('Ze waren precies even licht.') : msg('Ze waren precies even lang.');
  const first = it.diff > 0;
  if (it.family === 'eb') return first ? msg('De linker cirkel was {p}% groter.', { p }) : msg('De rechter cirkel was {p}% groter.', { p });
  if (it.family === 'co') return first ? msg('Het linker vlakje was {p}% lichter.', { p }) : msg('Het rechter vlakje was {p}% lichter.', { p });
  return first ? msg('De bovenste lijn was {p}% langer.', { p }) : msg('De onderste lijn was {p}% langer.', { p });
}

/** The player's setting in 'schuif' as a fact about their own eyes. */
function setting(it, s) {
  const p = pct(s);
  if (!p) {
    return it.family === 'eb' ? msg('Jij zette ze precies even groot: hier hield de illusie jou niet voor de gek.')
      : it.family === 'co' ? msg('Jij zette ze precies even licht: hier hield de illusie jou niet voor de gek.')
        : msg('Jij zette ze precies even lang: hier hield de illusie jou niet voor de gek.');
  }
  const up = s > 0;
  if (it.family === 'eb') return up ? msg('Jij maakte de rechter cirkel {p}% groter toen ze gelijk leken: zo sterk werkte de illusie bij jou.', { p })
    : msg('Jij maakte de rechter cirkel {p}% kleiner toen ze gelijk leken: zo sterk werkte de illusie bij jou.', { p });
  if (it.family === 'co') return up ? msg('Jij maakte het rechter vlakje {p}% lichter toen ze gelijk leken: zo sterk werkte de illusie bij jou.', { p })
    : msg('Jij maakte het rechter vlakje {p}% donkerder toen ze gelijk leken: zo sterk werkte de illusie bij jou.', { p });
  return up ? msg('Jij maakte de onderste lijn {p}% langer toen ze gelijk leken: zo sterk werkte de illusie bij jou.', { p })
    : msg('Jij maakte de onderste lijn {p}% korter toen ze gelijk leken: zo sterk werkte de illusie bij jou.', { p });
}

const FAMILY_NAME = { ml: 'Müller-Lyer', po: 'Ponzo', eb: 'Ebbinghaus', co: () => msg('Contrast'), cw: () => msg('Café-muur') };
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
  st.stop = Number.isInteger(saved?.stop) && saved.stop >= 0 && saved.stop <= SLIDE_STOPS && saved.i === st.i ? saved.stop : item().start ?? 0;
  bindLevels(ctx, SCHIJN_LABELS);
  renderMore(ctx);
  bindModes();
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  st.clock = clockSwitch(GAME, $('clockBtn'), $('timer'));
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
    b.setAttribute('aria-label', m === 'kies' ? msg('Kies: welke is groter?') : msg('Schuif: zet ze gelijk zoals jij ze ziet'));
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

/** Draws the item; `revealed`: the end state; `animate`: get there by the slow fade and move. */
function draw(revealed, animate = false) {
  const it = item();
  const stop = st.mode === 'schuif' ? (answered() ? st.answers[st.i] : st.stop) : undefined;
  const sc = scene(it, stop);
  const svg = $('stage');
  svg.textContent = '';
  svg.dataset.family = it.family;
  svg.removeAttribute('data-revealed');
  svg.removeAttribute('data-animate');
  svg.append(svgEl('rect', { x: 0, y: 0, width: W, height: H, class: 'sj-paper' }));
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
  svg.setAttribute('aria-label', revealed ? `${describe(it)} ${msg('Nu zonder de omgeving, naast elkaar.')}` : describe(it));
  if (!revealed) return;
  const end = () => {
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
  if (slide) {
    const s = $('slider');
    s.value = String(st.stop);
    const [less, more] = it.family === 'eb' ? [msg('Kleiner'), msg('Groter')] : it.family === 'co' ? [msg('Donkerder'), msg('Lichter')] : [msg('Korter'), msg('Langer')];
    $('lessBtn').setAttribute('aria-label', less);
    $('moreBtn').setAttribute('aria-label', more);
    s.setAttribute('aria-label', QUESTION.schuif[it.family]());
  }
  tools();
  if (done) result(); else {
    $('result').hidden = true;
    status(st.mode === 'kies' ? msg('Kijk goed, en kies.') : msg('Schuif, en tik Klaar als ze gelijk lijken.'));
  }
}

/** The row at the foot: the answers (kies), Klaar (schuif), or Volgende once answered. */
function tools() {
  const row = $('tools');
  row.textContent = '';
  const it = item();
  if (answered()) {
    const last = st.i === SERIES - 1;
    const words = last ? msg('Uitslag') : msg('Volgende');
    const b = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'nextBtn', 'aria-label': words },
      h('span', { class: 'sj-long', 'aria-hidden': 'true' }, words), h('span', { class: 'sj-short', 'aria-hidden': 'true' }, last ? '✓' : '→'));
    b.addEventListener('click', next);
    row.append(b);
    return;
  }
  if (st.mode === 'schuif') {
    const words = msg('Klaar');
    const b = h('button', { type: 'button', class: 'kl-btn kl-primary', id: 'doneBtn', 'aria-label': words },
      h('span', { class: 'sj-long', 'aria-hidden': 'true' }, words), h('span', { class: 'sj-short', 'aria-hidden': 'true' }, '✓'));
    b.addEventListener('click', () => settle());
    row.append(b);
    return;
  }
  OPTIONS[it.family].forEach((key, i) => {
    const words = ANSWER[key](it.family);
    // a phone on its side has a slim rail: there the answer shows as a sign, its words stay its name
    const b = h('button', { type: 'button', class: 'kl-btn sj-answer', 'data-i': i, 'aria-label': words, 'aria-keyshortcuts': String(i + 1) },
      h('span', { class: 'sj-long', 'aria-hidden': 'true' }, words), h('span', { class: 'sj-short', 'aria-hidden': 'true' }, SHORT[key]()));
    b.addEventListener('click', () => choose(i));
    row.append(b);
  });
}

function choose(i) {
  if (answered() || st.mode !== 'kies') return;
  st.answers[st.i] = i;
  st.tally.add(st.ctx.level, isRight(item(), i));
  persist();
  draw(true, true);
  tools();
  result(true);
  $('nextBtn')?.focus({ preventScroll: true });
}

function settle() {
  if (answered() || st.mode !== 'schuif') return;
  const it = item();
  st.answers[st.i] = st.stop;
  const hist = loadPref(HISTORY, {});
  const list = Array.isArray(hist?.[it.family]) ? hist[it.family] : [];
  st.previous = list.length ? list[list.length - 1] : null;
  savePref(HISTORY, { ...(hist && typeof hist === 'object' ? hist : {}), [it.family]: [...list, settingOf(it, st.stop)].slice(-5) });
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
    // the setting before this one, of the same figure (only just after settling: a reload has no "before")
    if (fresh && st.previous !== null && st.previous !== undefined) line += ` ${msg('Vorige keer: {p}%.', { p: pct(st.previous) })}`;
    $('truth').textContent = line;
  }
  $('name').textContent = NAME[it.family]();
  status(`${$('verdict').textContent} ${$('truth').textContent}`);
}

function next() {
  if (st.i < SERIES - 1) {
    st.i += 1;
    st.stop = item().start ?? 0;
    persist();
    show(false);
    // the first answer button: a keyboard can go on at once
    ($('tools').querySelector('button') ?? $('slider'))?.focus({ preventScroll: true });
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
    lines = [[msg('Goed'), msg('{right} van {all}', { right, all: SERIES })], [msg('Op dit niveau'), msg('{right} van {all}', { right: t.right, all: t.all })]];
  } else {
    title = msg('Zo werkte de schijn bij jou');
    const per = {};
    st.items.forEach((it, i) => { (per[it.family] ??= []).push(Math.abs(settingOf(it, st.answers[i]))); });
    lines = Object.entries(per).map(([f, v]) => [familyName(f), `${Math.round((v.reduce((x, y) => x + y, 0) / v.length) * 100)}%`]);
    note = msg('Hoe ver jouw instelling van gelijk zat. Alleen op dit toestel bewaard.');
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
    draw(false);
  };
  s.addEventListener('input', () => set(Number(s.value)));
  s.addEventListener('change', persist);
  $('lessBtn').addEventListener('click', () => { set(st.stop - 2); persist(); });
  $('moreBtn').addEventListener('click', () => { set(st.stop + 2); persist(); });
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
  all[st.mode] = { i: st.i, answers: st.answers.map((a) => (a === undefined ? null : a)), stop: st.stop, ms: Math.round(st.watch?.value() ?? 0) };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
