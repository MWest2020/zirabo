// Woordzoeker's classic ending (flag 'woordzoeker-oplossing', 'preview': on here; Mark, 22 Dec 2026: "normaal zit
// er nog een paar woorden in, zodat de opgeloste puzzel vol zit, of zelf een woord spelt"): no filler letters;
// once every word is found the letters left over light up, read row by row they spell the solution, which is
// typed in (or revealed); the end card shows it. Played as previews show it: the focus layout on too.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { generateWithSolution, generateWordSearch, wsShape, cellsOf, solutionLetters } from '../../public/js/klassiek/wordsearch.js';
import { makeRng } from '../../public/js/klassiek/rng.js';

const { themes } = JSON.parse(readFileSync(new URL('../../public/klassiek/woordzoeker/thema-nl.json', import.meta.url)));
const S23 = { width: 360, height: 780 };

test.use({ serviceWorkers: 'block' });

/** The full version, the preview way (Middel's new puzzles): the config's unlock in stub mode, the device open. */
async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

/** The puzzle the page makes for the new puzzle `nr` at `level` on this screen. */
function puzzleFor(level, nr, screen) {
  const theme = makeRng(`woordzoeker-extra-theme:${nr}`).pick(themes);
  const sh = wsShape(level, screen);
  return generateWithSolution({ words: theme.words, solutions: theme.solutions, rows: sh.rows, cols: sh.cols, min: sh.words, range: sh.solution, seed: nr, theme: theme.id, dirs: sh.dirs });
}

async function markWord(page, w) {
  const center = async ([r, c]) => {
    const b = await page.locator(`.ws-cell[data-r="${r}"][data-c="${c}"]`).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const cells = cellsOf(w);
  const a = await center(cells[0]);
  const b = await center(cells.at(-1));
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  for (let s = 1; s <= 5; s++) await page.mouse.move(a.x + ((b.x - a.x) * s) / 5, a.y + ((b.y - a.y) * s) / 5);
  await page.mouse.up();
}

const ready = (page) => expect(page.locator('.ws-cell').first()).toBeVisible();

test('Klein: every word found, the rest lights up; a wrong solution is refused, the right one ends it; kept after a reload', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'played with a mouse drag on the desktop engines');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/klassiek/woordzoeker/?niveau=klein&nr=sol01');
  await ready(page);
  const p = puzzleFor('klein', 'sol01', { width: 1280, height: 800 });
  // the page has the same full grid: no filler letters, the rest spells the solution
  expect(await page.locator('.ws-cell').allTextContents()).toEqual([...p.grid.join('')]);
  expect(p.rest.map(([r, c]) => p.grid[r][c]).join('')).toBe(solutionLetters(p.solution));
  await expect(page.locator('#solution')).toBeHidden();
  for (const w of p.words.slice(0, -1)) await markWord(page, w);
  await expect(page.locator('.ws-cell.rest')).toHaveCount(0);
  await markWord(page, p.words.at(-1));
  // not done yet: the rest lit, the field open, the clock running
  await expect(page.locator('#app')).not.toHaveAttribute('data-done', 'true');
  await expect(page.locator('.ws-cell.rest')).toHaveCount(p.rest.length);
  await expect(page.locator('#solution')).toBeVisible();
  await expect(page.locator('#solutionPattern .ws-sol-word')).toHaveText(p.solution.split(' ').map((w) => [...w].map(() => '_').join(' ')));
  // a wrong answer
  await page.locator('#solutionInput').fill('verkeerd');
  await page.locator('#solutionCheck').click();
  await expect(page.locator('#status')).toContainText('Dat is het nog niet');
  await expect(page.locator('#endCard')).toHaveCount(0);
  // the right one, typed loosely (lower case, no spaces): Enter submits
  await page.locator('#solutionInput').fill(solutionLetters(p.solution).toLowerCase());
  await page.locator('#solutionInput').press('Enter');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card).toContainText('Oplossing');
  await expect(card).toContainText(p.solution);
  await expect(page.locator('#status')).toContainText(`De oplossing: ${p.solution.toLowerCase()}`);
  // after a reload: done, the solution written out, no field
  await page.reload();
  await ready(page);
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#solutionPattern')).toHaveText(p.solution);
  await expect(page.locator('#solutionInput')).toBeHidden();
  await expect(page.locator('.ws-cell.rest')).toHaveCount(p.rest.length);
});

