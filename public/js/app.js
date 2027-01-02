// Honeybomb in the browser: loads the config and today's puzzle, draws the grid, handles swipes
// and typing, runs the round (game.js) and shows the result. No network calls besides this
// site's own files; no analytics.
import { layout, tileCenter, hexCorners, areAdjacent, findPath, tileCount } from './hex.js';
import { Round, formatClock } from './game.js';
import { puzzleNumber, backlogIndex, msUntilNextPuzzle, formatCountdown, practiceIndex, withNeutral } from './daily.js';
import { shareText, shareUrl, emojiRow, formatAvg } from './share.js';
import { t, pickLanguage } from './i18n.js';
import {
  DIFFICULTIES, difficultyLabel, pickDifficulty, gameConfig, levelOf, puzzleFileName, neutralFileName,
} from './difficulty.js';
import {
  storageAvailable, loadStats, recordPlay, currentStreak, loadPref, savePref, playedEntry,
} from './storage.js';
import {
  klassiekOpen, isNativeApp, loadUnlock, isUnlocked, unlockMode, startStore, onUnlockChange, flagOn,
} from './klassiek/platform.js';
import { showHowTo, howSeen, helpLabel, initTips } from './klassiek/howto.js';

const SIZE = 50; // hex circumradius in SVG units
const $ = (id) => document.getElementById(id);
const embed = document.body.classList.contains('embed');

const state = {
  cfg: null,
  lang: 'en',
  level: 'normal',
  n: 1,
  puzzle: null,
  lay: null,
  round: null,
  path: [], // tiles of the current swipe or typed word
  typed: '',
  pointer: null,
  tileEls: [],
  foundHits: [],
  raf: 0,
  countdownTimer: 0,
  canStore: false,
  lastPhase: null,
  revealTimer: 0,
  loadSeq: 0,
  loading: false, // a puzzle file is being fetched: Play waits for it
  // Vrij spel (`?nieuw`, the puzzle home's tile; only where the platform is open, never in the embed):
  // a random puzzle from the backlog instead of today's, as often as you like. Not counted in the
  // stats or the streak, no share. Free at the easiest level; the other levels with the full version.
  practice: false,
  unlocked: false,
  // KISS (flag 'kiss', klassiek/howto.js): the "?" opens a short how-to card (once by itself), the
  // level details sit in the level buttons' popover; never in the embed
  kiss: false,
  // The open clock (under the same flag kiss; Mark, 17 Dec 2026: "de tijd maar openhouden, dus score op
  // snel oplossen in plaats van sluiten"): no fuse ends the round; a clock counts up, a fast word
  // scores more, the round ends when every word is found or the player taps Afronden. Off: the fuse.
  openClock: false,
  // The words in the result card (flag 'honeybomb-woorden', 'preview'; Mark, 18 Dec 2026: "honeybomb ook na
  // afloop de woorden laten zien"): the words found, the words missed (tap one: its place on the comb) and
  // the bonus words, in the card itself; the row of word pills above the comb steps aside then.
  endWords: false,
};

/** The level whose new puzzles are free (platform.js freeLevel: the easiest). */
const FREE_LEVEL = DIFFICULTIES[0];
/** Vrij spel remembers this many puzzles per language and level, so none comes back soon. */
const SEEN_MAX = 60;

/** UI timings from the config, with defaults for older config files. */
const ui = (key, fallback) => state.cfg?.game?.[key] ?? fallback;

// ---------- loading ----------

async function loadJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

async function boot() {
  try {
    state.cfg = await loadJson('/config.json');
  } catch {
    showFatal('en');
    return;
  }
  state.canStore = storageAvailable();
  const params = new URLSearchParams(location.search);
  state.lang = pickLanguage({
    param: params.get('lang'),
    saved: loadPref('lang'),
    browser: navigator.languages || [navigator.language],
    supported: state.cfg.languages,
    fallback: state.cfg.defaultLanguage,
  });
  state.level = pickDifficulty({
    param: params.get('d'),
    saved: loadPref('level'),
    fallback: state.cfg.difficulties.default,
  });
  state.practice = params.has('nieuw') && !embed && klassiekOpen(state.cfg, location.hostname);
  if (state.practice) {
    try {
      await loadUnlock(state.cfg, location.hostname);
    } catch { /* no code check here: the free level */ }
    state.unlocked = isUnlocked(state.cfg, location.hostname);
    if (!state.unlocked) state.level = FREE_LEVEL;
  }
  state.kiss = !embed && flagOn(state.cfg, 'kiss', location.hostname);
  if (state.kiss) {
    $('app').setAttribute('data-kiss', '');
    initTips();
  }
  // Honeybomb in Cortibo's family (style.css, the last section): with the flag the page takes Cortibo's
  // paper and ink around its honey. Kept, so the next visit paints it at once (js/theme.js).
  document.documentElement.toggleAttribute('data-family', state.kiss);
  try {
    if (state.kiss) localStorage.setItem('honeybomb:v1:family', '1');
    else if (!embed) localStorage.removeItem('honeybomb:v1:family');
  } catch { /* storage blocked: the colours follow once the config is read */ }
  state.openClock = state.kiss;
  if (state.openClock) buildClock();
  state.endWords = flagOn(state.cfg, 'honeybomb-woorden', location.hostname);
  $('app').toggleAttribute('data-end-words', state.endWords);
  // focus (Mark, 22 Dec 2026, every game: "met de game bezig zijn moet enkel de game tonen"): during a round
  // the number, the level and EN/NL step aside (style.css); they are back when the round is over
  $('app').toggleAttribute('data-focus', !embed && flagOn(state.cfg, 'focus', location.hostname));
  bindStatic();
  const shown = await loadPuzzle();
  // once, before the first play: not over a load error or today's result
  if (state.kiss && shown && state.round?.phase === 'idle' && !howSeen('honeybomb')) openHowTo(true);
  if (state.practice) watchUnlock(); // after the first puzzle: an answer never races its load
}

