// Kiezels (flag 'kiezels', 'preview': on at localhost): Cortibo's calm falling-pebbles game, groups of
// four pebbles in a tray of 11 by 18. The clock is Playwright's (page.clock), so every row falls when
// the test says so; a localhost-only hook (window.__kzTest) sets a board and a group for the clears
// and the end.
import { test, expect } from '@playwright/test';
import { withoutFocus } from './flags.mjs';

// the page without the focus layout (flag 'focus' forced off for this spec; tests/e2e/flags.mjs)
withoutFocus(test);

test.use({ serviceWorkers: 'block' });
const START = new Date('2026-12-20T09:00:00+01:00');
const W = 11;
const H = 18;

async function open(page, path, { flags } = {}) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  await page.goto(path);
}

const state = (page) => page.evaluate(() => window.__kzTest.state());
async function ready(page) {
  await expect(page.locator('#tray .kz-cell')).toHaveCount(W * H);
  await page.waitForFunction(() => !!window.__kzTest);
}

test('the tile in Klassiekers plays at once; keys move, turn and drop; a row falls per tick at the calm pace', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('[data-section="klassiekers"] .z-section-title')).toHaveText('Klassiekers');
  await expect(page.locator('[data-section="klassiekers"] #tileKiezels')).toBeVisible();
  await expect(page.locator('#tileKiezels .z-daily')).toHaveCount(0);
  await page.locator('#tileKiezels').click();
  await expect(page).toHaveURL(/\/klassiek\/kiezels\/\?niveau=rustig&nr=[a-z0-9]+$/);
  await ready(page);
  await expect(page.locator('#levels button[data-level="rustig"]')).toHaveAttribute('aria-pressed', 'true');
  // no archive for an endless game
  await expect(page.locator('#archive')).toHaveCount(0);
  await expect(page.locator('#tray .kz-cell.live')).not.toHaveCount(0);
  const s0 = await state(page);
  await page.clock.runFor(1000);
  expect((await state(page)).piece.r).toBe(s0.piece.r + 1);
  await page.keyboard.press('ArrowLeft');
  expect((await state(page)).piece.c).toBe(s0.piece.c - 1);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  expect((await state(page)).piece.c).toBe(s0.piece.c + 1);
  await page.keyboard.press('ArrowDown');
  expect((await state(page)).piece.r).toBe(s0.piece.r + 2);
  // turning: arrow up or X a quarter clockwise, Z the other way; four turns are a full turn
  expect(s0.piece.rot).toBe(0);
  await expect(page.locator('#tray .kz-cell.live')).toHaveCount(4);
  await page.keyboard.press('ArrowUp');
  expect((await state(page)).piece.rot).toBe(1);
  await page.keyboard.press('x');
  await page.keyboard.press('X');
  expect((await state(page)).piece.rot).toBe(3);
  await page.keyboard.press('z');
  expect((await state(page)).piece.rot).toBe(2);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  expect((await state(page)).piece.rot).toBe(0);
  await expect(page.locator('#tray .kz-cell.live')).toHaveCount(4);
  await page.keyboard.press('Space');
  const s1 = await state(page);
  expect(s1.i).toBe(1);
  expect(s1.score).toBe(1);
  expect(s1.board.filter(Boolean).length).toBeGreaterThan(0);
  await expect(page.locator('#score')).toHaveText('1');
  // the pace never speeds up: still one row per second
  const r1 = s1.piece.r;
  await page.clock.runFor(1000);
  expect((await state(page)).piece.r).toBe(r1 + 1);
});

test('full rows clear calmly, the rows above move down whole, more rows count more; the next group of four is shown', async ({ page }) => {
  await open(page, '/klassiek/kiezels/?niveau=rustig&nr=rij12345');
  await ready(page);
  // the preview: a box of 4 by 2 with four pebbles in it
  await expect(page.locator('#next .kz-cell')).toHaveCount(8);
  await expect(page.locator('#next .kz-cell[class*=" p"]')).toHaveCount(4);
  await expect(page.locator('#next')).toHaveAttribute('aria-label', /^Hierna: vier kiezels, /);
  // a straight four upright into a well one row deep: one row
  await page.evaluate((w) => {
    window.__kzTest.setBoard(['5..........', '1234567123.']);
    window.__kzTest.setPiece('i', 1, 0, w - 3);
  }, W);
  await page.keyboard.press('Space');
  // the row fades out first, then goes
  await expect(page.locator('#tray .kz-cell.gone')).toHaveCount(W);
  await page.clock.runFor(300);
  await expect(page.locator('#tray .kz-cell.gone')).toHaveCount(0);
  let s = await state(page);
  expect(s.rows).toBe(1);
  expect(s.score).toBe(11);
  // what stood above moved down one row as a whole: the lone pebble and the rest of the straight four
  expect(s.board[(H - 1) * W]).toBe(5);
  expect(s.board.filter(Boolean).length).toBe(4);
  await expect(page.locator('#status')).toContainText('Een rij weg: +11.');
  // four rows at once
  await page.evaluate((w) => {
    window.__kzTest.setBoard(Array.from({ length: 4 }, () => '7654321765.'));
    window.__kzTest.setPiece('i', 1, 0, w - 3);
  }, W);
  await page.keyboard.press('Space');
  await page.clock.runFor(300);
  s = await state(page);
  expect(s.rows).toBe(5);
  expect(s.score).toBe(11 + 101);
  expect(s.board.filter(Boolean).length).toBe(0);
  await expect(page.locator('#status')).toContainText('4 rijen tegelijk weg: +101.');
  // every pebble carries its colour's mark as well
  await page.evaluate(() => window.__kzTest.setBoard(['1234567....']));
  for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    const mark = await page.locator(`#tray .kz-cell.p${n}`).first().evaluate((el) => getComputedStyle(el, '::after').content);
    expect(mark).not.toBe('none');
  }
});

