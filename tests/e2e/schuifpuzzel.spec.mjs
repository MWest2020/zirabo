// Schuifpuzzel (flag 'schuifpuzzel', 'preview': on at localhost): the tile in Klassiekers plays a 3×3 at
// once; a tap slides a tile (or a line of them) into the empty place, a drag too, the arrows too; the move
// counter and undo; a tile out of line says so; solved: the end card; the picture or the numbers, kept;
// the whole picture; progress survives a reload; 4×4 and 5×5 belong to the full version; flag off goes home.
import { test, expect } from '@playwright/test';
import { generateSchuif } from '../../public/js/klassiek/schuifpuzzel.js';
import { picturesFromDisk } from './pictures.mjs';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const START = new Date('2026-12-20T09:00:00+01:00');
test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => picturesFromDisk(context));

/** Opens a page; `board`: a 3×3 position kept for the puzzle `nr=` (as if played before). */
async function open(page, path, { flags, board, mode } = {}) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  const seed = new URL(path, 'http://x').searchParams.get('nr');
  const level = new URL(path, 'http://x').searchParams.get('niveau');
  await page.addInitScript(({ board, seed, level, mode }) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    if (board) localStorage.setItem(`honeybomb:v1:klassiek:p:schuifpuzzel:${level}:x-${seed}`, JSON.stringify({ tiles: board, moves: 0, ms: 0 }));
    if (mode) localStorage.setItem('honeybomb:v1:klassiek:pref:schuifpuzzel:mode', JSON.stringify(mode));
  }, { board, seed, level, mode });
  await page.goto(path);
}

const tile = (page, t) => page.locator(`.sp-tile[data-t="${t}"]`);
const seedOf = (url) => new URL(url).searchParams.get('nr');
/** The board as the page shows it: tile numbers by place, from where each tile stands. */
async function shown(page, n) {
  const board = await page.locator('#board').boundingBox();
  const out = Array(n * n).fill(0);
  for (let t = 1; t < n * n; t++) {
    const r = await tile(page, t).boundingBox();
    const col = Math.floor(((r.x + r.width / 2 - board.x) / board.width) * n);
    const row = Math.floor(((r.y + r.height / 2 - board.y) / board.height) * n);
    out[row * n + col] = t;
  }
  return out;
}
const settle = (page) => page.waitForTimeout(220); // a slide glides in 0.14 s

test('schuifpuzzel: the tile in Klassiekers plays a 3×3 picture puzzle, solvable, the tiles where the puzzle says', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('[data-section="klassiekers"] #tileSchuifpuzzel')).toBeVisible();
  await page.locator('#tileSchuifpuzzel').click();
  await expect(page).toHaveURL(/\/klassiek\/schuifpuzzel\/\?niveau=3&nr=[a-z0-9]+$/);
  const pz = generateSchuif(seedOf(page.url()), '3');
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(8);
  await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
  await expect(page.locator('#app')).toHaveAttribute('data-picture', pz.picture.id);
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'plaat');
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveText(/3×3/);
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  await settle(page);
  expect(await shown(page, 3)).toEqual(pz.tiles);
  await expect(page.locator('#archive')).toHaveCount(0);
});

test('schuifpuzzel: a tap slides a tile, a tile further along takes the ones between; undo; out of line says so; solved: the end card', async ({ page }) => {
  // 1 2 3 / 4 5 6 / _ 7 8
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=tap12345', { board: [1, 2, 3, 4, 5, 6, 0, 7, 8] });
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(8);
  await settle(page);
  expect(await shown(page, 3)).toEqual([1, 2, 3, 4, 5, 6, 0, 7, 8]);
  // a tile not in line with the gap
  await tile(page, 2).click();
  await expect(page.locator('#status')).toHaveText('Die tegel staat niet in lijn met het lege vakje.');
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  // the 4 above the gap slides down
  await tile(page, 4).click();
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await settle(page);
  expect(await shown(page, 3)).toEqual([1, 2, 3, 0, 5, 6, 4, 7, 8]);
  await expect(page.locator('#status')).toHaveText('');
  // undo puts it back
  await page.locator('#undoBtn').click();
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  await settle(page);
  expect(await shown(page, 3)).toEqual([1, 2, 3, 4, 5, 6, 0, 7, 8]);
  await expect(page.locator('#undoBtn')).toBeDisabled();
  // the 8 at the far end takes the 7 with it: two moves, solved
  await tile(page, 8).click();
  await expect(page.locator('#moves')).toHaveText('2 zetten');
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card.locator('#endTitle')).toHaveText('Opgelost');
  await expect(card).toContainText('Zetten');
  await expect(card).toContainText('2');
  await expect(card).toBeFocused();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  // the last part fills the gap
  await expect(page.locator('.sp-last')).toBeVisible();
  const panel = await page.locator('.kl-panel').boundingBox();
  const c = await card.boundingBox();
  expect(c.x).toBeGreaterThanOrEqual(panel.x - 1);
  expect(c.x + c.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
  await card.locator('#endPeek').click();
  await expect(card).toHaveCount(0);
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/niveau=3&nr=[a-z0-9]+$/);
  await expect(page.locator('#moves')).toHaveText('0 zetten');
});

