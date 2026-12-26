// Logigram (flag 'logigram', 'preview' since 25 Dec 2026): the tile in Logica; a tap goes empty → ✗ → ✓ →
// empty, a ✓ crosses out its row and column (Auto-✗) and taking it away takes those back; the switch kept;
// undo; the gentle check; the hint (a wrong mark first, then a step with its clue); clues struck through and
// kept; solved by taps to the end card; the keys; the block view with its map on a phone; the locked bigger
// puzzles and the flag off. The test makes the same puzzle as the page (same generator, same seed).
import { test, expect } from '@playwright/test';
import { generateLogigram, solutionState, YES, NO, cellIndex } from '../../public/js/klassiek/logigram.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });

async function open(page, path, { full = false } = {}) {
  if (full) {
    await page.route('**/config.json', async (r) => {
      const res = await r.fetch();
      const j = await res.json();
      j.platform.unlock.mode = 'stub';
      await r.fulfill({ response: res, json: j });
    });
    await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
  }
  await page.goto(path);
  await expect(page.locator('.lg-c').first()).toBeVisible();
}

const sq = (page, x) => page.locator(`.lg-c[data-x="${x}"]`);

test('logigram: the tile sits in Logica and plays the free 3 × 4', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileLogigram')).toBeVisible();
  await page.locator('#tileLogigram').click();
  await expect(page).toHaveURL(/\/klassiek\/logigram\/\?niveau=3x4&nr=[a-z0-9]+/);
  await expect(page.locator('.lg-c').first()).toBeVisible();
  await expect(page.locator('#clueList li').first()).toBeVisible();
});

test('logigram: tap cycles ✗ ✓ empty; Auto-✗ crosses the row and column and takes them back; undo; the switch is kept', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const p = generateLogigram('e2e00001', '3x4');
  await open(page, '/klassiek/logigram/?niveau=3x4&nr=e2e00001');
  await expect(page.locator('#app')).toHaveAttribute('data-view', 'full');
  await expect(page.locator('.lg-c')).toHaveCount(3 * 16);
  await expect(page.locator('#clueList li')).toHaveCount(p.clues.length);
  const x = cellIndex(p, 0, 0, 1, 0);
  await sq(page, x).click();
  await expect(sq(page, x)).toHaveAttribute('data-v', '1');
  await sq(page, x).click();
  await expect(sq(page, x)).toHaveAttribute('data-v', '2');
  // its row and column in that block: an automatic ✗
  await expect(sq(page, cellIndex(p, 0, 0, 1, 1))).toHaveAttribute('data-v', '3');
  await expect(sq(page, cellIndex(p, 0, 3, 1, 0))).toHaveAttribute('data-v', '3');
  await expect(page.locator('.lg-c[data-v="3"]')).toHaveCount(6);
  // the other blocks are untouched
  await expect(sq(page, cellIndex(p, 0, 0, 2, 1))).toHaveAttribute('data-v', '0');
  await sq(page, x).click();
  await expect(sq(page, x)).toHaveAttribute('data-v', '0');
  await expect(page.locator('.lg-c[data-v="3"]')).toHaveCount(0);
  await page.locator('#undoBtn').click();
  await expect(sq(page, x)).toHaveAttribute('data-v', '2');
  await expect(page.locator('.lg-c[data-v="3"]')).toHaveCount(6);
  // Auto-✗ off: a ✓ alone; the choice stays after a reload
  await page.locator('#autoBtn').click();
  await expect(page.locator('#autoBtn')).toHaveAttribute('aria-pressed', 'false');
  const y = cellIndex(p, 0, 1, 2, 1);
  await sq(page, y).click();
  await sq(page, y).click();
  await expect(sq(page, cellIndex(p, 0, 1, 2, 2))).toHaveAttribute('data-v', '0');
  await page.reload();
  await expect(page.locator('#autoBtn')).toHaveAttribute('aria-pressed', 'false');
  await expect(sq(page, y)).toHaveAttribute('data-v', '2');
});