test('the game holds while the how-to card is open and on P; the pause button too', async ({ page }) => {
  await open(page, '/klassiek/kiezels/?niveau=rustig&nr=pauze123');
  await ready(page);
  const r0 = (await state(page)).piece.r;
  await page.locator('#howBtn').click();
  await expect(page.locator('#howDialog')).toBeVisible();
  await page.clock.runFor(4000);
  expect((await state(page)).piece.r).toBe(r0);
  await page.keyboard.press('Escape');
  await expect(page.locator('#howDialog')).toBeHidden();
  await expect.poll(async () => (await state(page)).running).toBe(true);
  await page.clock.runFor(1000);
  expect((await state(page)).piece.r).toBe(r0 + 1);
  await page.keyboard.press('p');
  await expect(page.locator('#status')).toContainText('Pauze');
  await page.clock.runFor(4000);
  expect((await state(page)).piece.r).toBe(r0 + 1);
  await page.keyboard.press('ArrowLeft');
  expect((await state(page)).piece.r).toBe(r0 + 1);
  await page.keyboard.press('P');
  await page.clock.runFor(1000);
  expect((await state(page)).piece.r).toBe(r0 + 2);
  await page.locator('#pauseBtn').click();
  await expect(page.locator('#pauseBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.clock.runFor(3000);
  expect((await state(page)).piece.r).toBe(r0 + 2);
  // the page goes to the background: the game holds and keeps its place
  await page.locator('#pauseBtn').click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.runFor(3000);
  expect((await state(page)).piece.r).toBe(r0 + 2);
});

test('a full tray ends calmly; the best score stays after a reload', async ({ page }) => {
  await open(page, '/klassiek/kiezels/?niveau=rustig&nr=einde123');
  await ready(page);
  // pebbles up to the top in the middle; a square still fits in the top left corner, then nothing does
  const fill = () => page.evaluate((h) => {
    window.__kzTest.setBoard(Array.from({ length: h }, (_, k) => (k < 2 ? '..3333333..' : k % 2 ? '1.1.1.1.1.1' : '.2.2.2.2.2.')));
    window.__kzTest.setPiece('o', 0, 0, 0);
  }, H);
  await fill();
  await page.keyboard.press('Space');
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endTitle')).toHaveText('Het bakje is vol');
  await expect(page.locator('#endScore')).toHaveText(/^\d+$/);
  await expect(page.locator('#endRows')).toHaveText('0');
  await expect(page.locator('#endNote')).toHaveText('Je eerste score op dit tempo.');
  await expect(page.locator('#tools')).toBeHidden();
  await expect(page.locator('#newPuzzle')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Nieuw spel' })).toHaveCount(1);
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await page.reload();
  await ready(page);
  await expect(page.locator('#end')).toBeHidden();
  expect((await state(page)).i).toBe(0);
  // a lower score: the best is shown
  await page.evaluate(() => localStorage.setItem('honeybomb:v1:klassiek:pref:kiezels:best:rustig', '500'));
  await fill();
  await page.keyboard.press('Space');
  await expect(page.locator('#endBest')).toHaveText('500');
  await page.locator('#againBtn').click();
  await expect(page).toHaveURL(/\?niveau=rustig&nr=[a-z0-9]+$/);
  await expect(page).not.toHaveURL(/einde123/);
});

test('a game in progress is kept on the device and picked up again', async ({ page }) => {
  await open(page, '/klassiek/kiezels/?niveau=rustig&nr=bewaar12');
  await ready(page);
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  const before = await state(page);
  await page.reload();
  await ready(page);
  const after = await state(page);
  expect(after.i).toBe(before.i);
  expect(after.board).toEqual(before.board);
  expect(after.board.length).toBe(W * H);
  await expect(page.locator('#status')).toContainText('Verder waar je was.');
  // a save of the old format (8 by 14, groups of one to three) is not picked up: a fresh game
  // (written from another page of the site: the game page keeps its own game when it closes)
  const url = page.url();
  await page.goto('/config.json');
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      if (k.includes(':p:kiezels:')) {
        localStorage.setItem(k, JSON.stringify({ seed: JSON.parse(localStorage.getItem(k)).seed, board: new Array(8 * 14).fill(1), i: 5, score: 50, rows: 3, piece: { cells: [[0, 0]], r: 0, c: 3 } }));
      }
    }
  });
  await page.goto(url);
  await ready(page);
  const fresh = await state(page);
  expect(fresh.i).toBe(0);
  expect(fresh.score).toBe(0);
  expect(fresh.board.filter(Boolean).length).toBe(0);
  await expect(page.locator('#status')).toContainText('Laat de kiezels vallen.');
});