/**
 * Vrij spel follows the full version as it changes: Google Play's answer in the app (a purchase on
 * another device opens the levels, a refund closes them), and a code or purchase made in
 * Instellingen when this page comes back from the back/forward cache.
 */
function watchUnlock() {
  const host = location.hostname;
  const sync = () => {
    state.unlocked = isUnlocked(state.cfg, host);
    $('practiceNote').textContent = '';
    if (!practiceOpen(state.level) && !['ready', 'set', 'go'].includes(state.round?.phase)) {
      state.level = FREE_LEVEL;
      loadPuzzle();
      return;
    }
    syncLevelButtons($('levelSwitch'));
  };
  onUnlockChange(sync);
  if (unlockMode(state.cfg, host) === 'store') {
    // the app: ask Google Play in the background (the kept answer already counts)
    import('./klassiek/billing-native.js')
      .then(({ createNativeBilling }) => startStore(state.cfg, host, createNativeBilling()))
      .catch(() => {});
  }
  window.addEventListener('pageshow', async (e) => {
    if (!e.persisted) return;
    try {
      await loadUnlock(state.cfg, host);
    } catch { /* keep what we had */ }
    sync();
  });
}

/** A link to another Honeybomb puzzle that takes this page's place in the history (back goes home). */
function replacing(a) {
  a.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    location.replace(a.href);
  });
  return a;
}

/** True when Vrij spel may play `level` here: the free level, or every level with the full version. */
const practiceOpen = (level) => state.unlocked || level === FREE_LEVEL;

function nextPracticeIndex(count, todayIndex, avoid = []) {
  const key = `seen:${state.lang}:${state.level}`;
  const kept = loadPref(key);
  const seen = Array.isArray(kept) ? kept.filter((i) => Number.isInteger(i)) : [];
  const rand = () => {
    const c = globalThis.crypto;
    return c?.getRandomValues ? c.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 : Math.random();
  };
  // `avoid` (flag en-neutraal): the earlier English puzzles that hide a US-only or UK-only word; never picked,
  // never remembered as seen
  const i = practiceIndex(count, todayIndex, [...seen, ...avoid], rand);
  savePref(key, [...seen, i].slice(-SEEN_MAX));
  return i;
}

/** Loads today's puzzle for state.lang and state.level. Resolves true when it is shown. */
async function loadPuzzle() {
  const seq = ++state.loadSeq;
  // Vrij spel never loads a level it may not play (the full version closed during a round)
  if (state.practice && !practiceOpen(state.level)) state.level = FREE_LEVEL;
  state.loading = true;
  $('playBtn').disabled = true;
  cancelAnimationFrame(state.raf);
  clearInterval(state.countdownTimer);
  clearTimeout(state.revealTimer);
  clearTimeout(calloutTimer);
  clearTimeout(toastTimer);
  state.pointer = null;
  delete $('app').dataset.falseStart;
  delete $('fuse').dataset.resets;
  delete $('fuse').dataset.fuseMs;
  $('callout').className = 'callout';
  $('toast').className = 'toast';
  let data;
  try {
    data = await loadJson(`/puzzles/${puzzleFileName(state.lang, state.level)}`);
    // English for the US and the UK (flag en-neutraal): from daily.enNeutralFrom on, the days that hid a US-only
    // or UK-only word play their replacement; every earlier day stays as it was. Without the file: as before.
    if (state.lang === 'en' && flagOn(state.cfg, 'en-neutraal', location.hostname)) {
      const overlay = await loadJson(`/puzzles/${neutralFileName(state.lang, state.level)}`).catch(() => null);
      data = withNeutral(data, overlay);
    }
  } catch {
    if (seq === state.loadSeq) {
      state.loading = false;
      showFatal(state.lang);
    }
    return false;
  }
  if (seq !== state.loadSeq) return false; // a newer load (language or level switch) took over
  state.loading = false;
  $('playBtn').disabled = false;
  state.n = puzzleNumber(Date.now(), state.cfg.daily);
  const todayIndex = backlogIndex(state.n, data.count);
  state.puzzle = data.puzzles[state.practice ? nextPracticeIndex(data.count, todayIndex, data.avoid ?? []) : todayIndex];
  state.lay = layout(state.puzzle.rings);
  state.round = new Round(state.puzzle, gameConfig(state.cfg, state.level), { openClock: state.openClock });
  state.path = [];
  state.typed = '';
  state.foundHits = new Array(state.lay.size).fill(0);
  document.documentElement.lang = state.lang;
  applyTexts();
  drawGrid();
  drawSlots();
  const stats = loadStats(state.lang);
  const played = state.practice ? null : playedEntry(stats, state.n, state.level);
  $('result').hidden = true;
  $('practiceNote').textContent = '';
  if (played) {
    // Already played today: show the stored result, an empty fuse and the stored score.
    state.round.phase = 'over';
    state.round.score = Number(played.score) || 0;
    if (state.openClock && Number.isFinite(played.timeMs)) {
      // the open clock shows the stored time (a round played with the fuse has none: "–")
      state.round.clockStart = 0;
      state.round.endedAt = played.timeMs;
    }
    setPhase('over');
    $('intro').hidden = true;
    revealSolution();
    showResult(played, stats, true);
    updateHud(performance.now());
  } else {
    updateHud(performance.now());
    setPhase('idle');
    $('intro').hidden = false;
  }
  $('storageNote').hidden = state.canStore;
  return true;
}

function showFatal(lang) {
  $('app').dataset.phase = 'error';
  $('intro').hidden = true;
  $('callout').textContent = t(lang, 'loadError');
  $('callout').className = 'callout show error';
}

// ---------- static texts and controls ----------

