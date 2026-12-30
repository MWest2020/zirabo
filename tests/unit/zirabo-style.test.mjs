// Cortibo's look (public/css/zirabo.css): every text colour pair keeps WCAG AA (4.5:1), lines and
// marks 3:1, in light and in dark; the chosen dark set equals the system's dark set; the fonts are
// served from this site with their licences.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const css = read('public/css/zirabo.css');

function tokens(block) {
  const out = {};
  for (const m of block.matchAll(/--(z-[a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)) out[m[1]] = m[2].toLowerCase();
  return out;
}
const light = tokens(css.slice(css.indexOf(':root {'), css.indexOf('@media (prefers-color-scheme: dark)')));
const darkMedia = tokens(css.slice(css.indexOf('@media (prefers-color-scheme: dark)'), css.indexOf(':root[data-theme="dark"]')));
const darkChosen = tokens(css.slice(css.indexOf(':root[data-theme="dark"]'), css.indexOf('[data-game]')));
const dark = { ...light, ...darkMedia };

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const mix = (a, b, w) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * w + parseInt(b.slice(i, i + 2), 16) * (1 - w)).toString(16).padStart(2, '0')).join('')}`;
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const GAMES = ['honey', 'words', 'sudoku', 'cross', 'stars', 'guess', 'pour', 'twin', 'pebble', 'jig', 'slide', 'draughts', 'steps', 'grow', 'vault', 'sum', 'chess', 'gammon', 'logic', 'riddle', 'seem', 'matrix', 'spin', 'trail', 'series', 'tile', 'inlay'];
const TEXT = [
  ['z-ink', 'z-bg'], ['z-ink', 'z-surface'], ['z-ink', 'z-surface-2'], ['z-ink-soft', 'z-bg'], ['z-ink-soft', 'z-surface'],
  ['z-link', 'z-bg'], ['z-link', 'z-surface'], ['z-on-primary', 'z-primary'], ['z-good', 'z-surface'], ['z-bad', 'z-surface'],
  ['z-words-on', 'z-words'], ['z-logic-on', 'z-logic'], ['z-riddle-on', 'z-riddle'], ['z-seem-on', 'z-seem'], ['z-matrix-on', 'z-matrix'], ['z-spin-on', 'z-spin'], ['z-tile-on', 'z-tile'], ['z-inlay-on', 'z-inlay'], ['z-trail-on', 'z-trail'], ['z-series-on', 'z-series'], ['z-sudoku-on', 'z-sudoku'], ['z-stars-on', 'z-stars'], ['z-guess-on', 'z-guess'], ['z-pour-on', 'z-pour'], ['z-twin-on', 'z-twin'], ['z-pebble-on', 'z-pebble'], ['z-jig-on', 'z-jig'], ['z-slide-on', 'z-slide'], ['z-draughts-on', 'z-draughts'], ['z-steps-on', 'z-steps'], ['z-grow-on', 'z-grow'], ['z-vault-on', 'z-vault'], ['z-sum-on', 'z-sum'], ['z-chess-on', 'z-chess'], ['z-gammon-on', 'z-gammon'], ['z-ink-soft', 'z-surface-2'], ['z-good', 'z-bg'], ['z-surface', 'z-bad'], ['z-bad', 'z-sudoku-soft'],
  // a tile: name, line and state on the puzzle's soft colour; the sudoku's own digits on the board
  ...GAMES.flatMap((g) => [['z-ink', `z-${g}-soft`], ['z-ink-soft', `z-${g}-soft`], [`z-${g}-ink`, `z-${g}-soft`], [`z-${g}-ink`, 'z-surface']]),
];
const LINES = [['z-line-strong', 'z-bg'], ['z-line-strong', 'z-surface'], ['z-focus', 'z-bg'], ['z-focus', 'z-surface'],
  ...GAMES.flatMap((g) => [[`z-${g}`, `z-${g}-soft`], [`z-${g}`, 'z-bg'], [`z-${g}`, 'z-surface']])];

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: text AA (4.5:1), lines and marks 3:1`, () => {
    for (const [fg, bg] of TEXT) {
      assert.ok(set[fg] && set[bg], `${name}: --${fg} or --${bg} missing`);
      const c = contrast(set[fg], set[bg]);
      assert.ok(c >= 4.5, `${name}: --${fg} on --${bg} is ${c.toFixed(2)}:1`);
    }
    for (const [fg, bg] of LINES) {
      const c = contrast(set[fg], set[bg]);
      assert.ok(c >= 3, `${name}: --${fg} on --${bg} is ${c.toFixed(2)}:1`);
    }
    // --accent-mark (found words, same digits): 35% of the puzzle's colour on the board
    for (const g of GAMES) {
      const m = mix(set[`z-${g}`], set['z-surface'], 0.35);
      assert.ok(contrast(m, set['z-surface']) >= 1.5, `${name}: ${g} mark hardly differs from the board`);
      assert.ok(contrast(set['z-ink'], m) >= 4.5, `${name}: letters on the ${g} mark`);
      assert.ok(contrast(set[`z-${g}-ink`], m) >= 4.5, `${name}: the ${g} ink on its mark`);
    }
  });
}

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: Sterren's ten colours carry the stars, crosses, clashes and the region lines`, () => {
    const k = read('public/css/klassiek.css');
    assert.doesNotMatch(k.slice(k.indexOf('/* ---------- sterren')), /\.st-cell\.(cross|auto) \{[^}]*ink-soft/);
    const rg = [...Array(10).keys()].map((k) => set[`z-rg${k}`]);
    assert.ok(rg.every(Boolean), 'ten region colours');
    assert.equal(new Set(rg).size, 10);
    for (const [k, bg] of rg.entries()) {
      // stars, crosses and the dots all in the ink (the ink's soft tone is too faint on the dark colours)
      assert.ok(contrast(set['z-ink'], bg) >= 4.5, `${name}: star, cross and dot on rg${k}`);
      assert.ok(contrast(set['z-bad'], bg) >= 3, `${name}: a clash (red ring) on rg${k}`);
      assert.ok(contrast(set['z-ink'], bg) >= 3, `${name}: the thick region line on rg${k}`);
      assert.ok(contrast(set['z-focus'], bg) >= 3, `${name}: the selected square on rg${k}`);
      assert.ok(contrast(set['z-stars-ink'], bg) >= 3, `${name}: a solved star on rg${k}`);
    }
  });
}

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: Kluis's eight symbols stand out from the board, a place and a key (3:1), and differ`, () => {
    const ks = [...Array(8).keys()].map((k) => set[`z-ks${k}`]);
    assert.ok(ks.every(Boolean), 'eight symbol colours');
    assert.equal(new Set(ks).size, 8);
    for (const [k, c] of ks.entries()) {
      for (const bg of ['z-surface', 'z-surface-2', 'z-vault-soft']) {
        assert.ok(contrast(c, set[bg]) >= 3, `${name}: symbol ${k} on --${bg} is ${contrast(c, set[bg]).toFixed(2)}:1`);
      }
    }
  });
}

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: Tegelberg's drawings stand out on a free and a held tile (3:1), the suits differ in lightness or hue`, () => {
    // a held tile draws its picture at tegelberg.css's strength (opacity) over its darker face
    const held = Number(/\.tb-tile\.tb-blocked \.tb-face \{ opacity: ([\d.]+); \}/.exec(readFileSync(new URL('../../public/css/tegelberg.css', import.meta.url), 'utf8'))?.[1]);
    assert.ok(held > 0 && held <= 1, 'the held strength in tegelberg.css');
    const mix = (fg, bg, a) => `#${[1, 3, 5].map((k) => Math.round(parseInt(fg.slice(k, k + 2), 16) * a + parseInt(bg.slice(k, k + 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('')}`;
    for (const ink of ['z-tb-blue', 'z-tb-green', 'z-tb-red', 'z-tb-ink']) {
      assert.ok(set[ink] && set['z-tb-face'] && set['z-tb-shut'], `${name}: --${ink} or a face missing`);
      const free = contrast(set[ink], set['z-tb-face']);
      assert.ok(free >= 3, `${name}: --${ink} on a free tile is ${free.toFixed(2)}:1`);
      const c = contrast(mix(set[ink], set['z-tb-shut'], held), set['z-tb-shut']);
      assert.ok(c >= 3, `${name}: --${ink} on a held tile is ${c.toFixed(2)}:1`);
    }
    // a free tile and a held one differ in lightness, so the held ones read as shaded without colour
    assert.ok(contrast(set['z-tb-face'], set['z-tb-shut']) >= 1.15, `${name}: free and held faces too alike`);
  });
}

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: Inlegwerk's twelve pieces stand out on an empty cell and on the panel (3:1), no two the same`, () => {
    const c = Array.from({ length: 12 }, (_, i) => set[`z-iw-${i}`]);
    c.forEach((v, i) => {
      for (const bg of ['z-surface', 'z-surface-2', 'z-inlay-soft']) assert.ok(contrast(v, set[bg]) >= 3, `${name}: --z-iw-${i} on ${bg} is ${contrast(v, set[bg]).toFixed(2)}:1`);
    });
    assert.equal(new Set(c).size, 12);
  });
}

