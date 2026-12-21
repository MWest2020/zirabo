// KISS (flag 'kiss', 'preview': on at localhost): one how-to card per game before the first play,
// the "?" opens it again; the small print gone for the eye (kept for screen readers); icon buttons
// with their name as label and popover; with the flag off every page as before.
// These tests start without the "seen" marks the other specs get (playwright.config.mjs).
import { test, expect } from '@playwright/test';

test.use({ serviceWorkers: 'block', storageState: { cookies: [], origins: [] } });
const START = new Date('2026-12-20T09:00:00+01:00');

async function open(page, path, { flags, lang } = {}) {
  await page.clock.install({ time: START });
  if (flags) await page.addInitScript((f) => { window.__zbTestFlags = f; }, flags);
  if (lang) await page.addInitScript((l) => { localStorage.setItem('honeybomb:v1:lang', JSON.stringify(l)); }, lang);
  // the platform's language (flag taal-en) follows Honeybomb's choice; without one, Dutch (not the browser's English)
  if (!lang) await page.addInitScript(() => { localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('nl')); });
  await page.goto(path);
}

/** Gone for the eye, there for a screen reader: in the page, with the 1px box of the sr-only rule. */
async function expectSrOnly(locator) {
  await expect(locator).toBeAttached();
  const box = await locator.boundingBox();
  expect(box, 'sr-only, not display:none').not.toBeNull();
  expect(box.width * box.height).toBeLessThanOrEqual(1);
}

const NUMBERS = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'];
async function passGate(page) {
  const text = await page.locator('#gateQuestion').textContent();
  const [, a, b] = /Hoeveel is (\S+) keer (\S+)\?/.exec(text);
  await page.locator('#gateAnswer').fill(String(NUMBERS.indexOf(a) * NUMBERS.indexOf(b)));
  await page.locator('#gateOk').click();
}

test('sudoku: the card once before the first play, the clock waits, "?" opens it again', async ({ page }) => {
  await open(page, '/klassiek/sudoku/');
  const card = page.locator('#howDialog');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('Zo werkt het');
  await expect(card.locator('.how-lines li')).toHaveCount(3);
  await page.clock.runFor(5000);
  await expect(page.locator('#timer')).toHaveText('0:00');
  await page.locator('#howOk').click();
  await expect(card).toBeHidden();
  await page.clock.runFor(3000);
  await expect(page.locator('#timer')).not.toHaveText('0:00');
  await page.reload();
  await expect(page.locator('#grid .sd-cell').first()).toBeVisible();
  await expect(page.locator('#howDialog')).toHaveCount(0);
  await page.locator('#howBtn').click();
  await expect(page.locator('#howDialog')).toBeVisible();
  // the clock stands still while the card is open from the "?", and the keys do not reach the board
  const before = await page.locator('#timer').textContent();
  const fives = await page.locator('.sd-cell', { hasText: /^5$/ }).count();
  await page.keyboard.press('5');
  await page.clock.runFor(5000);
  await expect(page.locator('#timer')).toHaveText(before);
  await expect(page.locator('.sd-cell', { hasText: /^5$/ })).toHaveCount(fives);
  await page.keyboard.press('Escape');
  await expect(page.locator('#howDialog')).toBeHidden();
  await page.clock.runFor(3000);
  await expect(page.locator('#timer')).not.toHaveText(before);
});

