// Smoke tests for the puzzle home and the Klassiek games (woordzoeker, sudoku). The tests make the
// same puzzle as the page (same generator, same date) and play it with real input.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { generateWordSearch, themeForDate, cellsOf, wsShape, wsLevels } from '../../public/js/klassiek/wordsearch.js';
import { generateSudoku } from '../../public/js/klassiek/sudoku.js';
import { b64urlEncode } from '../../public/js/klassiek/unlock-code.js';
import { withoutFocus } from './flags.mjs';

// the page without the focus layout (flag 'focus' forced off for this spec; tests/e2e/flags.mjs)
withoutFocus(test);

const { themes } = JSON.parse(readFileSync(new URL('../../public/klassiek/woordzoeker/thema-nl.json', import.meta.url)));
const START = new Date('2026-12-20T09:00:00+01:00');

// The service worker is tested on its own (offline test below); elsewhere it would only make the
// reloads race its first install.
test.use({ serviceWorkers: 'block' });
const DATE = '2026-12-20';

// Codes signed with a key made here; the page takes it as the issuer's key on localhost only.
const ED = { name: 'Ed25519' };
const keys = await crypto.subtle.generateKey(ED, true, ['sign', 'verify']);
const TEST_KEY = b64urlEncode(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey)));
async function signCode(id = 7) {
  const payload = new Uint8Array(16);
  payload.set([1, 1, 0, 0, 0x4f, 0xd5]); // version 1, product 1 (the full version), day 20437
  payload.fill(id, 6);
  const context = new TextEncoder().encode('bazibo-unlock-v1');
  const data = new Uint8Array([...context, ...payload]);
  const sig = new Uint8Array(await crypto.subtle.sign(ED, keys.privateKey, data));
  return `BZB1.${b64urlEncode(payload)}.${b64urlEncode(sig)}`;
}


async function open(page, path) {
  await page.clock.install({ time: START });
  await page.addInitScript((key) => { window.__hbUnlockTestKey = key; }, TEST_KEY);
  // the puzzle of the day and the Dagpuzzel are the live behaviour: flag kiss off (KISS step 2 has
  // neither; kiss.spec.mjs covers it). A test's own flags, set before, stay.
  // Woordzoeker with the grid as it is live (fillers): the solution word is woordzoeker-oplossing.spec.mjs
  await page.addInitScript(() => { window.__zbTestFlags = { kiss: false, 'woordzoeker-oplossing': false, ...(window.__zbTestFlags ?? {}) }; });
  await page.goto(path);
}