function applyTexts() {
  const L = state.lang;
  $('puzzleNo').textContent = state.practice ? t(L, 'freePlay') : `#${state.n}`;
  $('levelBadge').textContent = difficultyLabel(L, state.level);
  $('levelSwitch').setAttribute('aria-label', t(L, 'level'));
  syncLevelButtons($('levelSwitch'));
  $('levelInfo').textContent = levelInfo(L, state.level);
  $('tagline').textContent = t(L, state.openClock ? 'taglineOpen' : 'tagline');
  $('howto').textContent = t(L, state.openClock ? 'howToOpen' : 'howTo');
  if (state.openClock) {
    $('clockLabel').textContent = t(L, 'time');
    $('stopBtn').textContent = t(L, 'stop');
  }
  $('playBtn').textContent = t(L, 'play');
  $('scoreLabel').textContent = t(L, 'score');
  $('storageNote').textContent = t(L, 'noStorage');
  $('aboutLink').setAttribute('aria-label', state.kiss ? helpLabel(L) : t(L, 'about'));
  if (state.kiss) $('aboutLink').dataset.tip = helpLabel(L);
  $('aboutLink').href = `/about?lang=${L}`;
  if ($('madeBy')) $('madeBy').textContent = t(L, 'madeBy');
  if ($('aboutFoot')) {
    $('aboutFoot').textContent = t(L, 'about');
    $('aboutFoot').href = `/about?lang=${L}`;
  }
  if ($('makerLink')) $('makerLink').href = state.cfg.site.makerUrl;
  // The puzzle platform (Klassiek): linked only where it is open (previews; the public domain once live).
  if ($('moreFoot')) {
    $('moreFoot').hidden = !klassiekOpen(state.cfg, location.hostname);
    $('moreLink').textContent = t(L, 'morePuzzles');
  }
  if ($('backLink')) {
    $('backLink').hidden = embed || !klassiekOpen(state.cfg, location.hostname);
    $('backLink').setAttribute('aria-label', t(L, 'backToPuzzles'));
  }
  for (const b of document.querySelectorAll('#langSwitch button')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === L));
  }
  $('slots').setAttribute('aria-label', t(L, 'wordSlots', { n: state.puzzle.words.length }));
  $('grid').setAttribute('aria-label', t(L, 'gridLabel'));
  $('app').style.setProperty('--found-flash', `${ui('foundFlashMs', 450)}ms`);
}

function bindStatic() {
  if (embed) {
    for (const a of document.querySelectorAll('a')) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
  }
  $('playBtn').addEventListener('click', startRound);
  if (state.kiss) {
    // the "?" opens the how-to card (About stays in the footer). Mid-round too, with the open clock: the
    // round waits while the card is open (Mark, 21 Dec 2026: "Tooltip werkt niet bij Honey", tapped
    // during a round); with the fuse (no open clock) never mid-round: the fuse burns on
    const help = $('aboutLink');
    help.setAttribute('role', 'button');
    const busy = () => ['ready', 'set', 'go'].includes(state.round?.phase);
    const ask = () => {
      if (!busy()) openHowTo();
      else if (state.openClock) openHowToMidRound();
    };
    help.addEventListener('click', (e) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      ask();
    });
    help.addEventListener('keydown', (e) => {
      if (e.key !== ' ') return;
      e.preventDefault();
      ask();
    });
  }
  bindLevelButtons($('levelSwitch'));
  for (const b of document.querySelectorAll('#langSwitch button')) {
    b.addEventListener('click', () => {
      const lang = b.dataset.lang;
      if (lang === state.lang) return;
      const busy = ['ready', 'set', 'go'].includes(state.round?.phase);
      if (busy) return; // no switching mid-round
      state.lang = lang;
      savePref('lang', lang);
      loadPuzzle();
    });
  }
  const grid = $('grid');
  grid.addEventListener('pointerdown', onPointerDown);
  grid.addEventListener('pointermove', onPointerMove);
  grid.addEventListener('pointerup', onPointerUp);
  grid.addEventListener('pointercancel', onPointerCancel);
  grid.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', () => tick());
}

// ---------- difficulty levels ----------

/** "19 tiles · 4-5 words · 9 s per word", from the config of `level` (the open clock: no fuse, no seconds). */
function levelInfo(L, level) {
  const lv = levelOf(state.cfg, level);
  const tiles = lv.gridRings.map(tileCount).join('/');
  const [lo, hi] = lv.wordsPerPuzzle;
  const words = lo === hi ? String(lo) : `${lo}–${hi}`;
  if (state.openClock) return t(L, 'levelInfoOpen', { tiles, words });
  const secs = (lv.perWordTimerMs / 1000).toLocaleString(L, { maximumFractionDigits: 1 });
  return t(L, 'levelInfo', { tiles, words, s: secs });
}

function syncLevelButtons(group, stats = loadStats(state.lang)) {
  for (const b of group.querySelectorAll('button[data-level]')) {
    const lvl = b.dataset.level;
    b.setAttribute('aria-pressed', String(lvl === state.level));
    const done = !state.practice && !!playedEntry(stats, state.n, lvl);
    const shut = state.practice && !practiceOpen(lvl);
    b.textContent = difficultyLabel(state.lang, lvl);
    if (shut) {
      // a small drawn lock (the emoji differs per phone and shouted in the calm picker)
      const lock = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      lock.setAttribute('class', 'hb-lock');
      lock.setAttribute('viewBox', '0 0 16 16');
      lock.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M4.5 7V5a3.5 3.5 0 0 1 7 0v2h.5A1.5 1.5 0 0 1 13.5 8.5v5A1.5 1.5 0 0 1 12 15H4a1.5 1.5 0 0 1-1.5-1.5v-5A1.5 1.5 0 0 1 4 7zm1.8 0h3.4V5a1.7 1.7 0 0 0-3.4 0z');
      lock.append(path);
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = ` (${t(state.lang, 'fullVersion')})`;
      b.append(lock, sr);
    }
    b.dataset.played = String(done);
    if (shut) b.dataset.locked = 'true'; else delete b.dataset.locked;
    if (state.kiss) {
      // the line under the switch, per level, in the popover
      b.title = '';
      b.dataset.tip = levelInfo(state.lang, lvl) + (done ? ` · ${t(state.lang, 'levelPlayed')}` : '');
      if (done) {
        // the popover is for the eye; a screen reader hears "played today" in the name
        const sr = document.createElement('span');
        sr.className = 'sr-only';
        sr.textContent = ` (${t(state.lang, 'levelPlayed')})`;
        b.append(sr);
      }
    } else b.title = done ? t(state.lang, 'levelPlayed') : '';
  }
}

