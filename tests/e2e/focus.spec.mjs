// Focus (Mark, 22 Dec 2026, after playing on a Samsung S23 Ultra: "met de game bezig zijn moet enkel de game
// tonen. Niet moeilijkheidsgraad of whatever. Keyboard, evt timer. Tooltip. Rest kan met een keer terug of na
// het spel"; flag 'focus', 'preview' on localhost): while a game is played only the board, its controls, the
// timer and the "?"; the level switch, the line above the board and the bar under the game behind one menu
// button in the header, back on the page when the game is over. And Woordzoeker on a phone: ten letters
// across, readable (docs/design.md "Woordzoeker: varied words, readable on a phone").
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { generateWordSearch, wsShape, cellsOf } from '../../public/js/klassiek/wordsearch.js';

// Mark, 22 Dec 2026: "Test op een normale s23 of zo. Groter is altijd beter": the Galaxy S23 (360x780) first
const S23 = { width: 360, height: 780 };
import { makeRng } from '../../public/js/klassiek/rng.js';
import { picturesFromDisk } from './pictures.mjs';

const { themes } = JSON.parse(readFileSync(new URL('../../public/klassiek/woordzoeker/thema-nl.json', import.meta.url)));

test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => picturesFromDisk(context));
// Woordzoeker's grid with fillers, as it is live (the solution word: woordzoeker-oplossing.spec.mjs, focus on there too)
test.beforeEach(({ context }) => context.addInitScript(() => { window.__zbTestFlags = { 'woordzoeker-oplossing': false, ...(window.__zbTestFlags ?? {}) }; }));

// every game page, at its free level (a new puzzle of its own)
const GAMES = [
  ['woordzoeker', '/klassiek/woordzoeker/?niveau=klein&nr=focus01'],
  ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=focus01'],
  ['sterren', '/klassiek/sterren/?niveau=6&nr=focus01'],
  ['kruiswoord', '/klassiek/kruiswoord/?niveau=klein&nr=focus01'],
  ['woordraden', '/klassiek/woordraden/?niveau=4&nr=focus01'],
  ['schenken', '/klassiek/schenken/?niveau=4&nr=focus01'],
  ['tweeling', '/klassiek/tweeling/?niveau=4&nr=focus01'],
  ['kiezels', '/klassiek/kiezels/?niveau=rustig&nr=focus01'],
  ['legpuzzel', '/klassiek/legpuzzel/?niveau=16&nr=focus01'],
  ['schuifpuzzel', '/klassiek/schuifpuzzel/?niveau=3&nr=focus01'],
  ['dammen', '/klassiek/dammen/?niveau=makkelijk&nr=focus01'],
  ['trapjes', '/klassiek/trapjes/?niveau=4&nr=focus01'],
  ['groeiwoord', '/klassiek/groeiwoord/?niveau=4-7&nr=focus01'],
  ['kluis', '/klassiek/kluis/?niveau=4&nr=focus01'],
  ['schaak', '/klassiek/schaak/?niveau=makkelijk&nr=focus01'],
  ['backgammon', '/klassiek/backgammon/?niveau=makkelijk&nr=focus01'],
  ['rekenpuzzel', '/klassiek/rekenpuzzel/?niveau=6&nr=focus01'],
  ['logigram', '/klassiek/logigram/?niveau=3x4&nr=focus01'],
  ['raadsel', '/klassiek/raadsel/?niveau=makkelijk&nr=focus01'],
  ['schijn', '/klassiek/schijn/?niveau=makkelijk&nr=focus01'],
  ['patroonraam', '/klassiek/patroonraam/?niveau=makkelijk&nr=focus01'],
  ['draaiblok', '/klassiek/draaiblok/?niveau=makkelijk&nr=focus01'],
  ['lichtspoor', '/klassiek/lichtspoor/?niveau=makkelijk&nr=focus01'],
  ['reeksen', '/klassiek/reeksen/?niveau=makkelijk&nr=focus01'],
  ['tegelberg', '/klassiek/tegelberg/?niveau=makkelijk&nr=focus01'],
  ['inlegwerk', '/klassiek/inlegwerk/?niveau=makkelijk&nr=focus01'],
];

