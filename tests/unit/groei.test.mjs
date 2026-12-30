// Groei (flag 'groei', issue #130, public/js/klassiek/groei.js): the per-day rows, their cleaning and pruning, what
// the view reads from them, the switch and the flag that decide whether anything is kept, and the words (the
// player's own course only: no brain, no IQ, no norm, no other players).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GAMES, AREAS, MAX_DAYS, MAX_ROUND_MS, SHOWN_DAYS, dayOf, cleanRow, cleanHistory, addRound, record, readHistory, clearGroei,
  course, levelsPlayed, lastLevel, hasDays, useGroei, groeiOn,
} from '../../public/js/klassiek/groei.js';
import { GROEI_KEY, setProgress, progressOn, clearProgress } from '../../public/js/klassiek/kijken.js';
import { EN } from '../../public/js/klassiek/lang.js';
import { flagOn } from '../../public/js/klassiek/platform.js';
import { SCHIJN_LEVELS } from '../../public/js/klassiek/schijn.js';
import { DRAAIBLOK_LEVELS } from '../../public/js/klassiek/draaiblok.js';
import { PATROON_LEVELS } from '../../public/js/klassiek/patroonraam.js';
import { REEKS_LEVELS } from '../../public/js/klassiek/reeksen.js';
import { RAADSEL_LEVELS } from '../../public/js/klassiek/raadsel.js';
import { LOGIGRAM_LEVELS } from '../../public/js/klassiek/logigram.js';
import { LICHT_LEVELS, BOARDS } from '../../public/js/klassiek/lichtspoor.js';
import { TB_LEVELS } from '../../public/js/klassiek/tegelberg.js';
import { IW_LEVELS } from '../../public/js/klassiek/inlegwerk.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const P = 'honeybomb:v1:klassiek:pref:';

/** A page's storage for the length of `fn`. */
function withStore(fn) {
  const data = new Map();
  const store = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
  const before = globalThis.window;
  globalThis.window = { localStorage: store };
  try { return fn(data); } finally { globalThis.window = before; useGroei(false); }
}

test('groei: addRound sums a day\'s answers, right answers and timed answers; the longest trail is the day\'s longest', () => {
  let h = {};
  h = addRound(h, 'reeksen', 'normaal', '2026-12-30', { n: 1, r: 1, timed: 1, ms: 8000 });
  h = addRound(h, 'reeksen', 'normaal', '2026-12-30', { n: 1, r: 0 }); // the clock off: no time
  h = addRound(h, 'reeksen', 'normaal', '2026-12-30', { n: 1, r: 1, timed: 1, ms: 4000 });
  assert.deepEqual(h.reeksen.normaal['2026-12-30'], [3, 2, 2, 12000, 0]);
  h = addRound(h, 'lichtspoor', 'makkelijk:achteruit', '2026-12-30', { n: 5, r: 3, best: 4 });
  h = addRound(h, 'lichtspoor', 'makkelijk:achteruit', '2026-12-30', { n: 4, r: 2, best: 3 });
  assert.deepEqual(h.lichtspoor['makkelijk:achteruit']['2026-12-30'], [9, 5, 0, 0, 4]);
  // a series' time alone (Schijn, Draaiblok: the answers came one by one before)
  h = addRound(h, 'draaiblok', 'makkelijk', '2026-12-29', { timed: 6, ms: 42000 });
  assert.deepEqual(h.draaiblok.makkelijk['2026-12-29'], [0, 0, 6, 42000, 0]);
});

test('groei: addRound leaves the history alone and makes a new one; nonsense counts nothing', () => {
  const h0 = addRound({}, 'schijn', 'normaal', '2026-12-30', { n: 1, r: 1 });
  const frozen = JSON.stringify(h0);
  const h1 = addRound(h0, 'schijn', 'normaal', '2026-12-30', { n: 1, r: 0 });
  assert.equal(JSON.stringify(h0), frozen);
  assert.deepEqual(h1.schijn.normaal['2026-12-30'], [2, 1, 0, 0, 0]);
  // more right than answers, negative, NaN, a bad id or day: clamped or ignored
  assert.deepEqual(addRound({}, 'schijn', 'normaal', '2026-12-30', { n: 2, r: 5 }).schijn.normaal['2026-12-30'], [2, 2, 0, 0, 0]);
  assert.deepEqual(addRound({}, 'schijn', 'normaal', '2026-12-30', { n: -3, r: 1 }), {});
  assert.deepEqual(addRound({}, 'schijn', 'normaal', '2026-12-30', { n: 1, timed: 1, ms: NaN }).schijn.normaal['2026-12-30'], [1, 0, 0, 0, 0]);
  assert.deepEqual(addRound({}, 'Schijn!', 'normaal', '2026-12-30', { n: 1 }), {});
  assert.deepEqual(addRound({}, 'schijn', 'normaal', '30-12-2026', { n: 1 }), {});
  assert.deepEqual(addRound({}, 'schijn', 'normaal', '2026-12-30', {}), {});
});

