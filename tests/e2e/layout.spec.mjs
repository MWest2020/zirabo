// The layout grid (Mark, 17 Dec 2026: "Overal moet de app er echt beter uitzien ... Geen aligning van
// CSS, schots en scheef"): every Cortibo page at four sizes (360×640, 390×844, 768×1024, 1280×800).
// Nothing sticks out of the window or out of its own box, the rows of buttons are as wide as the
// header and their buttons share one top and one height, the play area stands in the middle.
import { test, expect } from '@playwright/test';
import { picturesFromDisk } from './pictures.mjs';

// Legpuzzel's pictures from disk in every test here (tests/e2e/pictures.mjs)
test.beforeEach(({ context }) => picturesFromDisk(context));

const SIZES = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  // English (flag taal-en) at the narrowest and the widest: its words must fit the same buttons
  { width: 360, height: 640, lang: 'en' },
  { width: 1280, height: 800, lang: 'en' },
  // a phone on its side (the "short landscape" class, klassiek.css): the smallest and a common one
  { width: 640, height: 360 },
  { width: 844, height: 390 },
];
// every phone on its side the fit test opens (640 to 932 wide, at most 500 high)
const LANDSCAPE = [[640, 360], [740, 360], [844, 390], [915, 412]];

const PAGES = [
  ['home', '/puzzels/'],
  ['instellingen', '/puzzels/instellingen/'],
  ['honeybomb', '/honeybomb/?lang=nl'],
  ['honeybomb-vrij', '/honeybomb/?lang=nl&nieuw=1'],
  ['woordzoeker', '/klassiek/woordzoeker/?niveau=klein&nr=layout01'],
  ['sudoku', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
  ['sterren', '/klassiek/sterren/?niveau=6&nr=layout01'],
  ['kruiswoord', '/klassiek/kruiswoord/?niveau=klein&nr=layout01'],
  ['woordraden', '/klassiek/woordraden/?niveau=4&nr=layout01'],
  ['schenken', '/klassiek/schenken/?niveau=4&nr=layout01'],
  ['schenken-10', '/klassiek/schenken/?niveau=10&nr=layout01'],
  ['tweeling', '/klassiek/tweeling/?niveau=4&nr=layout01'],
  ['kiezels', '/klassiek/kiezels/?niveau=rustig&nr=layout01'],
  ['legpuzzel', '/klassiek/legpuzzel/?niveau=16&nr=layout01'],
  ['legpuzzel-64', '/klassiek/legpuzzel/?niveau=64&nr=layout01'],
  ['schuifpuzzel', '/klassiek/schuifpuzzel/?niveau=3&nr=layout01'],
  ['schuifpuzzel-5', '/klassiek/schuifpuzzel/?niveau=5&nr=layout01'],
  ['dammen', '/klassiek/dammen/?niveau=makkelijk&nr=layout01'],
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
  ['unlock', '/klassiek/sudoku/?niveau=makkelijk&nr=layout01'],
  // the focus menu open (flag 'focus'): Kruiswoord's has the most in it (levels, language, bar)
  ['menu', '/klassiek/kruiswoord/?niveau=klein&nr=layout01'],
];

// (Kruiswoord's tools share their row with the folded clue list on a phone, so they are half the column)
// rows whose buttons must line up: one top and one height on a line, as wide as the column
const ROWS = ['.kl-levels', '.kl-switches', '.sd-tools', '.sd-pad', '.kl-more', '.tw-bar', '.kw-clue', 'dialog[open] .kl-actions', '.z-card .kl-actions'];
const COLUMN_ROWS = ['.kl-top', '.kl > .kl-switches', '.kl > .kl-levels', '.kl:not([data-game="kruiswoord"]) > .sd-tools', '.kl > .sd-pad', '.kl > .kl-more', '.tw-bar', '.kw-clue'];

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
  for (const board of document.querySelectorAll('.ws-board, .sd-grid, .st-grid, .tr-grid, .gw-ladder, .ks-board, .rk-grid, .sk-board, .kw-grid, .wr-board, .tw-board, .kz-tray, .sc-tube')) {
    if (!shown(board)) continue;
    const b = board.getBoundingClientRect();
    for (const cell of board.querySelectorAll('.ws-cell, .sd-cell, .st-cell, .tr-c, .tr-s, .gw-t, .ks-slot, .ks-fb, .rk-c, .rk-k, .lg-c, .sk-sq, .kw-cell, .wr-tile, .tw-cell, .kz-cell, .sc-layer')) {
      const r = cell.getBoundingClientRect();
      if (r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.right > b.right + 1) {
        out.push(`spills out of its board: ${name(cell)} in ${name(board)}`);
        break;
      }
    }
  }
  // the letters and digits stay inside their squares
  for (const cell of document.querySelectorAll('.ws-cell, .sd-cell, .st-cell, .tr-c, .rk-c, .gw-t, .gw-key, .kw-cell, .wr-tile, .tw-cell')) {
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
  // the column: header, switches, tool rows and the bar under the game share one left and right edge.
  // A wide screen (a laptop) has two columns: the stage with the board on the left, everything else in a
  // rail on the right; the header spans both.
  const top = document.querySelector('.kl-top');
  const wide = matchMedia('(min-width: 960px) and (min-aspect-ratio: 5/4)').matches && !!document.querySelector('.kl[data-game]');
  // a phone on its side: the header across the top, the stage on the left, the rows beside it, the tool rail
  // at the right edge. Everything inside the window, nothing over anything else, the rail under the "?"
  const short = matchMedia('(orientation: landscape) and (max-height: 500px)').matches && !!document.querySelector('.kl[data-game]');
  if (short && top && shown(top)) {
    const vh = window.innerHeight;
    const boxes = [];
    const t = top.getBoundingClientRect();
    boxes.push(['header', t]);
    const panel = document.querySelector('.kl > main .kl-panel');
    if (panel && shown(panel)) boxes.push(['panel', panel.getBoundingClientRect()]);
    const rail = document.querySelector('.kl > .sd-tools, .kl > .ls-rail');
    for (const el of document.querySelectorAll('.kl > :not(.kl-top, main, dialog, .z-tip)')) {
      if (!shown(el) || getComputedStyle(el).position === 'absolute') continue;
      // the rail as the box of its buttons (its own box runs to the foot)
      const r = el === rail
        ? [...el.children].filter(shown).map((k) => k.getBoundingClientRect()).reduce((a, b) => ({ left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) }))
        : el.getBoundingClientRect();
      boxes.push([name(el), r]);
    }
    for (const [n, r] of boxes) if (r.bottom > vh + 1 || r.top < -1) out.push(`below the fold: ${n} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${vh}`);
    // the header's own buttons inside the window too (a squeezed header row once pushed them off the top)
    for (const b of top.querySelectorAll('button, a')) {
      if (!shown(b)) continue;
      const r = b.getBoundingClientRect();
      if (r.top < -1 || r.bottom > vh + 1) out.push(`header button off the screen: ${name(b)} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${vh}`);
    }
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const [a, ra] = boxes[i];
        const [b, rb] = boxes[j];
        const x = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const y = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (x > 1 && y > 1) out.push(`overlap: ${a} and ${b}`);
      }
    }
    // the rail under the header's right edge (the "?")
    if (rail && shown(rail)) {
      const r = rail.getBoundingClientRect();
      if (Math.abs(r.right - t.right) > 1.5) out.push(`rail not under the header's right edge: ${Math.round(r.right)} vs ${Math.round(t.right)}`);
    }
  } else if (top && shown(top)) {
    const t = top.getBoundingClientRect();
    const mid = (t.left + t.right) / 2;
    // the column (or the pair of columns) stands in the middle of the window
    if (Math.abs(mid - vw / 2) > 2) out.push(`column off centre: middle ${Math.round(mid)} of ${vw}`);
    const panel = document.querySelector('.kl-panel');
    if (wide) {
      const stage = document.querySelector('.kl > main').getBoundingClientRect();
      // the header keeps one width whatever the board's shape; the stage and the rail stand as a pair in its middle
      if (stage.left < t.left - 1.5) out.push(`stage left of the header: ${Math.round(stage.left)} vs ${Math.round(t.left)}`);
      // the rail: every row from the stage's right (plus the gap) to the header's right edge
      let rail = null;
      for (const sel of columnRows.filter((x) => x !== '.kl-top')) {
        for (const el of document.querySelectorAll(sel)) {
          if (!shown(el)) continue;
          const r = el.getBoundingClientRect();
          rail ??= r;
          if (Math.abs(r.left - rail.left) > 1.5 || Math.abs(r.right - rail.right) > 1.5) out.push(`not in the rail: ${sel} ${Math.round(r.left)}..${Math.round(r.right)} vs rail ${Math.round(rail.left)}..${Math.round(rail.right)}`);
          if (Math.abs((stage.left + r.right) / 2 - mid) > 2) out.push(`pair off centre: ${Math.round(stage.left)}..${Math.round(r.right)} around ${Math.round(mid)}`);
          if (r.left < stage.right + 16) out.push(`rail over the stage: ${sel} starts at ${Math.round(r.left)}, stage ends at ${Math.round(stage.right)}`);
          if (r.width < 300) out.push(`rail too narrow: ${sel} ${Math.round(r.width)}px`);
        }
      }
      // the rail's rows stand beside the panel, not above or under it
      if (panel && shown(panel) && rail) {
        const pr = panel.getBoundingClientRect();
        const rows = [...document.querySelectorAll('.kl > :not(.kl-top, main, dialog)')].filter(shown).map((el) => el.getBoundingClientRect());
        const railTop = Math.min(...rows.map((r) => r.top));
        const railBottom = Math.max(...rows.map((r) => r.bottom));
        if (railBottom - railTop <= pr.height + 2 && (railTop < pr.top - 2 || railBottom > pr.bottom + 2)) out.push(`rail not beside the panel: ${Math.round(railTop)}..${Math.round(railBottom)} vs panel ${Math.round(pr.top)}..${Math.round(pr.bottom)}`);
      }
    } else {
      for (const sel of columnRows) {
        for (const el of document.querySelectorAll(sel)) {
          if (!shown(el)) continue;
          const r = el.getBoundingClientRect();
          if (Math.abs(r.left - t.left) > 1.5 || Math.abs(r.right - t.right) > 1.5) {
            out.push(`not in the column: ${sel} ${Math.round(r.left)}..${Math.round(r.right)} vs header ${Math.round(t.left)}..${Math.round(t.right)}`);
          }
        }
      }
    }
    // the play area in the middle of its panel, the panel in the middle of the stage, and inside it
    const board = document.querySelector('.sd-grid, .st-grid, .tr-grid, .gw-ladder, .ks-board, .rk-grid, .ws-board, .kw-grid, .wr-board, .tw-board, .kz-tray, .sc-tubes, .lp-table, .dm-board, .sk-board, .bg-board');
    if (board && shown(board) && panel) {
      const b = board.getBoundingClientRect();
      const pr = panel.getBoundingClientRect();
      const stage = document.querySelector('.kl > main').getBoundingClientRect();
      const inner = board.matches('.sc-tubes') ? [...board.children].map((c) => c.getBoundingClientRect()) : [b];
      const l = Math.min(...inner.map((r) => r.left));
      const rr = Math.max(...inner.map((r) => r.right));
      if (Math.abs((l + rr) / 2 - (pr.left + pr.right) / 2) > 2) out.push(`play area off centre: ${Math.round(l)}..${Math.round(rr)} in panel ${Math.round(pr.left)}..${Math.round(pr.right)}`);
      if (Math.abs((pr.left + pr.right) / 2 - (stage.left + stage.right) / 2) > 2) out.push(`panel off centre: ${Math.round(pr.left)}..${Math.round(pr.right)} in stage ${Math.round(stage.left)}..${Math.round(stage.right)}`);
      if (pr.left < stage.left - 1 || pr.right > stage.right + 1 || pr.top < stage.top - 1 || pr.bottom > stage.bottom + 4) {
        out.push(`panel out of its stage: ${Math.round(pr.left)},${Math.round(pr.top)}..${Math.round(pr.right)},${Math.round(pr.bottom)} in ${Math.round(stage.left)},${Math.round(stage.top)}..${Math.round(stage.right)},${Math.round(stage.bottom)}`);
      }
      // the panel hugs its board: no wide empty card around a small board
      if (pr.width - (rr - l) > 80) out.push(`panel does not hug its board: panel ${Math.round(pr.width)}px, board ${Math.round(rr - l)}px`);
    }
  }
  return out;
}

