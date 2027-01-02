// German, French and Spanish (flag taal-defres, 'preview': on at localhost; Mark, 25 Dec 2026: "I think we
// need Cortibo to also work with German, French and Spanish"). Every page and card a language offers, read in
// that language: no text left that is the same as in Dutch or English (a missing translation), nothing that
// spills out of its button or the page on a 360 px phone or a desktop; the games of words hidden until their
// word lists are in; the choice in Instellingen › Taal; the flag off keeps Dutch and English only.
// TALEN_SHOTS=<dir>: also writes a screenshot of every page in every language there (the mail to Mark).
import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { siteFromDisk } from './site-from-disk.mjs';

// every page from public/ itself (site-from-disk.mjs: the dev server would run out of memory under this many
// pages), and no service worker in between (it would fetch past the route)
test.use({ serviceWorkers: 'block' });
test.beforeEach(({ context }) => siteFromDisk(context));

const LANGS = ['de', 'fr', 'es'];
const H1 = { de: 'Einstellungen', fr: 'Réglages', es: 'Ajustes' };
// the languages whose pages are read and measured: also Ukrainian (flag taal-uk, 'preview'), without the
// games of words (tests/e2e/talen-uk.spec.mjs)
const READ = [...LANGS, 'uk'];
const UK_HIDDEN = new Set(['woordraden', 'groeiwoord', 'kruiswoord', 'woordzoeker', 'raadsel', 'raadsel answered']);
const plays = (l, name) => l !== 'uk' || !UK_HIDDEN.has(name);

// every game a language plays (not the games of words: lang.js GAME_LANGS)
const PAGES = [
  ['home', '/puzzels/'],
  ['instellingen', '/puzzels/instellingen/'],
  ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
  ['sterren', '/klassiek/sterren/?niveau=6&nr=layout01'],
  ['trapjes', '/klassiek/trapjes/?niveau=4&nr=layout01'],
  ['kluis', '/klassiek/kluis/?niveau=4&nr=layout01'],
  ['rekenpuzzel', '/klassiek/rekenpuzzel/?niveau=6&nr=layout01'],
  ['schenken', '/klassiek/schenken/?niveau=4&nr=layout01'],
  ['tweeling', '/klassiek/tweeling/?niveau=4&nr=layout01'],
  ['kiezels', '/klassiek/kiezels/?niveau=rustig&nr=layout01'],
  ['legpuzzel', '/klassiek/legpuzzel/?niveau=16&nr=layout01'],
  ['schuifpuzzel', '/klassiek/schuifpuzzel/?niveau=3&nr=layout01'],
  ['dammen', '/klassiek/dammen/?niveau=makkelijk&nr=layout01'],
  ['schaak', '/klassiek/schaak/?niveau=makkelijk&nr=layout01'],
  ['backgammon', '/klassiek/backgammon/?niveau=makkelijk&nr=layout01'],
  ['woordraden', '/klassiek/woordraden/?niveau=4&nr=layout01'],
  ['groeiwoord', '/klassiek/groeiwoord/?niveau=4-7&nr=layout01'],
  ['kruiswoord', '/klassiek/kruiswoord/?niveau=klein&nr=layout01'],
  ['woordzoeker', '/klassiek/woordzoeker/?niveau=klein&nr=layout01'],
  // Raadsel's riddles in every language since 28 Dec 2026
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
const WORD_GAMES = ['honeybomb', 'logigram'];

const choose = (page, l) => page.addInitScript((x) => {
  if (sessionStorage.getItem('zb-l')) return;
  sessionStorage.setItem('zb-l', '1');
  localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify(x));
}, l);

async function ready(page, name, path, l) {
  await expect(page.locator('html')).toHaveAttribute('lang', l);
  await expect(page.locator('html')).not.toHaveAttribute('data-lang-wait', '');
  if (name === 'home') await expect(page.locator('#app[data-ready="true"]')).toBeVisible();
  else if (name === 'instellingen') await expect(page.locator('#full .kl-btn').first()).toBeVisible();
  else if (name === 'locked') await expect(page.locator('.kl-locked')).toBeVisible();
  else await expect(page.locator('#levels button').first()).toBeAttached();
  if (path.includes('/legpuzzel/') || path.includes('/schuifpuzzel/')) await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
  await page.waitForTimeout(300);
}