test('groei: one round counts three hours at most (a long Mahjong still counts as long); a timed round needs a time', () => {
  assert.equal(MAX_ROUND_MS, 3 * 3600 * 1000);
  const long = addRound({}, 'logigram', '5x5', '2026-12-30', { n: 1, r: 1, timed: 1, ms: 40 * 60 * 1000 });
  assert.deepEqual(long.logigram['5x5']['2026-12-30'], [1, 1, 1, 40 * 60 * 1000, 0]);
  const h = addRound({}, 'tegelberg', 'moeilijk', '2026-12-30', { n: 1, r: 1, timed: 1, ms: 9 * 3600 * 1000 });
  assert.deepEqual(h.tegelberg.moeilijk['2026-12-30'], [1, 1, 1, MAX_ROUND_MS, 0]);
  assert.deepEqual(addRound({}, 'tegelberg', 'moeilijk', '2026-12-30', { n: 1, timed: 1, ms: -5 }).tegelberg.moeilijk['2026-12-30'], [1, 0, 0, 0, 0]);
});

test('groei: at most MAX_DAYS days per game and level, the oldest go first; other levels are left alone', () => {
  let h = addRound({}, 'raadsel', 'normaal', '2020-01-01', { n: 1, r: 1 });
  const start = new Date(2025, 0, 1);
  for (let k = 0; k < MAX_DAYS + 25; k++) h = addRound(h, 'raadsel', 'makkelijk', dayOf(new Date(start.getFullYear(), start.getMonth(), start.getDate() + k)), { n: 1, r: 1 });
  const days = Object.keys(h.raadsel.makkelijk).sort();
  assert.equal(days.length, MAX_DAYS);
  assert.equal(days[0], dayOf(new Date(2025, 0, 26)));
  assert.ok(h.raadsel.normaal['2020-01-01']);
  // a year's play stays small (a row is five numbers)
  assert.ok(JSON.stringify(h).length < 40 * MAX_DAYS, `${JSON.stringify(h).length} bytes`);
});

test('groei: dayOf is the device\'s own calendar day', () => {
  assert.equal(dayOf(new Date(2026, 11, 30, 23, 59)), '2026-12-30');
  assert.equal(dayOf(new Date(2027, 0, 1, 0, 1)), '2027-01-01');
});

test('groei: cleanHistory keeps only rows this code writes', () => {
  assert.deepEqual(cleanHistory(null), {});
  assert.deepEqual(cleanHistory([1, 2]), {});
  assert.deepEqual(cleanRow([3, 9, 1, 500, 0]), [3, 3, 1, 500, 0]);
  assert.deepEqual(cleanRow([1, 0, 0, 700, 0]), [1, 0, 0, 0, 0]); // no timed answers, no time
  assert.equal(cleanRow([0, 0, 0, 0, 0]), null);
  assert.equal(cleanRow('x'), null);
  const h = cleanHistory({
    reeksen: { normaal: { '2026-12-30': [2, 1, 1, 5000, 0], 'gisteren': [1, 1, 0, 0, 0], '2026-12-29': 'kapot' }, 'NIET GOED': { '2026-12-30': [1, 1, 0, 0, 0] } },
    '__proto__x': { a: { '2026-12-30': [1, 1, 0, 0, 0] } },
    schijn: [1, 2, 3],
  });
  assert.deepEqual(h, { reeksen: { normaal: { '2026-12-30': [2, 1, 1, 5000, 0] } } });
  // only the games Groei follows and their levels: nothing lands on Object's prototype or as a stray key
  const evil = cleanHistory(JSON.parse('{"constructor":{"normaal":{"2026-12-30":[1,1,0,0,0]}},"reeksen":{"constructor":{"2026-12-30":[1,1,0,0,0]},"normaal":{"2026-99-99":[1,1,0,0,0],"2026-02-30":[1,1,0,0,0]}},"tegelberg":{"hard":{"2026-12-30":[1,1,0,0,0]}}}'));
  assert.deepEqual(evil, {});
  assert.equal(Object.normaal, undefined);
  assert.equal(Object['2026-12-30'], undefined);
  assert.deepEqual(addRound({}, 'constructor', 'normaal', '2026-12-30', { n: 1 }), {});
  assert.deepEqual(addRound({}, 'reeksen', 'constructor', '2026-12-30', { n: 1 }), {});
  // a kept time is never more than its answers' rounds can hold
  assert.deepEqual(cleanRow([1, 1, 1, 1e15, 0]), [1, 1, 1, MAX_ROUND_MS, 0]);
});

