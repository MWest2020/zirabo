// Draaiblok (flag 'draaiblok', 'on' since 29 Dec 2026): the tile in Kijken; an item answered right and wrong; the
// reveal's end (the same figure on the example, a mirror image beside it with the dashed line); turning the
// figure by drag and by the arrow keys afterwards and putting it back; a reload keeps the place; the end card
// after six; the clock off by default; reduced motion; English; the locked levels and the flag off. The test
// makes the same series as the page (same seed).
import { test, expect } from '@playwright/test';
import { makeSeries } from '../../public/js/klassiek/draaiblok.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// Voortgang off asks once more when Groei (flag 'groei', on at localhost) holds kept days: these tests say yes
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

const open = async (page, seed, level = 'makkelijk') => {
  await page.goto(`/klassiek/draaiblok/?niveau=${level}&nr=${seed}`);
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#figLeft path').first()).toBeAttached();
};
const other = (a) => (a === 'same' ? 'mirror' : 'same');
const btn = (a) => (a === 'same' ? '#sameBtn' : '#mirrorBtn');
/** The right figure's drawing, to see whether it changed. */
const drawing = (page) => page.locator('#figRight').innerHTML();

test('draaiblok: the tile sits in Kijken and plays the free level; no clock by default', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="kijken"] #tileDraaiblok')).toBeVisible();
  await page.locator('#tileDraaiblok').click();
  await expect(page).toHaveURL(/\/klassiek\/draaiblok\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('#figLeft path').first()).toBeAttached();
  await expect(page.locator('#figRight path').first()).toBeAttached();
  await expect(page.locator('#timer')).toBeHidden();
  await expect(page.locator('#dots li')).toHaveCount(6);
  // the clock, on and off, kept on this device
  await page.locator('#clockBtn').click();
  await expect(page.locator('#timer')).toBeVisible();
  await expect(page.locator('#clockBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#timer')).toBeVisible();
  await page.locator('#clockBtn').click();
  await expect(page.locator('#timer')).toBeHidden();
});

test('draaiblok: a right and a wrong answer; the reveal ends on the example or as its mirror image; a reload keeps it', async ({ page }) => {
  const series = makeSeries('e2edb001', 'makkelijk');
  await open(page, 'e2edb001');
  await expect(page.locator('#status')).toContainText('Figuur 1 van 6');
  await page.locator(btn(series[0].answer)).click();
  await expect(page.locator('#question')).toContainText('Goed!');
  await expect(page.locator('#dots li').first()).toHaveClass(/right/);
  await expect(page.locator('#rightCap')).toHaveText(series[0].answer === 'same' ? 'Dezelfde' : 'Spiegelbeeld');
  if (series[0].answer === 'mirror') await expect(page.locator('#stage')).toHaveAttribute('data-mirror', '');
  else await expect(page.locator('#stage')).not.toHaveAttribute('data-mirror', '');
  await expect(page.locator('#sameBtn')).toBeHidden();
  await expect(page.locator('#nextBtn')).toBeFocused();
  await page.locator('#nextBtn').click();
  await expect(page.locator('#status')).toContainText('Figuur 2 van 6');
  await page.locator(btn(other(series[1].answer))).click();
  await expect(page.locator('#question')).toContainText('Net niet.');
  await expect(page.locator('#dots li').nth(1)).toHaveClass(/wrong/);
  await expect(page.locator('#dots li').nth(1)).toHaveText('✗');
  // a reload: the second item, answered, at the end of its reveal
  await page.reload();
  await expect(page.locator('#question')).toContainText('Net niet.');
  await expect(page.locator('#nextBtn')).toBeVisible();
  await expect(page.locator('#dots li').first()).toHaveText('✓');
});

test('draaiblok: after the answer the figure turns by drag and by the arrow keys; Terugzetten puts it back', async ({ page }) => {
  const series = makeSeries('e2edb002', 'makkelijk');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'e2edb002');
  // before the answer the figure does not turn
  const before = await drawing(page);
  let box = await page.locator('#figRight').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 10, { steps: 4 });
  await page.mouse.up();
  expect(await drawing(page)).toBe(before);
  await page.keyboard.press(series[0].answer === 'same' ? '1' : '2');
  await expect(page.locator('#question')).toContainText('Goed!');
  // reduced motion: the end at once; a visible line says the figure can be turned; nothing to put back yet
  await expect(page.locator('#status')).toContainText('Sleep de tweede figuur');
  await expect(page.locator('#figRight')).toHaveAttribute('aria-roledescription', 'draaibare figuur');
  await expect(page.locator('#figRight')).toHaveAttribute('role', 'application');
  await expect(page.locator('#resetBtn')).toBeDisabled();
  const end = await drawing(page);
  // the verdict may move the figure: measure it again
  box = await page.locator('#figRight').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 10, { steps: 4 });
  await page.mouse.up();
  const dragged = await drawing(page);
  expect(dragged).not.toBe(end);
  await expect(page.locator('#resetBtn')).toBeEnabled();
  await page.locator('#figRight').focus();
  await page.keyboard.press('ArrowRight');
  expect(await drawing(page)).not.toBe(dragged);
  await page.locator('#resetBtn').click();
  expect(await drawing(page)).toBe(end);
  await expect(page.locator('#resetBtn')).toBeDisabled();
  // N goes on, also with the focus on a button
  await page.locator('#nextBtn').focus();
  await page.keyboard.press('n');
  await expect(page.locator('#status')).toContainText('Figuur 2 van 6');
  await expect(page.locator('#status')).not.toContainText('Sleep');
  await expect(page.locator('#figRight')).toHaveAttribute('role', 'img');
});