// texts every language may share with Dutch or English: names, symbols, numbers, and words that really are
// the same (de "Normal", fr "Puzzle", es "Normal" ...)
const SAME = /^(Cortibo|Cortibo · \S+|Honeybomb|Bazibo|Sudoku|Sudoku · Cortibo|Backgammon|Backgammon · Cortibo|Mahjong|Mahjong · Cortibo|Westerweel Works|Privacy|OK|Menu|Normal|Computer|Puzzle|Puzzle · Cortibo|Start|Tempo|Pause|Bar|Nederlands|English|Deutsch|Français|Español|NL|EN|Google Play|App Store|[\W\d_]*|[A-Z]|[a-h]|\d+[×x]\d+|\d+ ?(letters)?|Stripe|iDEAL|pips|Hint|Hints|Archief \(volledige versie\)|BZB1\.…)$/;
const SAME_LANG = {
  de: /^(Klein|Dame|Dame · Cortibo|Tipp|Remis|Info|Normal|Automatisch|Level|Start|Pause|Ⅱ Pause|Match)$/,
  fr: /^(Dames|Double|Puzzle|Normal|Taquin|Info|Niveau|Notes|Licences|triangle|Points|Match|Score|Solution|Pause|Ⅱ Pause|1 point|pips|Partie|\(rond\))$/,
  es: /^(Normal|Puzle|Info|Total|Pausa|Match)$/,
  uk: /^(Українська)$/,
};

function shownTexts() {
  const skip = (el) => el.closest('.ws-words, .ws-grid, #meta, .sd-grid, .sd-pad, .st-grid, .tw-board, .kz-tray, .sc-tubes, .z-art, [data-no-swap], [lang="nl"]:not(html), [lang="en"]:not(html), .kl-timer, [hidden], script, style, noscript, option, .sk-moves');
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
  ['code card', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01', async (page) => {
    await page.locator('#menuBtn').click();
    await page.locator('#levels [data-locked="true"]').first().click();
    await page.locator('#unlockDialog #codeStart').click();
    await expect(page.locator('#unlockDialog #codeInput')).toBeVisible();
  }],
  // a riddle answered (after two hints): the verdict, the line quoted, the explanation, the status
  ['raadsel answered', '/klassiek/raadsel/?niveau=makkelijk&nr=layout01', async (page) => {
    await page.locator('#hintBtn').click();
    await page.locator('#hintBtn').click();
    await page.locator('.rd-opt:not(:disabled)').first().click();
    await page.locator('#pickBtn').click();
    await expect(page.locator('#result')).toBeVisible();
  }],
  ['menu', '/klassiek/backgammon/?niveau=makkelijk&nr=layout01', async (page) => { await page.locator('#menuBtn').click(); await expect(page.locator('#gameMenu #levels button').first()).toBeVisible(); }],
  ...[['tweeling', 'endCard'], ['kiezels', 'end'], ['schenken', 'doneCard']].map(([g, id]) => [`end card (${g})`, `/klassiek/${g}/?niveau=${g === 'kiezels' ? 'rustig' : '4'}&nr=layout01`, async (page) => {
    await page.evaluate((i) => { document.getElementById(i).hidden = false; }, id);
  }]),
];

for (const [name, path, open] of STATES) {
  test(`de, fr, es, uk: ${name} has no text left in Dutch or English`, async ({ browser }, testInfo) => {
    // the words are the same in every browser: one project reads them
    test.skip(testInfo.project.name !== 'desktop-chromium', 'read once, in desktop Chromium');
    test.setTimeout(120_000);
    const read = async (l) => {
      const ctx = await browser.newContext({ storageState: 'tests/e2e/how-seen.json', serviceWorkers: 'block' });
      await siteFromDisk(ctx);
      const page = await ctx.newPage();
      await choose(page, l);
      await page.goto(path);
      await ready(page, name, path, l);
      if (open) await open(page);
      await page.waitForTimeout(300);
      const texts = await page.evaluate(shownTexts);
      await ctx.close();
      return texts;
    };
    const known = new Set([...(await read('nl')), ...(await read('en'))]);
    const left = {};
    for (const l of READ.filter((x) => plays(x, name))) {
      const same = [...new Set((await read(l)).filter((t) => known.has(t) && !SAME.test(t) && !SAME_LANG[l].test(t)))];
      if (same.length) left[l] = same;
    }
    expect(left).toEqual({});
  });
}