function openHowTo(auto = false, onClose = null) {
  // Honeybomb's own start card has Spelen already: this card's button is OK
  return showHowTo('honeybomb', { lang: state.lang, okLabel: 'gotIt', auto, onClose });
}

/** The "?" during a round (the open clock): the round waits while the card is open, then goes on. */
function openHowToMidRound() {
  const r = state.round;
  if ($('howDialog')?.open || !r?.pause(performance.now())) return;
  // a swipe in progress ends here: the card takes the screen
  state.pointer = null;
  clearPath();
  const done = () => {
    r.resume(performance.now());
    $('app').removeAttribute('data-paused');
    tick();
  };
  $('app').setAttribute('data-paused', '');
  if (!openHowTo(false, done)) done();
}

function bindLevelButtons(group) {
  for (const b of group.querySelectorAll('button[data-level]')) {
    b.addEventListener('click', () => switchLevel(b.dataset.level));
  }
}

async function switchLevel(level) {
  if (!DIFFICULTIES.includes(level)) return;
  // After a failed load any level may be tried again, also the current one.
  if (level === state.level && $('app').dataset.phase !== 'error') return;
  if (['ready', 'set', 'go'].includes(state.round?.phase)) return; // no switching mid-round
  if (state.practice && !practiceOpen(level)) {
    showPracticeNote(level);
    return;
  }
  state.level = level;
  if (await loadPuzzle()) savePref('level', level); // remembered only once it loaded
}

/** Vrij spel without the full version: a level above the easiest says where it opens. */
function showPracticeNote(level) {
  const L = state.lang;
  // a live region that is always there (empty hides it), right under the levels
  const note = $('practiceNote');
  const a = document.createElement('a');
  a.href = '/puzzels/instellingen/';
  a.textContent = t(L, 'fullVersion');
  note.replaceChildren(`${t(L, 'lockedLevel', { level: difficultyLabel(L, level), free: difficultyLabel(L, FREE_LEVEL) })} `, a);
}

// ---------- grid drawing ----------

