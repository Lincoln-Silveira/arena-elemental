import type { MaterialId } from "./materials";
import type { Rng } from "./rng";

export type EndReason = "tempo" | "sobrevivente" | "eliminado";

export interface Match {
  width: number;
  height: number;
  grid: Uint8Array;
  buffer: Uint8Array;
  locks: Uint8Array;
  scratch: Float64Array;
  rng: Rng;
  seed: number;
  tick: number;
  maxTicks: number;
  factions: MaterialId[];
  player: MaterialId | null;
  ai: boolean;
  endOnPlayerDeath: boolean;
  energy: Float64Array;
  cooldowns: number[][];
  aiWait: Int16Array;
  counts: Uint16Array;
  flowX: Float32Array;
  flowY: Float32Array;
  /** Reações que nasceram neste tick. */
  reacoes: string[];
  living: number;
  inset: number;
  shrinkAt: number[];
  shrinkRings: number[];
  shrinkIndex: number;
  difficultyBase: number;
  difficultyMax: number;
  over: boolean;
  winner: MaterialId | null;
  tie: boolean;
  reason: EndReason | null;
}

export interface CreateMatchOptions {
  seed: number;
  factions: readonly MaterialId[];
  player: MaterialId | null;
  ai?: boolean;
  endOnPlayerDeath?: boolean;
  difficultyBase?: number;
  difficultyMax?: number;
  maxTicks?: number;
  shrinkAt?: readonly number[];
  shrinkRings?: readonly number[];
  spawn?: boolean;
  spawnRadius?: number;
}

export interface StepEvents {
  shrunk: boolean;
  finished: boolean;
  reacoes: string[];
  eliminados: MaterialId[];
}

export type ActionFail = "energia" | "longe" | "morta" | "recarga" | "invalido";

export type ActionResult = { ok: true } | { ok: false; motivo: ActionFail };
