// Dammen (flag 'dammen', 'preview'; Mark, 22 Dec 2026): the page plays against the computer with the
// international rules. A move by tapping, the computer's answer from its worker, compulsory capture with the
// lit men, a multi-capture tapped jump by jump, undo, the game kept on the device, the 8×8 board, the end card,
// the locked levels. Positions are laid in through the kept game (the page's own save).
import { test, expect } from '@playwright/test';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const KEY = (level, seed) => `honeybomb:v1:klassiek:p:dammen:${level}:x-${seed}`;
const URL = (level, seed) => `/klassiek/dammen/?niveau=${level}&nr=${seed}`;

/** A board from rows of text ('w' your man, 'b' the computer's, 'W'/'B' kings, '.' empty). */
function boardOf(rows) {
  const map = { w: 1, b: 2, W: 3, B: 4 };
  return rows.flatMap((r) => [...r.replace(/\s/g, '')].map((ch) => map[ch] ?? 0));
}

/** Lays a position in as the kept game of `seed` (your move), before the page starts. */
async function lay(page, seed, bord, rows, extra = {}) {
  const board = boardOf(rows);
  // once per tab: a reload must find the page's own save, not this position again
  await page.addInitScript(([k, v]) => {
    if (sessionStorage.getItem('laid')) return;
    sessionStorage.setItem('laid', '1');
    localStorage.setItem(k, v);
  }, [KEY('makkelijk', seed), JSON.stringify({ bord, g: { board, turn: 1, quiet: 0 }, plies: 0, yourMoves: 0, hints: 0, ms: 0, ...extra })]);
}

const sq = (n, r, c) => `#board [data-i="${r * n + c}"]`;

