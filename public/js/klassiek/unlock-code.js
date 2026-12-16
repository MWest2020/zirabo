// One code for everything (Mark, 15 Dec 2026: "1 code voor alles. dus bazibo en het puzzelplatform").
// The €1 web code that opens Bazibo's full version also opens the full version of the puzzles here,
// and a Bazibo code a parent bought before opens them too. Nines is not part of it; store purchases
// stay per app.
//
// The code is Bazibo's, format v1, minted by the issuer in internetnl-cli (api.westerweel.work) and
// checked here offline, exactly as bazibo.nl checks it (MWest2020/bazibo web/js/unlock-code.js; the
// parsing below is that code, trimmed to what the puzzles need):
//   code    = "BZB1." + b64url(payload) + "." + b64url(sig)          (base64url, no padding)
//   payload = 16 bytes: [0] version 1, [1] product, [2..5] issued day (uint32 BE, days since
//             1970-01-01 UTC), [6..15] 10 random bytes: the code id
//   sig     = Ed25519 over "bazibo-unlock-v1" || payload                (64 bytes)
// Product 1 is "the full version": since 15 Dec 2026 that means Bazibo and the puzzles. No new
// product value: every Bazibo app and page in the field accepts product 1 only, so a new value would
// be refused by them; product 1 is the one code every buyer already has (docs/design.md).
//
// Nothing is sent from here and the code is never logged; counting a device for the code is
// devices.js, behind the flag code-tellen. A browser without
// Ed25519 in WebCrypto gets a kind "too old" message (Chrome/Edge 137+, Firefox 129+, Safari 17+).

export const CODE_PREFIX = 'BZB1.';
export const PAYLOAD_BYTES = 16;
export const SIG_BYTES = 64;
export const CODE_CHARS = CODE_PREFIX.length + 22 + 1 + 86; // 114
/** The most text we look at (a code wrapped in a mail line or a deep link); longer is refused. */
export const MAX_INPUT = 400;
const CODE_RE = /^BZB1\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{86})$/;
const CONTEXT = 'bazibo-unlock-v1';

/** The issuer's public key (raw 32 bytes, base64url), the same as Bazibo's UNLOCK_PUBLIC_KEY. */
export const UNLOCK_PUBLIC_KEY = 'Dpnm6nFTwx1A-kFUf7IMoz4SVUF-O_biI-edjvzpP_4';

/** Products that open the puzzles: 1, the full version (Bazibo and the puzzles). */
export const PUZZLE_PRODUCTS = Object.freeze([1]);

// ---------- base64url, strict ----------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export function b64urlEncode(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += B64[n & 63];
  }
  return out;
}

/** base64url without padding to `bytes` bytes; null for anything else, also for unused bits that are
 *  not zero (one code has exactly one spelling). */
export function b64urlDecode(text, bytes) {
  if (typeof text !== 'string' || text.length !== Math.ceil((bytes * 4) / 3)) return null;
  const out = new Uint8Array(bytes);
  let acc = 0;
  let bits = 0;
  let at = 0;
  for (const ch of text) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    acc = (acc << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      if (at < bytes) out[at++] = (acc >> bits) & 0xff;
      acc &= (1 << bits) - 1;
    }
  }
  if (at !== bytes || acc !== 0) return null;
  return out;
}

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

// ---------- parsing ----------

/**
 * The code out of what was pasted: the bare code, or a link with `#unlock=<code>` or `?unlock=<code>`
 * (bazibo.nl's link from the mail works too). Spaces, line breaks and zero-width spaces inside are
 * dropped (a mail may wrap the line). Null when it is neither.
 */