// nothing spills out: not the page sideways, not a label out of its button (German's long words)
function overflow() {
  const out = [];
  const de = document.documentElement;
  if (de.scrollWidth > innerWidth + 1) out.push(`page ${de.scrollWidth} > ${innerWidth}`);
  for (const el of document.querySelectorAll('button, .kl-btn, .z-tile, .z-name, h1, h2, label, .kl-levels button')) {
    if (el.closest('[hidden], dialog:not([open]), .sr-only')) continue;
    const r = el.getBoundingClientRect();
    // a visually hidden heading (the 1 px clip of .sr-only and the like) is for a screen reader only
    if (r.width < 4 || r.height < 4) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') out.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}" ${el.scrollWidth} > ${el.clientWidth}`);
    if (r.right > innerWidth + 1 || r.left < -1) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || '').trim().slice(0, 40)}" off screen (${Math.round(r.left)}..${Math.round(r.right)})`);
  }
  return out;
}

for (const [w, h, label] of [[360, 740, 'phone 360'], [1280, 800, 'desktop']]) {
  for (const [name, path] of PAGES) {
    test(`de, fr, es, uk at ${label}: ${name} fits`, async ({ browser }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop-chromium', 'the layout once, in Chromium at the given sizes');
      test.setTimeout(120_000);
      const shots = process.env.TALEN_SHOTS;
      for (const l of READ.filter((x) => plays(x, name))) {
        const ctx = await browser.newContext({ storageState: 'tests/e2e/how-seen.json', serviceWorkers: 'block', viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1, hasTouch: w < 500 });
        await siteFromDisk(ctx);
        const page = await ctx.newPage();
        await choose(page, l);
        await page.goto(path);
        await ready(page, name, path, l);
        expect(await page.evaluate(overflow), `${l} ${name}`).toEqual([]);
        if (await page.locator('#menuBtn').isVisible()) {
          await page.locator('#menuBtn').click();
          await expect(page.locator('#gameMenu').first()).toBeVisible();
          await page.waitForTimeout(200);
          expect(await page.evaluate(overflow), `${l} ${name}, the menu`).toEqual([]);
          if (shots) { mkdirSync(shots, { recursive: true }); await page.screenshot({ path: `${shots}/${l}-${w}-${name}-menu.png` }); }
          await page.keyboard.press('Escape');
        }
        if (shots) { mkdirSync(shots, { recursive: true }); await page.goto(path); await ready(page, name, path, l); await page.screenshot({ path: `${shots}/${l}-${w}-${name}.png`, fullPage: name === 'home' || name === 'instellingen' }); }
        await ctx.close();
      }
    });
  }
}

for (const l of LANGS) {
  test(`${l}: the games of words are not on the home, and their pages go home`, async ({ page }) => {
    await choose(page, l);
    await page.goto('/puzzels/');
    await ready(page, 'home', '/puzzels/', l);
    for (const g of WORD_GAMES) await expect(page.locator(`.z-tile[data-game="${g}"]`)).toBeHidden();
    // Woordraden and Groeiwoord have their own word lists in every language (26 Dec 2026)
    await expect(page.locator('.z-section[data-section="woorden"]')).toBeVisible();
    for (const g of ['woordraden', 'groeiwoord', 'kruiswoord', 'woordzoeker']) await expect(page.locator(`.z-tile[data-game="${g}"]`)).toBeVisible();
    for (const g of ['sudoku', 'schaak', 'backgammon', 'kluis', 'raadsel']) await expect(page.locator(`.z-tile[data-game="${g}"]`)).toBeVisible();
    // Honeybomb waits for its own puzzles in this language: its tile is hidden (above)
  });
}

