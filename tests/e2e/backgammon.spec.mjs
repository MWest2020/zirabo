// Backgammon (flag 'backgammon', 'preview': on at localhost; Mark, 24 Dec 2026): the tile in Bordspellen; a turn played
// by tapping at 360x780 (Mark's S23, focus on), 390x844 and 1280x800 and on a phone on its side, with the targets lit and
// the computer answering from its worker; points at least 40 px to tap on the phone; the opening throw; in from the bar
// first; the larger die when only one can be played; bearing off; undo within the turn; the hint (arrows, counted);
// a gammon to the end card with the list of throws; a match to five with the card between games; resigning; the game
// kept after a reload; keys; the locked levels; the flag off; English.
// Positions are laid in through the kept game (the page's own save).
import { test, expect } from '@playwright/test';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });
// the computer's turn without the pauses meant for the eye
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

const KEY = (level, seed) => `honeybomb:v1:klassiek:p:backgammon:${level}:x-${seed}`;
const URL = (level, seed) => `/klassiek/backgammon/?niveau=${level}&nr=${seed}`;
const START = { 24: 2, 13: 5, 8: 3, 6: 5 };

/** A side's array (its own numbering; 'bar' for the bar); what is not placed is borne off. */
function side(m) {
  const a = new Array(26).fill(0);
  for (const [k, n] of Object.entries(m)) a[k === 'bar' ? 25 : Number(k)] = n;
  a[0] = 15 - a.reduce((x, y) => x + y, 0);
  return a;
}

/** Lays a kept game in before the page starts (once per tab): your turn to play `roll` unless `extra` says otherwise. */
async function lay(page, seed, you, cpu, roll, extra = {}) {
  const state = {
    v: 1, target: 1, score: [0, 0], gameNo: 0, draws: 4, start: { s: [side(you), side(cpu)] }, phase: roll ? 'move' : 'roll', roll,
    taken: [], log: [{ g: 0, w: 'o', d: [5, 3] }, { g: 0, w: 0, d: roll ?? [5, 3] }], lastCpu: [], hints: 0, ms: 0, over: null, game: null, ...extra,
  };
  await page.addInitScript(([k, v]) => {
    if (sessionStorage.getItem('laid')) return;
    sessionStorage.setItem('laid', '1');
    localStorage.setItem(k, v);
  }, [KEY(extra.level ?? 'makkelijk', seed), JSON.stringify(state)]);
}

async function open(page, path) {
  await page.goto(path);
  await expect(page.locator('#hits .bg-hit')).toHaveCount(26);
  await expect(page.locator('#checkers .bg-ck')).not.toHaveCount(0);
}

const hit = (page, p) => page.locator(`#hits [data-p="${p}"]`);
const phase = (page) => page.locator('#app').getAttribute('data-phase');
const saved = (page, seed, level = 'makkelijk') => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY(level, seed));

/** Throws until it is your move (the opening may give the computer the first turn). */
async function untilYourMove(page) {
  for (let i = 0; i < 60; i++) {
    const ph = await phase(page);
    if (ph === 'move') return;
    if ((ph === 'open' || ph === 'roll') && await page.locator('#rollBtn').isEnabled()) await page.locator('#rollBtn').click();
    await page.waitForTimeout(250);
  }
  throw new Error('never your move');
}

/** Plays your turn by taps: a lit checker, then its first target, until Done can be tapped; then Done. */
async function playTurn(page) {
  for (let i = 0; i < 8 && !(await page.locator('#rollBtn').isEnabled()); i++) {
    if (!(await page.locator('#hits .bg-hit.go').count())) await page.locator('#hits .bg-hit.src').first().click();
    await page.locator('#hits .bg-hit.go').first().click();
  }
  await page.locator('#rollBtn').click();
}

