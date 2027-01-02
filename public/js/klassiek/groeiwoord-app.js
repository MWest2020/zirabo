// Groeiwoord page (flag 'groeiwoord'): a word ladder that grows one letter a rung. The first rung is
// given; on every next rung the player lays all letters of the word before plus one new letter (marked)
// into a word. Any real word with exactly those letters counts. Hussel, Wis, Hint (one letter in its
// place). NL and EN ladders, the puzzle's language switch as in Kruiswoord.
import {
  makePuzzle, accepts, recognisedOnly, hintFor, addedLetter, GROEIWOORD_LEVELS, GROEIWOORD_LABELS, GW_LANGS, GW_LEVELS,
} from './groeiwoord.js';
import { loadProgress, saveProgress, markDone, doneEntry, formatTime, loadPref, savePref, flagOn } from './platform.js';
import { $, h, startPage, bindLevels, renderMore, puzzleTitle, stopwatch, puzzleFinished, loadJson } from './shell.js';
import { msg, tx, lang, MORE } from './lang.js';
import { keyLetter } from './letters.js';
import { showEnd } from './endcard.js';
import { makeRng, randomSeed } from './rng.js';
import { useNeutral } from './neutral.js';

const GAME = 'groeiwoord';

const st = {
  ctx: null,
  lang: 'nl',
  list: null, // every word of the built file (kept progress is checked against this)
  counts: null, // the list a new guess is checked against
  p: null, // { ladder, rungs: [{ word, key, added, pool }] }
  rung: 1, // the rung being played (0 is the given start word)
  found: [], // the word laid on every finished rung (rung 0: the start word)
  pool: [], // this rung's letters, in the order shown
  laid: [], // per slot: the pool index laid there, or -1
  fixed: new Set(), // slots a hint filled: they stay
  hints: 0,
  watch: null,
  done: false,
};

async function boot() {
  const ctx = await startPage({ game: GAME, levels: GROEIWOORD_LEVELS, defaultLevel: '4-7', flag: 'groeiwoord' });
  if (!ctx) return;
  st.ctx = ctx;
  // German, French and Spanish (flag taal-defres): the page's own language, no switch; Dutch and English
  // pages keep their NL/EN choice (the platform's language until the player picks one here)
  const own = MORE.includes(lang());
  const want = own ? lang() : loadPref('groeiwoord:taal', lang());
  st.lang = GW_LANGS.includes(want) ? want : 'nl';
  if (own && $('langs')) $('langs').hidden = true;
  try {
    st.list = await loadJson(`/klassiek/groeiwoord/${st.lang}.json`);
  } catch {
    status(msg('De woordenlijst kon niet laden. Herlaad de pagina.'));
    return;
  }
  // flag 'groeiwoord-woorden': only words an ordinary player recognises count
  st.counts = flagOn(ctx.cfg, 'groeiwoord-woorden', ctx.host) ? recognisedOnly(st.list) : st.list;
  // English (flag en-neutraal): ladders without a US-only or UK-only rung for new puzzles and days from
  // daily.enNeutralFrom (the same words count)
  const ladders = st.list.levelsNeutral && useNeutral(ctx, st.lang) ? { ...st.list, levels: st.list.levelsNeutral } : st.list;
  st.p = makePuzzle(ladders, ctx.pick.seed, ctx.level);
  $('meta').textContent = puzzleTitle(ctx.pick);
  bindLevels(ctx, GROEIWOORD_LABELS);
  renderMore(ctx);
  bindLangs();
  const [lo, hi] = GW_LEVELS[ctx.level];
  const ladder = $('ladder');
  ladder.style.setProperty('--len', String(hi));
  ladder.style.setProperty('--rows', String(hi - lo + 1));
  ladder.lang = st.lang;
  $('pool').lang = st.lang;
  $('app').dataset.lang = st.lang;

  const all = loadProgress(GAME, ctx.level, ctx.pick.id);
  restore(all?.[st.lang]);
  st.watch = stopwatch(Number(all?.[st.lang]?.ms) || 0, (ms) => { $('timer').textContent = formatTime(ms); });
  bindTools();
  bindKeys();
  render();
  if (st.rung >= st.p.rungs.length) {
    const done = ctx.pick.kind === 'extra' ? null : doneEntry(GAME, ctx.level, ctx.pick.id);
    finish(Number(all?.[st.lang]?.ms) || done?.ms || 0, false);
  } else {
    st.watch.start();
    status(rungLine());
  }
  window.addEventListener('pagehide', persist);
}

