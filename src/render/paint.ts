import {
  DEAD,
  DEAD_RIM,
  DEAD_TONES,
  EMPTY,
  EMPTY_TONES,
  RAIO,
  VAPOR,
  LAVA,
  VISUAL,
  isMaterialId,
} from "../sim/materials";

export function cellHash(x: number, y: number, t: number): number {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(t, 1440662689)) | 0;
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}

function isEdge(grid: Uint8Array, w: number, h: number, x: number, y: number, id: number): boolean {
  if (x > 0 && grid[y * w + x - 1] !== id && grid[y * w + x - 1] !== DEAD) return true;
  if (x + 1 < w && grid[y * w + x + 1] !== id && grid[y * w + x + 1] !== DEAD) return true;
  if (y > 0 && grid[(y - 1) * w + x] !== id && grid[(y - 1) * w + x] !== DEAD) return true;
  if (y + 1 < h && grid[(y + 1) * w + x] !== id && grid[(y + 1) * w + x] !== DEAD) return true;
  return false;
}

export function paintGrid(
  img: ImageData,
  grid: Uint8Array,
  w: number,
  h: number,
  tick: number,
  locks: Uint8Array,
  inset: number,
): void {
  const data = img.data;
  const animBase = tick >> 2;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    const rimY = (y >= inset - 3 && y < inset) || (y >= h - inset && y < h - inset + 3);
    for (let x = 0; x < w; x++) {
      const i = row + x;
      const id = grid[i];
      let r = 0;
      let g = 0;
      let b = 0;
      if (id === DEAD) {
        const rimX = (x >= inset - 3 && x < inset) || (x >= w - inset && x < w - inset + 3);
        if (inset > 2 && (rimX || rimY)) {
          r = DEAD_RIM.r;
          g = DEAD_RIM.g;
          b = DEAD_RIM.b;
        } else {
          const tone = DEAD_TONES[cellHash(x, y, 0) % DEAD_TONES.length] ?? DEAD_TONES[0];
          r = tone.r;
          g = tone.g;
          b = tone.b;
        }
      } else if (id === EMPTY || !isMaterialId(id)) {
        const tone = EMPTY_TONES[cellHash(x, y, 0) % EMPTY_TONES.length] ?? EMPTY_TONES[0];
        r = tone.r;
        g = tone.g;
        b = tone.b;
      } else {
        const visual = VISUAL[id];
        const anim = id === LAVA || id === RAIO || id === VAPOR ? animBase : 0;
        const tone = visual.tons[cellHash(x, y, anim) % visual.tons.length] ?? visual.tons[0];
        r = tone.r;
        g = tone.g;
        b = tone.b;
        if (isEdge(grid, w, h, x, y, id)) {
          r = Math.min(255, r + 30);
          g = Math.min(255, g + 24);
          b = Math.min(255, b + 18);
        }
        if (locks[i] > 0) {
          r = Math.min(255, r + 16);
          g = Math.min(255, g + 16);
          b = Math.min(255, b + 16);
        }
      }
      const offset = i * 4;
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
      data[offset + 3] = 255;
    }
  }
}
