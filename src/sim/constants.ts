/** Grade, relógio e custos da partida. A simulação não lê o DOM. */
export const GRID = 120;
export const TICKS_PER_SECOND = 12;
export const MATCH_SECONDS = 75;
export const MATCH_TICKS = MATCH_SECONDS * TICKS_PER_SECOND;

export const ENERGY_MAX = 100;
export const ENERGY_START = 70;
export const ENERGY_REGEN_PER_SEC = 18;

export const SURGE_COST = 36;
export const SURGE_RADIUS = 5.2;
export const SURGE_RANGE = 14;
export const SURGE_PIERCE = 0.16;
export const SURGE_TIE = 0.6;
/** Ticks em que o surto não pode ser convertido de volta. */
export const SURGE_LOCK = 10;

export const SKILL_RANGE = 16;

export const INITIAL_INSET = 2;
export const SHRINK_SECONDS = [18, 36, 52, 64] as const;
export const SHRINK_RINGS = [8, 8, 10, 12] as const;

export const SPAWN_RADIUS = 8;
