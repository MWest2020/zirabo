// Schenken (flag 'schenken', 'preview': on at localhost): the tile in Klassiekers plays at once; a
// pour that does not fit does nothing; undo and Opnieuw; every layer has its shape; solving a puzzle
// by tapping (desktop and touch) with the solver's pours; 6 colours locked; flag off goes home.
import { test, expect } from '@playwright/test';
import { generateSchenken, solve, COLOURS, pourAmount } from '../../public/js/klassiek/schenken.js';

const START = new Date('2026-12-20T09:00:00+01:00');
test.use({ serviceWorkers: 'block' });

async function open(page, path, flags) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  await page.goto(path);
}

const tube = (page, i) => page.locator(`.sc-tube[data-i="${i}"]`);
const seedOf = (url) => new URL(url).searchParams.get('nr');

/** The first pour from the puzzle's start that does not fit: [from, to]. */
function badPour(tubes) {
  for (let f = 0; f < tubes.length; f++) for (let t = 0; t < tubes.length; t++) {
    if (f !== t && tubes[f].length && tubes[t].length && !pourAmount(tubes, f, t)) return [f, t];
  }
  return null;
}

test('schenken: the tile in Klassiekers plays 4 colours at once; shapes, a refused pour, undo, Opnieuw; solved by tapping', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('[data-section="klassiekers"] .z-section-title')).toHaveText('Klassiekers');
  await expect(page.locator('[data-section="klassiekers"] #tileSchenken')).toBeVisible();
  await page.locator('#tileSchenken').click();
  await expect(page).toHaveURL(/\/klassiek\/schenken\/\?niveau=4&nr=[a-z0-9]+$/);
  const seed = seedOf(page.url());
  const p = generateSchenken(seed, '4');
  await expect(page.locator('.sc-tube')).toHaveCount(6);
  await expect(page.locator('#levels button[aria-pressed="true"]')).toHaveText(/4 kleuren/);
  // no archive and no puzzle of the day: an endless game
  await expect(page.locator('#archive')).toHaveCount(0);

  // every layer carries its shape, and the tube's name says colour and shape
  await expect(page.locator('.sc-layer')).toHaveCount(16);
  await expect(page.locator('.sc-layer svg.sc-shape')).toHaveCount(16);
  const first = p.tubes[0].map((c) => `${COLOURS[c].name} ${COLOURS[c].shape}`).join(', ');
  await expect(tube(page, 0)).toHaveAttribute('aria-label', `Buis 1: van onder naar boven ${first}`);
  await expect(tube(page, 5)).toHaveAttribute('aria-label', 'Buis 6: leeg');

  // a pour that does not fit does nothing
  const bad = badPour(p.tubes);
  if (bad) {
    const before = await page.locator('#tubes').getAttribute('aria-label');
    const labels = await page.locator('.sc-tube').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    await tube(page, bad[0]).click();
    await expect(tube(page, bad[0])).toHaveAttribute('aria-pressed', 'true');
    await tube(page, bad[1]).click();
    await expect(page.locator('#status')).toHaveText('Dat past daar niet.');
    expect(await page.locator('.sc-tube').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).toEqual(labels);
    await expect(page.locator('#moves')).toHaveText('0 zetten');
    expect(await page.locator('#tubes').getAttribute('aria-label')).toBe(before);
  }

  // a pour, undo, a pour, Opnieuw, undo of Opnieuw
  const moves = solve(p.tubes);
  const [f0, t0] = moves[0];
  await tube(page, f0).click();
  await tube(page, t0).click();
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await page.locator('#undoBtn').click();
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  await expect(page.locator('.sc-tube[data-i="' + t0 + '"] .sc-layer')).toHaveCount(p.tubes[t0].length);
  await tube(page, f0).click();
  await tube(page, t0).click();
  await page.locator('#restartBtn').click();
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  await expect(page.locator('#status')).toContainText('Opnieuw begonnen');
  await page.locator('#undoBtn').click();
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await page.locator('#undoBtn').click();

  // solve it with the solver's pours (taps on touch, clicks on desktop)
  for (const [f, t] of moves) {
    await tube(page, f).click();
    await tube(page, t).click();
  }
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#doneCard')).toBeVisible();
  await expect(page.locator('#doneLine')).toHaveText(new RegExp(`^Opgelost in ${moves.length} zetten, \\d+:\\d\\d\\.$`));
  await expect(page.locator('.sc-tube.full')).toHaveCount(4);
  // the card's "Nieuwe puzzel" starts a fresh one
  await page.locator('#doneNew').click();
  await expect(page).toHaveURL(/niveau=4&nr=/);
  expect(seedOf(page.url())).not.toBe(seed);
  await expect(page.locator('#doneCard')).toBeHidden();
});

test('schenken: the keyboard picks and pours; progress survives a reload', async ({ page }, info) => {
  test.skip(!!info.project.use.hasTouch, 'keyboard on desktop');
  await open(page, '/klassiek/schenken/?niveau=4&nr=keys1234');
  const p = generateSchenken('keys1234', '4');
  const [f, t] = solve(p.tubes)[0];
  await expect(page.locator('.sc-tube')).toHaveCount(6);
  await page.keyboard.press(String(f + 1));
  await expect(tube(page, f)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(tube(page, f)).toHaveAttribute('aria-pressed', 'false');
  // arrows move the focus between the tubes, Enter picks and pours
  await tube(page, 0).focus();
  for (let i = 0; i < f; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(tube(page, f)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press(String(t + 1));
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await page.keyboard.press('Control+z');
  await expect(page.locator('#moves')).toHaveText('0 zetten');
  await page.keyboard.press(String(f + 1));
  await page.keyboard.press(String(t + 1));
  await page.reload();
  await expect(page.locator('#moves')).toHaveText('1 zet');
  await expect(page.locator('#undoBtn')).toBeEnabled();
});

test('schenken: 6 colours and more belong to the full version', async ({ page }) => {
  await open(page, '/klassiek/schenken/?niveau=4&nr=lock1234');
  await expect(page.locator('#levels button[data-level="6"]')).toHaveAttribute('data-locked', 'true');
  await page.locator('#levels button[data-level="6"]').click();
  await expect(page.locator('#unlockDialog')).toContainText('Volledige versie');
  await page.goto('/klassiek/schenken/?niveau=10&nr=abcd1234');
  await expect(page.locator('.kl-locked')).toContainText('volledige versie');
});

test('schenken: with the flag off the tile is gone and the page goes home', async ({ page }) => {
  await open(page, '/puzzels/', { schenken: false });
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#tileSchenken')).toBeHidden();
  await page.goto('/klassiek/schenken/');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
