// Woordraden page: guess today's word (or a new one) in six tries, 4, 5 or 6 letters, in Dutch or
// English, behind the flag `woordraden`. A guess must be a real word. The marks are told by shape
// as well as colour: a square tile is in the right place, a round one is in the word elsewhere, a
// flat struck-through one is not in the word (and every tile says so to a screen reader).
import { score, keyMarks, answerFor, WR_LEVELS, WR_LABELS, WR_LANGS, TRIES } from './guess.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref } from './platform.js';
import { $, h, loadJson, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished } from './shell.js';
import { msg, tx, lang, MORE } from './lang.js';
import { KEYBOARDS, keyLetter } from './letters.js';
import { showEnd } from './endcard.js';
import { useNeutral } from './neutral.js';

const GAME = 'woordraden';
const SAID_NL = { right: 'goede plek', elsewhere: 'zit erin, andere plek', absent: 'zit er niet in' };
const SAID_EN = { right: 'right place', elsewhere: 'in the word, elsewhere', absent: 'not in the word' };
const SAID = new Proxy({}, { get: (_, k) => tx(SAID_NL[k], SAID_EN[k]) });

const st = {
  ctx: null,
  lang: 'nl',
  n: 5,
  answer: '',
  allowed: null,
  guesses: [],
  typing: '',
  watch: null,
  done: false, // 'won' | 'lost' | false
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: WR_LEVELS, defaultLevel: '5', flag: 'woordraden' });
  if (!ctx) return;
  st.ctx = ctx;
  // German, French and Spanish (flag taal-defres): the page's own language, no switch; Dutch and English
  // pages keep their NL/EN choice (the platform's language until the player picks one here)
  const own = MORE.includes(lang());
  const want = own ? lang() : loadPref('woordraden:taal', lang());
  st.lang = WR_LANGS.includes(want) ? want : 'nl';
  if (own) $('langs').hidden = true;
  st.n = Number(ctx.level);
  $('meta').textContent = puzzleTitle(ctx.pick);
  // the switches first: a list that cannot load still leaves the way to another
  bindLevels(ctx, WR_LABELS);
  renderMore(ctx);
  bindLangs();
  let list;
  try {
    list = await loadJson(`/klassiek/woordraden/${st.lang}-${st.n}.json`);
  } catch {
    status('De woordenlijst kon niet laden. Herlaad de pagina.');
    return;
  }
  st.allowed = new Set(list.allowed);
  // English (flag en-neutraal): no US-only or UK-only answer for new puzzles and days from daily.enNeutralFrom
  const answers = list.answersNeutral && useNeutral(ctx, st.lang) ? list.answersNeutral : list.answers;
  st.answer = answerFor(answers, ctx.pick, ctx.cfg.daily.launchDate);

  const saved = loadProgress(GAME, ctx.level, ctx.pick.id)?.[st.lang];
  const ok = (g) => typeof g === 'string' && g.length === st.n && st.allowed.has(g);
  // a list from an older build may not hold this word any more: then start afresh
  const same = saved?.answer === st.answer;
  if (same && Array.isArray(saved.guesses)) st.guesses = saved.guesses.filter(ok).slice(0, TRIES);
  st.watch = stopwatch(same ? Number(saved?.ms) || 0 : 0, (ms) => { $('timer').textContent = formatTime(ms); });
  buildBoard();
  buildKeys();
  bindKeys();
  render();
  const won = st.guesses.includes(st.answer);
  if (won || st.guesses.length >= TRIES) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    // this language's own time first (each language is played on its own)
    finish(won, (same && Number(saved?.ms)) || (won ? done?.ms : 0) || 0, false);
  } else {
    st.watch.start();
    const left = TRIES - st.guesses.length;
    status(st.guesses.length ? msg('Nog {left} {left|poging|pogingen}.', { left })
      : st.ctx.kiss ? '' : msg('Raad het woord van {n} letters in {TRIES} beurten.', { n: st.n, TRIES }));
  }
  window.addEventListener('pagehide', persist);
}

// ---------- building ----------

function buildBoard() {
  const board = $('board');
  board.textContent = '';
  board.dataset.n = String(st.n);
  for (let r = 0; r < TRIES; r++) {
    const row = h('div', { class: 'wr-row', role: 'row', 'aria-label': msg('Poging {n}', { n: r + 1 }) });
    for (let i = 0; i < st.n; i++) row.append(h('span', { class: 'wr-tile', role: 'cell' }));
    board.append(row);
  }
}

function buildKeys() {
  const keys = $('keys');
  keys.textContent = '';
  (KEYBOARDS[st.lang] ?? KEYBOARDS.nl).forEach((row, k) => {
    const line = h('div', { class: 'kw-row' });
    if (k === 2) line.append(h('button', { type: 'button', class: 'kw-key kw-wide', 'data-key': 'enter', onclick: () => submit() }, 'Raad'));
    for (const ch of row) line.append(h('button', { type: 'button', class: 'kw-key', 'data-key': ch, onclick: () => type(ch) }, ch));
    if (k === 2) line.append(h('button', { type: 'button', class: 'kw-key kw-wide', 'data-key': 'back', 'aria-label': 'Wissen', onclick: () => back() }, '⌫'));
    keys.append(line);
  });
}

