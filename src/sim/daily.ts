import { BASE_IDS, type MaterialId } from "./materials";
import { dataBrasilia, hashString, mulberry32 } from "./rng";

export interface DailySetup {
  seed: number;
  factions: MaterialId[];
  player: MaterialId;
  key: string;
  label: string;
}

/**
 * O desafio do dia é idêntico para todo mundo: mesma data de Brasília,
 * mesmos quatro materiais, mesmos cantos e a mesma semente da simulação.
 * O jogador é sempre o material que cai no canto inferior esquerdo.
 */
export function dailySetup(date = new Date()): DailySetup {
  const data = dataBrasilia(date);
  const seed = hashString(`arena-elemental-diario-${data.key}`);
  const rng = mulberry32(seed);
  const factions = [...BASE_IDS];
  for (let i = factions.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const current = factions[i];
    const other = factions[j];
    if (current === undefined || other === undefined) continue;
    factions[i] = other;
    factions[j] = current;
  }
  const quatro = factions.slice(0, 4);
  const player = quatro[2];
  if (player === undefined) throw new Error("Desafio sem material");
  return { seed, factions: quatro, player, key: data.key, label: data.label };
}