/** The kept progress of this language (checked against the ladder), or a fresh start. */
function restore(saved) {
  const { rungs } = st.p;
  st.found = [rungs[0].word];
  st.rung = 1;
  st.hints = Number.isInteger(saved?.hints) ? saved.hints : 0;
  if (Array.isArray(saved?.found)) {
    for (let i = 1; i < saved.found.length && i < rungs.length; i++) {
      if (!accepts(st.list, rungs[i], saved.found[i])) break;
      st.found.push(String(saved.found[i]).toLowerCase());
      st.rung = i + 1;
    }
  }
  if (st.rung >= rungs.length) return;
  startRung();
  const r = rungs[st.rung];
  if (saved?.rung === st.rung && Array.isArray(saved.pool) && [...saved.pool].sort().join('') === r.key
    && Array.isArray(saved.laid) && saved.laid.length === r.word.length) {
    st.pool = saved.pool.slice();
    const seen = new Set();
    st.laid = saved.laid.map((k) => (Number.isInteger(k) && k >= 0 && k < st.pool.length && !seen.has(k) && seen.add(k) ? k : -1));
    st.fixed = new Set((saved.fixed ?? []).filter((s) => Number.isInteger(s) && st.laid[s] >= 0 && st.pool[st.laid[s]] === r.word[s]));
  }
}

/** A fresh rung: its letters as the puzzle shuffled them, nothing laid. */
function startRung() {
  const r = st.p.rungs[st.rung];
  st.pool = r.pool.slice();
  st.laid = new Array(r.word.length).fill(-1);
  st.fixed = new Set();
}

function bindLangs() {
  for (const b of $('langs').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === st.lang));
    b.addEventListener('click', () => {
      if (b.dataset.lang === st.lang) return;
      persist();
      savePref('groeiwoord:taal', b.dataset.lang);
      location.reload();
    });
  }
}

function bindTools() {
  $('shuffleBtn').addEventListener('click', () => shuffle());
  $('eraseBtn').addEventListener('click', () => clearRung());
  $('hintBtn').addEventListener('click', () => hint());
}

function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target?.closest?.('select, dialog, input, textarea')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || st.done || !st.p) return;
    const k = e.key;
    if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); takeLast(); return; }
    const typed = keyLetter(k, st.lang); // a letter of the word's language (ä in German, ñ in Spanish)
    if (typed) {
      // German ß types SS: both from the pool, or neither
      const want = [...typed.toLowerCase()];
      const picks = [];
      for (const ch of want) {
        const i = st.pool.findIndex((c, j) => c === ch && !st.laid.includes(j) && !picks.includes(j));
        if (i < 0) return;
        picks.push(i);
      }
      if (picks.length > st.laid.filter((x) => x < 0).length) return;
      e.preventDefault();
      for (const i of picks) lay(i);
    }
  });
}

// ---------- playing ----------

function lay(i) {
  if (st.done || st.laid.includes(i)) return;
  const slot = st.laid.indexOf(-1);
  if (slot < 0) return;
  st.laid[slot] = i;
  changed();
}

/** A tap on a laid letter takes it back (a hint's letter stays). */
function takeBack(slot) {
  if (st.done || st.laid[slot] < 0 || st.fixed.has(slot)) return;
  st.laid[slot] = -1;
  changed();
}

function takeLast() {
  for (let s = st.laid.length - 1; s >= 0; s--) {
    if (st.laid[s] >= 0 && !st.fixed.has(s)) { takeBack(s); return; }
  }
}

function clearRung() {
  if (st.done) return;
  st.laid = st.laid.map((k, s) => (st.fixed.has(s) ? k : -1));
  changed();
}

