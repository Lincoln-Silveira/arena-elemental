import { STATS, type MaterialId } from "../sim/materials";
import { REACTIONS } from "../sim/reactions";
import type { SaveData } from "../services/save";

export const CUSTO_DERIVADO: Partial<Record<MaterialId, number>> = {
  10: 180,
  11: 140,
  12: 160,
  13: 150,
  14: 200,
  15: 130,
};

export const SKINS: readonly { id: string; nome: string; custo: number }[] = [
  { id: "brasa", nome: "Paleta brasa", custo: 120 },
  { id: "abismo", nome: "Paleta abismo", custo: 180 },
  { id: "violeta", nome: "Paleta violeta", custo: 260 },
];

export const COSMETICOS: readonly { id: string; nome: string; custo: number }[] = [
  { id: "ouro", nome: "Moldura ouro", custo: 150 },
  { id: "gelo", nome: "Moldura gelo", custo: 230 },
];

export const RECARGA_ZERO = 25;

export interface Outcome {
  mode: "jogar" | "aposta" | "diario";
  won: boolean;
  tie: boolean;
  playerPct: number;
  eliminated: boolean;
  betAmount?: number;
  betWon?: boolean;
  /** Multiplicador já combinado (2 = devolve o dobro do valor, lucro = aposta). */
  multiplicador?: number;
  dateKey?: string;
  doubleCoins?: boolean;
  descobertasNovas?: number;
}

export interface EconomyResult {
  save: SaveData;
  coinsDelta: number;
  record: boolean;
  recarga: boolean;
}

function clone(save: SaveData): SaveData {
  return {
    ...save,
    unlocked: [...save.unlocked],
    skins: [...save.skins],
    descobertas: [...save.descobertas],
  };
}

export function multiplicadorDe(id: MaterialId): number {
  const stat = STATS[id];
  const power = (stat.expand * stat.attack) / stat.resist;
  const clamped = Math.max(0.28, Math.min(1.35, power));
  return Math.round((1.5 + (1.35 - clamped) * 1.15) * 10) / 10;
}

export function multiplicadorDupla(a: MaterialId, b: MaterialId): number {
  const baixo = Math.min(multiplicadorDe(a), multiplicadorDe(b));
  return Math.max(1.3, Math.round(baixo * 0.72 * 10) / 10);
}

export function applyOutcome(save: SaveData, outcome: Outcome): EconomyResult {
  const next = clone(save);
  let delta = 0;
  let record = false;

  if (outcome.mode === "aposta") {
    const stake = Math.max(0, Math.floor(outcome.betAmount ?? 0));
    const mult = outcome.multiplicador ?? 2;
    if (outcome.tie) delta = 0;
    else if (outcome.betWon) delta = Math.round(stake * (mult - 1));
    else delta = -stake;
  } else {
    if (outcome.won) {
      delta = 22 + Math.round(outcome.playerPct * 0.4) + next.streak * 4;
      next.wins += 1;
      next.streak += 1;
      if (next.streak > next.bestStreak) next.bestStreak = next.streak;
    } else if (outcome.tie) {
      delta = 12;
      next.streak = 0;
    } else {
      delta = (outcome.eliminated ? 6 : 10) + Math.round(outcome.playerPct * 0.12);
      next.losses += 1;
      next.streak = 0;
    }
    const rounded = Math.round(outcome.playerPct);
    if (rounded > next.bestPct) {
      next.bestPct = rounded;
      record = true;
    }
    if (outcome.mode === "diario" && outcome.dateKey) {
      if (next.dailyPlayed !== outcome.dateKey) {
        delta += 20;
        next.dailyPlayed = outcome.dateKey;
      }
      const previous = next.dailyBestDate === outcome.dateKey ? next.dailyBestPct : 0;
      if (rounded > previous) {
        next.dailyBestPct = rounded;
        next.dailyBestDate = outcome.dateKey;
      }
    }
    next.matches += 1;
  }

  delta += (outcome.descobertasNovas ?? 0) * 35;
  if (outcome.doubleCoins && delta > 0) delta *= 2;
  const before = next.cristais;
  next.cristais = Math.max(0, next.cristais + delta);
  let recarga = false;
  if (next.cristais === 0) {
    next.cristais = RECARGA_ZERO;
    recarga = true;
  }
  return { save: next, coinsDelta: next.cristais - before, record, recarga };
}

export function concederBonusDiario(save: SaveData, dateKey: string): SaveData {
  if (save.bonusDiario === dateKey) return save;
  return { ...save, bonusDiario: dateKey, cristais: save.cristais + 15 };
}

export function registrarDescobertas(save: SaveData, ids: readonly string[]): { save: SaveData; novas: string[] } {
  const novas = ids.filter((id) => REACTIONS.some((reaction) => reaction.id === id) && !save.descobertas.includes(id));
  if (novas.length === 0) return { save, novas };
  return { save: { ...save, descobertas: [...save.descobertas, ...novas] }, novas };
}

export function comprarItem(save: SaveData, custo: number, aplicar: (save: SaveData) => SaveData): SaveData | null {
  if (save.cristais < custo) return null;
  const next = aplicar({ ...save, cristais: save.cristais - custo });
  if (next.cristais === 0) return { ...next, cristais: RECARGA_ZERO };
  return next;
}

export function desbloquear(save: SaveData, id: MaterialId): SaveData | null {
  const cost = CUSTO_DERIVADO[id];
  if (cost === undefined || save.unlocked.includes(id) || save.cristais < cost) return null;
  if (!save.descobertas.includes(id === 10 ? "obsidiana" : reactionIdDoProduto(id))) return null;
  return comprarItem(save, cost, (atual) => ({ ...atual, unlocked: [...atual.unlocked, id] }));
}

function reactionIdDoProduto(id: MaterialId): string {
  return REACTIONS.find((reaction) => reaction.produto === id)?.id ?? "";
}