export function extractCode(input) {
  if (typeof input !== 'string' || input.length > MAX_INPUT) return null;
  const text = input.replace(/[\s\u200B-\u200D\u2060\uFEFF]+/g, '');
  if (text.startsWith(CODE_PREFIX)) return text;
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      const code = new URLSearchParams(url.hash.replace(/^#/, '')).get('unlock') ?? url.searchParams.get('unlock');
      return typeof code === 'string' && code.startsWith(CODE_PREFIX) ? code : null;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * The shape of a code (no signature yet): { ok: true, code, payload, sig, id, day, product } or
 * { ok: false, reason }, reason 'format' | 'version' | 'product'. Never throws.
 */
export function parseCode(input, products = PUZZLE_PRODUCTS) {
  const code = extractCode(input);
  if (!code || code.length !== CODE_CHARS) return { ok: false, reason: 'format' };
  const m = CODE_RE.exec(code);
  if (!m) return { ok: false, reason: 'format' };
  const payload = b64urlDecode(m[1], PAYLOAD_BYTES);
  const sig = b64urlDecode(m[2], SIG_BYTES);
  if (!payload || !sig) return { ok: false, reason: 'format' };
  if (payload[0] !== 1) return { ok: false, reason: 'version' };
  if (!products.includes(payload[1])) return { ok: false, reason: 'product' };
  const day = ((payload[2] << 24) | (payload[3] << 16) | (payload[4] << 8) | payload[5]) >>> 0;
  return { ok: true, code, payload, sig, id: hex(payload.subarray(6)), day, product: payload[1] };
}

/**
 * Parse and verify a code offline. Resolves { ok: true, code, id, day } or { ok: false, reason }:
 * 'format' | 'version' | 'product' (not a code for the puzzles), 'signature' (not signed by our key),
 * 'revoked' (on the revocation list), 'unsupported' (no Ed25519 in this browser's WebCrypto).
 * `publicKey` is a parameter so the tests sign with a key of their own.
 */
export async function verifyCode(input, { publicKey = UNLOCK_PUBLIC_KEY, revoked = [], subtle = globalThis.crypto?.subtle } = {}) {
  const p = parseCode(input);
  if (!p.ok) return p;
  const raw = b64urlDecode(publicKey, 32);
  if (!raw) return { ok: false, reason: 'unsupported' };
  let key;
  try {
    if (!subtle?.importKey || !subtle?.verify) throw new Error('no WebCrypto');
    key = await subtle.importKey('raw', raw, { name: 'Ed25519' }, false, ['verify']);
  } catch {
    return { ok: false, reason: 'unsupported' };
  }
  const context = new TextEncoder().encode(CONTEXT);
  const data = new Uint8Array(context.length + p.payload.length);
  data.set(context);
  data.set(p.payload, context.length);
  let good = false;
  try {
    good = await subtle.verify({ name: 'Ed25519' }, key, p.sig, data);
  } catch {
    good = false;
  }
  if (!good) return { ok: false, reason: 'signature' };
  const list = new Set(Array.from(revoked, (id) => String(id).toLowerCase()));
  if (list.has(p.id)) return { ok: false, reason: 'revoked' };
  return { ok: true, code: p.code, id: p.id, day: p.day };
}

// ---------- the deep link ----------

/**
 * `#unlock=<code>` (preferred: a fragment never reaches a server log) or `?unlock=<code>` in the
 * address. Takes the code and removes it from the address at once (history.replaceState; every other
 * parameter stays). Null when there is none. Never logs the code.
 */
export function takeUnlockParam(win) {
  let url;
  try {
    url = new URL(win.location.href);
  } catch {
    return null;
  }
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const inHash = url.hash.length > 1 && hash.has('unlock');
  const inQuery = url.searchParams.has('unlock');
  if (!inHash && !inQuery) return null;
  const code = inHash ? hash.get('unlock') : url.searchParams.get('unlock');
  url.searchParams.delete('unlock');
  hash.delete('unlock');
  const rest = inHash ? hash.toString() : url.hash.replace(/^#/, '');
  try {
    win.history.replaceState(win.history.state, '', `${url.pathname}${url.search}${rest ? `#${rest}` : ''}`);
  } catch {
    /* a page without history: the code is still taken */
  }
  return code ? code.slice(0, MAX_INPUT) : '';
}
