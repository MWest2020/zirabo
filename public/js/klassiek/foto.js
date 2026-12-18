// Your own photo as the picture (flag 'legpuzzel-foto', 'preview'; Mark, 18 Dec 2026: "een leuke feature
// is een foto maken en die puzzlen? Of uit gallery", and for the Schuifpuzzel: "de foto-optie moest ook bij
// de schuifpuzzel"). The photo stays on the device: it is read from the file the browser (or the app's
// WebView) hands over, turned upright (the browser applies the photo's EXIF orientation when it decodes
// it), cut from the middle (Legpuzzel: 4:3 or 3:4; Schuifpuzzel: a square), made smaller, and kept in this
// device's storage only, one photo per game. Nothing is uploaded or sent anywhere: no fetch, no server.

/** A photo puzzle's seed: "foto" and eight letters or digits (randomSeed() makes eight, never twelve). */
export const PHOTO_SEED = /^foto[a-z0-9]{8}$/;
export const isPhotoSeed = (seed) => PHOTO_SEED.test(String(seed ?? ''));

/** The longest side the kept photo gets, in pixels (the pictures of our own are 1152). */
export const MAX_SIDE = 1200;
/** JPEG quality of the kept photo. */
export const QUALITY = 0.82;
/** The device's storage key for Legpuzzel's photo (one photo at a time: a new one takes its place). */
export const KEY = 'honeybomb:v1:klassiek:legpuzzel:foto';
/** Schuifpuzzel's photo (a square) has a key of its own: a photo for one game never replaces the other's. */
export const SQUARE_KEY = 'honeybomb:v1:klassiek:schuifpuzzel:foto';

/**
 * The part of a photo of w × h the puzzle uses: 4:3 when it is wider than high, else 3:4 (shape 'square':
 * a square), as big as fits, from the middle. Whole pixels.
 */
export function cropBox(w, h, shape = 'jigsaw') {
  const wide = w >= h;
  if (shape === 'square') {
    const side = Math.min(w, h);
    return { x: Math.floor((w - side) / 2), y: Math.floor((h - side) / 2), w: side, h: side, wide };
  }
  const a = wide ? 4 / 3 : 3 / 4;
  let cw = w;
  let ch = Math.round(w / a);
  if (ch > h) { ch = h; cw = Math.round(h * a); }
  return { x: Math.floor((w - cw) / 2), y: Math.floor((h - ch) / 2), w: cw, h: ch, wide };
}

/** The size a crop of w × h is drawn at: its longest side at most `max`, never made bigger. */
export function fitSize(w, h, max = MAX_SIDE) {
  const k = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** A fresh photo seed (crypto random, like randomSeed). */
export function photoSeed(rand = (n) => crypto.getRandomValues(new Uint32Array(n))) {
  const [a, b] = rand(2);
  return `foto${(a.toString(36) + b.toString(36)).slice(0, 8).padEnd(8, '0')}`;
}

const JPEG_URL = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;

/** A kept photo record is whole: its seed, a JPEG data URL and its size (under SQUARE_KEY: a square). */
export function validRecord(r, key = KEY) {
  // the data URL is base64 only: it goes into a CSS url("…") and an <image href>, nothing may break out
  return !!r && isPhotoSeed(r.seed) && typeof r.data === 'string' && JPEG_URL.test(r.data)
    && Number.isInteger(r.w) && Number.isInteger(r.h) && r.w > 0 && r.h > 0 && r.w <= MAX_SIDE && r.h <= MAX_SIDE
    && (key !== SQUARE_KEY || r.w === r.h);
}

/** The photo kept on this device under a key (Legpuzzel's by default), or null. */
export function loadPhoto(store = globalThis.localStorage, key = KEY) {
  try {
    const r = JSON.parse(store.getItem(key) ?? 'null');
    return validRecord(r, key) ? r : null;
  } catch { return null; }
}

/**
 * Keeps a photo on this device (replacing the one before). False when the storage is full or blocked;
 * then the photo before stays as it was.
 */
export function savePhoto(r, store = globalThis.localStorage, key = KEY) {
  let prev = null;
  try {
    prev = store.getItem(key);
    // the old one makes room first (two photos may not fit side by side)
    store.removeItem(key);
    store.setItem(key, JSON.stringify(r));
    return true;
  } catch {
    try { if (prev !== null) store.setItem(key, prev); } catch { /* nothing more to do */ }
    return false;
  }
}

/** Forgets the kept photo. */
export function forgetPhoto(store = globalThis.localStorage, key = KEY) {
  try { store.removeItem(key); } catch { /* storage blocked: nothing kept */ }
}

/** The picture a photo record is for the generators (generateLegpuzzel / generateSchuif(seed, level, [picture])). */
export const photoPicture = (r) => ({ id: 'foto', w: r.w, h: r.h, nl: 'Je eigen foto', en: 'Your own photo', url: r.data });

// ---------- in the browser ----------

/** A file as a data URL (the pages' policy allows images from data: URLs, not from blob: ones). */
function readFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error ?? new Error('read'));
    r.readAsDataURL(file);
  });
}

/** Decodes an image file into something drawable, upright (the browser applies EXIF orientation to an <img>). */
async function decode(file) {
  const img = new Image();
  img.decoding = 'async';
  img.src = await readFile(file);
  await img.decode();
  return img;
}

/**
 * Turns a photo file into the kept record: upright, cut from the middle (4:3 or 3:4; shape 'square': a
 * square), at most MAX_SIDE, a JPEG. Throws when the file is not an image the browser can read.
 */
export async function processPhoto(file, { seed = photoSeed(), max = MAX_SIDE, quality = QUALITY, shape = 'jigsaw' } = {}) {
  if (!file || !/^image\//.test(file.type || 'image/')) throw new Error('not an image');
  let img = null;
  const canvas = document.createElement('canvas');
  try {
    img = await decode(file);
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) throw new Error('empty image');
    const crop = cropBox(w, h, shape);
    const out = fitSize(crop.w, crop.h, max);
    canvas.width = out.w;
    canvas.height = out.h;
    const g = canvas.getContext('2d');
    // a see-through picture (a PNG) on white, not on the JPEG's black
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, out.w, out.h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, out.w, out.h);
    return { seed, data: canvas.toDataURL('image/jpeg', quality), w: out.w, h: out.h };
  } finally {
    // let go of the big decoded photo and the canvas at once (phones keep little memory for them)
    if (img) img.src = '';
    canvas.width = 0;
    canvas.height = 0;
  }
}
