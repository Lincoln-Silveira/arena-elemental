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

function png(width, height, pixel) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixel(x, y, width, height);
      const i = row + 1 + x * 4;
      raw[i] = r;
      raw[i + 1] = g;
      raw[i + 2] = b;
      raw[i + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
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

const BLOBS = [
  { x: 0.5, y: 0.22, color: [47, 107, 255] },
  { x: 0.76, y: 0.48, color: [190, 230, 255] },
  { x: 0.46, y: 0.76, color: [255, 90, 20] },
  { x: 0.2, y: 0.58, color: [182, 242, 58] },
];

function paint(x, y, w, h, options = {}) {
  const pad = options.pad ?? 0;
  const nx = (x + 0.5) / w;
  const ny = (y + 0.5) / h;
  const cx = (nx - 0.5) / (1 - pad * 2);
  const cy = (ny - 0.5) / (1 - pad * 2);
  const px = cx + 0.5;
  const py = cy + 0.5;
  if (options.round && cx * cx + cy * cy > 0.5) return [0, 0, 0, 0];
  if (px < 0 || py < 0 || px > 1 || py > 1) return [5, 7, 14, 255];
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < BLOBS.length; i++) {
    const dx = px - BLOBS[i].x;
    const dy = py - BLOBS[i].y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const color = BLOBS[best].color;
  const grain = ((x * 13 + y * 7) % 5) * 8;
  const edge = px < 0.04 || py < 0.04 || px > 0.96 || py > 0.96;
  if (edge && !options.splash) return [232, 238, 248, 255];
  return [
    Math.max(0, Math.min(255, color[0] - grain)),
    Math.max(0, Math.min(255, color[1] - grain)),
    Math.max(0, Math.min(255, color[2] - Math.floor(grain / 2))),
    255,
  ];
}

function splashPixel(x, y, w, h) {
  const nx = (x + 0.5) / w;
  const ny = (y + 0.5) / h;
  const scale = Math.min(w, h);
  const dx = (nx - 0.5) * (w / scale);
  const dy = (ny - 0.42) * (h / scale);
  if (dx * dx + dy * dy > 0.22) return [5, 7, 14, 255];
  return paint(Math.round((dx + 0.5) * scale), Math.round((dy + 0.5) * scale), scale, scale, { pad: 0.12, splash: true });
}

const root = process.cwd();
const res = path.join(root, "android/app/src/main/res");

const launchers = [
  ["mipmap-mdpi", 48],
  ["mipmap-hdpi", 72],
  ["mipmap-xhdpi", 96],
  ["mipmap-xxhdpi", 144],
  ["mipmap-xxxhdpi", 192],
];
for (const [folder, size] of launchers) {
  const dir = path.join(res, folder);
  fs.mkdirSync(dir, { recursive: true });
  const icon = png(size, size, (x, y, w, h) => paint(x, y, w, h, { pad: 0.06 }));
  const round = png(size, size, (x, y, w, h) => paint(x, y, w, h, { pad: 0.08, round: true }));
  fs.writeFileSync(path.join(dir, "ic_launcher.png"), icon);
  fs.writeFileSync(path.join(dir, "ic_launcher_round.png"), round);
}

const foregrounds = [
  ["mipmap-mdpi", 108],
  ["mipmap-hdpi", 162],
  ["mipmap-xhdpi", 216],
  ["mipmap-xxhdpi", 324],
  ["mipmap-xxxhdpi", 432],
];
for (const [folder, size] of foregrounds) {
  const dir = path.join(res, folder);
  fs.writeFileSync(
    path.join(dir, "ic_launcher_foreground.png"),
    png(size, size, (x, y, w, h) => paint(x, y, w, h, { pad: 0.22, splash: true })),
  );
}

const splashes = [
  ["drawable/splash.png", 480, 320],
  ["drawable-port-mdpi/splash.png", 320, 480],
  ["drawable-port-hdpi/splash.png", 480, 800],
  ["drawable-port-xhdpi/splash.png", 720, 1280],
  ["drawable-port-xxhdpi/splash.png", 960, 1600],
  ["drawable-port-xxxhdpi/splash.png", 1280, 1920],
  ["drawable-land-mdpi/splash.png", 480, 320],
  ["drawable-land-hdpi/splash.png", 800, 480],
  ["drawable-land-xhdpi/splash.png", 1280, 720],
  ["drawable-land-xxhdpi/splash.png", 1600, 960],
  ["drawable-land-xxxhdpi/splash.png", 1920, 1280],
];
for (const [file, w, h] of splashes) {
  const dest = path.join(res, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png(w, h, splashPixel));
}

const assets = path.join(root, "assets");
fs.mkdirSync(assets, { recursive: true });
fs.writeFileSync(
  path.join(assets, "icon.png"),
  png(1024, 1024, (x, y, w, h) => paint(x, y, w, h, { pad: 0.08 })),
);
console.log("ícones e splashes gravados");
