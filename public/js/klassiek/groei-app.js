// Groei page (/puzzels/groei/, flag 'groei', issue #130): per area (the home's sections), per game the player's own
// course over their play days, read from this device only (groei.js). Each game: the level switch (only the levels
// played), one line in words (the text equivalent), a calm bar chart of the share right (Lichtspoor: the longest
// trail), a second chart of the time per answer only where the clock was on (two measures, two charts: never one
// chart with two scales), the same days as a table, and the method with its source as the game names it. No total,
// no score, no norm, no other players. Reached from Instellingen › Voortgang, and only while Voortgang is on.
import { klassiekOpen, registerOffline, flagOn, formatTime } from './platform.js';
import { $, h, loadJson, kissOn, markKiss } from './shell.js';
import { msg, startLang, locale } from './lang.js';
import { progressOn, clearProgress } from './kijken.js';
import { GROEI_FLAG, AREAS, GAMES, readHistory, course, levelsPlayed, lastLevel, SHOWN_DAYS } from './groei.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const st = { cfg: null, host: '', hist: {}, level: {} };

// ---------- words (every key a literal, for the message tables) ----------

function areaName(id) {
  switch (id) {
    case 'kijken': return msg('Kijken');
    case 'logica': return msg('Logica');
    case 'onthouden': return msg('Onthouden');
    default: return msg('Klassiekers');
  }
}

function gameName(id) {
  switch (id) {
    case 'schijn': return msg('Schijn');
    case 'draaiblok': return msg('Draaiblok');
    case 'patroonraam': return msg('Patroonraam');
    case 'reeksen': return msg('Reeksen');
    case 'raadsel': return msg('Raadsel');
    case 'logigram': return msg('Logigram');
    case 'lichtspoor': return msg('Lichtspoor');
    case 'inlegwerk': return msg('Inlegwerk');
    default: return msg('Mahjong');
  }
}

/** The method and its source, the very line the game shows after an answer; null for a game of our own without one. */
function methodLine(id) {
  switch (id) {
    case 'schijn': return msg('Klassieke figuren uit het onderzoek naar waarneming: Müller-Lyer (1889), Ponzo (1911), Ebbinghaus (Titchener, 1901), de cafémuur (Gregory en Heard, 1979) en gelijktijdig contrast. Eigen tekeningen.');
    case 'draaiblok': return msg('Mentale rotatie, zoals in het onderzoek van Shepard en Metzler (1971). Eigen figuren.');
    case 'patroonraam': return msg('Matrixpuzzels met rijregels, zoals in het onderzoek naar redeneren (de regels volgens Carpenter, Just en Shell, 1990). Eigen generator, geen bestaande opgaven.');
    case 'reeksen': return msg('Reeksen aanvullen, zoals in het onderzoek naar regels in reeksen (Simon en Kotovsky, 1963; Holzman, Pellegrino en Glaser, 1983). Eigen generator, geen bestaande opgaven.');
    case 'lichtspoor': return msg('Blokjes nawijzen, naar de Corsi-taak (Corsi, 1972; Kessels e.a., 2000); achterstevoren naar Kessels e.a. (2008). Eigen borden.');
    default: return null;
  }
}

function levelName(level) {
  const [base, order] = level.split(':');
  let name;
  switch (base) {
    case 'makkelijk': name = msg('Makkelijk'); break;
    case 'normaal': name = msg('Normaal'); break;
    case 'moeilijk': name = msg('Moeilijk'); break;
    default: name = base.replace('x', ' × ');
  }
  return order === 'achteruit' ? msg('{level}, achterstevoren', { level: name }) : name;
}

/**
 * A YYYY-MM-DD day (the device's own calendar) in the page's language: "29 dec." (short), "29 december 2026" (long),
 * or for the table the short one with the year only when it is not this year.
 */
function dayLabel(day, how = 'short') {
  const [y, m, d] = day.split('-').map(Number);
  const opts = how === 'long' ? { day: 'numeric', month: 'long', year: 'numeric' }
    : how === 'table' && y !== new Date().getFullYear() ? { day: 'numeric', month: 'short', year: 'numeric' }
      : { day: 'numeric', month: 'short' };
  try {
    return new Intl.DateTimeFormat(locale(), opts).format(new Date(y, m - 1, d));
  } catch {
    return day;
  }
}

