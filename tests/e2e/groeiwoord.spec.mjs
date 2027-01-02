// Groeiwoord (flag 'groeiwoord', 'on' since 23 Dec 2026): the tile in Woorden; laying letters by tap and
// by keys, a non-word, Wis, Hussel, a hint; climbing the ladder to the end card; another real word with the
// same letters counts; resume after a reload; the puzzle's language; the locked levels; the flag off.
// The test makes the same ladder as the page (same list, same seed).
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { makePuzzle, keyOf, recognisedOnly } from '../../public/js/klassiek/groeiwoord.js';
import { withoutFocus } from './flags.mjs';

withoutFocus(test);
test.use({ serviceWorkers: 'block' });

const LIST = {
  nl: JSON.parse(readFileSync(new URL('../../public/klassiek/groeiwoord/nl.json', import.meta.url))),
  en: JSON.parse(readFileSync(new URL('../../public/klassiek/groeiwoord/en.json', import.meta.url))),
};

async function open(page, path, { lang = 'nl', flags } = {}) {
  await page.addInitScript(([l, f]) => {
    // the puzzle's language once, so the switch on the page can change it
    if (!sessionStorage.getItem('gw-lang-set')) {
      sessionStorage.setItem('gw-lang-set', '1');
      localStorage.setItem('honeybomb:v1:klassiek:pref:groeiwoord:taal', JSON.stringify(l));
    }
    if (f) window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), ...f };
  }, [lang, flags ?? null]);
  await page.goto(path);
  await expect(page.locator('.gw-row').first()).toBeVisible();
}

/** Lays `word` by tapping the keys of the pool. */
async function tapWord(page, word) {
  for (const ch of word) await page.locator('#pool .gw-key:not(.gone)', { hasText: new RegExp(`^${ch}$`, 'i') }).first().click();
}

test('groeiwoord: the tile sits in Woorden and plays the free 4 tot 7', async ({ page }) => {
  await page.goto('/puzzels/');
  await expect(page.locator('[data-section="woorden"] #tileGroeiwoord')).toBeVisible();
  await page.locator('#tileGroeiwoord').click();
  await expect(page).toHaveURL(/\/klassiek\/groeiwoord\/\?niveau=4-7&nr=[a-z0-9]+/);
  await expect(page.locator('.gw-row')).toHaveCount(4);
  await expect(page.locator('.gw-row.done')).toHaveCount(1);
});

test('groeiwoord: a non-word, Wis, Hussel and a hint; the ladder climbed to the end card; a reload keeps it', async ({ page }) => {
  const p = makePuzzle(LIST.nl, 'e2egw001', '4-7');
  await open(page, '/klassiek/groeiwoord/?niveau=4-7&nr=e2egw001');
  await expect(page.locator('.gw-row.done .gw-t')).toHaveText([...p.rungs[0].word.toUpperCase()]);
  await expect(page.locator('#newLetter')).toHaveText(p.rungs[1].added.toUpperCase());
  await expect(page.locator('#pool .gw-key.new')).toHaveCount(1);

  // the letters in alphabetical order: (almost always) no word
  const r1 = p.rungs[1];
  const sorted = r1.key;
  const isWord = sorted === r1.word || (recognisedOnly(LIST.nl).accept[r1.key] ?? []).includes(sorted);
  if (!isWord) {
    await tapWord(page, sorted);
    await expect(page.locator('.gw-row.now')).toHaveClass(/wrong/);
    await expect(page.locator('#statusText')).toContainText('kennen we niet');
    // Wis empties the rung
    await page.locator('#eraseBtn').click();
    await expect(page.locator('.gw-row.now .gw-t.put')).toHaveCount(0);
  }
  // a tap on a laid letter takes it back
  await tapWord(page, r1.word.slice(0, 2));
  await expect(page.locator('.gw-row.now .gw-t.put')).toHaveCount(2);
  await page.locator('.gw-row.now .gw-t.put').nth(1).click();
  await expect(page.locator('.gw-row.now .gw-t.put')).toHaveCount(1);
  // Hussel keeps the letters, only their order changes; the laid one stays laid
  const before = (await page.locator('#pool .gw-key').allTextContents()).join('');
  await page.locator('#shuffleBtn').click();
  await expect(page.locator('#pool .gw-key')).toHaveCount(r1.word.length);
  await expect(page.locator('.gw-row.now .gw-t.put')).toHaveCount(1);
  expect(keyOf((await page.locator('#pool .gw-key').allTextContents()).join('').toLowerCase() + r1.word[0])).toBe(keyOf(before.toLowerCase() + r1.word[0]));
  await page.locator('#eraseBtn').click();
  // a hint: the first place gets its letter and stays
  await page.locator('#hintBtn').click();
  await expect(page.locator('.gw-row.now .gw-t').first()).toHaveText(r1.word[0].toUpperCase());
  await expect(page.locator('.gw-row.now .gw-t.fixed')).toHaveCount(1);
  // only the hint's letter is laid: nothing for Wis to take
  await expect(page.locator('#eraseBtn')).toBeDisabled();
  // the rest of rung 1 by taps, the next rungs by keys
  await tapWord(page, r1.word.slice(1));
  await expect(page.locator('.gw-row.done')).toHaveCount(2);
  for (const r of p.rungs.slice(2)) {
    await page.keyboard.type(r.word);
  }
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('#endCard h2')).toHaveText('Opgelost');
  await expect(page.locator('#endCard')).toContainText(p.rungs[p.rungs.length - 1].word.toUpperCase());
  await expect(page.locator('#endCard')).toContainText('Hints');
  await page.reload();
  await expect(page.locator('#app')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('.gw-row.done')).toHaveCount(p.rungs.length);
});

