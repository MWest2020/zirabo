// Trapjes (flag 'trapjes', 'preview': on at localhost): the tile in Logica; digits, pencil marks, a broken
// sign and a digit twice shown (and hidden with "Fouten tonen" off), undo, hints; solving a puzzle to the
// end card by tapping and by keys; resume after a reload; the free 4x4 and the locked 7x7; the page sends
// the player home with the flag off. The test makes the same puzzle as the page (same generator, seed).
import { test, expect } from '@playwright/test';
import { generateTrapjes, LT } from '../../public/js/klassiek/trapjes.js';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);
test.use({ serviceWorkers: 'block' });

async function open(page, path, flags) {
  await page.addInitScript((f) => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), ...f }; }, flags ?? {});
  await page.goto(path);
  await expect(page.locator('.tr-c').first()).toBeVisible();
}

const sq = (page, i) => page.locator(`.tr-c[data-i="${i}"]`);
const key = (page, d) => page.locator(`#pad .sd-num[data-d="${d}"]`);

test('trapjes: the tile sits in Logica and plays the free 4x4', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileTrapjes')).toBeVisible();
  await page.locator('#tileTrapjes').click();
  await expect(page).toHaveURL(/\/klassiek\/trapjes\/\?niveau=4&nr=[a-z0-9]+/);
  await expect(page.locator('.tr-c')).toHaveCount(16);
  await expect(page.locator('#pad .sd-num')).toHaveCount(4);
});