/** The full version, the preview way: the config's unlock in stub mode and the device marked open. */
async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

async function ready(page, name) {
  await expect(page.locator('.kl-panel')).toBeVisible();
  if (name === 'legpuzzel' || name === 'schuifpuzzel') await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
  await expect(page.locator('#menuBtn')).toBeVisible();
}

/** The parts that wait in the menu while a game is played: none of them in view. */
const OFF_PAGE = ['#app > .kl-meta', '#app > .kl-levels', '#app > .kl-switches', '#app > .kl-more', '#levelChip', '#moreBtn'];

for (const size of [S23, { width: 1280, height: 800 }, { width: 780, height: 360 }]) {
  test(`${size.width}×${size.height}: in play only the game; the menu holds the levels and the bar, for every game`, async ({ page }) => {
    test.setTimeout(240_000); // every game in one test
    await page.setViewportSize(size);
    for (const [name, path] of GAMES) {
      await page.goto(path);
      await ready(page, name);
      await expect(page.locator('#app')).not.toHaveAttribute('data-done', /.+/);
      for (const sel of OFF_PAGE) await expect(page.locator(sel), `${name}: ${sel} out of view in play`).toBeHidden();
      // the menu button: in the header, named, 44px or more, after the "?"
      const btn = page.locator('.kl-top #menuBtn');
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
      await expect(btn).toHaveAttribute('aria-label', /Menu/);
      const box = await btn.boundingBox();
      expect(box.width, name).toBeGreaterThanOrEqual(40);
      expect(box.height, name).toBeGreaterThanOrEqual(40);
      const order = await page.locator('.kl-top > *').evaluateAll((els) => els.map((e) => e.id || e.className));
      expect(order.indexOf('menuBtn'), `${name}: the menu last in the header`).toBe(order.length - 1);
      // the board, the timer and the "?" stay
      await expect(page.locator('.kl-panel')).toBeInViewport();
      await expect(page.locator('#howBtn')).toBeVisible();

      await btn.click();
      const menu = page.locator('#gameMenu');
      await expect(menu).toBeVisible();
      await expect(btn).toHaveAttribute('aria-expanded', 'true');
      await expect(menu.locator('#levels button').first(), name).toBeVisible();
      await expect(menu.locator('#newPuzzle'), name).toBeVisible();
      await expect(menu.locator('#menuSettings')).toBeVisible();
      // the chosen level has the focus; every target inside the window and 44px high
      await expect(menu.locator('#levels [aria-pressed="true"]')).toBeFocused();
      const bad = await menu.locator('button, a, select').evaluateAll((els) => els.map((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width) return null;
        if (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) return `${e.id || e.textContent} outside`;
        return r.height < 40 ? `${e.id || e.textContent} ${Math.round(r.height)}px` : null;
      }).filter(Boolean));
      expect(bad, name).toEqual([]);
      // Escape closes; the parts go back to their places, still out of view; the focus back on the button
      await page.keyboard.press('Escape');
      await expect(menu).toBeHidden();
      await expect(btn).toBeFocused();
      await expect(btn).toHaveAttribute('aria-expanded', 'false');
      expect(await page.locator('#levels').evaluate((e) => e.closest('dialog') === null)).toBe(true);
      for (const sel of OFF_PAGE) await expect(page.locator(sel), `${name}: ${sel} after the menu`).toBeHidden();
      // the close button closes it too
      await btn.click();
      await expect(menu).toBeVisible();
      await page.locator('#menuClose').click();
      await expect(menu).toBeHidden();
    }
  });
}

test('the menu closes with a tap beside it; a level in it goes to that level\'s puzzle', async ({ page }) => {
  await fullVersion(page);
  await page.setViewportSize(S23);
  await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=focus01');
  await ready(page, 'sudoku');
  await page.locator('#menuBtn').click();
  await expect(page.locator('#gameMenu')).toBeVisible();
  // the sheet is at the bottom on a phone held upright: a tap at the top is beside it
  await page.mouse.click(180, 30);
  await expect(page.locator('#gameMenu')).toBeHidden();
  await page.locator('#menuBtn').click();
  await page.locator('#gameMenu #levels [data-level="moeilijk"]').click();
  await expect(page).toHaveURL(/niveau=moeilijk&nr=focus01/);
  await expect(page.locator('.sd-cell').first()).toBeVisible();
  await expect(page.locator('#app > .kl-levels')).toBeHidden();
});