test('home: one tile per puzzle, no state lines; the gear leads to Instellingen with the full version', async ({ page }) => {
  // the live wording: flag kiss off (kiss.spec.mjs has the short one)
  await page.addInitScript(() => { window.__zbTestFlags = { kiss: false }; });
  await open(page, '/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileHoneybomb')).toContainText('Honeybomb');
  // sections (flag home-secties is 'preview': on here): Woorden, then Logica; no tile for a game not built
  await expect(page.locator('.z-section:visible .z-section-title')).toHaveText(['Woorden', 'Logica', 'Kijken', 'Onthouden', 'Klassiekers', 'Bordspellen']);
  await expect(page.locator('[data-section="bordspellen"] .z-tile:visible')).toHaveCount(3); // dammen, schaak and backgammon (flags 'on')
  await expect(page.locator('[data-section="woorden"] .z-tile:visible')).toHaveCount(5); // + kruiswoord, woordraden, groeiwoord (flags 'on')
  await expect(page.locator('[data-section="logica"] .z-tile:visible')).toHaveCount(9); // sudoku, sterren, trapjes, kluis, rekenpuzzel, logigram, raadsel, patroonraam (flags 'on'), reeksen ('preview': on here)
  await expect(page.locator('[data-section="kijken"] .z-tile:visible')).toHaveCount(2); // schijn, draaiblok (flags 'on' since 29 Dec 2026)
  await expect(page.locator('[data-section="onthouden"] .z-tile:visible')).toHaveCount(1); // lichtspoor ('preview': on here)
  await expect(page.locator('.z-tile.soon, .z-soon')).toHaveCount(0);
  // the endless games (Klassiekers, Bordspellen, Kijken, Onthouden, Patroonraam, Reeksen) have no puzzle of the day, so no badge
  await expect(page.locator('.z-daily:visible')).toHaveCount(await page.locator('[data-section]:not([data-section="klassiekers"], [data-section="bordspellen"], [data-section="kijken"], [data-section="onthouden"]) .z-tile:visible:not([data-game="patroonraam"], [data-game="reeksen"])').count());
  const text = await page.locator('body').innerText();
  for (const w of [/Nog niet gespeeld/, /Bezig/, /Klaar in/, /Volledige versie/]) expect(text).not.toMatch(w);
  // two tiles a row on a phone, never sideways scroll
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.locator('#gear').click();
  await expect(page).toHaveURL(/\/puzzels\/instellingen\/$/);
  await expect(page.locator('#full')).toContainText('zo vaak je wilt een nieuwe puzzel op het makkelijkste niveau');
  await expect(page.locator('#full')).toContainText('Eén code voor meerdere apps'); // code-andere-apps 'on': no single app named
  await page.locator('#fullBtn').click();
  await expect(page.locator('#unlockDialog')).toContainText('de code opent de puzzels en ook onze andere apps');
  await expect(page.locator('#unlockDialog')).not.toContainText('Bazibo');
  await page.locator('#codeStart').click();
  await expect(page.locator('#payLink')).toHaveAttribute('href', /^https:\/\/buy\.stripe\.com\//);
  await expect(page.locator('#payLink')).toHaveAttribute('target', '_blank');
  await page.locator('#codeInput').fill('BZB1.dit-is-geen-code');
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeStatus')).toContainText('geen geldige code');
  const code = await signCode();
  // pasted the way a mail client may wrap it
  await page.locator('#codeInput').fill(`${code.slice(0, 50)}\n${code.slice(50)}`);
  await page.locator('#codeSubmit').click();
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await page.keyboard.press('Escape'); // closing without "Verder" counts too
  await expect(page.locator('#full')).toContainText('Alles is open op dit apparaat, met je code');
  // every start checks the kept code again
  await page.reload();
  await expect(page.locator('#full')).toContainText('Alles is open op dit apparaat, met je code');
  await page.locator('#forgetCode').click();
  await expect(page.locator('#codeBtn')).toBeVisible();
});

test('home: with the flag home-secties off, one grid of tiles without headings', async ({ page }) => {
  await page.addInitScript(() => { window.__zbTestFlags = { 'home-secties': false }; });
  await open(page, '/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-flat', '');
  await expect(page.locator('.z-section-title:visible')).toHaveCount(0);
  // every open tile shows (6 games, plus the new ones behind a 'preview' flag)
  const shown = await page.locator('.z-tile:not([hidden])').count();
  expect(shown).toBeGreaterThanOrEqual(7);
  await expect(page.locator('.z-tile:visible')).toHaveCount(shown);
  await expect(page.locator('#tileTweeling')).toBeVisible(); // Klassiekers (flag 'preview'): in the same grid
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('Instellingen: "Ik heb al een code" opens the code field at once, no adult question (Mark, 21 Dec 2026)', async ({ page }) => {
  await open(page, '/puzzels/instellingen/');
  await page.locator('#codeBtn').click();
  await expect(page.locator('#codeInput')).toBeVisible();
  await expect(page.locator('#unlockDialog')).not.toContainText('Voor volwassenen');
  await expect(page.locator('#gateQuestion')).toHaveCount(0);
});

test('the #unlock= link opens a locked puzzle and leaves the address clean', async ({ page }) => {
  const code = await signCode(9);
  await open(page, `/klassiek/sudoku/?datum=2026-12-18#unlock=${code}`);
  await expect(page.locator('#codeResult')).toContainText('Gelukt');
  await expect(page).toHaveURL(/\/klassiek\/sudoku\/\?datum=2026-12-18$/);
  await page.locator('#codeDone').click();
  await expect(page.locator('#meta')).toContainText('Archief');
  await expect(page.locator('.sd-cell')).toHaveCount(81);
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('#full')).toContainText('met je code');
});

test('a link with a forged code opens nothing', async ({ page }) => {
  const code = await signCode(3);
  const forged = code.slice(0, 40) + (code[40] === 'A' ? 'B' : 'A') + code.slice(41);
  await open(page, `/puzzels/#unlock=${forged}`);
  await expect(page.locator('#codeResult')).toContainText('geen geldige code');
  await page.locator('#codeDone').click();
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('#fullBtn')).toBeVisible();
});