test('sudoku: no small print; icon buttons keep their name; at least 15px', async ({ page }, info) => {
  await open(page, '/klassiek/sudoku/');
  await page.locator('#howOk').click();
  await expect(page.locator('#app')).toHaveAttribute('data-kiss', '');
  await expect(page.locator('.kl-more .kl-hint')).toHaveCount(1);
  await expectSrOnly(page.locator('.kl-more .kl-hint'));
  await expect(page.locator('#status')).toHaveText(/^Nog \d+ vakjes\.$/);
  for (const [id, name] of [['noteBtn', 'Notities'], ['eraseBtn', 'Wissen'], ['undoBtn', 'Ongedaan']]) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('id', id);
    await expect(page.locator(`#${id} svg.kl-ico`)).toBeVisible();
    await expect(page.locator(`#${id}`)).toHaveAttribute('data-tip', name);
  }
  // the pencil still switches notes
  await page.locator('#noteBtn').click();
  await expect(page.locator('#noteBtn')).toHaveAttribute('aria-pressed', 'true');
  if (!info.project.use.hasTouch) {
    await page.locator('#eraseBtn').hover();
    await page.clock.runFor(500);
    await expect(page.locator('#zTip')).toHaveText('Wissen');
  }
  for (const sel of ['.kl-meta', '.kl-levels button', '#status', '#newPuzzle']) {
    const px = await page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(px, sel).toBeGreaterThanOrEqual(15);
  }
});

test('a long press shows the name and does not press the button', async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, 'touch only');
  await open(page, '/klassiek/sterren/');
  await page.locator('#howOk').click();
  const auto = page.locator('#autoBtn');
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  const box = await auto.boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await auto.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, clientX: at.x, clientY: at.y, bubbles: true });
  await page.clock.runFor(600);
  await expect(page.locator('#zTip')).toHaveText('Hulpkruisjes');
  await auto.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, clientX: at.x, clientY: at.y, bubbles: true });
  await auto.dispatchEvent('click');
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  // a quick tap right after a long press that sent no click does press it
  await auto.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, clientX: at.x, clientY: at.y, bubbles: true });
  await auto.dispatchEvent('pointerup', { pointerType: 'touch', isPrimary: true, clientX: at.x, clientY: at.y, bubbles: true });
  await auto.dispatchEvent('click');
  await expect(auto).toHaveAttribute('aria-pressed', 'false');
  // a finger that slides away is no long press
  await page.clock.runFor(2000);
  await expect(page.locator('#zTip')).toBeHidden();
  await auto.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, clientX: at.x, clientY: at.y, bubbles: true });
  await auto.dispatchEvent('pointermove', { pointerType: 'touch', isPrimary: true, clientX: at.x, clientY: at.y + 40, bubbles: true });
  await page.clock.runFor(600);
  await expect(page.locator('#zTip')).toBeHidden();
});

test('woordraden: the marks are on the card, not on the page; English with Honeybomb\'s English', async ({ page }) => {
  await open(page, '/klassiek/woordraden/', { lang: 'en' });
  const card = page.locator('#howDialog');
  await expect(card.locator('h2')).toHaveText('How to play');
  await expect(card.locator('.wr-tile.right')).toBeVisible();
  await expect(card.locator('.wr-tile.elsewhere')).toBeVisible();
  await expect(card.locator('.wr-tile.absent')).toBeVisible();
  await expect(card).toContainText('Right place');
  await expect(page.locator('#howOk')).toHaveText('Play');
  await page.locator('#howOk').click();
  await expectSrOnly(page.locator('.wr-legend'));
  await expect(page.locator('#howBtn')).toHaveAttribute('aria-label', 'How to play');
});

test('sterren and kruiswoord: rules on the card, the clue list folded', async ({ page }) => {
  await open(page, '/klassiek/sterren/');
  await expect(page.locator('#howDialog')).toContainText('Eén ster in elke rij');
  await page.locator('#howOk').click();
  await expectSrOnly(page.locator('#rules'));
  await page.goto('/klassiek/kruiswoord/');
  await page.locator('#howOk').click();
  const all = page.locator('#clues details.kw-all');
  await expect(all.locator('summary')).toHaveText('Alle omschrijvingen');
  await expect(page.locator('#clues .kw-li').first()).toBeHidden();
  await all.locator('summary').click();
  await expect(page.locator('#clues .kw-li').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Controleer', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hint: een letter', exact: true })).toBeVisible();
});