for (const [w, h] of [[360, 780], [390, 844], [1280, 800], [844, 390]]) {
  test(`backgammon ${w}x${h}: a turn by taps with its targets lit, the computer's answer, all inside the window`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    // as cortibo.nl shows the games since 23 Dec 2026: with the focus layout
    await page.addInitScript(() => { window.__zbTestFlags = { focus: true }; });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, URL('makkelijk', `e2esize${w}`));
    await expect(page.locator('#checkers .bg-ck')).toHaveCount(30);
    await expect(page.locator('#youPipN')).toHaveText('167');
    await expect(page.locator('#themPipN')).toHaveText('167');
    await untilYourMove(page);
    await expect(page.locator('#dice .bg-die.you')).not.toHaveCount(0);
    // a lit checker: its targets lit on the board (a ghost each)
    if (!(await page.locator('#hits .bg-hit.go').count())) await page.locator('#hits .bg-hit.src').first().click();
    await expect(page.locator('#checkers .bg-ck.sel')).toHaveCount(1);
    const targets = await page.locator('#hits .bg-hit.go').count();
    expect(targets).toBeGreaterThan(0);
    await expect(page.locator('#over .bg-ghost')).toHaveCount(targets);
    await playTurn(page);
    // the computer throws and plays from its worker; then your throw
    await expect.poll(() => phase(page), { timeout: 20_000 }).toMatch(/roll|between|over/);
    await expect(page.locator('#rollBtn')).toBeEnabled();
    // the board inside the window, the tools too; on a phone held upright a point is a row of 40 px or more and a
    // checker at most 34 px
    const box = await page.locator('#board').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(w + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(h + 1);
    const tools = await page.locator('#tools').boundingBox();
    expect(tools.y + tools.height).toBeLessThanOrEqual(h + 1);
    const point = await hit(page, 13).boundingBox();
    const checker = await page.locator('#checkers .bg-ck .bg-top').first().boundingBox();
    if (w < 600) {
      expect(Math.min(point.width, point.height)).toBeGreaterThanOrEqual(40);
      expect(checker.width).toBeLessThanOrEqual(34.5);
      expect(box.height).toBeGreaterThan(box.width); // upright
    } else expect(box.width).toBeGreaterThan(box.height); // lying
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1);
    expect(errors).toEqual([]);
  });
}

test('backgammon: the tile sits in Bordspellen and opens a free game', async ({ page }) => {
  await page.goto('/puzzels/');
  const tile = page.locator('[data-section="bordspellen"] #tileBackgammon');
  await expect(tile).toBeVisible();
  await tile.click();
  await expect(page).toHaveURL(/\/klassiek\/backgammon\/\?niveau=makkelijk&nr=/);
  await expect(page.locator('#checkers .bg-ck')).toHaveCount(30);
});

test('backgammon: the opening throw, one die each; the higher one starts with both numbers', async ({ page }) => {
  await open(page, URL('makkelijk', 'e2eopen'));
  expect(await phase(page)).toBe('open');
  await expect(page.locator('#rollText')).toHaveText('Gooi');
  await page.locator('#rollBtn').click();
  await expect(page.locator('#status')).toHaveText(/^Jij \d, computer \d: (jij|de computer) begint\.$/);
  await expect(page.locator('#dice .bg-die.you')).toHaveCount(1);
  await expect(page.locator('#dice .bg-die.cpu')).toHaveCount(1);
  await expect.poll(() => phase(page), { timeout: 20_000 }).toMatch(/move|roll/);
  const kept = await saved(page, 'e2eopen');
  const open1 = kept.log.filter((e) => e.w === 'o');
  expect(open1.length).toBeGreaterThan(0);
  const [a, b] = open1[open1.length - 1].d;
  expect(a).not.toBe(b);
});

test('backgammon: a checker on the bar comes in first: only the bar is lit, only the open points', async ({ page }) => {
  // their 6 point closed (our 19): with 6-5 only the 5 brings it in, on our 20
  await lay(page, 'e2ebar', { bar: 1, 13: 5, 6: 9 }, { 6: 2, 8: 13 }, [6, 5]);
  await open(page, URL('makkelijk', 'e2ebar'));
  await expect(page.locator('#status')).toHaveText('Eerst van de bar.');
  await expect(hit(page, 25)).toHaveAttribute('aria-label', /^Bar: 1 van jou, 0 van de computer, gekozen$/);
  // in on our 20 with the 5, or on with the 6 as well (bar/20/14); never on the closed 19
  await expect(page.locator('#hits .bg-hit.go')).toHaveCount(2);
  await expect(hit(page, 20)).toHaveClass(/go/);
  await expect(hit(page, 14)).toHaveClass(/go/);
  await expect(hit(page, 19)).not.toHaveClass(/go/);
  await hit(page, 13).click();
  await expect(hit(page, 25)).toHaveAttribute('aria-label', /gekozen/);
  await hit(page, 20).click();
  await expect(hit(page, 20)).toHaveAttribute('aria-label', /^Punt 20: 1 van jou/);
  // now the 6 for any checker
  await expect(page.locator('#hits .bg-hit.src')).not.toHaveCount(0);
});

test('backgammon: only one die of two can be played: the larger it must be', async ({ page }) => {
  // our 20 and fourteen on our 1; their checkers close our 10: 20/14 or 20/16, never both
  await lay(page, 'e2elarge', { 20: 1, 1: 14 }, { 15: 2, 6: 13 }, [6, 4]);
  await open(page, URL('makkelijk', 'e2elarge'));
  await expect(hit(page, 20)).toHaveAttribute('aria-label', /gekozen/);
  await expect(page.locator('#hits .bg-hit.go')).toHaveCount(1);
  await expect(hit(page, 14)).toHaveClass(/go/);
  await hit(page, 14).click();
  await expect(page.locator('#rollBtn')).toBeEnabled();
  await expect(page.locator('#rollText')).toHaveText('Klaar');
  await expect(page.locator('#dice .bg-die.used')).toHaveCount(1);
});