/**
 * Clipping (Mark, 17 Dec 2026: "the top of the tubes is cut off ... Dit soort slordigheden kunnen niet door
 * naar productie"): nothing that is drawn is cut off by a box that clips (overflow hidden or clip, or a
 * scroller's sides). For every shown element: its box, grown by its outer shadows (the blur counted half:
 * its faint tail may fade into the edge) and, for anything that takes focus, by its focus ring, stays inside
 * the padding box of every ancestor that clips it (overflow hidden or clip; a scroller's sides; a scroller that
 * does not scroll, like an open dialog, also up and down). Runs in the page; focuses elements, so it goes last.
 */
function clipProblems({ requireRings = true } = {}) {
  const out = [];
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.classList.length ? `.${[...el.classList].join('.')}` : ''}`;
  const shown = (el) => {
    if (!el.isConnected || el.closest('[hidden], .sr-only, .z-tip, svg')) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const clipsX = (cs) => /hidden|clip|auto|scroll/.test(cs.overflowX);
  // up and down: hidden or clip, or a scroller that does not scroll (a dialog's overflow: auto)
  const clipsY = (cs, a) => /hidden|clip/.test(cs.overflowY) || (/auto|scroll/.test(cs.overflowY) && a.scrollHeight <= a.clientHeight + 1);
  /** every ancestor that clips this element sideways or up and down (not the page itself) */
  const clippers = (el) => {
    const out = [];
    for (let a = el.parentElement; a && a !== document.body && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.position === 'absolute' && a.getBoundingClientRect().width <= 1) return []; // inside an sr-only box
      const x = clipsX(cs);
      const y = clipsY(cs, a);
      if (x || y) out.push({ a, x, y });
    }
    return out;
  };
  /** what an element paints outside its box: [top, right, bottom, left] from its outer shadows */
  const shadow = (cs) => {
    const ext = [0, 0, 0, 0];
    if (cs.boxShadow === 'none') return ext;
    for (const part of cs.boxShadow.split(/,(?![^(]*\))/)) {
      if (/\binset\b/.test(part)) continue;
      const n = (part.replace(/rgba?\([^)]*\)|#[0-9a-f]+|[a-z-]+\([^)]*\)/gi, '').match(/-?[\d.]+px/g) ?? []).map(parseFloat);
      const [ox = 0, oy = 0, blur = 0, spread = 0] = n;
      const g = spread + blur / 2;
      ext[0] = Math.max(ext[0], g - oy);
      ext[1] = Math.max(ext[1], g + ox);
      ext[2] = Math.max(ext[2], g + oy);
      ext[3] = Math.max(ext[3], g - ox);
    }
    return ext;
  };
  const inside = (el, grow, label) => {
    const r = el.getBoundingClientRect();
    const [t, rt, b, l] = grow;
    for (const c of clippers(el)) {
      const a = c.a.getBoundingClientRect();
      const acs = getComputedStyle(c.a);
      // the padding box: the border box less the borders (a scroller's scrollbar is not drawn on a phone)
      const box = {
        top: a.top + parseFloat(acs.borderTopWidth), bottom: a.bottom - parseFloat(acs.borderBottomWidth),
        left: a.left + parseFloat(acs.borderLeftWidth), right: a.right - parseFloat(acs.borderRightWidth),
      };
      const miss = [];
      if (c.y && r.top - t < box.top - 1) miss.push(`top ${Math.round(box.top - (r.top - t))}px`);
      if (c.y && r.bottom + b > box.bottom + 1) miss.push(`bottom ${Math.round(r.bottom + b - box.bottom)}px`);
      if (c.x && r.left - l < box.left - 1) miss.push(`left ${Math.round(box.left - (r.left - l))}px`);
      if (c.x && r.right + rt > box.right + 1) miss.push(`right ${Math.round(r.right + rt - box.right)}px`);
      if (miss.length) out.push(`${label} of ${name(el)} cut off by ${name(c.a)}: ${miss.join(', ')}`);
    }
  };
  const all = [...document.querySelectorAll('body *')].filter(shown);
  for (const el of all) inside(el, shadow(getComputedStyle(el)), 'box/shadow');
  // focus rings: focus each control the keyboard can reach and measure its ring, an outline or a shadow
  // (the page was put in keyboard mode by the caller, so a focus here shows :focus-visible)
  const focusable = all.filter((el) => el.matches('a[href], button:not(:disabled), select, input, textarea, [tabindex]:not([tabindex="-1"]), .sd-cell, .st-cell, .tr-c, .rk-c, .lg-c, .kw-cell'));
  let clipped = 0;
  let rings = 0;
  for (const el of focusable) {
    if (!clippers(el).length) continue;
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) continue;
    clipped += 1;
    if (!el.matches(':focus-visible')) continue;
    rings += 1;
    const cs = getComputedStyle(el);
    const o = cs.outlineStyle === 'none' ? 0 : parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset);
    const sh = shadow(cs);
    inside(el, sh.map((v) => Math.max(v, o)), 'focus ring');
  }
  document.activeElement?.blur();
  // a page with controls inside a clipping box must really have shown their rings (else the check proved nothing)
  if (requireRings && clipped && !rings) out.push(`focus rings not measured: ${clipped} controls in a clipping box, none showed :focus-visible`);
  // one line per kind of element and its clipper is enough to see the fault
  const seen = new Map();
  for (const l of out) {
    const key = l.replace(/#[\w-]+/g, '').replace(/: (top|right|bottom|left) .*$/, '');
    if (!seen.has(key)) seen.set(key, l);
  }
  return [...seen.values()];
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
      test(`${page}: nothing off screen, spilling or cut off, rows aligned, centred`, async ({ page: p, browserName }) => {
        const errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        if (page.endsWith('-10') || page.endsWith('-64') || page.endsWith('-5')) await fullVersion(p);
        if (page.startsWith('legpuzzel') || page.startsWith('schuifpuzzel')) await picturesFromDisk(p.context());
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
        else await expect(p.locator('.ws-cell, .sd-cell, .st-cell, .kw-cell, .wr-board .wr-tile, .tw-cell, .kz-cell, .sc-tube, .lp-piece:visible, .sp-tile, .dm-man, .tr-c, .gw-t, .ks-slot, .rk-c, .lg-c, .rd-opt, .sk-pc, .bg-ck, .sj-answer, .pr-cell, .db-svg path, .lsp-tile, .rs-term, .tb-tile, .iw-piece').first()).toBeVisible();
        // the picture fully in before the page is left (a transfer cut off midway troubled the dev server)
        if (page.startsWith('legpuzzel') || page.startsWith('schuifpuzzel')) await expect(p.locator('#app[data-picture-ready="true"]')).toBeAttached();
        if (page === 'unlock') {
          // in play the levels are in the menu (flag 'focus'; tests/e2e/focus.spec.mjs)
          await p.locator('#menuBtn').click();
          await p.locator('#levels [data-locked="true"]').first().click();
          await expect(p.locator('#unlockDialog[open]')).toBeVisible();
        }
        if (page === 'menu') {
          await p.locator('#menuBtn').click();
          await expect(p.locator('#gameMenu #newPuzzle')).toBeVisible();
        }
        await p.evaluate(() => document.fonts.ready);
        const problems = await p.evaluate(layoutProblems, { rows: ROWS, columnRows: COLUMN_ROWS });
        expect(problems).toEqual([]);
        // nothing cut off: boxes, shadows and focus rings inside whatever clips them (keyboard mode first)
        await p.keyboard.press('Tab');
        // WebKit may not show :focus-visible on a scripted focus: there the rings are measured when shown
        expect(await p.evaluate(clipProblems, { requireRings: browserName !== 'webkit' })).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test.describe('Schenken rows', () => {
  // the config is changed per test: no service worker in between
  test.use({ serviceWorkers: 'block' });
  test('Schenken: the tubes stand in balanced rows that follow the count', async ({ page }) => {
    await fullVersion(page);
    // a tall phone: six tubes as three and three (big glasses that use the height); a short phone and a
    // wide screen: one row of six
    for (const [size, level, perRow] of [
      [[390, 844], '4', [3, 3]], [[390, 844], '6', [4, 4]], [[390, 844], '8', [5, 5]], [[390, 844], '10', [6, 6]],
      [[360, 640], '4', [6]], [[1280, 800], '4', [6]], [[1280, 800], '10', [6, 6]],
    ]) {
      await page.setViewportSize({ width: size[0], height: size[1] });
      await page.goto(`/klassiek/schenken/?niveau=${level}&nr=layout01`);
      await expect(page.locator('.sc-tube').first()).toBeVisible();
      const rows = await page.locator('.sc-tube').evaluateAll((ts) => {
        const tops = new Map();
        for (const t of ts) { const y = Math.round(t.getBoundingClientRect().top); tops.set(y, (tops.get(y) ?? 0) + 1); }
        return [...tops.values()];
      });
      expect(rows, `${size.join('×')} level ${level}`).toEqual(perRow);
    }
  });

  test('Schenken: every glass whole inside the panel, its rim too, also picked (Mark: "the top of the tubes is cut off")', async ({ page }) => {
    await fullVersion(page);
    for (const [w, h, level] of [[390, 844, '4'], [360, 640, '4'], [1280, 800, '10']]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`/klassiek/schenken/?niveau=${level}&nr=layout01`);
      await expect(page.locator('.sc-tube').first()).toBeVisible();
      // pick the first tube: it rises (wait until its move has ended)
      await page.locator('.sc-tube').first().click();
      await expect(page.locator('.sc-tube.picked')).toHaveCount(1);
      await page.locator('.sc-tube.picked').evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
      const out = await page.evaluate(() => {
        const panel = document.querySelector('.kl-panel').getBoundingClientRect();
        const bad = [];
        for (const t of document.querySelectorAll('.sc-tube')) {
          const r = t.getBoundingClientRect();
          const cs = getComputedStyle(t);
          const rim = getComputedStyle(t, '::before');
          // the rim: a bar across the padding box, its shadows out to both sides
          const xs = rim.boxShadow === 'none' ? [] : rim.boxShadow.split(/,(?![^(]*\))/).map((p) => parseFloat(p.replace(/rgba?\([^)]*\)/g, '').match(/-?[\d.]+px/)?.[0] ?? 'NaN'));
          if (!xs.length || xs.some(Number.isNaN)) { bad.push(`no rim: ${rim.boxShadow}`); continue; }
          const left = r.left + parseFloat(cs.borderLeftWidth) - Math.max(0, -Math.min(...xs));
          const right = r.right - parseFloat(cs.borderRightWidth) + Math.max(0, Math.max(...xs));
          const top = r.top + parseFloat(rim.top);
          if (top < panel.top || r.bottom > panel.bottom || left < panel.left || right > panel.right) {
            bad.push(`glass ${Math.round(left)}..${Math.round(right)} × ${Math.round(top)}..${Math.round(r.bottom)} in panel ${Math.round(panel.left)}..${Math.round(panel.right)} × ${Math.round(panel.top)}..${Math.round(panel.bottom)}`);
          }
          // the layers inside their glass
          for (const l of t.children) {
            const lr = l.getBoundingClientRect();
            if (lr.top < r.top || lr.bottom > r.bottom || lr.left < r.left || lr.right > r.right) bad.push('a layer out of its glass');
          }
        }
        return bad;
      });
      expect(out, `${w}×${h}`).toEqual([]);
    }
  });
});

// A game fits its window: the board sizes itself to the room the rows around it leave (the stage), so
// nothing scrolls where the game should fit. Mark, 17 Dec 2026: Kruiswoord scrolled on a phone and on a laptop.
test.describe('fits without scrolling', () => {
  const GAMES = PAGES.filter(([name]) => !['home', 'instellingen', 'unlock', 'menu'].includes(name));
  const scrolls = () => false; // every game fits, Kruiswoord on the smallest phone too
  for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 800], [1920, 1080], ...LANDSCAPE]) {
    test(`every game at ${w}×${h}`, async ({ page }) => {
      await picturesFromDisk(page.context());
      await page.setViewportSize({ width: w, height: h });
      for (const [name, path] of GAMES) {
        if (scrolls(name, w, h)) continue;
        if (name.endsWith('-10') || name.endsWith('-64') || name.endsWith('-5')) continue; // needs the full version: covered by its own rows test
        await page.goto(path);
        if (name.startsWith('honeybomb')) await expect(page.locator('#app:not([data-phase="loading"]) .tile').first()).toBeVisible();
        else await expect(page.locator('.ws-cell, .sd-cell, .st-cell, .kw-cell, .wr-board .wr-tile, .tw-cell, .kz-cell, .sc-tube, .lp-piece:visible, .sp-tile, .dm-man, .tr-c, .gw-t, .ks-slot, .rk-c, .lg-c, .rd-opt, .sk-pc, .bg-ck, .sj-answer, .pr-cell, .db-svg path, .lsp-tile, .rs-term, .tb-tile, .iw-piece').first()).toBeVisible();
        if (name.startsWith('legpuzzel') || name.startsWith('schuifpuzzel')) await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
        await page.evaluate(() => document.fonts.ready);
        const over = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
        expect(over, `${name} at ${w}×${h} scrolls by ${over}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  test('a wide screen: the board on the left, the controls in a rail on the right, the board as high as the window allows', async ({ page }) => {
    // the switch and the bar in the rail: the page with the focus layout off (with it on they are in the menu,
    // tests/e2e/focus.spec.mjs; the rest of this suite runs with it on)
    await page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), focus: false }; });
    await picturesFromDisk(page.context());
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const [name, path] of GAMES.filter(([n]) => !n.startsWith('honeybomb') && !n.endsWith('-10') && !n.endsWith('-64') && !n.endsWith('-5'))) {
      await page.goto(path);
      await expect(page.locator('.kl-panel')).toBeVisible();
      if (name.startsWith('legpuzzel') || name.startsWith('schuifpuzzel')) await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
      await page.evaluate(() => document.fonts.ready);
      // the board has taken its room (the stage settles a frame after the rows around it)
      await expect.poll(() => page.evaluate(() => { const r = document.querySelector('.kl-panel').getBoundingClientRect(); return Math.max(r.width, r.height); }), { message: `${name}: the panel uses the room` }).toBeGreaterThan(560);
      const m = await page.evaluate(() => {
        const panel = document.querySelector('.kl-panel').getBoundingClientRect();
        const levels = document.querySelector('.kl-levels').getBoundingClientRect();
        const more = document.querySelector('.kl-more').getBoundingClientRect();
        return { panelRight: panel.right, panelH: panel.height, panelW: panel.width, levelsLeft: levels.left, moreLeft: more.left };
      });
      expect(m.levelsLeft, `${name}: the switch beside the panel`).toBeGreaterThan(m.panelRight);
      expect(m.moreLeft, `${name}: the bar beside the panel`).toBeGreaterThan(m.panelRight);
      // the board uses the window: the panel takes most of the height or of its column's width
      expect(Math.max(m.panelH, m.panelW), `${name}: the panel uses the room`).toBeGreaterThan(560);
    }
  });

  test('an end card lies over the board: the page does not move when a game ends', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const [path, id] of [['/klassiek/tweeling/?niveau=4&nr=layout01', 'endCard'], ['/klassiek/kiezels/?niveau=rustig&nr=layout01', 'end'], ['/klassiek/schenken/?niveau=4&nr=layout01', 'doneCard']]) {
      await page.goto(path);
      await expect(page.locator('.kl-panel')).toBeVisible();
      const before = await page.locator('.kl-panel').boundingBox();
      await page.evaluate((i) => { document.getElementById(i).hidden = false; }, id);
      const after = await page.locator('.kl-panel').boundingBox();
      const card = await page.locator(`#${id}`).boundingBox();
      expect(after, path).toEqual(before);
      expect(card.x).toBeGreaterThanOrEqual(before.x - 1);
      expect(card.y).toBeGreaterThanOrEqual(before.y - 1);
      expect(card.x + card.width).toBeLessThanOrEqual(before.x + before.width + 1);
      expect(card.y + card.height).toBeLessThanOrEqual(before.y + before.height + 1);
      // its button inside the card
      const btn = await page.locator(`#${id} .kl-btn`).boundingBox();
      expect(btn.y + btn.height).toBeLessThanOrEqual(card.y + card.height);
      expect(btn.y).toBeGreaterThanOrEqual(card.y);
    }
  });

  test('a finished puzzle shows the end card over its board (Woordraden, really played); Enter out of habit does not start a new puzzle', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/klassiek/woordraden/?niveau=4&nr=layout01');
    await expect(page.locator('.wr-board .wr-tile').first()).toBeVisible();
    const { answer, other } = await page.evaluate(async () => {
      const d = await (await fetch('/klassiek/woordraden/nl-4.json')).json();
      const { answerFor } = await import('/js/klassiek/guess.js');
      const answer = answerFor(d.answers, { kind: 'extra', seed: 'layout01' }, '2026-12-05');
      return { answer, other: d.answers.find((w) => w !== answer) };
    });
    const before = await page.locator('.kl-panel').boundingBox();
    await page.keyboard.type(other.toLowerCase());
    await expect(page.locator('.wr-board .wr-row').first().locator('.wr-tile.right, .wr-tile.elsewhere, .wr-tile.absent')).toHaveCount(4);
    await page.keyboard.type(answer.toLowerCase());
    const card = page.locator('#endCard');
    await expect(card).toBeVisible();
    await expect(card.locator('h2')).toHaveText('Geraden');
    await expect(card.locator('.z-end-line')).toHaveCount(2);
    await expect(card.locator('.z-end-line').first()).toHaveText(/Pogingen\s*2 \/ 6/);
    await expect(card.locator('.z-end-medal')).toBeVisible();
    // the card lies inside the panel and the panel did not move
    const after = await page.locator('.kl-panel').boundingBox();
    for (const k of ['x', 'y', 'width', 'height']) expect(Math.abs(after[k] - before[k]), k).toBeLessThan(1);
    const c = await card.boundingBox();
    expect(c.y).toBeGreaterThanOrEqual(before.y - 1);
    expect(c.y + c.height).toBeLessThanOrEqual(before.y + before.height + 1);
    const btn = await card.locator('#endNew').boundingBox();
    expect(btn.y + btn.height).toBeLessThanOrEqual(c.y + c.height);
    // Enter does nothing here: the card has the focus, not its button
    const url = page.url();
    await page.keyboard.press('Enter');
    await expect(card).toBeVisible();
    expect(page.url()).toBe(url);
    // "Bord bekijken" puts the card away; the status line still says it
    await card.locator('#endPeek').click();
    await expect(card).toHaveCount(0);
    await expect(page.locator('#status')).toContainText('Geraden in 2 pogingen');
  });
});

