// Mahjong's tile faces (the page Tegelberg), our own drawings (no tile image or font of any other set): three suits
// of nine and nine single faces, inspired by the traditional set but drawn plainly so they read at 40 px on a phone.
//   s1-s9  stippen: rings with a dot, blue, in the usual dice-like arrangements
//   b1-b9  stokjes: upright sticks with a knot, green (the five, seven and nine carry one red stick in the middle)
//   c1-c9  cijfers: a large numeral in red with a short brush stroke under it
//   wn wo wz ww  winden: a bold arrow pointing north, east, south or west, dark ink
//   dz db dr  zon (a red sun), blad (a green leaf), raam (a blue double frame)
//   dm ds  maan (a blue crescent with a small spark beside it), ster (a dark five-pointed star with a ring)
// Every face differs by its shape and count, not only by colour (colour-blind safe: the colours only repeat the
// suit). The drawing is an SVG fragment for a 100 x 130 box; tegelberg-app.js puts each face once in a <symbol>
// and every tile <use>s it. Classes: tb-blue, tb-green, tb-red, tb-ink (colours in tegelberg.css, AA-checked).

const W = 100;
const H = 130;

const ring = (x, y, r, cls = 'tb-blue') => `<circle class="${cls} tb-ring" cx="${x}" cy="${y}" r="${r}"/><circle class="${cls}" cx="${x}" cy="${y}" r="${(r * 0.38).toFixed(1)}"/>`;

/** Dot positions per count, in the 100 x 130 box. */
const DOTS = {
  1: [[50, 65]],
  2: [[50, 35], [50, 95]],
  3: [[25, 30], [50, 65], [75, 100]],
  4: [[28, 35], [72, 35], [28, 95], [72, 95]],
  5: [[26, 30], [74, 30], [50, 65], [26, 100], [74, 100]],
  6: [[30, 28], [70, 28], [30, 65], [70, 65], [30, 102], [70, 102]],
  7: [[22, 24], [50, 40], [78, 56], [30, 82], [70, 82], [30, 108], [70, 108]],
  8: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 80], [70, 80], [30, 108], [70, 108]],
  9: [[22, 28], [50, 28], [78, 28], [22, 65], [50, 65], [78, 65], [22, 102], [50, 102], [78, 102]],
};
const DOT_R = { 1: 26, 2: 19, 3: 15, 4: 15, 5: 13, 6: 12.5, 7: 10.5, 8: 10.5, 9: 11 };

function stippen(n) {
  return DOTS[n].map(([x, y]) => ring(x, y, DOT_R[n])).join('');
}

/** One stick, centred at x, from y0 to y1, with a knot in the middle. */
function stick(x, y0, y1, cls = 'tb-green', wdt = 11) {
  const m = (y0 + y1) / 2;
  return `<rect class="${cls}" x="${x - wdt / 2}" y="${y0}" width="${wdt}" height="${y1 - y0}" rx="${wdt / 2}"/>`
    + `<rect class="tb-knot" x="${x - wdt / 2 - 1.5}" y="${m - 2}" width="${wdt + 3}" height="4" rx="2"/>`;
}

/** Sticks per count: rows of [x...] with the y range of each row. */
const STICKS = {
  1: [[[50], 18, 112, 'big']],
  2: [[[50], 12, 60], [[50], 70, 118]],
  3: [[[50], 12, 60], [[30, 70], 70, 118]],
  4: [[[32, 68], 12, 60], [[32, 68], 70, 118]],
  5: [[[26, 74], 12, 60], [[50], 41, 89, 'mid'], [[26, 74], 70, 118]],
  6: [[[24, 50, 76], 12, 60], [[24, 50, 76], 70, 118]],
  7: [[[50], 8, 42, 'red'], [[24, 50, 76], 50, 84], [[24, 50, 76], 90, 124]],
  8: [[[20, 40, 60, 80], 12, 60], [[20, 40, 60, 80], 70, 118]],
  9: [[[24, 50, 76], 8, 42], [[24, 50, 76], 48, 82, 'midred'], [[24, 50, 76], 88, 122]],
};

