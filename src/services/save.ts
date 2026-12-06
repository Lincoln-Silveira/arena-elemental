import { DERIVED_IDS, isMaterialId, type MaterialId } from "../sim/materials";

export const SAVE_KEY = "arena-elemental-v1";

export interface SaveData {
  v: 2;
  /** Cristais. Não viram dinheiro. */
  cristais: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  bestPct: number;
  /** Derivados comprados para jogar. */
  unlocked: MaterialId[];
  skins: string[];
  cosmetico: string | null;
  descobertas: string[];
  tutorialSeen: boolean;
  muted: boolean;
  matches: number;
  dailyPlayed: string | null;
  dailyBestPct: number;
  dailyBestDate: string | null;
  bonusDiario: string | null;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return {
    v: 2,
    cristais: 50,
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    bestPct: 0,
    unlocked: [],
    skins: [],
    cosmetico: null,
    descobertas: [],
    tutorialSeen: false,
    muted: false,
    matches: 0,
    dailyPlayed: null,
    dailyBestPct: 0,
    dailyBestDate: null,
    bonusDiario: null,
  };
}

function asSave(value: unknown): SaveData | null {
  if (!value || typeof value !== "object") return null;
  const data = value as {
    v?: number;
    coins?: number;
    cristais?: number;
    wins?: number;
    losses?: number;
    streak?: number;
    bestStreak?: number;
    bestPct?: number;
    unlocked?: unknown;
    skins?: unknown;
    cosmetico?: unknown;
    descobertas?: unknown;
    tutorialSeen?: unknown;
    muted?: unknown;
    matches?: number;
    dailyPlayed?: unknown;
    dailyBestPct?: number;
    dailyBestDate?: unknown;
    bonusDiario?: unknown;
  };
  if (data.v !== 1 && data.v !== 2) return null;
  const base = defaultSave();
  const unlocked = Array.isArray(data.unlocked)
    ? data.unlocked.filter((id): id is MaterialId => typeof id === "number" && isMaterialId(id) && DERIVED_IDS.includes(id))
    : [];
  const cristais = data.v === 2 ? data.cristais : data.coins;
  return {
    ...base,
    cristais: clampInt(cristais, 0, 1_000_000, base.cristais),
    wins: clampInt(data.wins, 0, 1_000_000, 0),
    losses: clampInt(data.losses, 0, 1_000_000, 0),
    streak: clampInt(data.streak, 0, 1_000_000, 0),
    bestStreak: clampInt(data.bestStreak, 0, 1_000_000, 0),
    bestPct: clampInt(data.bestPct, 0, 100, 0),
    unlocked,
    skins: Array.isArray(data.skins) ? data.skins.filter((id) => typeof id === "string") : [],
    cosmetico: typeof data.cosmetico === "string" ? data.cosmetico : null,
    descobertas: Array.isArray(data.descobertas) ? data.descobertas.filter((id) => typeof id === "string") : [],
    tutorialSeen: data.tutorialSeen === true,
    muted: data.muted === true,
    matches: clampInt(data.matches, 0, 1_000_000, 0),
    dailyPlayed: typeof data.dailyPlayed === "string" ? data.dailyPlayed : null,
    dailyBestPct: clampInt(data.dailyBestPct, 0, 100, 0),
    dailyBestDate: typeof data.dailyBestDate === "string" ? data.dailyBestDate : null,
    bonusDiario: typeof data.bonusDiario === "string" ? data.bonusDiario : null,
  };
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

export function loadSave(store?: KeyValueStore): SaveData {
  const storage = store ?? browserStore();
  if (!storage) return defaultSave();
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    return asSave(JSON.parse(raw)) ?? defaultSave();
  } catch {
    return defaultSave();
  }
}

export function writeSave(save: SaveData, store?: KeyValueStore): void {
  const storage = store ?? browserStore();
  if (!storage) return;
  storage.setItem(SAVE_KEY, JSON.stringify(save));
}

function browserStore(): KeyValueStore | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}