test('Honeybomb links to the puzzles on a preview host', async ({ page }) => {
  await open(page, '/honeybomb/?lang=nl');
  await expect(page.locator('#moreLink')).toHaveText('Meer puzzels');
  await expect(page.locator('#moreFoot')).toBeVisible();
});

async function cellCenter(page, r, c) {
  const box = await page.locator(`.ws-cell[data-r="${r}"][data-c="${c}"]`).boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Marks a word: a mouse drag on desktop, two taps (first and last letter) on touch devices. */
async function markWord(page, w, touch) {
  const cells = cellsOf(w);
  const a = await cellCenter(page, ...cells[0]);
  const b = await cellCenter(page, ...cells.at(-1));
  if (touch) {
    await page.mouse.click(a.x, a.y);
    await page.mouse.click(b.x, b.y);
    return;
  }
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let s = 1; s <= 5; s++) await page.mouse.move(a.x + ((b.x - a.x) * s) / 5, a.y + ((b.y - a.y) * s) / 5);
  await page.mouse.up();
}

test('woordzoeker: find every word of the day, the time stops and stays after a reload', async ({ page }, info) => {
  const touch = !!info.project.use.hasTouch;
  await open(page, '/klassiek/woordzoeker/?niveau=klein');
  // the shape this screen gets (nine across on a phone: wordsearch.js wsShape)
  const s = wsShape('klein', page.viewportSize());
  const theme = themeForDate(themes, DATE);
  const p = generateWordSearch({ words: theme.words, rows: s.rows, cols: s.cols, count: s.words, seed: DATE, theme: theme.id, dirs: s.dirs });
  await expect(page.locator('.ws-cell')).toHaveCount(s.rows * s.cols);
  // The page shows the same grid as the generator here.
  const letters = await page.locator('.ws-cell').allTextContents();
  expect(letters.join('')).toBe(p.grid.join(''));
  await expect(page.locator('#meta')).toContainText(theme.title);

  // A line that is no word counts nothing.
  const first = p.words[0];
  await markWord(page, { ...first, word: first.word.slice(0, 2) }, touch);
  await expect(page.locator('#status')).toContainText('Geen woord');

  for (const w of p.words.slice(0, -1)) await markWord(page, w, touch);
  await expect(page.locator('.ws-words li.found')).toHaveCount(p.words.length - 1);
  await page.clock.runFor(5000);
  await markWord(page, p.words.at(-1), touch);
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#status')).toContainText(`Alle ${p.words.length} woorden gevonden`);
  const time = await page.locator('#timer').textContent();
  await page.clock.runFor(10_000);
  await expect(page.locator('#timer')).toHaveText(time);

  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('.ws-words li.found')).toHaveCount(p.words.length);
  await expect(page.locator('#levels button[data-level="klein"]')).toContainText('✓');
});

