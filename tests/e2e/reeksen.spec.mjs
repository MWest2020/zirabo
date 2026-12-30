// Reeksen (flag 'reeksen', 'preview': on at localhost): the tile in Logica; a row of numbers or figures and a
// question mark; an option picked and given (right and wrong), the answer in the question mark, the rule in words,
// the sum and the fact; the two hints (the steps, a wrong option struck out); a reload keeps the answer; the next
// series comes in place; the keys; the clock off until asked; progress only when asked; the locked levels; English.
// The test makes the same series as the page (same seed and level).
import { test, expect } from '@playwright/test';
import { makePuzzle } from '../../public/js/klassiek/reeksen.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// Voortgang off asks once more when Groei (flag 'groei', on at localhost) holds kept days: these tests say yes
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

/** The first seed e2erkNNN at `level` whose series fits `want(p)`. */
function seedFor(level, want) {
  for (let i = 1; i < 500; i++) {
    const s = `e2erk${String(i).padStart(3, '0')}`;
    if (want(makePuzzle(s, level))) return s;
  }
  throw new Error('no seed');
}
const NUM = seedFor('makkelijk', (p) => p.kind === 'getal');
const FIG = seedFor('makkelijk', (p) => p.kind === 'figuur');

const open = async (page, seed, level = 'makkelijk') => {
  await page.goto(`/klassiek/reeksen/?niveau=${level}&nr=${seed}`);
  const p = makePuzzle(seed, level);
  await expect(page.locator('.rs-opt')).toHaveCount(p.options.length);
  await expect(page.locator('#row .rs-term')).toHaveCount(p.shown.length + 1);
  return p;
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

test('reeksen: the tile sits in Logica and plays an easy series; no clock by default', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileReeksen')).toBeVisible();
  await page.locator('#tileReeksen').click();
  await expect(page).toHaveURL(/\/klassiek\/reeksen\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('#row .rs-term')).toHaveCount(6);
  await expect(page.locator('#missing .sr-only')).toHaveText('plek 6: het vraagteken');
  // a list stays a list: its items carry their words as text, not as images
  await expect(page.locator('#row > li[role]')).toHaveCount(0);
  await expect(page.locator('.rs-opt')).toHaveCount(4);
  await expect(page.locator('#timer')).toBeHidden();
});

test('reeksen: a number series: the right answer drops in, the rule, the sum; a reload keeps it', async ({ page }) => {
  const p = await open(page, NUM);
  await expect(page.locator('#row .rs-term .sr-only').first()).toHaveText(`plek 1: ${p.shown[0]}`);
  const right = page.locator(`.rs-opt[data-i="${p.answerIndex}"]`);
  await expect(right).toContainText(String(p.answer));
  await right.click();
  await expect(right).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#result')).toBeHidden();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#missing .rs-num')).toHaveText(String(p.answer));
  await expect(page.locator('#missing .sr-only')).toHaveText(`plek 6: ${p.answer}`);
  await expect(page.locator('#ruleList li').first()).toHaveText(/^Telkens [+−]\d+\.$/);
  await expect(page.locator('#sum')).toHaveText(new RegExp(`^${p.shown.at(-1)} [+−] \\d+ = ${p.answer}$`));
  await expect(page.locator('#fact')).toHaveText('Deze reeks had één regel.');
  // no progress kept unless the player asks: the verdict only, nothing stored
  await expect(page.locator('#status')).toHaveText('Goed!');
  expect(await page.evaluate(() => localStorage.getItem('honeybomb:v1:klassiek:pref:tally:reeksen'))).toBeNull();
  await expect(page.locator('#method')).toBeVisible();
  await expect(page.locator('#method')).toContainText('Simon en Kotovsky, 1963');
  await page.reload();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator(`.rs-opt[data-i="${p.answerIndex}"]`)).toHaveClass(/right/);
  await expect(page.locator('#status')).toHaveText('Goed!');
});

