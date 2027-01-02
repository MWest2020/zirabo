// Kruiswoord (flag 'kruiswoord', 'preview': on at localhost): the tile in Woorden, typing on the
// page's keyboard and a real one, Controleer, a hint letter, solving today's crossword, English.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { generateCrossword, cellsOfEntry, nextSquare } from '../../public/js/klassiek/crossword.js';
import { withoutFocus } from './flags.mjs';

// the page without the focus layout (flag 'focus' forced off for this spec; tests/e2e/flags.mjs)
withoutFocus(test);

const words = (lang) => JSON.parse(readFileSync(new URL(`../../public/klassiek/kruiswoord/woorden-${lang}.json`, import.meta.url))).words;
const START = new Date('2026-12-20T09:00:00+01:00');
const DATE = '2026-12-20';
test.use({ serviceWorkers: 'block' });

async function open(page, path, flags) {
  await page.clock.install({ time: START });
  // the puzzle of the day is the live behaviour: flag kiss off (KISS step 2 has none; kiss.spec.mjs covers it)
  await page.addInitScript((f) => { window.__zbTestFlags = { kiss: false, ...f }; }, flags ?? {});
  await page.goto(path);
}

const sq = (page, r, c) => page.locator(`.kw-cell[data-r="${r}"][data-c="${c}"]`);

