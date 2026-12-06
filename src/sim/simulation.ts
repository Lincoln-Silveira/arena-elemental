import { decideAi } from "./ai";
import {
  ENERGY_MAX,
  ENERGY_REGEN_PER_SEC,
  ENERGY_START,
  GRID,
  INITIAL_INSET,
  MATCH_TICKS,
  SHRINK_RINGS,
  SHRINK_SECONDS,
  SKILL_RANGE,
  SPAWN_RADIUS,
  SURGE_COST,
  SURGE_LOCK,
  SURGE_PIERCE,
  SURGE_RADIUS,
  SURGE_RANGE,
  SURGE_TIE,
  TICKS_PER_SECOND,
} from "./constants";
import {
  ACIDO,
  AGUA,
  DEAD,
  EMPTY,
  GELO,
  LAVA,
  CINZAS,
  STATS,
  isMaterialId,
  type MaterialId,
} from "./materials";
import { reactionBetween } from "./reactions";
import { centroid, inRange } from "./query";
import { mulberry32 } from "./rng";
import { advantage } from "./rules";
import { SKILLS, diskCells, skillCells } from "./skills";
import type { ActionResult, CreateMatchOptions, Match, StepEvents } from "./types";

const NX = [1, -1, 0, 0, 1, 1, -1, -1] as const;
const NY = [0, 0, 1, -1, 1, -1, 1, -1] as const;
const NW = [1, 1, 1, 1, 0.62, 0.62, 0.62, 0.62] as const;

const CORNERS: readonly (readonly [number, number])[] = [
  [0.3, 0.3],
  [0.7, 0.3],
  [0.3, 0.7],
  [0.7, 0.7],
];

function ticksOf(seconds: readonly number[]): number[] {
  return seconds.map((second) => Math.round(second * TICKS_PER_SECOND));
}

export function createMatch(options: CreateMatchOptions): Match {
  const factions = [...options.factions];
  if (factions.length < 2 || factions.length > 4) {
    throw new Error("A arena joga com 2 a 4 materiais");
  }
  const unique = new Set(factions);
  if (unique.size !== factions.length) throw new Error("Materiais repetidos na arena");
  if (options.player !== null && !factions.includes(options.player)) {
    throw new Error("O jogador precisa estar entre os materiais da arena");
  }

  const width = GRID;
  const height = GRID;
  const cells = width * height;
  const match: Match = {
    width,
    height,
    grid: new Uint8Array(cells),
    buffer: new Uint8Array(cells),
    locks: new Uint8Array(cells),
    scratch: new Float64Array(16),
    rng: mulberry32(options.seed >>> 0),
    seed: options.seed >>> 0,
    tick: 0,
    maxTicks: options.maxTicks ?? MATCH_TICKS,
    factions,
    player: options.player,
    ai: options.ai ?? true,
    endOnPlayerDeath: options.endOnPlayerDeath ?? options.player !== null,
    energy: new Float64Array(16),
    cooldowns: Array.from({ length: 16 }, () => [0, 0]),
    aiWait: new Int16Array(16),
    counts: new Uint16Array(16),
    flowX: new Float32Array(16),
    flowY: new Float32Array(16),
    reacoes: [],
    living: 0,
    inset: INITIAL_INSET,
    shrinkAt: [...(options.shrinkAt ?? ticksOf(SHRINK_SECONDS))],
    shrinkRings: [...(options.shrinkRings ?? SHRINK_RINGS)],
    shrinkIndex: 0,
    difficultyBase: options.difficultyBase ?? 0.38,
    difficultyMax: options.difficultyMax ?? 0.9,
    over: false,
    winner: null,
    tie: false,
    reason: null,
  };

  for (const faction of factions) match.energy[faction] = ENERGY_START;
  factions.forEach((faction, index) => {
    match.aiWait[faction] = 8 + index * 4;
  });

  stampDead(match);
  if (options.spawn !== false) spawnBlobs(match, options.spawnRadius ?? SPAWN_RADIUS);
  recount(match);
  return match;
}