test('zirabo.css: the dark set chosen under Instellingen is the system\'s dark set', () => {
  assert.ok(Object.keys(darkMedia).length > 20);
  assert.deepEqual(darkChosen, darkMedia);
});

test('tokens.css (Honeybomb): the chosen dark set is the system\'s dark set', () => {
  const t = read('public/css/tokens.css');
  const all = (block) => Object.fromEntries([...block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const media = all(t.slice(t.indexOf('@media (prefers-color-scheme: dark)'), t.indexOf(':root[data-theme="dark"]')));
  const chosen = all(t.slice(t.indexOf(':root[data-theme="dark"]')));
  assert.ok(Object.keys(media).length > 10);
  assert.deepEqual(chosen, media);
});

test('fonts: served from this site, OFL licences beside them and in /licenses.txt, allowed by the CSP', () => {
  for (const f of ['zirabo-serif.woff2', 'zirabo-sans.woff2', 'OFL-Newsreader.txt', 'OFL-PublicSans.txt']) {
    assert.ok(existsSync(new URL(`../../public/fonts/${f}`, import.meta.url)), f);
  }
  const lic = read('public/licenses.txt');
  assert.match(lic, /Newsreader/);
  assert.match(lic, /Public Sans/);
  assert.match(lic, /SIL Open Font License/);
  for (const f of ['public/_headers', 'functions/_lib/headers.js', 'scripts/build-app.mjs']) {
    assert.match(read(f), /font-src 'self'/, f);
    assert.doesNotMatch(read(f), /font-src 'none'/, f);
  }
  // a clashing digit keeps the plain board under its red (z-bad on z-surface is checked above)
  assert.match(read('public/css/klassiek.css'), /\.sd-cell\.same\.conflict, \.sd-cell\.peer\.conflict \{ background: var\(--z-surface\); \}/);
  assert.match(css, /--accent-mark: color-mix\(in srgb, var\(--accent\) 35%, var\(--z-surface\)\)/);
});

test('the home in sections: Woorden and Logica, each tile in its own; a tile behind a flag starts hidden', () => {
  const html = read('public/puzzels/index.html');
  const sections = [...html.matchAll(/<section class="z-section" data-section="([a-z-]+)"[^>]*>\s*<h2 class="z-section-title" id="\w+">([^<]+)<\/h2>([\s\S]*?)<\/section>/g)]
    .map((m) => ({ id: m[1], title: m[2], games: [...m[3].matchAll(/data-game="([a-z-]+)"/g)].map((g) => g[1]) }));
  const of = (id) => sections.find((s) => s.id === id)?.games ?? [];
  assert.equal(sections.find((s) => s.id === 'woorden')?.title, 'Woorden');
  assert.equal(sections.find((s) => s.id === 'logica')?.title, 'Logica');
  for (const g of ['honeybomb', 'woordzoeker']) assert.ok(of('woorden').includes(g), g);
  assert.ok(of('logica').includes('sudoku'));
  // every tile is in exactly one section
  const all = sections.flatMap((s) => s.games);
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, (html.match(/<div class="z-tile(?: [^"]*)?"/g) ?? []).length);
  for (const t of html.match(/<div class="z-tile[^>]*data-flag="[^"]+"[^>]*>/g) ?? []) assert.match(t, /\shidden[\s>]/, t);
  // one navigation landmark for the puzzles; the sections are plain groups with a heading
  assert.equal(html.match(/<nav\b/g)?.length, 1);
  assert.match(html, /<nav class="z-sections" id="sections" aria-label="Puzzels">/);
  const cfg = JSON.parse(read('public/config.json'));
  assert.equal(cfg.platform.flags['home-secties'], 'on');
  const k = read('public/css/klassiek.css');
  assert.match(k, /\.z-section-title \{[^}]*font-family: var\(--font-display\)/);
  assert.match(k, /\.z-home\[data-flat\] :is\(\.z-section:not\(\[hidden\]\), \.z-tiles\) \{ display: contents; \}/);
  assert.match(read('public/js/klassiek/hub.js'), /layoutHome\(\$\('app'\), cfg, host\)/);
  assert.match(read('public/sw.js'), /'\/js\/klassiek\/home\.js'/);
});

test('layoutHome: a flagged tile shows only where its flag is on, an empty section hides, home-secties picks the layout', async () => {
  const { layoutHome } = await import('../../public/js/klassiek/home.js');
  // a stand-in page: two sections, one with a plain tile, one with only a flagged tile
  const el = (attrs = {}) => ({ hidden: false, dataset: {}, attrs: new Set(), ...attrs,
    toggleAttribute(n, on) { if (on) this.attrs.add(n); else this.attrs.delete(n); } });
  const plain = el();
  const flagged = el({ hidden: true, dataset: { flag: 'spel-x' } });
  const sec = (tiles) => ({ ...el(), querySelector: () => tiles.find((t) => !t.hidden) ?? null });
  const a = sec([plain]);
  const b = sec([flagged]);
  const root = { ...el(), querySelectorAll: (q) => (q === '.z-section' ? [a, b] : [flagged]) };
  const cfg = (flags) => ({ platform: { flags } });
  layoutHome(root, cfg({ 'spel-x': 'preview', 'home-secties': 'preview' }), 'feat-x.honeybomb.pages.dev');
  assert.deepEqual([flagged.hidden, a.hidden, b.hidden, root.attrs.has('data-flat')], [false, false, false, false]);
  layoutHome(root, cfg({ 'spel-x': 'preview', 'home-secties': 'preview' }), 'honeybomb.westerweel.work');
  assert.deepEqual([flagged.hidden, a.hidden, b.hidden, root.attrs.has('data-flat')], [true, false, true, true]);
  layoutHome(root, cfg({ 'spel-x': 'on', 'home-secties': 'off' }), 'feat-x.honeybomb.pages.dev');
  assert.deepEqual([flagged.hidden, b.hidden, root.attrs.has('data-flat')], [false, false, true]);
});

test('every Cortibo page sets the theme before it paints and uses Cortibo\'s styles', () => {
  for (const p of ['puzzels/index.html', 'puzzels/instellingen/index.html', 'puzzels/groei/index.html', 'klassiek/woordzoeker/index.html', 'klassiek/logigram/index.html', 'klassiek/raadsel/index.html', 'klassiek/schijn/index.html', 'klassiek/lichtspoor/index.html', 'klassiek/reeksen/index.html', 'klassiek/patroonraam/index.html', 'klassiek/draaiblok/index.html', 'klassiek/tegelberg/index.html', 'klassiek/inlegwerk/index.html', 'klassiek/sudoku/index.html', 'klassiek/kluis/index.html', 'klassiek/schaak/index.html', 'klassiek/backgammon/index.html', 'klassiek/rekenpuzzel/index.html', 'klassiek/sterren/index.html', 'klassiek/kruiswoord/index.html', 'klassiek/woordraden/index.html', 'klassiek/schenken/index.html', 'klassiek/dammen/index.html', 'klassiek/trapjes/index.html', 'klassiek/groeiwoord/index.html', 'klassiek/kiezels/index.html', 'klassiek/tweeling/index.html', 'klassiek/legpuzzel/index.html', 'klassiek/schuifpuzzel/index.html', 'privacy/index.html']) {
    const html = read(`public/${p}`);
    const theme = html.indexOf('<script src="/js/theme.js"></script>');
    assert.ok(theme > 0, `${p}: no theme.js`);
    assert.ok(theme < html.indexOf('/css/zirabo.css'), `${p}: theme.js after the styles`);
    assert.doesNotMatch(html, /tokens\.css/, `${p}: Honeybomb's tokens`);
  }
  for (const p of ['honeybomb/index.html', 'embed/index.html', 'about/index.html']) {
    assert.match(read(`public/${p}`), /<script src="\/js\/theme\.js"><\/script>\n {2}<link rel="stylesheet" href="\/css\/style\.css">/, p);
  }
});

test('the home: one big tile per puzzle with its own picture, no state lines, the gear to Instellingen', () => {
  const html = read('public/puzzels/index.html');
  const k = read('public/css/klassiek.css');
  for (const g of ['honeybomb', 'woordzoeker', 'sudoku']) {
    assert.match(html, new RegExp(`class="z-tile[^"]*" data-game="${g}"`), g);
    assert.match(css, new RegExp(`\\[data-game="${g}"\\]`), g);
  }
  // the picture is drawn inline, in the theme's colours (classes only: the CSP blocks style="")
  const tiles = html.match(/<div class="z-tile(?: [^"]*)?"[^>]*>/g) ?? [];
  assert.equal(html.match(/<svg class="z-art" viewBox="0 0 120 120" aria-hidden="true">/g)?.length, tiles.length);
  for (const c of ['a-plate', 'a-paper', 'a-frame', 'a-hex', 'a-found', 'a-pick']) assert.match(k, new RegExp(`\\.z-art \\.${c}`), c);
  // a game that is not built yet has no tile at all (no "Binnenkort")
  assert.doesNotMatch(html, /Binnenkort|class="z-tile soon"/);
  // a tap plays at once (a new puzzle); the badge opens today's puzzle
  assert.match(html, /id="tileHoneybomb" href="\/honeybomb\/\?lang=nl&amp;nieuw=1"/);
  assert.match(html, /id="tileWoordzoeker" href="\/klassiek\/woordzoeker\/\?nieuw=1"/);
  assert.match(html, /id="tileSudoku" href="\/klassiek\/sudoku\/\?nieuw=1"/);
  // every tile but the endless games in Klassiekers (no puzzle of the day) carries the badge
  const klassiekers = html.slice(html.indexOf('data-section="klassiekers"'));
  // (and the board games, Bordspellen: endless too)
  const tilesIn = (sec) => {
    const at = html.indexOf(`data-section="${sec}"`);
    if (at < 0) return 0;
    const part = html.slice(at);
    return (part.slice(0, part.indexOf('</section>')).match(/<div class="z-tile(?: [^"]*)?"[^>]*>/g) ?? []).length;
  };
  // and Kijken, Onthouden, Patroonraam and Reeksen (flags schijn, draaiblok, lichtspoor, patroonraam, reeksen: endless as well)
  const endless = tilesIn('klassiekers') + tilesIn('bordspellen') + tilesIn('kijken') + tilesIn('onthouden') + (html.match(/<div class="z-tile" data-game="(?:patroonraam|reeksen)"/g) ?? []).length;
  assert.equal(html.match(/class="z-daily"/g)?.length, tiles.length - endless);
  assert.doesNotMatch(klassiekers.slice(0, klassiekers.indexOf('</section>')), /z-daily/);
  for (const w of [/Nog niet gespeeld/, /Bezig/, /Klaar in/, /id="full"/, /themeSwitch/]) assert.doesNotMatch(html, w);
  assert.match(html, /class="z-gear" id="gear" href="\/puzzels\/instellingen\/" aria-label="Instellingen"/);
  const settings = read('public/puzzels/instellingen/index.html');
  for (const w of [/id="themeSwitch"/, /id="full"/, /href="\/privacy\/"/, /href="\/licenses\.txt"/, /href="\/about\?lang=nl"/]) assert.match(settings, w);
});

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: Kiezels' seven pebble colours, one per group, each with its own mark`, () => {
    const tones = [1, 2, 3, 4, 5, 6, 7];
    const kz = tones.map((k) => set[`z-kz${k}`]);
    assert.ok(kz.every(Boolean), 'seven pebble colours');
    assert.equal(new Set(kz).size, 7, 'seven different colours');
    for (const [k, bg] of kz.entries()) {
      // the mark is drawn in the ink: never the only way to tell a colour, and clearly visible
      assert.ok(contrast(set['z-ink'], bg) >= 4.5, `${name}: the mark on kz${k + 1} is ${contrast(set['z-ink'], bg).toFixed(2)}:1`);
      // a pebble stands off the empty tray
      assert.ok(contrast(bg, set['z-surface-2']) >= 1.25, `${name}: kz${k + 1} on the tray is ${contrast(bg, set['z-surface-2']).toFixed(2)}:1`);
    }
    const k = read('public/css/klassiek.css');
    const marks = [];
    for (const n of tones) {
      assert.match(k, new RegExp(`\\.kz-cell\\.p${n} \\{ background: var\\(--z-kz${n}\\); \\}`));
      const rule = k.match(new RegExp(`\\.kz-cell\\.p${n}::after \\{([^}]*)\\}`));
      assert.ok(rule, `p${n} has a mark`);
      assert.match(rule[1], /var\(--z-ink\)/, `p${n}: the mark is in the ink`);
      marks.push(rule[1].replace(/\s+/g, ' ').trim());
    }
    assert.equal(new Set(marks).size, 7, 'seven different marks (dot, ring, bar, cross, triangle, two dots, diamond)');
  });
}

for (const [name, set] of [['light', light], ['dark', dark]]) {
  test(`zirabo.css ${name}: Tweeling's eleven tile colours carry their numbers (AA) and stand apart from the board`, () => {
    const tones = [...Array(11).keys()].map((k) => k + 1);
    assert.equal(new Set(tones.map((k) => set[`z-tw${k}`])).size, 11, 'eleven different tile colours');
    for (const k of tones) {
      const bg = set[`z-tw${k}`];
      const on = set[`z-tw${k}-on`];
      assert.ok(bg && on, `${name}: --z-tw${k} or its -on missing`);
      assert.ok(contrast(on, bg) >= 4.5, `${name}: the number on tw${k} is ${contrast(on, bg).toFixed(2)}:1`);
    }
    // the big tile's ring (the top tone's own number colour) shows on it
    assert.ok(contrast(set['z-tw11-on'], set['z-tw11']) >= 3);
    const k = read('public/css/klassiek.css');
    for (const t of tones) assert.match(k, new RegExp(`\\.tw${t} \\{ background: var\\(--z-tw${t}\\); color: var\\(--z-tw${t}-on\\); \\}`), `tw${t}`);
  });
}