test('groei: course gives the last SHOWN_DAYS play days, oldest first, with the share right and the time per timed answer', () => {
  let h = {};
  for (let d = 1; d <= SHOWN_DAYS + 5; d++) {
    const day = dayOf(new Date(2026, 10, d));
    h = addRound(h, 'patroonraam', 'normaal', day, { n: 4, r: d % 5, timed: d % 2 ? 4 : 0, ms: 4000 * d });
  }
  const pts = course(h, 'patroonraam', 'normaal');
  assert.equal(pts.length, SHOWN_DAYS);
  assert.equal(pts[0].day, dayOf(new Date(2026, 10, 6)));
  assert.equal(pts.at(-1).day, dayOf(new Date(2026, 10, SHOWN_DAYS + 5)));
  const p = pts[0]; // 6 Nov: 4 answers, 1 right, timed (6 is even: no clock)
  assert.equal(p.n, 4);
  assert.equal(p.r, 1);
  assert.equal(p.share, 0.25);
  assert.equal(p.msPer, null);
  const q = pts[1]; // 7 Nov: timed, 28 s for 4 answers
  assert.equal(q.msPer, 7000);
  // a day with only a series' time (no answers counted that day): no share, but a time
  const t = course(addRound({}, 'draaiblok', 'makkelijk', '2026-12-30', { timed: 6, ms: 30000 }), 'draaiblok', 'makkelijk')[0];
  assert.equal(t.share, null);
  assert.equal(t.msPer, 5000);
  assert.deepEqual(course({}, 'draaiblok', 'makkelijk'), []);
});

test('groei: levelsPlayed in the game\'s order, lastLevel the one played last', () => {
  let h = {};
  h = addRound(h, 'lichtspoor', 'moeilijk', '2026-12-20', { n: 3, r: 1, best: 5 });
  h = addRound(h, 'lichtspoor', 'makkelijk', '2026-12-28', { n: 4, r: 2, best: 4 });
  h = addRound(h, 'lichtspoor', 'makkelijk:achteruit', '2026-12-28', { n: 2, r: 1, best: 3 });
  h = addRound(h, 'lichtspoor', 'makkelijk', '2026-12-29', { n: 1, r: 1, best: 3 });
  assert.deepEqual(levelsPlayed(h, 'lichtspoor').map((l) => [l.level, l.answers, l.days, l.lastDay]), [
    ['makkelijk', 5, 2, '2026-12-29'], ['moeilijk', 3, 1, '2026-12-20'], ['makkelijk:achteruit', 2, 1, '2026-12-28'],
  ]);
  assert.equal(lastLevel(h, 'lichtspoor'), 'makkelijk');
  assert.equal(lastLevel(h, 'reeksen'), null);
  assert.equal(hasDays(h, 'lichtspoor'), true);
  assert.equal(hasDays(h, 'reeksen'), false);
});