test('touch: a tap turns, a drag moves column by column, a slow drag down moves row by row, a quick swipe down drops; the buttons work', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'touch only');
  await open(page, '/klassiek/kiezels/?niveau=rustig&nr=tik12345');
  await ready(page);
  // a straight four in the middle, flat
  await page.evaluate(() => window.__kzTest.setPiece('i', 0, 3, 3));
  const tray = page.locator('#tray');
  const box = await tray.boundingBox();
  const cw = box.width / W;
  const ch = box.height / H;
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const fire = (type, x, y) => tray.dispatchEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true });
  await fire('pointerdown', at.x, at.y);
  await fire('pointerup', at.x, at.y);
  expect((await state(page)).piece.rot).toBe(1);
  await fire('pointerdown', at.x, at.y);
  await fire('pointermove', at.x - cw * 1.1, at.y);
  await fire('pointermove', at.x - cw * 2.2, at.y);
  await fire('pointerup', at.x - cw * 2.2, at.y);
  expect((await state(page)).piece.c).toBe(1);
  expect((await state(page)).piece.rot).toBe(1);
  await page.locator('#rightBtn').click();
  expect((await state(page)).piece.c).toBe(2);
  await page.locator('#turnBtn').click();
  expect((await state(page)).piece.rot).toBe(2);
  await page.locator('#leftBtn').click();
  expect((await state(page)).piece.c).toBe(1);
  // a slow drag straight down: two rows, no turn, not dropped (arrow down first: a fresh row of time)
  await page.keyboard.press('ArrowDown');
  const r0 = (await state(page)).piece.r;
  await fire('pointerdown', at.x, at.y);
  await page.clock.runFor(600);
  await fire('pointermove', at.x, at.y + ch * 3.2);
  await fire('pointerup', at.x, at.y + ch * 3.2);
  const slow = await state(page);
  expect(slow.piece.r).toBe(r0 + 2);
  expect(slow.piece.rot).toBe(2);
  expect(slow.i).toBe(0);
  // a quick swipe down: it falls and rests
  await fire('pointerdown', at.x, at.y - 40);
  await page.clock.runFor(80);
  await fire('pointerup', at.x, at.y + 60);
  expect((await state(page)).i).toBe(1);
  await page.locator('#dropBtn').click();
  expect((await state(page)).i).toBe(2);
});

test('the other paces belong to the full version; the icon buttons keep their names', async ({ page }) => {
  await open(page, '/klassiek/kiezels/?niveau=rustig&nr=slot1234');
  await ready(page);
  await expect(page.locator('#levels button[data-level="gewoon"]')).toHaveAttribute('data-locked', 'true');
  for (const name of ['Naar links', 'Draaien', 'Naar rechts', 'Laten vallen', 'Pauze']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await page.locator('#levels button[data-level="gewoon"]').click();
  await expect(page.locator('#unlockDialog')).toBeVisible();
  // the game holds behind the dialog
  const r0 = (await state(page)).piece.r;
  await page.clock.runFor(3000);
  expect((await state(page)).piece.r).toBe(r0);
  await page.goto('/klassiek/kiezels/?niveau=vlot&nr=slot1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
});

test('flag off: no tile, and the page sends the player home', async ({ page }) => {
  // Klassiekers hides only when none of its games is open
  await open(page, '/puzzels/', { flags: { kiezels: false, schenken: false, tweeling: false, legpuzzel: false, schuifpuzzel: false, tegelberg: false, inlegwerk: false } });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileKiezels')).toBeHidden();
  await expect(page.locator('[data-section="klassiekers"]')).toBeHidden();
  await page.goto('/klassiek/kiezels/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