test('woordzoeker: a word can be marked with the keyboard alone', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'keyboard test on desktop engines');
  await open(page, '/klassiek/woordzoeker/?niveau=klein');
  // the shape this screen gets (nine across on a phone: wordsearch.js wsShape)
  const s = wsShape('klein', page.viewportSize());
  const theme = themeForDate(themes, DATE);
  const p = generateWordSearch({ words: theme.words, rows: s.rows, cols: s.cols, count: s.words, seed: DATE, theme: theme.id, dirs: s.dirs });
  const cells = cellsOf(p.words[0]);
  await page.locator('#grid').focus();
  const go = async ([r, c], from) => {
    for (let k = 0; k < r - from[0]; k++) await page.keyboard.press('ArrowDown');
    for (let k = 0; k < from[0] - r; k++) await page.keyboard.press('ArrowUp');
    for (let k = 0; k < c - from[1]; k++) await page.keyboard.press('ArrowRight');
    for (let k = 0; k < from[1] - c; k++) await page.keyboard.press('ArrowLeft');
  };
  await go(cells[0], [0, 0]);
  await expect(page.locator('#grid')).toHaveAttribute('aria-activedescendant', `ws-${cells[0][0]}-${cells[0][1]}`);
  await page.keyboard.press('Enter');
  await go(cells.at(-1), cells[0]);
  await page.keyboard.press('Enter');
  await expect(page.locator(`.ws-words li[data-word="${p.words[0].word}"]`)).toHaveClass(/found/);
  await expect(page.locator(`.ws-words li[data-word="${p.words[0].word}"]`)).toContainText('(gevonden)');
});

test('woordzoeker: the archive and new puzzles wait for the full version', async ({ page }) => {
  await open(page, '/klassiek/woordzoeker/?datum=2026-12-18');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
  await page.getByRole('button', { name: 'Volledige versie' }).click();
  await page.locator('#codeStart').click();
  await page.locator('#codeInput').fill(await signCode(5));
  await page.locator('#codeSubmit').click();
  await page.locator('#codeDone').click();
  await expect(page.locator('#meta')).toContainText('Archief');
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/nr=[a-z0-9]+/);
  await expect(page.locator('#meta')).toContainText('Nieuwe puzzel');
});

const cell = (page, i) => page.locator(`.sd-cell[data-i="${i}"]`);

test('sudoku: pencil marks, a clash, undo, and solving the puzzle of the day', async ({ page }) => {
  await open(page, '/klassiek/sudoku/?niveau=makkelijk');
  const p = generateSudoku(DATE, 'makkelijk');
  await expect(page.locator('.sd-cell')).toHaveCount(81);
  for (let i = 0; i < 81; i++) {
    if (p.puzzle[i]) await expect(cell(page, i)).toHaveText(String(p.puzzle[i]));
  }
  const empty = [...p.puzzle.keys()].filter((i) => !p.puzzle[i]);
  const i0 = empty[0];

  // Pencil marks.
  await cell(page, i0).click();
  await page.locator('#noteBtn').click();
  await page.locator('.sd-num[data-d="1"]').click();
  await page.locator('.sd-num[data-d="2"]').click();
  await expect(cell(page, i0).locator('.sd-notes')).toContainText('12');
  await page.locator('#noteBtn').click();

  // A digit that clashes with a given in the same row is shown, and undo takes it back.
  const row = Math.floor(i0 / 9);
  const clash = p.puzzle.slice(row * 9, row * 9 + 9).find(Boolean);
  await page.locator(`.sd-num[data-d="${clash}"]`).click();
  await expect(cell(page, i0)).toHaveClass(/conflict/);
  await page.locator('#undoBtn').click();
  await expect(cell(page, i0)).not.toHaveClass(/conflict/);
  await expect(cell(page, i0).locator('.sd-notes')).toContainText('12');

  // Fill everything but the last cell, by keyboard on desktop and the pad on touch devices.
  for (const i of empty.slice(0, -1)) {
    await cell(page, i).click();
    await page.keyboard.press(String(p.solution[i]));
  }
  await expect(page.locator('#status')).toContainText('Nog 1 vakje');
  const last = empty.at(-1);
  await cell(page, last).click();
  await page.locator(`.sd-num[data-d="${p.solution[last]}"]`).click();
  await expect(page.locator('#status')).toContainText('Opgelost');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');

  await page.reload();
  await expect(page.locator('#status')).toContainText('Opgelost');
  await expect(page.locator('#levels button[data-level="makkelijk"]')).toContainText('✓');
  // and then on: a new puzzle at once
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('#meta')).toHaveText('Nieuwe puzzel');
  await expect(page.locator('#app')).not.toHaveAttribute('data-done', 'true');
});