// the games of words in the page's own language: its words, its keyboard, no NL/EN switch
const OWN_KEYS = { de: 'Ä', fr: 'A', es: 'Ñ' };
for (const l of LANGS) {
  test(`${l}: Woordraden plays its own words on its own keyboard`, async ({ page }) => {
    await choose(page, l);
    await page.goto('/klassiek/woordraden/?niveau=4&nr=layout01');
    await ready(page, 'woordraden', '/klassiek/woordraden/', l);
    await expect(page.locator('#langs')).toBeHidden();
    await expect(page.locator(`#keys [data-key="${OWN_KEYS[l]}"]`)).toBeVisible();
    if (l === 'fr') await expect(page.locator('#keys .kw-row').first()).toHaveText(/^AZERTY/);
    // a physical keyboard's own letter lands on the board (German ä, Spanish ñ; a French é as E)
    const typed = { de: ['ä', 'Ä'], fr: ['é', 'E'], es: ['ñ', 'Ñ'] }[l];
    // (Playwright presses only US-layout keys: the keydown a German, French or Spanish keyboard sends)
    await page.evaluate((key) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })), typed[0]);
    await expect(page.locator('#board .wr-row').first().locator('.wr-tile').first()).toHaveText(typed[1]);
    if (l === 'de') {
      // ß types SS, as the games write it (it typed nothing before, 26 Dec 2026)
      await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ß', bubbles: true, cancelable: true })));
      const tiles = page.locator('#board .wr-row').first().locator('.wr-tile');
      await expect(tiles.nth(1)).toHaveText('S');
      await expect(tiles.nth(2)).toHaveText('S');
    }
    // the answer is a word of this language's list
    const ok = await page.evaluate(async (x) => {
      const d = await (await fetch(`/klassiek/woordraden/${x}-4.json`)).json();
      return d.language === x && d.answers.length > 500;
    }, l);
    expect(ok).toBe(true);
  });
  test(`${l}: Groeiwoord plays a ladder of this language`, async ({ page }) => {
    await choose(page, l);
    await page.goto('/klassiek/groeiwoord/?niveau=4-7&nr=layout01');
    await ready(page, 'groeiwoord', '/klassiek/groeiwoord/', l);
    await expect(page.locator('#app')).toHaveAttribute('data-lang', l);
  });
}

for (const l of LANGS) {
  test(`${l}: Kruiswoord and Woordzoeker play this language's clues and themes`, async ({ page }) => {
    await choose(page, l);
    await page.goto('/klassiek/kruiswoord/?niveau=klein&nr=layout01');
    await ready(page, 'kruiswoord', '/klassiek/kruiswoord/', l);
    await expect(page.locator('#langs')).toBeHidden();
    const clue = await page.evaluate(async (x) => (await (await fetch(`/klassiek/kruiswoord/woorden-${x}.json`)).json()).language, l);
    expect(clue).toBe(l);
    if (l === 'de') {
      // ß types S, S into the selected word (26 Dec 2026): two squares, nothing else
      await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'ß', bubbles: true, cancelable: true })));
      await expect(page.locator('.kw-ch', { hasText: /^S$/ })).toHaveCount(2);
    }
    await page.goto('/klassiek/woordzoeker/?niveau=klein&nr=layout01');
    await ready(page, 'woordzoeker', '/klassiek/woordzoeker/', l);
    await expect(page.locator('#meta span[lang]')).toHaveAttribute('lang', l);
    // the list in the language's own spelling (26 Dec 2026): German nouns with a capital
    if (l === 'de') await expect(page.locator('#words li span[lang]').first()).toHaveText(/^[A-ZÄÖÜ]/);
  });
}

test('Instellingen › Taal: seven choices with taal-defres and taal-uk, Deutsch and back to automatic', async ({ page }) => {
  await page.goto('/puzzels/instellingen/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl');
  await expect(page.locator('#langSwitch button')).toHaveCount(7);
  for (const [l, h1] of Object.entries(H1)) {
    await page.locator(`#langSwitch [data-choice="${l}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('lang', l);
    await expect(page.locator('h1')).toHaveText(h1);
    await expect(page.locator(`#langSwitch [data-choice="${l}"]`)).toHaveAttribute('aria-pressed', 'true');
  }
  await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=layout01');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await page.goto('/puzzels/instellingen/');
  await page.locator('#langSwitch [data-choice="auto"]').click();
  await expect(page.locator('html')).not.toHaveAttribute('lang', 'es');
});

test.describe('flag taal-defres off', () => {
  test.use({ serviceWorkers: 'block' });
  test('flag taal-defres off: a German choice is not kept, four choices in Taal (Ukrainian has its own flag)', async ({ page }) => {
    await page.route('**/config.json', async (r) => {
      const res = await r.fetch();
      const j = await res.json();
      j.platform.flags['taal-defres'] = 'off';
      await r.fulfill({ response: res, json: j });
    });
    await choose(page, 'de');
    await page.goto('/puzzels/instellingen/');
    await expect(page.locator('html')).not.toHaveAttribute('lang', 'de');
    await expect(page.locator('#langSwitch button')).toHaveCount(4);
    await page.goto('/puzzels/');
    await expect(page.locator('.z-tile[data-game="honeybomb"]')).toBeVisible();
  });
});