test('schuifpuzzel: a drag slides a tile; a short drag puts it back', async ({ page }) => {
  // 1 2 3 / 4 _ 5 / 7 8 6
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=drag1234', { board: [1, 2, 3, 4, 0, 5, 7, 8, 6] });
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(8);
  await settle(page);
  const a = await tile(page, 5).boundingBox();
  const from = { x: a.x + a.width / 2, y: a.y + a.height / 2 };
  // a little to the left: back
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 10, from.y, { steps: 3 });
  await page.mouse.up();
  await settle(page);
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  expect(await shown(page, 3)).toEqual([1, 2, 3, 4, 0, 5, 7, 8, 6]);
  // all the way: slid
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - a.width / 2, from.y, { steps: 4 });
  await page.mouse.move(from.x - a.width, from.y, { steps: 4 });
  await page.mouse.up();
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await settle(page);
  expect(await shown(page, 3)).toEqual([1, 2, 3, 4, 5, 0, 7, 8, 6]);
});

test('schuifpuzzel: the arrows slide, Enter on a tile slides it; progress survives a reload', async ({ page }) => {
  // 1 2 3 / 4 _ 5 / 7 8 6
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=keys1234', { board: [1, 2, 3, 4, 0, 5, 7, 8, 6] });
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(8);
  await page.keyboard.press('ArrowLeft'); // the 5 goes left
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await page.keyboard.press('ArrowRight'); // and back
  await expect(page.locator('#moves')).toHaveText('2 zetten');
  await page.keyboard.press('ArrowUp'); // the 8 goes up
  await settle(page);
  expect(await shown(page, 3)).toEqual([1, 2, 3, 4, 8, 5, 7, 0, 6]);
  await page.keyboard.press('Control+z');
  await expect(page.locator('#moves')).toHaveText('2 zetten');
  // a tile that can move takes the focus by Tab; Enter slides it
  await tile(page, 5).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#moves')).toHaveText('3 zetten');
  await settle(page);
  expect(await shown(page, 3)).toEqual([1, 2, 3, 4, 5, 0, 7, 8, 6]);
  // the 6 below: up, solved? (1 2 3 / 4 5 6 / 7 8 _)
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#endCard')).toBeVisible();
  await page.waitForTimeout(100);
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#moves')).toHaveText('4 zetten');
});

test('schuifpuzzel: numbers instead of the picture, kept on the device; the whole picture on request', async ({ page }) => {
  await open(page, '/klassiek/schuifpuzzel/?niveau=4&nr=look1234', { flags: {} });
  // 4×4 needs the full version: without it the locked page
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
  await page.goto('/klassiek/schuifpuzzel/?niveau=3&nr=look1234');
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(8);
  await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
  await expect(tile(page, 5).locator('.sp-num')).toBeHidden();
  await page.locator('#peekBtn').click();
  await expect(page.locator('#peek')).toBeVisible();
  await page.locator('#peekBtn').click();
  await expect(page.locator('#peek')).toBeHidden();
  await page.locator('#modeBtn').click();
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'cijfers');
  await expect(page.locator('#modeBtn')).toHaveAttribute('aria-pressed', 'true');
  await expect(tile(page, 5).locator('.sp-num')).toHaveText('5');
  await expect(tile(page, 5).locator('.sp-num')).toBeVisible();
  await expect(page.locator('#peekBtn')).toBeHidden();
  await page.reload();
  await expect(page.locator('#board')).toHaveAttribute('data-mode', 'cijfers');
  await expect(tile(page, 7).locator('.sp-num')).toBeVisible();
});

test('schuifpuzzel: 4×4 and 5×5 belong to the full version; with it a 5×5 plays', async ({ page }) => {
  await open(page, '/klassiek/schuifpuzzel/?niveau=3&nr=lock1234');
  await expect(page.locator('#levels button[data-level="4"]')).toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#levels button[data-level="5"]')).toHaveAttribute('data-locked', 'true');
  await page.locator('#levels button[data-level="5"]').click();
  await expect(page.locator('#unlockDialog')).toContainText('Volledige versie');
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
  await page.goto('/klassiek/schuifpuzzel/?niveau=5&nr=groot123');
  await expect(page.locator('.sp-tile:not(.sp-last)')).toHaveCount(24);
  await settle(page);
  expect(await shown(page, 5)).toEqual(generateSchuif('groot123', '5').tiles);
});

test('schuifpuzzel: with the flag off the tile is gone and the page goes home', async ({ page }) => {
  await open(page, '/puzzels/', { flags: { schuifpuzzel: false } });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileSchuifpuzzel')).toBeHidden();
  await page.goto('/klassiek/schuifpuzzel/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
