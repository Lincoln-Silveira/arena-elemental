import { VISUAL, type MaterialId } from "../sim/materials";
import { relation } from "../sim/rules";

export function joinNames(ids: readonly MaterialId[]): string {
  return ids.map((id) => VISUAL[id].nome).join(", ");
}

export function relationLine(id: MaterialId, universe: readonly MaterialId[]): string {
  const wins: string[] = [];
  const losses: string[] = [];
  const ties: string[] = [];
  for (const other of universe) {
    if (other === id) continue;
    const rel = relation(id, other);
    const name = VISUAL[other].nome;
    if (rel === "vence") wins.push(name);
    else if (rel === "perde") losses.push(name);
    else ties.push(name);
  }
  return `Vence ${wins.join(", ")} · Perde para ${losses.join(", ")} · Empata com ${ties.join(", ")}`;
}

export function challengeText(label: string, material: MaterialId, pct: number, won: boolean): string {
  const visual = VISUAL[material];
  const rounded = Math.round(pct);
  if (won) {
    return `Arena Elemental – Desafio ${label}: venci com ${rounded}% de ${visual.nome} ${visual.emoji}`;
  }
  return `Arena Elemental – Desafio ${label}: fiquei com ${rounded}% de ${visual.nome} ${visual.emoji}`;
}

export function matchText(material: MaterialId, pct: number, won: boolean): string {
  const visual = VISUAL[material];
  const rounded = Math.round(pct);
  if (won) return `Arena Elemental: venci com ${rounded}% de ${visual.nome} ${visual.emoji}`;
  return `Arena Elemental: fiquei com ${rounded}% de ${visual.nome} ${visual.emoji}`;
}

export function formatTime(seconds: number): string {
  const total = Math.max(0, Math.ceil(seconds - 1e-6));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

export function formatInt(value: number): string {
  return Math.floor(value).toLocaleString("pt-BR");
}
