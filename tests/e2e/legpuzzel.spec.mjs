// Legpuzzel (flag 'legpuzzel', 'preview': on at localhost): the tile in Klassiekers plays 16 pieces at
// once; a 16-piece puzzle played to its end card by dragging (a piece let go far from its place stays
// loose); tap a piece, then its place; the keys (arrows, Enter); progress survives a reload; the edge
// filter and "Plaat bekijken"; 32 and 64 belong to the full version; a small screen never offers
// pieces that get too small (64 on a phone); flag off goes home.
import { test, expect } from '@playwright/test';
import { generateLegpuzzel } from '../../public/js/klassiek/legpuzzel.js';
import { picturesFromDisk } from './pictures.mjs';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);

const START = new Date('2026-12-20T09:00:00+01:00');
test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => picturesFromDisk(context));

async function open(page, path, flags) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  await page.goto(path);
}

/** The full version on this device (the preview's stub). */
async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

/** The picture fully in (the dev server does not like a transfer cut off by the next page). */
const pictureIn = (page) => expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
const piece = (page, i) => page.locator(`.lp-piece[data-i="${i}"]`);
const seedOf = (url) => new URL(url).searchParams.get('nr');

/** The middle of a piece's place on the board, in page pixels. */
async function placeOf(page, pz, i) {
  const b = await page.locator('#board').boundingBox();
  const { col, row } = pz.pieces[i];
  return { x: b.x + ((col + 0.5) * b.width) / pz.cols, y: b.y + ((row + 0.5) * b.height) / pz.rows };
}

async function middle(loc) {
  const r = await loc.boundingBox();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
}

/** Shows the tray's turn that holds piece i ("Meer stukjes", when the tray shows its pieces in turns). */
async function reveal(page, i) {
  for (let k = 0; k < 8 && await piece(page, i).isHidden(); k++) await page.locator('#nextBtn').click();
  await expect(piece(page, i)).toBeVisible();
  // pieces glide to a new place in a fifth of a second: measure where it rests
  await page.waitForTimeout(250);
}

/** Drags piece i with the mouse to a point (in steps, as a hand would). */
async function drag(page, i, to) {
  await reveal(page, i);
  const from = await middle(piece(page, i));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 2 });
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
}

test('legpuzzel: the tile in Klassiekers plays 16 pieces; dragged to its place a piece snaps in, let go elsewhere it stays loose; the end card', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('[data-section="klassiekers"] #tileLegpuzzel')).toBeVisible();
  await page.locator('#tileLegpuzzel').click();
  await expect(page).toHaveURL(/\/klassiek\/legpuzzel\/\?niveau=16&nr=[a-z0-9]+$/);
  const pz = generateLegpuzzel(seedOf(page.url()), '16');
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await pictureIn(page);
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveText(/16 stukjes/);
  await expect(page.locator('#count')).toHaveText('0/16');
  await expect(page.locator('#archive')).toHaveCount(0);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', pz.picture.id);
  // every piece is a picture cut to its own shape
  await expect(page.locator('.lp-piece svg path.lp-face[fill="url(#lpPic)"]')).toHaveCount(16);
  // the picture is in the page once (a pattern), not once per piece
  await expect(page.locator('svg image')).toHaveCount(1);

  // let go far from its place: no snap, it lies where it was let go
  const [first, second] = pz.order;
  const far = await placeOf(page, pz, pz.pieces.find((p) => Math.abs(p.col - pz.pieces[first].col) + Math.abs(p.row - pz.pieces[first].row) >= 2).i);
  await drag(page, first, far);
  await expect(piece(page, first)).not.toHaveClass(/placed/);
  await expect(page.locator('#count')).toHaveText('0/16');
  // a little off its place still snaps in
  const near = await placeOf(page, pz, second);
  await drag(page, second, { x: near.x + 6, y: near.y - 5 });
  await expect(piece(page, second)).toHaveClass(/placed/);
  await expect(page.locator('#count')).toHaveText('1/16');
  await page.waitForTimeout(250);
  const at = await middle(piece(page, second));
  expect(Math.abs(at.x - near.x)).toBeLessThan(2);
  expect(Math.abs(at.y - near.y)).toBeLessThan(2);

  // the rest, one by one
  for (const i of pz.order) {
    if (i === second) continue;
    await drag(page, i, await placeOf(page, pz, i));
    await expect(piece(page, i)).toHaveClass(/placed/);
  }
  await expect(page.locator('#count')).toHaveText('16/16');
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card.locator('#endTitle')).toHaveText('Klaar');
  await expect(card).toContainText('Stukjes');
  await expect(card).toContainText(pz.picture.nl);
  await expect(card).toBeFocused();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  // the card lies over the board inside the panel
  const panel = await page.locator('.kl-panel').boundingBox();
  const c = await card.boundingBox();
  expect(c.x).toBeGreaterThanOrEqual(panel.x - 1);
  expect(c.x + c.width).toBeLessThanOrEqual(panel.x + panel.width + 1);
  // "Bord bekijken" shows the finished picture; "Nieuwe puzzel" plays another 16
  await card.locator('#endPeek').click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('.lp-piece.placed')).toHaveCount(16);
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/niveau=16&nr=[a-z0-9]+$/);
  await expect(page.locator('#count')).toHaveText('0/16');
  await pictureIn(page);
});