function stokjes(n) {
  let out = '';
  for (const [xs, y0, y1, kind] of STICKS[n]) {
    xs.forEach((x) => {
      const red = kind === 'red' || kind === 'mid' || (kind === 'midred' && x === 50);
      out += stick(x, y0, y1, red ? 'tb-red' : 'tb-green', kind === 'big' ? 20 : n >= 8 ? 10 : 12);
    });
  }
  return out;
}

function cijfers(n) {
  // the numeral drawn as text in the page's display face (served from the site), and a brush stroke
  return `<text class="tb-red tb-num" x="50" y="78" text-anchor="middle">${n}</text>`
    + '<path class="tb-red-stroke" d="M24 104 C 38 96, 62 112, 76 101"/>';
}

/** A wind: a bold arrow pointing `deg` degrees from north (clockwise), a ring at its tail; it fits the tile turned. */
function needle(deg) {
  return `<g transform="rotate(${deg} 50 65)">`
    + '<path class="tb-ink" d="M50 26 L73 56 L57 56 L57 88 L43 88 L43 56 L27 56 Z"/>'
    + '<circle class="tb-ink-line" cx="50" cy="96" r="7"/>'
    + '</g>';
}

function zon() {
  let rays = '';
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    const x0 = 50 + Math.sin(a) * 27; const y0 = 65 - Math.cos(a) * 27;
    const x1 = 50 + Math.sin(a) * 40; const y1 = 65 - Math.cos(a) * 40;
    rays += `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)} `;
  }
  return `<circle class="tb-red" cx="50" cy="65" r="20"/><path class="tb-red-stroke" d="${rays.trim()}"/>`;
}

function blad() {
  return '<path class="tb-green" d="M50 14 C 82 36, 84 86, 50 116 C 16 86, 18 36, 50 14 Z"/>'
    + '<path class="tb-vein" d="M50 26 L50 108 M50 52 L66 40 M50 52 L34 40 M50 74 L68 62 M50 74 L32 62 M50 94 L62 84 M50 94 L38 84"/>';
}

function raam() {
  return '<rect class="tb-blue-line" x="18" y="18" width="64" height="94" rx="6"/>'
    + '<rect class="tb-blue-line tb-thin" x="30" y="30" width="40" height="70" rx="3"/>'
    + '<path class="tb-blue" d="M18 18 h16 v8 h-8 v8 h-8 Z M82 18 h-16 v8 h8 v8 h8 Z M18 112 h16 v-8 h-8 v-8 h-8 Z M82 112 h-16 v-8 h8 v-8 h8 Z"/>';
}

function maan() {
  // a crescent: the outer arc round the left (radius 40), the inner one back (radius 46), and a small four-pointed
  // spark in its hollow
  return '<path class="tb-blue" d="M64 27 A 40 40 0 1 0 64 103 A 46 46 0 0 1 64 27 Z"/>'
    + '<path class="tb-blue" d="M70 52 L74 62 L84 65 L74 68 L70 78 L66 68 L56 65 L66 62 Z"/>';
}

function ster() {
  // a five-pointed star, its points at radius 33 and its inner corners at 14, around (50, 66), and a ring round it
  const pts = [];
  for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5;
    const r = k % 2 ? 14 : 33;
    pts.push(`${(50 + Math.sin(a) * r).toFixed(1)} ${(66 - Math.cos(a) * r).toFixed(1)}`);
  }
  return `<path class="tb-ink" d="M${pts.join(' L')} Z"/><circle class="tb-ink-line" cx="50" cy="66" r="40"/>`;
}

/** The SVG fragment for a face id. */
export function faceSvg(id) {
  const n = Number(id.slice(1));
  switch (id[0]) {
    case 's': return stippen(n);
    case 'b': return stokjes(n);
    case 'c': return cijfers(n);
    case 'w': return needle({ wn: 0, wo: 90, wz: 180, ww: 270 }[id]);
    default: return { dz: zon, db: blad, dr: raam, dm: maan, ds: ster }[id]();
  }
}

export const FACE_BOX = { w: W, h: H };