const SVGNS = 'http://www.w3.org/2000/svg';
function el(name, attrs = {}, parent = null) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function drawGrid() {
  const svg = $('grid');
  svg.textContent = '';
  const { lay, puzzle } = state;
  const R = lay.rings;
  const w = Math.sqrt(3) * SIZE * (2 * R + 1);
  const h = SIZE * (3 * R + 2);
  svg.setAttribute('viewBox', `${-w / 2 - 4} ${-h / 2 - 4} ${w + 8} ${h + 8}`);
  svg.dataset.rings = String(R);
  const tilesG = el('g', { class: 'tiles' }, svg);
  el('polyline', { class: 'trail', id: 'trail', points: '' }, svg);
  state.tileEls = lay.tiles.map((tile, i) => {
    const { x, y } = tileCenter(tile, SIZE);
    const g = el('g', { class: 'tile', 'data-i': String(i), transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` }, tilesG);
    const pts = hexCorners(0, 0, SIZE * 0.94).map(([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`).join(' ');
    el('polygon', { points: pts }, g);
    const text = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', y: '2' }, g);
    text.textContent = displayLetter(puzzle.grid[i]);
    return g;
  });
  renderTiles();
}

function displayLetter(ch) {
  return ch.toUpperCase();
}

function renderTiles(flash = null, flashClass = '') {
  const inPath = new Set(state.path);
  state.tileEls.forEach((g, i) => {
    g.classList.toggle('active', inPath.has(i));
    g.dataset.hits = String(Math.min(3, state.foundHits[i] || 0));
    if (flash && flash.includes(i)) {
      g.classList.remove('flash-good', 'flash-bonus', 'flash-bad');
      void g.getBoundingClientRect(); // restart the animation
      g.classList.add(flashClass);
    }
  });
  const pts = state.path.map((i) => {
    const { x, y } = tileCenter(state.lay.tiles[i], SIZE);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  $('trail').setAttribute('points', pts);
  const word = state.path.map((i) => state.puzzle.grid[i]).join('');
  $('wordLine').textContent = word.toUpperCase();
}

function drawSlots(missed = []) {
  const box = $('slots');
  box.textContent = '';
  const foundWords = state.round ? state.round.found.map((f) => f.word) : [];
  // Found words first (in the order found), then the rest by length: positions reveal nothing.
  const rest = state.puzzle.words.map((w) => w.word).filter((w) => !foundWords.includes(w));
  rest.sort((a, b) => a.length - b.length);
  for (const w of [...foundWords, ...rest]) {
    const isMissed = missed.includes(w);
    const slot = document.createElement(isMissed ? 'button' : 'span');
    if (isMissed) slot.type = 'button';
    const isFound = foundWords.includes(w);
    slot.className = `slot${isFound ? ' found' : ''}${missed.includes(w) ? ' missed' : ''}`;
    if (isFound || missed.includes(w)) {
      slot.textContent = w.toUpperCase();
    } else {
      slot.textContent = '';
      slot.dataset.len = String(w.length);
      for (let i = 0; i < w.length; i++) slot.appendChild(document.createElement('i'));
    }
    if (isMissed) slot.addEventListener('click', () => showWordPath(w));
    box.appendChild(slot);
  }
}

function showWordPath(word) {
  const entry = state.puzzle.words.find((w) => w.word === word);
  if (!entry) return;
  state.path = [...entry.path];
  renderTiles(entry.path, 'flash-bonus');
}

// ---------- phases and the clock ----------

/**
 * The open clock in the bar above the grid, in the fuse's place (the fuse stays in the page, hidden by
 * data-clock="open"): the time on the left, Afronden while a round runs, the points on the right.
 */
function buildClock() {
  const hud = document.querySelector('.hud');
  const clock = document.createElement('div');
  clock.className = 'clock';
  const time = document.createElement('span');
  time.id = 'clock';
  time.setAttribute('role', 'timer');
  time.textContent = formatClock(0);
  const label = document.createElement('small');
  label.id = 'clockLabel';
  clock.append(time, label);
  const stop = document.createElement('button');
  stop.type = 'button';
  stop.className = 'btn-stop';
  stop.id = 'stopBtn';
  stop.hidden = true;
  stop.addEventListener('click', stopRound);
  hud.insertBefore(clock, $('fuse'));
  // Finish in the header's second row, in the corner beside the number and the level, a honey pill
  // (Mark, 21 Dec 2026: "zet deze in de hoek naast '#17 Easy' in een gele kleur ... zodat het opvalt");
  // the bar under it is the time and the points
  $('levelBadge').after(stop);
  $('app').dataset.clock = 'open';
}

function setPhase(phase) {
  $('app').dataset.phase = phase;
  state.lastPhase = phase;
  if (state.openClock) $('stopBtn').hidden = !['ready', 'set', 'go'].includes(phase);
}

/** The open clock: the player ends the round; the missed words show, as after the fuse. */
function stopRound() {
  const r = state.round;
  if (!r || !r.stop(performance.now())) return;
  state.pointer = null;
  syncPhase();
  updateHud(performance.now());
}

function startRound() {
  if (state.loading || !state.round || state.round.phase !== 'idle') return;
  $('intro').hidden = true;
  state.round.start(performance.now());
  setPhase('ready');
  callout(t(state.lang, 'ready'), 'phase');
  loop();
}

function loop() {
  tick();
  if (state.round && state.round.phase !== 'over') state.raf = requestAnimationFrame(loop);
}

function tick() {
  const r = state.round;
  if (!r || r.phase === 'idle') return;
  const now = performance.now();
  r.update(now);
  syncPhase();
  updateHud(now);
}

/**
 * Applies the side effects of the round's phase (callouts, finish) by comparing it with the
 * phase the page last showed, so a change made inside attempt()/submit() is never missed.
 */
function syncPhase() {
  const r = state.round;
  if (!r || r.phase === state.lastPhase) return;
  const prev = state.lastPhase;
  if (r.phase === 'set') {
    setPhase('set');
    callout(t(state.lang, 'set'), 'phase');
  } else if (r.phase === 'go') {
    setPhase('go');
    callout(t(state.lang, 'go'), 'phase go', ui('goCalloutMs', 700));
    $('fuse').dataset.fuseMs = String(r.fuseMs);
  } else if (r.phase === 'over' && prev !== 'over') {
    finish();
  }
}

function updateHud(now) {
  const r = state.round;
  const frac = r ? r.fuseFraction(now) : 1;
  const cord = $('fuseCord');
  const len = cord.getTotalLength ? cord.getTotalLength() : 280;
  cord.style.strokeDasharray = `${(frac * len).toFixed(1)} ${len.toFixed(1)}`;
  let p = { x: 40 + frac * 272, y: 22 };
  try { p = cord.getPointAtLength(frac * len); } catch { /* jsdom-like engines */ }
  $('spark').setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
  const fuse = $('fuse');
  fuse.classList.toggle('danger', !!r && r.phase === 'go' && frac < 0.34);
  fuse.classList.toggle('lit', !!r && r.phase === 'go');
  fuse.dataset.left = String(Math.round(r ? r.fuseLeft(now) : 0));
  $('score').textContent = String(r ? r.score : 0);
  if (state.openClock) {
    // a round revisited without a stored time (played with the fuse) has none to show
    const unknown = r?.phase === 'over' && r.clockStart === undefined && r.endedAt === undefined;
    const text = unknown ? '–' : formatClock(r ? r.elapsed(now) : 0);
    const clock = $('clock');
    if (clock.textContent !== text) clock.textContent = text;
  }
}

let calloutTimer = 0;
function callout(text, kind = '', hideAfter = 0) {
  const c = $('callout');
  c.textContent = text;
  c.className = `callout show ${kind}`;
  clearTimeout(calloutTimer);
  if (hideAfter) calloutTimer = setTimeout(() => { c.className = 'callout'; }, hideAfter);
}

let toastTimer = 0;
function toast(text, kind = '') {
  const el2 = $('toast');
  el2.textContent = text;
  el2.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el2.className = 'toast'; }, ui('toastMs', 1400));
}

// ---------- input: shared ----------

/** Called when the player starts an input. Returns true when input is open (Go). */
function beginInput() {
  const r = state.round;
  if (!r) return false;
  tick(); // apply any phase change that is due before judging the input
  const a = r.attempt(performance.now());
  syncPhase();
  if (a.type === 'falseStart') {
    toast(t(state.lang, state.openClock ? 'falseStartOpen' : 'falseStart', { s: (a.penaltyMs / 1000).toFixed(a.penaltyMs % 1000 ? 1 : 0) }), 'bad');
    $('app').dataset.falseStart = 'true';
    shake();
    return false;
  }
  if (a.type === 'tooEarly' || a.type === 'falseStartAgain') {
    toast(t(state.lang, 'waitForGo'), 'bad');
    return false;
  }
  return a.type === 'ok';
}

function submitWord(word, path) {
  const r = state.round;
  const L = state.lang;
  if (word.length < state.cfg.puzzle.minWordLength) {
    if (word.length > 1) toast(t(L, 'tooShort', { n: state.cfg.puzzle.minWordLength }), 'bad');
    clearPath();
    return;
  }
  tick();
  const res = r.submit(word, performance.now());
  switch (res.type) {
    case 'found': {
      path.forEach((i) => { state.foundHits[i] = (state.foundHits[i] || 0) + 1; });
      toast(t(L, 'found', { p: res.points }), 'good');
      state.path = [];
      renderTiles(path, 'flash-good');
      drawSlots();
      $('fuse').dataset.fuseMs = String(r.fuseMs);
      $('fuse').dataset.resets = String(Number($('fuse').dataset.resets || 0) + 1);
      break;
    }
    case 'bonus':
      toast(t(L, 'bonus', { p: res.points }), 'bonus');
      state.path = [];
      renderTiles(path, 'flash-bonus');
      break;
    case 'again':
      toast(t(L, 'again'));
      clearPath();
      break;
    case 'miss':
      // Not a word (every real word on the grid counts): a gentle note, no shake, no penalty.
      toast(t(L, 'miss'));
      clearPath();
      break;
    default:
      clearPath();
  }
  syncPhase(); // the round may have ended (all words found, or the fuse ran out)
  updateHud(performance.now());
}

function clearPath() {
  state.path = [];
  state.typed = '';
  renderTiles();
}

function shake() {
  const b = document.querySelector('.board');
  b.classList.remove('shake');
  void b.getBoundingClientRect();
  b.classList.add('shake');
}

// ---------- input: swipe (touch and mouse via pointer events) ----------

function svgPoint(evt) {
  const svg = $('grid');
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const m = svg.getScreenCTM();
  return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}

/** Tile under the pointer; `tight` uses a smaller radius so diagonal swipes skip corners. */
function tileAt(evt, tight) {
  const p = svgPoint(evt);
  let best = -1;
  let bestD = Infinity;
  state.lay.tiles.forEach((tile, i) => {
    const c = tileCenter(tile, SIZE);
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) { bestD = d; best = i; }
  });
  return bestD <= SIZE * (tight ? 0.72 : 0.92) ? best : -1;
}