test('every word found, then a reload: the field waits, the clock goes on; Laat zien reveals it', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'played with a mouse drag on the desktop engines');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/klassiek/woordzoeker/?niveau=klein&nr=sol02');
  await ready(page);
  const p = puzzleFor('klein', 'sol02', { width: 1280, height: 800 });
  for (const w of p.words) await markWord(page, w);
  await expect(page.locator('#solution')).toBeVisible();
  await page.reload();
  await ready(page);
  await expect(page.locator('#solution')).toBeVisible();
  await expect(page.locator('.ws-words li.found')).toHaveCount(p.words.length);
  await expect(page.locator('#app')).not.toHaveAttribute('data-done', 'true');
  await page.locator('#solutionShow').click();
  await expect(page.locator('#endCard')).toContainText('Oplossing (getoond)');
  await expect(page.locator('#endCard')).toContainText(p.solution);
});

// Mark's phone first (Galaxy S23, 360x780), then an iPhone's 390x844: the full grid stays big and the longer
// word list in view, without scrolling; the solution field fits once the words are found
for (const screen of [S23, { width: 390, height: 844 }]) {
  test(`${screen.width}×${screen.height}: Klein and Middel with a solution: big letters, every word in view, the field reachable`, async ({ page }, info) => {
    await fullVersion(page);
    await page.setViewportSize(screen);
    for (const level of ['klein', 'middel']) {
      const nr = `sol${level}`;
      await page.goto(`/klassiek/woordzoeker/?niveau=${level}&nr=${nr}`);
      await ready(page);
      const p = puzzleFor(level, nr, screen);
      expect(await page.locator('.ws-cell').allTextContents()).toEqual([...p.grid.join('')]);
      await expect(page.locator('.ws-words li')).toHaveCount(p.words.length);
      const m = await page.evaluate(() => {
        const r = document.querySelector('.ws-cell').getBoundingClientRect();
        const words = document.querySelector('.ws-words').getBoundingClientRect();
        return { w: r.width, font: parseFloat(getComputedStyle(document.querySelector('.ws-cell')).fontSize), scroll: document.documentElement.scrollHeight - innerHeight, wordsBottom: words.bottom };
      });
      expect(m.w, `${level}: a cell`).toBeGreaterThanOrEqual(32);
      expect(m.font, `${level}: the letters`).toBeGreaterThanOrEqual(17);
      expect(m.scroll, `${level}: no scrolling (${p.words.length} words)`).toBeLessThanOrEqual(0);
      expect(m.wordsBottom, `${level}: the word list in view`).toBeLessThanOrEqual(screen.height + 1);
      if (level === 'middel' && !info.project.use.hasTouch) {
        for (const w of p.words) await markWord(page, w);
        await expect(page.locator('#solution')).toBeVisible();
        await page.locator('#solutionInput').scrollIntoViewIfNeeded();
        await expect(page.locator('#solutionInput')).toBeInViewport();
        // the field, its button and the letter slots fit the width (a long phrase wraps between its words)
        const wide = await page.evaluate(() => ({ page: document.documentElement.scrollWidth - innerWidth, btn: document.getElementById('solutionCheck').getBoundingClientRect().right, slots: document.getElementById('solutionPattern').getBoundingClientRect().right }));
        expect(wide.page, 'no sideways scrolling').toBeLessThanOrEqual(0);
        expect(wide.btn).toBeLessThanOrEqual(screen.width);
        expect(wide.slots).toBeLessThanOrEqual(screen.width);
        await page.locator('#solutionInput').fill(p.solution.toLowerCase());
        await page.locator('#solutionCheck').click();
        await expect(page.locator('#endCard')).toContainText(p.solution);
      }
    }
  });
}

test('the flag off (cortibo.nl and the apps until Mark says live): the grid with fillers, no solution', async ({ page }) => {
  await page.addInitScript(() => { window.__zbTestFlags = { 'woordzoeker-oplossing': false, ...(window.__zbTestFlags ?? {}) }; });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/klassiek/woordzoeker/?niveau=klein&nr=sol03');
  await ready(page);
  const theme = makeRng('woordzoeker-extra-theme:sol03').pick(themes);
  const sh = wsShape('klein', { width: 1280, height: 800 });
  const old = generateWordSearch({ words: theme.words, rows: sh.rows, cols: sh.cols, count: sh.words, seed: 'sol03', theme: theme.id, dirs: sh.dirs });
  expect(await page.locator('.ws-cell').allTextContents()).toEqual([...old.grid.join('')]);
  await expect(page.locator('.ws-words li')).toHaveCount(sh.words);
});

test('Groot keeps its fillers (a theme cannot fill 16×16)', async ({ page }) => {
  await fullVersion(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/klassiek/woordzoeker/?niveau=groot&nr=sol04');
  await ready(page);
  const theme = makeRng('woordzoeker-extra-theme:sol04').pick(themes);
  const old = generateWordSearch({ words: theme.words, rows: 16, cols: 16, count: 18, seed: 'sol04', theme: theme.id, dirs: wsShape('groot').dirs });
  expect(await page.locator('.ws-cell').allTextContents()).toEqual([...old.grid.join('')]);
});