test('reeksen: a figure series; a wrong answer shows the right one; hints name an attribute, then strike an option', async ({ page }) => {
  const p = await open(page, FIG);
  await expect(page.locator('#row .rs-term svg')).toHaveCount(p.shown.length);
  await expect(page.locator('#row .rs-term .sr-only').first()).toHaveText(/^plek 1: pijl (omhoog|omlaag|naar \w+), \d (stip|stippen)$/);
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toHaveText(/^Hint: kijk naar de (pijl|stippen)\.$/);
  await expect(page.locator('#steps')).toBeHidden();
  await page.locator('#hintBtn').click();
  await expect(page.locator('.rs-opt.struck')).toHaveCount(1);
  await expect(page.locator('.rs-opt.struck')).toBeDisabled();
  await expect(page.locator('#hintBtn')).toBeDisabled();
  const struck = Number(await page.locator('.rs-opt.struck').getAttribute('data-i'));
  expect(struck).not.toBe(p.answerIndex);
  const wrong = [0, 1, 2, 3].find((i) => i !== p.answerIndex && i !== struck);
  // a second tap on the same option gives it
  await page.locator(`.rs-opt[data-i="${wrong}"]`).click();
  await page.locator(`.rs-opt[data-i="${wrong}"]`).click();
  await expect(page.locator('#verdict')).toHaveText(`Net niet. Het goede antwoord is ${'ABCD'[p.answerIndex]}.`);
  await expect(page.locator(`.rs-opt[data-i="${wrong}"]`)).toHaveClass(/wrong/);
  await expect(page.locator(`.rs-opt[data-i="${p.answerIndex}"]`)).toHaveAttribute('aria-label', /het goede antwoord/);
  await expect(page.locator('#missing svg')).toHaveCount(1);
  await expect(page.locator('#ruleList li')).toHaveCount(2);
  await expect(page.locator('#sum')).toBeHidden();
  // a wrong answer is never told in the colour of a right one
  const colour = (sel) => page.locator(sel).evaluate((e) => getComputedStyle(e).color);
  expect(await colour('#status')).toBe(await colour('#verdict'));
});

test('reeksen: the first hint of a number series names the steps; the second shows them, said too, and strikes an option', async ({ page }) => {
  const p = await open(page, NUM);
  await expect(page.locator('#steps')).toBeHidden();
  await page.locator('#hintBtn').click();
  // the first hint gives no numbers (on an easy row the steps would be the answer)
  await expect(page.locator('#status')).toHaveText('Hint: kijk naar de stappen ertussen.');
  await expect(page.locator('#steps')).toBeHidden();
  await page.locator('#hintBtn').click();
  const d = p.shown[1] - p.shown[0];
  await expect(page.locator('#steps')).toBeVisible();
  await expect(page.locator('#steps')).toContainText(`Stappen: ${d > 0 ? '+' : '−'}${Math.abs(d)}`);
  await expect(page.locator('#status')).toHaveText(/^Hint: kijk naar de stappen ertussen\. Stappen: [+−]\d+(, [+−]\d+){3}\. Hint: [A-D] valt af\.$/);
  await expect(page.locator('.rs-opt.struck')).toHaveCount(1);
  // a reload keeps the hints
  await page.reload();
  await expect(page.locator('#steps')).toBeVisible();
});

test('reeksen: the next series comes in place, at the same level, with its own address', async ({ page }) => {
  const p = await open(page, NUM);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#nextBtn')).toBeFocused();
  await page.locator('#nextBtn').click();
  await expect(page).toHaveURL(new RegExp(`niveau=makkelijk&nr=(?!${NUM})[a-z0-9]+`));
  await expect(page.locator('#app')).not.toHaveAttribute('data-done', /.*/);
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#missing .rs-q')).toHaveText('?');
  await expect(page.locator('.rs-opt:enabled')).toHaveCount(4);
  const label = await page.locator('#row .rs-term .sr-only').first().textContent();
  const seed = new URL(page.url()).searchParams.get('nr');
  await page.reload();
  await expect(page.locator('#row .rs-term .sr-only').first()).toHaveText(label);
  expect(new URL(page.url()).searchParams.get('nr')).toBe(seed);
});