test('a locked level from the menu opens the unlock card, the menu closed', async ({ page }) => {
  await page.goto('/klassiek/woordzoeker/?niveau=klein&nr=focus01');
  await ready(page, 'woordzoeker');
  await page.locator('#menuBtn').click();
  await page.locator('#gameMenu #levels [data-level="middel"]').click();
  await expect(page.locator('#unlockDialog')).toBeVisible();
  await expect(page.locator('#gameMenu')).toBeHidden();
});

/** The woordzoeker the page makes for a new puzzle `nr` at `level` on this screen. */
function wordSearchFor(level, nr, screen) {
  const theme = makeRng(`woordzoeker-extra-theme:${nr}`).pick(themes);
  const sh = wsShape(level, screen);
  return generateWordSearch({ words: theme.words, rows: sh.rows, cols: sh.cols, count: sh.words, seed: nr, theme: theme.id, dirs: sh.dirs });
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

test('after the game: the end card offers the menu; put away, the switch and the bar are on the page again', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'played with a mouse drag on the desktop engines');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/klassiek/woordzoeker/?niveau=klein&nr=focus02');
  await ready(page, 'woordzoeker');
  const p = wordSearchFor('klein', 'focus02', { width: 1280, height: 800 });
  expect(await page.locator('.ws-cell').allTextContents()).toEqual([...p.grid.join('')]);
  for (const w of p.words) await markWord(page, w);
  const before = await page.locator('.kl-panel').boundingBox();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  // nothing moves when the game ends: the switch and the bar stay out of view while the card is open
  const after = await page.locator('.kl-panel').boundingBox();
  for (const k of ['x', 'y', 'width', 'height']) expect(Math.abs(after[k] - before[k]), k).toBeLessThan(1);
  await expect(page.locator('#app > .kl-levels')).toBeHidden();
  // the card: Nieuwe puzzel, then "Niveau en meer", which opens the menu
  await expect(card.locator('#endNew')).toBeVisible();
  await card.locator('.z-end-menu').click();
  await expect(page.locator('#gameMenu #levels')).toBeVisible();
  await expect(page.locator('#gameMenu #newPuzzle')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#gameMenu')).toBeHidden();
  // the card put away: the switch, the line and the bar on the page
  await card.locator('#endPeek').click();
  await expect(page.locator('#app > .kl-levels')).toBeVisible();
  await expect(page.locator('#app > .kl-more #newPuzzle')).toBeVisible();
  await expect(page.locator('#meta')).toBeVisible();
});

test('the flag off: the page as before (switch and bar in view, no menu button)', async ({ page }) => {
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), focus: false }; });
  await page.setViewportSize(S23);
  await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=focus01');
  await expect(page.locator('.sd-cell').first()).toBeVisible();
  await expect(page.locator('#levels')).toBeVisible();
  await expect(page.locator('#more #newPuzzle')).toBeVisible();
  await expect(page.locator('#menuBtn')).toHaveCount(0);
});

test('Honeybomb: the number, the level and EN/NL step aside during a round', async ({ page }) => {
  await page.setViewportSize(S23);
  await page.goto('/honeybomb/?lang=nl');
  await expect(page.locator('#app:not([data-phase="loading"]) .tile').first()).toBeVisible();
  await expect(page.locator('#app')).toHaveAttribute('data-focus', '');
  await expect(page.locator('#levelSwitch')).toBeVisible();
  await page.locator('#playBtn').click();
  await expect(page.locator('#app[data-phase="go"]')).toBeAttached({ timeout: 10_000 });
  await expect(page.locator('#levelBadge')).toBeHidden();
  await expect(page.locator('#langSwitch')).toBeHidden();
  await expect(page.locator('#stopBtn')).toBeVisible();
  await expect(page.locator('#grid')).toBeVisible();
});

