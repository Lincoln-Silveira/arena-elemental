import {
  ACIDO,
  AGUA,
  AREIA,
  CINZAS,
  FERRUGEM,
  GELO,
  LAVA,
  METAL,
  NEVE,
  OBSIDIANA,
  PLANTA,
  RAIO,
  VAPOR,
  VIDRO,
  type MaterialId,
} from "./materials";

export type SkillPattern =
  | { tipo: "disco"; raio: number }
  | { tipo: "linha"; comprimento: number; largura: number }
  | { tipo: "muralha"; comprimento: number; espessura: number };

export interface SkillDef {
  nome: string;
  descricao: string;
  custo: number;
  recargaSeg: number;
  /** Ticks em que as células pintadas não podem ser convertidas. */
  trava: number;
  /** Chance de pintar um material que vence o usuário. */
  perfura: number;
  /** Chance de pintar um empate. Presas e vazios sempre pintam. */
  empate: number;
  padrao: SkillPattern;
}

export const SKILLS: Record<MaterialId, readonly [SkillDef, SkillDef]> = {
  [LAVA]: [
    {
      nome: "Erupção",
      descricao: "Explosão de lava no ponto escolhido.",
      custo: 48,
      recargaSeg: 12,
      trava: 8,
      perfura: 0.22,
      empate: 0.75,
      padrao: { tipo: "disco", raio: 8 },
    },
    {
      nome: "Rio",
      descricao: "Um rio reto de lava na direção do toque.",
      custo: 30,
      recargaSeg: 8,
      trava: 6,
      perfura: 0.18,
      empate: 0.7,
      padrao: { tipo: "linha", comprimento: 18, largura: 3 },
    },
  ],
  [AGUA]: [
    {
      nome: "Onda",
      descricao: "Onda larga na direção do toque.",
      custo: 34,
      recargaSeg: 9,
      trava: 6,
      perfura: 0.16,
      empate: 0.65,
      padrao: { tipo: "linha", comprimento: 16, largura: 5 },
    },
    {
      nome: "Maré",
      descricao: "Inunda um disco ao redor do alvo.",
      custo: 40,
      recargaSeg: 12,
      trava: 8,
      perfura: 0.18,
      empate: 0.7,
      padrao: { tipo: "disco", raio: 6.6 },
    },
  ],
  [GELO]: [
    {
      nome: "Muralha",
      descricao: "Parede de gelo que segura a fronteira por um tempo.",
      custo: 28,
      recargaSeg: 11,
      trava: 36,
      perfura: 0.92,
      empate: 1,
      padrao: { tipo: "muralha", comprimento: 16, espessura: 0 },
    },
    {
      nome: "Nevasca",
      descricao: "Congela a área ao redor do alvo.",
      custo: 42,
      recargaSeg: 13,
      trava: 10,
      perfura: 0.2,
      empate: 0.72,
      padrao: { tipo: "disco", raio: 7 },
    },
  ],
  [ACIDO]: [
    {
      nome: "Corrosão",
      descricao: "Linha que come até quem resiste.",
      custo: 26,
      recargaSeg: 8,
      trava: 4,
      perfura: 0.42,
      empate: 0.8,
      padrao: { tipo: "linha", comprimento: 22, largura: 1 },
    },
    {
      nome: "Poça",
      descricao: "Poça corrosiva no alvo.",
      custo: 36,
      recargaSeg: 12,
      trava: 8,
      perfura: 0.28,
      empate: 0.75,
      padrao: { tipo: "disco", raio: 6 },
    },
  ],
  [PLANTA]: [
    {
      nome: "Raízes",
      descricao: "Linha de raízes na direção do arraste.",
      custo: 28,
      recargaSeg: 8,
      trava: 8,
      perfura: 0.16,
      empate: 0.7,
      padrao: { tipo: "linha", comprimento: 16, largura: 3 },
    },
    {
      nome: "Broto",
      descricao: "Um disco de planta no alvo.",
      custo: 34,
      recargaSeg: 11,
      trava: 8,
      perfura: 0.14,
      empate: 0.75,
      padrao: { tipo: "disco", raio: 6.2 },
    },
  ],
  [RAIO]: [
    {
      nome: "Relâmpago",
      descricao: "Risco longo que fura quem resiste.",
      custo: 26,
      recargaSeg: 7,
      trava: 4,
      perfura: 0.48,
      empate: 0.8,
      padrao: { tipo: "linha", comprimento: 22, largura: 1 },
    },
    {
      nome: "Descarga",
      descricao: "Explosão elétrica no ponto.",
      custo: 36,
      recargaSeg: 10,
      trava: 5,
      perfura: 0.3,
      empate: 0.7,
      padrao: { tipo: "disco", raio: 6.4 },
    },
  ],
  [OBSIDIANA]: [
    {
      nome: "Muro",
      descricao: "Parede de obsidiana.",
      custo: 30,
      recargaSeg: 12,
      trava: 50,
      perfura: 0.95,
      empate: 1,
      padrao: { tipo: "muralha", comprimento: 14, espessura: 1 },
    },
    {
      nome: "Núcleo",
      descricao: "Bloco sólido que segura a área.",
      custo: 34,
      recargaSeg: 13,
      trava: 40,
      perfura: 0.7,
      empate: 0.9,
      padrao: { tipo: "disco", raio: 4 },
    },
  ],
  [NEVE]: [
    {
      nome: "Nevasca",
      descricao: "Cobre a área de neve.",
      custo: 32,
      recargaSeg: 11,
      trava: 10,
      perfura: 0.18,
      empate: 0.75,
      padrao: { tipo: "disco", raio: 6.5 },
    },
    {
      nome: "Rastro",
      descricao: "Faixa de neve na direção do arraste.",
      custo: 24,
      recargaSeg: 8,
      trava: 8,
      perfura: 0.16,
      empate: 0.7,
      padrao: { tipo: "linha", comprimento: 16, largura: 3 },
    },
  ],
  [FERRUGEM]: [
    {
      nome: "Corrosão",
      descricao: "A ferrugem corre em linha.",
      custo: 26,
      recargaSeg: 8,
      trava: 6,
      perfura: 0.28,
      empate: 0.75,
      padrao: { tipo: "linha", comprimento: 18, largura: 2 },
    },
    {
      nome: "Mancha",
      descricao: "Mancha de ferrugem no alvo.",
      custo: 32,
      recargaSeg: 11,
      trava: 8,
      perfura: 0.22,
      empate: 0.7,
      padrao: { tipo: "disco", raio: 5.5 },
    },
  ],
  [VIDRO]: [
    {
      nome: "Lâmina",
      descricao: "Parede de vidro.",
      custo: 28,
      recargaSeg: 11,
      trava: 28,
      perfura: 0.85,
      empate: 1,
      padrao: { tipo: "muralha", comprimento: 16, espessura: 0 },
    },
    {
      nome: "Estilhaço",
      descricao: "Disco de vidro no alvo.",
      custo: 30,
      recargaSeg: 12,
      trava: 16,
      perfura: 0.4,
      empate: 0.8,
      padrao: { tipo: "disco", raio: 4.6 },
    },
  ],
  [VAPOR]: [
    {
      nome: "Nuvem",
      descricao: "Disco de vapor elétrico.",
      custo: 28,
      recargaSeg: 8,
      trava: 4,
      perfura: 0.2,
      empate: 0.65,
      padrao: { tipo: "disco", raio: 7 },
    },
    {
      nome: "Jato",
      descricao: "Jato longo de vapor.",
      custo: 24,
      recargaSeg: 7,
      trava: 3,
      perfura: 0.22,
      empate: 0.7,
      padrao: { tipo: "linha", comprimento: 20, largura: 2 },
    },
  ],
  [CINZAS]: [
    {
      nome: "Manto",
      descricao: "Cobre a área de cinzas.",
      custo: 32,
      recargaSeg: 11,
      trava: 12,
      perfura: 0.24,
      empate: 0.8,
      padrao: { tipo: "disco", raio: 6 },
    },
    {
      nome: "Trilha",
      descricao: "Trilha de cinzas na direção do arraste.",
      custo: 24,
      recargaSeg: 8,
      trava: 8,
      perfura: 0.2,
      empate: 0.72,
      padrao: { tipo: "linha", comprimento: 16, largura: 3 },
    },
  ],
  [AREIA]: [
    {
      nome: "Duna",
      descricao: "Barreira de areia que demora a cair.",
      custo: 28,
      recargaSeg: 11,
      trava: 40,
      perfura: 0.9,
      empate: 1,
      padrao: { tipo: "muralha", comprimento: 16, espessura: 1 },
    },
    {
      nome: "Tempestade",
      descricao: "Areia cobre a área marcada.",
      custo: 38,
      recargaSeg: 13,
      trava: 12,
      perfura: 0.2,
      empate: 0.8,
      padrao: { tipo: "disco", raio: 7 },
    },
  ],
  [METAL]: [
    {
      nome: "Blindagem",
      descricao: "Bloco de metal que segura conversão por vários segundos.",
      custo: 34,
      recargaSeg: 12,
      trava: 48,
      perfura: 0.55,
      empate: 0.85,
      padrao: { tipo: "disco", raio: 4.4 },
    },
    {
      nome: "Lança",
      descricao: "Estaca reta de metal.",
      custo: 26,
      recargaSeg: 9,
      trava: 14,
      perfura: 0.24,
      empate: 0.7,
      padrao: { tipo: "linha", comprimento: 18, largura: 1 },
    },
  ],
};

