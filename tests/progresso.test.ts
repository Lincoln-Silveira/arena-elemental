import { describe, expect, it } from "vitest";
import { LAVA, OBSIDIANA } from "../src/sim/materials";
import { dailySetup } from "../src/sim/daily";
import { dataBrasilia } from "../src/sim/rng";
import { applyOutcome, desbloquear } from "../src/game/economy";
import { challengeText } from "../src/game/texto";
import { defaultSave, loadSave, writeSave, type KeyValueStore, type SaveData } from "../src/services/save";
import { monetizacao } from "../src/services/monetizacao";

describe("desafio, economia e salvamento", () => {
  it("fixa o desafio pela data de Brasília", () => {
    const cedo = new Date(Date.UTC(2026, 10, 15, 2, 30));
    const tarde = new Date(Date.UTC(2026, 10, 15, 15, 0));
    expect(dataBrasilia(cedo).label).toBe("14/11");
    expect(dataBrasilia(tarde).label).toBe("15/11");
    const a = dailySetup(tarde);
    const b = dailySetup(new Date(Date.UTC(2026, 10, 15, 18, 0)));
    expect(a).toEqual(b);
    expect(a.factions).toHaveLength(4);
    expect(a.factions[2]).toBe(a.player);
    expect(dailySetup(new Date(Date.UTC(2026, 10, 16, 15, 0))).seed).not.toBe(a.seed);
  });

  it("formata o texto de compartilhar do desafio", () => {
    expect(challengeText("15/11", LAVA, 62, true)).toBe(
      "Arena Elemental – Desafio 15/11: venci com 62% de Lava 🔥",
    );
    expect(challengeText("15/11", LAVA, 18.2, false)).toBe(
      "Arena Elemental – Desafio 15/11: fiquei com 18% de Lava 🔥",
    );
  });

  it("paga vitória, zera sequência na derrota e desbloqueia uma vez", () => {
    const save = defaultSave();
    const win = applyOutcome(save, {
      mode: "jogar",
      won: true,
      tie: false,
      playerPct: 50,
      eliminated: false,
    });
    expect(win.coinsDelta).toBeGreaterThan(0);
    expect(win.save.streak).toBe(1);
    expect(win.save.cristais).toBeGreaterThanOrEqual(60);
    const pronto = { ...win.save, descobertas: ["obsidiana"], cristais: 200 };
    const unlocked = desbloquear(pronto, OBSIDIANA);
    expect(unlocked?.unlocked).toContain(OBSIDIANA);
    expect(desbloquear(unlocked ?? pronto, OBSIDIANA)).toBeNull();
    expect(win.record).toBe(true);
    expect(win.save.bestPct).toBe(50);
    const zero = applyOutcome(defaultSave(), {
      mode: "jogar",
      won: false,
      tie: false,
      playerPct: 0.4,
      eliminated: true,
    });
    expect(zero.record).toBe(false);
    expect(zero.save.bestPct).toBe(0);
    const loss = applyOutcome(win.save, {
      mode: "jogar",
      won: false,
      tie: false,
      playerPct: 10,
      eliminated: true,
    });
    expect(loss.save.streak).toBe(0);
  });

  it("dobra a aposta certa e devolve o empate", () => {
    const save = { ...defaultSave(), cristais: 100 };
    const hit = applyOutcome(save, {
      mode: "aposta",
      won: true,
      tie: false,
      playerPct: 40,
      eliminated: false,
      betAmount: 25,
      betWon: true,
    });
    expect(hit.coinsDelta).toBe(25);
    const tie = applyOutcome(save, {
      mode: "aposta",
      won: false,
      tie: true,
      playerPct: 25,
      eliminated: false,
      betAmount: 25,
      betWon: false,
    });
    expect(tie.coinsDelta).toBe(0);
    const miss = applyOutcome(save, {
      mode: "aposta",
      won: false,
      tie: false,
      playerPct: 10,
      eliminated: false,
      betAmount: 25,
      betWon: false,
    });
    expect(miss.save.cristais).toBe(75);
  });

  it("não deixa o anúncio da v1 dobrar moedas", async () => {
    const reward = await monetizacao.anuncioRecompensado();
    expect(reward.recompensaDobrada).toBe(false);
    const save = applyOutcome(defaultSave(), {
      mode: "jogar",
      won: true,
      tie: false,
      playerPct: 40,
      eliminated: false,
      doubleCoins: reward.recompensaDobrada,
    });
    const doubled = applyOutcome(defaultSave(), {
      mode: "jogar",
      won: true,
      tie: false,
      playerPct: 40,
      eliminated: false,
      doubleCoins: true,
    });
    expect(doubled.coinsDelta).toBe(save.coinsDelta * 2);
  });

  it("grava e relê o save sem aceitar lixo", () => {
    const memory = new Map<string, string>();
    const store: KeyValueStore = {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => {
        memory.set(key, value);
      },
    };
    const save: SaveData = { ...defaultSave(), cristais: 80, unlocked: [OBSIDIANA], tutorialSeen: true };
    writeSave(save, store);
    expect(loadSave(store).cristais).toBe(80);
    expect(loadSave(store).unlocked).toEqual([OBSIDIANA]);
    memory.set("arena-elemental-v1", "{não é json");
    expect(loadSave(store).cristais).toBe(defaultSave().cristais);
  });
});
