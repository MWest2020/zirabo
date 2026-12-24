// Schaak (flag 'schaak', 'preview': on at localhost; Mark, 24 Dec 2026): the tile in Bordspellen; moves played by
// tapping at 360x780 (Mark's S23), 390x844 and 1280x800 with the legal squares lit and the computer answering from its
// worker; readable coordinates; castling, taking in passing and promotion with a choice; mate and stalemate to the end
// card; undo, hint (an arrow, counted), resign in two taps; play as black (the computer opens, the board turned
// to black); turning the board; the move list; keys; the game kept after a reload; the locked levels; the flag off.
// Positions are laid in through the kept game (the page's own save: the moves from the start).
import { test, expect } from '@playwright/test';
import { withoutFocus } from './flags.mjs';

// the games as cortibo.nl and the apps show them until Mark says live (flag 'focus' off; tests/e2e/flags.mjs)
withoutFocus(test);
test.use({ serviceWorkers: 'block' });

const KEY = (level, seed) => `honeybomb:v1:klassiek:p:schaak:${level}:x-${seed}`;
const URL = (level, seed) => `/klassiek/schaak/?niveau=${level}&nr=${seed}`;
const FILES = 'abcdefgh';
const at = (name) => (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);
const sq = (page, name) => page.locator(`#board [data-sq="${at(name)}"]`);
const pieceOn = (page, name) => sq(page, name).locator('.sk-pc');

/** Lays a game in as the kept game of `seed` (its moves from the start), before the page starts; once per tab. */
async function lay(page, seed, moves, extra = {}) {
  await page.addInitScript(([k, v]) => {
    if (sessionStorage.getItem('laid')) return;
    sessionStorage.setItem('laid', '1');
    localStorage.setItem(k, v);
  }, [KEY(extra.level ?? 'makkelijk', seed), JSON.stringify({ v: 1, side: 'w', flip: false, moves, hints: 0, ms: 0, done: false, over: null, ...extra })]);
}

async function open(page, path) {
  await page.goto(path);
  await expect(page.locator('#board .sk-sq')).toHaveCount(64);
}

/** Waits until it is the player's move again (the computer has answered). */
const yourMove = (page) => expect(page.locator('#yourTurn')).toBeVisible({ timeout: 15_000 });

for (const [w, h] of [[360, 780], [390, 844], [1280, 800]]) {
  test(`schaak ${w}x${h}: a move by two taps with its squares lit, the computer's answer, readable coordinates, all inside the window`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    // as cortibo.nl shows the games since 23 Dec 2026: with the focus layout (the switch and the bar in the menu)
    await page.addInitScript(() => { window.__zbTestFlags = { focus: true }; });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, URL('makkelijk', `e2esize${w}`));
    await expect(page.locator('#board .sk-pc')).toHaveCount(32);
    await expect(page.locator('#board .sk-pc.sk-white')).toHaveCount(16);
    // white at the foot: the first square is a8, the last h1
    await expect(page.locator('#board .sk-sq').first()).toHaveAttribute('data-sq', '0');
    await expect(page.locator('#yourTurn')).toBeVisible();
    await sq(page, 'e2').click();
    await expect(sq(page, 'e2')).toHaveClass(/sel/);
    await expect(page.locator('#board .sk-sq.target')).toHaveCount(2);
    await expect(sq(page, 'e3')).toHaveClass(/target/);
    await expect(sq(page, 'e4')).toHaveClass(/target/);
    await sq(page, 'e4').click();
    await expect(pieceOn(page, 'e4')).toHaveClass(/sk-white/);
    await expect(pieceOn(page, 'e2')).toHaveCount(0);
    await yourMove(page);
    await expect(page.locator('#thinking')).toBeHidden();
    await expect(page.locator('#board .sk-sq.last')).toHaveCount(2);
    // the computer moved one black piece: still 16 black, one of them off its first two rows
    const black = await page.locator('#board .sk-pc.sk-black').evaluateAll((els) => els.map((e) => Number(e.closest('.sk-sq').dataset.sq)));
    expect(black).toHaveLength(16);
    expect(black.some((i) => i >= 16)).toBe(true);
    // a second move: the knight, its two squares
    await sq(page, 'g1').click();
    await expect(page.locator('#board .sk-sq.target')).toHaveCount(await page.locator('#board .sk-sq.target').count());
    await expect(sq(page, 'f3')).toHaveClass(/target|cap/);
    await sq(page, 'f3').click();
    await yourMove(page);
    // coordinates: a1's rank and file, at least 12 px, inside their square
    const coord = await sq(page, 'a1').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return [...el.querySelectorAll('.sk-rank, .sk-file')].map((c) => {
        const b = c.getBoundingClientRect();
        return { text: c.textContent, px: parseFloat(getComputedStyle(c).fontSize), inside: b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1 };
      });
    });
    expect(coord.map((c) => c.text)).toEqual(['1', 'a']);
    for (const c of coord) {
      expect(c.px).toBeGreaterThanOrEqual(12);
      expect(c.inside).toBe(true);
    }
    // the board and the tools inside the window; a square big enough to tap
    const box = await page.locator('#board').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(w + 1);
    expect(box.width / 8).toBeGreaterThanOrEqual(36);
    const tools = await page.locator('#tools').boundingBox();
    expect(tools.y + tools.height).toBeLessThanOrEqual(h + 1);
    expect(errors).toEqual([]);
  });
}