// A phone on its side (Mark, 22 Dec 2026; docs/plans/new-games-2026-12.md): the level switch is a chip in the
// header and the bar under the game sits behind "Meer" at the foot of the rail; both open a card inside the
// window. Upright and on a laptop neither shows: the switch and the bar stand in their own rows as before.
test.describe('a phone on its side', () => {
  // no offline worker here: every page it visits would start precaching the site, and the navigations cut those
  // downloads off; under WebKit the dev server (workerd) fell over on the broken pipes near the end of the suite
  test.use({ serviceWorkers: 'block' });
  // the chip and "Meer" are the page without the focus layout (flag 'focus' off); with it on, the menu
  // takes their place (tests/e2e/focus.spec.mjs opens it at 844x390 for every game)
  test.beforeEach(({ page }) => page.addInitScript(() => { window.__zbTestFlags = { ...(window.__zbTestFlags ?? {}), focus: false }; }));
  const GAMES = PAGES.filter(([name]) => !['home', 'instellingen', 'unlock', 'menu'].includes(name) && !name.startsWith('honeybomb')
    && !name.endsWith('-10') && !name.endsWith('-64') && !name.endsWith('-5'));
  const inWindow = (page, sel) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => {
    const r = e.getBoundingClientRect();
    return r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 ? null : `${e.id || e.className} ${Math.round(r.left)},${Math.round(r.top)}..${Math.round(r.right)},${Math.round(r.bottom)}`;
  }).filter(Boolean));

  for (const [w, h] of [[640, 360], [844, 390]]) {
    test(`${w}×${h}: the level chip and "Meer" open their cards inside the window, for every game`, async ({ page }) => {
      test.setTimeout(240_000); // every game in one test: a slow browser needs more than the default minute
      await picturesFromDisk(page.context());
      await page.setViewportSize({ width: w, height: h });
      for (const [name, path] of GAMES) {
        await page.goto(path);
        await expect(page.locator('.kl-panel')).toBeVisible();
        if (name.startsWith('legpuzzel') || name.startsWith('schuifpuzzel')) await expect(page.locator('#app[data-picture-ready="true"]')).toBeAttached();
        const chip = page.locator('.kl-top #levelChip');
        await expect(chip, name).toBeVisible();
        await expect(chip, name).toHaveAttribute('aria-expanded', 'false');
        await expect(page.locator('#levels'), `${name}: the switch is folded`).toBeHidden();
        await chip.click();
        await expect(chip).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('#levels button').first(), name).toBeVisible();
        expect(await inWindow(page, '#levels button, .kw-lang button'), `${name}: the levels inside the window`).toEqual([]);
        await expect(page.locator('#levels [aria-pressed="true"]')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('#levels')).toBeHidden();
        await expect(chip).toBeFocused();
        // "Meer": the bar's card beside the rail, its buttons inside the window
        const more = page.locator('#moreBtn');
        await expect(more, name).toBeVisible();
        await expect(page.locator('#more')).toBeHidden();
        await more.click();
        await expect(page.locator('#more #newPuzzle'), name).toBeVisible();
        expect(await inWindow(page, '#more > *'), `${name}: the bar inside the window`).toEqual([]);
        const card = await page.locator('#more').boundingBox();
        const railBtn = await more.boundingBox();
        expect(card.x + card.width, `${name}: the card beside the rail`).toBeLessThanOrEqual(railBtn.x);
        // a tap elsewhere closes it
        await page.mouse.click(w / 2, 20);
        await expect(page.locator('#more')).toBeHidden();
      }
    });
  }

  test('a new puzzle from "Meer" on a phone on its side', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 360 });
    await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=layout01');
    await expect(page.locator('.sd-cell').first()).toBeVisible();
    await page.locator('#moreBtn').click();
    await page.locator('#newPuzzle').click();
    await expect(page).not.toHaveURL(/nr=layout01/);
    await expect(page.locator('.sd-cell').first()).toBeVisible();
  });

  test('turned upright, and on a laptop: no chip and no "Meer"; the switch and the bar in their rows', async ({ page }) => {
    for (const [w, h] of [[360, 640], [390, 844], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/klassiek/sudoku/?niveau=makkelijk&nr=layout01');
      await expect(page.locator('.sd-cell').first()).toBeVisible();
      await expect(page.locator('#levelChip')).toBeHidden();
      await expect(page.locator('#moreBtn')).toBeHidden();
      await expect(page.locator('#levels')).toBeVisible();
      await expect(page.locator('#more #newPuzzle')).toBeVisible();
    }
    // a card open while the phone turns closes, and the rows are back
    await page.setViewportSize({ width: 640, height: 360 });
    await page.locator('#levelChip').click();
    await expect(page.locator('#levels')).toBeVisible();
    await page.setViewportSize({ width: 360, height: 640 });
    await expect(page.locator('#levelChip')).toBeHidden();
    await expect(page.locator('#levels')).toBeVisible();
    await expect(page.locator('#levels')).not.toHaveAttribute('data-open');
  });

  test('Honeybomb on its side: the comb on the left, the time and the words beside it, nothing below the fold', async ({ page }) => {
    for (const [w, h] of LANDSCAPE) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/honeybomb/?lang=nl');
      await expect(page.locator('#app:not([data-phase="loading"]) .tile').first()).toBeVisible();
      await page.locator('#playBtn').click();
      await expect(page.locator('#app[data-phase="go"]')).toBeAttached({ timeout: 10_000 });
      const m = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return { board: r('.board'), grid: r('#grid'), hud: r('.hud'), slots: r('.slots'), scroll: document.documentElement.scrollHeight - innerHeight };
      });
      expect(m.scroll, `${w}×${h}`).toBeLessThanOrEqual(0);
      expect(m.grid.bottom, `${w}×${h}: the comb inside the window`).toBeLessThanOrEqual(h + 1);
      expect(m.hud.left, `${w}×${h}: the time beside the comb`).toBeGreaterThanOrEqual(m.board.right);
      expect(m.slots.left).toBeGreaterThanOrEqual(m.board.right);
    }
  });
});