test('groeiwoord: another real word with the same letters counts; progress is kept per rung', async ({ page }) => {
  // a seed whose first rung has another word with its letters
  let seed = null;
  let other = null;
  for (let s = 0; s < 3000 && !other; s++) {
    const p = makePuzzle(LIST.nl, `alt${s}`, '4-7');
    const alt = (recognisedOnly(LIST.nl).accept[p.rungs[1].key] ?? []).find((w) => w !== p.rungs[1].word);
    if (alt) { seed = `alt${s}`; other = alt; }
  }
  test.skip(!other, 'no ladder with a second word on its first rung');
  await open(page, `/klassiek/groeiwoord/?niveau=4-7&nr=${seed}`);
  await page.keyboard.type(other);
  await expect(page.locator('.gw-row.done')).toHaveCount(2);
  await expect(page.locator('.gw-row.done').nth(1)).toContainText(other.toUpperCase().split('').join(''));
  await page.reload();
  await expect(page.locator('.gw-row.done')).toHaveCount(2);
});

test('groeiwoord: an obscure word does not count behind flag groeiwoord-woorden, and does without it', async ({ page }) => {
  // a seed whose first rung has an obscure word with its letters
  const known = recognisedOnly(LIST.nl);
  let seed = null;
  let obscure = null;
  for (let s = 0; s < 3000 && !obscure; s++) {
    const p = makePuzzle(LIST.nl, `obs${s}`, '4-7');
    const { key, word } = p.rungs[1];
    const w = (LIST.nl.accept[key] ?? []).find((x) => x !== word && !known.accept[key].includes(x));
    if (w) { seed = `obs${s}`; obscure = w; }
  }
  expect(obscure).toBeTruthy();
  await open(page, `/klassiek/groeiwoord/?niveau=4-7&nr=${seed}`);
  await page.keyboard.type(obscure);
  await expect(page.locator('.gw-row.now')).toHaveClass(/wrong/);
  await expect(page.locator('#statusText')).toContainText('kennen we niet');
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), 'groeiwoord-woorden': false }; });
  await page.reload();
  await page.locator('#eraseBtn').click();
  await page.keyboard.type(obscure);
  await expect(page.locator('.gw-row.done')).toHaveCount(2);
});

test('groeiwoord: the English ladder from the language switch', async ({ page }) => {
  // a new English puzzle takes the ladders without a US-only or UK-only rung (flag en-neutraal, on here)
  const p = makePuzzle({ ...LIST.en, levels: LIST.en.levelsNeutral }, 'e2egw002', '4-7');
  await open(page, '/klassiek/groeiwoord/?niveau=4-7&nr=e2egw002');
  await page.locator('#langs button[data-lang="en"]').click();
  await expect(page.locator('#langs button[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.gw-row.done .gw-t')).toHaveText([...p.rungs[0].word.toUpperCase()]);
  await expect(page.locator('#ladder')).toHaveAttribute('lang', 'en');
});

test('groeiwoord: without the full version 5 tot 9 is locked; the flag off sends the player home', async ({ page }) => {
  await page.goto('/klassiek/groeiwoord/?niveau=5-9&nr=e2egw003');
  await expect(page.locator('.gw-row')).toHaveCount(0);
  await expect(page.locator('main')).toContainText(/volledige versie/i);
  await page.goto('/klassiek/groeiwoord/?niveau=4-7&nr=e2egw003');
  await expect(page.locator('#levels button[data-level="5-9"][data-locked="true"]')).toHaveCount(1);
  await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), groeiwoord: false }; });
  await page.goto('/klassiek/groeiwoord/?niveau=4-7&nr=e2egw003');
  await expect(page).toHaveURL(/\/puzzels\/$/);
});
