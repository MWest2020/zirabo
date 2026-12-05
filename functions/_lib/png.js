// Minimal PNG encoder for 8-bit palette images, using only web platform APIs
// (CompressionStream), so it runs in Cloudflare Workers/Pages Functions and in Node 20.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes, crc = 0xffffffff) {
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return crc;
}

function chunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length)) ^ 0xffffffff;
  view.setUint32(8 + data.length, crc >>> 0);
  return out;
}

async function streamBytes(stream) {
  const buf = await new Response(stream).arrayBuffer();
  return new Uint8Array(buf);
}

export async function zlibDeflate(bytes) {
  return streamBytes(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate')));
}

// Fixed-Huffman deflate with run-length matches only (distance 1). Palette pictures with large
// flat areas compress well this way, in one fast pass and without a compression library
// (CompressionStream costs more CPU than a Pages Function on the free plan may use).
const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const FIXED = (() => {
  // Bit-reversed fixed Huffman codes for literal/length symbols 0..287.
  const codes = new Uint16Array(288);
  const lens = new Uint8Array(288);
  const rev = (v, n) => { let r = 0; for (let i = 0; i < n; i++) { r = (r << 1) | (v & 1); v >>= 1; } return r; };
  for (let s = 0; s < 288; s++) {
    let code; let len;
    if (s < 144) { code = 0x30 + s; len = 8; }
    else if (s < 256) { code = 0x190 + (s - 144); len = 9; }
    else if (s < 280) { code = s - 256; len = 7; }
    else { code = 0xc0 + (s - 280); len = 8; }
    codes[s] = rev(code, len);
    lens[s] = len;
  }
  const lenSym = new Uint16Array(259);
  const lenExtraBits = new Uint8Array(259);
  const lenExtraVal = new Uint16Array(259);
  for (let i = 0; i < LEN_BASE.length; i++) {
    const hi = i + 1 < LEN_BASE.length ? LEN_BASE[i + 1] : 259;
    for (let l = LEN_BASE[i]; l < hi && l <= 258; l++) {
      lenSym[l] = 257 + i;
      lenExtraBits[l] = LEN_EXTRA[i];
      lenExtraVal[l] = l - LEN_BASE[i];
    }
  }
  return { codes, lens, lenSym, lenExtraBits, lenExtraVal };
})();

export function adler32(bytes) {
  let a = 1; let b = 0;
  const n = bytes.length;
  for (let i = 0; i < n;) {
    const end = Math.min(n, i + 3800);
    for (; i < end; i++) { a += bytes[i]; b += a; }
    a %= 65521; b %= 65521;
  }
  return ((b << 16) | a) >>> 0;
}

export function deflateRle(data) {
  const n = data.length;
  // Worst case is 9 bits per byte; allocate for it so the hot loop never checks capacity.
  const out = new Uint8Array(((n * 9) >> 3) + 64);
  const { codes, lens, lenSym, lenExtraBits, lenExtraVal } = FIXED;
  let pos = 0;
  let bitBuf = 0;
  let bitCnt = 0;
  out[pos++] = 0x78; // zlib header: deflate, 32K window, no dictionary
  out[pos++] = 0x01;
  bitBuf = 1 | (1 << 1); // BFINAL = 1, BTYPE = 01 (fixed Huffman)
  bitCnt = 3;
  let i = 0;
  while (i < n) {
    const v = data[i];
    let j = i + 1;
    while (j < n && data[j] === v) j++;
    let rem = j - i - 1;
    // literal v
    bitBuf |= codes[v] << bitCnt; bitCnt += lens[v];
    while (bitCnt >= 8) { out[pos++] = bitBuf & 255; bitBuf >>>= 8; bitCnt -= 8; }
    while (rem >= 3) {
      let len = rem > 258 ? 258 : rem;
      if (rem - len > 0 && rem - len < 3) len = rem - 3; // never leave a 1-2 byte tail
      const s = lenSym[len];
      bitBuf |= codes[s] << bitCnt; bitCnt += lens[s];
      while (bitCnt >= 8) { out[pos++] = bitBuf & 255; bitBuf >>>= 8; bitCnt -= 8; }
      const eb = lenExtraBits[len];
      if (eb) { bitBuf |= lenExtraVal[len] << bitCnt; bitCnt += eb; }
      bitCnt += 5; // distance code 0 (five zero bits) = distance 1
      while (bitCnt >= 8) { out[pos++] = bitBuf & 255; bitBuf >>>= 8; bitCnt -= 8; }
      rem -= len;
    }
    while (rem-- > 0) {
      bitBuf |= codes[v] << bitCnt; bitCnt += lens[v];
      while (bitCnt >= 8) { out[pos++] = bitBuf & 255; bitBuf >>>= 8; bitCnt -= 8; }
    }
    i = j;
  }
  bitBuf |= codes[256] << bitCnt; bitCnt += lens[256]; // end of block
  while (bitCnt > 0) { out[pos++] = bitBuf & 255; bitBuf >>>= 8; bitCnt -= 8; }
  const ad = adler32(data);
  out[pos++] = ad >>> 24;
  out[pos++] = (ad >>> 16) & 255;
  out[pos++] = (ad >>> 8) & 255;
  out[pos++] = ad & 255;
  return out.slice(0, pos);
}

export async function zlibInflate(bytes) {
  return streamBytes(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')));
}

/**
 * Encodes a palette image. `palette` is an array of [r, g, b] (max 256), `indices` one byte
 * per pixel, row-major. Returns the PNG file as a Uint8Array.
 */
export async function encodePng(width, height, palette, indices) {
  return encodePngRaw(width, height, palette, toScanlines(width, height, indices));
}

/** Pixel indices to PNG scanlines (a filter byte 0 before every row). */
export function toScanlines(width, height, indices) {
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0; // filter: none
    raw.set(indices.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }
  return raw;
}

/** Encodes ready scanlines (see toScanlines). */
export async function encodePngRaw(width, height, palette, raw) {
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // colour type: palette
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const plte = new Uint8Array(palette.length * 3);
  palette.forEach(([r, g, b], i) => { plte[i * 3] = r; plte[i * 3 + 1] = g; plte[i * 3 + 2] = b; });
  const idat = deflateRle(raw);
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('IDAT', idat),
    chunk('IEND', new Uint8Array(0)),
  ];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}