function stampDead(match: Match): void {
  const { width: w, height: h, grid, inset } = match;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if (x < inset || y < inset || x >= w - inset || y >= h - inset) grid[row + x] = DEAD;
    }
  }
}

function spawnBlobs(match: Match, radius: number): void {
  const { width: w, height: h, grid, rng, factions, inset } = match;
  const r2 = radius * radius;
  const core = (radius - 2) * (radius - 2);
  factions.forEach((faction, index) => {
    const corner = CORNERS[index] ?? CORNERS[0];
    const cx = Math.round(corner[0] * (w - 1));
    const cy = Math.round(corner[1] * (h - 1));
    for (let y = cy - radius; y <= cy + radius; y++) {
      if (y < inset || y >= h - inset) continue;
      for (let x = cx - radius; x <= cx + radius; x++) {
        if (x < inset || x >= w - inset) continue;
        const dx = x - cx;
        const dy = y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        if (d2 > core && rng() < 0.38) continue;
        grid[y * w + x] = faction;
      }
    }
  });
}

export function recount(match: Match): void {
  match.counts.fill(0);
  let living = 0;
  const grid = match.grid;
  for (let i = 0; i < grid.length; i++) {
    const cell = grid[i];
    if (cell === DEAD) continue;
    living++;
    if (cell !== EMPTY) match.counts[cell]++;
  }
  match.living = living;
}

export interface TerritorySlice {
  id: MaterialId;
  count: number;
  pct: number;
}

export function territories(match: Match): TerritorySlice[] {
  const total = match.living || 1;
  return match.factions.map((id) => ({
    id,
    count: match.counts[id],
    pct: (match.counts[id] / total) * 100,
  }));
}

export function leader(match: Match): { id: MaterialId | null; count: number; tie: boolean } {
  let best = 0;
  let id: MaterialId | null = null;
  let tie = false;
  for (const faction of match.factions) {
    const count = match.counts[faction];
    if (count > best) {
      best = count;
      id = faction;
      tie = false;
    } else if (count === best && count > 0) {
      tie = true;
    }
  }
  if (tie) return { id: null, count: best, tie: true };
  return { id, count: best, tie: false };
}

function conclude(match: Match, reason: NonNullable<Match["reason"]>, id: MaterialId | null, tie: boolean): void {
  match.over = true;
  match.reason = reason;
  match.tie = tie;
  match.winner = tie ? null : id;
}

function checkEnd(match: Match): void {
  const alive = match.factions.filter((faction) => match.counts[faction] > 0);
  if (alive.length <= 1) {
    conclude(match, "sobrevivente", alive[0] ?? null, false);
    return;
  }
  if (match.tick >= match.maxTicks) {
    const top = leader(match);
    conclude(match, "tempo", top.id, top.tie);
    return;
  }
  if (match.endOnPlayerDeath && match.player !== null && match.counts[match.player] === 0) {
    const top = leader(match);
    conclude(match, "eliminado", top.id, top.tie);
  }
}

function applyShrink(match: Match): boolean {
  let shrunk = false;
  while (match.shrinkIndex < match.shrinkAt.length && match.tick >= match.shrinkAt[match.shrinkIndex]) {
    const ring = match.shrinkRings[match.shrinkIndex] ?? 0;
    match.inset += ring;
    match.shrinkIndex++;
    shrunk = true;
  }
  if (!shrunk) return false;
  stampDead(match);
  const { locks, grid } = match;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === DEAD) locks[i] = 0;
  }
  return true;
}

function regenerate(match: Match): void {
  const gain = ENERGY_REGEN_PER_SEC / TICKS_PER_SECOND;
  for (const faction of match.factions) {
    match.energy[faction] = Math.min(ENERGY_MAX, match.energy[faction] + gain);
    const cd = match.cooldowns[faction];
    if (cd[0] > 0) cd[0]--;
    if (cd[1] > 0) cd[1]--;
  }
}

