// The platform in English (flag taal-en; Mark, 17 Dec 2026: his browser had machine-translated a Dutch
// page into "Notes / Knowledge / Undone"). Every Cortibo page, the unlock card and the code card in
// English, with no Dutch word left on the page or in a button's name; the choice in Instellingen › Taal;
// the flag off keeps every page Dutch.
import { test, expect } from '@playwright/test';
import { picturesFromDisk } from './pictures.mjs';

// Legpuzzel's pictures from disk in every test here (tests/e2e/pictures.mjs)
test.beforeEach(({ context }) => picturesFromDisk(context));

const PAGES = [
  ['home', '/puzzels/'],
  ['instellingen', '/puzzels/instellingen/'],
  ['woordzoeker', '/klassiek/woordzoeker/?niveau=klein&nr=layout01'],
  ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
  ['sterren', '/klassiek/sterren/?niveau=6&nr=layout01'],
  ['kruiswoord', '/klassiek/kruiswoord/?niveau=klein&nr=layout01'],
  ['woordraden', '/klassiek/woordraden/?niveau=4&nr=layout01'],
  ['schenken', '/klassiek/schenken/?niveau=4&nr=layout01'],
  ['tweeling', '/klassiek/tweeling/?niveau=4&nr=layout01'],
  ['kiezels', '/klassiek/kiezels/?niveau=rustig&nr=layout01'],
  ['legpuzzel', '/klassiek/legpuzzel/?niveau=16&nr=layout01'],
  ['schuifpuzzel', '/klassiek/schuifpuzzel/?niveau=3&nr=layout01'],
  ['trapjes', '/klassiek/trapjes/?niveau=4&nr=layout01'],
  ['groeiwoord', '/klassiek/groeiwoord/?niveau=4-7&nr=layout01'],
  ['kluis', '/klassiek/kluis/?niveau=4&nr=layout01'],
  ['schaak', '/klassiek/schaak/?niveau=makkelijk&nr=layout01'],
  ['backgammon', '/klassiek/backgammon/?niveau=makkelijk&nr=layout01'],
  ['rekenpuzzel', '/klassiek/rekenpuzzel/?niveau=6&nr=layout01'],
  ['logigram', '/klassiek/logigram/?niveau=3x4&nr=layout01'],
  ['raadsel', '/klassiek/raadsel/?niveau=makkelijk&nr=layout01'],
  ['schijn', '/klassiek/schijn/?niveau=makkelijk&nr=layout01'],
  ['patroonraam', '/klassiek/patroonraam/?niveau=makkelijk&nr=layout01'],
  ['draaiblok', '/klassiek/draaiblok/?niveau=makkelijk&nr=layout01'],
  ['lichtspoor', '/klassiek/lichtspoor/?niveau=makkelijk&nr=layout01'],
  ['reeksen', '/klassiek/reeksen/?niveau=makkelijk&nr=layout01'],
  ['tegelberg', '/klassiek/tegelberg/?niveau=makkelijk&nr=layout01'],
  ['inlegwerk', '/klassiek/inlegwerk/?niveau=makkelijk&nr=layout01'],
  ['locked', '/klassiek/sudoku/?niveau=moeilijk&nr=layout01'],
];

// Dutch words that never belong on an English page (whole words, any case)
const DUTCH = /\b(de|het|een|van|niet|nog|naar|voor|zijn|is er|puzzels?|nieuwe?|niveaus?|vakjes?|zetten|gratis|volledige|versie|wissen|ongedaan|terug|kopen|invullen|tik|pijltjes|omschrijvingen?|woorden|gevonden|sterren|kleuren?|buis|buizen|tegels?|kiezels|bakje|pauze|draaien|vallen|instellingen|weergave|automatisch|licht|donker|apparaat|archief|vandaag|klaar|leeg|rij|kolom|poging(en)?|raad|lengte|formaat|taal|tijd|punten|beste|hierna|controleer|notities|hulpkruisjes|opnieuw|laagjes?|geen|meer|alles|later|verder|annuleren|sluiten)\b/i;

