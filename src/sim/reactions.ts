import {
  ACIDO, AGUA, AREIA, CINZAS, FERRUGEM, GELO, LAVA, METAL, NEVE, OBSIDIANA, PLANTA, RAIO, VAPOR, VIDRO,
  type MaterialId,
} from "./materials";

export interface ReactionDef {
  id: string;
  a: MaterialId;
  b: MaterialId;
  produto: MaterialId;
  nome: string;
  frase: string;
  chance: number;
  /** Cristais na primeira vez que a reação aparece. */
  premio: number;
}

export const REACTIONS: readonly ReactionDef[] = [
  {
    id: "obsidiana",
    a: LAVA,
    b: AGUA,
    produto: OBSIDIANA,
    nome: "Obsidiana",
    frase: "Lava e água esfriam juntas e viram uma barreira que quase não anda.",
    chance: 0.62,
    premio: 40,
  },
  {
    id: "neve",
    a: AGUA,
    b: GELO,
    produto: NEVE,
    nome: "Neve",
    frase: "A água congela em neve e abafa a margem.",
    chance: 0.55,
    premio: 30,
  },
  {
    id: "ferrugem",
    a: ACIDO,
    b: METAL,
    produto: FERRUGEM,
    nome: "Ferrugem",
    frase: "O ácido morde o metal e a ferrugem continua comendo.",
    chance: 0.58,
    premio: 35,
  },
  {
    id: "vidro",
    a: LAVA,
    b: AREIA,
    produto: VIDRO,
    nome: "Vidro",
    frase: "A areia vira vidro. O raio estilhaça esse muro.",
    chance: 0.5,
    premio: 30,
  },
  {
    id: "vapor",
    a: RAIO,
    b: AGUA,
    produto: VAPOR,
    nome: "Vapor",
    frase: "O raio ferve a água numa nuvem elétrica que corre.",
    chance: 0.6,
    premio: 35,
  },
  {
    id: "cinzas",
    a: PLANTA,
    b: LAVA,
    produto: CINZAS,
    nome: "Cinzas",
    frase: "A planta queima e as cinzas sufocam lava e broto.",
    chance: 0.56,
    premio: 30,
  },
];

const byPair = new Map<string, ReactionDef>();
for (const reaction of REACTIONS) {
  byPair.set(key(reaction.a, reaction.b), reaction);
}

function key(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

export function reactionBetween(a: MaterialId, b: MaterialId): ReactionDef | null {
  if (a === b) return null;
  return byPair.get(key(a, b)) ?? null;
}

export function reactionById(id: string): ReactionDef | undefined {
  return REACTIONS.find((reaction) => reaction.id === id);
}