test('groei: record keeps a row only with the flag on and Voortgang on; Voortgang off and "Wis mijn voortgang" forget it', () => withStore((data) => {
  const now = new Date(2026, 11, 30, 12);
  // the flag off (as on cortibo.nl): nothing, Voortgang on or not
  useGroei(false);
  setProgress(true);
  assert.equal(record('reeksen', 'normaal', { n: 1, r: 1 }, now), null);
  assert.equal(data.has(P + GROEI_KEY), false);
  // the flag on, Voortgang off: nothing
  useGroei(true);
  assert.equal(groeiOn(), true);
  setProgress(false);
  assert.equal(progressOn(), false);
  assert.equal(record('reeksen', 'normaal', { n: 1, r: 1 }, now), null);
  assert.equal(data.has(P + GROEI_KEY), false);
  // both on: kept, per day
  setProgress(true);
  record('reeksen', 'normaal', { n: 1, r: 1, timed: 1, ms: 6000 }, now);
  record('reeksen', 'normaal', { n: 1, r: 0 }, now);
  assert.deepEqual(readHistory(), { reeksen: { normaal: { '2026-12-30': [2, 1, 1, 6000, 0] } } });
  // "Wis mijn voortgang": everything Voortgang keeps goes, the switch stays on
  data.set(`${P}tally:reeksen`, JSON.stringify({ normaal: { right: 1, all: 2 } }));
  clearProgress();
  assert.equal(progressOn(), true);
  assert.equal(data.has(P + GROEI_KEY), false);
  assert.equal(data.has(`${P}tally:reeksen`), false);
  // Voortgang off forgets Groei's days at once
  record('reeksen', 'normaal', { n: 1, r: 1 }, now);
  assert.ok(data.has(P + GROEI_KEY));
  setProgress(false);
  assert.equal(data.has(P + GROEI_KEY), false);
  // clearGroei alone
  setProgress(true);
  record('schijn', 'makkelijk', { n: 1, r: 1 }, now);
  clearGroei();
  assert.deepEqual(readHistory(), {});
  // a kept value this code did not write reads as nothing
  data.set(P + GROEI_KEY, '"kapot"');
  assert.deepEqual(readHistory(), {});
}));

