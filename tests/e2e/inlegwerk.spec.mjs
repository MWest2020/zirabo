// Inlegwerk (flag 'inlegwerk', 'preview': on at localhost): the tile in Klassiekers; a puzzle solved by dragging and by keys
// alone; taps (pick, turn, lay, take back); a place that does not fit; undo and a reload; both hints; the locked levels;
// the flag off. The solution comes from the generator with the same seed.
import { test, expect } from '@playwright/test';
import { generate, centre, boxOf, cellsOf, TURNS, FRAME, same } from '../../public/js/klassiek/inlegwerk.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
const errors = [];
test.beforeEach(({ page }) => { errors.length = 0; page.on('pageerror', (e) => errors.push(String(e))); });
test.afterEach(() => expect(errors).toEqual([]));

const open = async (page, seed, level = 'makkelijk') => {
  await page.goto(`/klassiek/inlegwerk/?niveau=${level}&nr=${seed}`);
  const pz = generate(seed, level);
  await expect(page.locator('.iw-piece')).toHaveCount(pz.left.length);
  await expect(page.locator('#table')).toHaveAttribute('data-tray', /under|beside/);
  await page.evaluate(() => document.fonts.ready);
  return pz;
};
const piece = (page, i) => page.locator(`.iw-piece[data-i="${i}"]`);
const goal = (pz, i) => pz.solution.find((p) => p.i === i);
/** A point of the board on the screen, from cell widths. */
async function onBoard(page, pz, { x, y }) {
  const b = await page.locator('#board').boundingBox();
  const all = boxOf(pz.board.cells);
  const u = b.width / (all.w + 2 * FRAME);
  return { x: b.x + (x - all.x + FRAME) * u, y: b.y + (y - all.y + FRAME) * u };
}
/** The middle of an element once it lies still (the page settles after its fonts; a piece slides in .16s). */
const middle = async (loc) => {
  let b = await loc.boundingBox();
  for (let k = 0; k < 40; k++) {
    await loc.page().waitForTimeout(60);
    const was = b;
    b = await loc.boundingBox();
    if (Math.abs(b.x - was.x) < 0.5 && Math.abs(b.y - was.y) < 0.5) break;
  }
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const cellSpot = (page, pz, c) => onBoard(page, pz, centre(c));
const settled = (page) => page.waitForTimeout(220); // a piece slides to its place in .16s
/** Piece i picked and turned by taps until it lies as in the solution. */
async function turnTo(page, pz, i) {
  const now = pz.turns[pz.left.indexOf(i)];
  const n = TURNS[i].length;
  const { x, y } = await middle(piece(page, i));
  await page.mouse.click(x, y);
  await expect(piece(page, i)).toHaveAttribute('aria-pressed', 'true');
  for (let k = 0; k < (goal(pz, i).t - now + n) % n; k++) await page.mouse.click(x, y);
}
async function dragHome(page, pz, i) {
  await settled(page);
  const from = await middle(piece(page, i));
  const box = boxOf(cellsOf(goal(pz, i)));
  const to = await onBoard(page, pz, { x: box.cx, y: box.cy });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 3 });
  await page.mouse.move(to.x + 6, to.y - 5, { steps: 3 }); // not exact: it snaps
  await expect(page.locator('#shade')).toHaveAttribute('data-kind', 'land');
  await page.mouse.up();
}
const laid = (page) => page.locator('.iw-piece.iw-laid');

test('inlegwerk: the tile sits in Klassiekers; a puzzle solved by dragging, to the end card; a reload shows it full', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="klassiekers"] #tileInlegwerk')).toBeVisible();
  await page.locator('#tileInlegwerk').click();
  await expect(page).toHaveURL(/\/klassiek\/inlegwerk\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  const pz = await open(page, 'e2eiw001');
  await expect(page.locator('#timer')).toBeHidden();
  await expect(page.locator('.iw-given')).toHaveCount(pz.given.length);
  for (const [n, i] of pz.left.entries()) {
    await turnTo(page, pz, i);
    await dragHome(page, pz, i);
    await expect(laid(page)).toHaveCount(n + 1);
  }
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#endCard .z-end-line')).toHaveText([`Stukken ${pz.left.length}`, 'Hints 0']);
  await expect(page.locator('#status')).toHaveText('Opgelost: het bord is vol.');
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(laid(page)).toHaveCount(pz.left.length);
  await expect(page.locator('#endCard')).toHaveCount(0);
});

test('inlegwerk: solved with the keys alone', async ({ page }) => {
  const pz = await open(page, 'e2eiw002');
  await expect(page.locator('.iw-piece[tabindex="0"]')).toHaveCount(1);
  await piece(page, pz.left[0]).focus();
  for (const i of pz.left) {
    // the arrows walk to the piece, Enter picks it, R turns it
    await expect(piece(page, i)).toBeFocused();
    await page.keyboard.press('Enter');
    const g = goal(pz, i);
    const n = TURNS[i].length;
    for (let k = 0; k < (g.t - pz.turns[pz.left.indexOf(i)] + n) % n; k++) await page.keyboard.press('r');
    const at = async () => { const [, t, q, r] = (await page.locator('#shade').getAttribute('data-at')).split(',').map(Number); return { i, t, q, r }; };
    for (let k = 0; k < 30; k++) {
      const p = await at();
      if (same(p, g)) break;
      const dx = (g.q + g.r / 2) - (p.q + p.r / 2);
      await page.keyboard.press(p.r !== g.r ? (g.r > p.r ? 'ArrowDown' : 'ArrowUp') : dx > 0 ? 'ArrowRight' : 'ArrowLeft');
    }
    expect(await at()).toEqual({ i, t: g.t, q: g.q, r: g.r });
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('#endCard')).toBeVisible();
});

