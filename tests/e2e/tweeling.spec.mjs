// Verdubbel (id and flag 'tweeling', 'on'; called Tweeling until 18 Dec 2026): the tile in Klassiekers plays at once; the
// arrow keys (desktop) and a swipe (touch) slide the tiles; undo takes one move back; a board without
// a move shows the calm end card and the best score stays after a reload; 5×5 is locked without the
// full version; with the flag off the page goes home.
import { test, expect } from '@playwright/test';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const START = new Date('2026-12-20T09:00:00+01:00');
test.use({ serviceWorkers: 'block' });

async function open(page, path, { flags, board } = {}) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  if (board) await page.addInitScript((b) => { window.__zbTweelingBoard = b; }, board);
  await page.goto(path);
}

const cell = (page, i) => page.locator(`.tw-cell[data-i="${i}"]`);
const pair = (nr) => ({ nr, cells: [2, 2, ...new Array(14).fill(0)] });

test('tweeling: the tile sits in Klassiekers and plays a 4×4 game at once', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('[data-section="klassiekers"] .z-section-title')).toHaveText('Klassiekers');
  await expect(page.locator('[data-section="klassiekers"] #tileTweeling')).toBeVisible();
  await expect(page.locator('#tileTweeling')).toContainText('Verdubbel');
  await page.locator('#tileTweeling').click();
  await expect(page).toHaveURL(/\/klassiek\/tweeling\/\?niveau=4&nr=[a-z0-9]+$/);
  await expect(page.locator('.tw-cell')).toHaveCount(16);
  await expect(page.locator('.tw-cell.tw-t')).toHaveCount(2);
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveText(/4×4/);
  // an endless game: no archive, no puzzle of the day
  await expect(page.locator('#archive')).toHaveCount(0);
  await expect(page.locator('#dailyPuzzle')).toHaveCount(0);
  await expect(page.locator('#newPuzzle')).toBeVisible();
});

test('tweeling: the arrow keys slide, two 2s become a 4; undo takes one move back, once', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'keyboard on desktop');
  await open(page, '/klassiek/tweeling/?niveau=4&nr=keys1234', { board: pair('keys1234') });
  await expect(cell(page, 0)).toHaveText('2');
  await expect(page.locator('#undoBtn')).toBeDisabled();
  await page.keyboard.press('ArrowLeft');
  await expect(cell(page, 0)).toHaveText('4');
  await expect(cell(page, 0)).toHaveClass(/tw2/);
  await expect(page.locator('#score')).toHaveText('4');
  await expect(page.locator('#best')).toHaveText('4');
  await expect(page.locator('.tw-cell.tw-t')).toHaveCount(2); // the 4 and one new tile
  const after = await page.locator('.tw-cell').allTextContents();
  await page.locator('#undoBtn').click();
  await expect(cell(page, 0)).toHaveText('2');
  await expect(cell(page, 1)).toHaveText('2');
  await expect(page.locator('#score')).toHaveText('0');
  await expect(page.locator('#undoBtn')).toBeDisabled(); // one step back only
  // the same move again brings the same new tile (undo never re-rolls it)
  await page.keyboard.press('a');
  await expect(page.locator('.tw-cell')).toHaveText(after);
  await expect(page.locator('#undoBtn')).toBeEnabled();
  // a move that changes nothing says so and adds nothing
  await page.keyboard.press('ArrowLeft'); // the new tile goes left too (if it was not there already)
  await expect(page.locator('#undoBtn')).toBeEnabled();
  const before = await page.locator('.tw-cell').allTextContents();
  const score = await page.locator('#score').textContent();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#status')).toContainText('schuift niets');
  await expect(page.locator('.tw-cell')).toHaveText(before);
  // the game is kept: a reload shows the same board
  await page.reload();
  await expect(page.locator('.tw-cell')).toHaveText(before);
  await expect(page.locator('#score')).toHaveText(score);
});