test('legpuzzel: on a phone the corner pieces reach their places at the table\'s edge', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=hoek1234');
  const pz = generateLegpuzzel('hoek1234', '16');
  expect(pz.picture.w).toBeGreaterThan(pz.picture.h); // a wide picture: the board spans the table
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await pictureIn(page);
  await page.evaluate(() => document.fonts.ready);
  const corners = [0, pz.cols - 1, (pz.rows - 1) * pz.cols, pz.rows * pz.cols - 1];
  for (const i of corners) {
    await drag(page, i, await placeOf(page, pz, i));
    await expect(piece(page, i)).toHaveClass(/placed/);
  }
  await expect(page.locator('#count')).toHaveText('4/16');
});

test('legpuzzel: tap a piece, then its place; another place says so', async ({ page }) => {
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=tik12345');
  const pz = generateLegpuzzel('tik12345', '16');
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await pictureIn(page);
  const [a, b] = pz.order;
  await reveal(page, a);
  await piece(page, a).click({ position: { x: (await piece(page, a).boundingBox()).width / 2, y: (await piece(page, a).boundingBox()).height / 2 } });
  await expect(piece(page, a)).toHaveClass(/picked/);
  await expect(page.locator('#status')).toHaveText('Tik zijn plek op de plaat.');
  const wrong = await placeOf(page, pz, b);
  await page.mouse.click(wrong.x, wrong.y);
  await expect(page.locator('#status')).toHaveText('Daar hoort dit stukje niet.');
  await expect(piece(page, a)).not.toHaveClass(/placed/);
  const right = await placeOf(page, pz, a);
  await page.mouse.click(right.x, right.y);
  await expect(piece(page, a)).toHaveClass(/placed/);
  await expect(page.locator('#count')).toHaveText('1/16');
});

