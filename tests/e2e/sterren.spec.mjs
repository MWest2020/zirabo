// Sterren (flag 'sterren', 'preview': on at localhost): the tile in Logica, a clash, a hint, undo,
// solving the puzzle of the day by tapping; the page sends the player home with the flag off.
import { test, expect } from '@playwright/test';
import { generateSterren } from '../../public/js/klassiek/sterren.js';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const START = new Date('2026-12-20T09:00:00+01:00');
const DATE = '2026-12-20';
test.use({ serviceWorkers: 'block' });

async function open(page, path, flags) {
  await page.clock.install({ time: START });
  // the puzzle of the day is the live behaviour: flag kiss off (KISS step 2 has none; kiss.spec.mjs covers it)
  await page.addInitScript((f) => { window.__zbTestFlags = { kiss: false, ...f }; }, flags ?? {});
  await page.goto(path);
}

const sq = (page, i) => page.locator(`.st-cell[data-i="${i}"]`);

test('sterren: the tile sits in Logica; a clash shows, a hint and undo work; the puzzle of the day is solved', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileSterren')).toBeVisible();
  await page.locator('#dailySterren').click();
  await expect(page).toHaveURL(/\/klassiek\/sterren\/$/);
  const p = generateSterren(DATE, '8');
  const n = 8;
  await expect(page.locator('.st-cell')).toHaveCount(n * n);
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveText(/8×8/);

  // two touching stars clash (red, with a ring), undo takes the second back
  const a = 0 * n + p.solution[0];
  const b = 1 * n + (p.solution[0] === 0 ? 1 : p.solution[0] - 1);
  await sq(page, a).click();
  await expect(sq(page, a)).toHaveClass(/cross/);
  await sq(page, a).click();
  await expect(sq(page, a)).toHaveText('★');
  // the squares that star rules out get a dot (Hulpkruisjes)
  await expect(sq(page, 7 * n + p.solution[0])).toHaveClass(/auto/);
  await sq(page, b).click();
  await sq(page, b).click();
  await expect(sq(page, b)).toHaveClass(/conflict/);
  await expect(page.locator('#status')).toContainText('in de weg');
  await page.locator('#undoBtn').click();
  await page.locator('#undoBtn').click();
  await expect(sq(page, b)).not.toHaveClass(/star|cross/);

  // a hint places a star from the solution
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toContainText('Hint');

  // Hulpkruisjes off: no dots; on again
  await page.locator('#autoBtn').click();
  await expect(page.locator('#autoBtn')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.st-cell.auto')).toHaveCount(0);
  await page.locator('#autoBtn').click();
  // Leeg empties the board, undo brings it back
  const before = await page.locator('.st-cell.star').count();
  await page.locator('#clearBtn').click();
  await expect(page.locator('.st-cell.star')).toHaveCount(0);
  await expect(page.locator('#clearBtn')).toBeDisabled();
  await page.locator('#undoBtn').click();
  await expect(page.locator('.st-cell.star')).toHaveCount(before);

  // place the remaining stars from the solution but one; the last by a hint
  for (let r = 0; r < n - 1; r++) {
    const i = r * n + p.solution[r];
    if (await sq(page, i).evaluate((el) => el.classList.contains('star'))) continue;
    while (!(await sq(page, i).evaluate((el) => el.classList.contains('star')))) await sq(page, i).click();
  }
  // the remaining square may hold a cross from a hint: hints clear it first, then place the star
  for (let k = 0; k < 3 && !(await page.locator('#app').getAttribute('data-done')); k++) await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toContainText('Opgelost in');
  await expect(page.locator('#status')).toContainText(/\d hints?\)/);
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await page.reload();
  await expect(page.locator('#status')).toContainText('Opgelost in');
  await expect(page.locator('#levels button[aria-pressed="true"]')).toContainText('✓');
});

test('sterren: the keyboard moves and places; a new puzzle is free at 6×6, locked at 10×10', async ({ page }) => {
  await open(page, '/klassiek/sterren/?niveau=6');
  await expect(page.locator('.st-cell')).toHaveCount(36);
  await sq(page, 0).click();
  await expect(sq(page, 0)).toHaveClass(/cross/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('s');
  await expect(sq(page, 1)).toHaveText('★');
  await page.keyboard.press('Backspace');
  await expect(sq(page, 1)).toHaveText(/^[·]?$/);
  await page.keyboard.press(' ');
  await expect(sq(page, 1)).toHaveClass(/cross/);
  await page.keyboard.press('Control+z');
  await expect(sq(page, 1)).not.toHaveClass(/cross/);
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/niveau=6&nr=/);
  await expect(page.locator('.st-cell')).toHaveCount(36);
  await page.goto('/klassiek/sterren/?niveau=10&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
});

test('sterren: the keys play without a square in focus, and after a tool button', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'keyboard test on desktop engines');
  await open(page, '/klassiek/sterren/?niveau=6&nr=abcd1234');
  await expect(page.locator('.st-cell')).toHaveCount(36);
  // nothing in focus (a fresh page, or a click on a square in Safari): the arrows and S still play
  await page.keyboard.press('ArrowRight');
  await expect(sq(page, 1)).toHaveClass(/\bsel\b/);
  await page.keyboard.press('s');
  await expect(sq(page, 1)).toHaveText('★');
  // after a tap on a tool that stays enabled (Hulpkruisjes) X and the arrows play on, space stays
  // the tool's own
  await page.locator('#autoBtn').click();
  await expect(page.locator('#autoBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#autoBtn').focus(); // WebKit does not focus a clicked button
  await page.keyboard.press('x');
  await expect(sq(page, 1)).toHaveClass(/cross/);
  await page.keyboard.press(' ');
  await expect(page.locator('#autoBtn')).toHaveAttribute('aria-pressed', 'true');
  await expect(sq(page, 1)).toHaveClass(/cross/);
  await page.keyboard.press('ArrowDown');
  await expect(sq(page, 7)).toHaveClass(/\bsel\b/);
});

test('sterren: the tile plays a new board at once, free at 6×6', async ({ page }) => {
  await open(page, '/puzzels/');
  await page.locator('#tileSterren').click();
  await expect(page).toHaveURL(/\/klassiek\/sterren\/\?niveau=6&nr=[a-z0-9]+/);
  await expect(page.locator('.st-cell')).toHaveCount(36);
  await expect(page.locator('#meta')).toContainText('Nieuwe puzzel');
});

test('sterren: with the flag off the tile is gone and the page goes home', async ({ page }) => {
  await open(page, '/puzzels/', { sterren: false });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileSterren')).toBeHidden();
  await page.goto('/klassiek/sterren/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