test('logigram: the check only says whether something is wrong; a hint takes a wrong mark away, then gives a step and its clue', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const p = generateLogigram('e2e00002', '3x4');
  const sol = solutionState(p);
  await open(page, '/klassiek/logigram/?niveau=3x4&nr=e2e00002');
  await page.locator('#checkBtn').click();
  await expect(page.locator('#status')).toContainText('nog niets');
  // a ✗ where the solution has a ✓
  const yes = [...sol.keys()].find((x) => sol[x] === YES);
  await sq(page, yes).click();
  await page.locator('#checkBtn').click();
  await expect(page.locator('#status')).toContainText('niet klopt');
  await expect(page.locator('.lg-c.hinted')).toHaveCount(0); // the check names no square
  await page.locator('#hintBtn').click();
  await expect(sq(page, yes)).toHaveAttribute('data-v', '0');
  await expect(sq(page, yes)).toHaveClass(/hinted/);
  await expect(page.locator('#status')).toContainText('klopt niet');
  // a right ✗: the check is content
  const no = [...sol.keys()].find((x) => sol[x] === NO);
  await sq(page, no).click();
  await page.locator('#checkBtn').click();
  await expect(page.locator('#status')).toContainText('klopt');
  await expect(page.locator('#status')).not.toContainText('niet');
  // a hint: a step, its squares marked and lit; a clue it used is lit in the list
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toContainText('Hint:');
  await expect(page.locator('.lg-c.hinted').first()).toBeVisible();
  const text = await page.locator('#status').textContent();
  const m = text.match(/Aanwijzing (\d+)/);
  if (m) await expect(page.locator(`#clueList li[data-q="${Number(m[1]) - 1}"]`)).toHaveClass(/hinted/);
});

test('logigram: clues strike through and stay struck; solved by taps to the end card; a reload keeps it solved', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const p = generateLogigram('e2e00003', '3x4');
  const sol = solutionState(p);
  await open(page, '/klassiek/logigram/?niveau=3x4&nr=e2e00003');
  await page.locator('#clueList li[data-q="0"] button').click();
  await expect(page.locator('#clueList li[data-q="0"]')).toHaveClass(/struck/);
  await expect(page.locator('#clueList li[data-q="0"] button')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#clueList li[data-q="0"]')).toHaveClass(/struck/);
  const ticks = [...sol.keys()].filter((x) => sol[x] === YES);
  for (const x of ticks) {
    await sq(page, x).click();
    await sq(page, x).click();
  }
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#status')).toContainText('Opgelost in');
  await expect(page.locator('#endCard h2')).toHaveText('Opgelost');
  // the rest of the grid crossed out
  await expect(page.locator('.lg-c[data-v="0"]')).toHaveCount(0);
  await page.locator('#endPeek').click();
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
});

test('logigram: the keys play (arrows, X, V, Delete, Space); undo with Ctrl+Z', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const p = generateLogigram('e2e00004', '3x4');
  await open(page, '/klassiek/logigram/?niveau=3x4&nr=e2e00004');
  const a = cellIndex(p, 0, 0, 1, 0);
  await sq(page, a).click(); // ✗
  await sq(page, a).focus();
  await page.keyboard.press('ArrowRight');
  const b = cellIndex(p, 0, 0, 1, 1);
  await expect(sq(page, b)).toBeFocused();
  await page.keyboard.press('v');
  await expect(sq(page, b)).toHaveAttribute('data-v', '2');
  await page.keyboard.press('Delete');
  await expect(sq(page, b)).toHaveAttribute('data-v', '0');
  await page.keyboard.press('x');
  await expect(sq(page, b)).toHaveAttribute('data-v', '1');
  await page.keyboard.press('Control+z');
  await expect(sq(page, b)).toHaveAttribute('data-v', '0');
  // across a block's edge into the next block
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await expect(sq(page, cellIndex(p, 0, 0, 2, 0))).toBeFocused();
  await page.keyboard.press('Space');
  await expect(sq(page, cellIndex(p, 0, 0, 2, 0))).toHaveAttribute('data-v', '1');
  await expect(sq(page, cellIndex(p, 0, 0, 2, 0))).toHaveAttribute('aria-label', /: nee/);
});

test('logigram: on a phone a bigger puzzle shows one block at a time; the map and Page Down switch blocks', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const p = generateLogigram('e2e00005', '5x5');
  await open(page, '/klassiek/logigram/?niveau=5x5&nr=e2e00005', { full: true });
  await expect(page.locator('#app')).toHaveAttribute('data-view', 'block');
  await expect(page.locator('.lg-c')).toHaveCount(25);
  await expect(page.locator('.lg-mb')).toHaveCount(10);
  await expect(page.locator('.lg-mb[aria-current="true"]')).toHaveCount(1);
  const box = await page.locator('.lg-c').first().boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(32); // with the switch and the bar on the page (focus off); in play they fold away
  await page.locator('.lg-mb[data-b="4"]').click();
  await expect(page.locator('.lg-mb[data-b="4"]')).toHaveAttribute('aria-current', 'true');
  await page.locator('.lg-c').first().click();
  await expect(page.locator('.lg-c').first()).toHaveAttribute('data-v', '1');
  await page.keyboard.press('PageDown');
  await expect(page.locator('.lg-mb[data-b="5"]')).toHaveAttribute('aria-current', 'true');
  // the map shows how far a block is
  await page.locator('.lg-mb[data-b="4"]').click();
  await expect(page.locator('.lg-c[data-v="1"]')).toHaveCount(1);
  // a hint goes to its block
  await page.locator('#hintBtn').click();
  await expect(page.locator('.lg-c.hinted').first()).toBeVisible();
  expect(p.clues.length).toBeGreaterThan(8);
});