test('sudoku: a given square says so; the same digit again takes it out', async ({ page }) => {
  await open(page, '/klassiek/sudoku/?niveau=makkelijk');
  const p = generateSudoku(DATE, 'makkelijk');
  const given = p.puzzle.findIndex(Boolean);
  const i0 = p.puzzle.findIndex((d) => !d);
  await cell(page, given).click();
  const other = p.puzzle[given] === 1 ? 2 : 1;
  await page.locator(`.sd-num[data-d="${other}"]`).click();
  await expect(page.locator('#status')).toContainText('staat vast');
  await expect(cell(page, given)).toHaveText(String(p.puzzle[given]));
  await cell(page, i0).click();
  await page.locator('.sd-num[data-d="5"]').click();
  await expect(cell(page, i0)).toHaveText('5');
  await page.locator('.sd-num[data-d="5"]').click();
  await expect(cell(page, i0)).toHaveText('');
  await expect(page.locator('#status')).toContainText('Nog');
  await page.locator('#undoBtn').click();
  await expect(cell(page, i0)).toHaveText('5');
});

test('Instellingen: light or dark on every puzzle page, kept on this device', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, '/puzzels/instellingen/');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await expect(page.locator('#themeSwitch [data-choice="auto"]')).toHaveAttribute('aria-pressed', 'true');
  const lightBg = await bg();
  await page.locator('#themeSwitch [data-choice="donker"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await bg()).not.toBe(lightBg);
  await page.goto('/klassiek/sudoku/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/honeybomb/?lang=nl');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#backLink')).toBeVisible();
  await page.goto('/puzzels/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('#themeSwitch [data-choice="donker"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#themeSwitch [data-choice="auto"]').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /./);
  expect(await bg()).toBe(lightBg);
});

test('Instellingen: Licht wins over a dark system, the browser bar follows; the embed has no way back', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, '/puzzels/instellingen/');
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const darkBg = await bg();
  await page.locator('#themeSwitch [data-choice="licht"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await bg()).not.toBe(darkBg);
  await expect(page.locator('meta[name="theme-color"][media*="dark"]')).toHaveAttribute('content', '#f4f1ea');
  await page.goto('/klassiek/woordzoeker/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"][media*="dark"]')).toHaveAttribute('content', '#f4f1ea');
  await page.goto('/puzzels/instellingen/');
  await page.locator('#themeSwitch [data-choice="auto"]').click();
  await expect(page.locator('meta[name="theme-color"][media*="dark"]')).toHaveAttribute('content', '#13161d');
  await expect(page.locator('meta[name="theme-color"][media*="light"]')).toHaveAttribute('content', '#f4f1ea');
  await page.goto('/embed/?lang=nl');
  await page.locator('.tile').first().waitFor();
  await expect(page.locator('#backLink')).toBeHidden();
});