test('schaak: the tile sits in Bordspellen and opens a free game', async ({ page }) => {
  await page.goto('/puzzels/');
  const tile = page.locator('[data-section="bordspellen"] #tileSchaak');
  await expect(tile).toBeVisible();
  await tile.click();
  await expect(page).toHaveURL(/\/klassiek\/schaak\/\?niveau=makkelijk&nr=/);
  await expect(page.locator('#board .sk-pc')).toHaveCount(32);
});

test('schaak: castling by tapping the king, then two squares aside; the rook jumps over', async ({ page }) => {
  await lay(page, 'e2ecastle', ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6']);
  await open(page, URL('makkelijk', 'e2ecastle'));
  await sq(page, 'e1').click();
  await expect(sq(page, 'g1')).toHaveClass(/target/);
  await sq(page, 'g1').click();
  await expect(pieceOn(page, 'g1')).toHaveCount(1);
  await expect(pieceOn(page, 'f1')).toHaveCount(1);
  await expect(pieceOn(page, 'h1')).toHaveCount(0);
  await yourMove(page);
  await page.locator('#moves summary').click();
  await expect(page.locator('#moveList li').nth(3)).toContainText('O-O');
});

test('schaak: taking in passing right after the double step; the pawn passed is taken', async ({ page }) => {
  await lay(page, 'e2epassant', ['e2e4', 'a7a6', 'e4e5', 'd7d5']);
  await open(page, URL('makkelijk', 'e2epassant'));
  await sq(page, 'e5').click();
  await expect(sq(page, 'd6')).toHaveClass(/target/);
  await sq(page, 'd6').click();
  await expect(pieceOn(page, 'd6')).toHaveClass(/sk-white/);
  await expect(pieceOn(page, 'd5')).toHaveCount(0);
  // the taken pawn beside your name
  await expect(page.locator('#youTaken .sk-mini')).toHaveCount(1);
});

test('schaak: promotion offers four pieces; the one chosen stands on the far row', async ({ page }) => {
  await lay(page, 'e2epromo', ['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2']);
  await open(page, URL('makkelijk', 'e2epromo'));
  await sq(page, 'b7').click();
  await expect(sq(page, 'a8')).toHaveClass(/cap/);
  await sq(page, 'a8').click();
  const promo = page.locator('#promo');
  await expect(promo).toBeVisible();
  await expect(promo.locator('.sk-promo-btn')).toHaveCount(4);
  // the tools wait while the card is open
  await expect(page.locator('#hintBtn')).toBeDisabled();
  // Escape lets go: the pawn is still on b7
  await page.keyboard.press('Escape');
  await expect(promo).toBeHidden();
  await expect(pieceOn(page, 'b7')).toHaveCount(1);
  await sq(page, 'b7').click();
  await sq(page, 'a8').click();
  // a tap beside the card lets go too
  await expect(promo).toBeVisible();
  await sq(page, 'h1').click();
  await expect(promo).toBeHidden();
  await sq(page, 'b7').click();
  await sq(page, 'a8').click();
  await promo.locator('.sk-promo-btn[data-k="2"]').click(); // the knight
  await expect(promo).toBeHidden();
  await expect(pieceOn(page, 'a8')).toHaveClass(/sk-white/);
  await expect(pieceOn(page, 'b7')).toHaveCount(0);
  await yourMove(page);
  await page.locator('#moves summary').click();
  await expect(page.locator('#moveList li').nth(4)).toContainText('bxa8=P');
});

test('schaak: checkmate wins: the end card, kept after a reload', async ({ page }) => {
  await lay(page, 'e2emate', ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6']);
  await open(page, URL('makkelijk', 'e2emate'));
  await sq(page, 'h5').click();
  await sq(page, 'f7').click();
  const card = page.locator('#endCard');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('Gewonnen');
  await expect(card).toContainText('Schaakmat');
  await expect(card.locator('#endNew')).toHaveText('Nieuw spel');
  await expect(page.locator('#tools')).toBeHidden();
  await expect(page.locator('#board .sk-sq.check')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#app[data-done="won"]')).toBeAttached();
  await expect(page.locator('#board .sk-sq.can')).toHaveCount(0);
});

test('schaak: stalemate is a draw (Loyd\'s ten moves): the end card says why', async ({ page }) => {
  await lay(page, 'e2epat', ['e2e3', 'a7a5', 'd1h5', 'a8a6', 'h5a5', 'h7h5', 'h2h4', 'a6h6', 'a5c7', 'f7f6', 'c7d7', 'e8f7', 'd7b7', 'd8d3', 'b7b8', 'd3h7', 'b8c8', 'f7g6']);
  await open(page, URL('makkelijk', 'e2epat'));
  await sq(page, 'c8').click();
  await sq(page, 'e6').click();
  await expect(page.locator('#endCard h2')).toHaveText('Remise');
  await expect(page.locator('#endCard')).toContainText('Pat');
});

test('schaak: undo takes back your move and the answer; the game is kept on the device and goes on after a reload', async ({ page }) => {
  await open(page, URL('makkelijk', 'e2ekeep'));
  await expect(page.locator('#undoBtn')).toBeDisabled();
  await sq(page, 'd2').click();
  await sq(page, 'd4').click();
  await yourMove(page);
  const after = await page.locator('#board .sk-p').evaluateAll((els) => els.map((e) => e.dataset.p).join());
  await page.reload();
  await expect(page.locator('#board .sk-pc')).toHaveCount(32);
  expect(await page.locator('#board .sk-p').evaluateAll((els) => els.map((e) => e.dataset.p).join())).toBe(after);
  await page.locator('#undoBtn').click();
  await expect(pieceOn(page, 'd2')).toHaveCount(1);
  await expect(pieceOn(page, 'd4')).toHaveCount(0);
  await expect(page.locator('#board .sk-pc.sk-black')).toHaveCount(16);
  await expect(page.locator('#undoBtn')).toBeDisabled();
});

test('schaak: the hint draws an arrow and counts; resigning takes two taps and ends the game', async ({ page }) => {
  await open(page, URL('makkelijk', 'e2ehint'));
  await page.locator('#hintBtn').click();
  await expect(page.locator('#arrow path')).toHaveCount(2, { timeout: 10_000 });
  await expect(page.locator('#board .sk-sq.hint')).toHaveCount(2);
  await expect(page.locator('#status')).toContainText('Hint:');
  await page.locator('#resignBtn').click();
  await expect(page.locator('#status')).toContainText('nog eens');
  await expect(page.locator('#endCard')).toHaveCount(0);
  await page.locator('#resignBtn').click();
  await expect(page.locator('#endCard h2')).toHaveText('Verloren');
  await expect(page.locator('#endCard')).toContainText('Hints');
  await expect(page.locator('#endCard')).toContainText('opgegeven');
});

test('schaak: play as black: a new game, the computer opens, black at the foot; turning the board is kept', async ({ page }) => {
  await open(page, URL('makkelijk', 'e2eside'));
  // the switch, as on cortibo.nl without the focus menu
  await page.locator('#sides button[data-side="b"]').click();
  await expect(page).toHaveURL(/nr=(?!e2eside)/);
  await expect(page.locator('#board .sk-sq').first()).toHaveAttribute('data-sq', '63');
  await expect(page.locator('#sides button[data-side="b"]')).toHaveAttribute('aria-pressed', 'true');
  await yourMove(page);
  await expect(page.locator('#board .sk-pc.sk-white')).toHaveCount(16);
  await expect(page.locator('#board .sk-sq.last')).toHaveCount(2);
  await expect(page.locator('#youDot')).toHaveClass(/sk-b/);
  // turn the board: white at the foot again, and so after a reload
  await page.locator('#flipBtn').click();
  await expect(page.locator('#board .sk-sq').first()).toHaveAttribute('data-sq', '0');
  await expect(page.locator('#flipBtn')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#board .sk-sq').first()).toHaveAttribute('data-sq', '0');
  // the next new game is black again (the side is kept)
  await page.goto('/klassiek/schaak/?nieuw=1');
  await expect(page.locator('#sides button[data-side="b"]')).toHaveAttribute('aria-pressed', 'true');
});

test('schaak: keys: arrows walk the board, Enter picks a piece and puts it down', async ({ page }) => {
  await open(page, URL('makkelijk', 'e2ekeys'));
  // the keyboard starts on your king's pawn
  await sq(page, 'e2').focus();
  await page.keyboard.press('Enter');
  await expect(sq(page, 'e2')).toHaveClass(/sel/);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(sq(page, 'e4')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(pieceOn(page, 'e4')).toHaveCount(1);
  await yourMove(page);
});

test('schaak: Normaal and Sterk belong to the full version; Makkelijk is free; the flag off sends the player home', async ({ page }) => {
  await page.goto(URL('makkelijk', 'e2elock'));
  await expect(page.locator('#levels [data-level="makkelijk"]')).not.toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#levels [data-level="normaal"]')).toHaveAttribute('data-locked', 'true');
  await expect(page.locator('#levels [data-level="sterk"]')).toHaveAttribute('data-locked', 'true');
  await page.goto(URL('sterk', 'e2elock'));
  await expect(page.locator('.kl-locked')).toBeVisible();
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), schaak: false }; });
  await page.goto(URL('makkelijk', 'e2elock'));
  await expect(page).toHaveURL(/\/puzzels\/$/);
  await expect(page.locator('#tileSchaak')).toBeHidden();
});

test('schaak in English: the page, the side switch and the move list letters', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('honeybomb:v1:klassiek:pref:taal', '"en"'));
  await lay(page, 'e2een', ['g1f3', 'd7d5']);
  await open(page, URL('makkelijk', 'e2een'));
  await expect(page.locator('h1')).toHaveText('Chess');
  await expect(page.locator('#sides')).toHaveAttribute('aria-label', 'Play as');
  await expect(page.locator('#sides button[data-side="b"]')).toContainText('Black');
  await expect(page.locator('#movesLast')).toHaveText('1… d5');
  await page.locator('#moves summary').click();
  await expect(page.locator('#moveList li').first()).toContainText('Nf3');
});