test('kruiswoord: the tile sits in Woorden; type, check, a hint letter, and solve today\'s crossword', async ({ page }, info) => {
  const touch = !!info.project.use.hasTouch;
  await open(page, '/puzzels/');
  await expect(page.locator('[data-section="woorden"] #tileKruiswoord')).toBeVisible();
  await page.locator('#dailyKruiswoord').click();
  await expect(page).toHaveURL(/\/klassiek\/kruiswoord\/$/);
  const p = generateCrossword(words('nl'), DATE, 'normaal', 'nl');
  await expect(page.locator('.kw-cell')).toHaveCount(p.grid.flat().filter(Boolean).length);
  const first = p.entries[0];
  await expect(page.locator('#clue')).toContainText(first.clue);
  await expect(page.locator('#clues')).toContainText(p.entries.at(-1).clue);

  // a wrong letter, then Controleer marks it
  const [r0, c0] = [first.row, first.col];
  const wrong = first.word[0] === 'Q' ? 'Z' : 'Q';
  await sq(page, r0, c0).click();
  if (touch) await page.locator(`.kw-key[data-key="${wrong}"]`).click(); else await page.keyboard.press(wrong.toLowerCase());
  await expect(sq(page, r0, c0)).toHaveText(new RegExp(wrong));
  await page.locator('#checkBtn').click();
  await expect(sq(page, r0, c0)).toHaveClass(/wrong/);
  await expect(page.locator('#status')).toContainText('klopt niet');

  // a hint fills the first wrong or empty square of the word, underlined, and can not be typed over
  await sq(page, r0, c0).click();
  // (the first square starts the first clue; a square that starts two words may show either)
  const here = p.entries.filter((e) => e.row === r0 && e.col === c0).map((e) => e.clue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  await expect(page.locator('#clue')).toContainText(new RegExp(here.join('|')));
  await page.locator('#hintBtn').click();
  await expect(sq(page, r0, c0)).toHaveClass(/given/);
  await expect(sq(page, r0, c0)).toHaveText(new RegExp(first.word[0]));
  // a square where an across and a down word cross: a second tap switches to the other clue
  const cross = p.entries.find((e) => e.dir === 'down' && p.entries.some((a) => a.dir === 'across'
    && a.row >= e.row && a.row < e.row + e.word.length && e.col >= a.col && e.col < a.col + a.word.length));
  if (cross) {
    const across = p.entries.find((a) => a.dir === 'across' && a.row >= cross.row && a.row < cross.row + cross.word.length && cross.col >= a.col && cross.col < a.col + a.word.length);
    await sq(page, across.row, cross.col).click();
    const before = await page.locator('#clue').textContent();
    await sq(page, across.row, cross.col).click();
    await expect(page.locator('#clue')).not.toHaveText(before);
    await expect(page.locator('#clue')).toContainText(/horizontaal|verticaal/);
  }

  // fill every square from the answer, one click and one letter each
  for (let r = 0; r < p.rows; r++) {
    for (let c = 0; c < p.cols; c++) {
      const ch = p.grid[r][c];
      if (!ch) continue;
      if ((await sq(page, r, c).locator('.kw-ch').textContent()) === ch) continue;
      await sq(page, r, c).click();
      if (touch) await page.locator(`.kw-key[data-key="${ch}"]`).click(); else await page.keyboard.press(ch.toLowerCase());
    }
  }
  await expect(page.locator('#status')).toContainText('Opgelost in');
  await expect(page.locator('#status')).toContainText('1 hint');
  await page.reload();
  await expect(page.locator('#status')).toContainText('Opgelost in');
});

test('kruiswoord: typing walks on, past filled squares and hint letters, to the next word; Backspace goes back', async ({ page }, info) => {
  const touch = !!info.project.use.hasTouch;
  await open(page, '/klassiek/kruiswoord/');
  const p = generateCrossword(words('nl'), DATE, 'normaal', 'nl');
  const key = (ch) => (touch ? page.locator(`.kw-key[data-key="${ch}"]`).click() : page.keyboard.press(ch.toLowerCase()));
  const back = () => (touch ? page.locator('.kw-key[data-key="back"]').click() : page.keyboard.press('Backspace'));
  const at = ([r, c]) => sq(page, r, c);
  const e = p.entries[0];
  const cells = cellsOfEntry(e);
  const n = e.word.length;
  await expect(page.locator('#clue')).toContainText(e.clue);

  // a letter in the third square first; then from the start: the filled square is skipped
  await at(cells[2]).click();
  await key(e.word[2]);
  await expect(at(cells[3])).toHaveClass(/\bsel\b/);
  await at(cells[0]).click();
  await key(e.word[0]);
  await expect(at(cells[1])).toHaveClass(/\bsel\b/);
  await key(e.word[1]);
  await expect(at(cells[3])).toHaveClass(/\bsel\b/);
  // Backspace on an empty square: one back in the word, and that one is cleared
  await back();
  await expect(at(cells[2])).toHaveClass(/\bsel\b/);
  await expect(at(cells[2]).locator('.kw-ch')).toHaveText('');
  await expect(at(cells[1]).locator('.kw-ch')).toHaveText(e.word[1]);
  // the rest of the word; after its last letter on to the next word with an empty square
  for (let k = 2; k < n; k++) await key(e.word[k]);
  for (let k = 0; k < n; k++) await expect(at(cells[k]).locator('.kw-ch')).toHaveText(e.word[k]);
  const filled = new Set(cells.map(([r, c]) => r * p.cols + c));
  const next = nextSquare(p, e, [...filled].at(-1), (i) => filled.has(i));
  expect(next.entry).not.toBe(e);
  const nextAt = [Math.floor(next.i / p.cols), next.i % p.cols];
  await expect(at(nextAt)).toHaveClass(/\bsel\b/);
  await expect(page.locator('#clue')).toContainText(next.entry.clue);

  // a hint letter is never typed over: typing on it goes to the next square of the word
  await page.locator('#hintBtn').click();
  await expect(at(nextAt)).toHaveClass(/given/);
  const ncells = cellsOfEntry(next.entry);
  const g = ncells.findIndex(([r, c]) => r * p.cols + c === next.i);
  const f = ncells.findIndex(([r, c], k) => k > g && !filled.has(r * p.cols + c));
  test.skip(f < 0, 'the next word has no empty square after the hint');
  await at(nextAt).click();
  await key(next.entry.word[f]);
  await expect(at(nextAt).locator('.kw-ch')).toHaveText(next.entry.word[g]);
  await expect(at(ncells[f]).locator('.kw-ch')).toHaveText(next.entry.word[f]);
});

test('kruiswoord: the arrows move to the next square and turn the direction; space turns too', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'keyboard test on desktop engines');
  await open(page, '/klassiek/kruiswoord/');
  const p = generateCrossword(words('nl'), DATE, 'normaal', 'nl');
  const at = ([r, c]) => sq(page, r, c);
  // a square where an across word A and a down word D cross, not at the end of A nor the start of D
  let A; let D;
  for (const d of p.entries.filter((x) => x.dir === 'down')) {
    A = p.entries.find((a) => a.dir === 'across' && a.row > d.row && a.row < d.row + d.word.length
      && d.col >= a.col && d.col < a.col + a.word.length - 1);
    if (A) { D = d; break; }
  }
  test.skip(!A, 'no such crossing today');
  const X = [A.row, D.col];
  await at([D.row, D.col]).click();
  // down from D's first square: D's second square, the down clue
  await page.keyboard.press('ArrowDown');
  await expect(at([D.row + 1, D.col])).toHaveClass(/\bsel\b/);
  await expect(page.locator('#clue')).toContainText(`${D.num} verticaal`);
  await at(X).click();
  await page.keyboard.press('ArrowRight');
  await expect(at([A.row, D.col + 1])).toHaveClass(/\bsel\b/);
  await expect(page.locator('#clue')).toContainText(`${A.num} horizontaal`);
  await page.keyboard.press('ArrowLeft');
  await expect(at(X)).toHaveClass(/\bsel\b/);
  await expect(page.locator('#clue')).toContainText(`${A.num} horizontaal`);
  await page.keyboard.press(' ');
  await expect(page.locator('#clue')).toContainText(`${D.num} verticaal`);
  await page.keyboard.press(' ');
  await expect(page.locator('#clue')).toContainText(`${A.num} horizontaal`);
  await page.keyboard.press('ArrowUp');
  await expect(at([A.row - 1, D.col])).toHaveClass(/\bsel\b/);
  await expect(page.locator('#clue')).toContainText(`${D.num} verticaal`);
  // the arrows still move after a tap on a tool
  await page.locator('#checkBtn').click();
  await page.keyboard.press('ArrowDown');
  await expect(at(X)).toHaveClass(/\bsel\b/);
});

