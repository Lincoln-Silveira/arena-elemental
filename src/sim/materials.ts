export const EMPTY = 0;
export const DEAD = 1;
export const LAVA = 2;
export const AGUA = 3;
export const GELO = 4;
export const ACIDO = 5;
export const PLANTA = 6;
export const AREIA = 7;
export const METAL = 8;
export const RAIO = 9;
export const OBSIDIANA = 10;
export const NEVE = 11;
export const FERRUGEM = 12;
export const VIDRO = 13;
export const VAPOR = 14;
export const CINZAS = 15;

export const MATERIAL_IDS = [
  LAVA, AGUA, GELO, ACIDO, PLANTA, AREIA, METAL, RAIO,
  OBSIDIANA, NEVE, FERRUGEM, VIDRO, VAPOR, CINZAS,
] as const;
export type MaterialId = (typeof MATERIAL_IDS)[number];

/** Os oito que o jogador escolhe desde o início. */
export const BASE_IDS: readonly MaterialId[] = [LAVA, AGUA, GELO, ACIDO, PLANTA, AREIA, METAL, RAIO];
/** Nascem no choque e só entram na escolha depois de descobertos e comprados. */
export const DERIVED_IDS: readonly MaterialId[] = [OBSIDIANA, NEVE, FERRUGEM, VIDRO, VAPOR, CINZAS];

export const CORE_IDS = BASE_IDS;
export const EXTRA_IDS = DERIVED_IDS;

export function isMaterialId(value: number): value is MaterialId {
  return value >= LAVA && value <= CINZAS;
}

export interface MaterialStats {
  expand: number;
  attack: number;
  resist: number;
  /** Texto curto da personalidade. */
  jeito: string;
}

export const STATS: Record<MaterialId, MaterialStats> = {
  [LAVA]: { expand: 0.56, attack: 1.12, resist: 0.96, jeito: "Agressiva" },
  [AGUA]: { expand: 0.8, attack: 0.92, resist: 0.82, jeito: "Espalha" },
  [GELO]: { expand: 0.4, attack: 0.9, resist: 1.42, jeito: "Tanque" },
  [ACIDO]: { expand: 0.58, attack: 1.22, resist: 0.78, jeito: "Corrói" },
  [PLANTA]: { expand: 0.72, attack: 0.86, resist: 0.88, jeito: "Brota" },
  [AREIA]: { expand: 0.38, attack: 0.82, resist: 1.55, jeito: "Absorve" },
  [METAL]: { expand: 0.34, attack: 0.84, resist: 1.48, jeito: "Tanque" },
  [RAIO]: { expand: 0.86, attack: 1.24, resist: 0.62, jeito: "Rápido" },
  [OBSIDIANA]: { expand: 0.06, attack: 0.35, resist: 2.6, jeito: "Barreira" },
  [NEVE]: { expand: 0.48, attack: 0.88, resist: 1.2, jeito: "Abafa" },
  [FERRUGEM]: { expand: 0.5, attack: 1.05, resist: 0.9, jeito: "Consome metal" },
  [VIDRO]: { expand: 0.1, attack: 0.45, resist: 1.7, jeito: "Muro frágil" },
  [VAPOR]: { expand: 0.84, attack: 0.7, resist: 0.55, jeito: "Nuvem rápida" },
  [CINZAS]: { expand: 0.32, attack: 1, resist: 1.28, jeito: "Sufoca" },
};

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

export interface MaterialVisual {
  nome: string;
  emoji: string;
  hex: string;
  cor: number;
  tons: readonly Rgb[];
  frase: string;
}

function rgb(r: number, g: number, b: number): Rgb {
  return { r, g, b };
}