let pctFmt = null;
function pct(share) {
  try { pctFmt ??= new Intl.NumberFormat(locale(), { style: 'percent', maximumFractionDigits: 0 }); } catch { pctFmt = null; }
  return pctFmt ? pctFmt.format(share) : `${Math.round(share * 100)}%`;
}

/** One day in words, for the tooltip and the table. */
function dayWords(kind, p) {
  if (kind === 'span') return msg('Langste spoor: {n} {n|vakje|vakjes} · {r} van {all} pogingen goed', { n: p.best, r: p.r, all: p.n });
  if (kind === 'solve') return msg('{r} van {all} zonder hulp opgelost', { r: p.r, all: p.n });
  return msg('{r} van {all} goed', { r: p.r, all: p.n });
}

/**
 * The course of the shown days in one or two sentences: the first day and the last, nothing else compared. `total` is
 * every kept day at this level; past SHOWN_DAYS the words say that the first one is the first shown.
 */
function summary(kind, pts, total) {
  const first = pts[0];
  const last = pts[pts.length - 1];
  const more = total > pts.length;
  const parts = [more
    ? msg('{n} speeldagen op dit niveau; hier de laatste {shown}.', { n: total, shown: pts.length })
    : msg('{n} {n|speeldag|speeldagen} op dit niveau.', { n: pts.length })];
  if (pts.length === 1) parts.push(msg('{day}: {what}.', { day: dayLabel(first.day, 'long'), what: dayWords(kind, first) }));
  else {
    parts.push(more
      ? msg('Eerste getoonde dag ({day}): {what}.', { day: dayLabel(first.day, 'long'), what: dayWords(kind, first) })
      : msg('Eerste dag ({day}): {what}.', { day: dayLabel(first.day, 'long'), what: dayWords(kind, first) }));
    parts.push(msg('Laatste dag ({day}): {what}.', { day: dayLabel(last.day, 'long'), what: dayWords(kind, last) }));
  }
  const timed = pts.filter((p) => p.msPer !== null);
  const a = formatTime(timed[0]?.msPer);
  const b = formatTime(timed[timed.length - 1]?.msPer);
  // a whole puzzle (Mahjong, Logigram) is one "answer": its time reads per puzzle
  if (timed.length === 1) parts.push(kind === 'solve' ? msg('Met de klok aan: {t} per puzzel.', { t: a }) : msg('Met de klok aan: {t} per antwoord.', { t: a }));
  else if (timed.length > 1) parts.push(kind === 'solve' ? msg('Met de klok aan: eerst {a}, laatst {b} per puzzel.', { a, b }) : msg('Met de klok aan: eerst {a}, laatst {b} per antwoord.', { a, b }));
  return parts.join(' ');
}

// ---------- the charts (SVG, drawn at the box's own width so the type stays the page's size) ----------

const svg = (tag, attrs = {}) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
};

const H = 136; // the chart's height in px
const PAD = { top: 10, right: 6, bottom: 26, left: 52 };

/** A bar from the baseline up, its top corners rounded (4 px), its foot square on the baseline. */
function barPath(x, w, y, base) {
  const r = Math.min(4, w / 2, Math.max(0, base - y));
  return `M${x} ${base}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${base}Z`;
}

/**
 * One chart: `values` (one per shown day, null where the day has none), from 0 to `top`, with `ticks` (value,
 * label) as quiet lines. 'bar' draws bars; 'line' a 2 px line through dots, broken where a day has no value.
 * `tip(i)` says a day in words for the hover and tap layer. The drawing is hidden from screen readers: the line in
 * words and the table say the same.
 */