function bindLangs() {
  for (const b of $('langs').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === st.lang));
    b.addEventListener('click', () => {
      if (b.dataset.lang === st.lang) return;
      persist();
      savePref('woordraden:taal', b.dataset.lang);
      location.reload();
    });
  }
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done) return;
    const k = e.key;
    const ch = keyLetter(k, st.lang); // a letter of the word's language (ä in German, ñ in Spanish)
    if (ch) {
      e.preventDefault();
      // German ß types SS: both letters, and only when both still fit in the row
      if (ch.length <= st.n - st.typing.length) for (const c of ch) type(c);
      return;
    }
    if (k === 'Backspace') { e.preventDefault(); back(); return; }
    // Enter guesses too (the last letter already does), also right after a tap on the page's
    // keyboard; on another button or link
    // (a level, the language, Meer puzzels) it does that button's own work
    if (k === 'Enter' && !e.target?.closest?.('button:not(.kw-key), a')) { e.preventDefault(); submit(); }
  });
}

// ---------- playing ----------

const clearBad = () => {
  const row = $('board').children[st.guesses.length];
  if (row) { delete row.dataset.bad; row.classList.remove('wr-shake'); }
};

/** A refused word: the row shakes once (none with reduced motion, see kiss.css) and stays as typed. */
function refuse(g) {
  const row = $('board').children[st.guesses.length];
  // the same word again (Enter or Raad on the refused row): shake again, the line is already there
  const again = row.dataset.bad === 'true';
  row.dataset.bad = 'true';
  row.classList.remove('wr-shake');
  void row.offsetWidth; // restart the animation
  row.classList.add('wr-shake');
  if (!again) status(msg('{g} staat niet in de woordenlijst.', { g }));
}

// the last letter of the row is the guess itself: no Enter needed (Mark, 17 Dec 2026: "laatste letter
// intoetsen is gewoon een poging, een extra Enter is irritant")
function type(ch) {
  if (st.done || st.typing.length >= st.n) return;
  clearBad();
  st.typing += ch;
  render();
  if (st.typing.length === st.n) submit();
}

function back() {
  if (st.done || !st.typing) return;
  clearBad();
  st.typing = st.typing.slice(0, -1);
  render();
}

function submit() {
  if (st.done) return;
  const g = st.typing;
  // an empty row: nothing to guess (also Enter right after the last letter already guessed)
  if (!g) return;
  if (g.length < st.n) { status(msg('Een woord van {n} letters, graag.', { n: st.n })); return; }
  if (!st.allowed.has(g)) { refuse(g); return; }
  st.guesses.push(g);
  st.typing = '';
  render();
  persist();
  if (g === st.answer) { finish(true, st.watch.stop(), true); return; }
  if (st.guesses.length >= TRIES) { finish(false, st.watch.stop(), true); return; }
  const left = TRIES - st.guesses.length;
  const marks = score(g, st.answer);
  const right = marks.filter((m) => m === 'right').length;
  const elsewhere = marks.filter((m) => m === 'elsewhere').length;
  status(msg('{g}: {right} op de goede plek, {elsewhere} op een andere plek. Nog {left} {left|poging|pogingen}.', { g, right, elsewhere, left }));
}

// ---------- drawing ----------

function render() {
  const rows = $('board').children;
  for (let r = 0; r < TRIES; r++) {
    const row = rows[r];
    const g = st.guesses[r];
    const marks = g ? score(g, st.answer) : null;
    const text = g ?? (r === st.guesses.length && !st.done ? st.typing : '');
    if (r !== st.guesses.length) { delete row.dataset.bad; row.classList.remove('wr-shake'); }
    [...row.children].forEach((tile, i) => {
      tile.textContent = text[i] ?? '';
      tile.className = `wr-tile${marks ? ` ${marks[i]}` : text[i] ? ' typed' : ''}`;
      tile.setAttribute('aria-label', text[i] ? `${text[i]}${marks ? `, ${SAID[marks[i]]}` : ''}` : msg('leeg'));
    });
  }
  const keys = keyMarks(st.guesses, st.answer);
  for (const b of $('keys').querySelectorAll('.kw-key[data-key]')) {
    const m = keys[b.dataset.key];
    b.classList.remove('right', 'elsewhere', 'absent');
    if (m) b.classList.add(m);
    if (b.dataset.key.length === 1) b.setAttribute('aria-label', m ? `${b.dataset.key}, ${SAID[m]}` : b.dataset.key);
    b.disabled = !!st.done;
  }
}

function finish(won, ms, fresh) {
  st.done = won ? 'won' : 'lost';
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && won && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = st.done;
  status(won
    ? msg('Geraden in {n} {n|poging|pogingen}, in {time}.', { n: st.guesses.length, time: formatTime(ms) })
    : msg('Helaas: het woord was {answer}.', { answer: st.answer }));
  render();
  bindLevels(ctx, WR_LABELS);
  renderMore(ctx);
  if (fresh) {
    showEnd(won
      ? { title: msg('Geraden'), lines: [[msg('Pogingen'), `${st.guesses.length} / ${TRIES}`], [msg('Tijd'), formatTime(ms)]] }
      : { title: msg('Niet geraden'), kind: 'over', lines: [[msg('Het woord'), String(st.answer).toUpperCase()], [msg('Tijd'), formatTime(ms)]] });
  }
}

function status(text) {
  const el = $('status');
  // the same line twice (the same refused word) is still read out again
  if (el.textContent === text) { el.textContent = ''; requestAnimationFrame(() => { el.textContent = text; }); return; }
  el.textContent = text;
}

function persist() {
  const { ctx } = st;
  if (!ctx || !st.answer) return;
  const all = loadProgress(GAME, ctx.level, ctx.pick.id) ?? {};
  all[st.lang] = { answer: st.answer, guesses: st.guesses, ms: Math.round(st.watch.value()) };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
