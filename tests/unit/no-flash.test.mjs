// No flashing (Mark, mail 28 Dec 2026: "flashes when [b]locks turn? Very bad for epileptics!").
// What flashed: a phone browser's tap highlight, a see-through blue or grey box over whatever is tapped. On the
// Kiezels tray, where every tap turns the group, it blinked the whole tray at every tap, four and more times a
// second (WCAG 2.3.1 allows no more than three). Measured frame by frame in docs/plans/no-flash-2026-12.md.
// These rules keep it and its cousins out of every stylesheet: no tap highlight, no quick looping change of
// light, no red flash, no hard brightness pulse, a dimmed backdrop that fades in, and reduced motion obeyed.
// tests/e2e/no-flash.spec.mjs measures the Kiezels tray itself, frame by frame, in Chromium on a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const sheets = readdirSync(new URL('public/css/', root)).filter((f) => f.endsWith('.css'));
const css = Object.fromEntries(sheets.map((f) => [f, read(`public/css/${f}`).replace(/\/\*[\s\S]*?\*\//g, '')]));

/** Every @keyframes block of a sheet: name -> body. */
function keyframes(text) {
  const out = {};
  const re = /@keyframes\s+([\w-]+)\s*\{/g;
  let m;
  while ((m = re.exec(text))) {
    let depth = 1;
    let i = re.lastIndex;
    while (depth && i < text.length) { if (text[i] === '{') depth++; else if (text[i] === '}') depth--; i++; }
    out[m[1]] = text.slice(re.lastIndex, i - 1);
  }
  return out;
}

/** Every `animation:` shorthand of a sheet, with the rule's selector. */
function animations(text) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(text))) {
    for (const d of m[2].split(';')) {
      const a = /^\s*animation\s*:\s*(.+)$/.exec(d);
      if (a) out.push({ selector: m[1].trim(), value: a[1].trim() });
    }
  }
  return out;
}

const seconds = (v) => {
  const t = /(?:^|\s|\()(\d*\.?\d+)(ms|s)\b/.exec(v);
  return t ? Number(t[1]) / (t[2] === 'ms' ? 1000 : 1) : 0;
};

test('no tap highlight: every page sets it transparent on <html> (Cortibo in klassiek.css, Honeybomb in style.css)', () => {
  for (const f of ['klassiek.css', 'style.css']) {
    assert.match(css[f], /(^|\n)html\s*\{\s*-webkit-tap-highlight-color:\s*transparent;\s*\}/, `${f}: html { -webkit-tap-highlight-color: transparent; }`);
  }
  // nothing gives it back
  for (const [f, text] of Object.entries(css)) {
    for (const m of text.matchAll(/-webkit-tap-highlight-color:\s*([^;}]+)/g)) {
      assert.match(m[1].trim(), /^(transparent|rgba\(0,\s*0,\s*0,\s*0\))$/, `${f}: a tap highlight that shows (${m[1].trim()})`);
    }
  }
  // and every page loads one of the two
  const pages = ['public/puzzels/index.html', 'public/puzzels/groei/index.html', 'public/honeybomb/index.html', 'public/embed/index.html', 'public/about/index.html', 'public/privacy/index.html',
    ...readdirSync(new URL('public/klassiek/', root)).map((g) => `public/klassiek/${g}/index.html`)];
  for (const p of pages) assert.match(read(p), /\/css\/(klassiek|style)\.css/, `${p}: loads klassiek.css or style.css`);
});

test('no quick looping change of light: an endless animation that changes colour, opacity or brightness takes a second or more', () => {
  const light = /\b(opacity|fill|stroke|color|background|background-color|filter|box-shadow)\s*:/;
  for (const [f, text] of Object.entries(css)) {
    const kf = keyframes(text);
    for (const { selector, value } of animations(text)) {
      if (!/\binfinite\b/.test(value)) continue;
      const name = value.split(/\s+/).find((w) => kf[w]);
      if (!name || !light.test(kf[name])) continue; // a motion only (reduced motion stops it)
      assert.ok(seconds(value) >= 1, `${f}: ${selector} loops ${name} every ${seconds(value)} s`);
    }
  }
});

test('no red flash and no hard brightness pulse in any keyframes', () => {
  for (const [f, text] of Object.entries(css)) {
    for (const [name, body] of Object.entries(keyframes(text))) {
      assert.doesNotMatch(body, /var\(--(bad|z-bad|danger|error)\)|#f00\b|#ff0000\b|\bred\b/i, `${f}: @keyframes ${name} flashes red`);
      for (const b of body.matchAll(/brightness\(\s*([\d.]+)\s*\)/g)) {
        assert.ok(Math.abs(Number(b[1]) - 1) <= 0.1, `${f}: @keyframes ${name} pulses brightness(${b[1]})`);
      }
    }
  }
});

test("Honeybomb: a found word's tiles take their colour softly (no jump to it in one frame), the /about demo too", () => {
  const kf = keyframes(css['style.css']);
  for (const name of ['flashGood', 'flashBonus']) {
    assert.ok(kf[name], name);
    assert.doesNotMatch(kf[name], /(^|\})\s*(0%|from)\s*\{/, `${name}: starts on its colour`);
  }
  assert.equal(kf.flashBad, undefined, 'a non-word has no flash at all (docs/design.md)');
  // the demo's first tile lights over a quarter of a second or more (5% of its 5 s), not in a tenth
  const step = /0%\s*\{\s*fill:\s*var\(--comb\);\s*\}\s*(\d+)%\s*\{\s*fill:\s*var\(--active\)/.exec(kf.demoStep);
  assert.ok(step && Number(step[1]) >= 5, `demoStep lights in ${step?.[1]}% of 5 s`);
});

test('a dialog does not darken the screen in one frame: its backdrop fades in, the card stays whole', () => {
  assert.match(css['klassiek.css'], /dialog\[open\]::backdrop\s*\{\s*animation:\s*z-dim-in\s+\.2\d?s/);
  assert.match(css['kiss.css'], /dialog\.how\[open\]::backdrop\s*\{\s*animation:\s*how-dim-in\s+\.2\d?s/);
  for (const [f, name] of [['klassiek.css', 'z-card-in'], ['kiss.css', 'how-card-in']]) {
    assert.doesNotMatch(keyframes(css[f])[name], /opacity/, `${f}: ${name} must not fade the card (the darkening would show through it)`);
  }
  // both only where motion is welcome
  for (const [f, sel] of [['klassiek.css', 'dialog\\[open\\]::backdrop'], ['kiss.css', 'dialog\\.how\\[open\\]::backdrop']]) {
    assert.match(css[f], new RegExp(`@media \\(prefers-reduced-motion: no-preference\\)\\s*\\{\\s*${sel}`), `${f}: the fade sits under prefers-reduced-motion: no-preference`);
  }
});

test('reduced motion: Cortibo and Honeybomb stop every animation and transition', () => {
  assert.match(css['klassiek.css'], /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*, \*::before, \*::after\s*\{\s*transition: none !important; animation: none !important;\s*\}/);
  assert.match(css['style.css'], /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\*, \*::before, \*::after\s*\{\s*animation-duration: \.01ms !important;\s*animation-iteration-count: 1 !important;\s*transition-duration: \.01ms !important;/);
});