export const VISUAL: Record<MaterialId, MaterialVisual> = {
  [LAVA]: {
    nome: "Lava",
    emoji: "🔥",
    hex: "#ff5a14",
    cor: 0xff5a14,
    tons: [rgb(196, 36, 8), rgb(255, 72, 16), rgb(255, 120, 28), rgb(255, 168, 42), rgb(255, 214, 96)],
    frase: "Agressiva. Queima planta, derrete gelo e metal, vira vidro na areia.",
  },
  [AGUA]: {
    nome: "Água",
    emoji: "💧",
    hex: "#2f6bff",
    cor: 0x2f6bff,
    tons: [rgb(12, 42, 168), rgb(24, 78, 230), rgb(40, 112, 255), rgb(92, 156, 255), rgb(18, 58, 196)],
    frase: "Espalha rápido e apaga a lava. Vira obsidiana no choque.",
  },
  [GELO]: {
    nome: "Gelo",
    emoji: "🧊",
    hex: "#d7f4ff",
    cor: 0xd7f4ff,
    tons: [rgb(150, 196, 220), rgb(186, 224, 244), rgb(220, 244, 255), rgb(246, 252, 255), rgb(120, 176, 214)],
    frase: "Tanque lento. Cristaliza o ácido e isola o raio.",
  },
  [ACIDO]: {
    nome: "Ácido",
    emoji: "🧪",
    hex: "#b6f23a",
    cor: 0xb6f23a,
    tons: [rgb(70, 150, 16), rgb(112, 196, 28), rgb(168, 236, 48), rgb(214, 255, 90), rgb(86, 170, 20)],
    frase: "Corrói planta e metal. A areia bebe ele.",
  },
  [PLANTA]: {
    nome: "Planta",
    emoji: "🌿",
    hex: "#3dbf6e",
    cor: 0x3dbf6e,
    tons: [rgb(20, 110, 48), rgb(36, 160, 70), rgb(70, 200, 90), rgb(140, 230, 120), rgb(16, 90, 40)],
    frase: "Brota na água e na areia. Vira cinzas na lava.",
  },
  [AREIA]: {
    nome: "Areia",
    emoji: "🏜️",
    hex: "#e2c07a",
    cor: 0xe2c07a,
    tons: [rgb(150, 112, 62), rgb(186, 146, 86), rgb(214, 176, 112), rgb(232, 204, 150), rgb(120, 90, 48)],
    frase: "Tanque. Seca a água, absorve o ácido e aterra o raio.",
  },
  [METAL]: {
    nome: "Metal",
    emoji: "⚙️",
    hex: "#c5d0dc",
    cor: 0xc5d0dc,
    tons: [rgb(92, 104, 118), rgb(132, 144, 158), rgb(176, 188, 200), rgb(214, 222, 230), rgb(70, 80, 92)],
    frase: "Tanque pesado. Esmaga gelo e planta. Enferruja no ácido.",
  },
  [RAIO]: {
    nome: "Raio",
    emoji: "⚡",
    hex: "#ffe14a",
    cor: 0xffe14a,
    tons: [rgb(230, 180, 20), rgb(255, 220, 60), rgb(255, 245, 140), rgb(180, 140, 255), rgb(255, 255, 210)],
    frase: "Rápido e frágil. Eletrocuta água, metal e planta.",
  },
  [OBSIDIANA]: {
    nome: "Obsidiana",
    emoji: "🪨",
    hex: "#3a3350",
    cor: 0x3a3350,
    tons: [rgb(28, 24, 40), rgb(48, 42, 68), rgb(70, 60, 96), rgb(20, 18, 28), rgb(90, 80, 110)],
    frase: "Barreira. Quase não anda e segura a fronteira.",
  },
  [NEVE]: {
    nome: "Neve",
    emoji: "❄️",
    hex: "#f4fbff",
    cor: 0xf4fbff,
    tons: [rgb(210, 224, 232), rgb(232, 242, 248), rgb(255, 255, 255), rgb(180, 200, 214), rgb(245, 250, 255)],
    frase: "Abafa a água e espalha o frio.",
  },
  [FERRUGEM]: {
    nome: "Ferrugem",
    emoji: "🟤",
    hex: "#c45a28",
    cor: 0xc45a28,
    tons: [rgb(120, 48, 18), rgb(168, 70, 28), rgb(196, 96, 40), rgb(140, 60, 24), rgb(90, 36, 16)],
    frase: "Come o metal por dentro.",
  },
  [VIDRO]: {
    nome: "Vidro",
    emoji: "🪟",
    hex: "#b7fff6",
    cor: 0xb7fff6,
    tons: [rgb(140, 220, 210), rgb(180, 245, 236), rgb(210, 255, 250), rgb(100, 180, 190), rgb(230, 255, 252)],
    frase: "Muro claro. O raio estilhaça.",
  },
  [VAPOR]: {
    nome: "Vapor",
    emoji: "💨",
    hex: "#d7c4ff",
    cor: 0xd7c4ff,
    tons: [rgb(160, 140, 210), rgb(190, 170, 230), rgb(220, 200, 255), rgb(130, 110, 180), rgb(240, 230, 255)],
    frase: "Nuvem elétrica, rápida e fina.",
  },
  [CINZAS]: {
    nome: "Cinzas",
    emoji: "🩶",
    hex: "#8d8a86",
    cor: 0x8d8a86,
    tons: [rgb(70, 68, 66), rgb(110, 106, 102), rgb(150, 146, 140), rgb(50, 48, 46), rgb(180, 176, 170)],
    frase: "Sufoca a lava e a planta.",
  },
};

export const EMPTY_TONES: readonly Rgb[] = [rgb(8, 12, 22), rgb(10, 16, 28), rgb(6, 10, 18), rgb(14, 20, 34)];
export const DEAD_TONES: readonly Rgb[] = [rgb(4, 5, 10), rgb(6, 7, 12), rgb(3, 4, 8)];
export const DEAD_RIM: Rgb = rgb(72, 18, 22);
