import type { MaterialId } from "../sim/materials";

export type GameMode = "jogar" | "aposta" | "diario";

export interface PartidaConfig {
  mode: GameMode;
  seed: number;
  factions: MaterialId[];
  player: MaterialId | null;
  endOnPlayerDeath: boolean;
  difficultyBase: number;
  difficultyMax: number;
  bet?: { material: MaterialId; amount: number; segundo?: MaterialId | null; multiplicador?: number };
  dailyLabel?: string;
  dailyKey?: string;
}
