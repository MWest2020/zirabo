// Mahjong (page and flag 'tegelberg', 'preview': on at localhost): the tile in Klassiekers; a pile played to the end card
// by taps (the deal's own order, made here with the same seed); a held tile and two unequal tiles explained; undo
// and a reload keep the game; the hint; a stuck Normaal pile and Schud; the keys; the clock off until asked; progress
// only with Voortgang; the locked levels; English.
import { test, expect } from '@playwright/test';
import { deal, freePairs } from '../../public/js/klassiek/tegelberg.js';
import { makeRng } from '../../public/js/klassiek/rng.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// Voortgang off asks once more when Groei (flag 'groei', on at localhost) holds kept days: these tests say yes
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

/** The full version, the preview way (as in focus.spec.mjs). */
async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

const open = async (page, seed, level = 'makkelijk') => {
  await page.goto(`/klassiek/tegelberg/?niveau=${level}&nr=${seed}`);
  await expect(page.locator('.tb-tile')).toHaveCount(deal(seed, level).places.length);
};
const tile = (page, i) => page.locator(`.tb-tile[data-i="${i}"]`);
/** A tap where the tile shows (a touch project taps, a desktop clicks). */
const press = async (page, i) => {
  const t = tile(page, i);
  if (page.context()._options?.hasTouch || (page.viewportSize()?.width ?? 1000) < 600) await t.tap();
  else await t.click();
};

test('tegelberg: the tile sits in Klassiekers and plays an easy pile', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="klassiekers"] #tileTegelberg')).toBeVisible();
  await page.locator('#tileTegelberg').click();
  await expect(page).toHaveURL(/\/klassiek\/tegelberg\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('.tb-tile').first()).toBeVisible();
  await expect(page.locator('#timer')).toBeHidden();
  await expect(page.locator('#board')).toHaveAttribute('data-layout', /^(heuvel|brug|bloem)$/);
  await expect(page.locator('#meta')).toHaveText('');
  // one free tile in the Tab order (the arrows walk on), each visible tile says what it is and where; a tile with
  // another on it is out of a screen reader's way
  expect(await page.locator('.tb-tile.tb-free').count()).toBeGreaterThan(3);
  await expect(page.locator('.tb-tile[tabindex="0"]')).toHaveCount(1);
  await expect(page.locator('.tb-tile[tabindex="0"]')).toHaveClass(/tb-free/);
  await expect(page.locator('.tb-tile.tb-free').first()).toHaveAttribute('aria-label', /, vrij, rij \d+, kolom \d+(, laag \d+)?$/);
  await expect(page.locator('.tb-tile.tb-blocked:not([aria-hidden])').first()).toHaveAttribute('aria-label', /, ligt vast, rij \d+, kolom \d+(, laag \d+)?$/);
  expect(await page.locator('.tb-tile[aria-hidden="true"]').count()).toBeGreaterThan(0);
});

test('tegelberg: a whole pile played by taps to the end card; nothing kept without Voortgang', async ({ page }) => {
  const seed = 'e2etb001';
  const d = deal(seed, 'makkelijk');
  await open(page, seed);
  for (const [a, b] of d.order) {
    await press(page, a);
    await press(page, b);
  }
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#endTitle')).toHaveText('Opgelost');
  await expect(page.locator('#endCard .z-end-line')).toHaveText([`Paren ${d.places.length / 2}`, 'Hints 0', 'Geschud 0']);
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#status')).toHaveText('Opgelost: de berg is leeg.');
  expect(await page.evaluate(() => localStorage.getItem('honeybomb:v1:klassiek:pref:tally:tegelberg'))).toBeNull();
  // a reload shows it solved, without a second card
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#endCard')).toHaveCount(0);
});

test('tegelberg: a held tile and two unequal tiles are explained; undo and a reload keep the game', async ({ page }) => {
  const seed = 'e2etb002';
  const d = deal(seed, 'makkelijk');
  await open(page, seed);
  const held = await page.locator('.tb-tile.tb-blocked').first().getAttribute('data-i');
  await page.locator(`.tb-tile[data-i="${held}"]`).dispatchEvent('click');
  await expect(page.locator('#status')).toHaveText(/^Die steen ligt nog vast/);
  // two free tiles of different faces: the second becomes the pick
  const free = (await page.locator('.tb-tile.tb-free').evaluateAll((els) => els.map((e) => Number(e.dataset.i))));
  const x = free[0];
  const y = free.find((i) => d.faces[i] !== d.faces[x]);
  await press(page, x);
  await expect(tile(page, x)).toHaveAttribute('aria-pressed', 'true');
  await press(page, y);
  await expect(tile(page, y)).toHaveAttribute('aria-pressed', 'true');
  await expect(tile(page, x)).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#status')).toHaveText(/^Die twee zijn niet gelijk/);
  // a pair goes; undo puts it back; a reload keeps the move
  const [a, b] = d.order[0];
  await press(page, a);
  await press(page, b);
  await expect(tile(page, a)).toBeHidden();
  await expect(page.locator('#left strong')).toHaveText(String(d.places.length - 2));
  await page.locator('#undoBtn').click();
  await expect(tile(page, a)).toBeVisible();
  await expect(page.locator('#left strong')).toHaveText(String(d.places.length));
  await press(page, a);
  await press(page, b);
  await page.reload();
  await expect(tile(page, a)).toBeHidden();
  await expect(tile(page, b)).toBeHidden();
  await expect(page.locator('#undoBtn')).toBeEnabled();
});

