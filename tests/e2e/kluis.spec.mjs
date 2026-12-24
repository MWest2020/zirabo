// Kluis (flag 'kluis', 'preview': on at localhost): the tile in Logica; laying symbols by tap, a place
// tapped, Wissen, a repeat refused in 1×, a symbol crossed out on the tray, Probeer refused on a half row, the answer's marks; the 2×
// variant; a hint that fits; cracked to the end card by taps and by keys, kept after a reload; the code
// shown after the level's wrong rows (7 at 4 of 6); a mark per place on each played symbol (Mark, 24 Dec 2026);
// the locked 6 of 8; the flag off. The test makes the same code as the page.
import { test, expect } from '@playwright/test';
import { makeCode, score, fits, rowsOf } from '../../public/js/klassiek/kluis.js';
import { withoutFocus } from './flags.mjs';

// the page without the focus layout (flag 'focus' forced off for this spec; tests/e2e/flags.mjs)
withoutFocus(test);
test.use({ serviceWorkers: 'block' });

async function open(page, path) {
  await page.goto(path);
  await expect(page.locator('.ks-row.now .ks-slot').first()).toBeVisible();
}

/** The full version, the preview way: the config's unlock in stub mode and the device marked open. */
async function fullVersion(page) {
  await page.route('**/config.json', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.platform.unlock.mode = 'stub';
    await r.fulfill({ response: res, json: j });
  });
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:unlock', JSON.stringify({ kind: 'preview' })));
}

const key = (page, s) => page.locator(`#tray .ks-key[data-s="${s}"]`);
const slot = (page, i) => page.locator(`.ks-row.now .ks-slot[data-i="${i}"]`);
const lay = async (page, guess) => { for (const s of guess) await key(page, s).click(); };

/** A guess of the right shape that is not the code (1×: no repeats). */
const wrongGuess = (code, syms) => {
  const g = Array.from({ length: syms }, (_, k) => k).filter((s) => !code.includes(s)).concat(code).slice(0, code.length);
  return g.join() === code.join() ? g.reverse() : g;
};

test('kluis: the tile sits in Logica and plays the free 4 of 6', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="logica"] #tileKluis')).toBeVisible();
  await page.locator('#tileKluis').click();
  await expect(page).toHaveURL(/\/klassiek\/kluis\/\?niveau=4&nr=[a-z0-9]+/);
  await expect(page.locator('.ks-row')).toHaveCount(rowsOf('4'));
  await expect(page.locator('.ks-row.now .ks-slot')).toHaveCount(4);
  await expect(page.locator('#tray .ks-key')).toHaveCount(6);
});

test('kluis: laying, a place tapped, Wissen, a repeat refused, a half row refused, the answer and a reload', async ({ page }) => {
  const code = makeCode('e2e00001', '4', 'u');
  await open(page, '/klassiek/kluis/?niveau=4&nr=e2e00001');
  await expect(page.locator('#variants button[data-variant="u"]')).toHaveAttribute('aria-pressed', 'true');
  await key(page, 0).click();
  await key(page, 1).click();
  await expect(slot(page, 0).locator('.ks-sym.s0')).toHaveCount(1);
  await expect(slot(page, 1).locator('.ks-sym.s1')).toHaveCount(1);
  await expect(slot(page, 2)).toHaveClass(/next/);
  // 1×: a symbol already in the row is faded and refused
  await expect(key(page, 0)).toHaveClass(/used/);
  await key(page, 0).click();
  await expect(page.locator('#status')).toContainText('staat al in deze rij');
  await expect(slot(page, 2).locator('.ks-sym')).toHaveCount(0);
  // a half row: Probeer says what is missing
  await page.locator('#tryBtn').click();
  await expect(page.locator('#status')).toContainText('Vul eerst alle 4 plekken');
  await expect(page.locator('.ks-row.played')).toHaveCount(0);
  // a tap on a laid place takes it out; Wissen takes the one before the chosen place
  await slot(page, 0).click();
  await expect(slot(page, 0).locator('.ks-sym')).toHaveCount(0);
  await expect(slot(page, 0)).toHaveClass(/next/);
  await key(page, 3).click();
  await page.locator('#eraseBtn').click();
  await expect(slot(page, 0).locator('.ks-sym')).toHaveCount(1);
  await expect(slot(page, 1).locator('.ks-sym')).toHaveCount(0);
  await page.locator('#eraseBtn').click();
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(0);

  // a full row: the answer as dots and rings, the same as the rules say
  const guess = wrongGuess(code, 6);
  await lay(page, guess);
  await page.locator('#tryBtn').click();
  const s = score(code, guess);
  const row = page.locator('.ks-row.played').first();
  // each place its own mark, on its own symbol: hit, near (elsewhere) or miss, with the words for a screen reader
  const WORD = { hit: 'goede plek', near: 'zit elders in de code', miss: 'niet in de code' };
  for (const [i, m] of s.marks.entries()) {
    const kind = ['miss', 'near', 'hit'][m];
    await expect(row.locator('.ks-slot').nth(i)).toHaveClass(new RegExp(`\\b${kind}\\b`));
    await expect(row.locator('.ks-slot').nth(i)).toHaveAttribute('aria-label', new RegExp(`: ${WORD[kind]}$`));
  }
  await expect(row.locator('.ks-slot.hit')).toHaveCount(s.exact);
  await expect(row.locator('.ks-slot.near')).toHaveCount(s.near);
  await expect(row.locator('.ks-fb')).toHaveCount(0);
  await expect(page.locator('#status')).toContainText(`${s.exact} op de goede plek, ${s.near} elders in de code`);
  await expect(page.locator('#status')).toContainText(`Nog ${rowsOf('4') - 1} pogingen`);
  await expect(page.locator('.ks-row.now')).toHaveAttribute('data-row', '1');
  // half of the next row and a reload: both kept
  await key(page, guess[0]).click();
  await page.reload();
  await expect(page.locator('.ks-row.played')).toHaveCount(1);
  await expect(slot(page, 0).locator(`.ks-sym.s${guess[0]}`)).toHaveCount(1);
});