const english = async (page) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('zb-en')) return;
    sessionStorage.setItem('zb-en', '1');
    localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify('en'));
  });
};

/** Every Dutch-looking text a player sees or a screen reader reads, outside the puzzle's own words. */
function dutchLeft(src) {
  const re = new RegExp(src, 'i');
  const skip = (el) => el.closest('.ws-words, .ws-grid, #meta, .kw-clues, .lg-board, .lg-clues, .rd-options, #clue, .wr-board, .gw-ladder, .gw-pool, [data-no-swap], [lang="nl"]:not(html), .sr-only');
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!el || skip(el) || el.closest('[hidden], script, style, noscript')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const t = n.data.replace(/\s+/g, ' ').trim();
    if (t && re.test(t)) out.push(`text: ${t}`);
  }
  for (const el of document.querySelectorAll('[aria-label], [title], [data-tip], [placeholder]')) {
    if (skip(el) || el.closest('[hidden]')) continue;
    for (const a of ['aria-label', 'title', 'data-tip', 'placeholder']) {
      const v = el.getAttribute(a);
      if (v && re.test(v)) out.push(`${a}: ${v}`);
    }
  }
  if (re.test(document.title)) out.push(`title: ${document.title}`);
  return out;
}

for (const [name, path] of PAGES) {
  test(`English: ${name} has no Dutch left`, async ({ page }) => {
    await english(page);
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).not.toHaveAttribute('data-lang-wait', '');
    if (name === 'home') await expect(page.locator('#app[data-ready="true"]')).toBeVisible();
    else if (name === 'instellingen') await expect(page.locator('#full .kl-btn').first()).toBeVisible();
    else if (name === 'locked') await expect(page.locator('.kl-locked')).toBeVisible();
    else await expect(page.locator('#levels button').first()).toBeAttached();
    await page.waitForTimeout(300);
    const left = await page.evaluate(dutchLeft, DUTCH.source);
    expect(left).toEqual([]);
    // in play the levels and the bar are in the menu (flag 'focus'): read it open too
    if (await page.locator('#menuBtn').isVisible()) {
      await page.locator('#menuBtn').click();
      await expect(page.locator('#gameMenu #levels button').first()).toBeVisible();
      expect(await page.evaluate(dutchLeft, DUTCH.source), 'the menu').toEqual([]);
    }
  });
}

test('English: the unlock card and the code card', async ({ page }) => {
  await english(page);
  await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=layout01');
  await page.locator('#menuBtn').click(); // the levels are in the menu while playing (flag 'focus')
  await page.locator('#levels [data-locked="true"]').first().click();
  const dlg = page.locator('#unlockDialog');
  await expect(dlg.locator('h2')).toHaveText('Full version');
  await expect(dlg).toContainText('every level and the archive, in every game');
  await dlg.locator('#codeStart').click();
  await expect(dlg.locator('h2')).toHaveText('Enter a code');
  await expect(dlg.locator('#codeInput')).toBeVisible();
  const left = await page.evaluate(dutchLeft, DUTCH.source);
  expect(left).toEqual([]);
});