test('inlegwerk: tap, turn and lay; a place that does not fit; a laid piece taken back; undo and a reload', async ({ page }) => {
  const pz = await open(page, 'e2eiw003');
  const i = pz.left.find((x) => TURNS[x].length === 6) ?? pz.left[0];
  await turnTo(page, pz, i);
  // on a piece that lies fast it does not fit
  const fast = await cellSpot(page, pz, cellsOf(pz.given[0])[0]);
  await page.mouse.click(fast.x, fast.y);
  await expect(page.locator('#status')).toHaveText('Daar past dit stuk zo niet. Draai het, of kies een andere plek.');
  await dragHome(page, pz, i);
  await expect(laid(page)).toHaveCount(1);
  await expect(piece(page, i)).toHaveAttribute('aria-label', /op het bord: rij \d, plek \d/);
  await page.reload();
  await expect(laid(page)).toHaveCount(1);
  // a tap takes it back, picked; a tap on a cell lays it over that cell
  const cell = await cellSpot(page, pz, cellsOf(goal(pz, i))[0]);
  await page.mouse.click(cell.x, cell.y);
  await expect(laid(page)).toHaveCount(0);
  await expect(piece(page, i)).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.click(cell.x, cell.y);
  await expect(laid(page)).toHaveCount(1);
  await page.locator('#undoBtn').click();
  await expect(laid(page)).toHaveCount(0);
});

test('inlegwerk: R turns a piece while the mouse carries it; let go beside the board it is back in the tray', async ({ page }) => {
  const pz = await open(page, 'e2eiw006');
  const i = pz.left.find((x) => TURNS[x].length === 6) ?? pz.left.find((x) => TURNS[x].length > 2);
  const box = boxOf(cellsOf(goal(pz, i)));
  const from = await middle(piece(page, i));
  const to = await onBoard(page, pz, { x: box.cx, y: box.cy });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  const n = TURNS[i].length;
  for (let k = 0; k < (goal(pz, i).t - pz.turns[pz.left.indexOf(i)] + n) % n; k++) await page.keyboard.press('r');
  await page.mouse.move(to.x + 3, to.y + 3);
  const { t, q, r } = goal(pz, i);
  await expect(page.locator('#shade')).toHaveAttribute('data-at', [i, t, q, r].join());
  await page.mouse.up();
  await expect(laid(page)).toHaveCount(1);
  await settled(page);
  await page.mouse.move(to.x, to.y);
  const on = await cellSpot(page, pz, cellsOf(goal(pz, i))[0]);
  await page.mouse.move(on.x, on.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y, { steps: 4 });
  await page.mouse.up();
  await expect(laid(page)).toHaveCount(0);
});

test('inlegwerk: the hint shows where a piece goes and points out a wrong one; hints solve the puzzle', async ({ page }) => {
  const pz = await open(page, 'e2eiw004');
  await page.locator('#hintBtn').click();
  await expect(page.locator('#shade')).toHaveAttribute('data-kind', 'hint');
  const i = Number((await page.locator('#shade').getAttribute('data-at')).split(',')[0]);
  await expect(page.locator('#status')).toHaveText('Hint: dit stuk hoort op de gestippelde plek.');
  // a tap on the dashed place lays it
  const c = await cellSpot(page, pz, cellsOf(goal(pz, i))[0]);
  await page.mouse.click(c.x, c.y);
  await expect(laid(page)).toHaveCount(1);
  // another piece laid wrong, with the keys
  const j = pz.left.find((x) => x !== i);
  await piece(page, j).focus();
  await page.keyboard.press('Enter');
  let wrong = false;
  for (const k of ['', 'r', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'r', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'r', 'ArrowLeft', 'ArrowLeft', 'r', 'ArrowUp']) {
    if (k) await page.keyboard.press(k);
    const [, t, q, r] = (await page.locator('#shade').getAttribute('data-at')).split(',').map(Number);
    if ((await page.locator('#shade').getAttribute('data-kind')) === 'land' && !same({ i: j, t, q, r }, goal(pz, j))) { wrong = true; break; }
  }
  expect(wrong).toBe(true);
  await page.keyboard.press('Enter');
  await expect(laid(page)).toHaveCount(2);
  await page.locator('#hintBtn').click();
  await expect(piece(page, j)).toHaveClass(/iw-wrong/);
  await expect(page.locator('#status')).toHaveText('Hint: dit stuk ligt niet goed. Haal het van het bord.');
  await expect(piece(page, j)).toBeFocused();
  await page.keyboard.press('Delete');
  await expect(laid(page)).toHaveCount(1);
  for (let n = 1; n < pz.left.length; n++) {
    await page.locator('#hintBtn').click();
    await page.keyboard.press('Enter');
    await expect(laid(page)).toHaveCount(n + 1);
  }
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#endCard .z-end-line').nth(1)).toHaveText(`Hints ${pz.left.length + 1}`);
});

test('inlegwerk: Normaal and Moeilijk belong to the full version; flag off: no tile, and the page goes home', async ({ page }) => {
  await open(page, 'e2eiw005');
  await expect(page.locator('[data-level="normaal"]')).toHaveAttribute('data-locked', 'true');
  await expect(page.locator('[data-level="moeilijk"]')).toHaveAttribute('data-locked', 'true');
  await page.addInitScript(() => { window.__zbTestFlags = { inlegwerk: false }; });
  await page.goto('/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileInlegwerk')).toBeHidden();
  await page.goto('/klassiek/inlegwerk/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