// Mark, 22 Dec 2026: "Medium en large onleesbaar op telefoon", "Groter is altijd beter". Nine letters across on
// a phone; Groot (sixteen rows) is not offered there.
for (const screen of [S23, { width: 390, height: 844 }, { width: 412, height: 915 }]) {
  test(`woordzoeker ${screen.width}×${screen.height}: Klein and Middel big and in view; Groot not offered; a word marked on the tall grid`, async ({ page }, info) => {
    await fullVersion(page);
    await page.setViewportSize(screen);
    for (const level of ['klein', 'middel']) {
      const nr = `focus${level}`;
      await page.goto(`/klassiek/woordzoeker/?niveau=${level}&nr=${nr}`);
      await ready(page, 'woordzoeker');
      const sh = wsShape(level, screen);
      expect(sh.cols, level).toBe(9);
      await expect(page.locator('.ws-cell')).toHaveCount(sh.rows * sh.cols);
      const m = await page.evaluate(() => {
        const cell = document.querySelector('.ws-cell');
        const r = cell.getBoundingClientRect();
        const words = document.querySelector('.ws-words').getBoundingClientRect();
        return { w: r.width, h: r.height, font: parseFloat(getComputedStyle(cell).fontSize), scroll: document.documentElement.scrollHeight - innerHeight, wordsBottom: words.bottom };
      });
      expect(m.w, `${level}: a cell`).toBeGreaterThanOrEqual(32);
      expect(m.h, `${level}: a cell`).toBeGreaterThanOrEqual(32);
      expect(m.font, `${level}: the letters`).toBeGreaterThanOrEqual(17);
      expect(m.scroll, `${level}: no scrolling`).toBeLessThanOrEqual(0);
      expect(m.wordsBottom, `${level}: the word list in view`).toBeLessThanOrEqual(screen.height + 1);
      if (level === 'middel' && !info.project.use.hasTouch) {
        const p = wordSearchFor(level, nr, screen);
        expect(await page.locator('.ws-cell').allTextContents()).toEqual([...p.grid.join('')]);
        const w = p.words.find((x) => x.dr !== 0 && x.dc !== 0) ?? p.words[0];
        await markWord(page, w);
        await expect(page.locator(`.ws-words li[data-word="${w.word}"]`)).toHaveClass(/found/);
      }
    }
    // Groot: not in the switch; asked for, the same puzzle number in Middel, and the page says so
    await expect(page.locator('#levels [data-level="groot"]')).toHaveCount(0);
    await page.goto('/klassiek/woordzoeker/?niveau=groot&nr=focusgroot');
    await ready(page, 'woordzoeker');
    await expect(page).toHaveURL(/niveau=middel&nr=focusgroot/);
    await expect(page.locator('#status')).toContainText('past niet op een telefoon');
    await expect(page.locator('.ws-cell')).toHaveCount(13 * 9);
  });
}

test('woordzoeker on a tablet: every size, Groot square', async ({ page }) => {
  await fullVersion(page);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/klassiek/woordzoeker/?niveau=groot&nr=focusgroot');
  await ready(page, 'woordzoeker');
  await expect(page.locator('.ws-cell')).toHaveCount(16 * 16);
  await expect(page.locator('#levels button')).toHaveCount(3);
  const cell = await page.locator('.ws-cell').first().boundingBox();
  expect(cell.width).toBeGreaterThanOrEqual(32);
});

test('woordzoeker: a half-played grid keeps its shape after the phone turns', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'played with a mouse drag on the desktop engines');
  await fullVersion(page);
  await page.setViewportSize(S23);
  await page.goto('/klassiek/woordzoeker/?niveau=middel&nr=focusturn');
  await ready(page, 'woordzoeker');
  const p = wordSearchFor('middel', 'focusturn', S23);
  await markWord(page, p.words[0]);
  await expect(page.locator('.ws-words li.found')).toHaveCount(1);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await ready(page, 'woordzoeker');
  await expect(page.locator('.ws-cell')).toHaveCount(13 * 9);
  await expect(page.locator('.ws-words li.found')).toHaveCount(1);
  // a fresh puzzle on the big screen is square
  await page.goto('/klassiek/woordzoeker/?niveau=middel&nr=focusnew');
  await ready(page, 'woordzoeker');
  await expect(page.locator('.ws-cell')).toHaveCount(13 * 13);
});