test('groei: the flag is \'on\' since 30 Dec 2026 (Mark, mail 30 Dec: "Groei live"): on cortibo.nl and in the store apps', () => {
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags.groei, 'on');
  assert.match(cfg.platform.flags._comment, /groei \(issue #130/);
  assert.equal(flagOn(cfg, 'groei', 'cortibo.nl'), true);
  assert.equal(flagOn(cfg, 'groei', 'www.cortibo.nl'), true);
  assert.equal(flagOn(cfg, 'groei', 'groei-preview.honeybomb.pages.dev'), true);
  assert.equal(flagOn(cfg, 'groei', 'localhost'), true);
  // the shell tells groei.js, the page and Instellingen ask the same flag
  assert.match(read('public/js/klassiek/shell.js'), /useGroei\(flagOn\(cfg, GROEI_FLAG, host\)\)/);
  assert.match(read('public/js/klassiek/settings.js'), /if \(flagOn\(cfg, GROEI_FLAG, host\)\) bindProgress\(\);/);
  assert.match(read('public/js/klassiek/groei-app.js'), /if \(!flagOn\(cfg, GROEI_FLAG, host\)\) \{ location\.replace\('\/puzzels\/'\); return; \}/);
  // the card in Instellingen starts hidden: with the flag off it never shows
  assert.match(read('public/puzzels/instellingen/index.html'), /<section class="z-card" id="progressCard" aria-labelledby="progressHead" hidden>/);
  assert.match(read('public/puzzels/instellingen/index.html'), /<p id="groeiLink" hidden>/);
});

test('groei: every game Groei follows writes its rows, and its levels are the game\'s own', () => {
  const levels = { schijn: SCHIJN_LEVELS, draaiblok: DRAAIBLOK_LEVELS, patroonraam: PATROON_LEVELS, reeksen: REEKS_LEVELS, raadsel: RAADSEL_LEVELS, logigram: LOGIGRAM_LEVELS, tegelberg: TB_LEVELS, inlegwerk: IW_LEVELS };
  for (const [g, lv] of Object.entries(levels)) assert.deepEqual(GAMES[g].levels, lv, g);
  assert.deepEqual(GAMES.lichtspoor.levels, [...LICHT_LEVELS, ...LICHT_LEVELS.map((l) => `${l}:achteruit`)]);
  for (const l of LICHT_LEVELS) assert.equal(GAMES.lichtspoor.max[l], BOARDS[l].max, l);
  assert.deepEqual(AREAS.flatMap((a) => a.games).sort(), Object.keys(GAMES).sort());
  for (const g of Object.keys(GAMES)) {
    const src = read(`public/js/klassiek/${g}-app.js`);
    assert.match(src, /import \{ record \} from '\.\/groei\.js';/, g);
    assert.match(src, /record\(GAME, /, g);
  }
  // each area is a section of the home, and each game stands in it there
  const home = read('public/puzzels/index.html');
  for (const a of AREAS) {
    const sec = home.split(`data-section="${a.id}"`)[1]?.split('<section class="z-section"')[0] ?? '';
    for (const g of a.games) assert.match(sec, new RegExp(`data-game="${g}"`), `${g} in ${a.id}`);
  }
  // the time only with the clock on, in the games where it is the player's choice
  for (const g of ['reeksen', 'patroonraam', 'tegelberg', 'inlegwerk']) assert.match(read(`public/js/klassiek/${g}-app.js`), /timed: st\.clock\?\.on\(\) \? 1 : 0/, g);
  assert.match(read('public/js/klassiek/draaiblok-app.js'), /if \(st\.clock\?\.on\(\)\) record\(GAME, ctx\.level, \{ timed: SERIES, ms \}\);/);
  assert.match(read('public/js/klassiek/schijn-app.js'), /if \(st\.clock\?\.on\(\) && st\.answers/);
  assert.doesNotMatch(read('public/js/klassiek/lichtspoor-app.js'), /record\([^)]*timed/);
});

test('groei: each game names its method with the very line its own page shows', () => {
  const app = read('public/js/klassiek/groei-app.js');
  const lines = [...app.matchAll(/case '(\w+)': return msg\('([^']*\d{4}[^']*)'\);/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(lines.map(([g]) => g), ['schijn', 'draaiblok', 'patroonraam', 'reeksen', 'lichtspoor']);
  for (const [g, line] of lines) {
    const own = g === 'draaiblok' ? read('public/js/klassiek/draaiblok-app.js') : read(`public/klassiek/${g}/index.html`);
    assert.ok(own.includes(line), `${g}: "${line}"`);
  }
  for (const s of ['Müller-Lyer', 'Shepard en Metzler (1971)', 'Carpenter, Just en Shell, 1990', 'Corsi, 1972', 'Simon en Kotovsky, 1963']) assert.ok(app.includes(s), s);
});

test('groei: the words speak of the player\'s own days only: no brain, no IQ, no age, no norm, no other players', () => {
  const app = read('public/js/klassiek/groei-app.js') + read('public/puzzels/groei/index.html') + read('public/puzzels/instellingen/index.html').split('progressCard')[1].split('</section>')[0];
  const own = Object.entries(EN).filter(([k]) => app.includes(`'${k}'`) || app.includes(`>${k}<`));
  assert.ok(own.length > 30, `${own.length}`);
  const bad = /\b(iq|brein\w*|brain\w*|hersen\w*|leeftijd|age|slim\w*|smart\w*|train\w*|intelligen\w*|beter dan|better than|gemiddelde speler|average player|top \d+|percentiel\w*|percentile|rang|rank\w*|score\w* van|record\w*|winnaar|winner)\b/i;
  for (const [nl, en] of own) {
    // the one line that says what Groei is not
    if (nl.startsWith('Alleen op dit toestel, nooit verstuurd. Geen score, geen norm')) continue;
    assert.doesNotMatch(nl, bad, nl);
    assert.doesNotMatch(en, bad, en);
  }
  assert.match(read('public/puzzels/groei/index.html'), /Geen score, geen norm en geen vergelijking met anderen: alleen jij, door de tijd\./);
});

test('groei: offline as every page: the service worker precaches the page and its files, under a new cache name', () => {
  const sw = read('public/sw.js');
  for (const f of ['/puzzels/groei/', '/js/klassiek/groei.js', '/js/klassiek/groei-app.js', '/css/groei.css']) assert.match(sw, new RegExp(`'${f.replace(/\//g, '\\/').replace(/\./g, '\\.')}'`), f);
  // a new cache name with Groei's files (v32 was the last without them)
  assert.doesNotMatch(sw, /const CACHE = 'honeybomb-v(?:[0-9]|[12][0-9]|3[0-2])';/);
});

test('groei: the page asks nothing of another host and the CSP is unchanged', () => {
  const app = (read('public/js/klassiek/groei-app.js') + read('public/js/klassiek/groei.js')).replace("'http://www.w3.org/2000/svg'", '');
  assert.doesNotMatch(app, /\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\//);
  assert.match(read('public/js/klassiek/groei-app.js'), /loadJson\('\/config\.json'\)/);
  const headers = read('public/_headers');
  assert.doesNotMatch(headers, /groei/);
  const html = read('public/puzzels/groei/index.html');
  assert.doesNotMatch(html, /style="/);
  // the charts carry a text equivalent: a line in words, a caption and the table
  const src = read('public/js/klassiek/groei-app.js');
  assert.match(src, /'aria-hidden': 'true', focusable: 'false'/);
  assert.match(src, /h\('summary', \{\}, msg\('Als tabel'\)\)/);
  assert.match(src, /h\('p', \{ class: 'gr-summary' \}, summary\(info\.kind, pts, total\)\)/);
});
