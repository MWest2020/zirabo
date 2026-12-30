// Schijn (flag 'schijn', 'on' since 29 Dec 2026; Mark, mail 29 Dec 2026): the tile in Kijken; a series of six
// illusions answered right and wrong, the reveal (context gone, the two parts side by side, one sentence of
// truth and the figure's name); the slider mode by keyboard and its fact about the player's own eyes; a reload
// keeps the series; the end card; English; the clock off by default; reduced motion shows the end state at once;
// the locked levels and the flag off. The test reads the same series as the page (schijn.js, same seed).
import { test, expect } from '@playwright/test';
import { makeSeries, OPTIONS } from '../../public/js/klassiek/schijn.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// Voortgang off asks once more when Groei (flag 'groei', on at localhost) holds kept days: these tests say yes
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });

const open = async (page, seed, { level = 'makkelijk', mode } = {}) => {
  if (mode) await page.addInitScript((m) => localStorage.setItem('honeybomb:v1:klassiek:pref:schijn:mode', JSON.stringify(m)), mode);
  await page.goto(`/klassiek/schijn/?niveau=${level}&nr=${seed}`);
  await expect(page.locator('#stage line, #stage rect, #stage polygon').first()).toBeAttached();
};

test('schijn: the tile sits in Kijken and plays an easy series, without a clock', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="kijken"] #tileSchijn')).toBeVisible();
  await page.locator('#tileSchijn').click();
  await expect(page).toHaveURL(/\/klassiek\/schijn\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('#step')).toHaveText('1/6');
  await expect(page.locator('#timer')).toBeHidden();
  await expect(page.locator('#clockBtn')).toHaveAttribute('aria-pressed', 'false');
  // the clock on: the timer shows, and stays on after a reload
  await page.locator('#clockBtn').click();
  await expect(page.locator('#timer')).toBeVisible();
  await page.reload();
  await expect(page.locator('#timer')).toBeVisible();
});

test('schijn: right and wrong answers, the reveal, a reload keeps the series, the end card counts', async ({ page }) => {
  const items = makeSeries('e2es0001', 'makkelijk', 'kies');
  await open(page, 'e2es0001');
  for (const [i, it] of items.entries()) {
    await expect(page.locator('#step')).toHaveText(`${i + 1}/6`);
    await expect(page.locator('.sj-answer')).toHaveCount(OPTIONS[it.family].length);
    await expect(page.locator('#stage')).toHaveAttribute('data-family', it.family);
    // the first two right, the third wrong, then right again
    const pick = i === 2 ? (it.answer + 1) % OPTIONS[it.family].length : it.answer;
    await page.locator(`.sj-answer[data-i="${pick}"]`).click();
    await expect(page.locator('#verdict')).toHaveText(i === 2 ? 'Net niet.' : 'Goed!');
    await expect(page.locator('#stage')).toHaveAttribute('data-revealed', 'true');
    await expect(page.locator('#name')).toContainText(/illusie|contrast/i);
    await expect(page.locator('#truth')).not.toBeEmpty();
    if (i === 1) {
      await page.reload();
      await expect(page.locator('#step')).toHaveText('2/6');
      await expect(page.locator('#stage')).toHaveAttribute('data-revealed', 'true');
      await expect(page.locator('#verdict')).toHaveText('Goed!');
    }
    await page.locator('#nextBtn').click();
  }
  await expect(page.locator('#endCard')).toBeVisible();
  await expect(page.locator('#endCard')).toContainText('5 van 6');
  await page.reload();
  await expect(page.locator('#endCard')).toContainText('5 van 6');
});

test('schijn: the keys 1 to 3 answer; the truth says how it was', async ({ page }) => {
  const it = makeSeries('e2es0002', 'makkelijk', 'kies')[0];
  await open(page, 'e2es0002');
  await page.keyboard.press(String(it.answer + 1));
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#nextBtn')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#step')).toHaveText('2/6');
});

test('schijn: Schuif by keyboard: the slider moves the part, Klaar says how far from equal it was', async ({ page }) => {
  const it = makeSeries('e2es0003', 'makkelijk', 'schuif')[0];
  await open(page, 'e2es0003', { mode: 'schuif' });
  await expect(page.locator('#modes button[data-mode="schuif"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.sj-answer')).toHaveCount(0);
  const slider = page.locator('#slider');
  await expect(slider).toHaveValue(String(it.start));
  // Klaar waits for the player: the start is the page's, not a setting
  await expect(page.locator('#doneBtn')).toHaveAttribute('aria-disabled', 'true');
  // a tap says why, and nothing is given (force: Playwright itself waits for aria-disabled to go)
  await page.locator('#doneBtn').click({ force: true });
  await expect(page.locator('#hint')).toBeVisible();
  await expect(page.locator('#result')).toBeHidden();
  await slider.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#result')).toBeHidden();
  // to the equal point by the arrow keys: then the setting is exactly equal
  const steps = it.zero - it.start;
  for (let k = 0; k < Math.abs(steps); k++) await page.keyboard.press(steps > 0 ? 'ArrowRight' : 'ArrowLeft');
  await expect(slider).toHaveValue(String(it.zero));
  await expect(page.locator('#doneBtn')).not.toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('#hint')).toBeHidden();
  // Enter on the slider is Klaar
  await page.keyboard.press('Enter');
  await expect(page.locator('#truth')).toContainText('precies gelijk');
  await expect(page.locator('#stage')).toHaveAttribute('data-revealed', 'true');
  await expect(page.locator('#slide')).toBeHidden();
  // the next one: 4 stops up with the + button (2 each) is 4% too big
  await page.locator('#nextBtn').click();
  const second = makeSeries('e2es0003', 'makkelijk', 'schuif')[1];
  await expect(slider).toHaveValue(String(second.start));
  // the keyboard lands on the slider; a screen reader hears the new question
  await expect(slider).toBeFocused();
  await expect(page.locator('#status')).toContainText(await page.locator('#question').textContent());
  await expect(page.locator('#doneBtn')).toHaveAttribute('aria-disabled', 'true');
  await page.locator('#sjMore').click();
  await page.locator('#sjMore').click();
  await expect(slider).toHaveValue(String(Math.min(120, second.start + 4)));
  await page.locator('#doneBtn').click();
  await expect(page.locator('#truth')).toContainText(/Zo sterk werkte de illusie bij jou\.|Dat is de andere kant op dan de illusie werkt\./);
  await expect(page.locator('#verdict')).toHaveText('Zo zag jij het.');
});