function onPointerDown(evt) {
  if (evt.button !== undefined && evt.button > 0) return;
  if (state.pointer !== null || evt.isPrimary === false) return; // ignore a second finger
  const r = state.round;
  if (!r || r.phase === 'idle' || r.phase === 'over') return;
  evt.preventDefault();
  const tile = tileAt(evt, false);
  if (tile < 0) return;
  if (!beginInput()) return;
  state.typed = '';
  state.pointer = evt.pointerId;
  try { $('grid').setPointerCapture(evt.pointerId); } catch { /* synthetic events */ }
  state.path = [tile];
  renderTiles();
}

function onPointerMove(evt) {
  if (state.pointer !== evt.pointerId || !state.path.length) return;
  evt.preventDefault();
  const tile = tileAt(evt, true);
  if (tile < 0) return;
  const path = state.path;
  const last = path[path.length - 1];
  if (tile === last) return;
  if (path.length > 1 && tile === path[path.length - 2]) {
    path.pop(); // sliding back undoes the last tile
    renderTiles();
    return;
  }
  if (path.includes(tile) || !areAdjacent(state.lay, last, tile)) return;
  if (path.length >= state.cfg.puzzle.maxWordLength) return;
  path.push(tile);
  renderTiles();
}

function onPointerUp(evt) {
  if (state.pointer !== evt.pointerId) return;
  state.pointer = null;
  const path = [...state.path];
  const word = path.map((i) => state.puzzle.grid[i]).join('');
  if (state.round.phase !== 'go') { clearPath(); return; }
  submitWord(word, path);
}

function onPointerCancel(evt) {
  if (state.pointer !== evt.pointerId) return;
  state.pointer = null;
  clearPath();
}

// ---------- input: keyboard ----------

function onKey(evt) {
  if (evt.ctrlKey || evt.metaKey || evt.altKey) return;
  const r = state.round;
  if (!r) return;
  const key = evt.key;
  if ($('howDialog')?.open) return; // the how-to card is on top: its keys are its own
  const onControl = document.activeElement?.closest?.('a, button, input, textarea, select, [tabindex]');
  if (r.phase === 'idle' && key === 'Enter' && !$('intro').hidden && !onControl) {
    evt.preventDefault();
    startRound();
    return;
  }
  if (!['ready', 'set', 'go'].includes(r.phase)) return;
  // Enter or space on Afronden presses it (the open clock); Enter with a typed word submits the word
  if (state.openClock && evt.target === $('stopBtn') && (key === ' ' || (key === 'Enter' && !state.typed))) return;
  if (/^[a-zA-Z]$/.test(key)) {
    evt.preventDefault();
    if (state.pointer !== null) return;
    if (!state.typed && !beginInput()) return;
    if (r.phase !== 'go') return;
    if (state.typed.length >= state.cfg.puzzle.maxWordLength) return;
    const next = state.typed + key.toLowerCase();
    const path = findPath(state.lay, state.puzzle.grid, next, state.path);
    if (!path) {
      toast(next.toUpperCase(), 'bad');
      shake();
      return;
    }
    state.typed = next;
    state.path = path;
    renderTiles();
    // A hidden word is taken as soon as it is complete.
    if (r.targets.includes(next) && !r.found.some((f) => f.word === next)) {
      state.typed = '';
      submitWord(next, path);
    }
  } else if (key === 'Backspace') {
    evt.preventDefault();
    if (!state.typed) return;
    state.typed = state.typed.slice(0, -1);
    state.path = state.typed ? findPath(state.lay, state.puzzle.grid, state.typed, state.path.slice(0, state.typed.length)) || [] : [];
    renderTiles();
  } else if (key === 'Enter') {
    evt.preventDefault();
    if (!state.typed || r.phase !== 'go') return;
    const word = state.typed;
    const path = [...state.path];
    state.typed = '';
    submitWord(word, path);
  } else if (key === 'Escape') {
    clearPath();
  }
}

// ---------- end of round ----------

function finish() {
  cancelAnimationFrame(state.raf);
  const r = state.round;
  setPhase('over');
  state.pointer = null;
  state.typed = '';
  state.path = [];
  renderTiles();
  const res = r.result();
  callout(t(state.lang, endKey(r.reason)), { cleared: 'phase win', stopped: 'phase done' }[r.reason] ?? 'phase boom', ui('endCalloutMs', 1600));
  const entry = {
    found: res.found, total: res.total, avgMs: Math.round(res.avgMs), statuses: res.statuses,
    score: res.score, reason: res.reason, missed: res.missed, bonus: res.bonus, falseStart: res.falseStart,
    ...(Number.isFinite(res.timeMs) ? { timeMs: res.timeMs } : {}),
  };
  // Vrij spel counts nowhere: not in the stats, not in the streak
  const stats = state.practice ? null : recordPlay(state.lang, state.n, state.level, entry);
  clearTimeout(state.revealTimer);
  state.revealTimer = setTimeout(() => {
    revealSolution(res.missed);
    showResult(entry, stats, false);
  }, ui('endRevealDelayMs', 900));
}