function pushCell(out: number[], seen: Uint8Array, w: number, h: number, x: number, y: number): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
  const i = iy * w + ix;
  if (seen[i]) return;
  seen[i] = 1;
  out.push(i);
}

export function skillCells(
  skill: SkillDef,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  w: number,
  h: number,
): number[] {
  const out: number[] = [];
  const seen = new Uint8Array(w * h);
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const pattern = skill.padrao;

  if (pattern.tipo === "disco") {
    const radius = pattern.raio;
    const r2 = radius * radius;
    const ri = Math.ceil(radius);
    for (let y = cy - ri; y <= cy + ri; y++) {
      for (let x = cx - ri; x <= cx + ri; x++) {
        const ddx = x - cx;
        const ddy = y - cy;
        if (ddx * ddx + ddy * ddy <= r2) pushCell(out, seen, w, h, x, y);
      }
    }
    return out;
  }

  if (pattern.tipo === "linha") {
    const half = Math.floor(pattern.largura / 2);
    for (let i = -2; i <= pattern.comprimento; i++) {
      for (let j = -half; j <= half; j++) {
        pushCell(out, seen, w, h, cx + ux * i + px * j, cy + uy * i + py * j);
      }
    }
    return out;
  }

  const half = Math.floor(pattern.comprimento / 2);
  for (let j = -half; j <= half; j++) {
    for (let t = -pattern.espessura; t <= pattern.espessura; t++) {
      pushCell(out, seen, w, h, cx + px * j + ux * t, cy + py * j + uy * t);
    }
  }
  return out;
}

export function diskCells(cx: number, cy: number, radius: number, w: number, h: number): number[] {
  const out: number[] = [];
  const r2 = radius * radius;
  const ri = Math.ceil(radius);
  for (let y = cy - ri; y <= cy + ri; y++) {
    if (y < 0 || y >= h) continue;
    for (let x = cx - ri; x <= cx + ri; x++) {
      if (x < 0 || x >= w) continue;
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) out.push(y * w + x);
    }
  }
  return out;
}
