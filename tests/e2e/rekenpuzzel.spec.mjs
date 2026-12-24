// Rekenpuzzel (flag 'rekenpuzzel', 'preview': on at localhost): the tile in Logica; digits, a digit twice in
// a run and a run past its sum shown (and hidden with "Fouten tonen" off), the sum helper (on by default at
// 6 x 6, row and column by a second tap), pencil marks, undo, hints; solved to the end card by taps and by
// keys; resume; the grid's shape on a phone (40 px squares at 360 wide) and on a laptop; the locked 10 x 10
// and the flag off. The test makes the same puzzle as the page (same generator, seed and shape).
import { test, expect } from '@playwright/test';
import { generateRekenpuzzel, shapeFor, combos } from '../../public/js/klassiek/rekenpuzzel.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });

async function open(page, path) {
  await page.goto(path);
  await expect(page.locator('.rk-c').first()).toBeVisible();
}

async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

/** The puzzle the page makes for this seed and level at the page's window size. */
const puzzleFor = (page, seed, level) => {
  const vp = page.viewportSize();
  return generateRekenpuzzel(seed, level, shapeFor(level, vp));
};
const sq = (page, i) => page.locator(`.rk-c[data-i="${i}"]`);
const key = (page, d) => page.locator(`#pad .sd-num[data-d="${d}"]`);

test('rekenpuzzel: the tile sits in Logica and plays the free 6 x 6', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileRekenpuzzel')).toBeVisible();
  await page.locator('#tileRekenpuzzel').click();
  await expect(page).toHaveURL(/\/klassiek\/rekenpuzzel\/\?niveau=6&nr=[a-z0-9]+/);
  await expect(page.locator('.rk-c, .rk-k')).toHaveCount(49);
  await expect(page.locator('#pad .sd-num')).toHaveCount(9);
});

test('rekenpuzzel: digits, a clash, a sum broken, the error switch, the helper, pencil marks, undo and a hint', async ({ page }) => {
  const p = puzzleFor(page, 'e2e00001', '6');
  await open(page, '/klassiek/rekenpuzzel/?niveau=6&nr=e2e00001');
  await expect(page.locator('.rk-c')).toHaveCount(p.white.filter(Boolean).length);
  // every sum is on the board
  await expect(page.locator('.rk-k span[data-run]')).toHaveCount(p.runs.length);

  // the helper (on at 6 x 6): the run across of the chosen square, a second tap: the run down
  const a = p.runs.find((r) => r.dir === 'a').cells[0];
  // first another square (the page starts with one chosen: a tap on that one turns the helper to the column)
  const other = p.white.findIndex((wh, i) => wh && p.runA[i] !== p.runA[a] && p.runD[i] !== p.runD[a]);
  await sq(page, other).click();
  await sq(page, a).click();
  const ra = p.runs[p.runA[a]];
  await expect(page.locator('#helper')).toBeVisible();
  await expect(page.locator('#helper .rk-sum')).toHaveText(String(ra.sum));
  await expect(page.locator('#helper .rk-combo').first()).toHaveText(combos(ra.cells.length, ra.sum)[0].join('+'));
  await expect(page.locator(`.rk-k span[data-run="${p.runA[a]}"]`)).toHaveClass(/on/);
  await sq(page, a).click();
  await expect(page.locator('#helper .rk-sum')).toHaveText(String(p.runs[p.runD[a]].sum));
  await page.locator('#helpBtn').click();
  await expect(page.locator('#helper')).toBeHidden();
  await expect(page.locator('#status')).toContainText('Nog');
  await page.locator('#helpBtn').click();

  // the same digit twice in a run: both red, and the line says so
  const [x, y] = ra.cells;
  await sq(page, x).click();
  await key(page, 1).click();
  await sq(page, y).click();
  await key(page, 1).click();
  await expect(sq(page, x)).toHaveClass(/conflict/);
  await expect(sq(page, y)).toHaveClass(/conflict/);
  await expect(page.locator('#status')).toContainText('twee keer');
  await page.locator('#errBtn').click();
  await expect(page.locator('.rk-c.conflict')).toHaveCount(0);
  await page.locator('#errBtn').click();
  await page.locator('#undoBtn').click();
  await page.locator('#undoBtn').click();
  await expect(sq(page, x)).toHaveText('');

  // a run past its sum: the sum on a red plate
  const small = p.runs.findIndex((r) => r.sum < 9);
  if (small >= 0) {
    const c = p.runs[small].cells[0];
    await sq(page, c).click();
    await key(page, 9).click();
    await expect(page.locator(`.rk-k span[data-run="${small}"]`)).toHaveClass(/bad/);
    await expect(page.locator('#status')).toContainText(/meer dan|niet|twee keer/);
    await page.locator('#undoBtn').click();
  }

  // pencil marks: N, two digits; a placed digit in the run clears that mark
  await sq(page, x).click();
  await page.keyboard.press('n');
  await key(page, 2).click();
  await key(page, 3).click();
  await expect(sq(page, x).locator('.sd-notes')).toContainText('2');
  await page.locator('#noteBtn').click();
  await sq(page, y).click();
  await key(page, 2).click();
  await expect(sq(page, x).locator('.sd-notes')).not.toContainText('2');
  await page.locator('#undoBtn').click();

  // a hint on the chosen empty square; a wrong digit goes first
  await sq(page, y).click();
  await page.locator('#hintBtn').click();
  await expect(sq(page, y)).toHaveText(String(p.solution[y]));
  await expect(page.locator('#status')).toContainText('Hint');
  await sq(page, x).click();
  await page.locator('#eraseBtn').click(); // its pencil marks out first
  await key(page, (p.solution[x] % 9) + 1).click();
  await page.locator('#hintBtn').click();
  await expect(sq(page, x)).toHaveText('');
  await expect(page.locator('#status')).toContainText('hoort geen');
});