test('backgammon: undo takes back a step of this turn; Klaar ends it, then there is nothing to undo', async ({ page }) => {
  await lay(page, 'e2eundo', START, START, [3, 1]);
  await open(page, URL('makkelijk', 'e2eundo'));
  await expect(page.locator('#undoBtn')).toBeDisabled();
  await expect(page.locator('#rollBtn')).toBeDisabled();
  await hit(page, 8).click();
  await expect(hit(page, 5)).toHaveClass(/go/);
  await hit(page, 5).click();
  await expect(hit(page, 8)).toHaveAttribute('aria-label', /^Punt 8: 2 van jou/);
  await expect(page.locator('#undoBtn')).toBeEnabled();
  await page.locator('#undoBtn').click();
  await expect(hit(page, 8)).toHaveAttribute('aria-label', /^Punt 8: 3 van jou/);
  await expect(hit(page, 5)).toHaveAttribute('aria-label', /^Punt 5: leeg/);
  // 8/5 6/5: the 5 point made
  await hit(page, 8).click();
  await hit(page, 5).click();
  await hit(page, 6).click();
  await hit(page, 5).click();
  await expect(hit(page, 5)).toHaveAttribute('aria-label', /^Punt 5: 2 van jou/);
  await expect(page.locator('#rollBtn')).toBeEnabled();
  await page.locator('#rollBtn').click();
  await expect(page.locator('#undoBtn')).toBeDisabled();
  await expect.poll(() => phase(page), { timeout: 20_000 }).toBe('roll');
  await expect(hit(page, 5)).toHaveAttribute('aria-label', /^Punt 5: 2 van jou/);
});

test('backgammon: a checker may go both dice at once; the game is kept and goes on after a reload', async ({ page }) => {
  await lay(page, 'e2ekeep', START, START, [6, 5]);
  await open(page, URL('makkelijk', 'e2ekeep'));
  await hit(page, 24).click();
  // 24/18, 24/19 and 24/13 in one go
  await expect(hit(page, 13)).toHaveClass(/go/);
  await hit(page, 13).click();
  await expect(hit(page, 13)).toHaveAttribute('aria-label', /^Punt 13: 6 van jou/);
  await expect(page.locator('#rollBtn')).toBeEnabled();
  await page.reload();
  await expect(hit(page, 13)).toHaveAttribute('aria-label', /^Punt 13: 6 van jou/);
  await expect(hit(page, 24)).toHaveAttribute('aria-label', /^Punt 24: 1 van jou/);
  await expect(page.locator('#rollText')).toHaveText('Klaar');
  await page.locator('#undoBtn').click();
  await expect(hit(page, 24)).toHaveAttribute('aria-label', /^Punt 24: 2 van jou/);
});

test('backgammon: bearing off into your tray; the hint shows arrows and counts', async ({ page }) => {
  await lay(page, 'e2eoff', { 6: 3, 5: 3, 4: 3, 2: 2 }, { 24: 2, 13: 5, 8: 3, 6: 5 }, [6, 5]);
  await open(page, URL('makkelijk', 'e2eoff'));
  await page.locator('#hintBtn').click();
  await expect(page.locator('#over .bg-shaft')).toHaveCount(2);
  await expect(page.locator('#status')).toHaveText('Hint: 6/af 5/af');
  expect((await saved(page, 'e2eoff')).hints).toBe(1);
  await hit(page, 6).click();
  await expect(hit(page, 0)).toHaveClass(/go/);
  await hit(page, 0).click();
  await expect(hit(page, 0)).toHaveAttribute('aria-label', /^Afgespeeld: 5 van jou/);
  await expect(page.locator('#over .bg-shaft')).toHaveCount(0);
});