test('honeybomb: the "?" opens the card instead of About; the level details in the popover', async ({ page }) => {
  await open(page, '/honeybomb/?lang=nl');
  const card = page.locator('#howDialog');
  await expect(card).toBeVisible();
  await expect(card).toContainText('De klok loopt: hoe sneller, hoe meer punten.'); // the open clock
  await expect(page.locator('#howOk')).toHaveText('OK');
  await page.locator('#howOk').click();
  await expect(card).toBeHidden();
  await expectSrOnly(page.locator('#howto'));
  await expectSrOnly(page.locator('#levelInfo'));
  await expect(page.locator('#levelSwitch button[data-level="easy"]')).toHaveAttribute('data-tip', /^\d+(\/\d+)? tegels · [\d–]+ woorden$/); // the open clock: no seconds per word
  await page.locator('#aboutLink').click();
  await expect(page).not.toHaveURL(/about/);
  await expect(card).toBeVisible();
  await page.locator('#howOk').click();
  await page.reload();
  await expect(page.locator('#playBtn')).toBeVisible();
  await expect(page.locator('#howDialog')).toHaveCount(0);
});

test('home and Instellingen: no small print, the gear and Automatisch have a popover', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('#gear')).toHaveAttribute('data-tip', 'Instellingen');
  const tagline = await page.locator('.z-tagline').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(tagline).toBeGreaterThanOrEqual(15);
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('#fullBtn')).toBeVisible();
  await expectSrOnly(page.locator('#themeHint'));
  await expect(page.locator('#themeSwitch [data-choice="auto"]')).toHaveAttribute('data-tip', 'Volgt je telefoon of computer');
  await expect(page.locator('#full')).toContainText('Eén keer €1: elk niveau en het archief, in elk spel.');
  await expect(page.locator('#full')).not.toContainText('Gratis:');
});

test('the unlock card and the code card are short', async ({ page }) => {
  await open(page, '/klassiek/sudoku/');
  await page.locator('#howOk').click();
  await page.selectOption('#archive', { index: 1 });
  const dlg = page.locator('#unlockDialog');
  await expect(dlg).toContainText('Eén keer €1: elk niveau en het archief, in elk spel.');
  await expect(dlg.locator('p')).toHaveCount(1);
  await page.locator('#codeStart').click();
  await passGate(page);
  await expect(dlg.locator('.kl-steps li')).toHaveText(['Betaal €1 bij Stripe.', 'Je code staat op het scherm en in je mail.', 'Plak hem hieronder.']);
  await expect(dlg).toContainText('Een Bazibo-code werkt ook.');
  await expect(dlg.locator('#payLink')).toBeVisible();
  await expect(dlg.locator('#codeInput')).toBeVisible();
});

test('flag off: the pages as before (no card, no "?", captions and small print)', async ({ page }) => {
  await open(page, '/klassiek/sudoku/', { flags: { kiss: false } });
  await expect(page.locator('#grid .sd-cell').first()).toBeVisible();
  await expect(page.locator('#howDialog')).toHaveCount(0);
  await expect(page.locator('#howBtn')).toHaveCount(0);
  await expect(page.locator('#app')).not.toHaveAttribute('data-kiss', '');
  await expect(page.locator('#noteBtn')).toHaveText('✎ Notities');
  await expect(page.locator('.kl-more .kl-hint')).toBeVisible();
  await expect(page.locator('#status')).toContainText('cijfers gegeven');
  await page.goto('/honeybomb/?lang=nl');
  await expect(page.locator('#playBtn')).toBeVisible();
  await expect(page.locator('#howDialog')).toHaveCount(0);
  await expect(page.locator('#levelInfo')).toBeVisible();
  await page.goto('/klassiek/woordraden/');
  await expect(page.locator('.wr-legend')).toBeVisible();
  await expect(page.locator('#howBtn')).toHaveCount(0);
  await page.goto('/klassiek/sterren/');
  await expect(page.locator('#rules')).toBeVisible();
  await expect(page.locator('#hintBtn')).toHaveText('Hint');
  await page.goto('/klassiek/kruiswoord/');
  await expect(page.locator('#clues .kw-li').first()).toBeVisible();
  await expect(page.locator('#clues details')).toHaveCount(0);
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('#themeHint')).toBeVisible();
});