test('draaiblok: six answers end the series with a card; the keys answer; a new series follows', async ({ page }) => {
  const series = makeSeries('e2edb003', 'makkelijk');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'e2edb003');
  // keep progress (off by default) to see the tally line
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'true');
  for (const [i, it] of series.entries()) {
    await page.keyboard.press(i === 0 ? (it.answer === 'same' ? 'z' : 'g') : it.answer === 'same' ? '1' : '2');
    await expect(page.locator('#question')).toContainText('Goed!');
    await page.locator('#nextBtn').click();
  }
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#endCard')).toContainText('6 van 6');
  await expect(page.locator('#endCard')).toContainText('Alles goed');
  // the method, with its source
  await expect(page.locator('#endCard #method')).toContainText('Shepard en Metzler (1971)');
  await expect(page.locator('#endCard')).not.toContainText('Tijd');
  await expect(page.locator('#status')).toContainText('Op dit niveau (dit toestel): 6 van 6 goed.');
  // the card steps aside to look at the figures; Uitslag brings it back without counting the series twice
  await expect(page.locator('#endPeek')).toHaveText('Figuren bekijken');
  await page.locator('#endPeek').click();
  await expect(page.locator('#endCard')).toHaveCount(0);
  await expect(page.locator('#status')).toContainText('Sleep de tweede figuur');
  await page.locator('#nextBtn').click();
  await expect(page.locator('#endCard')).toBeVisible();
  // and N brings it back as well
  await page.locator('#endPeek').click();
  await page.locator('body').press('n');
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#status')).toContainText('6 van 6 goed.');
  await page.reload();
  await expect(page.locator('#endCard')).toBeVisible();
  await page.locator('#endNew').click();
  await expect(page).not.toHaveURL(/nr=e2edb003/);
  await expect(page.locator('#dots li').first()).toHaveText('1');
});

test('draaiblok: a reload after the sixth answer, before Uitslag: the series counts as done, the tile starts a new one', async ({ page }) => {
  const series = makeSeries('e2edb007', 'makkelijk');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'e2edb007');
  for (const [i, it] of series.entries()) {
    await page.locator(btn(it.answer)).click();
    await expect(page.locator('#question')).toContainText('Goed!');
    if (i < series.length - 1) await page.locator('#nextBtn').click();
  }
  await page.reload();
  await expect(page.locator('#endCard')).toBeVisible();
  await page.goto('/puzzels/');
  await page.locator('#tileDraaiblok').click();
  await expect(page).toHaveURL(/\/klassiek\/draaiblok\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  expect(page.url()).not.toContain('nr=e2edb007');
  await expect(page.locator('#dots li').first()).toHaveText('1');
});

test('draaiblok: progress is kept only when the player turns it on, and forgotten when turned off', async ({ page }) => {
  const series = makeSeries('e2edb008', 'makkelijk');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 'e2edb008');
  const kept = () => page.evaluate(() => Object.keys(localStorage).filter((k) => /tally:|kijken:voortgang/.test(k)).map((k) => `${k}=${localStorage.getItem(k)}`));
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.locator(btn(series[0].answer)).click();
  await expect(page.locator('#question')).toContainText('Goed!');
  expect(await kept()).toEqual([]);
  // on: the answer after it is counted on this device
  await page.locator('#progressBtn').click();
  await page.locator('#nextBtn').click();
  await page.locator(btn(series[1].answer)).click();
  await expect(page.locator('#question')).toContainText('Goed!');
  const on = await kept();
  expect(on.some((k) => k.startsWith('honeybomb:v1:klassiek:pref:tally:draaiblok=') && k.includes('"right":1'))).toBe(true);
  // the series to its end: the tally line shows; off: gone from the page and from the device
  for (const it of series.slice(2)) {
    await page.locator('#nextBtn').click();
    await page.locator(btn(it.answer)).click();
  }
  await page.locator('#nextBtn').click();
  await expect(page.locator('#status')).toContainText('Op dit niveau (dit toestel): 5 van 5 goed.');
  await page.locator('#endPeek').click();
  await page.locator('#progressBtn').click();
  await expect(page.locator('#status')).not.toContainText('Op dit niveau');
  expect((await kept()).filter((k) => k.includes('tally:'))).toEqual([]);
});

test('draaiblok: English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('en')));
  const series = makeSeries('e2edb004', 'makkelijk');
  await open(page, 'e2edb004');
  await expect(page.locator('#sameBtn')).toHaveText('Same');
  await expect(page.locator('#mirrorBtn')).toHaveText('Mirrored');
  await expect(page.locator('#status')).toContainText('Figure 1 of 6');
  await page.locator(btn(series[0].answer)).click();
  await expect(page.locator('#question')).toContainText('Right!');
  await expect(page.locator('#nextBtn')).toHaveText('Next');
});

test('draaiblok: without the full version Normaal and Moeilijk are locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/draaiblok/?niveau=moeilijk&nr=e2edb005');
  await expect(page.locator('#figLeft path')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await open(page, 'e2edb005');
  await expect(page.locator('#levels button[data-level="normaal"][data-locked="true"]')).toHaveCount(1);
  await expect(page.locator('#levels button[data-level="moeilijk"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), draaiblok: false }; });
  await page.goto('/klassiek/draaiblok/?niveau=makkelijk&nr=e2edb005');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileDraaiblok')).toBeHidden();
});

test('draaiblok: Moeilijk with the full version plays ten-cube figures', async ({ page }) => {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
  await open(page, 'e2edb006', 'moeilijk');
  await expect(page.locator('#figLeft')).toHaveAttribute('aria-label', /10 blokjes/);
});