test('trapjes: digits, pencil marks, a clash, a broken sign, the error switch, undo and a hint', async ({ page }) => {
  const p = generateTrapjes('e2e00001', '5');
  const n = 5;
  // a 5x5 needs the full version for a new puzzle: an archive-free way in is the stub unlock
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
  await open(page, '/klassiek/trapjes/?niveau=5&nr=e2e00001');
  await expect(page.locator('.tr-c')).toHaveCount(25);
  await expect(page.locator('.tr-c.given')).toHaveCount(p.clues.givens);
  await expect(page.locator('.tr-s')).toHaveCount(p.clues.signs);

  // two empty squares in one row: the same digit twice turns both red
  const row = Array.from({ length: n }, (_, k) => k).find((r) => Array.from({ length: n }, (_, c) => r * n + c).filter((i) => !p.givens[i]).length >= 2);
  const [a, b] = Array.from({ length: n }, (_, c) => row * n + c).filter((i) => !p.givens[i]);
  await sq(page, a).click();
  await key(page, 3).click();
  await expect(sq(page, a)).toHaveText('3');
  await sq(page, b).click();
  await key(page, 3).click();
  await expect(sq(page, a)).toHaveClass(/conflict/);
  await expect(sq(page, b)).toHaveClass(/conflict/);
  await expect(page.locator('#status')).toContainText('twee keer');
  // "Fouten tonen" off: no red; on again
  await page.locator('#errBtn').click();
  await expect(page.locator('#errBtn')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.tr-c.conflict')).toHaveCount(0);
  await page.locator('#errBtn').click();
  await expect(page.locator('.tr-c.conflict')).toHaveCount(2);
  // undo takes both back
  await page.locator('#undoBtn').click();
  await page.locator('#undoBtn').click();
  await expect(sq(page, a)).toHaveText('');
  await expect(page.locator('.tr-c.conflict')).toHaveCount(0);

  // a horizontal sign broken on purpose: the sign gets the bad colour and the line says why
  const k = p.h.findIndex((s, kk) => s && !p.givens[Math.floor(kk / (n - 1)) * n + (kk % (n - 1))] && !p.givens[Math.floor(kk / (n - 1)) * n + (kk % (n - 1)) + 1]);
  if (k >= 0) {
    const i = Math.floor(k / (n - 1)) * n + (k % (n - 1));
    const [x, y] = p.h[k] === LT ? [4, 2] : [2, 4];
    await sq(page, i).click();
    await key(page, x).click();
    await sq(page, i + 1).click();
    await key(page, y).click();
    await expect(page.locator(`.tr-s[data-h="${k}"]`)).toHaveClass(/conflict/);
    await expect(page.locator('#status')).toContainText(p.h[k] === LT ? `${x} is niet kleiner dan ${y}` : `${x} is niet groter dan ${y}`);
    await page.locator('#undoBtn').click();
    await page.locator('#undoBtn').click();
  }

  // pencil marks: N, then two digits; a placed digit in the row clears that mark
  await sq(page, a).click();
  await page.keyboard.press('n');
  await expect(page.locator('#noteBtn')).toHaveAttribute('aria-pressed', 'true');
  await key(page, 1).click();
  await key(page, 2).click();
  await expect(sq(page, a).locator('.sd-notes')).toContainText('1');
  await expect(sq(page, a).locator('.sd-notes')).toContainText('2');
  await page.locator('#noteBtn').click();
  await sq(page, b).click();
  await key(page, 1).click();
  await expect(sq(page, a).locator('.sd-notes')).not.toContainText('1');
  await page.locator('#undoBtn').click();

  // a hint on the selected empty square fills its digit
  await sq(page, b).click();
  await page.locator('#hintBtn').click();
  await expect(sq(page, b)).toHaveText(String(p.solution[b]));
  await expect(page.locator('#status')).toContainText('Hint');
  // a wrong digit: the hint takes it away first
  const c = p.givens.findIndex((d, i) => !d && i !== a && i !== b);
  await sq(page, c).click();
  await key(page, (p.solution[c] % n) + 1).click();
  await page.locator('#hintBtn').click();
  await expect(sq(page, c)).toHaveText('');
  await expect(page.locator('#status')).toContainText('hoort geen');
});

test('trapjes: solved by taps to the end card; a reload keeps it solved', async ({ page }) => {
  const p = generateTrapjes('e2e00002', '4');
  await open(page, '/klassiek/trapjes/?niveau=4&nr=e2e00002');
  for (let i = 0; i < 16; i++) {
    if (p.givens[i]) continue;
    await sq(page, i).click();
    await key(page, p.solution[i]).click();
  }
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#status')).toContainText('Opgelost in');
  await expect(page.locator('#endCard h2')).toHaveText('Opgelost');
  await page.locator('#endPeek').click();
  await expect(page.locator('#endCard')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
});

test('trapjes: the keys play (arrows, digits, Backspace); progress is kept after a reload', async ({ page }) => {
  const p = generateTrapjes('e2e00003', '4');
  await open(page, '/klassiek/trapjes/?niveau=4&nr=e2e00003');
  const first = p.givens.findIndex((d) => !d);
  await sq(page, first).click();
  await page.keyboard.press(String(p.solution[first]));
  await expect(sq(page, first)).toHaveText(String(p.solution[first]));
  await page.keyboard.press('Backspace');
  await expect(sq(page, first)).toHaveText('');
  await page.keyboard.press(String(p.solution[first]));
  // a digit above n does nothing
  await page.keyboard.press('7');
  await expect(sq(page, first)).toHaveText(String(p.solution[first]));
  // the arrows move the square
  const r = Math.floor(first / 4);
  await page.keyboard.press(r < 3 ? 'ArrowDown' : 'ArrowUp');
  await expect(sq(page, r < 3 ? first + 4 : first - 4)).toHaveClass(/sel/);
  await page.reload();
  await expect(sq(page, first)).toHaveText(String(p.solution[first]));
});

test('trapjes: without the full version 7x7 is locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/trapjes/?niveau=7&nr=e2e00004');
  await expect(page.locator('.tr-c')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await page.goto('/klassiek/trapjes/?niveau=4&nr=e2e00004');
  await expect(page.locator('#levels button[data-level="7"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), trapjes: false }; });
  await page.goto('/klassiek/trapjes/?niveau=4&nr=e2e00004');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileTrapjes')).toBeHidden();
});