export function setFlow(match: Match, id: MaterialId, x: number, y: number): void {
  const len = Math.hypot(x, y);
  if (len < 0.001) {
    match.flowX[id] = 0;
    match.flowY[id] = 0;
    return;
  }
  match.flowX[id] = x / len;
  match.flowY[id] = y / len;
}

function runAi(match: Match): void {
  if (!match.ai) return;
  const progress = match.maxTicks <= 0 ? 1 : Math.min(1, match.tick / match.maxTicks);
  const difficulty = match.difficultyBase + (match.difficultyMax - match.difficultyBase) * progress;
  for (const faction of match.factions) {
    if (faction === match.player) continue;
    if (match.counts[faction] <= 0) continue;
    const aim = steerTarget(match, faction);
    setFlow(match, faction, aim.x, aim.y);
    if (match.aiWait[faction] > 0) {
      match.aiWait[faction]--;
      continue;
    }
    const action = decideAi(match, faction);
    if (!action) {
      match.aiWait[faction] = 5;
      continue;
    }
    const result =
      action.tipo === "surto"
        ? trySurge(match, faction, action.x, action.y)
        : trySkill(match, faction, action.habilidade ?? 0, action.x, action.y);
    const base = result.ok ? (action.tipo === "surto" ? 14 : 18) : 4;
    match.aiWait[faction] = Math.max(4, Math.round(base - difficulty * 8));
  }
}

function cellular(match: Match): void {
  const w = match.width;
  const h = match.height;
  const grid = match.grid;
  const buffer = match.buffer;
  const locks = match.locks;
  const scratch = match.scratch;
  const rng = match.rng;
  const inset = match.inset;
  const maxX = w - inset;
  const maxY = h - inset;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      const cell = grid[i];
      if (cell === DEAD || x < inset || y < inset || x >= maxX || y >= maxY) {
        buffer[i] = DEAD;
        continue;
      }
      if (cell !== EMPTY && locks[i] > 0) {
        buffer[i] = cell;
        continue;
      }

      scratch.fill(0);
      for (let n = 0; n < 8; n++) {
        const nx = x + NX[n];
        const ny = y + NY[n];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const neighbor = grid[ny * w + nx];
        if (neighbor <= DEAD || !isMaterialId(neighbor)) continue;
        const dirx = x - nx;
        const diry = y - ny;
        const dlen = Math.hypot(dirx, diry) || 1;
        const dot = (dirx / dlen) * match.flowX[neighbor] + (diry / dlen) * match.flowY[neighbor];
        scratch[neighbor] += NW[n] * (1 + 1.05 * Math.max(0, dot));
      }

      if (cell === EMPTY) {
        let best = 0;
        let bestP = 0;
        let second = 0;
        for (let material = LAVA; material <= CINZAS; material++) {
          const pressure = scratch[material];
          if (pressure > bestP) {
            second = bestP;
            bestP = pressure;
            best = material;
          } else if (pressure > second) second = pressure;
        }
        if (best >= LAVA && bestP >= 0.99 && bestP >= second + 0.25 && isMaterialId(best)) {
          const chance = Math.min(0.94, STATS[best].expand * (0.34 + 0.16 * bestP));
          buffer[i] = rng() < chance ? best : EMPTY;
        } else buffer[i] = EMPTY;
        continue;
      }

      if (!isMaterialId(cell)) {
        buffer[i] = cell;
        continue;
      }

      let reactionId = "";
      let reactionProduct = 0;
      for (let n = 0; n < 8; n++) {
        const nx = x + NX[n];
        const ny = y + NY[n];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const neighbor = grid[ny * w + nx];
        if (!isMaterialId(neighbor)) continue;
        const reaction = reactionBetween(cell, neighbor);
        if (!reaction || rng() >= reaction.chance) continue;
        reactionId = reaction.id;
        reactionProduct = reaction.produto;
        break;
      }
      if (reactionProduct && isMaterialId(reactionProduct)) {
        buffer[i] = reactionProduct;
        match.reacoes.push(reactionId);
        continue;
      }

      let attackId = 0;
      let attackP = 0;
      for (let material = LAVA; material <= CINZAS; material++) {
        const pressure = scratch[material];
        if (pressure <= 0 || material === cell || !isMaterialId(material)) continue;
        if (advantage(material, cell) > 0 && pressure > attackP) {
          attackP = pressure;
          attackId = material;
        }
      }
      if (attackId === 0 || !isMaterialId(attackId)) {
        buffer[i] = cell;
        continue;
      }
      const allies = scratch[cell];
      const num = attackP * STATS[attackId].attack;
      const den = num + allies * STATS[cell].resist + 0.55;
      const prob = Math.min(0.72, (0.62 * num) / den);
      buffer[i] = rng() < prob ? attackId : cell;
    }
  }

  match.buffer = grid;
  match.grid = buffer;
}