test('kluis: a long press crosses a symbol out on the tray (a right click and Shift + its number too); kept, and still layable', async ({ page }) => {
  await open(page, '/klassiek/kluis/?niveau=4&nr=e2e00003');
  // a right click: crossed out, nothing laid, the browser's menu kept shut
  await key(page, 2).click({ button: 'right' });
  await expect(key(page, 2)).toHaveClass(/out/);
  await expect(key(page, 2)).toHaveAttribute('aria-label', /weggestreept/);
  await expect(page.locator('#status')).toContainText('niet in de code');
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(0);
  // Shift + its number: out, and back
  await page.keyboard.press('Shift+Digit4');
  await expect(key(page, 3)).toHaveClass(/out/);
  await page.keyboard.press('Shift+Digit4');
  await expect(key(page, 3)).not.toHaveClass(/out/);
  // a long press: crossed out, and its click lays nothing
  const box = await key(page, 0).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(800);
  await page.mouse.up();
  await expect(key(page, 0)).toHaveClass(/out/);
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(0);
  // a short tap still lays, also a crossed-out symbol
  await key(page, 2).click();
  await expect(slot(page, 0).locator('.ks-sym.s2')).toHaveCount(1);
  await expect(key(page, 2)).toHaveClass(/out/);
  // kept after a reload
  await page.reload();
  await expect(key(page, 0)).toHaveClass(/out/);
  await expect(key(page, 2)).toHaveClass(/out/);
  await expect(key(page, 3)).not.toHaveClass(/out/);
});

test('kluis: 2× lets a symbol repeat; the choice is kept per level; a hint fits every answer', async ({ page }) => {
  const code = makeCode('e2e00002', '4', 'd');
  await open(page, '/klassiek/kluis/?niveau=4&nr=e2e00002');
  await page.locator('#variants button[data-variant="d"]').click();
  await expect(page.locator('#app')).toHaveAttribute('data-variant', 'd');
  await expect(page.locator('#variants button[data-variant="d"]')).toHaveAttribute('aria-pressed', 'true');
  await key(page, 2).click();
  await key(page, 2).click();
  await expect(key(page, 2)).not.toHaveClass(/used/);
  await expect(page.locator('.ks-row.now .ks-sym.s2')).toHaveCount(2);
  await key(page, 2).click();
  await key(page, 2).click();
  await page.locator('#tryBtn').click();
  const rows = [{ guess: [2, 2, 2, 2], ...score(code, [2, 2, 2, 2]) }];
  if (rows[0].exact === 4) return; // the code itself (one in 1,296)
  await page.locator('#hintBtn').click();
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(4);
  const hinted = await page.locator('.ks-row.now .ks-sym').evaluateAll((els) => els.map((e) => Number(/s(\d)/.exec(e.getAttribute('class'))[1])));
  expect(fits(hinted, rows)).toBe(true);
  await expect(page.locator('#status')).toContainText('Hint');
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-variant', 'd');
  await expect(page.locator('.ks-row.played')).toHaveCount(1);
});