test('legpuzzel: the keys pick a piece and lay it; progress survives a reload', async ({ page }) => {
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=keys1234');
  const pz = generateLegpuzzel('keys1234', '16');
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await pictureIn(page);
  // the tab stop sits on the first loose piece of the tray
  const first = pz.order[0];
  await piece(page, first).focus();
  await page.keyboard.press('ArrowRight');
  const second = pz.order[1];
  await expect(piece(page, second)).toBeFocused();
  await expect(piece(page, second)).toHaveAttribute('aria-label', /^Stukje 2 van 16/);
  await page.keyboard.press('Enter');
  await expect(piece(page, second)).toHaveClass(/picked/);
  await expect(page.locator('#cursor')).toBeVisible();
  // walk the cursor from the first free place (0, 0) to the piece's own place
  const { col, row } = pz.pieces[second];
  for (let k = 0; k < col; k++) await page.keyboard.press('ArrowRight');
  for (let k = 0; k < row; k++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(piece(page, second)).toHaveClass(/placed/);
  await expect(page.locator('#count')).toHaveText('1/16');
  // the focus goes on to a loose piece
  await expect(page.locator('.lp-piece:focus')).toHaveCount(1);
  // Escape puts a picked piece back
  await page.keyboard.press('Enter');
  await expect(page.locator('.lp-piece.picked')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.lp-piece.picked')).toHaveCount(0);
  await page.waitForTimeout(100);
  await page.reload();
  await pictureIn(page);
  await expect(page.locator('#count')).toHaveText('1/16');
  await expect(piece(page, second)).toHaveClass(/placed/);
});

test('legpuzzel: only the edge pieces, and a look at the whole picture', async ({ page }) => {
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=rand1234');
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await pictureIn(page);
  const pz = generateLegpuzzel('rand1234', '16');
  const shown = async () => Promise.all((await page.locator('.lp-piece:visible').all()).map(async (l) => Number(await l.getAttribute('data-i'))));
  const before = (await shown()).length;
  await page.locator('#edgeBtn').click();
  await expect(page.locator('#edgeBtn')).toHaveAttribute('aria-pressed', 'true');
  // only edge pieces in the tray; all twelve at once where the tray holds them (a small phone shows them in turns)
  await expect.poll(async () => (await shown()).every((i) => pz.pieces[i].edge)).toBe(true);
  const edges = new Set();
  for (let turn = 0; turn < 4 && edges.size < 12; turn++) {
    for (const i of await shown()) edges.add(i);
    if (await page.locator('#nextBtn').isVisible()) { await page.locator('#nextBtn').click(); await page.waitForTimeout(250); } else break;
  }
  expect(edges.size).toBe(12);
  expect([...edges].every((i) => pz.pieces[i].edge)).toBe(true);
  await page.locator('#edgeBtn').click();
  await expect(page.locator('.lp-piece:visible')).toHaveCount(before);
  await expect(page.locator('#peek')).toBeHidden();
  await page.locator('#peekBtn').click();
  await expect(page.locator('#peek')).toBeVisible();
  await expect(page.locator('#peekBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#peekBtn').click();
  await expect(page.locator('#peek')).toBeHidden();
  // the faint picture on the board: on by default, kept off after a reload
  await expect(page.locator('#ghost')).toHaveClass(/on/);
  await page.locator('#ghostBtn').click();
  await expect(page.locator('#ghost')).not.toHaveClass(/on/);
  await page.reload();
  await pictureIn(page);
  await expect(page.locator('#ghostBtn')).toHaveAttribute('aria-pressed', 'false');
});

test('legpuzzel: 32 pieces on a phone: the tray shows them in turns at a size a finger can take; a piece let go in the tray goes back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fullVersion(page);
  await open(page, '/klassiek/legpuzzel/?niveau=32&nr=beurt123');
  const pz = generateLegpuzzel('beurt123', '32');
  await expect(page.locator('.lp-piece')).toHaveCount(32);
  await pictureIn(page);
  await expect(page.locator('#nextBtn')).toBeVisible();
  const shown = await page.locator('.lp-piece:visible').count();
  expect(shown).toBeLessThan(32);
  // a piece in the tray is at least 32px on its shorter side (its cell, without the tabs)
  const box = await page.locator('.lp-piece:visible').first().boundingBox();
  const board = await page.locator('#board').boundingBox();
  const cell = Math.min(board.width / pz.cols, board.height / pz.rows);
  const scale = await page.locator('.lp-piece:visible').first().evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  expect(Math.min(cell * scale, cell)).toBeGreaterThanOrEqual(Math.min(32, cell) - 0.5);
  expect(box.width).toBeGreaterThan(0);
  const first = await page.locator('.lp-piece:visible').first().getAttribute('data-i');
  await page.locator('#nextBtn').click();
  await expect(piece(page, Number(first))).toBeHidden();
  // let go on the table beside the board it stays there; dragged back into the tray it goes back
  const i = Number(await page.locator('.lp-piece:visible').first().getAttribute('data-i'));
  const t = await page.locator('#table').boundingBox();
  await drag(page, i, { x: t.x + t.width - 20, y: board.y + 30 });
  await expect(piece(page, i)).not.toHaveClass(/placed/);
  const lying = await middle(piece(page, i));
  expect(lying.y).toBeLessThan(board.y + board.height);
  await drag(page, i, { x: t.x + t.width / 2, y: t.y + t.height - 30 });
  await page.waitForTimeout(300);
  const back = await middle(piece(page, i));
  expect(back.y).toBeGreaterThan(board.y + board.height);
});

// Mark, 18 Dec 2026: "32 stukjes werkt niet". On a phone a piece of 32 is 31-42 px wide and lies under the
// finger that drags it; the snap asked for 40% of a cell (12-17 px). Every piece here is let go between that
// old distance and the new one (half a cell, at least 18 px), as a fingertip does; half before a reload.
for (const [w, hh, seed] of [[390, 844, 'cseed123'], [360, 640, 'aseed123']]) {
  test(`legpuzzel: 32 pieces on a ${w}×${hh} phone, let go a fingertip off their places, snap in; played to the end card across a reload`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: hh });
    await fullVersion(page);
    await open(page, `/klassiek/legpuzzel/?niveau=32&nr=${seed}`);
    const pz = generateLegpuzzel(seed, '32');
    await expect(page).toHaveURL(new RegExp(`niveau=32&nr=${seed}$`));
    await expect(page.locator('.lp-piece')).toHaveCount(32);
    await pictureIn(page);
    await expect(page.locator('#status')).toHaveText('');
    const b = await page.locator('#board').boundingBox();
    const cell = Math.min(b.width / pz.cols, b.height / pz.rows);
    // the old distance and the new one (the rule in legpuzzel.js snapDistance, written out)
    const old = Math.max(12, cell * 0.4);
    const now = Math.min(40, Math.max(cell * 0.5, Math.min(18, cell * 0.65)));
    expect(now - old).toBeGreaterThan(3);
    const miss = (old + now) / 2;
    const dirs = [[1, 0], [0, -1], [-1, 0], [0, 1], [0.7071, 0.7071], [-0.7071, 0.7071]];
    const off = async (i, k) => {
      const at = await placeOf(page, pz, i);
      const [dx, dy] = dirs[k % dirs.length];
      return { x: at.x + dx * miss, y: at.y + dy * miss };
    };
    const key = `honeybomb:v1:klassiek:p:legpuzzel:32:x-${seed}`;
    for (const [k, i] of pz.order.slice(0, 16).entries()) {
      await drag(page, i, await off(i, k));
      await expect(piece(page, i)).toHaveClass(/placed/);
    }
    await expect(page.locator('#count')).toHaveText('16/32');
    await expect.poll(() => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}').placed?.length, key)).toBe(16);
    await page.reload();
    await pictureIn(page);
    await expect(page.locator('#count')).toHaveText('16/32');
    for (const [k, i] of pz.order.slice(16).entries()) {
      await drag(page, i, await off(i, k));
      await expect(piece(page, i)).toHaveClass(/placed/);
    }
    await expect(page.locator('#count')).toHaveText('32/32');
    const card = page.locator('#endCard');
    await expect(card).toBeVisible();
    await expect(card).toContainText('32');
    await expect(card).toContainText(pz.picture.nl);
    // the card lies inside the window
    const c = await card.boundingBox();
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(w + 1);
    expect(c.y + c.height).toBeLessThanOrEqual(hh + 1);
  });
}