function decayLocks(match: Match): void {
  const locks = match.locks;
  for (let i = 0; i < locks.length; i++) if (locks[i] > 0) locks[i]--;
}

function steerTarget(match: Match, id: MaterialId): { x: number; y: number } {
  const me = centroid(match.grid, match.width, match.height, id);
  let best = -Infinity;
  let tx = me.x + 1;
  let ty = me.y;
  for (const other of match.factions) {
    if (other === id || match.counts[other] <= 0) continue;
    const rel = advantage(id, other);
    const score = match.counts[other] * (rel > 0 ? 3 : rel < 0 ? -0.8 : 0.5);
    if (score <= best) continue;
    const there = centroid(match.grid, match.width, match.height, other);
    best = score;
    tx = there.x;
    ty = there.y;
  }
  return { x: tx - me.x, y: ty - me.y };
}

export function stepMatch(match: Match): StepEvents {
  if (match.over) return { shrunk: false, finished: true, reacoes: [], eliminados: [] };
  match.tick += 1;
  match.reacoes = [];
  const antes = Uint16Array.from(match.counts);
  const shrunk = applyShrink(match);
  regenerate(match);
  recount(match);
  runAi(match);
  cellular(match);
  decayLocks(match);
  recount(match);
  checkEnd(match);
  const eliminados: MaterialId[] = [];
  for (const faction of match.factions) {
    if ((antes[faction] ?? 0) > 0 && match.counts[faction] === 0) eliminados.push(faction);
  }
  return { shrunk, finished: match.over, reacoes: [...new Set(match.reacoes)], eliminados };
}

function paintCells(
  match: Match,
  faction: MaterialId,
  cells: readonly number[],
  pierce: number,
  tie: number,
  lock: number,
): void {
  const grid = match.grid;
  const locks = match.locks;
  const rng = match.rng;
  for (const index of cells) {
    const current = grid[index];
    if (current === DEAD) continue;
    if (current === faction) {
      if (lock > locks[index]) locks[index] = lock;
      continue;
    }
    let take = false;
    if (current === EMPTY) take = true;
    else if (isMaterialId(current)) {
      const rel = advantage(faction, current);
      if (rel > 0) take = true;
      else if (rel === 0) take = rng() < tie;
      else take = rng() < pierce;
    }
    if (!take) continue;
    grid[index] = faction;
    if (lock > locks[index]) locks[index] = lock;
  }
}

function inside(match: Match, x: number, y: number): boolean {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < match.width && y < match.height;
}