test.describe('Dammen', () => {
  test.use({ serviceWorkers: 'block' });

  test('a new game on 10×10: twenty men each; a tap picks a man, a tap moves it; the computer answers from its worker', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL('makkelijk', 'e2eone'));
    await expect(page.locator('#board .dm-man')).toHaveCount(40);
    await expect(page.locator('#board .dm-man.dm-light')).toHaveCount(20);
    await expect(page.locator('#yourTurn')).toBeVisible();
    await expect(page.locator('#boards [data-board="10"]')).toHaveAttribute('aria-pressed', 'true');
    // your man on (6,1) to (5,0)
    await page.locator(sq(10, 6, 1)).click();
    await expect(page.locator(`${sq(10, 6, 1)} .dm-man.picked`)).toBeVisible();
    await expect(page.locator('#board .dm-sq.target')).toHaveCount(2);
    await page.locator(sq(10, 5, 0)).click();
    await expect(page.locator(`${sq(10, 5, 0)} .dm-man.dm-light`)).toBeVisible();
    await expect(page.locator(`${sq(10, 6, 1)} .dm-man`)).toHaveCount(0);
    // the computer: thinking, then one of its men has moved and it is your move again
    await expect(page.locator('#yourTurn')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#thinking')).toBeHidden();
    await expect(page.locator('#board .dm-sq.last')).toHaveCount(2);
    const darkTop = await page.locator('#board .dm-man.dm-dark').evaluateAll((els) => els.map((e) => Number(e.parentElement.dataset.i)));
    expect(darkTop.some((i) => Math.floor(i / 10) === 4), 'a dark man stepped forward').toBe(true);
    expect(errors).toEqual([]);
  });

  test('compulsory capture: the man that must take is lit, another man cannot move, and the capture takes the man', async ({ page }) => {
    await lay(page, 'e2etake', '10', [
      '. . . . . . . . . .',
      'b . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . b . . . . .',
      '. . . w . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . w . .',
      '. . . . . . . . . .',
    ]);
    await page.goto(URL('makkelijk', 'e2etake'));
    await expect(page.locator(`${sq(10, 6, 3)} .dm-man.must`)).toBeVisible();
    await expect(page.locator('#status')).toContainText('Slaan is verplicht');
    await page.locator(sq(10, 8, 7)).click();
    await expect(page.locator(`${sq(10, 8, 7)} .dm-man.picked`)).toHaveCount(0);
    await expect(page.locator('#status')).toContainText('oplichtende');
    await page.locator(sq(10, 6, 3)).click();
    await expect(page.locator(sq(10, 4, 5))).toHaveClass(/target/);
    await page.locator(sq(10, 4, 5)).click();
    await expect(page.locator(`${sq(10, 5, 4)} .dm-man`)).toHaveCount(0);
    await expect(page.locator('#themCount')).toHaveText('1 schijf');
  });

  test('majority capture tapped jump by jump: only the longest ways are offered, the taken men fade, an unambiguous rest completes itself', async ({ page }) => {
    // (9,2) must take two: over (8,3) to (7,4), then over (6,5) to (5,6) or over (6,3) to (5,2);
    // over (8,1) to (7,0) would take only one and is not offered
    await lay(page, 'e2emulti', '10', [
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . b . b . . . .',
      '. . . . . . . . . .',
      '. b . b . . . . . .',
      '. . w . . . . . . .',
    ]);
    await page.goto(URL('makkelijk', 'e2emulti'));
    await page.locator(sq(10, 9, 2)).click();
    await expect(page.locator('#board .dm-sq.target')).toHaveCount(1);
    await expect(page.locator(sq(10, 7, 4))).toHaveClass(/target/);
    await page.locator(sq(10, 7, 4)).click();
    await expect(page.locator(`${sq(10, 8, 3)} .dm-man.taken`)).toBeVisible();
    await expect(page.locator(sq(10, 7, 4))).toHaveClass(/step/);
    await expect(page.locator('#board .dm-sq.target')).toHaveCount(2);
    await page.locator(sq(10, 5, 6)).click();
    await expect(page.locator(`${sq(10, 5, 6)} .dm-man.dm-light`)).toBeVisible();
    await expect(page.locator('#themCount')).toHaveText('2 schijven');
  });

  test('a multi-capture with one way left plays itself after the first tap', async ({ page }) => {
    await lay(page, 'e2eone2', '10', [
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . . . . . .',
      '. . . . . b . . . .',
      '. . . . . . . . . .',
      '. b . b . . . . . .',
      '. . w . . . . . . .',
    ]);
    await page.goto(URL('makkelijk', 'e2eone2'));
    await page.locator(sq(10, 9, 2)).click();
    await page.locator(sq(10, 7, 4)).click();
    await expect(page.locator(`${sq(10, 5, 6)} .dm-man.dm-light`)).toBeVisible();
    await expect(page.locator('#themCount')).toHaveText('1 schijf');
  });

  test('a capture that takes the last man wins: the end card says so', async ({ page }) => {
    await lay(page, 'e2ewin', '8', [
      '. . . . . . . .',
      '. . . . . . . .',
      '. . . . . . . .',
      '. . . . . . . .',
      '. . . b . . . .',
      '. . w . . . . .',
      '. . . . . . . .',
      '. . . . . . . .',
    ]);
    await page.goto(URL('makkelijk', 'e2ewin'));
    await expect(page.locator('#board .dm-sq')).toHaveCount(64);
    await page.locator(sq(8, 5, 2)).click();
    await page.locator(sq(8, 3, 4)).click();
    const card = page.locator('#endCard');
    await expect(card).toBeVisible();
    await expect(card.locator('h2')).toHaveText('Gewonnen');
    await expect(card.locator('#endNew')).toHaveText('Nieuw spel');
    await expect(page.locator('#tools')).toBeHidden();
    // kept as finished: a reload shows the finished game, no move possible
    await page.reload();
    await expect(page.locator('#app[data-done="won"]')).toBeAttached();
  });

  test('undo takes back your move and the answer; the game is kept on the device and goes on after a reload', async ({ page }) => {
    await page.goto(URL('makkelijk', 'e2ekeep'));
    await expect(page.locator('#undoBtn')).toBeDisabled();
    await page.locator(sq(10, 6, 3)).click();
    await page.locator(sq(10, 5, 4)).click();
    await expect(page.locator('#yourTurn')).toBeVisible({ timeout: 10_000 });
    const after = await page.locator('#board .dm-man').evaluateAll((els) => els.map((e) => `${e.parentElement.dataset.i}${e.className}`).join());
    await page.reload();
    await expect(page.locator('#board .dm-man')).toHaveCount(40);
    expect(await page.locator('#board .dm-man').evaluateAll((els) => els.map((e) => `${e.parentElement.dataset.i}${e.className}`).join())).toBe(after);
    await page.locator('#undoBtn').click();
    await expect(page.locator(`${sq(10, 6, 3)} .dm-man.dm-light`)).toBeVisible();
    await expect(page.locator(`${sq(10, 5, 4)} .dm-man`)).toHaveCount(0);
    await expect(page.locator('#undoBtn')).toBeDisabled();
  });

  test('the 8×8 board: twelve men each; the hint shows a move; resigning takes two taps', async ({ page }) => {
    await page.goto(URL('makkelijk', 'e2esmall'));
    await page.locator('#boards [data-board="8"]').click();
    await expect(page.locator('#board .dm-man')).toHaveCount(24);
    await expect(page.locator('#boards [data-board="8"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#hintBtn').click();
    await expect(page.locator('#board .dm-sq.hint')).toHaveCount(2);
    await expect(page.locator('#status')).toContainText('Hint:');
    await page.locator('#resignBtn').click();
    await expect(page.locator('#endCard')).toHaveCount(0);
    await page.locator('#resignBtn').click();
    await expect(page.locator('#endCard h2')).toHaveText('Verloren');
    await expect(page.locator('#endCard')).toContainText('Hints');
  });

  test('Normaal and Sterk belong to the full version; Makkelijk is free on both boards', async ({ page }) => {
    await page.goto(URL('makkelijk', 'e2elock'));
    await expect(page.locator('#levels [data-level="makkelijk"]')).not.toHaveAttribute('data-locked', 'true');
    await expect(page.locator('#levels [data-level="normaal"]')).toHaveAttribute('data-locked', 'true');
    await expect(page.locator('#levels [data-level="sterk"]')).toHaveAttribute('data-locked', 'true');
    await page.goto(URL('sterk', 'e2elock'));
    await expect(page.locator('.kl-locked')).toBeVisible();
  });
});
