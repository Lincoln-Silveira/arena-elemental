import { VISUAL, type MaterialId } from "../sim/materials";
import { cellHash } from "./paint";

const cache = new Map<number, string>();

export function swatchUrl(id: MaterialId): string {
  const cached = cache.get(id);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(16, 16);
  const tones = VISUAL[id].tons;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const tone = tones[cellHash(x, y, 0) % tones.length] ?? tones[0];
      const offset = (y * 16 + x) * 4;
      img.data[offset] = tone.r;
      img.data[offset + 1] = tone.g;
      img.data[offset + 2] = tone.b;
      img.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL("image/png");
  cache.set(id, url);
  return url;
}