test('schijn: Volgende at once after an answer: the reveal still on its way never lands on the next figure', async ({ page }) => {
  const items = makeSeries('e2es0007', 'makkelijk', 'kies');
  await open(page, 'e2es0007');
  await page.keyboard.press(String(items[0].answer + 1));
  await page.keyboard.press('Enter');
  await expect(page.locator('#step')).toHaveText('2/6');
  await page.waitForTimeout(400);
  await expect(page.locator('#stage')).not.toHaveAttribute('data-revealed', 'true');
  await expect(page.locator('.sj-answer')).toHaveCount(OPTIONS[items[1].family].length);
});

// Mark, mail 29 Dec 2026 13:06: "Progress bijhouden optioneel": off by default, this device only
const kept = (page) => page.evaluate(() => Object.keys(localStorage).filter((k) => /klassiek:pref:(tally:schijn|schijn:schuif)/.test(k)));

test('schijn: progress is off by default and keeps nothing; on, it counts; off again, it forgets', async ({ page }) => {
  const items = makeSeries('e2es0008', 'makkelijk', 'kies');
  await open(page, 'e2es0008');
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'false');
  await page.locator(`.sj-answer[data-i="${items[0].answer}"]`).click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  // the method and its sources, once answered; no tally anywhere
  await expect(page.locator('#method')).toBeVisible();
  await expect(page.locator('#method')).toContainText('Müller-Lyer (1889)');
  await expect(page.locator('#tallyLine')).toBeHidden();
  expect(await kept(page)).toEqual([]);
  // on: the next answer is counted and shown
  await page.locator('#progressBtn').click();
  await expect(page.locator('#progressBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#nextBtn').click();
  await page.locator(`.sj-answer[data-i="${items[1].answer}"]`).click();
  await expect(page.locator('#tallyLine')).toHaveText('Op dit niveau: 1 van 1');
  expect(await kept(page)).toEqual(['honeybomb:v1:klassiek:pref:tally:schijn']);
  // off: forgotten at once
  await page.locator('#progressBtn').click();
  await expect(page.locator('#tallyLine')).toBeHidden();
  expect(await kept(page)).toEqual([]);
});

test('schijn: Schuif keeps no settings unless progress is on', async ({ page }) => {
  await open(page, 'e2es0009', { mode: 'schuif' });
  await page.locator('#sjMore').click();
  await page.locator('#doneBtn').click();
  await expect(page.locator('#truth')).not.toContainText('Vorige keer');
  expect(await kept(page)).toEqual([]);
  await page.locator('#progressBtn').click();
  await page.locator('#nextBtn').click();
  await page.locator('#sjLess').click();
  await page.locator('#doneBtn').click();
  expect(await kept(page)).toEqual(['honeybomb:v1:klassiek:pref:schijn:schuif:makkelijk']);
});

test('schijn: reduced motion shows the end state at once, without a transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const it = makeSeries('e2es0004', 'makkelijk', 'kies')[0];
  await open(page, 'e2es0004');
  await page.locator(`.sj-answer[data-i="${it.answer}"]`).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-revealed', 'true');
  await expect(page.locator('#stage')).not.toHaveAttribute('data-animate', 'true');
  const ctx = await page.locator('#stage .sj-ctx').evaluate((g) => ({ op: getComputedStyle(g).opacity, tr: getComputedStyle(g).transitionDuration }));
  expect(Number(ctx.op)).toBeLessThan(0.3);
  expect(ctx.tr).toBe('0s');
});

test('schijn: English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"en"'));
  const it = makeSeries('e2es0005', 'makkelijk', 'kies')[0];
  await open(page, 'e2es0005');
  await expect(page.locator('h1')).toHaveText('Illusion');
  await expect(page.locator('#question')).toHaveText(/^(Which|Do the)/);
  await page.locator(`.sj-answer[data-i="${it.answer}"]`).click();
  await expect(page.locator('#verdict')).toHaveText('Right!');
  await expect(page.locator('#name')).toContainText(/illusion|contrast/i);
});

test('schijn: without the full version Normaal and Moeilijk are locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/schijn/?niveau=moeilijk&nr=e2es0006');
  await expect(page.locator('.sj-answer')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await open(page, 'e2es0006');
  await expect(page.locator('#levels button[data-level="moeilijk"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), schijn: false }; });
  await page.goto('/klassiek/schijn/?niveau=makkelijk&nr=e2es0006');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileSchijn')).toBeHidden();
});
