import { describe, expect, it } from "vitest";
import { AGUA, BASE_IDS, LAVA, MATERIAL_IDS, OBSIDIANA, type MaterialId } from "../src/sim/materials";
import { reactionBetween } from "../src/sim/reactions";
import { advantage, relation, relationsOf } from "../src/sim/rules";

describe("regras de interação", () => {
  it("é antissimétrica e ninguém vence a si mesmo", () => {
    for (const a of MATERIAL_IDS) {
      expect(advantage(a, a)).toBe(0);
      for (const b of MATERIAL_IDS) {
        expect(advantage(a, b) + advantage(b, a)).toBe(0);
      }
    }
  });

  it("cada material base vence alguém e perde para alguém", () => {
    for (const id of BASE_IDS) {
      const rel = relationsOf(id, BASE_IDS);
      expect(rel.vence.length).toBeGreaterThan(0);
      expect(rel.perde.length).toBeGreaterThan(0);
    }
  });

  it("fecha o ciclo água, lava, gelo e ácido", () => {
    expect(relation(3, 2)).toBe("vence");
    expect(relation(2, 4)).toBe("vence");
    expect(relation(4, 5)).toBe("vence");
    expect(relation(5, 3)).toBe("vence");
    expect(relation(2, 5)).toBe("empata");
    expect(relation(3, 4)).toBe("empata");
  });

  it("lava com água vira obsidiana", () => {
    const reacao = reactionBetween(LAVA, AGUA);
    expect(reacao?.produto).toBe(OBSIDIANA);
    expect(reactionBetween(AGUA, LAVA)?.id).toBe("obsidiana");
  });

  it("dá a cada extra vitórias e derrotas", () => {
    for (const id of [6, 7, 8, 9] as MaterialId[]) {
      const rel = relationsOf(id);
      expect(rel.vence.length).toBeGreaterThan(0);
      expect(rel.perde.length).toBeGreaterThan(0);
    }
  });
});