test('Instellingen › Taal: English and back to Dutch, for every page', async ({ page }) => {
  await page.goto('/puzzels/instellingen/');
  // the suite's own choice is Dutch (tests/e2e/how-seen.json)
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
  await expect(page.locator('#langCard')).toBeVisible();
  await page.locator('#langSwitch [data-choice="en"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('h1')).toHaveText('Settings');
  await expect(page.locator('#langSwitch [data-choice="en"]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/puzzels/');
  await expect(page.locator('#secWoorden')).toHaveText('Words');
  await expect(page.locator('#tileHoneybomb')).toHaveAttribute('href', /lang=en/);
  await page.goto('/puzzels/instellingen/');
  await page.locator('#langSwitch [data-choice="nl"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
  await expect(page.locator('h1')).toHaveText('Instellingen');
});

test.describe('flag taal-en off', () => {
  // the config is changed for this test: no service worker in between (it would fetch the real config for
  // the second page, past the route; seen in Firefox)
  test.use({ serviceWorkers: 'block' });
  test('flag taal-en off: every page stays Dutch, no Taal card', async ({ page }) => {
    await page.route('**/config.json', async (r) => {
      const res = await r.fetch();
      const j = await res.json();
      j.platform.flags['taal-en'] = 'off';
      await r.fulfill({ response: res, json: j });
    });
    await english(page);
    await page.goto('/puzzels/instellingen/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
    await expect(page.locator('h1')).toHaveText('Instellingen');
    await expect(page.locator('#langCard')).toBeHidden();
    await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=layout01');
    await expect(page.locator('#newPuzzle')).toHaveText('Nieuwe puzzel');
  });
});

// Every string in both languages (Mark, 17 Dec 2026: "niet alles is in Nederlands en Engels. Komt dat wel?").
// The word list above only knows the Dutch words someone thought of. This one needs no list: each page and
// each card (how-to, unlock, end card) is read in Dutch and in English, and a text that is the same in both
// is a missing translation, unless it is a name or a word that both languages share (SAME).
const SAME = /^(Cortibo|Honeybomb|Sudoku|Sudoku · Cortibo|Later|Menu|Westerweel Works|Privacy|Hints?|NL|EN|OK|Start|Normaal|Normal|Tempo|Nederlands|English|4 letters|Pauze?|Archief \(volledige versie\)|[\W\d_]*|[A-Z]|[a-h]|Computer|Backgammon|Backgammon · Cortibo|Mahjong|Mahjong · Cortibo|pips|\d+[×x]\d+|\d+ ?(letters)?)$/;
function shownTexts() {
  const skip = (el) => el.closest('.ws-words, .ws-grid, #meta, .kw-clues, .lg-board, .lg-clues, .rd-options, #clue, .wr-board, .kw-keys, .sd-grid, .sd-pad, .st-grid, .tw-board, .kz-tray, .sc-tubes, .z-art, [data-no-swap], [lang="nl"]:not(html), .kl-timer, [hidden], script, style, noscript, option');
  const out = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!el || skip(el)) continue;
    if (getComputedStyle(el).display === 'none') continue;
    const t = n.data.replace(/\s+/g, ' ').trim();
    if (t) out.push(t);
  }
  for (const el of document.querySelectorAll('[aria-label], [title], [data-tip], [placeholder]')) {
    if (skip(el)) continue;
    for (const a of ['aria-label', 'title', 'data-tip', 'placeholder']) { const v = el.getAttribute(a); if (v) out.push(v.trim()); }
  }
  out.push(document.title);
  return out;
}
const STATES = [
  ...PAGES.map(([name, path]) => [name, path, null]),
  ['how-to card', '/klassiek/sterren/?niveau=6&nr=layout01', async (page) => { await page.locator('.kl-help').click(); await expect(page.locator('dialog.how[open]')).toBeVisible(); }],
  ['unlock card', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01', async (page) => { await page.locator('#menuBtn').click(); await page.locator('#levels [data-locked="true"]').first().click(); await expect(page.locator('#unlockDialog[open]')).toBeVisible(); }],
  // the focus menu (flag 'focus'): Kruiswoord's, the fullest (levels, language, bar, Instellingen)
  ['menu', '/klassiek/kruiswoord/?niveau=klein&nr=layout01', async (page) => { await page.locator('#menuBtn').click(); await expect(page.locator('#gameMenu #newPuzzle')).toBeVisible(); }],
  ['end card (Woordraden, played)', '/klassiek/woordraden/?niveau=4&nr=layout01', async (page) => {
    const answer = await page.evaluate(async () => {
      const lang = document.querySelector('#langs [aria-pressed="true"]').dataset.lang;
      const d = await (await fetch(`/klassiek/woordraden/${lang}-4.json`)).json();
      const { answerFor } = await import('/js/klassiek/guess.js');
      // a new English puzzle takes the answers without a US-only or UK-only word (flag en-neutraal, on here)
      return answerFor(d.answersNeutral ?? d.answers, { kind: 'extra', seed: 'layout01' }, '2026-12-05');
    });
    await page.keyboard.type(answer.toLowerCase());
    await expect(page.locator('#endCard')).toBeVisible();
  }],
  // Legpuzzel: fifteen pieces laid (kept on the device), the last one laid with the keys
  ['end card (legpuzzel)', '/klassiek/legpuzzel/?niveau=16&nr=layout01', async (page) => {
    const { generateLegpuzzel } = await import('../../public/js/klassiek/legpuzzel.js');
    const pz = generateLegpuzzel('layout01', '16');
    const last = pz.order[0];
    // written as the next page starts (the page itself saves its own state as it goes)
    await page.addInitScript((placed) => {
      if (sessionStorage.getItem('zb-lp')) return;
      sessionStorage.setItem('zb-lp', '1');
      localStorage.setItem('honeybomb:v1:klassiek:how:legpuzzel', '1');
      localStorage.setItem('honeybomb:v1:klassiek:p:legpuzzel:16:x-layout01', JSON.stringify({ placed, ms: 61000 }));
    }, pz.pieces.map((p) => p.i).filter((i) => i !== last));
    await page.reload();
    await expect(page.locator('#count')).toHaveText('15/16');
    await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
    await page.locator(`.lp-piece[data-i="${last}"]`).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.locator('#endCard')).toBeVisible();
  }],
  // Schuifpuzzel: one slide from solved (kept on the device), the last slide with an arrow
  ['end card (schuifpuzzel)', '/klassiek/schuifpuzzel/?niveau=3&nr=layout01', async (page) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('zb-sp')) return;
      sessionStorage.setItem('zb-sp', '1');
      localStorage.setItem('honeybomb:v1:klassiek:how:schuifpuzzel', '1');
      localStorage.setItem('honeybomb:v1:klassiek:p:schuifpuzzel:3:x-layout01', JSON.stringify({ tiles: [1, 2, 3, 4, 5, 6, 7, 0, 8], moves: 40, ms: 61000 }));
    });
    await page.reload();
    await expect(page.locator('#moves')).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#endCard')).toBeVisible();
  }],
  ...[['tweeling', 'endCard'], ['kiezels', 'end'], ['schenken', 'doneCard']].map(([g, id]) => [`end card (${g})`, `/klassiek/${g}/?niveau=${g === 'kiezels' ? 'rustig' : '4'}&nr=layout01`, async (page) => {
    await page.evaluate((i) => { document.getElementById(i).hidden = false; }, id);
  }]),
];
for (const [name, path, open] of STATES) {
  test(`both languages: ${name} has no text that is the same in Dutch and English`, async ({ browser }, testInfo) => {
    // the words are the same in every browser: one project reads them (the suite stays inside its time)
    test.skip(testInfo.project.name !== 'desktop-chromium', 'read once, in desktop Chromium');
    const read = async (lang) => {
      const ctx = await browser.newContext({ storageState: 'tests/e2e/how-seen.json' });
      await picturesFromDisk(ctx);
      const page = await ctx.newPage();
      await page.addInitScript((l) => {
        if (sessionStorage.getItem('zb-l')) return;
        sessionStorage.setItem('zb-l', '1');
        localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify(l));
      }, lang);
      await page.goto(path);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('html')).not.toHaveAttribute('data-lang-wait', '');
      if (name === 'home') await expect(page.locator('#app[data-ready="true"]')).toBeVisible();
      else if (name === 'instellingen') await expect(page.locator('#full .kl-btn').first()).toBeVisible();
      else if (name === 'locked') await expect(page.locator('.kl-locked')).toBeVisible();
      else await expect(page.locator('#levels button').first()).toBeAttached();
      if (path.includes('/legpuzzel/') || path.includes('/schuifpuzzel/')) await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
      if (open) await open(page);
      await page.waitForTimeout(300);
      const texts = await page.evaluate(shownTexts);
      await ctx.close();
      return texts;
    };
    const nl = new Set(await read('nl'));
    const en = await read('en');
    const same = [...new Set(en.filter((t) => nl.has(t) && !SAME.test(t)))];
    expect(same).toEqual([]);
  });
}