test('reeksen: keys pick (1-4, A-D) and Enter gives; the clock turns on and stays on', async ({ page }) => {
  const p = await open(page, NUM);
  await page.locator('#hintBtn').focus();
  await page.keyboard.press('B');
  await expect(page.locator('.rs-opt[data-i="1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.rs-opt[data-i="1"]')).toBeFocused();
  await expect(page.locator('#status')).toHaveText('Druk op Enter om B te kiezen.');
  await page.keyboard.press(String(p.answerIndex + 1));
  await expect(page.locator('#pickBtn')).toHaveText(`Kies ${'ABCD'[p.answerIndex]}`);
  await page.keyboard.press('Enter');
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#timer')).toBeHidden();
  await page.locator('#clockBtn').click();
  await expect(page.locator('#clockBtn')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#timer')).toBeVisible();
  await page.reload();
  await expect(page.locator('#timer')).toBeVisible();
});

test('reeksen: progress is kept only when the player turns it on, and forgotten when turned off', async ({ page }) => {
  const p = await open(page, NUM);
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#status')).toHaveText('Goed! Op dit niveau: 1 van 1 goed · het vaakst op rij goed: 1.');
  expect(await page.evaluate(() => localStorage.getItem('honeybomb:v1:klassiek:pref:tally:reeksen'))).toContain('"right":1');
  await page.locator('#progressBtn').click();
  await expect(page.locator('#status')).toHaveText('Goed!');
  expect(await page.evaluate(() => localStorage.getItem('honeybomb:v1:klassiek:pref:tally:reeksen'))).toBeNull();
});

test('reeksen: Voortgang turned on after an answer adds no "0 van 0"', async ({ page }) => {
  const p = await open(page, NUM);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await page.locator('#progressBtn').click();
  await expect(page.locator('#status')).toHaveText('Goed!');
});

test('reeksen: Normaal and Moeilijk belong to the full version; with it, six options and two interleaved series', async ({ page }) => {
  await page.goto('/klassiek/reeksen/?niveau=moeilijk&nr=e2erk001');
  await expect(page.locator('.kl-locked')).toBeVisible();
  await page.goto(`/klassiek/reeksen/?niveau=makkelijk&nr=${NUM}`);
  await expect(page.locator('#levels [data-level="normaal"][data-locked="true"]')).toBeVisible();
  await fullVersion(page);
  const seed = seedFor('moeilijk', (q) => q.kind === 'getal' && q.rule.type === 'weave');
  const p = await open(page, seed, 'moeilijk');
  await expect(page.locator('#row .rs-term')).toHaveCount(8);
  // the hint of two interleaved series marks places 1, 3, 5 … (the steps between neighbours would mix them)
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toHaveText('Hint: kijk naar elk tweede getal (plek 1, 3, 5 … en plek 2, 4, 6 …).');
  await expect(page.locator('#steps')).toBeHidden();
  await expect(page.locator('#row .rs-term.rs-odd')).toHaveCount(4);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#ruleList li').first()).toHaveText(/^Twee reeksen door elkaar: op plek 1, 3, 5 … telkens .+; op plek 2, 4, 6 … telkens .+\.$/);
  await expect(page.locator('#sum')).toHaveText(new RegExp(`^Twee plekken terug stond ${p.shown.at(-2)}: .* = ${p.answer}$`));
  await expect(page.locator('#fact')).toHaveText('Deze reeks had twee regels door elkaar.');
});

test('reeksen: the flag off sends the player home', async ({ page }) => {
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), reeksen: false }; });
  await page.goto(`/klassiek/reeksen/?niveau=makkelijk&nr=${NUM}`);
  await expect(page).toHaveURL(/\/puzzels\/$/);
});

test('reeksen: in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('en')));
  const p = await open(page, FIG);
  await expect(page.locator('h1')).toHaveText('Sequences');
  await expect(page.locator('#question')).toHaveText('What goes where the question mark is?');
  await expect(page.locator('#missing .sr-only')).toHaveText('place 6: the question mark');
  await expect(page.locator('.rs-opt').first()).toHaveAttribute('aria-label', /^A: arrow (up|down|to the \w+|\w+ and to the \w+), \d dots?$/);
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Right!');
  await expect(page.locator('#fact')).toHaveText('This series had one rule.');
  await expect(page.locator('#nextBtn')).toHaveText('Next series');
  await expect(page.locator('#method')).toContainText('Simon and Kotovsky, 1963');
});

test('reeksen: on a phone the answered row keeps its size; the verdict in view; one way on', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await fullVersion(page);
  const seed = seedFor('moeilijk', (q) => q.kind === 'figuur');
  const p = await open(page, seed, 'moeilijk');
  const before = (await page.locator('#row .rs-term').first().boundingBox()).width;
  expect(before).toBeGreaterThanOrEqual(52);
  // every option at least 44 px
  for (const b of await page.locator('.rs-opt').all()) {
    const box = await b.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.locator(`.rs-opt[data-i="${p.answerIndex}"]`).click();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(600);
  const after = (await page.locator('#row .rs-term').first().boundingBox()).width;
  expect(Math.abs(after - before)).toBeLessThan(2);
  await expect(page.locator('#nextBtn')).toBeVisible();
  await expect(page.locator('#more')).toBeHidden();
  // no sideways scroll
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