test('tweeling: a swipe on the board slides the tiles', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'touch only');
  await open(page, '/klassiek/tweeling/?niveau=4&nr=swipe123', { board: pair('swipe123') });
  await expect(cell(page, 0)).toHaveText('2');
  const box = await page.locator('#grid').boundingBox();
  const y = box.y + box.height / 2;
  const swipe = async (x0, x1) => {
    const ev = { pointerType: 'touch', isPrimary: true, pointerId: 7, bubbles: true };
    await page.locator('#grid').dispatchEvent('pointerdown', { ...ev, clientX: x0, clientY: y });
    await page.locator('#grid').dispatchEvent('pointerup', { ...ev, clientX: x1, clientY: y });
  };
  // a short touch is no swipe
  await swipe(box.x + box.width / 2, box.x + box.width / 2 - 8);
  await expect(page.locator('#score')).toHaveText('0');
  await swipe(box.x + box.width * 0.8, box.x + box.width * 0.2);
  await expect(cell(page, 0)).toHaveText('4');
  await expect(page.locator('#score')).toHaveText('4');
  // the board does not scroll the page under a finger
  expect(await page.locator('#grid').evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
});

test('tweeling: a board without a move shows the calm end card at once', async ({ page }) => {
  const dead = { nr: 'dead1234', cells: [2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 16], score: 120 };
  await open(page, '/klassiek/tweeling/?niveau=4&nr=dead1234', { board: dead });
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('Geen zet meer');
  await expect(page.locator('#endScore')).toHaveText('120');
  await expect(page.locator('#endBig')).toHaveText('16');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  // the best is never below the score on the board
  await expect(page.locator('#endBest')).toHaveText('120');
  // after the end the arrows are the page's again
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#status')).not.toContainText('schuift niets');
});

test('tweeling: the last move ends the game; undo once more; the best stays; Nieuw spel starts over', async ({ page }) => {
  // after "left" the only hole is top right, between a 16 and a 32: whatever lands there, no move is left
  const last = { nr: 'last1234', cells: [0, 4, 8, 16, 2, 4, 2, 32, 4, 2, 4, 2, 2, 4, 2, 4], score: 60 };
  await open(page, '/klassiek/tweeling/?niveau=4&nr=last1234', { board: last });
  const card = page.locator('#endCard');
  await expect(card).toBeHidden();
  await page.keyboard.press('ArrowLeft');
  await expect(card).toBeVisible();
  await expect(page.locator('#status')).toHaveText('Geen zet meer.');
  await expect(page.locator('#endScore')).toHaveText('60');
  await expect(page.locator('#endBest')).toHaveText('60');
  await expect(page.locator('#endBig')).toHaveText('32');
  await expect(page.locator('#endNew')).toBeFocused();
  // undo after the end: the card goes, the board is as before the last move
  await page.locator('#undoBtn').click();
  await expect(card).toBeHidden();
  await expect(page.locator('.tw-cell').first()).toHaveText('');
  await page.keyboard.press('ArrowLeft');
  await expect(card).toBeVisible();
  // kept on the device: a reload shows the end card and the best
  await page.reload();
  await expect(card).toBeVisible();
  await expect(page.locator('#best')).toHaveText('60');
  await page.locator('#endNew').click();
  await expect(page).toHaveURL(/niveau=4&nr=[a-z0-9]+$/);
  await expect(page).not.toHaveURL(/nr=last1234/);
  await expect(page.locator('.tw-cell.tw-t')).toHaveCount(2);
  await expect(page.locator('#best')).toHaveText('60');
  await expect(page.locator('#score')).toHaveText('0');
});

test('tweeling: 5×5 belongs to the full version; with the flag off the page goes home', async ({ page }) => {
  await open(page, '/klassiek/tweeling/?niveau=5&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
  await page.goto('/klassiek/tweeling/?niveau=4&nr=abcd1234');
  await expect(page.locator('.tw-cell')).toHaveCount(16);
  await expect(page.locator('#levels button[data-level="5"]')).toHaveAttribute('data-locked', 'true');
  await page.goto('/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => { window.__zbTestFlags = { tweeling: false }; });
  await page.addInitScript(() => { window.__zbTestFlags = { tweeling: false }; });
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileTweeling')).toBeHidden();
  await page.goto('/klassiek/tweeling/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