test('kruiswoord: English clues with EN; the choice is kept; a new puzzle is free at Klein only', async ({ page }) => {
  await open(page, '/klassiek/kruiswoord/?niveau=klein');
  await page.locator('#langs button[data-lang="en"]').click();
  await expect(page.locator('#langs button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  // a day before daily.enNeutralFrom keeps the English list of 1 Jan 2027 (flag en-neutraal)
  const p = generateCrossword(words('en-v1'), DATE, 'klein', 'en');
  await expect(page.locator('#clue')).toContainText(p.entries[0].clue);
  // Backspace clears, the page's ⌫ too
  await sq(page, p.entries[0].row, p.entries[0].col).click();
  await page.locator(`.kw-key[data-key="${p.entries[0].word[0]}"]`).click();
  await expect(sq(page, p.entries[0].row, p.entries[0].col)).toHaveText(new RegExp(p.entries[0].word[0]));
  // the page's ⌫ and a real Backspace both clear a letter
  await sq(page, p.entries[0].row, p.entries[0].col).click();
  await page.locator('.kw-key[data-key="back"]').click();
  await expect(sq(page, p.entries[0].row, p.entries[0].col).locator('.kw-ch')).toHaveText('');
  await page.keyboard.press(p.entries[0].word[0].toLowerCase());
  await sq(page, p.entries[0].row, p.entries[0].col).click();
  await sq(page, p.entries[0].row, p.entries[0].col).click();
  await page.keyboard.press('Backspace');
  await expect(sq(page, p.entries[0].row, p.entries[0].col).locator('.kw-ch')).toHaveText('');
  await expect(page.locator('#clue span[lang="en"]')).toHaveCount(1); // the clue itself read as English
  await page.reload();
  await expect(page.locator('#langs button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#newPuzzle').click();
  await expect(page).toHaveURL(/niveau=klein&nr=/);
  await expect(page.locator('.kw-cell').first()).toBeVisible();
  await page.goto('/klassiek/kruiswoord/?niveau=groot&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
});

test('kruiswoord: with the flag off the tile is gone and the page goes home', async ({ page }) => {
  await open(page, '/puzzels/', { kruiswoord: false });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileKruiswoord')).toBeHidden();
  await page.goto('/klassiek/kruiswoord/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