test('rekenpuzzel: solved by taps to the end card; a reload keeps it solved', async ({ page }) => {
  const p = puzzleFor(page, 'e2e00002', '6');
  await open(page, '/klassiek/rekenpuzzel/?niveau=6&nr=e2e00002');
  for (let i = 0; i < p.white.length; i++) {
    if (!p.white[i]) continue;
    await sq(page, i).click();
    await key(page, p.solution[i]).click();
  }
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#endCard h2')).toHaveText('Opgelost');
  await page.locator('#endPeek').click();
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
});

test('rekenpuzzel: the keys play; progress and the grid are kept after a reload', async ({ page }) => {
  const p = puzzleFor(page, 'e2e00003', '6');
  await open(page, '/klassiek/rekenpuzzel/?niveau=6&nr=e2e00003');
  const first = p.white.indexOf(true);
  await sq(page, first).click();
  await page.keyboard.press(String(p.solution[first]));
  await expect(sq(page, first)).toHaveText(String(p.solution[first]));
  await page.keyboard.press('Backspace');
  await expect(sq(page, first)).toHaveText('');
  await page.keyboard.press(String(p.solution[first]));
  await page.keyboard.press('ArrowRight');
  await expect(sq(page, first + 1)).toHaveClass(/sel/);
  await page.reload();
  await expect(sq(page, first)).toHaveText(String(p.solution[first]));
});

test('rekenpuzzel: a phone gets at most seven across, 40 px squares or more', async ({ page }) => {
  await fullVersion(page);
  // as cortibo.nl shows the games since 22 Dec 2026: the focus layout (the switch and the bar in the menu)
  await page.addInitScript(() => { window.__zbTestFlags = { focus: true }; });
  await page.setViewportSize({ width: 360, height: 780 });
  for (const level of ['8', '10']) {
    await open(page, `/klassiek/rekenpuzzel/?niveau=${level}&nr=e2e0000${level}`);
    const box = await page.locator('.rk-c').first().boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(39.9);
    await expect(page.locator('#grid')).toHaveAttribute('data-shape', level === '8' ? '9x7' : '11x7');
    const over = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    expect(over).toBeLessThanOrEqual(1);
  }
});

test('rekenpuzzel: without the full version 10 x 10 is locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/rekenpuzzel/?niveau=10&nr=e2e00004');
  await expect(page.locator('.rk-c')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await page.goto('/klassiek/rekenpuzzel/?niveau=6&nr=e2e00004');
  await expect(page.locator('#levels button[data-level="10"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), rekenpuzzel: false }; });
  await page.goto('/klassiek/rekenpuzzel/?niveau=6&nr=e2e00004');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileRekenpuzzel')).toBeHidden();
});
