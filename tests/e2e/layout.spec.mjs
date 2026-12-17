// The layout grid (Mark, 17 Dec 2026: "Overal moet de app er echt beter uitzien ... Geen aligning van
// CSS, schots en scheef"): every Zirabo page at four sizes (360×640, 390×844, 768×1024, 1280×800).
// Nothing sticks out of the window or out of its own box, the rows of buttons are as wide as the
// header and their buttons share one top and one height, the play area stands in the middle.
import { test, expect } from '@playwright/test';

const SIZES = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  // English (flag taal-en) at the narrowest and the widest: its words must fit the same buttons
  { width: 360, height: 640, lang: 'en' },
  { width: 1280, height: 800, lang: 'en' },
];

const PAGES = [
  ['home', '/puzzels/'],
  ['instellingen', '/puzzels/instellingen/'],
  ['honeybomb', '/?lang=nl'],
  ['honeybomb-vrij', '/?lang=nl&nieuw=1'],
  ['woordzoeker', '/klassiek/woordzoeker/?niveau=klein&nr=layout01'],
  ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
  ['sterren', '/klassiek/sterren/?niveau=6&nr=layout01'],
  ['kruiswoord', '/klassiek/kruiswoord/?niveau=klein&nr=layout01'],
  ['woordraden', '/klassiek/woordraden/?niveau=4&nr=layout01'],
  ['schenken', '/klassiek/schenken/?niveau=4&nr=layout01'],
  ['schenken-10', '/klassiek/schenken/?niveau=10&nr=layout01'],
  ['tweeling', '/klassiek/tweeling/?niveau=4&nr=layout01'],
  ['kiezels', '/klassiek/kiezels/?niveau=rustig&nr=layout01'],
  ['unlock', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
];

// rows whose buttons must line up: one top and one height on a line, as wide as the column
const ROWS = ['.kl-levels', '.kl-switches', '.sd-tools', '.sd-pad', '.kl-more', '.tw-bar', '.kw-clue', 'dialog[open] .kl-actions', '.z-card .kl-actions'];
const COLUMN_ROWS = ['.kl-top', '.kl-switches', '.kl > .kl-levels', '.kl > .sd-tools', '.kl > .sd-pad', '.kl > .kl-more', '.tw-bar', '.kw-clue'];

/** Everything wrong with the page's layout, as a list of lines (empty = fine). Runs in the page. */
function layoutProblems({ rows, columnRows }) {
  const out = [];
  const vw = document.documentElement.clientWidth;
  const shown = (el) => {
    if (!el.isConnected || el.closest('[hidden], .sr-only')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'absolute' && el.getBoundingClientRect().width <= 1) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList.length ? `.${[...el.classList].join('.')}` : ''}`;
  if (document.documentElement.scrollWidth > vw + 1) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${vw}`);
  // nothing outside the window, sideways
  for (const el of document.querySelectorAll('body *')) {
    if (!shown(el) || el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (el.closest('.z-tip')) continue;
    const r = el.getBoundingClientRect();
    if (r.left < -1 || r.right > vw + 1) out.push(`off screen: ${name(el)} ${Math.round(r.left)}..${Math.round(r.right)} of ${vw}`);
  }
  // no label spills out of its button, switch, pill or title
  for (const el of document.querySelectorAll('button, a.kl-btn, select, .kl-timer, .kl-top, .kl-top h1, .top, .tw-score, .sc-moves, .z-name, .puzzle-no, .level-badge')) {
    if (!shown(el)) continue;
    if (el.scrollWidth > el.clientWidth + 1) out.push(`text spills: ${name(el)} "${el.textContent.trim().slice(0, 30)}" ${el.scrollWidth} > ${el.clientWidth}`);
  }
  // nothing spills out of a board: every square inside the board's box
  for (const board of document.querySelectorAll('.ws-board, .sd-grid, .st-grid, .kw-grid, .wr-board, .tw-board, .kz-tray, .sc-tube')) {
    if (!shown(board)) continue;
    const b = board.getBoundingClientRect();
    for (const cell of board.querySelectorAll('.ws-cell, .sd-cell, .st-cell, .kw-cell, .wr-tile, .tw-cell, .kz-cell, .sc-layer')) {
      const r = cell.getBoundingClientRect();
      if (r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.right > b.right + 1) {
        out.push(`spills out of its board: ${name(cell)} in ${name(board)}`);
        break;
      }
    }
  }
  // the letters and digits stay inside their squares
  for (const cell of document.querySelectorAll('.ws-cell, .sd-cell, .st-cell, .kw-cell, .wr-tile, .tw-cell')) {
    if (!shown(cell) || !cell.textContent.trim()) continue;
    if (cell.scrollHeight > cell.clientHeight + 2 || cell.scrollWidth > cell.clientWidth + 2) { out.push(`text too big for its square: ${name(cell)}`); break; }
  }
  // a row of buttons: on each line one top and one height
  for (const sel of rows) {
    for (const row of document.querySelectorAll(sel)) {
      if (!shown(row)) continue;
      // a wrapper without a box of its own (display: contents) counts with its children
      const kids = [...row.children]
        .flatMap((k) => (getComputedStyle(k).display === 'contents' ? [...k.children] : [k]))
        .filter((k) => shown(k) && getComputedStyle(k).position !== 'absolute'
          && k.matches('button, a, select, .kl-btn, .tw-score, .sc-moves, .kl-levels, .kw-lang, p'));
      // one line: boxes that overlap from top to bottom
      const lines = [];
      for (const k of kids) {
        const r = k.getBoundingClientRect();
        const line = lines.find((l) => r.top < l.bottom && r.bottom > l.top);
        if (line) { line.items.push({ k, r }); line.top = Math.min(line.top, r.top); line.bottom = Math.max(line.bottom, r.bottom); }
        else lines.push({ top: r.top, bottom: r.bottom, items: [{ k, r }] });
      }
      for (const { items: line } of lines) {
        const controls = line.filter(({ k }) => !k.matches('p') || k.matches('.tw-score'));
        if (controls.length < 2) continue;
        const [first] = controls;
        for (const { k, r } of controls.slice(1)) {
          if (Math.abs(r.top - first.r.top) > 1.5 || Math.abs(r.height - first.r.height) > 1.5) {
            out.push(`row ${sel}: ${name(k)} top ${Math.round(r.top)} h ${Math.round(r.height)} vs ${name(first.k)} top ${Math.round(first.r.top)} h ${Math.round(first.r.height)}`);
          }
        }
      }
    }
  }
  // the column: header, switches, tool rows and the bar under the game share one left and right edge
  const top = document.querySelector('.kl-top');
  if (top && shown(top)) {
    const t = top.getBoundingClientRect();
    for (const sel of columnRows) {
      for (const el of document.querySelectorAll(sel)) {
        if (!shown(el)) continue;
        const r = el.getBoundingClientRect();
        if (Math.abs(r.left - t.left) > 1.5 || Math.abs(r.right - t.right) > 1.5) {
          out.push(`not in the column: ${sel} ${Math.round(r.left)}..${Math.round(r.right)} vs header ${Math.round(t.left)}..${Math.round(t.right)}`);
        }
      }
    }
    // the column itself stands in the middle of the window
    const mid = (t.left + t.right) / 2;
    if (Math.abs(mid - vw / 2) > 2) out.push(`column off centre: middle ${Math.round(mid)} of ${vw}`);
    // and the play area in the middle of the column
    const board = document.querySelector('.sd-grid, .st-grid, .ws-board, .kw-grid, .wr-board, .tw-board, .kz-tray, .sc-tubes');
    if (board && shown(board)) {
      const b = board.getBoundingClientRect();
      const inner = board.matches('.sc-tubes') ? [...board.children].map((c) => c.getBoundingClientRect()) : [b];
      const l = Math.min(...inner.map((r) => r.left));
      const rr = Math.max(...inner.map((r) => r.right));
      if (Math.abs((l + rr) / 2 - mid) > 2) out.push(`play area off centre: ${Math.round(l)}..${Math.round(rr)} in ${Math.round(t.left)}..${Math.round(t.right)}`);
    }
  }
  return out;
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

for (const size of SIZES) {
  test.describe(`${size.width}×${size.height}${size.lang ? ` ${size.lang}` : ''}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });
    for (const [page, path] of PAGES) {
      test(`${page}: nothing off screen or spilling, rows aligned, centred`, async ({ page: p }) => {
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        if (page.endsWith('-10')) await fullVersion(p);
        if (size.lang) {
          await p.addInitScript((l) => {
            localStorage.setItem('honeybomb:v1:klassiek:pref:taal', JSON.stringify(l));
            localStorage.setItem('honeybomb:v1:lang', JSON.stringify(l));
          }, size.lang);
        }
        await p.goto(size.lang && page.startsWith('honeybomb') ? path.replace('lang=nl', `lang=${size.lang}`) : path);
        // wait until the page has drawn its board, not only its first button
        if (page === 'home') await expect(p.locator('#app[data-ready="true"]')).toBeVisible();
        else if (page === 'instellingen') await expect(p.locator('#full .kl-btn').first()).toBeVisible();
        else if (page.startsWith('honeybomb')) await expect(p.locator('#app:not([data-phase="loading"]) .tile').first()).toBeVisible();
        else await expect(p.locator('.ws-cell, .sd-cell, .st-cell, .kw-cell, .wr-tile, .tw-cell, .kz-cell, .sc-tube').first()).toBeVisible();
        if (page === 'unlock') {
          await p.locator('#levels [data-locked="true"]').first().click();
          await expect(p.locator('#unlockDialog[open]')).toBeVisible();
        }
        await p.evaluate(() => document.fonts.ready);
        const problems = await p.evaluate(layoutProblems, { rows: ROWS, columnRows: COLUMN_ROWS });
        expect(problems).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test.describe('Schenken rows', () => {
  // the config is changed per test: no service worker in between
  test.use({ serviceWorkers: 'block' });
  test('Schenken: the tubes stand in balanced rows that follow the count', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fullVersion(page);
    for (const [level, perRow] of [['4', [6]], ['6', [4, 4]], ['8', [5, 5]], ['10', [6, 6]]]) {
      await page.goto(`/klassiek/schenken/?niveau=${level}&nr=layout01`);
      await expect(page.locator('.sc-tube').first()).toBeVisible();
      const rows = await page.locator('.sc-tube').evaluateAll((ts) => {
        const tops = new Map();
        for (const t of ts) { const y = Math.round(t.getBoundingClientRect().top); tops.set(y, (tops.get(y) ?? 0) + 1); }
        return [...tops.values()];
      });
      expect(rows).toEqual(perRow);
    }
  });
});