test('a tile plays at once: a new puzzle at the easiest level, continued until finished; the badge is today\'s', async ({ page }) => {
  await page.addInitScript(() => { window.__zbTestFlags = { kiss: false }; }); // the live wording of the offer
  await open(page, '/puzzels/');
  await page.locator('#tileSudoku').click();
  await expect(page).toHaveURL(/\/klassiek\/sudoku\/\?niveau=makkelijk&nr=[a-z0-9]+$/);
  await expect(page.locator('#meta')).toHaveText('Nieuwe puzzel');
  await expect(page.locator('.sd-cell')).toHaveCount(81);
  const first = page.url();
  // without the full version the other levels of a new puzzle carry a lock and open the offer
  await expect(page.locator('#levels [data-level="normaal"]')).toHaveAttribute('data-locked', 'true');
  await page.locator('#levels [data-level="normaal"]').click();
  await expect(page.locator('#unlockDialog')).toContainText('onbeperkt nieuwe puzzels op elk niveau');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(first);
  // the tile continues the unfinished one
  await page.locator('.kl-back').click();
  await page.locator('#tileSudoku').click();
  await expect(page).toHaveURL(first);
  // "Nieuwe puzzel" takes this page's place: back goes to the home
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/nr=[a-z0-9]+$/);
  expect(page.url()).not.toBe(first);
  await page.goBack();
  await expect(page).toHaveURL(/\/puzzels\/$/);
  // the badge: today's puzzle, free at every level
  await page.locator('#dailySudoku').click();
  await expect(page.locator('#meta')).toContainText('Puzzel van vandaag');
  await page.locator('#levels [data-level="moeilijk"]').click();
  await expect(page).toHaveURL(/niveau=moeilijk$/);
  await expect(page.locator('.sd-cell')).toHaveCount(81);
});

test('a finished new puzzle is done with: the tile starts a fresh one', async ({ page }) => {
  const seed = 'abcd1234';
  const p = generateSudoku(seed, 'makkelijk');
  const empty = [...p.puzzle.keys()].filter((i) => !p.puzzle[i]);
  const last = empty.at(-1);
  // everything filled in but one cell
  await page.addInitScript(({ seed, values }) => {
    const k = `honeybomb:v1:klassiek:p:sudoku:makkelijk:x-${seed}`;
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ values, notes: new Array(81).fill(0), ms: 60000 }));
  }, { seed, values: p.solution.map((d, i) => (i === last ? 0 : d)) });
  await open(page, `/klassiek/sudoku/?niveau=makkelijk&nr=${seed}`);
  await cell(page, last).click();
  await page.locator(`.sd-num[data-d="${p.solution[last]}"]`).click();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await page.goto('/puzzels/');
  await page.locator('#tileSudoku').click();
  await expect(page).toHaveURL(/niveau=makkelijk&nr=[a-z0-9]+$/);
  expect(page.url()).not.toContain(seed);
  await expect(page.locator('#app')).not.toHaveAttribute('data-done', 'true');
});

