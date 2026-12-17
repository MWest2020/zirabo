// Woordraden (flag 'woordraden', 'preview': on at localhost): the tile in Woorden, a word that is
// not in the list, the marks by shape, guessing today's word; losing a new puzzle; English.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { answerFor, score } from '../../public/js/klassiek/guess.js';

const list = (lang, n) => JSON.parse(readFileSync(new URL(`../../public/klassiek/woordraden/${lang}-${n}.json`, import.meta.url)));
const START = new Date('2026-12-20T09:00:00+01:00');
const DATE = '2026-12-20';
const LAUNCH = '2026-12-05';
test.use({ serviceWorkers: 'block' });

async function open(page, path, flags) {
  await page.clock.install({ time: START });
  // the puzzle of the day is the live behaviour: flag kiss off (KISS step 2 has none; kiss.spec.mjs covers it)
  await page.addInitScript((f) => { window.__zbTestFlags = { kiss: false, ...f }; }, flags ?? {});
  await page.goto(path);
}

async function enter(page, word, touch) {
  for (const ch of word) {
    if (touch) await page.locator(`.kw-key[data-key="${ch}"]`).click(); else await page.keyboard.press(ch.toLowerCase());
  }
  if (touch) await page.locator('.kw-key[data-key="enter"]').click(); else await page.keyboard.press('Enter');
}

/** A word from the list that is not the answer and shares a letter with it somewhere. */
const other = (l, answer) => {
  const has = (w, ...m) => m.every((x) => score(w, answer).includes(x));
  return l.answers.find((w) => w !== answer && has(w, 'right', 'elsewhere', 'absent'))
    ?? l.answers.find((w) => w !== answer && has(w, 'right', 'absent'));
};

test('woordraden: the tile sits in Woorden; not a word; marks by shape; today\'s word guessed', async ({ page }, info) => {
  const touch = !!info.project.use.hasTouch;
  await open(page, '/puzzels/');
  await expect(page.locator('[data-section="woorden"] #tileWoordraden')).toBeVisible();
  await page.locator('#dailyWoordraden').click();
  await expect(page).toHaveURL(/\/klassiek\/woordraden\/$/);
  const l = list('nl', 5);
  const answer = answerFor(l.answers, { kind: 'daily', date: DATE }, LAUNCH);
  await expect(page.locator('.wr-row')).toHaveCount(6);
  await expect(page.locator('.wr-row').first().locator('.wr-tile')).toHaveCount(5);

  await enter(page, 'QQQQQ', touch);
  await expect(page.locator('#status')).toContainText('staat niet in de woordenlijst');
  await expect(page.locator('.wr-row').first()).toHaveAttribute('data-bad', 'true');
  for (let k = 0; k < 5; k++) {
    if (touch) await page.locator('.kw-key[data-key="back"]').click(); else await page.keyboard.press('Backspace');
  }
  const g = other(l, answer);
  await enter(page, g, touch);
  const marks = score(g, answer);
  const tiles = page.locator('.wr-row').first().locator('.wr-tile');
  for (let i = 0; i < 5; i++) await expect(tiles.nth(i)).toHaveClass(new RegExp(marks[i]));
  // the shapes: right = square corners, elsewhere = round, absent = struck through
  const right = marks.indexOf('right');
  const absent = marks.indexOf('absent');
  expect(await tiles.nth(right).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius))).toBeLessThan(6);
  expect(await tiles.nth(absent).evaluate((el) => getComputedStyle(el).textDecorationLine)).toContain('line-through');
  await expect(tiles.nth(right)).toHaveAttribute('aria-label', /goede plek/);
  const elsewhere = marks.indexOf('elsewhere');
  if (elsewhere >= 0) {
    expect(await tiles.nth(elsewhere).evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('50%');
    await expect(tiles.nth(elsewhere)).toHaveAttribute('aria-label', /andere plek/);
  }
  await expect(page.locator(`.kw-key[data-key="${g[right]}"]`)).toHaveClass(/right/);

  await enter(page, answer, touch);
  await expect(page.locator('#status')).toContainText('Geraden in 2 pogingen');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'won');
  await expect(page.locator('.kw-key[data-key="A"]')).toBeDisabled();
  await page.reload();
  await expect(page.locator('#status')).toContainText('Geraden in 2 pogingen');
});

test('woordraden: six misses on a new 4-letter word tell the word; English is its own list', async ({ page }) => {
  await open(page, '/klassiek/woordraden/?niveau=4&nr=abcd1234');
  const l = list('nl', 4);
  const answer = answerFor(l.answers, { kind: 'extra', seed: 'abcd1234' }, LAUNCH);
  await expect(page.locator('.wr-row').first().locator('.wr-tile')).toHaveCount(4);
  for (const w of l.answers.filter((x) => x !== answer).slice(0, 6)) await enter(page, w, false);
  await expect(page.locator('#status')).toContainText(`het woord was ${answer}`);
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'lost');
  await page.goto('/klassiek/woordraden/?niveau=5');
  await page.locator('#langs button[data-lang="en"]').click();
  await expect(page.locator('#langs button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  const en = answerFor(list('en', 5).answers, { kind: 'daily', date: DATE }, LAUNCH);
  await enter(page, en, false);
  await expect(page.locator('#status')).toContainText('Geraden in 1 poging');
  await page.goto('/klassiek/woordraden/?niveau=6&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
});

test('woordraden: with the flag off the tile is gone and the page goes home', async ({ page }) => {
  await open(page, '/puzzels/', { woordraden: false });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileWoordraden')).toBeHidden();
  await page.goto('/klassiek/woordraden/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
