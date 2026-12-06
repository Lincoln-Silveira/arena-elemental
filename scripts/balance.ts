import { ACIDO, AGUA, GELO, LAVA, VISUAL } from "../src/sim/materials";
import { createMatch, stepMatch, territories } from "../src/sim/simulation";

const factions = [LAVA, AGUA, GELO, ACIDO];
const wins: Record<string, number> = {};
const t0 = performance.now();
for (let seed = 1; seed <= 16; seed++) {
  const match = createMatch({
    seed,
    factions,
    player: null,
    ai: true,
    endOnPlayerDeath: false,
    difficultyBase: 0.55,
    difficultyMax: 0.95,
  });
  const t1 = performance.now();
  while (!match.over) stepMatch(match);
  const id = match.tie || !match.winner ? "empate" : VISUAL[match.winner].nome;
  wins[id] = (wins[id] ?? 0) + 1;
  const parts = territories(match)
    .map((slice) => `${VISUAL[slice.id].nome} ${Math.round(slice.pct)}%`)
    .join(", ");
  console.log(seed, id, parts, "tick", match.tick, match.reason, `${Math.round(performance.now() - t1)}ms`);
}
console.log("total", `${Math.round(performance.now() - t0)}ms`, wins);