test('legpuzzel: a finger carries a small piece just above itself, and lets it go there', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch || !info.project.name.includes('chromium'), 'touch through CDP: Chromium with touch only');
  await page.setViewportSize({ width: 390, height: 844 });
  await fullVersion(page);
  await open(page, '/klassiek/legpuzzel/?niveau=32&nr=cseed123');
  const pz = generateLegpuzzel('cseed123', '32');
  await pictureIn(page);
  const i = pz.order[0];
  await reveal(page, i);
  const from = await middle(piece(page, i));
  const to = await placeOf(page, pz, i);
  const b = await page.locator('#board').boundingBox();
  const lift = b.height / pz.rows / 2 + 12;
  const cdp = await page.context().newCDPSession(page);
  const at = (x, y) => [{ x, y, id: 1, radiusX: 10, radiusY: 10, force: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from.x, from.y) });
  // the finger goes to just below the place: the piece rides above it, on the place
  for (let k = 1; k <= 8; k++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(from.x + ((to.x - from.x) * k) / 8, from.y + ((to.y + lift - from.y) * k) / 8) });
  }
  // (the last move may land a frame later on a busy machine)
  await expect.poll(async () => {
    const riding = await middle(piece(page, i));
    return Math.max(Math.abs(riding.x - to.x), Math.abs(riding.y - to.y));
  }).toBeLessThan(3);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(piece(page, i)).toHaveClass(/placed/);
  await expect(page.locator('#count')).toHaveText('1/32');
});

