// Patroonraam (flag 'patroonraam', 'preview': on at localhost): the tile in Logica; a grid of nine squares, the
// last a question mark; an option picked and given (right and wrong), the answer in its square, the rules in
// words and the puzzle's own number of rules; the two hints; a reload keeps the answer; the next puzzle comes in
// place; the keys; the clock off until asked; the locked levels; English. The test makes the same puzzle as
// the page (same seed and level).
import { test, expect } from '@playwright/test';
import { makePuzzle } from '../../public/js/klassiek/patroonraam.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// Voortgang off asks once more when Groei (flag 'groei', on at localhost) holds kept days: these tests say yes
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

const open = async (page, seed, level = 'makkelijk') => {
  await page.goto(`/klassiek/patroonraam/?niveau=${level}&nr=${seed}`);
  await expect(page.locator('.pr-opt')).toHaveCount(makePuzzle(seed, level).options.length);
};

/** The full version, the preview way (as in focus.spec.mjs). */
async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

test('patroonraam: the tile sits in Logica and plays an easy puzzle', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tilePatroonraam')).toBeVisible();
  await page.locator('#tilePatroonraam').click();
  await expect(page).toHaveURL(/\/klassiek\/patroonraam\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('#grid .pr-cell')).toHaveCount(9);
  await expect(page.locator('#grid .pr-missing')).toHaveAttribute('aria-label', 'rij 3, vak 3: leeg, het vraagteken');
  await expect(page.locator('.pr-opt')).toHaveCount(4);
  // no clock unless the player asks for one
  await expect(page.locator('#timer')).toBeHidden();
});

test('patroonraam: the right answer drops in, the rules in words; a reload keeps it', async ({ page }) => {
  const p = makePuzzle('e2ep0001', 'makkelijk');
  await open(page, 'e2ep0001');
  await expect(page.locator('#grid .pr-cell').first()).toHaveAttribute('aria-label', /^rij 1, vak 1: \d (cirkel|vierkant|driehoek|ster|kruis|pijl|druppel|halve cirkel)/);
  const right = page.locator(`.pr-opt[data-i="${p.answerIndex}"]`);
  await right.click();
  await expect(right).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#result')).toBeHidden();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#grid .pr-missing svg')).toHaveCount(1);
  await expect(right).toHaveClass(/right/);
  await expect(page.locator('#ruleList li').first()).toContainText(/^(Vorm|Aantal|Richting|Kleur):/);
  await expect(page.locator('#fact')).toHaveText('Deze puzzel had één regel.');
  // no progress kept unless the player asks: the verdict only, nothing stored
  await expect(page.locator('#status')).toHaveText('Goed!');
  expect(await page.evaluate(() => localStorage.getItem('honeybomb:v1:klassiek:pref:tally:patroonraam'))).toBeNull();
  await expect(page.locator('#method')).toBeVisible();
  await expect(page.locator('#method')).toContainText('Carpenter, Just en Shell, 1990');
  await expect(page.locator('.pr-opt:disabled')).toHaveCount(4);
  await page.reload();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator(`.pr-opt[data-i="${p.answerIndex}"]`)).toHaveClass(/right/);
  // a reload counts nothing twice
  await expect(page.locator('#status')).toHaveText('Goed!');
});

test('patroonraam: a wrong answer shows the right one; hints name a property, then strike an option', async ({ page }) => {
  const p = makePuzzle('e2ep0002', 'makkelijk');
  await open(page, 'e2ep0002');
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toContainText(/Hint: kijk naar (de vorm|het aantal|de richting|de kleur)\./);
  await expect(page.locator('.pr-opt.struck')).toHaveCount(0);
  await page.locator('#hintBtn').click();
  await expect(page.locator('.pr-opt.struck')).toHaveCount(1);
  await expect(page.locator('.pr-opt.struck')).toBeDisabled();
  await expect(page.locator('#hintBtn')).toBeDisabled();
  const struck = Number(await page.locator('.pr-opt.struck').getAttribute('data-i'));
  expect(struck).not.toBe(p.answerIndex);
  const wrong = [0, 1, 2, 3].find((i) => i !== p.answerIndex && i !== struck);
  // a second tap on the same option gives it
  await page.locator(`.pr-opt[data-i="${wrong}"]`).click();
  await page.locator(`.pr-opt[data-i="${wrong}"]`).click();
  await expect(page.locator('#verdict')).toHaveText(`Net niet. Het goede antwoord is ${'ABCD'[p.answerIndex]}.`);
  await expect(page.locator(`.pr-opt[data-i="${wrong}"]`)).toHaveClass(/wrong/);
  await expect(page.locator(`.pr-opt[data-i="${p.answerIndex}"]`)).toHaveClass(/right/);
  await expect(page.locator(`.pr-opt[data-i="${p.answerIndex}"]`)).toHaveAttribute('aria-label', /het goede antwoord/);
  await expect(page.locator('#status')).toHaveText(`Net niet. Het goede antwoord is ${'ABCD'[p.answerIndex]}.`);
  // a wrong answer is never told in the colour of a right one
  const colour = (sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).color);
  expect(await colour('#status')).toBe(await colour('#verdict'));
});