test('tegelberg: the hint marks a free equal pair', async ({ page }) => {
  const seed = 'e2etb003';
  const d = deal(seed, 'makkelijk');
  await open(page, seed);
  await page.locator('#hintBtn').click();
  await expect(page.locator('.tb-tile.tb-hint')).toHaveCount(2);
  const [p, q] = await page.locator('.tb-tile.tb-hint').evaluateAll((els) => els.map((e) => Number(e.dataset.i)));
  expect(d.faces[p]).toBe(d.faces[q]);
  await expect(page.locator(`.tb-tile[data-i="${p}"]`)).toHaveClass(/tb-free/);
  await expect(page.locator('#status')).toHaveText(/^Hint: twee keer /);
  // asked again, the same pair, not counted twice
  await page.locator('#hintBtn').click();
  await expect(page.locator('.tb-tile.tb-hint')).toHaveCount(2);
  await press(page, p);
  await press(page, q);
  await expect(page.locator('.tb-tile.tb-hint')).toHaveCount(0);
  const saved = await page.evaluate(() => Object.entries(localStorage).find(([k]) => k.includes(':tegelberg:'))?.[1]);
  expect(JSON.parse(saved).hints).toBe(1);
});

test('tegelberg: Normaal belongs to the full version; with it, a pile that runs dry is shuffled solvable again', async ({ page }) => {
  await page.goto('/klassiek/tegelberg/?niveau=makkelijk&nr=e2etb004');
  await expect(page.locator('#levels [data-level="normaal"]')).toHaveAttribute('data-locked', 'true');
  await fullVersion(page);
  // a game that gets stuck: random play here, then the same taps on the page
  let seed = null; let moves = null;
  for (let s = 0; s < 300; s++) {
    const d = deal(`e2estuck${s}`, 'normaal');
    const rng = makeRng(`e2e${s}`);
    const on = d.places.map(() => true);
    const ms = [];
    for (;;) {
      const ps = freePairs(on, d.faces, d.geo);
      if (!ps.length) break;
      const [a, b] = rng.pick(ps);
      on[a] = false; on[b] = false; ms.push([a, b]);
    }
    if (on.some(Boolean) && (!moves || ms.length < moves.length)) { seed = `e2estuck${s}`; moves = ms; }
  }
  expect(seed).not.toBeNull();
  await open(page, seed, 'normaal');
  for (const [a, b] of moves) { await press(page, a); await press(page, b); }
  await expect(page.locator('#status')).toHaveText('Geen vrij paar meer. Schud de stenen, of maak een zet ongedaan.');
  await expect(page.locator('#shuffleBtn')).toHaveClass(/kl-primary/);
  await page.locator('#shuffleBtn').click();
  await expect(page.locator('#status')).toHaveText(/geschud: zo kan de berg weer leeg\.$|^Geschud: zo kan de berg weer leeg\.$/);
  await expect(page.locator('#shuffleBtn')).not.toHaveClass(/kl-primary/);
  // a hint finds a pair at once
  await page.locator('#hintBtn').click();
  await expect(page.locator('.tb-tile.tb-hint')).toHaveCount(2);
});

test('tegelberg: the keys walk over the free tiles, Enter picks', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keys on a desktop');
  await open(page, 'e2etb005');
  await page.locator('.tb-tile.tb-free').first().focus();
  const first = await page.evaluate(() => document.activeElement.dataset.i);
  await page.keyboard.press('ArrowRight');
  const second = await page.evaluate(() => document.activeElement.dataset.i);
  expect(second).not.toBe(first);
  await expect(page.locator(`.tb-tile[data-i="${second}"]`)).toHaveClass(/tb-free/);
  await page.keyboard.press('Enter');
  await expect(page.locator(`.tb-tile[data-i="${second}"]`)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator(`.tb-tile[data-i="${second}"]`)).toHaveAttribute('aria-pressed', 'false');
});

test('tegelberg: the clock only when asked; Voortgang keeps a tally on this device', async ({ page }) => {
  const seed = 'e2etb006';
  const d = deal(seed, 'makkelijk');
  await open(page, seed);
  await expect(page.locator('#timer')).toBeHidden();
  await page.locator('#clockBtn').click();
  await expect(page.locator('#timer')).toBeVisible();
  await page.locator('#progressBtn').click();
  for (const [a, b] of d.order) { await press(page, a); await press(page, b); }
  await expect(page.locator('#endCard .z-end-line')).toHaveCount(4);
  await expect(page.locator('#endCard .z-end-line').last()).toContainText('Tijd');
  await expect(page.locator('#status')).toHaveText('Opgelost: de berg is leeg. Op dit niveau: 1 opgelost, 1 zonder hint of schudden.');
  // turned off, the tally is forgotten
  await page.locator('#progressBtn').click();
  expect(await page.evaluate(() => localStorage.getItem('honeybomb:v1:klassiek:pref:tally:tegelberg'))).toBeNull();
});

test('tegelberg: in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('en')));
  await open(page, 'e2etb007');
  await expect(page.locator('h1')).toHaveText('Mahjong');
  await expect(page.locator('#left')).toHaveAttribute('aria-label', /^\d+ tiles$/);
  await expect(page.locator('.tb-tile.tb-free').first()).toHaveAttribute('aria-label', /, free, row \d+, column \d+(, layer \d+)?$/);
});