test('a new puzzle above the easiest level is locked without the full version, open with it', async ({ page }) => {
  await open(page, '/klassiek/woordzoeker/?niveau=groot&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('Op het makkelijkste niveau zijn ze gratis');
  await page.locator('#freePuzzle').click();
  await expect(page).toHaveURL(/niveau=klein&nr=[a-z0-9]+$/);
  // the grid's shape follows the screen: nine letters across on a phone (wordsearch.js wsShape)
  const klein = wsShape('klein', page.viewportSize());
  await expect(page.locator('.ws-cell')).toHaveCount(klein.rows * klein.cols);
  // with a code: the tile plays at the remembered level
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:extra:woordzoeker', 'null'));
  await page.goto('/puzzels/instellingen/');
  await page.locator('#codeBtn').click();
  await page.locator('#codeInput').fill(await signCode(11));
  await page.locator('#codeSubmit').click();
  await page.locator('#codeDone').click();
  await page.goto('/klassiek/woordzoeker/?niveau=groot');
  await expect(page.locator('#meta')).toContainText('Puzzel van vandaag');
  await page.goto('/puzzels/');
  await page.locator('#tileWoordzoeker').click();
  // a phone does not offer Groot (wsLevels): the same puzzle number in Middel there
  const biggest = wsLevels(page.viewportSize()).at(-1);
  await expect(page).toHaveURL(new RegExp(`niveau=${biggest}&nr=[a-z0-9]+$`));
  const shape = wsShape(biggest, page.viewportSize());
  await expect(page.locator('.ws-cell')).toHaveCount(shape.rows * shape.cols);
  await expect(page.locator('#levels [data-locked]')).toHaveCount(0);
});

test('Honeybomb from the tile: Vrij spel at the easiest level, not counted, another puzzle at once', async ({ page }) => {
  await open(page, '/puzzels/');
  await page.locator('#tileHoneybomb').click();
  await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
  await expect(page.locator('#levelSwitch [data-level="easy"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#levelSwitch [data-level="hard"]')).toHaveAttribute('data-locked', 'true');
  await page.locator('#levelSwitch [data-level="hard"]').click();
  await expect(page.locator('#practiceNote')).toContainText('Nieuwe puzzels op Moeilijk horen bij de volledige versie');
  await expect(page.locator('#levelSwitch [data-level="easy"]')).toHaveAttribute('aria-pressed', 'true');
  // a round that runs out
  await page.locator('#playBtn').click();
  await page.clock.runFor(120_000);
  await expect(page.locator('#againBtn')).toBeVisible();
  await expect(page.locator('#shareBtn')).toHaveCount(0);
  await expect(page.locator('#streak')).toHaveCount(0);
  // nothing recorded: no stats, no streak
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /stats/.test(k)))).toEqual([]);
  await page.locator('#againBtn').click();
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#playBtn')).toBeVisible();
  await expect(page.locator('#dailyLink')).toBeHidden();
  // the day's own puzzle: its result offers Vrij spel
  await page.goto('/honeybomb/?lang=nl&d=easy');
  await page.locator('#playBtn').click();
  await page.clock.runFor(120_000);
  await expect(page.locator('#shareBtn')).toBeVisible();
  await expect(page.locator('#practiceBtn')).toHaveAttribute('href', '/honeybomb/?lang=nl&nieuw=1');
});

test('Honeybomb Vrij spel: today\'s puzzle and back go home; never in the embed', async ({ page }) => {
  await open(page, '/puzzels/');
  await page.locator('#tileHoneybomb').click();
  await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
  await page.locator('#playBtn').click();
  await page.clock.runFor(120_000);
  await page.locator('#dailyLink').click();
  await expect(page.locator('#puzzleNo')).toHaveText(/^#\d+$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await page.goto('/embed/?lang=nl&nieuw=1');
  await page.locator('.tile').first().waitFor();
  await expect(page.locator('#puzzleNo')).toHaveText(/^#\d+$/);
});

test('the fonts load from this site under the CSP', async ({ page }) => {
  await open(page, '/klassiek/sudoku/');
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
  expect(loaded).toContain('Cortibo Sans');
  expect(loaded).toContain('Cortibo Serif');
});

test.describe('offline', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the games still open without a network once visited', async ({ page, context }, info) => {
    test.skip(!info.project.name.startsWith('desktop-chromium'), 'one engine is enough for the cache');
    await page.goto('/puzzels/');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto('/klassiek/sudoku/');
    await expect(page.locator('.sd-cell')).toHaveCount(81);
    await page.goto('/klassiek/woordzoeker/');
    await expect(page.locator('.ws-cell').first()).toBeVisible();
    await context.setOffline(true);
    await page.goto('/klassiek/sudoku/');
    await expect(page.locator('.sd-cell')).toHaveCount(81);
    await page.goto('/klassiek/woordzoeker/');
    await expect(page.locator('.ws-words li').first()).toBeVisible();
    await page.goto('/puzzels/');
    await expect(page.locator('#tileSudoku')).toBeVisible();
    await context.setOffline(false);
  });
});