test('patroonraam: the next puzzle comes in place, at the same level, with its own address', async ({ page }) => {
  const p = makePuzzle('e2ep0003', 'makkelijk');
  await open(page, 'e2ep0003');
  await page.locator(`.pr-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#nextBtn')).toBeFocused();
  await page.locator('#nextBtn').click();
  await expect(page).toHaveURL(/niveau=makkelijk&nr=(?!e2ep0003)[a-z0-9]+/);
  await expect(page.locator('#app')).not.toHaveAttribute('data-done', /.*/);
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#grid .pr-missing .pr-q')).toHaveText('?');
  await expect(page.locator('.pr-opt:enabled')).toHaveCount(4);
  // the new address is the puzzle: a reload shows the same grid
  const label = await page.locator('#grid .pr-cell').first().getAttribute('aria-label');
  const seed = new URL(page.url()).searchParams.get('nr');
  await page.reload();
  await expect(page.locator('#grid .pr-cell').first()).toHaveAttribute('aria-label', label);
  expect(new URL(page.url()).searchParams.get('nr')).toBe(seed);
});

test('patroonraam: keys pick (1-4, A-D) and Enter gives; the clock turns on and stays on', async ({ page }) => {
  const p = makePuzzle('e2ep0004', 'makkelijk');
  await open(page, 'e2ep0004');
  await page.locator('body').click({ position: { x: 2, y: 2 } });
  // a key picks with the focus anywhere (here on Hint): the option takes the focus, so Enter gives it
  await page.locator('#hintBtn').focus();
  await page.keyboard.press('B');
  await expect(page.locator('.pr-opt[data-i="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pr-opt[data-i="1"]')).toBeFocused();
  await expect(page.locator('#status')).toHaveText('Druk op Enter om B te kiezen.');
  await page.keyboard.press(String(p.answerIndex + 1));
  await expect(page.locator(`.pr-opt[data-i="${p.answerIndex}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#pickBtn')).toHaveText(`Kies ${'ABCD'[p.answerIndex]}`);
  await page.keyboard.press('Enter');
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#status')).not.toContainText('Hint');
  await expect(page.locator('#timer')).toBeHidden();
  await page.locator('#clockBtn').click();
  await expect(page.locator('#clockBtn')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#timer')).toBeVisible();
  await page.reload();
  await expect(page.locator('#timer')).toBeVisible();
});

test('patroonraam: Normaal and Moeilijk belong to the full version; with it, six options and more rules', async ({ page }) => {
  await page.goto('/klassiek/patroonraam/?niveau=moeilijk&nr=e2ep0005');
  await expect(page.locator('.kl-locked')).toBeVisible();
  await page.goto('/klassiek/patroonraam/?niveau=makkelijk&nr=e2ep0005');
  await expect(page.locator('#levels [data-level="normaal"][data-locked="true"]')).toBeVisible();
  await fullVersion(page);
  await open(page, 'e2ep0006', 'moeilijk');
  const p = makePuzzle('e2ep0006', 'moeilijk');
  await page.locator(`.pr-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#fact')).toHaveText('Deze puzzel had 3 regels tegelijk.');
  // one line per rule, and one for what stays the same (a direction that never turns is not named)
  const still = p.rules.some((r) => r.kind === 'const' && !(r.attr === 'rot' && !p.pointed));
  await expect(page.locator('#ruleList li')).toHaveCount(p.rules.filter((r) => r.kind !== 'const').length + (still ? 1 : 0));
});

test('patroonraam: in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('en')));
  const p = makePuzzle('e2ep0007', 'makkelijk');
  await open(page, 'e2ep0007');
  await expect(page.locator('h1')).toHaveText('Patterns');
  await expect(page.locator('#question')).toHaveText('Which square belongs at the question mark?');
  await expect(page.locator('#grid .pr-missing')).toHaveAttribute('aria-label', 'row 3, square 3: empty, the question mark');
  await expect(page.locator('.pr-opt').first()).toHaveAttribute('aria-label', /^A: \d (circle|square|triangle|star|cross|arrow|drop|half circle)/);
  await page.locator(`.pr-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Right!');
  await expect(page.locator('#ruleList li').first()).toContainText(/^(Shape|Number|Direction|Colour):/);
  await expect(page.locator('#fact')).toHaveText('This puzzle had one rule.');
  await expect(page.locator('#nextBtn')).toHaveText('Next puzzle');
});

test('patroonraam: on a phone the answered grid keeps its size; the verdict in view; one way on; Enter on a link is no answer', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fullVersion(page);
  const p = makePuzzle('e2ep0008', 'moeilijk');
  await open(page, 'e2ep0008', 'moeilijk');
  const before = (await page.locator('#grid .pr-cell').first().boundingBox()).width;
  // Enter on the back link follows the link, it does not give the picked option
  await page.locator(`.pr-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('.kl-back').first().focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await open(page, 'e2ep0008', 'moeilijk');
  await expect(page.locator('#verdict')).toBeHidden();
  await page.locator(`.pr-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toBeInViewport({ ratio: 1 });
  // the verdict at the panel's bottom edge, with as much of the grid as fits above it: two rows or more
  await page.waitForTimeout(600);
  const panel = await page.locator('#panel').boundingBox();
  const rows = await page.locator('#grid .pr-cell').evaluateAll((els, top) => els.filter((e) => e.getBoundingClientRect().top >= top - 1).length, panel.y);
  expect(rows).toBeGreaterThanOrEqual(6);
  const after = (await page.locator('#grid .pr-cell').first().boundingBox()).width;
  expect(after).toBeGreaterThanOrEqual(64);
  expect(Math.abs(after - before)).toBeLessThan(2);
  // the result card's button is the one way on; the question is no longer shown
  await expect(page.locator('#nextBtn')).toBeVisible();
  await expect(page.locator('#more')).toBeHidden();
  await expect(page.locator('#question')).toHaveCSS('position', 'absolute');
});

test('patroonraam: a phone on its side: the result beside the grid, the verdict and Volgende puzzel in view', async ({ page }) => {
  await page.setViewportSize({ width: 780, height: 360 });
  await fullVersion(page);
  const p = makePuzzle('e2ep0009', 'moeilijk');
  await open(page, 'e2ep0009', 'moeilijk');
  await page.locator(`.pr-opt[data-i="${(p.answerIndex + 1) % 6}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#nextBtn')).toBeInViewport({ ratio: 1 });
  // and inside its column, not cut at the panel's edge
  await page.waitForTimeout(600);
  const side = await page.locator('#side').boundingBox();
  const next = await page.locator('#nextBtn').boundingBox();
  expect(next.y + next.height).toBeLessThanOrEqual(side.y + side.height);
  // the grid stays put beside it
  await expect(page.locator('#grid .pr-missing')).toBeInViewport();
});

test('patroonraam: progress is kept only when the player turns it on, and forgotten when turned off', async ({ page }) => {
  const TALLY = 'honeybomb:v1:klassiek:pref:tally:patroonraam';
  const p = makePuzzle('e2ep0010', 'makkelijk');
  await open(page, 'e2ep0010');
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator(`.pr-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#status')).toHaveText('Goed! Op dit niveau: 1 van 1 goed · langste reeks 1.');
  expect(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), TALLY)).makkelijk.right).toBe(1);
  // a reload counts nothing twice
  await page.reload();
  await expect(page.locator('#status')).toHaveText('Goed! Op dit niveau: 1 van 1 goed · langste reeks 1.');
  // off: the tally is forgotten at once, and the line says only the verdict
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#status')).toHaveText('Goed!');
  expect(await page.evaluate((k) => localStorage.getItem(k), TALLY)).toBeNull();
});
