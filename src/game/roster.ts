import { BASE_IDS, type MaterialId } from "../sim/materials";
import { mulberry32 } from "../sim/rng";

export function shuffleCore(seed: number): MaterialId[] {
  const rng = mulberry32(seed >>> 0);
  const factions = [...BASE_IDS];
  for (let i = factions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const current = factions[i];
    const swap = factions[j];
    if (current === undefined || swap === undefined) continue;
    factions[i] = swap;
    factions[j] = current;
  }
  return factions.slice(0, 4);
}

/** Jogador no canto inferior esquerdo. Rivais saem dos oito e dos derivados já comprados. */
export function buildFactions(player: MaterialId, seed: number, unlocked: readonly MaterialId[]): MaterialId[] {
  const pool = [...BASE_IDS, ...unlocked.filter((id) => !BASE_IDS.includes(id))];
  const others = pool.filter((id) => id !== player);
  const rng = mulberry32((seed ^ 0x51a0) >>> 0);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const current = others[i];
    const swap = others[j];
    if (current === undefined || swap === undefined) continue;
    others[i] = swap;
    others[j] = current;
  }
  const a = others[0];
  const b = others[1];
  const c = others[2];
  if (a === undefined || b === undefined || c === undefined) {
    throw new Error("Não há rivais suficientes");
  }
  return [a, b, player, c];
}