test('logigram: without the full version 4 × 4 and up are locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/logigram/?niveau=5x5&nr=e2e00006');
  await expect(page.locator('.lg-c')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await page.goto('/klassiek/logigram/?niveau=3x4&nr=e2e00006');
  await expect(page.locator('.lg-c').first()).toBeVisible();
  await expect(page.locator('#levels button[data-level="5x5"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), logigram: false }; });
  await page.goto('/klassiek/logigram/?niveau=3x4&nr=e2e00006');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileLogigram')).toBeHidden();
});

test('logigram: 5 × 5 fits a small phone upright and on its side, with long hints: nothing scrolls, the grid stays in view', async ({ page }) => {
  for (const [w, hgt] of [[360, 640], [640, 360], [740, 360]]) {
    await page.setViewportSize({ width: w, height: hgt });
    await open(page, '/klassiek/logigram/?niveau=5x5&nr=e2e00007', { full: true });
    for (let i = 0; i < 6; i++) await page.locator('#hintBtn').click();
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const b = document.querySelector('.lg-board').getBoundingClientRect();
      return { over: document.documentElement.scrollHeight - innerHeight, right: b.right, bottom: b.bottom, w: innerWidth, h: innerHeight };
    });
    expect(m.over, `${w}×${hgt} scrolls`).toBeLessThanOrEqual(0);
    expect(m.right, `${w}×${hgt}: grid inside`).toBeLessThanOrEqual(m.w + 1);
    expect(m.bottom, `${w}×${hgt}: grid inside`).toBeLessThanOrEqual(m.h + 1);
    // the chosen square is on screen: the keys act on what is seen
    await expect(page.locator('.lg-c[tabindex="0"]')).toHaveCount(1);
  }
});