function shuffle() {
  if (st.done) return;
  // the laid letters keep their slots: only the order of the keys changes
  const letters = st.laid.map((k) => (k >= 0 ? st.pool[k] : null));
  const rng = makeRng(randomSeed());
  let next = st.pool;
  for (let t = 0; t < 6 && next.join('') === st.pool.join(''); t++) next = rng.shuffle(st.pool);
  st.pool = next;
  const used = new Set();
  st.laid = letters.map((ch) => {
    if (ch === null) return -1;
    const j = st.pool.findIndex((c, x) => c === ch && !used.has(x));
    used.add(j);
    return j;
  });
  render();
  persist();
}

function hint() {
  if (st.done) return;
  const r = st.p.rungs[st.rung];
  const laidLetters = st.laid.map((k) => (k >= 0 ? st.pool[k] : ''));
  const hnt = hintFor(r, laidLetters);
  if (!hnt) return;
  // the slot is cleared, then the letter comes from the keys, or from a slot where it sits wrongly
  if (!st.fixed.has(hnt.slot)) st.laid[hnt.slot] = -1;
  let k = st.pool.findIndex((c, j) => c === hnt.letter && !st.laid.includes(j));
  if (k < 0) {
    const from = st.laid.findIndex((j, s) => j >= 0 && !st.fixed.has(s) && st.pool[j] === hnt.letter);
    k = st.laid[from];
    st.laid[from] = -1;
  }
  st.laid[hnt.slot] = k;
  st.fixed.add(hnt.slot);
  st.hints += 1;
  changed();
  if (!st.done && st.laid.includes(-1)) status(msg('Hint: plek {v} is een {v2}.', { v: hnt.slot + 1, v2: hnt.letter.toUpperCase() }));
}

function changed() {
  const r = st.p.rungs[st.rung];
  if (!st.laid.includes(-1)) {
    const guess = st.laid.map((k) => st.pool[k]).join('');
    if (accepts(st.counts, r, guess)) {
      st.found.push(guess);
      st.rung += 1;
      $('app').dataset.rung = String(st.rung);
      if (st.rung >= st.p.rungs.length) {
        render();
        finish(st.watch.stop(), true);
        return;
      }
      startRung();
      render();
      persist();
      status(msg('{v}: goed! {rungLine}', { v: guess.toUpperCase(), rungLine: rungLine() }));
      return;
    }
    render();
    persist();
    $('ladder').querySelector('.gw-row.now')?.classList.add('wrong');
    status(msg('{v} kennen we niet als woord. Tik een letter terug of wis.', { v: guess.toUpperCase() }));
    return;
  }
  render();
  persist();
  status(rungLine());
}

function rungLine() {
  const total = st.p.rungs.length - 1;
  return msg('Trede {rung} van {total}.', { rung: st.rung, total });
}

// ---------- drawing ----------

/** Which letter of `word` to mark as the new one: the first that `prev` has fewer of. */
function newAt(prev, word) {
  const ch = addedLetter(prev, word);
  if (!ch) return -1;
  const before = [...prev].filter((c) => c === ch).length;
  let seen = 0;
  for (let i = 0; i < word.length; i++) if (word[i] === ch && ++seen > before) return i;
  return word.indexOf(ch);
}

