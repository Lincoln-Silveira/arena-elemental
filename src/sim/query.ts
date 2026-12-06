import type { MaterialId } from "./materials";

export function inRange(
  grid: Uint8Array,
  w: number,
  h: number,
  faction: MaterialId,
  x: number,
  y: number,
  range: number,
): boolean {
  const r2 = range * range;
  const x0 = Math.max(0, x - range);
  const y0 = Math.max(0, y - range);
  const x1 = Math.min(w - 1, x + range);
  const y1 = Math.min(h - 1, y + range);
  for (let yy = y0; yy <= y1; yy++) {
    const dy = yy - y;
    const row = yy * w;
    for (let xx = x0; xx <= x1; xx++) {
      if (grid[row + xx] !== faction) continue;
      const dx = xx - x;
      if (dx * dx + dy * dy <= r2) return true;
    }
  }
  return false;
}

export function centroid(
  grid: Uint8Array,
  w: number,
  h: number,
  faction: MaterialId,
): { x: number; y: number; n: number } {
  let sx = 0;
  let sy = 0;
  let n = 0;
  const step = 2;
  for (let y = 0; y < h; y += step) {
    const row = y * w;
    for (let x = 0; x < w; x += step) {
      if (grid[row + x] !== faction) continue;
      sx += x;
      sy += y;
      n++;
    }
  }
  if (n === 0) return { x: w / 2, y: h / 2, n: 0 };
  return { x: sx / n, y: sy / n, n };
}
