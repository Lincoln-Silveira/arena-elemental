import { SURGE_COST, SURGE_RANGE } from "./constants";
import { DEAD, EMPTY, isMaterialId, type MaterialId } from "./materials";
import { advantage } from "./rules";
import { SKILLS } from "./skills";
import type { Match } from "./types";

export interface AiAction {
  tipo: "surto" | "habilidade";
  x: number;
  y: number;
  habilidade?: 0 | 1;
}

function hasOwnNearby(grid: Uint8Array, w: number, h: number, id: MaterialId, x: number, y: number, range: number): boolean {
  const r2 = range * range;
  const y0 = Math.max(0, y - range);
  const y1 = Math.min(h - 1, y + range);
  const x0 = Math.max(0, x - range);
  const x1 = Math.min(w - 1, x + range);
  for (let yy = y0; yy <= y1; yy += 2) {
    const dy = yy - y;
    const row = yy * w;
    for (let xx = x0; xx <= x1; xx += 2) {
      if (grid[row + xx] !== id) continue;
      const dx = xx - x;
      if (dx * dx + dy * dy <= r2) return true;
    }
  }
  return false;
}

function scoreWindow(grid: Uint8Array, w: number, h: number, id: MaterialId, x: number, y: number): number {
  let empty = 0;
  let prey = 0;
  let predator = 0;
  let tie = 0;
  let ally = 0;
  const radius = 4;
  const y0 = Math.max(0, y - radius);
  const y1 = Math.min(h - 1, y + radius);
  const x0 = Math.max(0, x - radius);
  const x1 = Math.min(w - 1, x + radius);
  for (let yy = y0; yy <= y1; yy++) {
    const row = yy * w;
    for (let xx = x0; xx <= x1; xx++) {
      const cell = grid[row + xx];
      if (cell === DEAD) continue;
      if (cell === EMPTY) empty++;
      else if (cell === id) ally++;
      else if (isMaterialId(cell)) {
        const rel = advantage(id, cell);
        if (rel > 0) prey++;
        else if (rel < 0) predator++;
        else tie++;
      }
    }
  }
  if (empty + prey + tie < 3) return -999;
  if (ally > 36 && empty + prey < 4) return -999;
  return empty * 0.55 + prey * 2.7 + tie * 0.4 - predator * 1.2;
}

function canPay(match: Match, id: MaterialId): boolean {
  if (match.energy[id] >= SURGE_COST) return true;
  const skills = SKILLS[id];
  for (let i = 0; i < 2; i++) {
    if (match.cooldowns[id][i] <= 0 && match.energy[id] >= skills[i].custo) return true;
  }
  return false;
}

/** Escolhe um surto ou uma habilidade. Não altera a grade; consome o RNG da partida. */
export function decideAi(match: Match, id: MaterialId): AiAction | null {
  if (!canPay(match, id)) return null;
  const progress = match.maxTicks <= 0 ? 1 : Math.min(1, match.tick / match.maxTicks);
  const difficulty =
    match.difficultyBase + (match.difficultyMax - match.difficultyBase) * progress;
  const stride = difficulty > 0.8 ? 4 : 5;
  const noise = (1 - difficulty) * 5.2;
  const { width: w, height: h, grid, rng } = match;
  let best = 1.25;
  let bestX = -1;
  let bestY = -1;
  for (let y = 1; y < h; y += stride) {
    const row = y * w;
    for (let x = 1; x < w; x += stride) {
      if (grid[row + x] === DEAD) continue;
      if (!hasOwnNearby(grid, w, h, id, x, y, SURGE_RANGE)) continue;
      const score = scoreWindow(grid, w, h, id, x, y) + (rng() - 0.5) * noise;
      if (score > best) {
        best = score;
        bestX = x;
        bestY = y;
      }
    }
  }
  if (bestX < 0) return null;

  const skills = SKILLS[id];
  if (rng() < 0.18 + difficulty * 0.4) {
    const first: 0 | 1 = rng() < 0.5 ? 0 : 1;
    const order: (0 | 1)[] = [first, first === 0 ? 1 : 0];
    for (const index of order) {
      if (match.cooldowns[id][index] > 0) continue;
      if (match.energy[id] < skills[index].custo) continue;
      return { tipo: "habilidade", x: bestX, y: bestY, habilidade: index };
    }
  }
  if (match.energy[id] < SURGE_COST) return null;
  return { tipo: "surto", x: bestX, y: bestY };
}