test('legpuzzel: a phone never offers 64 pieces; a 64 begun on a bigger screen goes on there, on the phone as the same picture in 32', async ({ page }) => {
  await fullVersion(page);
  // a 64-piece puzzle with three pieces laid, kept on this device (once)
  const key = 'honeybomb:v1:klassiek:p:legpuzzel:64:x-klein123';
  await page.addInitScript((k) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem(k, JSON.stringify({ placed: [0, 1, 2], free: {}, ms: 5000 }));
    localStorage.setItem('honeybomb:v1:klassiek:pref:extra:legpuzzel', JSON.stringify({ level: '64', seed: 'klein123' }));
  }, key);
  // a tablet offers 64 and goes on with it
  await page.setViewportSize({ width: 768, height: 1024 });
  await open(page, '/klassiek/legpuzzel/?nieuw=1');
  await expect(page).toHaveURL(/niveau=64&nr=klein123$/);
  await expect(page.locator('.lp-piece')).toHaveCount(64);
  await pictureIn(page);
  await expect(page.locator('#levels button')).toHaveCount(3);
  await expect(page.locator('#count')).toHaveText('3/64');
  await expect(page.locator('#status')).toHaveText('');
  // the window gets phone-sized mid-game: the switch keeps the size being played
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveAttribute('data-level', '64');
  await expect(page.locator('#levels button')).toHaveCount(3);
  // on the phone the tile goes on with the same picture in 32, and says why
  await page.goto('/klassiek/legpuzzel/?nieuw=1');
  await expect(page).toHaveURL(/niveau=32&nr=klein123$/);
  await expect(page.locator('.lp-piece')).toHaveCount(32);
  await pictureIn(page);
  await expect(page.locator('#app')).toHaveAttribute('data-picture', generateLegpuzzel('klein123', '64').picture.id);
  await expect(page.locator('#levels button')).toHaveCount(2);
  await expect(page.locator('#levels button[data-level="64"]')).toHaveCount(0);
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveAttribute('data-level', '32');
  await expect(page.locator('#status')).toHaveText('64 stukjes worden te klein op dit scherm: deze plaat in 32.');
  await expect(page.locator('#count')).toHaveText('0/32');
  // nothing laid yet: the 64 is still kept
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), key)).placed).toEqual([0, 1, 2]);
  // a piece laid: the 32 is now the puzzle the tile goes on with (one unfinished new puzzle per game, as everywhere)
  const pz = generateLegpuzzel('klein123', '32');
  await drag(page, pz.order[0], await placeOf(page, pz, pz.order[0]));
  await expect(page.locator('#count')).toHaveText('1/32');
  await page.waitForTimeout(100);
  await page.goto('/klassiek/legpuzzel/?nieuw=1');
  await expect(page).toHaveURL(/niveau=32&nr=klein123$/);
  await pictureIn(page);
  await expect(page.locator('#count')).toHaveText('1/32');
  expect(await page.evaluate((k) => localStorage.getItem(k), key)).toBeNull();
  // back on a big window the switch offers 64 again, and drops it on a small one
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.locator('#levels button')).toHaveCount(3);
  await page.goto('/klassiek/legpuzzel/?niveau=16&nr=klein123');
  await pictureIn(page);
  await expect(page.locator('#levels button')).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#levels button')).toHaveCount(2);
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(page.locator('#levels button')).toHaveCount(1);
});

test('legpuzzel: the smallest phone offers 16 pieces only', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await fullVersion(page);
  await open(page, '/klassiek/legpuzzel/?niveau=32&nr=klein456');
  await expect(page).toHaveURL(/niveau=16&nr=klein456$/);
  await expect(page.locator('.lp-piece')).toHaveCount(16);
  await pictureIn(page);
  await expect(page.locator('#levels button')).toHaveCount(1);
});

test('legpuzzel: 32 and 64 pieces belong to the full version', async ({ page }) => {
  await open(page, '/klassiek/legpuzzel/?niveau=16&nr=lock1234');
  await pictureIn(page);
  // every level the screen holds above 16 is locked (a phone does not offer 64)
  await expect(page.locator('#levels button[data-level="32"]')).toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#levels button[data-level="64"]:not([data-locked="true"])')).toHaveCount(0);
  await page.locator('#levels button[data-locked="true"]').last().click();
  await expect(page.locator('#unlockDialog')).toContainText('Volledige versie');
  await page.goto('/klassiek/legpuzzel/?niveau=64&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
});

test('legpuzzel: with the flag off the tile is gone and the page goes home', async ({ page }) => {
  await open(page, '/puzzels/', { legpuzzel: false });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileLegpuzzel')).toBeHidden();
  await page.goto('/klassiek/legpuzzel/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
