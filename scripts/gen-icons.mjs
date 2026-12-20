import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'src', 'icons');
const SIZES = [16, 32, 48, 96, 128];
const GRID = 128;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function mix(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function inRoundRect(x, y, cx, cy, hw, hh, r) {
  const dx = Math.abs(x - cx) - hw + r;
  const dy = Math.abs(y - cy) - hh + r;
  const ax = Math.max(dx, 0);
  const ay = Math.max(dy, 0);
  return Math.hypot(ax, ay) - r <= 0;
}

function inTriangle(px, py, a, b, c) {
  const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
  const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
  const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

function inSparkle(x, y, cx, cy, r) {
  const dx = Math.abs(x - cx) / r;
  const dy = Math.abs(y - cy) / r;
  if (dx > 1 || dy > 1) return false;
  return Math.sqrt(dx) + Math.sqrt(dy) <= 1.02;
}

const BG_FROM = [99, 102, 241];
const BG_TO = [139, 92, 246];
const SPARK_FROM = [79, 70, 229];
const SPARK_TO = [124, 58, 237];

function renderSample(x, y) {
  // ordered layers: [r,g,b,a] with a in 0..1
  const layers = [];

  if (inRoundRect(x, y, 64, 64, 60, 60, 28)) {
    const t = (x / GRID + y / GRID) / 2;
    const [r, g, b] = mix(BG_FROM, BG_TO, t);
    layers.push([r, g, b, 1]);
  } else {
    return null;
  }

  const bubbleAt = (dy) => inRoundRect(x, y - dy, 64, 57, 40, 30, 15) || inTriangle(x, y - dy, [40, 82], [42, 104], [62, 84]);
  if (bubbleAt(4)) layers.push([49, 46, 129, 0.28]);
  if (bubbleAt(0)) layers.push([255, 255, 255, 1]);

  if (inSparkle(x, y, 60, 56, 18)) {
    const [r, g, b] = mix(SPARK_FROM, SPARK_TO, (x - 42) / 36);
    layers.push([r, g, b, 1]);
  }
  if (inSparkle(x, y, 81, 43, 8)) {
    layers.push([139, 92, 246, 1]);
  }
  return layers;
}

function composite(layers) {
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  for (const [sr, sg, sb, sa] of layers) {
    const outA = sa + a * (1 - sa);
    if (outA <= 0) continue;
    r = (sr * sa + r * a * (1 - sa)) / outA;
    g = (sg * sa + g * a * (1 - sa)) / outA;
    b = (sb * sa + b * a * (1 - sa)) / outA;
    a = outA;
  }
  return [r, g, b, a];
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const sub = 4;
  const total = sub * sub;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      for (let sy = 0; sy < sub; sy++) {
        for (let sx = 0; sx < sub; sx++) {
          const x = ((px + (sx + 0.5) / sub) / size) * GRID;
          const y = ((py + (sy + 0.5) / sub) / size) * GRID;
          const layers = renderSample(x, y);
          if (!layers) continue;
          const [r, g, b, a] = composite(layers);
          sumR += r * a;
          sumG += g * a;
          sumB += b * a;
          sumA += a;
        }
      }
      const a = sumA / total;
      const offset = (py * size + px) * 4;
      if (a > 0) {
        rgba[offset] = Math.round(Math.max(0, Math.min(255, sumR / sumA)));
        rgba[offset + 1] = Math.round(Math.max(0, Math.min(255, sumG / sumA)));
        rgba[offset + 2] = Math.round(Math.max(0, Math.min(255, sumB / sumA)));
        rgba[offset + 3] = Math.round(Math.max(0, Math.min(255, a * 255)));
      }
    }
  }
  return rgba;
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const file = join(OUT_DIR, `icon${size}.png`);
  writeFileSync(file, encodePng(size, size, renderIcon(size)));
}
console.log(`Icons generated in ${OUT_DIR}: ${SIZES.map((s) => `icon${s}.png`).join(', ')}`);
