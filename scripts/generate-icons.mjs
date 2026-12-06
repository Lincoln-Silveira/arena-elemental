import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0);
  return Buffer.concat([length, name, data, crc]);
}

function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x, y, size);
      const i = row + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function icon(x, y, size) {
  const margin = size * 0.08;
  const nx = (x - margin) / (size - margin * 2);
  const ny = (y - margin) / (size - margin * 2);
  if (nx < 0 || ny < 0 || nx > 1 || ny > 1) return [5, 7, 14, 255];
  const palette = [
    [47, 107, 255],
    [190, 236, 255],
    [255, 90, 20],
    [182, 242, 58],
  ];
  const centers = [
    [0.48, 0.18],
    [0.78, 0.46],
    [0.42, 0.78],
    [0.16, 0.58],
  ];
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < centers.length; i++) {
    const dx = nx - centers[i][0];
    const dy = ny - centers[i][1];
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const color = palette[best];
  const grain = ((x * 13 + y * 7) % 5) * 10;
  const edge = nx < 0.035 || ny < 0.035 || nx > 0.965 || ny > 0.965;
  if (edge) return [232, 238, 248, 255];
  return [
    Math.max(0, Math.min(255, color[0] - grain)),
    Math.max(0, Math.min(255, color[1] - grain)),
    Math.max(0, Math.min(255, color[2] - Math.floor(grain / 2))),
    255,
  ];
}

const publicDir = path.join(process.cwd(), "public");
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, "favicon.png"), png(32, icon));
fs.writeFileSync(path.join(publicDir, "icon-192.png"), png(192, icon));
fs.writeFileSync(path.join(publicDir, "icon-512.png"), png(512, icon));
