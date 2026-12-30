// Lichtspoor (flag 'lichtspoor', 'preview': on at localhost): the tile in Onthouden; Start shows the trail (taps
// wait till it is over), right grows the length, a miss gives a second try, two misses end the round with a card;
// the right order in numbers afterwards; Wis and a second tap on the last tile; the keys; backwards; a reload
// keeps the round; progress only when asked; the clock off until asked; English; the locked levels and the flag.
// The test makes the same board and trails as the page (same seed, level and try).
import { test, expect } from '@playwright/test';
import { trailAt, BOARDS, PACE } from '../../public/js/klassiek/lichtspoor.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// Voortgang off asks once more when Groei (flag 'groei', on at localhost) holds kept days: these tests say yes
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

const open = async (page, seed, level = 'makkelijk') => {
  await page.goto(`/klassiek/lichtspoor/?niveau=${level}&nr=${seed}`);
  await expect(page.locator('.lsp-tile')).toHaveCount(BOARDS[level].tiles);
  await expect(page.locator('#goBtn')).toHaveText('Start');
};

/** The trail of the next try after `answers` (true/false per earlier try), in `mode`. */
const trail = (seed, level, answers, mode = 'vooruit') => trailAt(seed, level, mode, answers, answers.length);

/** Start (or Volgende, which shows the next trail at once; it waits 0.4 s after Klaar). */
async function go(page) {
  await page.waitForTimeout(450);
  await page.locator('#goBtn').click();
}

/** Wait for the trail to end, tap `taps` (tile indexes, a little apart: a bounce is no tap), Klaar. */
async function tapAll(page, taps) {
  await expect(page.locator('#doneBtn')).toBeVisible({ timeout: PACE.lead + 12 * 1000 + 2000 });
  for (const i of taps) await page.locator(`.lsp-tile[data-i="${i}"]`).click();
  await page.locator('#doneBtn').click();
}

/** Start or Volgende, then the taps and Klaar. */
async function play(page, taps) {
  await go(page);
  await tapAll(page, taps);
}

const wrong = (seq) => [seq[1], seq[0], ...seq.slice(2)];

test('lichtspoor: the tile sits in Onthouden and plays the free level; no clock by default', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="onthouden"] #tileLichtspoor')).toBeVisible();
  await page.locator('#tileLichtspoor').click();
  await expect(page).toHaveURL(/\/klassiek\/lichtspoor\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('.lsp-tile')).toHaveCount(9);
  await expect(page.locator('#timer')).toBeHidden();
  await expect(page.locator('#info')).toHaveText('2 vakjes · vooruit');
  await expect(page.locator('#status')).toContainText('2 vakjes lichten één voor één op');
});

