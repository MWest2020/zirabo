// Raadsel page (flag 'raadsel'): one story riddle. Read the story, pick one of four answers; then the
// verdict, the sentence that gives it away lit, and a short explanation. Two gentle hints: first the
// sentence to read again, then one wrong answer struck out. No timer pressure: the clock counts up.
// A new riddle skips the ones this device has seen until the level's list is through.
import { RAADSEL_LEVELS, RAADSEL_LABELS, KIND, pickRiddle, byId, isRight } from './raadsel.js';
import { loadProgress, saveProgress, markDone, formatTime, loadPref, savePref } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { tx, lang } from './lang.js';

const GAME = 'raadsel';
const LETTERS = ['A', 'B', 'C', 'D'];

const st = {
  ctx: null,
  r: null, // the riddle
  choice: -1, // the answer chosen (index), -1 before
  hints: 0, // 0, 1 (the sentence lit), 2 (also a wrong answer struck out)
  struck: -1, // the wrong answer the second hint struck out
  watch: null,
  done: false,
};

const L = () => lang();
const T = () => st.r[L()];

async function boot() {
  const ctx = await startPage({ game: GAME, levels: RAADSEL_LEVELS, defaultLevel: 'makkelijk', flag: 'raadsel' });
  if (!ctx) return;
  st.ctx = ctx;
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, RAADSEL_LABELS);
  renderMore(ctx);
  const saved = loadProgress(GAME, ctx.level, ctx.pick.id);
  // a riddle begun stays this riddle after a reload, whatever has been seen since
  st.r = (saved?.id && byId(saved.id)) || pickRiddle(ctx.pick.seed, ctx.level, loadPref('raadsel:seen', []));
  if (!st.r) return;
  st.hints = Math.min(2, Number.isInteger(saved?.hints) ? saved.hints : 0);
  st.struck = Number.isInteger(saved?.struck) ? saved.struck : -1;
  st.watch = stopwatch(Number(saved?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  build();
  $('hintBtn').addEventListener('click', hint);
  $('nextBtn').addEventListener('click', () => $('newPuzzle')?.click());
  bindKeys();
  if (Number.isInteger(saved?.choice) && saved.choice >= 0 && saved.choice < 4) {
    answer(saved.choice, false);
  } else {
    st.watch.start();
    status(tx('Lees het verhaal en kies een antwoord.', 'Read the story and pick an answer.'));
  }
  window.addEventListener('pagehide', persist);
}

function build() {
  const t = T();
  $('kind').textContent = KIND[st.r.kind][L()];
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
    b.addEventListener('click', () => answer(i, true));
    opts.append(b);
  });
  render();
}

function render() {
  const t = T();
  for (const li of $('story').children) li.classList.toggle('key', (st.hints >= 1 || st.done) && Number(li.dataset.i) === st.r.key);
  for (const b of $('options').children) {
    const i = Number(b.dataset.i);
    const right = i === t.answer;
    b.classList.toggle('struck', i === st.struck && !st.done);
    b.classList.toggle('right', st.done && right);
    b.classList.toggle('wrong', st.done && i === st.choice && !right);
    b.disabled = st.done || i === st.struck;
    let label = `${LETTERS[i]}: ${t.options[i]}`;
    if (st.done && right) label += tx(' (het goede antwoord)', ' (the right answer)');
    else if (st.done && i === st.choice) label += tx(' (jouw antwoord)', ' (your answer)');
    else if (i === st.struck) label += tx(' (valt af)', ' (ruled out)');
    b.setAttribute('aria-label', label);
  }
  $('hintBtn').disabled = st.done || st.hints >= 2;
}

function hint() {
  if (st.done || st.hints >= 2) return;
  st.hints += 1;
  const t = T();
  if (st.hints === 1) {
    status(tx(`Hint: lees zin ${st.r.key + 1} nog eens goed.`, `Hint: read sentence ${st.r.key + 1} again carefully.`));
  } else {
    // one wrong answer out, always the same one for this riddle
    const wrong = [0, 1, 2, 3].filter((i) => i !== t.answer);
    st.struck = wrong[st.r.id.charCodeAt(st.r.id.length - 1) % wrong.length];
    status(tx(`Hint: ${LETTERS[st.struck]} valt af.`, `Hint: ${LETTERS[st.struck]} is ruled out.`));
  }
  render();
  persist();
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
  }
  puzzleFinished(ctx);
  $('app').dataset.done = 'true';
  $('verdict').textContent = right ? tx('Goed!', 'Right!') : tx(`Net niet. Het goede antwoord is ${LETTERS[t.answer]}.`, `Not quite. The right answer is ${LETTERS[t.answer]}.`);
  $('verdict').dataset.right = String(right);
  $('explain').textContent = t.explain;
  $('result').hidden = false;
  render();
  const score = loadPref('raadsel:score', { right: 0, all: 0 });
  status(tx(`${score.right} van ${score.all} raadsels goed.`, `${score.right} of ${score.all} riddles right.`));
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
    const i = ['1', '2', '3', '4'].indexOf(k) >= 0 ? Number(k) - 1 : LETTERS.indexOf(k);
    if (i >= 0 && i !== st.struck) { e.preventDefault(); answer(i, true); }
  });
}

function status(text) { $('status').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.r) return;
  saveProgress(GAME, ctx.level, ctx.pick.id, { id: st.r.id, choice: st.choice, hints: st.hints, struck: st.struck, ms: Math.round(st.watch.value()) });
}

boot();