// ---------- KISS step 2 (Mark, 17 Dec 2026: "Dagpuzzel mag ook weg") ----------

test('KISS step 2: no Dagpuzzel on the home; a tile tap plays; Honeybomb\'s tile opens today\'s honeycomb', async ({ page }) => {
  await open(page, '/puzzels/');
  await expect(page.locator('#app')).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.z-daily')).toHaveCount(0);
  await expect(page.getByText('Dagpuzzel')).toHaveCount(0);
  await expect(page.locator('#tileHoneybomb')).toHaveAttribute('href', '/honeybomb/?lang=nl');
  await page.locator('#tileSudoku').click();
  await expect(page).toHaveURL(/\/klassiek\/sudoku\/\?niveau=makkelijk&nr=[a-z0-9]+$/);
  await page.locator('#howOk').click();
  await expect(page.locator('.sd-cell')).toHaveCount(81);
  await expect(page.locator('#dailyPuzzle')).toHaveCount(0);
  await expect(page.locator('#meta')).toHaveText('');
  await expect(page.locator('#newPuzzle')).toBeVisible();
  await expect(page.getByText('Puzzel van vandaag')).toHaveCount(0);
  await page.goBack();
  await page.locator('#tileHoneybomb').click();
  await expect(page).toHaveURL(/\/honeybomb\/\?lang=nl$/);
  await expect(page.locator('#puzzleNo')).toHaveText(/^#\d+$/);
});

test('KISS step 2: a bare game address plays a new puzzle; a higher level stays locked without the full version', async ({ page }) => {
  await open(page, '/klassiek/sterren/?niveau=10');
  await expect(page).toHaveURL(/\/klassiek\/sterren\/\?niveau=6&nr=[a-z0-9]+$/);
  await page.locator('#howOk').click();
  await expect(page.locator('#grid .st-cell')).toHaveCount(36);
  await expect(page.locator('#levels button[data-level="10"]')).toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#meta')).toHaveText('');
  // the unfinished new puzzle is what the bare address continues
  const first = page.url();
  await page.goto('/klassiek/sterren/');
  await expect(page).toHaveURL(first);
  // the archive still belongs to the full version: its locked page has no "Puzzel van vandaag"
  await page.goto('/klassiek/sterren/?niveau=6&datum=2026-12-18');
  await expect(page.locator('.kl-locked')).toContainText('Archief');
  await expect(page.locator('.kl-locked #freePuzzle')).toBeVisible();
  await expect(page.locator('.kl-locked a', { hasText: 'Puzzel van vandaag' })).toHaveCount(0);
  await page.locator('.kl-locked button', { hasText: 'Volledige versie' }).click();
  await expect(page.locator('#unlockDialog')).toContainText('Eén keer €1: elk niveau en het archief, in elk spel.');
});

test('KISS step 2: the end of a Vrij spel round offers another puzzle only', async ({ page }) => {
  await open(page, '/honeybomb/?lang=nl&nieuw=1');
  await page.locator('#howOk').click();
  await expect(page.locator('#puzzleNo')).toHaveText('Vrij spel');
  await page.locator('#playBtn').click();
  await page.clock.runFor(120_000);
  // the open clock: no fuse ends the round; Afronden does
  await expect(page.locator('#app')).toHaveAttribute('data-phase', 'go');
  await page.locator('#stopBtn').click();
  await page.clock.runFor(2000);
  await expect(page.locator('#againBtn')).toBeVisible();
  await expect(page.locator('#dailyLink')).toHaveCount(0);
});