test('lichtspoor: the trail lights up one tile at a time and taps wait; right grows, a miss gets a second try, two end the round', async ({ page }) => {
  const seed = 'e2els001';
  await open(page, seed);
  const s0 = trail(seed, 'makkelijk', []);
  await page.locator('#goBtn').click();
  // while the trail shows: the tiles cannot be tapped, at most one tile is lit
  await expect(page.locator('#goBtn')).toBeDisabled();
  await expect(page.locator('.lsp-tile.lit')).toHaveCount(1, { timeout: 3000 });
  await expect(page.locator(`.lsp-tile[data-i="${s0[0]}"]`)).toHaveClass(/lit/);
  await expect(page.locator('.lsp-tile').first()).toBeDisabled();
  await expect(page.locator('#doneBtn')).toBeVisible({ timeout: 6000 });
  await expect(page.locator('.lsp-tile.lit')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText('Tik de 2 vakjes na, in dezelfde volgorde.');
  for (const i of s0) await page.locator(`.lsp-tile[data-i="${i}"]`).click();
  await expect(page.locator(`.lsp-tile[data-i="${s0[0]}"]`)).toHaveText('1');
  await page.locator('#doneBtn').click();
  await expect(page.locator('#status')).toHaveText('Goed! Nu 3 vakjes.');
  await expect(page.locator('#method')).toContainText('Corsi, 1972');
  await expect(page.locator('#goBtn')).toHaveText('Volgende');
  // Volgende shows the next trail at once
  await go(page);
  await expect(page.locator('#info')).toHaveText('3 vakjes · vooruit');
  await expect(page.locator('#goBtn')).toBeDisabled();
  // a miss: the right order in numbers, a second try at the same length
  const s1 = trail(seed, 'makkelijk', [true]);
  await tapAll(page, wrong(s1));
  await expect(page.locator('#status')).toHaveText('Net niet. De nummers tonen de goede volgorde. Nog een kans met 3 vakjes.');
  for (const [k, i] of s1.entries()) await expect(page.locator(`.lsp-tile[data-i="${i}"]`)).toHaveText(String(k + 1));
  await expect(page.locator(`.lsp-tile[data-i="${s1[0]}"]`)).toHaveClass(/want/);
  await expect(page.locator(`.lsp-tile[data-i="${s1[2]}"]`)).toHaveClass(/good/);
  await go(page);
  await expect(page.locator('#info')).toHaveText('3 vakjes · vooruit · tweede kans');
  // the second miss ends the round: Uitslag, the card; the second chance is another trail
  const s2 = trail(seed, 'makkelijk', [true, false]);
  expect(s2).not.toEqual(s1);
  await tapAll(page, wrong(s2));
  await expect(page.locator('#status')).toHaveText('Net niet. De nummers tonen de goede volgorde. De ronde is klaar.');
  await expect(page.locator('#goBtn')).toHaveText('Uitslag');
  await go(page);
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#endTitle')).toHaveText('Ronde klaar');
  await expect(page.locator('#endCard')).toContainText('Langste spoor');
  await expect(page.locator('#endCard')).toContainText('2 vakjes');
  await expect(page.locator('#endCard')).toContainText('1 van 3');
  await expect(page.locator('#method')).toContainText('Kessels e.a. (2008)');
  // a reload opens the finished round on its card again
  await page.reload();
  await expect(page.locator('#endCard')).toBeVisible();
  // with the last try's taps as they were, and no line about a kept best (progress is off)
  await expect(page.locator('#endCard #bestLine')).toBeHidden();
  await page.locator('#endPeek').click();
  await expect(page.locator(`.lsp-tile[data-i="${s2[2]}"]`)).toHaveClass(/good/);
  await expect(page.locator('#method')).toBeVisible();
});

test('lichtspoor: Wis and a second tap take the last tap back; the keys tap, take back and check', async ({ page }) => {
  const seed = 'e2els002';
  await open(page, seed);
  const s0 = trail(seed, 'makkelijk', []);
  await page.locator('#goBtn').click();
  await expect(page.locator('#doneBtn')).toBeVisible({ timeout: 6000 });
  const other = [...Array(9).keys()].find((i) => !s0.includes(i));
  await page.locator(`.lsp-tile[data-i="${other}"]`).click();
  await expect(page.locator('#undoBtn')).toBeEnabled();
  await page.locator('#undoBtn').click();
  await expect(page.locator(`.lsp-tile[data-i="${other}"]`)).toHaveText('');
  // a double tap (a bounce on a phone): one tap
  await page.locator(`.lsp-tile[data-i="${other}"]`).dblclick();
  await expect(page.locator(`.lsp-tile[data-i="${other}"]`)).toHaveText('1');
  await page.waitForTimeout(350);
  await page.locator(`.lsp-tile[data-i="${other}"]`).click(); // the last tap again: taken back
  await expect(page.locator(`.lsp-tile[data-i="${other}"]`)).toHaveText('');
  // keys: 1-9 tap the tiles in reading order, Backspace takes back, Enter checks
  await page.locator('#status').click();
  await page.keyboard.press(String(other + 1));
  await page.keyboard.press('Backspace');
  for (const i of s0) await page.keyboard.press(String(i + 1));
  await expect(page.locator('#doneBtn')).toBeEnabled();
  // the last key hands the focus to Klaar: Enter checks
  await expect(page.locator('#doneBtn')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#status')).toHaveText('Goed! Nu 3 vakjes.');
});

test('lichtspoor: backwards: the last tile first; a reload keeps the round in its own order', async ({ page }) => {
  const seed = 'e2els003';
  await open(page, seed);
  await page.locator('#modes button[data-mode="achteruit"]').click();
  await expect(page.locator('#modes button[data-mode="achteruit"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#info')).toHaveText('2 vakjes · achterstevoren');
  const s0 = trail(seed, 'makkelijk', [], 'achteruit');
  // its own trails: not the ones of Vooruit on this board
  expect(s0).not.toEqual(trail(seed, 'makkelijk', []));
  // forwards is wrong in this mode
  await play(page, s0);
  await expect(page.locator('#status')).toContainText('Net niet.');
  const s1 = trail(seed, 'makkelijk', [false], 'achteruit');
  await play(page, [...s1].reverse());
  await expect(page.locator('#status')).toHaveText('Goed! Nu 3 vakjes.');
  await page.reload();
  await expect(page.locator('#info')).toHaveText('3 vakjes · achterstevoren');
  await expect(page.locator('#method')).toBeVisible();
  // forwards has a round of its own
  await page.locator('#modes button[data-mode="vooruit"]').click();
  await expect(page.locator('#info')).toHaveText('2 vakjes · vooruit');
});

test('lichtspoor: the longest trail is kept only when the player turns progress on, and forgotten when turned off', async ({ page }) => {
  const kept = () => page.evaluate(() => Object.keys(localStorage).filter((k) => /span:|tally:|kijken:voortgang/.test(k)).map((k) => `${k}=${localStorage.getItem(k)}`));
  const seed = 'e2els004';
  await open(page, seed);
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  const s0 = trail(seed, 'makkelijk', []);
  await play(page, s0);
  await page.locator('#progressBtn').click();
  const s1 = trail(seed, 'makkelijk', [true]);
  await play(page, wrong(s1));
  const s2 = trail(seed, 'makkelijk', [true, false]);
  await play(page, wrong(s2));
  await go(page);
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#status')).toHaveText('Je langste spoor op dit niveau, vooruit (dit toestel): 2.');
  // on the card itself (the line under the board hides behind it)
  await expect(page.locator('#endCard #bestLine')).toHaveText('Langste op dit toestel 2 vakjes');
  expect((await kept()).some((k) => k.startsWith('honeybomb:v1:klassiek:pref:span:lichtspoor=') && k.includes('"makkelijk:vooruit":2'))).toBe(true);
  await page.locator('#endPeek').click();
  await page.locator('#progressBtn').click();
  await expect(page.locator('#status')).toHaveText('');
  expect((await kept()).filter((k) => k.includes('span:'))).toEqual([]);
});

test('lichtspoor: English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('en')));
  await page.goto('/klassiek/lichtspoor/?niveau=makkelijk&nr=e2els005');
  await expect(page.locator('#goBtn')).toHaveText('Start');
  await expect(page.locator('#info')).toHaveText('2 tiles · forwards');
  await expect(page.locator('#modes button[data-mode="achteruit"]')).toHaveText('Backwards');
  const s0 = trail('e2els005', 'makkelijk', []);
  await play(page, s0);
  await expect(page.locator('#status')).toHaveText('Right! Now 3 tiles.');
  await expect(page.locator('#goBtn')).toHaveText('Next');
});

test('lichtspoor: without the full version Normaal and Moeilijk are locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/lichtspoor/?niveau=moeilijk&nr=e2els006');
  await expect(page.locator('.lsp-tile')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await open(page, 'e2els006');
  await expect(page.locator('#levels button[data-level="normaal"][data-locked="true"]')).toHaveCount(1);
  await expect(page.locator('#levels button[data-level="moeilijk"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), lichtspoor: false }; });
  await page.goto('/klassiek/lichtspoor/?niveau=makkelijk&nr=e2els006');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileLichtspoor')).toBeHidden();
});

test('lichtspoor: Moeilijk with the full version: sixteen tiles, from four', async ({ page }) => {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
  // the page as it is played (flag focus 'on': the switches wait in the menu), so the board has its real room
  await page.addInitScript(() => { window.__zbTestFlags = { focus: true }; });
  await open(page, 'e2els007', 'moeilijk');
  await expect(page.locator('#info')).toHaveText('4 vakjes · vooruit');
  // every tile at least 40 px wide on this screen
  const w = await page.locator('.lsp-tile').first().evaluate((e) => e.getBoundingClientRect().width);
  expect(w).toBeGreaterThanOrEqual(40);
});