export function trySurge(match: Match, faction: MaterialId, x: number, y: number): ActionResult {
  if (match.over || !match.factions.includes(faction)) return { ok: false, motivo: "invalido" };
  if (match.counts[faction] <= 0) return { ok: false, motivo: "longe" };
  if (!inside(match, x, y)) return { ok: false, motivo: "invalido" };
  if (match.grid[y * match.width + x] === DEAD) return { ok: false, motivo: "morta" };
  if (!inRange(match.grid, match.width, match.height, faction, x, y, SURGE_RANGE)) {
    return { ok: false, motivo: "longe" };
  }
  if (match.energy[faction] < SURGE_COST) return { ok: false, motivo: "energia" };
  paintCells(match, faction, diskCells(x, y, SURGE_RADIUS, match.width, match.height), SURGE_PIERCE, SURGE_TIE, SURGE_LOCK);
  match.energy[faction] -= SURGE_COST;
  recount(match);
  return { ok: true };
}

export function trySkill(
  match: Match,
  faction: MaterialId,
  index: 0 | 1,
  x: number,
  y: number,
): ActionResult {
  if (match.over || !match.factions.includes(faction)) return { ok: false, motivo: "invalido" };
  if (match.counts[faction] <= 0) return { ok: false, motivo: "longe" };
  if (!inside(match, x, y)) return { ok: false, motivo: "invalido" };
  if (match.grid[y * match.width + x] === DEAD) return { ok: false, motivo: "morta" };
  const skill = SKILLS[faction][index];
  if (!inRange(match.grid, match.width, match.height, faction, x, y, SKILL_RANGE)) {
    return { ok: false, motivo: "longe" };
  }
  if (match.cooldowns[faction][index] > 0) return { ok: false, motivo: "recarga" };
  if (match.energy[faction] < skill.custo) return { ok: false, motivo: "energia" };
  const center = centroid(match.grid, match.width, match.height, faction);
  let dx = x - center.x;
  let dy = y - center.y;
  if (dx * dx + dy * dy < 0.01) {
    dx = 1;
    dy = 0;
  }
  const cells = skillCells(skill, x, y, dx, dy, match.width, match.height);
  paintCells(match, faction, cells, skill.perfura, skill.empate, skill.trava);
  match.energy[faction] -= skill.custo;
  match.cooldowns[faction][index] = Math.round(skill.recargaSeg * TICKS_PER_SECOND);
  recount(match);
  return { ok: true };
}

export interface PosterCenter {
  id: MaterialId;
  x: number;
  y: number;
}

/** Preenche a arena viva com regiões orgânicas. Usado só no cartaz do menu. */
export function fillVoronoi(match: Match, centers: readonly PosterCenter[]): void {
  const { width: w, height: h, grid, inset } = match;
  const rng = mulberry32((match.seed ^ 0x9e3779b9) >>> 0);
  for (let y = inset; y < h - inset; y++) {
    const row = y * w;
    for (let x = inset; x < w - inset; x++) {
      const jx = (rng() - 0.5) * 14;
      const jy = (rng() - 0.5) * 14;
      let best = centers[0]?.id ?? LAVA;
      let bestD = Number.POSITIVE_INFINITY;
      for (const center of centers) {
        const dx = x - center.x * (w - 1) + jx;
        const dy = y - center.y * (h - 1) + jy;
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = center.id;
        }
      }
      grid[row + x] = best;
    }
  }
  recount(match);
}

export function createPosterMatch(seed = 481516): Match {
  const match = createMatch({
    seed,
    factions: [AGUA, GELO, LAVA, ACIDO],
    player: null,
    ai: false,
    endOnPlayerDeath: false,
    maxTicks: 1_000_000,
    shrinkAt: [],
    shrinkRings: [],
    spawn: false,
    difficultyBase: 0,
    difficultyMax: 0,
  });
  fillVoronoi(match, [
    { id: AGUA, x: 0.5, y: 0.16 },
    { id: GELO, x: 0.8, y: 0.46 },
    { id: LAVA, x: 0.46, y: 0.8 },
    { id: ACIDO, x: 0.16, y: 0.58 },
  ]);
  for (let i = 0; i < 18; i++) stepMatch(match);
  match.over = false;
  match.winner = null;
  match.tie = false;
  match.reason = null;
  match.tick = 0;
  return match;
}