function chart(box, { values, top, ticks, mode, days, tip }) {
  const W = Math.max(240, Math.round(box.clientWidth || 320));
  const s = svg('svg', { class: 'gr-svg', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
  const plotW = W - PAD.left - PAD.right;
  const base = H - PAD.bottom;
  const y = (v) => base - (Math.max(0, Math.min(v, top)) / top) * (base - PAD.top);
  for (const [v, label] of ticks) {
    s.append(svg('line', { class: v === 0 ? 'gr-base' : 'gr-grid', x1: PAD.left, x2: W - PAD.right, y1: y(v), y2: y(v) }));
    const t = svg('text', { class: 'gr-tick', x: PAD.left - 8, y: y(v) + 4, 'text-anchor': 'end' });
    t.textContent = label;
    s.append(t);
  }
  const n = values.length;
  const slot = plotW / Math.max(n, 1);
  const bw = Math.max(3, Math.min(22, slot - 2)); // a 2 px surface gap at the least
  const cx = (i) => PAD.left + slot * i + slot / 2;
  if (mode === 'bar') {
    values.forEach((v, i) => {
      if (v === null) return;
      if (v <= 0) s.append(svg('line', { class: 'gr-zero', x1: cx(i) - bw / 2, x2: cx(i) + bw / 2, y1: base - 1, y2: base - 1 }));
      else s.append(svg('path', { class: 'gr-bar', d: barPath(cx(i) - bw / 2, bw, y(v), base) }));
    });
  } else {
    // a day without the clock breaks the line: no slope is drawn across a day that has no time
    let d = '';
    let pen = false;
    values.forEach((v, i) => {
      if (v === null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${cx(i).toFixed(1)} ${y(v).toFixed(1)}`;
      pen = true;
    });
    if (d) s.append(svg('path', { class: 'gr-line', d }));
    values.forEach((v, i) => { if (v !== null) s.append(svg('circle', { class: 'gr-dot', cx: cx(i), cy: y(v), r: 4 })); });
  }
  // the first and the last day under the axis (and the middle one on a wide box)
  const marks = n === 1 ? [0] : W >= 420 && n >= 5 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, n - 1];
  for (const i of marks) {
    const anchor = n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
    const x = anchor === 'start' ? Math.max(PAD.left, cx(i) - bw / 2) : anchor === 'end' ? Math.min(W - PAD.right, cx(i) + bw / 2) : cx(i);
    const t = svg('text', { class: 'gr-tick', x, y: H - 6, 'text-anchor': anchor });
    t.textContent = dayLabel(days[i]);
    s.append(t);
  }
  // the hover and tap layer: a slot as wide as the day, the whole plot high
  const tipEl = h('p', { class: 'gr-tip', 'aria-hidden': 'true', hidden: '' });
  const hl = svg('rect', { class: 'gr-hl', x: 0, y: PAD.top, width: slot, height: base - PAD.top, visibility: 'hidden' });
  s.insertBefore(hl, s.firstChild);
  let shown = -1;
  const show = (i) => {
    shown = i;
    hl.setAttribute('x', PAD.left + slot * i);
    hl.setAttribute('visibility', 'visible');
    tipEl.textContent = `${dayLabel(days[i])} · ${tip(i)}`;
    tipEl.hidden = false;
    const left = Math.min(Math.max(cx(i) - tipEl.offsetWidth / 2, 0), W - tipEl.offsetWidth);
    tipEl.style.left = `${left}px`;
  };
  const hide = () => { shown = -1; hl.setAttribute('visibility', 'hidden'); tipEl.hidden = true; };
  values.forEach((v, i) => {
    const hit = svg('rect', { class: 'gr-hit', x: PAD.left + slot * i, y: 0, width: slot, height: H });
    hit.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i); });
    // a tap shows the day; the same day tapped again, or a tap anywhere else (boot), hides it
    hit.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && shown === i) hide(); else show(i); });
    s.append(hit);
  });
  box.zbHide = hide;
  s.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
  box.replaceChildren(s, tipEl);
}

/** A value's top: the next round step above the largest (for the time chart: whole seconds or minutes). */
function niceTop(ms) {
  const steps = [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300, 600, 900, 1200, 1800].map((s) => s * 1000);
  return steps.find((s) => s >= ms) ?? Math.ceil(ms / 600000) * 600000;
}

// ---------- the page ----------

async function boot() {
  let cfg;
  try {
    cfg = await loadJson('/config.json');
  } catch {
    startLang(false);
    $('areas').textContent = 'Kon niet laden. Herlaad de pagina.';
    return;
  }
  const host = location.hostname;
  await startLang(flagOn(cfg, 'taal-en', host), { more: flagOn(cfg, 'taal-defres', host), uk: flagOn(cfg, 'taal-uk', host) });
  if (!klassiekOpen(cfg, host)) { location.replace('/honeybomb/'); return; }
  // behind its flag: where it is off, the address goes home (nothing to see, nothing kept)
  if (!flagOn(cfg, GROEI_FLAG, host)) { location.replace('/puzzels/'); return; }
  registerOffline();
  if (kissOn(cfg, host)) markKiss();
  st.cfg = cfg;
  st.host = host;
  bindWipe();
  render();
  // a turned phone or a resized window draws the charts at their new width
  let t = 0;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(redraw, 150); });
  // a tap outside a chart hides its day label
  document.addEventListener('pointerdown', (e) => {
    for (const box of document.querySelectorAll('.gr-plot')) if (!box.contains(e.target)) box.zbHide?.();
  });
  // back from a game (the browser's back, or another tab): the latest days
  window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });
  $('app').dataset.ready = 'true';
}

function render() {
  const on = progressOn();
  $('offCard').hidden = on;
  $('wipeCard').hidden = !on;
  const root = $('areas');
  root.textContent = '';
  if (!on) return;
  st.hist = readHistory();
  for (const area of AREAS) {
    const games = area.games.filter((g) => flagOn(st.cfg, g, st.host));
    if (!games.length) continue;
    const head = `area-${area.id}`;
    const sec = h('section', { class: 'gr-area', 'aria-labelledby': head, 'data-area': area.id },
      h('h2', { class: 'gr-area-title', id: head }, areaName(area.id)));
    for (const g of games) sec.append(gameCard(g));
    root.append(sec);
  }
  redraw();
}

function gameCard(game) {
  const info = GAMES[game];
  const played = levelsPlayed(st.hist, game);
  const head = `game-${game}`;
  // the game's mark (marks.svg), as on its page, before its name
  const mark = svg('svg', { class: 'kl-mark', 'aria-hidden': 'true' });
  mark.append(svg('use', { href: `/img/marks.svg#${game}` }));
  const card = h('article', { class: 'z-card gr-game', 'data-game': game, 'aria-labelledby': head },
    h('h3', { id: head }, mark, h('span', {}, gameName(game))));
  if (!played.length) {
    card.append(h('p', { class: 'gr-empty' }, msg('Nog niets bewaard. Speel {game} terwijl Voortgang aan staat.', { game: gameName(game) }),
      ' ', h('a', { href: `/klassiek/${game}/?nieuw=1` }, msg('Speel {game}', { game: gameName(game) }))));
  } else {
    const want = st.level[game];
    const level = played.some((p) => p.level === want) ? want : lastLevel(st.hist, game);
    st.level[game] = level;
    if (played.length > 1) {
      const group = h('div', { class: 'kl-levels gr-levels', role: 'group', 'aria-label': msg('Niveau') });
      for (const p of played) {
        const b = h('button', { type: 'button', 'aria-pressed': String(p.level === level), 'data-level': p.level }, levelName(p.level));
        b.addEventListener('click', () => {
          st.level[game] = p.level;
          const fresh = gameCard(game);
          card.replaceWith(fresh);
          drawCard(fresh);
          fresh.querySelector(`[data-level="${p.level}"]`)?.focus({ preventScroll: true });
        });
        group.append(b);
      }
      card.append(group);
    } else card.append(h('p', { class: 'gr-level' }, `${msg('Niveau')}: ${levelName(level)}`));
    const pts = course(st.hist, game, level);
    const total = played.find((p) => p.level === level).days;
    card.append(h('p', { class: 'gr-summary' }, summary(info.kind, pts, total)));
    const shownNote = total > SHOWN_DAYS ? msg('De laatste {n} speeldagen.', { n: SHOWN_DAYS }) : '';
    card.append(h('figure', { class: 'gr-fig', 'aria-hidden': 'true' },
      h('figcaption', {}, info.kind === 'span' ? msg('Langste spoor per speeldag') : info.kind === 'solve' ? msg('Zonder hulp opgelost, per speeldag') : msg('Goed per speeldag'), shownNote ? ` · ${shownNote}` : ''),
      h('div', { class: 'gr-plot', 'data-chart': 'main' })));
    if (info.kind !== 'span') {
      const timed = pts.some((p) => p.msPer !== null);
      card.append(timed
        ? h('figure', { class: 'gr-fig', 'aria-hidden': 'true' }, h('figcaption', {}, info.kind === 'solve' ? msg('Tijd per puzzel, alleen met de klok aan') : msg('Tijd per antwoord, alleen met de klok aan')), h('div', { class: 'gr-plot', 'data-chart': 'time' }))
        : h('p', { class: 'gr-note' }, msg('Nog geen tijd: die telt alleen met de klok aan.')));
    }
    card.append(table(info.kind, pts));
  }
  const method = methodLine(game);
  if (method) card.append(h('p', { class: 'gr-method' }, method));
  return card;
}

/** The same days as a table (the charts' text equivalent), newest first, folded away until asked. */
function table(kind, pts) {
  const cols = kind === 'span'
    ? [msg('Dag'), msg('Langste spoor'), msg('Pogingen goed')]
    : [msg('Dag'), kind === 'solve' ? msg('Zonder hulp') : msg('Goed'), kind === 'solve' ? msg('Tijd per puzzel') : msg('Tijd per antwoord')];
  const rows = [...pts].reverse().map((p) => h('tr', {},
    h('th', { scope: 'row' }, dayLabel(p.day, 'table')),
    ...(kind === 'span'
      ? [h('td', {}, msg('{n} {n|vakje|vakjes}', { n: p.best })), h('td', {}, msg('{n} van {all}', { n: p.r, all: p.n }))]
      : [h('td', {}, `${msg('{n} van {all}', { n: p.r, all: p.n })} (${pct(p.share ?? 0)})`), h('td', {}, p.msPer === null ? '–' : formatTime(p.msPer))])));
  return h('details', { class: 'gr-table' },
    h('summary', {}, msg('Als tabel')),
    h('div', { class: 'gr-scroll' }, h('table', {},
      h('thead', {}, h('tr', {}, ...cols.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, ...rows))));
}

function redraw() {
  for (const card of document.querySelectorAll('.gr-game')) drawCard(card);
}

function drawCard(card) {
  const game = card.dataset.game;
  const level = st.level[game];
  if (!level) return;
  const info = GAMES[game];
  const pts = course(st.hist, game, level);
  const days = pts.map((p) => p.day);
  const main = card.querySelector('[data-chart="main"]');
  if (main) {
    if (info.kind === 'span') {
      const top = info.max?.[level.split(':')[0]] ?? Math.max(1, ...pts.map((p) => p.best));
      const half = Math.round(top / 2);
      chart(main, { values: pts.map((p) => p.best), top, ticks: [[0, '0'], [half, String(half)], [top, String(top)]], mode: 'bar', days, tip: (i) => dayWords('span', pts[i]) });
    } else {
      chart(main, { values: pts.map((p) => p.share), top: 1, ticks: [[0, pct(0)], [0.5, pct(0.5)], [1, pct(1)]], mode: 'bar', days, tip: (i) => dayWords(info.kind, pts[i]) });
    }
  }
  const time = card.querySelector('[data-chart="time"]');
  if (time) {
    const top = niceTop(Math.max(...pts.map((p) => p.msPer ?? 0)));
    chart(time, {
      values: pts.map((p) => p.msPer), top, ticks: [[0, formatTime(0)], [top / 2, formatTime(top / 2)], [top, formatTime(top)]], mode: 'line', days,
      tip: (i) => (pts[i].msPer === null ? msg('klok uit') : info.kind === 'solve' ? msg('{t} per puzzel', { t: formatTime(pts[i].msPer) }) : msg('{t} per antwoord', { t: formatTime(pts[i].msPer) })),
    });
  }
}

// ---------- Wis mijn voortgang: asked once more, then everything Voortgang keeps is gone ----------

function bindWipe() {
  const ask = (open) => {
    $('wipeStart').hidden = open;
    $('wipeAsk').hidden = !open;
    (open ? $('wipeNo') : $('wipeBtn')).focus({ preventScroll: true });
  };
  $('wipeBtn').addEventListener('click', () => { $('wipeDone').textContent = ''; ask(true); });
  $('wipeNo').addEventListener('click', () => ask(false));
  $('wipeYes').addEventListener('click', () => {
    clearProgress();
    st.level = {};
    ask(false);
    render();
    $('wipeDone').textContent = msg('Gewist. Voortgang staat nog aan; vanaf nu telt alles opnieuw.');
  });
}

boot();
