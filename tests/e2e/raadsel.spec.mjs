// Raadsel (flag 'raadsel', 'preview' since 25 Dec 2026): the tile in Logica; a riddle read, an answer picked and
// given (right and wrong), the explanation and the sentence that gives it away; the two hints; a reload keeps the answer; the next
// riddle is another one; the keys; English; the locked levels and the flag off. The test picks the same riddle as
// the page (same seed, nothing seen yet).
import { test, expect } from '@playwright/test';
import { pickRiddle } from '../../public/js/klassiek/raadsel.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });

const open = async (page, seed) => {
  await page.goto(`/klassiek/raadsel/?niveau=makkelijk&nr=${seed}`);
  await expect(page.locator('.rd-opt')).toHaveCount(4);
};

test('raadsel: the tile sits in Logica and plays an easy riddle', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileRaadsel')).toBeVisible();
  await page.locator('#tileRaadsel').click();
  await expect(page).toHaveURL(/\/klassiek\/raadsel\/\?niveau=makkelijk&nr=[a-z0-9]+/);
  await expect(page.locator('.rd-opt')).toHaveCount(4);
  await expect(page.locator('#story li').first()).toBeVisible();
});

test('raadsel: the right answer: the verdict, the key sentence lit, the explanation; a reload keeps it', async ({ page }) => {
  const r = pickRiddle('e2er0001', 'makkelijk');
  await open(page, 'e2er0001');
  await expect(page.locator('#title')).toHaveText(r.nl.title);
  await expect(page.locator('#story li')).toHaveCount(r.nl.story.length);
  // a tap picks (nothing given yet), "Kies" gives it
  await page.locator(`.rd-opt[data-i="${r.nl.answer}"]`).click();
  await expect(page.locator(`.rd-opt[data-i="${r.nl.answer}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#result')).toBeHidden();
  await page.locator('#pickBtn').click();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#explain')).toContainText(r.nl.explain);
  await expect(page.locator('#explain .rd-quote')).toHaveText(r.nl.story[r.key]);
  await expect(page.locator(`.rd-opt[data-i="${r.nl.answer}"]`)).toHaveClass(/right/);
  await expect(page.locator(`#story li[data-i="${r.key}"]`)).toHaveClass(/key/);
  await expect(page.locator('.rd-opt:disabled')).toHaveCount(4);
  await expect(page.locator('#status')).toContainText('Goed: 1 van 1');
  await page.reload();
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await expect(page.locator('#status')).toContainText('Goed: 1 van 1');
});

test('raadsel: hints light the sentence, then strike a wrong answer; a wrong answer shows the right one; the next riddle is another', async ({ page }) => {
  const r = pickRiddle('e2er0002', 'makkelijk');
  await open(page, 'e2er0002');
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toContainText('Hint');
  await expect(page.locator('.rd-opt.struck')).toHaveCount(0);
  await page.locator('#hintBtn').click();
  await expect(page.locator('.rd-opt.struck')).toHaveCount(1);
  await expect(page.locator('.rd-opt.struck')).toBeDisabled();
  await expect(page.locator('#story li.key')).toHaveCount(0);
  await page.locator('#hintBtn').click();
  await expect(page.locator(`#story li[data-i="${r.key}"]`)).toHaveClass(/key/);
  await expect(page.locator('#status')).toContainText(`zin ${r.key + 1}`);
  await expect(page.locator('#hintBtn')).toBeDisabled();
  const struck = Number(await page.locator('.rd-opt.struck').getAttribute('data-i'));
  const pick = [0, 1, 2, 3].find((i) => i !== r.nl.answer && i !== struck);
  // a second tap on the same answer gives it too
  await page.locator(`.rd-opt[data-i="${pick}"]`).click();
  await page.locator(`.rd-opt[data-i="${pick}"]`).click();
  await expect(page.locator('#verdict')).toContainText('Net niet');
  await expect(page.locator(`.rd-opt[data-i="${pick}"]`)).toHaveClass(/wrong/);
  await expect(page.locator(`.rd-opt[data-i="${r.nl.answer}"]`)).toHaveClass(/right/);
  await page.locator('#nextBtn').click();
  await expect(page.locator('.rd-opt:enabled')).toHaveCount(4);
  await expect(page.locator('#title')).not.toHaveText(r.nl.title);
});

test('raadsel: the keys answer (1 to 4, A to D); English reads the English story', async ({ page }) => {
  const r = pickRiddle('e2er0003', 'makkelijk');
  await open(page, 'e2er0003');
  await page.keyboard.press(String(r.nl.answer + 1));
  await expect(page.locator('#pickBtn')).toHaveText(`Kies ${['A', 'B', 'C', 'D'][r.nl.answer]}`);
  await page.keyboard.press('Enter');
  await expect(page.locator('#verdict')).toHaveText('Goed!');
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"en"'));
  await page.goto('/klassiek/raadsel/?niveau=makkelijk&nr=e2er0004');
  const e = pickRiddle('e2er0004', 'makkelijk', [r.id]);
  await expect(page.locator('#title')).toHaveText(e.en.title);
  await page.keyboard.press(['A', 'B', 'C', 'D'][e.en.answer].toLowerCase());
  await page.keyboard.press('Enter');
  await expect(page.locator('#verdict')).toHaveText('Right!');
});

test('raadsel: without the full version Normaal and Moeilijk are locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/raadsel/?niveau=moeilijk&nr=e2er0005');
  await expect(page.locator('.rd-opt')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await open(page, 'e2er0005');
  await expect(page.locator('#levels button[data-level="moeilijk"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), raadsel: false }; });
  await page.goto('/klassiek/raadsel/?niveau=makkelijk&nr=e2er0005');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileRaadsel')).toBeHidden();
});