test('kluis: cracked by taps to the end card; a reload keeps it cracked', async ({ page }) => {
  const code = makeCode('e2e00003', '4', 'u');
  await open(page, '/klassiek/kluis/?niveau=4&nr=e2e00003');
  await lay(page, wrongGuess(code, 6));
  await page.locator('#tryBtn').click();
  await lay(page, code);
  await page.locator('#tryBtn').click();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'won');
  await expect(page.locator('#status')).toContainText('Gekraakt in 2 pogingen');
  await expect(page.locator('#endCard h2')).toHaveText('Gekraakt');
  await expect(page.locator('#endCard')).toContainText(`2 / ${rowsOf('4')}`);
  await expect(page.locator('.ks-row.played').last().locator('.ks-slot.hit')).toHaveCount(4);
  await page.locator('#endPeek').click();
  await expect(page.locator('#endCard')).toHaveCount(0);
  await expect(page.locator('#tray .ks-key').first()).toBeDisabled();
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'won');
});

test('kluis: the keys play (digits, Backspace, arrows, Enter) at 5 of 7', async ({ page }) => {
  await fullVersion(page);
  const code = makeCode('e2e00004', '5', 'u');
  await open(page, '/klassiek/kluis/?niveau=5&nr=e2e00004');
  await expect(page.locator('#tray .ks-key')).toHaveCount(7);
  await page.keyboard.press(String(code[0] + 1));
  await page.keyboard.press('Backspace');
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(0);
  // a digit above the symbols does nothing
  await page.keyboard.press('9');
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(0);
  for (const s of code) await page.keyboard.press(String(s + 1));
  await page.keyboard.press('ArrowLeft');
  await expect(slot(page, 3)).toHaveClass(/next/);
  await page.keyboard.press('Enter');
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'won');
  await expect(page.locator('#endCard h2')).toHaveText('Gekraakt');
});

test('kluis: Enter plays a full row with the focus on a tray symbol; the status reads every place\'s mark; a place keeps the focus', async ({ page }) => {
  const code = makeCode('e2e00007', '4', 'u');
  await open(page, '/klassiek/kluis/?niveau=4&nr=e2e00007');
  const guess = wrongGuess(code, 6);
  await lay(page, guess);
  await key(page, guess[3]).focus(); // where a click leaves it (Chromium, Firefox)
  await page.keyboard.press('Enter');
  await expect(page.locator('.ks-row.played')).toHaveCount(1);
  const s = score(code, guess);
  const WORD = { 2: 'goede plek', 1: 'zit elders in de code', 0: 'niet in de code' };
  const spoken = page.locator('#status .sr-only');
  await expect(spoken).toHaveCount(1);
  for (const m of s.marks) await expect(spoken).toContainText(WORD[m]);
  await expect(page.locator('#status')).toContainText(`${s.exact} op de goede plek, ${s.near} elders in de code`);
  // with places left, Enter on a tray symbol lays it (the button's own)
  await key(page, guess[0]).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.ks-row.now .ks-slot.set')).toHaveCount(1);
  await expect(page.locator('.ks-row.played')).toHaveCount(1);
  // a place chosen by keyboard: the focus stays on the board, on the chosen place
  await page.locator('.ks-row.now .ks-slot[data-i="2"]').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('.ks-row.now .ks-slot[data-i="2"]')).toBeFocused();
});

test('kluis: the level\'s rows all wrong leave the vault shut and show the code', async ({ page }) => {
  const code = makeCode('e2e00005', '4', 'u');
  await open(page, '/klassiek/kluis/?niveau=4&nr=e2e00005');
  const g = wrongGuess(code, 6);
  for (let r = 0; r < rowsOf('4'); r++) {
    await lay(page, g);
    await page.locator('#tryBtn').click();
  }
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'lost');
  await expect(page.locator('#endCard h2')).toHaveText('Niet gekraakt');
  await expect(page.locator('#endCard .ks-code .ks-sym')).toHaveCount(4);
  for (const [i, s] of code.entries()) await expect(page.locator('#endCard .ks-code .ks-sym').nth(i)).toHaveClass(new RegExp(`\\bs${s}\\b`));
  await expect(page.locator('#status')).toContainText('De code was');
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'lost');
});

test('kluis: without the full version 6 of 8 is locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/kluis/?niveau=6&nr=e2e00006');
  await expect(page.locator('.ks-slot')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await page.goto('/klassiek/kluis/?niveau=4&nr=e2e00006');
  await expect(page.locator('#levels button[data-level="6"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), kluis: false }; });
  await page.goto('/klassiek/kluis/?niveau=4&nr=e2e00006');
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileKluis')).toBeHidden();
});