/** The end's words: all found, stopped (the open clock) or the fuse ran out. */
function endKey(reason) {
  return reason === 'cleared' ? 'cleared' : reason === 'stopped' ? 'stopped' : 'boom';
}

function revealSolution(missed = null) {
  const r = state.round;
  const played = state.practice ? null : playedEntry(loadStats(state.lang), state.n, state.level);
  const miss = missed ?? played?.missed ?? [];
  // Mark every hidden word's tiles as found so the board shows the whole solution.
  state.foundHits = new Array(state.lay.size).fill(0);
  for (const w of state.puzzle.words) for (const i of w.path) state.foundHits[i] += 1;
  if (r && played && !r.found.length && played.found) {
    // Revisit after playing: rebuild the found list for the slots.
    r.found = state.puzzle.words.filter((w) => !miss.includes(w.word)).map((w) => ({ word: w.word }));
  }
  renderTiles();
  drawSlots(miss);
}

function showResult(entry, stats, revisit) {
  const L = state.lang;
  const box = $('result');
  box.textContent = '';
  const h = document.createElement('h2');
  h.textContent = revisit ? t(L, 'played') : t(L, endKey(entry.reason));
  box.appendChild(h);

  const nums = document.createElement('div');
  nums.className = 'nums';
  const stat = (big, small, id) => {
    const d = document.createElement('div');
    d.className = 'num';
    if (id) d.id = id;
    const b = document.createElement('b');
    b.textContent = big;
    const s = document.createElement('small');
    s.textContent = small;
    d.append(b, s);
    nums.appendChild(d);
  };
  stat(`${entry.found}/${entry.total}`, t(L, 'words'), 'resFound');
  // the open clock: the round's whole time instead of the average per word
  if (state.openClock && Number.isFinite(entry.timeMs)) stat(formatClock(entry.timeMs), t(L, 'time'), 'resTime');
  else stat(entry.found ? formatAvg(entry.avgMs) : '–', t(L, 'avg'), 'resAvg');
  stat(String(entry.score), t(L, 'score'), 'resScore');
  box.appendChild(nums);

  const row = document.createElement('p');
  row.className = 'emoji-row';
  row.textContent = emojiRow(entry.statuses);
  row.setAttribute('aria-hidden', 'true');
  box.appendChild(row);

  // the words in the card (flag honeybomb-woorden) take the place of the two lines below
  if (state.endWords) {
    state.endEntry = entry;
    box.appendChild(endWords(entry));
  }
  if (!state.endWords && entry.missed?.length) {
    const p = document.createElement('p');
    p.className = 'missed';
    p.textContent = `${t(L, 'missed')}: ${entry.missed.map((w) => w.toUpperCase()).join(', ')}`;
    box.appendChild(p);
  }
  if (!state.endWords && entry.bonus?.length) {
    const p = document.createElement('p');
    p.className = 'bonus-list';
    p.textContent = `${t(L, 'bonusFound')}: ${entry.bonus.map((w) => w.toUpperCase()).join(', ')}`;
    box.appendChild(p);
  }

  if (state.practice) {
    showPracticeActions(box);
    return;
  }

  const shareBtn = document.createElement('button');
  shareBtn.type = 'button';
  shareBtn.className = 'btn-share';
  shareBtn.id = 'shareBtn';
  shareBtn.textContent = t(L, 'share');
  shareBtn.addEventListener('click', () => doShare(entry));
  box.appendChild(shareBtn);

  const shareOut = document.createElement('div');
  shareOut.id = 'shareOut';
  shareOut.className = 'share-out';
  shareOut.setAttribute('role', 'status');
  shareOut.setAttribute('aria-live', 'polite');
  box.appendChild(shareOut);

  // The other levels have their own puzzle today: offer them right here.
  const more = document.createElement('div');
  more.className = 'more-levels';
  const moreLabel = document.createElement('p');
  moreLabel.textContent = t(L, 'otherLevels');
  moreLabel.id = 'moreLevelsLabel';
  const group = document.createElement('div');
  group.className = 'levels';
  group.id = 'resultLevels';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-labelledby', 'moreLevelsLabel');
  for (const lvl of DIFFICULTIES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.level = lvl;
    group.appendChild(b);
  }
  syncLevelButtons(group, stats); // the stats just recorded, also when storage is blocked
  bindLevelButtons(group);
  more.append(moreLabel, group);
  box.appendChild(more);

  if (state.canStore) {
    const s = document.createElement('p');
    s.className = 'streak';
    s.id = 'streak';
    s.textContent = `${t(L, 'streak')}: ${currentStreak(stats, state.n)} · ${t(L, 'best')}: ${stats.maxStreak}`;
    box.appendChild(s);
  }

  // Where the platform is open: play on, as often as you like (Vrij spel)
  if (!embed && klassiekOpen(state.cfg, location.hostname)) {
    const again = document.createElement('a');
    again.className = 'btn-share btn-again';
    again.id = 'practiceBtn';
    again.href = `/honeybomb/?lang=${L}&nieuw=1`;
    again.textContent = t(L, 'newPuzzle');
    box.appendChild(replacing(again));
  }

  const cd = document.createElement('p');
  cd.className = 'countdown';
  cd.id = 'countdown';
  box.appendChild(cd);
  const updateCountdown = () => {
    // A new day: load the new puzzle (msUntilNextPuzzle never reaches 0, it rolls over).
    if (puzzleNumber(Date.now(), state.cfg.daily) !== state.n) {
      clearInterval(state.countdownTimer);
      loadPuzzle();
      return false;
    }
    const ms = msUntilNextPuzzle(Date.now(), state.cfg.daily.timeZone);
    cd.textContent = `${t(L, 'next')} ${formatCountdown(ms)}`;
    return true;
  };
  clearInterval(state.countdownTimer);
  if (!updateCountdown()) return; // the day already changed: the new puzzle is loading
  state.countdownTimer = setInterval(updateCountdown, 1000);
  box.hidden = false;
  if (!revisit) {
    // Bring the result into view inside this document only (never scrolls a page that embeds us).
    const rect = box.getBoundingClientRect();
    if (rect.bottom > window.innerHeight) {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      document.scrollingElement.scrollTo({ top: window.scrollY + rect.top - 8, behavior });
    }
  }
}