function render() {
  const { rungs } = st.p;
  const ladder = $('ladder');
  ladder.textContent = '';
  rungs.forEach((r, i) => {
    if (i < st.rung || st.done) {
      const word = st.found[i] ?? r.word;
      const at = i ? newAt(st.found[i - 1] ?? rungs[i - 1].word, word) : -1;
      const row = h('div', {
        class: 'gw-row done', role: 'img',
        'aria-label': i ? msg('{v}, de nieuwe letter was de {v2}', { v: word.toUpperCase(), v2: word[at]?.toUpperCase() })
          : msg('{v}, het beginwoord', { v: word.toUpperCase() }),
      }, [...word].map((ch, j) => h('span', { class: `gw-t${j === at ? ' new' : ''}` }, ch.toUpperCase())));
      ladder.append(row);
    } else if (i === st.rung) {
      const row = h('div', { class: 'gw-row now', role: 'group', 'aria-label': msg('Trede {i}: {n} letters', { i, n: r.word.length }) });
      const next = st.laid.indexOf(-1);
      st.laid.forEach((k, s) => {
        const ch = k >= 0 ? st.pool[k] : '';
        const b = h('button', {
          type: 'button', class: `gw-t${ch ? ' put' : ''}${s === next ? ' next' : ''}${st.fixed.has(s) ? ' fixed' : ''}`,
          'aria-label': ch ? msg('plek {v}: {v2}', { v: s + 1, v2: ch.toUpperCase() }) : msg('plek {v}: leeg', { v: s + 1 }),
        }, ch.toUpperCase());
        b.addEventListener('click', () => takeBack(s));
        row.append(b);
      });
      ladder.append(row);
    } else {
      ladder.append(h('div', { class: 'gw-row todo', role: 'img', 'aria-label': msg('Trede {i}: {n} letters, nog te doen', { i, n: r.word.length }) },
        [...r.word].map(() => h('span', { class: 'gw-t' }))));
    }
  });
  const pool = $('pool');
  pool.textContent = '';
  const r = rungs[Math.min(st.rung, rungs.length - 1)];
  pool.dataset.n = String(r.word.length);
  pool.dataset.max = String(rungs[rungs.length - 1].word.length); // the keys keep one size for the whole puzzle
  if (!st.done) {
    // the new letter: one key carries the ring (the first of its letter that is not laid, else the first)
    const added = r.added;
    let mark = st.pool.findIndex((c, j) => c === added && !st.laid.includes(j));
    if (mark < 0) mark = st.pool.indexOf(added);
    st.pool.forEach((ch, j) => {
      const gone = st.laid.includes(j);
      const b = h('button', {
        type: 'button', class: `gw-key${j === mark && !gone ? ' new' : ''}${gone ? ' gone' : ''}`, disabled: gone,
        'aria-label': gone ? msg('{v}, al gelegd', { v: ch.toUpperCase() })
          : j === mark ? msg('{v}, de nieuwe letter', { v: ch.toUpperCase() }) : ch.toUpperCase(),
      }, gone ? '' : ch.toUpperCase());
      b.addEventListener('click', () => lay(j));
      pool.append(b);
    });
    $('newLetter').textContent = added.toUpperCase();
  }
  $('chip').hidden = st.done;
  $('shuffleBtn').disabled = st.done;
  $('eraseBtn').disabled = st.done || !st.laid.some((k, s) => k >= 0 && !st.fixed.has(s));
  $('hintBtn').disabled = st.done;
}

function finish(ms, fresh) {
  st.done = true;
  st.watch.stop();
  $('timer').textContent = formatTime(ms);
  const { ctx } = st;
  if (fresh && ctx.pick.kind !== 'extra') markDone(GAME, ctx.level, ctx.pick.id, ms);
  puzzleFinished(ctx);
  persist();
  $('app').dataset.done = 'true';
  const hints = st.hints ? ` (${st.hints} ${st.hints === 1 ? 'hint' : 'hints'})` : '';
  status(msg('Opgelost in {time}{hints}.', { time: formatTime(ms), hints }));
  render();
  bindLevels(ctx, GROEIWOORD_LABELS);
  renderMore(ctx);
  if (fresh) {
    const last = st.found[st.found.length - 1].toUpperCase();
    showEnd({ title: msg('Opgelost'), lines: [[msg('Laatste woord'), last], [msg('Tijd'), formatTime(ms)], ['Hints', st.hints || 0]] });
  }
}

function status(text) { $('statusText').textContent = text; }

function persist() {
  const { ctx } = st;
  if (!ctx || !st.p) return;
  const all = loadProgress(GAME, ctx.level, ctx.pick.id) ?? {};
  all[st.lang] = {
    rung: st.rung, found: st.found, pool: st.pool, laid: st.laid, fixed: [...st.fixed], hints: st.hints, ms: Math.round(st.watch.value()),
  };
  saveProgress(GAME, ctx.level, ctx.pick.id, all);
}

boot();
