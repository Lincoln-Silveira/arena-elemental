import { describe, expect, it } from "vitest";
import { ACIDO, AGUA, DEAD, EMPTY, GELO, LAVA, OBSIDIANA, type MaterialId } from "../src/sim/materials";
import { hashGrid } from "../src/sim/rng";
import { createMatch, stepMatch, trySkill, trySurge } from "../src/sim/simulation";
import { SURGE_COST } from "../src/sim/constants";

function arena(seed: number, ai = false) {
  return createMatch({
    seed,
    factions: [LAVA, AGUA, GELO, ACIDO],
    player: LAVA,
    ai,
    endOnPlayerDeath: false,
    shrinkAt: [],
    shrinkRings: [],
  });
}

function fillSplit(seed: number, left: MaterialId, right: MaterialId) {
  const match = arena(seed);
  const { width, height, grid, inset } = match;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const inside = x >= inset && y >= inset && x < width - inset && y < height - inset;
      grid[y * width + x] = !inside ? DEAD : x < width / 2 ? left : right;
    }
  }
  return match;
}

describe("simulação", () => {
  it("repete a mesma grade com a mesma semente e as mesmas ações", () => {
    const run = (seed: number) => {
      const match = createMatch({
        seed,
        factions: [LAVA, AGUA, GELO, ACIDO],
        player: LAVA,
        ai: true,
        endOnPlayerDeath: false,
      });
      for (let i = 0; i < 40; i++) stepMatch(match);
      trySurge(match, LAVA, 36, 90);
      trySkill(match, LAVA, 0, 40, 96);
      for (let i = 0; i < 50; i++) stepMatch(match);
      return `${hashGrid(match.grid)}:${match.counts.join(",")}:${match.tick}`;
    };
    expect(run(11)).toBe(run(11));
    expect(run(11)).not.toBe(run(12));
  });

  it("não converte um empate", () => {
    const match = fillSplit(3, LAVA, ACIDO);
    const beforeLava = count(match.grid, LAVA);
    const beforeAcido = count(match.grid, ACIDO);
    for (let i = 0; i < 80; i++) stepMatch(match);
    expect(count(match.grid, LAVA)).toBe(beforeLava);
    expect(count(match.grid, ACIDO)).toBe(beforeAcido);
  });

  it("deixa a água avançar sobre a lava", () => {
    const match = fillSplit(5, LAVA, AGUA);
    const before = count(match.grid, AGUA);
    for (let i = 0; i < 120; i++) stepMatch(match);
    const agua = count(match.grid, AGUA);
    const obsidiana = count(match.grid, OBSIDIANA);
    expect(agua + obsidiana).toBeGreaterThan(before);
    expect(obsidiana).toBeGreaterThan(20);
  });

  it("expande um núcleo solitário para o vazio", () => {
    const match = arena(9);
    match.grid.fill(EMPTY);
    const { width, inset } = match;
    for (let y = 0; y < match.height; y++) {
      for (let x = 0; x < width; x++) {
        if (x < inset || y < inset || x >= width - inset || y >= match.height - inset) match.grid[y * width + x] = DEAD;
      }
    }
    match.grid[60 * width + 60] = LAVA;
    match.grid[20 * width + 20] = AGUA;
    for (let i = 0; i < 30; i++) stepMatch(match);
    expect(count(match.grid, LAVA)).toBeGreaterThan(8);
  });

  it("encolhe a arena e mata a borda", () => {
    const match = createMatch({
      seed: 1,
      factions: [LAVA, AGUA, GELO, ACIDO],
      player: LAVA,
      ai: false,
      shrinkAt: [2],
      shrinkRings: [6],
    });
    const before = count(match.grid, DEAD);
    stepMatch(match);
    stepMatch(match);
    expect(match.shrinkIndex).toBe(1);
    expect(match.grid[0]).toBe(DEAD);
    expect(count(match.grid, DEAD)).toBeGreaterThan(before);
  });

  it("recusa surto longe e não gasta energia", () => {
    const match = arena(4);
    const energy = match.energy[LAVA];
    const far = trySurge(match, LAVA, 110, 10);
    expect(far.ok).toBe(false);
    if (!far.ok) expect(far.motivo).toBe("longe");
    expect(match.energy[LAVA]).toBe(energy);
  });

  it("gasta energia no surto e respeita a recarga da habilidade", () => {
    const match = arena(4);
    const before = match.energy[LAVA];
    const surge = trySurge(match, LAVA, 36, 36);
    expect(surge.ok).toBe(true);
    expect(match.energy[LAVA]).toBeCloseTo(before - SURGE_COST);
    const skill = trySkill(match, LAVA, 1, 40, 40);
    expect(skill.ok).toBe(true);
    const again = trySkill(match, LAVA, 1, 40, 40);
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.motivo).toBe("recarga");
  });
});

function count(grid: Uint8Array, id: number): number {
  let total = 0;
  for (let i = 0; i < grid.length; i++) if (grid[i] === id) total++;
  return total;
}