// Mark (mail 25 Dec 2026): "Je wil de tips naar boven kunnen halen zonder te scrollen." Upright the clues'
// handle draws them up over the grid's lower part; every clue can then be read while the page itself never
// scrolls, and the chosen square stays in sight above them. Beside the grid (wide) every clue of a 4 × 4 shows.
test('logigram: upright the clues draw up over the grid: every clue readable without the page scrolling, the chosen square in sight; Escape; kept', async ({ page }) => {
  // no slides: the measures below are taken where the drawer ends up
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [w, hgt] of [[360, 640], [390, 844], [414, 896], [768, 1024]]) {
    await page.setViewportSize({ width: w, height: hgt });
    await open(page, '/klassiek/logigram/?niveau=5x5&nr=e2e00008', { full: true });
    const btn = page.locator('#cluesBtn');
    await expect(btn).toBeVisible();
    // drawn up from the size before (the choice is kept): let down first
    if (await btn.getAttribute('aria-expanded') === 'true') await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    // a square in the grid's lowest row chosen (by the keys: a tap would mark it)
    await page.locator('.lg-c[tabindex="0"]').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
    await btn.click();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#app')).toHaveAttribute('data-sheet', '');
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const body = document.getElementById('clueBody');
      const out = { bad: [], over: document.documentElement.scrollHeight - innerHeight, y: scrollY, n: 0 };
      const sel = document.querySelector('.lg-c.sel');
      const s = sel.getBoundingClientRect();
      const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
      out.selSeen = hit?.closest('.lg-c') === sel;
      for (const li of document.querySelectorAll('#clueList li')) {
        out.n++;
        const b0 = body.getBoundingClientRect();
        body.scrollTop += li.getBoundingClientRect().top - b0.top - 4;
        const b = body.getBoundingClientRect();
        const r = li.getBoundingClientRect();
        const inBox = r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.bottom <= innerHeight && r.top >= 0;
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 12));
        if (!inBox || !li.contains(top)) out.bad.push(`${li.dataset.q}: ${Math.round(r.top)}-${Math.round(r.bottom)} in ${Math.round(b.top)}-${Math.round(b.bottom)}`);
      }
      out.over = Math.max(out.over, document.documentElement.scrollHeight - innerHeight);
      out.y = Math.max(out.y, scrollY);
      return out;
    });
    expect(m.n, `${w}×${hgt}: clues`).toBeGreaterThan(8);
    expect(m.bad, `${w}×${hgt}: clues out of reach`).toEqual([]);
    expect(m.over, `${w}×${hgt}: the page scrolls`).toBeLessThanOrEqual(0);
    expect(m.y, `${w}×${hgt}: the page scrolled`).toBe(0);
    expect(m.selSeen, `${w}×${hgt}: the chosen square is hidden`).toBe(true);
    // a clue struck in the drawer stays struck; the count says so
    const li = page.locator(`#clueList li[data-q="${w % 7}"]`);
    const was = /struck/.test(await li.getAttribute('class'));
    await li.locator('button').click();
    if (was) await expect(li).not.toHaveClass(/struck/); else await expect(li).toHaveClass(/struck/);
    if (was) await li.locator('button').click();
    await expect(page.locator('#cluesCount')).toHaveText(/\d+ (van|of) \d+/);
    // another block while drawn up (block view): its chosen square is in sight too
    if (await page.locator('#app').getAttribute('data-view') === 'block') {
      await page.locator('.lg-c[tabindex="0"]').focus();
      await page.keyboard.press('PageDown');
      const seen = await page.evaluate(() => {
        const sel = document.querySelector('.lg-c.sel');
        const s = sel.getBoundingClientRect();
        return document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2)?.closest('.lg-c') === sel;
      });
      expect(seen, `${w}×${hgt}: the chosen square hidden after Page Down`).toBe(true);
    }
    // Escape (from inside the clues) lets them down, the focus back on the handle; the choice is kept
    await li.locator('button').focus();
    await page.keyboard.press('Escape');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toBeFocused();
    await btn.click();
    await page.reload();
    await expect(page.locator('.lg-c').first()).toBeVisible();
    await expect(page.locator('#cluesBtn')).toHaveAttribute('aria-expanded', 'true');
  }
  // a swipe down on the handle lets them down, a swipe up draws them up
  const swipe = (dy) => page.locator('#cluesBtn').evaluate((b, d) => {
    const r = b.getBoundingClientRect();
    const at = (type, y) => b.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: r.left + 40, clientY: y }));
    at('pointerdown', r.top + 10);
    at('pointerup', r.top + 10 + d);
    b.click(); // what a browser may send after it: no second toggle
  }, dy);
  await swipe(80);
  await expect(page.locator('#cluesBtn')).toHaveAttribute('aria-expanded', 'false');
  await swipe(-80);
  await expect(page.locator('#cluesBtn')).toHaveAttribute('aria-expanded', 'true');
  // solved with the clues drawn up: they come down for the end card and the grid
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, '/klassiek/logigram/?niveau=3x4&nr=e2e00009');
  await expect(page.locator('#cluesBtn')).toHaveAttribute('aria-expanded', 'true');
  // solved by hints (the hint button stays under the drawer, never covered)
  for (let i = 0; i < 80 && !(await page.locator('#app').getAttribute('data-done')); i++) await page.locator('#hintBtn').click();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#cluesBtn')).toHaveAttribute('aria-expanded', 'false');
});

test('logigram: wide, the clues stand beside the grid without a handle; every clue of a 4 × 4 in view, nothing scrolls', async ({ page }) => {
  for (const [w, hgt] of [[1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: hgt });
    await open(page, '/klassiek/logigram/?niveau=4x4&nr=e2e00001', { full: true });
    await expect(page.locator('#app')).toHaveAttribute('data-dock', 'wide');
    await expect(page.locator('#cluesBtn')).toBeHidden();
    const m = await page.evaluate(() => {
      const body = document.getElementById('clueBody');
      const d = document.getElementById('dock').getBoundingClientRect();
      return { over: document.documentElement.scrollHeight - innerHeight, inner: body.scrollHeight - body.clientHeight, bottom: d.bottom, h: innerHeight };
    });
    expect(m.over, `${w}×${hgt}: the page scrolls`).toBeLessThanOrEqual(0);
    expect(m.inner, `${w}×${hgt}: the clues scroll`).toBeLessThanOrEqual(1);
    expect(m.bottom, `${w}×${hgt}: the clues below the window`).toBeLessThanOrEqual(m.h);
  }
});
