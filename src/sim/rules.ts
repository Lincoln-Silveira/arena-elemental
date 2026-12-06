import {
  ACIDO,
  AGUA,
  AREIA,
  CINZAS,
  FERRUGEM,
  GELO,
  LAVA,
  MATERIAL_IDS,
  METAL,
  NEVE,
  OBSIDIANA,
  PLANTA,
  RAIO,
  VAPOR,
  VIDRO,
  type MaterialId,
} from "./materials";

/**
 * Quem não está aqui empata: a fronteira não converte.
 * Reações (docs/decisoes.md) têm prioridade e nascem um terceiro material.
 */
export const BEATS: readonly (readonly [MaterialId, MaterialId])[] = [
  [AGUA, LAVA],
  [LAVA, GELO],
  [GELO, ACIDO],
  [ACIDO, AGUA],
  [LAVA, PLANTA],
  [LAVA, AREIA],
  [LAVA, METAL],
  [GELO, RAIO],
  [AREIA, AGUA],
  [AREIA, ACIDO],
  [AREIA, RAIO],
  [PLANTA, AGUA],
  [PLANTA, AREIA],
  [ACIDO, PLANTA],
  [ACIDO, METAL],
  [METAL, GELO],
  [METAL, PLANTA],
  [METAL, AREIA],
  [RAIO, AGUA],
  [RAIO, METAL],
  [RAIO, PLANTA],
  [RAIO, ACIDO],
  [RAIO, VIDRO],
  [NEVE, AGUA],
  [FERRUGEM, METAL],
  [CINZAS, PLANTA],
  [CINZAS, LAVA],
  [VAPOR, PLANTA],
  [GELO, VAPOR],
  [ACIDO, OBSIDIANA],
  [RAIO, OBSIDIANA],
  [AGUA, CINZAS],
];

const table = new Int8Array(16 * 16);
for (const [winner, loser] of BEATS) {
  table[winner * 16 + loser] = 1;
  table[loser * 16 + winner] = -1;
}

export type Relation = "vence" | "perde" | "empata";

export function advantage(a: MaterialId, b: MaterialId): number {
  if (a === b) return 0;
  return table[a * 16 + b] ?? 0;
}

export function relation(a: MaterialId, b: MaterialId): Relation {
  const value = advantage(a, b);
  if (value > 0) return "vence";
  if (value < 0) return "perde";
  return "empata";
}

export function relationsOf(id: MaterialId, universe: readonly MaterialId[] = MATERIAL_IDS): {
  vence: MaterialId[];
  perde: MaterialId[];
  empata: MaterialId[];
} {
  const vence: MaterialId[] = [];
  const perde: MaterialId[] = [];
  const empata: MaterialId[] = [];
  for (const other of universe) {
    if (other === id) continue;
    const rel = relation(id, other);
    if (rel === "vence") vence.push(other);
    else if (rel === "perde") perde.push(other);
    else empata.push(other);
  }
  return { vence, perde, empata };
}