/**
 * The round's words for the result card (flag honeybomb-woorden): found (in the order found), missed (short
 * to long) and the bonus words, each group only when it has a word. Where the comb stands beside the card
 * (a wide screen), a missed word is a button that shows its place on the comb; on a phone the card lies
 * over the comb, so there it is a plain word.
 */
function endWords(entry) {
  const L = state.lang;
  const all = state.puzzle.words.map((w) => w.word);
  const missed = [...new Set(entry.missed ?? [])].filter((w) => all.includes(w));
  const order = state.round?.found?.length ? state.round.found.map((f) => f.word) : all;
  const found = entry.found === 0 ? [] : [...new Set(order)].filter((w) => all.includes(w) && !missed.includes(w));
  if (entry.found !== 0) for (const w of all) if (!missed.includes(w) && !found.includes(w)) found.push(w);
  const byLength = (a, b) => a.length - b.length || a.localeCompare(b);
  const wide = window.matchMedia?.('(min-width: 960px) and (min-aspect-ratio: 5/4)');
  const combInSight = wide?.matches ?? false;
  // a turned tablet or a resized window: the words again, buttons where the comb is in sight
  if (wide && !state.endWordsWatch) {
    state.endWordsWatch = true;
    wide.addEventListener('change', () => {
      const shown = $('resWords');
      if (shown && state.endEntry) shown.replaceChildren(...endWords(state.endEntry).childNodes);
    });
  }
  const sec = document.createElement('section');
  sec.className = 'end-words';
  sec.id = 'resWords';
  sec.setAttribute('aria-label', t(L, 'theWords'));
  const group = (kind, title, words, button = false) => {
    if (!words.length) return;
    const g = document.createElement('div');
    g.className = `ew-group ew-${kind}`;
    const h = document.createElement('h3');
    h.id = `resWords-${kind}`;
    const n = document.createElement('span');
    n.className = 'ew-n';
    n.textContent = String(words.length);
    h.append(`${title} `, n);
    const ul = document.createElement('ul');
    ul.setAttribute('role', 'list'); // a list without bullets is still a list (Safari)
    ul.setAttribute('aria-labelledby', h.id);
    for (const w of words) {
      const li = document.createElement('li');
      const x = document.createElement(button ? 'button' : 'span');
      if (button) {
        x.type = 'button';
        x.setAttribute('aria-label', t(L, 'showWord', { w: w.toUpperCase() }));
        x.addEventListener('click', () => showWordPath(w));
      }
      x.textContent = w.toUpperCase();
      li.appendChild(x);
      ul.appendChild(li);
    }
    g.append(h, ul);
    sec.appendChild(g);
  };
  group('found', t(L, 'foundWords'), found);
  group('missed', t(L, 'missed'), missed.sort(byLength), combInSight);
  group('bonus', t(L, 'bonusFound'), [...new Set(entry.bonus ?? [])]);
  return sec;
}

/** The end of a Vrij spel round: another one at once, or today's puzzle. */
function showPracticeActions(box) {
  const L = state.lang;
  const row = document.createElement('div');
  row.className = 'practice-actions';
  const again = document.createElement('button');
  again.type = 'button';
  again.className = 'btn-share';
  again.id = 'againBtn';
  again.textContent = t(L, 'another');
  again.addEventListener('click', () => {
    if (['ready', 'set', 'go'].includes(state.round?.phase)) return;
    loadPuzzle();
  });
  const daily = document.createElement('a');
  daily.className = 'btn-again';
  daily.id = 'dailyLink';
  daily.href = `/honeybomb/?lang=${L}`;
  daily.textContent = t(L, 'dailyPuzzle');
  // KISS (Mark, 17 Dec 2026: "Dagpuzzel mag ook weg"): just another one; today's is the tile's
  if (state.kiss) row.append(again);
  else row.append(again, replacing(daily));
  box.appendChild(row);
  clearInterval(state.countdownTimer);
  box.hidden = false;
  const rect = box.getBoundingClientRect();
  if (rect.bottom > window.innerHeight) {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.scrollingElement.scrollTo({ top: window.scrollY + rect.top - 8, behavior });
  }
}

async function doShare(entry) {
  const L = state.lang;
  const text = shareText(state.n, entry, L, state.level);
  // the Android app runs at https://localhost: its links point to the public site
  const url = shareUrl(isNativeApp() ? state.cfg.site.canonicalOrigin : location.origin, state.n, entry, L, state.level);
  const full = `${text}\n${url}`;
  window.__honeybombLastShare = { text, url };
  const out = $('shareOut');
  out.textContent = '';
  // the app: Android's own share sheet (@capacitor/share); the WebView has no Web Share API
  const nativeShare = isNativeApp() ? window.Capacitor?.Plugins?.Share : null;
  if (nativeShare?.share) {
    try {
      await nativeShare.share({ text: full, dialogTitle: t(L, 'share') });
      return;
    } catch (e) {
      if (/cancel/i.test(String(e?.message ?? e))) return;
      /* no share target: fall through to the clipboard */
    }
  }
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (navigator.share && coarse) {
    try {
      await navigator.share({ text, url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(full);
    out.textContent = t(L, 'copied');
  } catch {
    const p = document.createElement('p');
    p.textContent = t(L, 'copyFailed');
    const ta = document.createElement('textarea');
    ta.readOnly = true;
    ta.rows = 3;
    ta.value = full;
    ta.setAttribute('aria-label', t(L, 'share'));
    out.append(p, ta);
    ta.select();
  }
}

boot();