test('backgammon: the last checker off with the computer none: a gammon, the end card with every throw', async ({ page }) => {
  await lay(page, 'e2ewin', { 1: 1 }, { 6: 15 }, [6, 5], { log: [{ g: 0, w: 'o', d: [5, 3] }, { g: 0, w: 0, d: [4, 4] }, { g: 0, w: 1, d: [6, 1] }, { g: 0, w: 0, d: [6, 5] }] });
  await open(page, URL('makkelijk', 'e2ewin'));
  await expect(hit(page, 1)).toHaveAttribute('aria-label', /gekozen/);
  await hit(page, 0).click();
  await page.locator('#rollBtn').click();
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('Gewonnen');
  await expect(card).toContainText('Gammon');
  await expect(card).toContainText('2 – 0');
  await expect(card.locator('#throws summary')).toHaveText('Worpen (3)');
  await card.locator('#throws summary').click();
  await expect(card.locator('.bg-throws-sum')).toHaveText('Ogen: jij 27, computer 7. Dubbel: jij 1, computer 0.');
  await expect(card.locator('.bg-throws-list li')).toHaveCount(4);
  await expect(page.locator('#tools')).toBeHidden();
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'won');
});

test('backgammon: a match to five: a won gammon is 2 – 0, the card between games, a new game with the score kept', async ({ page }) => {
  await lay(page, 'e2ematch', { 1: 1 }, { 6: 15 }, [6, 5], { target: 5 });
  await open(page, URL('makkelijk', 'e2ematch'));
  await hit(page, 0).click();
  await page.locator('#rollBtn').click();
  const card = page.locator('#endCard');
  await expect(card.locator('h2')).toHaveText('Spel gewonnen');
  await expect(card).toContainText('2 – 0');
  await expect(page.locator('#rollText')).toHaveText('Volgend spel');
  await page.reload();
  await expect(page.locator('#endCard h2')).toHaveText('Spel gewonnen');
  await page.locator('#endNew').click();
  await expect(page.locator('#endCard')).toHaveCount(0);
  expect(await phase(page)).toBe('open');
  await expect(page.locator('#checkers .bg-ck')).toHaveCount(30);
  const kept = await saved(page, 'e2ematch');
  expect(kept.score).toEqual([2, 0]);
  expect(kept.gameNo).toBe(1);
  await expect(page.locator('#matchSwitch [data-match="5"]')).toHaveAttribute('aria-pressed', 'true');
});

test('backgammon: resigning takes two taps and ends the match', async ({ page }) => {
  await lay(page, 'e2eresign', START, START, [3, 1]);
  await open(page, URL('makkelijk', 'e2eresign'));
  await page.locator('#resignBtn').click();
  await expect(page.locator('#endCard')).toHaveCount(0);
  await expect(page.locator('#status')).toHaveText('Tik nog eens op de vlag om op te geven.');
  await page.locator('#resignBtn').click();
  await expect(page.locator('#endCard h2')).toHaveText('Verloren');
  await expect(page.locator('#endCard')).toContainText('Je hebt opgegeven.');
});

test('backgammon: keys: arrows walk the points the way you play, Enter picks a checker and puts it down', async ({ page }) => {
  await lay(page, 'e2ekeys', START, START, [3, 1]);
  await open(page, URL('makkelijk', 'e2ekeys'));
  await hit(page, 13).focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  await expect(hit(page, 8)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(hit(page, 8)).toHaveAttribute('aria-label', /gekozen/);
  await page.keyboard.press('Escape');
  await expect(hit(page, 8)).not.toHaveAttribute('aria-label', /gekozen/);
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await expect(hit(page, 5)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(hit(page, 5)).toHaveAttribute('aria-label', /^Punt 5: 1 van jou/);
});

test('backgammon: Normaal and Sterk belong to the full version; Makkelijk is free; the flag off sends the player home', async ({ page }) => {
  await page.goto(URL('makkelijk', 'e2elock'));
  await expect(page.locator('#levels [data-level="makkelijk"]')).not.toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#levels [data-level="normaal"]')).toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#levels [data-level="sterk"]')).toHaveAttribute('data-locked', 'true');
  await page.goto(URL('sterk', 'e2elock'));
  await expect(page.locator('.kl-locked')).toBeVisible();
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), backgammon: false }; });
  await page.goto(URL('makkelijk', 'e2elock'));
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileBackgammon')).toBeHidden();
});

test('backgammon in English: the page, the match switch, the throw button and the notation', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"en"'));
  await lay(page, 'e2een', { 6: 3, 5: 3, 4: 3, 2: 2 }, START, [6, 5]);
  await open(page, URL('makkelijk', 'e2een'));
  await expect(page.locator('#matchSwitch')).toHaveAttribute('aria-label', 'Match');
  await expect(page.locator('#matchSwitch [data-match="5"]')).toHaveText('To 5 points');
  await expect(page.locator('#rollText')).toHaveText('Done');
  await expect(page.locator('#status')).toHaveText('You rolled 6 and 5.');
  await page.locator('#hintBtn').click();
  await expect(page.locator('#status')).toHaveText('Hint: 6/off 5/off');
  await expect(hit(page, 6)).toHaveAttribute('aria-label', /^Point 6: 3 of yours/);
});
