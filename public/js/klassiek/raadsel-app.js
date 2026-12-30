// Raadsel page (flag 'raadsel'): one story riddle. Read the story, pick one of four answers; then the
// verdict, the sentence that gives it away lit and quoted, and a short explanation. A tap picks an answer,
// "Kies" (or a second tap) gives it, so a slip of the thumb costs nothing. Gentle hints: a nudge by kind, one
// wrong answer struck out, then (not on Moeilijk, HINTS) the sentence to read again (that one gives the most
// away). No timer pressure: the clock counts up. Every text in the page's language (nl, en, de, fr, es).
// A new riddle skips the ones this device has seen until the level's list is through.
import { RAADSEL_LEVELS, RAADSEL_LABELS, KIND, NUDGE, HINTS, pickRiddle, byId, isRight, pool } from './raadsel.js';
import { loadProgress, saveProgress, markDone, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { msg, lang, pick as inLang } from './lang.js';
import { record } from './groei.js';

const GAME = 'raadsel';
const LETTERS = ['A', 'B', 'C', 'D'];

const st = {
  ctx: null,
  r: null, // the riddle
  choice: -1, // the answer given (index), -1 before
  picked: -1, // the answer tapped but not yet given
  hints: 0, // 0, 1 (the nudge), 2 (a wrong answer struck out), 3 (also the sentence lit)
  struck: -1, // the wrong answer the second hint struck out
  watch: null,
  done: false,
};

const L = () => lang();
/** The riddle in the page's language (English if a language were ever missing). */
const T = () => st.r[L()] ?? st.r.en;
const maxHints = () => HINTS[st.ctx.level] ?? 3;

async function boot() {
  const ctx = await startPage({ game: GAME, levels: RAADSEL_LEVELS, defaultLevel: 'makkelijk', flag: 'raadsel' });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, RAADSEL_LABELS);
  renderMore(ctx);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  // a riddle begun stays this riddle after a reload, whatever has been seen since; a saved riddle of another
  // level (the ids were renumbered on 28 Dec 2026, when Makkelijk and Normaal were rewritten) starts fresh
  const kept = saved?.id ? byId(saved.id) : null;
  const resume = kept && pool(ctx.level).includes(kept) ? saved : null;
  st.r = (resume && kept) || pickRiddle(ctx.pick.seed, ctx.level, loadPref('raadsel:seen', []));
  if (!st.r) return;
  st.hints = Math.min(maxHints(), Number.isInteger(resume?.hints) ? resume.hints : 0);
  // the struck answer is always a wrong one; a kept one that is now the right answer is dropped
  st.struck = Number.isInteger(resume?.struck) && resume.struck !== T().answer ? resume.struck : -1;
  st.watch = stopwatch(Number(resume?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  build();
  $('hintBtn').addEventListener('click', hint);
  $('nextBtn').addEventListener('click', () => $('newPuzzle')?.click());
  $('pickBtn').addEventListener('click', () => { if (st.picked >= 0) answer(st.picked, true); });
  bindKeys();
  if (Number.isInteger(resume?.choice) && resume.choice >= 0 && resume.choice < 4) {
    answer(resume.choice, false);
  } else {
    st.watch.start();
    status(msg('Lees het raadsel en kies een antwoord.'));
  }
  window.addEventListener('pagehide', persist);
}

function build() {
  const t = T();
  $('kind').textContent = inLang(KIND[st.r.kind]);
  $('title').textContent = t.title;
  const story = $('story');
  story.textContent = '';
  t.story.forEach((line, i) => story.append(h('li', { 'data-i': i }, line)));
  $('question').textContent = t.question;
  const opts = $('options');
  opts.textContent = '';
  t.options.forEach((text, i) => {
    const b = h('button', { type: 'button', class: 'rd-opt', 'data-i': i },
      h('span', { class: 'rd-letter', 'aria-hidden': 'true' }, LETTERS[i]), h('span', { class: 'rd-text' }, text));
    b.addEventListener('click', () => pick(i));
    opts.append(b);
  });
  render();
}

function render() {
  const t = T();
  for (const li of $('story').children) li.classList.toggle('key', (st.hints >= 3 || st.done) && Number(li.dataset.i) === st.r.key);
  for (const b of $('options').children) {
    const i = Number(b.dataset.i);
    const right = i === t.answer;
    b.classList.toggle('struck', i === st.struck && !st.done);
    b.classList.toggle('picked', i === st.picked && !st.done);
    b.setAttribute('aria-pressed', String(i === st.picked && !st.done));
    b.classList.toggle('right', st.done && right);
    b.classList.toggle('wrong', st.done && i === st.choice && !right);
    b.disabled = st.done || i === st.struck;
    let label = `${LETTERS[i]}: ${t.options[i]}`;
    if (st.done && right) label += ` (${msg('het goede antwoord')})`;
    else if (st.done && i === st.choice) label += ` (${msg('jouw antwoord')})`;
    else if (i === st.struck) label += ` (${msg('valt af')})`;
    b.setAttribute('aria-label', label);
  }
  $('hintBtn').disabled = st.done || st.hints >= maxHints();
  $('pickBtn').hidden = st.done;
  $('pickBtn').disabled = st.picked < 0;
  $('pickBtn').textContent = st.picked >= 0 ? msg('Kies {l}', { l: LETTERS[st.picked] }) : msg('Kies');
}

function hint() {
  if (st.done || st.hints >= maxHints()) return;
  st.hints += 1;
  const t = T();
  if (st.hints === 1) {
    status(msg('Hint: {text}', { text: inLang(NUDGE[st.r.kind]) }));
  } else if (st.hints === 2) {
    // one wrong answer out, always the same one for this riddle
    const wrong = [0, 1, 2, 3].filter((i) => i !== t.answer);
    st.struck = wrong[st.r.id.charCodeAt(st.r.id.length - 1) % wrong.length];
    if (st.picked === st.struck) st.picked = -1;
    status(msg('Hint: {l} valt af.', { l: LETTERS[st.struck] }));
  } else {
    status(msg('Hint: lees regel {n} nog eens goed.', { n: st.r.key + 1 }));
  }
  render();
  persist();
  // what the hint points at (the answer struck out, the sentence lit) scrolled into the card's view
  const at = st.hints === 2 ? $('options').querySelector(`[data-i="${st.struck}"]`) : st.hints === 3 ? $('story').querySelector(`[data-i="${st.r.key}"]`) : null;
  if (at) reveal(at);
}

/** Scrolls the play panel (only the panel, never the page) so el is in view. */
function reveal(el) {
  const box = document.querySelector('.kl-panel');
  const b = box.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (r.top < b.top + 8) box.scrollTop -= b.top + 8 - r.top;
  else if (r.bottom > b.bottom - 8) box.scrollTop += Math.min(r.bottom - b.bottom + 8, r.top - b.top - 8);
}

/** A tap picks an answer; a second tap on the same one gives it (as "Kies" does). */
function pick(i) {
  if (st.done || i === st.struck) return;
  if (st.picked === i) { answer(i, true); return; }
  st.picked = i;
  render();
  status(msg('Tik {l} nog eens, of Kies {l}.', { l: LETTERS[i] }));
}

function answer(i, fresh) {
  if (st.done) return;
  st.choice = i;
  st.done = true;
  const ms = st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const t = T();
  const right = isRight(st.r, L(), i);
  const { ctx } = st;
  if (fresh) {
    if (ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
    const seen = loadPref('raadsel:seen', []);
    if (!seen.includes(st.r.id)) savePref('raadsel:seen', [...seen, st.r.id].slice(-300));
    const score = loadPref('raadsel:score', { right: 0, all: 0 });
    savePref('raadsel:score', { right: (score.right || 0) + (right ? 1 : 0), all: (score.all || 0) + 1 });
    // Groei (only with Voortgang on): the clock of Raadsel is always on, so the time counts too
    record(GAME, ctx.level, { n: 1, r: right ? 1 : 0, timed: 1, ms });
  }
  puzzleFinished(ctx);
  $('app').dataset.done = 'true';
  $('verdict').textContent = right ? msg('Goed!') : msg('Net niet. Het goede antwoord is {l}.', { l: LETTERS[t.answer] });
  $('verdict').dataset.right = String(right);
  // the sentence that gives it away, quoted: on a phone the story may have scrolled out of view
  $('explain').textContent = '';
  $('explain').append(h('q', { class: 'rd-quote' }, t.story[st.r.key]), ' ', t.explain);
  $('result').hidden = false;
  render();
  const score = loadPref('raadsel:score', { right: 0, all: 0 });
  const seen = new Set(loadPref('raadsel:seen', []));
  const inLevel = pool(ctx.level).filter((x) => seen.has(x.id)).length;
  status(msg('Goed: {right} van {all} · gespeeld op dit niveau: {played} van {total}.',
    { right: score.right, all: score.all, played: inLevel, total: pool(ctx.level).length }));
  persist();
  bindLevels(ctx, RAADSEL_LABELS);
  renderMore(ctx);
  if (fresh) {
    $('result').scrollIntoView?.({ block: 'nearest' });
    $('nextBtn').focus({ preventScroll: true });
  }
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const k = e.key.toUpperCase();
    if (k === 'ENTER' && st.picked >= 0 && !e.target?.closest?.('button')) { e.preventDefault(); answer(st.picked, true); return; }
    const i = ['1', '2', '3', '4'].indexOf(k) >= 0 ? Number(k) - 1 : LETTERS.indexOf(k);
    if (i >= 0 && i !== st.struck) { e.preventDefault(); pick(i); }
  });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.r) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { id: st.r.id, choice: st.choice, hints: st.hints, struck: st.struck, ms: Math.round(st.watch.value()) });
}

boot();
