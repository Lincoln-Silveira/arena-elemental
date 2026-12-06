import type { PartidaConfig } from "./types";
import { ENERGY_MAX, GRID, TICKS_PER_SECOND } from "../sim/constants";
import { dailySetup } from "../sim/daily";
import {
  CORE_IDS,
  LAVA,
  VISUAL,
  isMaterialId,
  type MaterialId,
} from "../sim/materials";
import { centroid } from "../sim/query";
import { randomSeed } from "../sim/rng";
import { SKILLS } from "../sim/skills";
import {
  createMatch,
  createPosterMatch,
  territories,
  trySkill,
  trySurge,
} from "../sim/simulation";
import type { ActionFail, Match } from "../sim/types";
import { applyOutcome, type Outcome } from "../game/economy";
import { buildFactions, shuffleCore } from "../game/roster";
import { challengeText, formatInt, formatTime, matchText } from "../game/texto";
import type { ArenaScene } from "../render/ArenaScene";
import {
  playCapture,
  playClick,
  playEliminate,
  playReaction,
  playError,
  playLose,
  playShrink,
  playSkill,
  playCountdown,
  playSurge,
  playWin,
  setMuted,
  unlockAudio,
} from "../services/audio";
import { vibrate } from "../services/haptics";
import { musicaCena, musicaTensao } from "../services/musica";
import { setFlow } from "../sim/simulation";
import { reactionById } from "../sim/reactions";
import { registrarDescobertas, multiplicadorDe, multiplicadorDupla, concederBonusDiario, desbloquear, SKINS, COSMETICOS, comprarItem } from "../game/economy";
import { pagamentos } from "../monetization/pagamentos";
import { dataBrasilia } from "../sim/rng";
import { monetizacao } from "../services/monetizacao";
import { loadSave, writeSave, type SaveData } from "../services/save";
import { shareText } from "../services/share";
import {
  battleHtml,
  betHtml,
  codexHtml,
  dailyHtml,
  ajudaHtml,
  lojaHtml,
  menuHtml,
  reacoesHtml,
  resultHtml,
  selectHtml,
  type ResultView,
} from "../ui/html";

const SPEEDS = [1, 2, 3] as const;

function tom(id: MaterialId): number {
  const tabela: Partial<Record<MaterialId, number>> = {
    2: 150, 3: 340, 4: 620, 5: 210, 6: 260, 7: 110, 8: 90, 9: 880,
    10: 70, 11: 700, 12: 160, 13: 540, 14: 480, 15: 120,
  };
  return tabela[id] ?? 220;
}

const FAIL_TEXT: Record<ActionFail, string> = {
  energia: "Sem energia",
  longe: "Muito longe do seu território",
  morta: "Isso já é zona morta",
  recarga: "Habilidade recarregando",
  invalido: "Não deu para usar agora",
};

type Tela = "menu" | "escolha" | "materiais" | "aposta" | "diario" | "partida" | "resultado";

function tips(nome: string): string[] {
  return [
    `Você é ${nome}. O território começa embaixo, à esquerda. Ocupe o vazio e converta quem você vence.`,
    "Arraste para apontar a corrente. Um toque curto solta o surto e gasta energia.",
    "A arena encolhe quatro vezes. As teclas 1 e 2 — ou os botões grandes — soltam habilidades. Quem tiver mais território no fim, vence.",
  ];
}

export class App {
  private save: SaveData;
  private tela: Tela = "menu";
  private match: Match | null = null;
  private config: PartidaConfig | null = null;
  private paused = false;
  private tutorialOn = false;
  private tutorialStep = 0;
  private armed: 0 | 1 | null = null;
  private hover: { x: number; y: number } | null = null;
  private speed: (typeof SPEEDS)[number] = 1;
  private resultadoAplicado = false;
  private shareText = "";
  private apostaMaterial: MaterialId = LAVA;
  private apostaDupla: MaterialId | null = null;
  private apostaValor = 10;
  private arraste: { x: number; y: number; cx: number; cy: number } | null = null;
  private toastTimer = 0;
  private shrinkTimer = 0;
  private countTimer = 0;
  private counting = false;
  private observer: ResizeObserver;

  constructor(private readonly scene: ArenaScene) {
    this.save = loadSave();
    setMuted(this.save.muted);
    this.observer = new ResizeObserver(() => this.syncSlot());
  }

  start(): void {
    this.scene.onSteps = (events) => this.onSteps(events);
    window.addEventListener("pointerup", this.onPointerUp);
    document.getElementById("ui")?.addEventListener("click", this.onClick);
    window.addEventListener("pointerdown", this.onPointerDown, { passive: false });
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("keydown", this.onKey);
    window.addEventListener("resize", this.syncSlot);
    document.getElementById("telas")?.addEventListener("scroll", this.syncSlot, true);
    const host = document.getElementById("telas");
    if (host) this.observer.observe(host);
    this.abrirMenu();
  }

  private onClick = (ev: Event): void => {
    const raw = ev.target;
    if (!(raw instanceof Element)) return;
    const alvo = raw.closest<HTMLElement>("[data-acao]");
    if (!alvo) return;
    const acao = alvo.dataset.acao ?? "";
    unlockAudio();
    if (acao !== "hab") playClick();
    this.dispatch(acao, alvo);
  };

  private dispatch(acao: string, alvo: HTMLElement): void {
    switch (acao) {
      case "jogar":
        this.abrirEscolha();
        break;
      case "aposta":
        this.abrirAposta();
        break;
      case "diario":
        this.abrirDiario();
        break;
      case "materiais":
        this.abrirMateriais();
        break;
      case "reacoes":
        this.abrirReacoes();
        break;
      case "loja":
        this.abrirLoja();
        break;
      case "ajuda":
        this.abrirAjuda();
        break;
      case "pacote":
        void this.comprarPacote(alvo.dataset.id ?? "");
        break;
      case "skin":
        this.comprarSkin(alvo.dataset.id ?? "");
        break;
      case "cosmetico":
        this.comprarCosmetico(alvo.dataset.id ?? "");
        break;
      case "menu":
        this.abrirMenu();
        break;
      case "escolher":
        this.escolher(Number(alvo.dataset.id));
        break;
      case "desbloquear":
        this.comprar(Number(alvo.dataset.id));
        break;
      case "aposta-mat":
        if (isMaterialId(Number(alvo.dataset.id))) this.escolherAposta(Number(alvo.dataset.id) as MaterialId);
        break;
      case "aposta-valor":
        this.definirAposta(alvo.dataset.valor ?? "10");
        this.abrirAposta();
        break;
      case "aposta-ir":
        this.iniciarAposta();
        break;
      case "diario-ir":
        this.iniciarDiario();
        break;
      case "pausar":
        this.setPaused(true);
        break;
      case "continuar":
        this.setPaused(false);
        break;
      case "reiniciar":
        this.reiniciar();
        break;
      case "velocidade":
        this.cycleSpeed(0);
        break;
      case "som":
        this.toggleSound();
        break;
      case "hab":
        this.onHotkey(alvo.dataset.i === "1" ? 1 : 0, true);
        break;
      case "dica-ok":
        this.advanceTip();
        break;
      case "de-novo":
        this.deNovo();
        break;
      case "compartilhar":
        void this.compartilhar();
        break;
      default:
        break;
    }
  }

  private onKey = (ev: KeyboardEvent): void => {
    if (ev.repeat) return;
    if (ev.key === "Escape") {
      if (this.tela === "partida" && !this.tutorialOn) this.setPaused(!this.paused);
      return;
    }
    if (this.tela === "menu" && ev.key === "Enter") {
      this.abrirEscolha();
      return;
    }
    if (this.tela !== "partida" || this.paused || this.tutorialOn || this.counting) return;
    if (ev.key === "1") this.onHotkey(0, false);
    if (ev.key === "2") this.onHotkey(1, false);
    if (ev.key === "+" || ev.key === "=") this.cycleSpeed(1);
    if (ev.key === "-" || ev.key === "_") this.cycleSpeed(-1);
  };

  private onPointerDown = (ev: PointerEvent): void => {
    unlockAudio();
    musicaCena(this.tela === "partida" ? "partida" : "menu");
    if (this.tela !== "partida" || this.paused || this.tutorialOn || this.counting) return;
    if (!this.match || this.config?.player == null) return;
    if (ev.target instanceof Element && ev.target.closest("button, a, .overlay")) return;
    const cell = this.cellFromEvent(ev);
    if (!cell) return;
    ev.preventDefault();
    this.arraste = { x: ev.clientX, y: ev.clientY, cx: cell.x, cy: cell.y };
    this.hover = cell;
    this.scene.setHover(cell, VISUAL[this.config.player].cor);
  };

  private onPointerUp = (ev: PointerEvent): void => {
    if (!this.arraste || this.tela !== "partida" || !this.match || this.config?.player == null) {
      this.arraste = null;
      return;
    }
    const start = this.arraste;
    this.arraste = null;
    const dx = ev.clientX - start.x;
    const dy = ev.clientY - start.y;
    const player = this.config.player;
    if (Math.hypot(dx, dy) > 22) {
      setFlow(this.match, player, dx, dy);
      this.scene.setAim({ x: start.cx, y: start.cy, dx, dy, color: VISUAL[player].cor });
      this.toast("Corrente apontada");
      return;
    }
    const cell = this.cellFromEvent(ev) ?? { x: start.cx, y: start.cy };
    if (this.armed !== null) {
      const index = this.armed;
      this.armed = null;
      this.castSkill(index, cell.x, cell.y);
      this.paintAim();
      this.updateHud();
      return;
    }
    this.castSurge(cell.x, cell.y);
  };

  private onPointerMove = (ev: PointerEvent): void => {
    if (this.tela !== "partida" || this.config?.player == null) {
      if (this.hover) {
        this.hover = null;
        this.scene.setHover(null, 0xffffff);
      }
      return;
    }
    const cell = this.cellFromEvent(ev);
    this.hover = cell;
    this.scene.setHover(cell, VISUAL[this.config.player].cor);
  };

  private cellFromEvent(ev: PointerEvent): { x: number; y: number } | null {
    const slot = document.querySelector<HTMLElement>(".tela.ativa .arena-slot");
    if (!slot) return null;
    const rect = slot.getBoundingClientRect();
    if (rect.width <= 0) return null;
    if (ev.clientX < rect.left || ev.clientX >= rect.right || ev.clientY < rect.top || ev.clientY >= rect.bottom) {
      return null;
    }
    return {
      x: Math.min(GRID - 1, Math.floor(((ev.clientX - rect.left) / rect.width) * GRID)),
      y: Math.min(GRID - 1, Math.floor(((ev.clientY - rect.top) / rect.height) * GRID)),
    };
  }

  private mount(html: string): void {
    const host = document.getElementById("telas");
    if (host) host.innerHTML = html;
    this.syncSlot();
    window.requestAnimationFrame(() => this.syncSlot());
  }

  private syncSlot = (): void => {
    if (this.tela === "resultado") {
      this.scene.setVisible(false);
      return;
    }
    this.scene.setVisible(true);
    const col = document.querySelector<HTMLElement>(".tela.ativa .arena-col");
    const slot = document.querySelector<HTMLElement>(".tela.ativa .arena-slot");
    if (!col || !slot) return;
    const rect = col.getBoundingClientRect();
    const selo = col.querySelector<HTMLElement>(".selo");
    const seloH = selo ? selo.offsetHeight + 14 : 0;
    const size = Math.floor(Math.max(96, Math.min(rect.width - 2, rect.height - seloH)));
    if (Math.abs(slot.offsetWidth - size) > 1) {
      slot.style.width = `${size}px`;
      slot.style.height = `${size}px`;
    }
    const placed = slot.getBoundingClientRect();
    this.scene.setSlot(placed.left, placed.top, placed.width);
  };

  private abrirMenu(): void {
    this.cancelarContagem();
    this.limparHabilidadeArmada();
    this.tela = "menu";
    this.paused = false;
    this.tutorialOn = false;
    this.config = null;
    this.match = createPosterMatch(randomSeed());
    this.scene.setMatch(this.match);
    this.scene.running = true;
    this.scene.speed = 1;
    const hoje = dataBrasilia().key;
    const comBonus = concederBonusDiario(this.save, hoje);
    if (comBonus !== this.save) {
      this.save = comBonus;
      writeSave(this.save);
    }
    this.mount(menuHtml(this.save));
    this.updateRotulos(true);
    musicaCena(this.save.muted ? "off" : "menu");
  }

  private reciclarPoster(): void {
    this.match = createPosterMatch(randomSeed());
    this.scene.setMatch(this.match);
    this.scene.running = this.tela === "menu";
    this.scene.speed = 1;
    this.updateRotulos(true);
  }

  private posterDominado(): boolean {
    if (!this.match || this.match.living <= 0 || this.match.tick < 200) return false;
    let max = 0;
    for (const faction of this.match.factions) max = Math.max(max, this.match.counts[faction]);
    return max / this.match.living > 0.7;
  }

  private abrirEscolha(): void {
    this.tela = "escolha";
    this.scene.running = false;
    this.mount(selectHtml(this.save));
  }

  private abrirMateriais(): void {
    this.tela = "materiais";
    this.scene.running = false;
    this.mount(codexHtml(this.save));
  }

  private abrirAposta(): void {
    this.tela = "aposta";
    this.scene.running = false;
    if (this.apostaValor > this.save.cristais) this.apostaValor = this.save.cristais;
    if (this.apostaValor < 10 && this.save.cristais >= 10) this.apostaValor = 10;
    this.mount(betHtml(this.save, this.apostaMaterial, Math.floor(this.apostaValor), this.apostaDupla));
  }

  private escolherAposta(id: MaterialId): void {
    if (id === this.apostaMaterial) {
      this.apostaDupla = null;
    } else if (this.apostaDupla === id) {
      this.apostaDupla = null;
    } else if (id !== this.apostaMaterial) {
      this.apostaDupla = id;
    }
    if (this.apostaMaterial !== id && this.apostaDupla !== id) this.apostaMaterial = id;
    this.abrirAposta();
  }

  private abrirReacoes(): void {
    this.tela = "materiais";
    this.scene.running = false;
    this.mount(reacoesHtml(this.save.descobertas));
  }

  private abrirLoja(): void {
    this.tela = "materiais";
    this.scene.running = false;
    this.mount(lojaHtml(this.save.cristais));
  }

  private abrirAjuda(): void {
    this.tela = "materiais";
    this.scene.running = false;
    this.mount(ajudaHtml());
  }

  private async comprarPacote(id: string): Promise<void> {
    if (id !== "punhado" && id !== "bolsa" && id !== "bau" && id !== "tesouro") return;
    const resultado = await pagamentos.comprarPacote(id);
    this.toast(resultado.aviso);
  }

  private comprarSkin(id: string): void {
    const skin = SKINS.find((item) => item.id === id);
    if (!skin || this.save.skins.includes(id)) {
      this.toast("Paleta já sua ou inexistente");
      return;
    }
    const next = comprarItem(this.save, skin.custo, (atual) => ({ ...atual, skins: [...atual.skins, id] }));
    if (!next) {
      this.toast("Cristais insuficientes");
      return;
    }
    this.save = next;
    writeSave(this.save);
    this.toast(`${skin.nome} equipada`);
    this.abrirLoja();
  }

  private comprarCosmetico(id: string): void {
    const item = COSMETICOS.find((entry) => entry.id === id);
    if (!item) return;
    const next = comprarItem(this.save, item.custo, (atual) => ({ ...atual, cosmetico: id }));
    if (!next) {
      this.toast("Cristais insuficientes");
      return;
    }
    this.save = next;
    writeSave(this.save);
    this.toast(`${item.nome} na arena`);
    this.abrirLoja();
  }

  private registrarReacoes(ids: string[]): void {
    const resultado = registrarDescobertas(this.save, ids);
    this.save = resultado.save;
    if (resultado.novas.length === 0) {
      playReaction();
      return;
    }
    const premio = resultado.novas.reduce((sum, id) => sum + (reactionById(id)?.premio ?? 30), 0);
    this.save = { ...this.save, cristais: this.save.cristais + premio };
    writeSave(this.save);
    playReaction();
    vibrate([12, 20, 28]);
    this.scene.tremer(8);
    const nomes = resultado.novas.map((id) => reactionById(id)?.nome ?? id).join(", ");
    this.toast(`Reação: ${nomes} · +${premio} cristais`);
  }

  private cenaLenta(): void {
    this.scene.speed = 0.35;
    window.setTimeout(() => {
      if (this.tela === "partida" && !this.paused) this.scene.speed = this.speed;
    }, 1000);
  }

  private abrirDiario(): void {
    this.tela = "diario";
    this.scene.running = false;
    const daily = dailySetup(new Date());
    const best =
      this.save.dailyBestDate === daily.key
        ? `Seu melhor hoje: ${this.save.dailyBestPct}%.`
        : "Ainda sem recorde hoje neste aparelho.";
    this.mount(dailyHtml(daily.label, daily.player, best));
  }

  private definirAposta(raw: string): void {
    if (raw === "tudo") this.apostaValor = this.save.cristais;
    else this.apostaValor = Number(raw);
    if (!Number.isFinite(this.apostaValor)) this.apostaValor = 10;
    if (this.apostaValor > this.save.cristais) this.apostaValor = this.save.cristais;
  }

  private escolher(id: number): void {
    if (!isMaterialId(id)) return;
    if (!CORE_IDS.includes(id) && !this.save.unlocked.includes(id)) {
      this.toast("Esse material ainda está bloqueado");
      return;
    }
    const seed = randomSeed();
    this.iniciarPartida({
      mode: "jogar",
      seed,
      factions: buildFactions(id, seed, this.save.unlocked),
      player: id,
      endOnPlayerDeath: true,
      difficultyBase: 0.38,
      difficultyMax: 0.92,
    });
  }

  private comprar(id: number): void {
    if (!isMaterialId(id)) return;
    const next = desbloquear(this.save, id);
    if (!next) {
      this.toast("Ainda não dá para desbloquear");
      return;
    }
    this.save = next;
    writeSave(this.save);
    this.toast(`${VISUAL[id].nome} entrou na arena`);
    this.abrirMateriais();
  }

  private iniciarAposta(): void {
    const amount = Math.floor(this.apostaValor);
    if (amount < 10 || amount > this.save.cristais) {
      this.toast("Cristais insuficientes para apostar");
      return;
    }
    const seed = randomSeed();
    const factions = shuffleCore(seed);
    const segundo = this.apostaDupla && factions.includes(this.apostaDupla) ? this.apostaDupla : null;
    const mult = segundo ? multiplicadorDupla(this.apostaMaterial, segundo) : multiplicadorDe(this.apostaMaterial);
    this.iniciarPartida({
      mode: "aposta",
      seed,
      factions,
      player: null,
      endOnPlayerDeath: false,
      difficultyBase: 0.58,
      difficultyMax: 0.95,
      bet: { material: this.apostaMaterial, amount, segundo, multiplicador: mult },
    });
  }

  private iniciarDiario(): void {
    const daily = dailySetup(new Date());
    this.iniciarPartida({
      mode: "diario",
      seed: daily.seed,
      factions: daily.factions,
      player: daily.player,
      endOnPlayerDeath: true,
      difficultyBase: 0.4,
      difficultyMax: 0.9,
      dailyLabel: daily.label,
      dailyKey: daily.key,
    });
  }

  private iniciarPartida(config: PartidaConfig): void {
    this.cancelarContagem();
    this.limparHabilidadeArmada();
    this.config = config;
    this.resultadoAplicado = false;
    this.paused = false;
    this.tutorialOn = false;
    this.hover = null;
    this.speed = 1;
    this.shareText = "";
    this.tela = "partida";
    this.match = createMatch({
      seed: config.seed,
      factions: config.factions,
      player: config.player,
      ai: true,
      endOnPlayerDeath: config.endOnPlayerDeath,
      difficultyBase: config.difficultyBase,
      difficultyMax: config.difficultyMax,
    });
    this.scene.setMatch(this.match);
    this.scene.speed = 1;
    this.scene.running = false;
    musicaTensao(0);
    musicaCena(this.save.muted ? "off" : "partida");
    this.mount(battleHtml(config, 1));
    if (config.player) {
      const skills = SKILLS[config.player];
      const first = document.getElementById("hab-nome-0");
      const second = document.getElementById("hab-nome-1");
      if (first) first.textContent = skills[0].nome;
      if (second) second.textContent = skills[1].nome;
    }
    const showTips = config.player !== null && !this.save.tutorialSeen && config.mode !== "aposta";
    if (showTips) this.showTutorial();
    else this.comecarContagem();
    this.updateHud();
    this.updateRotulos(true);
  }

  private reiniciar(): void {
    if (!this.config) return;
    this.iniciarPartida(this.config);
  }

  private deNovo(): void {
    const config = this.config;
    if (!config) {
      this.abrirMenu();
      return;
    }
    if (config.mode === "diario") {
      this.iniciarDiario();
      return;
    }
    if (config.mode === "aposta" && config.bet) {
      if (this.save.cristais < config.bet.amount) {
        this.toast("Moedas insuficientes");
        this.apostaValor = config.bet.amount;
        this.apostaMaterial = config.bet.material;
        this.abrirAposta();
        return;
      }
      const seed = randomSeed();
      this.iniciarPartida({
        ...config,
        seed,
        factions: shuffleCore(seed),
      });
      return;
    }
    if (config.player === null) {
      this.abrirMenu();
      return;
    }
    const seed = randomSeed();
    this.iniciarPartida({
      ...config,
      seed,
      factions: buildFactions(config.player, seed, this.save.unlocked),
    });
  }

  private showTutorial(): void {
    this.tutorialOn = true;
    this.tutorialStep = 0;
    this.scene.running = false;
    this.renderTip();
    document.getElementById("tutorial")?.classList.remove("oculto");
  }

  private renderTip(): void {
    const nome = this.config?.player ? VISUAL[this.config.player].nome : "material";
    const list = tips(nome);
    const passo = document.getElementById("tutorial-passo");
    const texto = document.getElementById("tutorial-texto");
    if (passo) passo.textContent = `Dica ${this.tutorialStep + 1} de 3`;
    if (texto) texto.textContent = list[this.tutorialStep] ?? "";
  }

  private advanceTip(): void {
    this.tutorialStep += 1;
    if (this.tutorialStep >= 3) {
      this.tutorialOn = false;
      this.save = { ...this.save, tutorialSeen: true };
      writeSave(this.save);
      document.getElementById("tutorial")?.classList.add("oculto");
      this.comecarContagem();
      return;
    }
    this.renderTip();
  }

  private setPaused(value: boolean): void {
    if (this.tela !== "partida" || this.tutorialOn || this.counting) return;
    this.paused = value;
    if (value) this.limparHabilidadeArmada();
    this.scene.running = !value && !this.tutorialOn && !this.counting;
    document.getElementById("pausa")?.classList.toggle("oculto", !value);
    const som = document.getElementById("btn-som-pausa");
    if (som) som.textContent = this.save.muted ? "Som mudo" : "Som ligado";
  }

  private toggleSound(): void {
    this.save = { ...this.save, muted: !this.save.muted };
    setMuted(this.save.muted);
    writeSave(this.save);
    const label = this.save.muted ? "Som mudo" : "Som ligado";
    document.querySelectorAll<HTMLElement>('[data-acao="som"]').forEach((el) => {
      el.textContent = label;
    });
    if (!this.save.muted) unlockAudio();
    musicaCena(this.save.muted ? "off" : this.tela === "partida" ? "partida" : "menu");
  }

  private cycleSpeed(direction: -1 | 0 | 1): void {
    const index = SPEEDS.indexOf(this.speed);
    const base = index < 0 ? 0 : index;
    const next = direction === 0 ? (base + 1) % SPEEDS.length : (base + direction + SPEEDS.length) % SPEEDS.length;
    this.speed = SPEEDS[next] ?? 1;
    this.scene.speed = this.speed;
    for (const id of ["btn-vel", "btn-vel-top"]) {
      const el = document.getElementById(id);
      if (el) el.textContent = `${this.speed}×`;
    }
  }

  private onHotkey(index: 0 | 1, fromButton: boolean): void {
    if (this.tela !== "partida" || this.paused || this.tutorialOn || this.counting || !this.config?.player) return;
    if (!fromButton && this.hover) {
      this.armed = null;
      this.castSkill(index, this.hover.x, this.hover.y);
      this.paintAim();
      this.updateHud();
      return;
    }
    this.armed = this.armed === index ? null : index;
    const skill = SKILLS[this.config.player][index];
    this.toast(this.armed === null ? "Surto livre" : `Toque o alvo de ${skill.nome}`);
    this.paintAim();
  }

  private paintAim(): void {
    const hint = document.getElementById("dica-toque");
    if (hint && this.config?.player) {
      hint.textContent =
        this.armed === null ? "Toque na arena para o surto" : `Toque o alvo de ${SKILLS[this.config.player][this.armed].nome}`;
    }
    document.getElementById("hab-0")?.classList.toggle("armada", this.armed === 0);
    document.getElementById("hab-1")?.classList.toggle("armada", this.armed === 1);
  }

  private castSurge(x: number, y: number): void {
    if (!this.match || !this.config?.player) return;
    const player = this.config.player;
    const result = trySurge(this.match, player, x, y);
    if (!result.ok) {
      this.toast(FAIL_TEXT[result.motivo]);
      playError();
      return;
    }
    playSurge(tom(player));
    playCapture();
    vibrate(18);
    this.scene.burst(x, y, VISUAL[player].cor, 8);
    this.scene.repaint();
    this.updateHud();
    this.updateRotulos(true);
  }

  private castSkill(index: 0 | 1, x: number, y: number): void {
    if (!this.match || !this.config?.player) return;
    const player = this.config.player;
    const result = trySkill(this.match, player, index, x, y);
    if (!result.ok) {
      this.toast(FAIL_TEXT[result.motivo]);
      playError();
      return;
    }
    playSkill(tom(player));
    vibrate([12, 36, 22]);
    this.scene.burst(x, y, VISUAL[player].cor, index === 0 ? 14 : 11);
    this.scene.repaint();
    this.updateHud();
    this.updateRotulos(true);
  }

  private onSteps(events: { shrunk: boolean; finished: boolean; reacoes: string[]; eliminados: MaterialId[] }): void {
    if (this.tela === "menu") {
      this.updateRotulos(false);
      if (this.match && (this.match.over || this.posterDominado())) this.reciclarPoster();
      return;
    }
    if (this.tela !== "partida") return;
    this.updateHud();
    this.updateRotulos(false);
    if (events.shrunk) this.onShrink();
    if (events.reacoes.length) this.registrarReacoes(events.reacoes);
    if (events.eliminados.length) {
      playEliminate();
      vibrate(70);
      this.scene.tremer(14);
      this.cenaLenta();
      const nome = events.eliminados.map((id) => VISUAL[id].nome).join(", ");
      this.toast(`${nome} eliminado`);
    }
    if (events.finished) void this.concluir();
  }

  private onShrink(): void {
    playShrink();
    vibrate([28, 40, 70]);
    if (this.match) musicaTensao(this.match.shrinkIndex);
    const aviso = document.getElementById("aviso");
    if (aviso) aviso.textContent = "A arena encolheu";
    document.querySelector(".arena-slot")?.classList.add("tremer");
    window.clearTimeout(this.shrinkTimer);
    this.shrinkTimer = window.setTimeout(() => {
      if (aviso) aviso.textContent = "";
      document.querySelector(".arena-slot")?.classList.remove("tremer");
    }, 1100);
  }

  private updateHud(): void {
    const match = this.match;
    if (!match || this.tela !== "partida") return;
    const tempo = document.getElementById("tempo");
    if (tempo) tempo.textContent = formatTime(Math.max(0, (match.maxTicks - match.tick) / TICKS_PER_SECOND));
    const placar = document.getElementById("placar");
    if (placar) {
      const slices = territories(match);
      let leaderPct = -1;
      for (const slice of slices) leaderPct = Math.max(leaderPct, slice.pct);
      placar.innerHTML = slices
        .map((slice) => {
          const visual = VISUAL[slice.id];
          const you = this.config?.player === slice.id;
          const lead = slice.pct === leaderPct && slice.count > 0;
          return `<div class="linha-placar${you ? " voce" : ""}${lead ? " lider" : ""}">
            <i style="background:${visual.hex}"></i>
            <span class="nome">${visual.nome}${you ? " · você" : ""}</span>
            <span class="pct">${Math.round(slice.pct)}%</span>
            <span class="trilho"><span class="fill" style="width:${Math.max(0, Math.min(100, slice.pct))}%;background:${visual.hex}"></span></span>
          </div>`;
        })
        .join("");
    }
    const player = this.config?.player;
    if (!player) return;
    const energy = match.energy[player];
    const num = document.getElementById("energia-num");
    const fill = document.getElementById("energia-fill");
    if (num) num.textContent = String(Math.floor(energy));
    if (fill) fill.style.width = `${Math.max(0, Math.min(100, (energy / ENERGY_MAX) * 100))}%`;
    for (const index of [0, 1] as const) {
      const skill = SKILLS[player][index];
      const cd = match.cooldowns[player][index];
      const seconds = cd > 0 ? Math.ceil(cd / TICKS_PER_SECOND) : 0;
      const label = document.getElementById(`cd-${index}`);
      if (label) label.textContent = seconds > 0 ? `${seconds}s` : "";
      const button = document.getElementById(`hab-${index}`);
      if (button instanceof HTMLButtonElement) {
        button.disabled = seconds > 0 || energy < skill.custo;
      }
    }
  }

  private updateRotulos(force: boolean): void {
    const host = document.querySelector(".tela.ativa .rotulos");
    if (!host || !this.match) return;
    if (!force && this.match.tick % 8 !== 0 && host.childElementCount > 0) return;
    const parts: string[] = [];
    for (const id of this.match.factions) {
      if (this.match.counts[id] < 8) continue;
      const center = centroid(this.match.grid, this.match.width, this.match.height, id);
      if (center.n <= 0) continue;
      const yours = this.config?.player === id;
      parts.push(
        `<span class="pilula${yours ? " sua" : ""}" style="left:${((center.x / this.match.width) * 100).toFixed(2)}%;top:${((center.y / this.match.height) * 100).toFixed(2)}%;border-color:${VISUAL[id].hex}">${VISUAL[id].nome}</span>`,
      );
    }
    host.innerHTML = parts.join("");
  }

  private async concluir(): Promise<void> {
    if (this.resultadoAplicado || !this.match || !this.config) return;
    this.resultadoAplicado = true;
    this.cancelarContagem();
    this.limparHabilidadeArmada();
    this.scene.running = false;
    const match = this.match;
    const config = this.config;
    let doubleCoins = false;
    try {
      doubleCoins = (await monetizacao.anuncioRecompensado()).recompensaDobrada;
    } catch {
      doubleCoins = false;
    }
    const slices = territories(match);
    const player = config.player;
    const playerPct = player ? (slices.find((slice) => slice.id === player)?.pct ?? 0) : 0;
    const betPct = config.bet ? (slices.find((slice) => slice.id === config.bet?.material)?.pct ?? 0) : 0;
    const won = player !== null && !match.tie && match.winner === player;
    const betWon =
      config.bet !== undefined &&
      !match.tie &&
      match.winner !== null &&
      (match.winner === config.bet.material || match.winner === config.bet.segundo);
    const outcome: Outcome = {
      mode: config.mode,
      won: config.mode === "aposta" ? betWon : won,
      tie: match.tie,
      playerPct: config.mode === "aposta" ? betPct : playerPct,
      eliminated: match.reason === "eliminado",
      betAmount: config.bet?.amount,
      betWon,
      multiplicador: config.bet?.multiplicador,
      dateKey: config.dailyKey,
      doubleCoins,
    };
    const economy = applyOutcome(this.save, outcome);
    this.save = economy.save;
    writeSave(this.save);
    if ((config.mode === "aposta" && betWon) || (config.mode !== "aposta" && won)) {
      playWin();
      vibrate([18, 30, 18, 30, 70]);
    } else if (!match.tie) {
      playLose();
      vibrate(80);
    }

    const view = this.buildResult(match, config, economy.coinsDelta, economy.record, playerPct, won, betWon);
    this.shareText = view.share;
    this.tela = "resultado";
    this.mount(resultHtml(view.view));
  }

  private buildResult(
    match: Match,
    config: PartidaConfig,
    delta: number,
    record: boolean,
    playerPct: number,
    won: boolean,
    betWon: boolean,
  ): { view: ResultView; share: string } {
    const slices = [...territories(match)].sort((a, b) => b.pct - a.pct);
    const rows = slices.map((slice) => {
      let marca = "";
      if (config.player === slice.id) marca = " · você";
      else if (config.mode === "aposta" && config.bet?.material === slice.id) marca = " · aposta";
      return { nome: VISUAL[slice.id].nome, pct: slice.pct, hex: VISUAL[slice.id].hex, marca };
    });
    const tie = match.tie || match.winner === null;
    const title = tie || !match.winner ? "EMPATE" : `VENCEDOR: ${VISUAL[match.winner].nome.toUpperCase()}`;
    const color = match.winner ? VISUAL[match.winner].hex : "#f5c518";
    let summary = "O território terminou empatado.";
    if (config.mode === "aposta" && config.bet) {
      const nome = VISUAL[config.bet.material].nome;
      if (tie) summary = "Empate. A aposta foi devolvida.";
      else if (betWon) summary = `Acertou. A aposta em ${nome} pagou 2×.`;
      else summary = `A aposta em ${nome} não saiu.`;
    } else if (!tie && won) summary = `Você dominou ${Math.round(playerPct)}% da arena.`;
    else if (match.reason === "eliminado") summary = `Você foi eliminado. Seu material ficou com ${Math.round(playerPct)}%.`;
    else if (!tie) summary = `Você ficou com ${Math.round(playerPct)}% da arena.`;

    const coins =
      delta > 0 ? `+${formatInt(delta)} cristais` : delta < 0 ? `−${formatInt(Math.abs(delta))} cristais` : "Cristais intactos";
    const extraParts = [`Sequência: ${this.save.streak}`];
    if (record) extraParts.push(`Novo recorde: ${this.save.bestPct}%`);
    if (config.mode === "diario" && config.dailyKey && this.save.dailyBestDate === config.dailyKey) {
      extraParts.push(`Melhor de hoje: ${this.save.dailyBestPct}%`);
    }
    const kicker = config.mode === "diario" ? `Desafio ${config.dailyLabel ?? ""}` : config.mode === "aposta" ? "Aposta" : "Partida";
    const primary = config.mode === "aposta" ? "Apostar de novo" : "Jogar de novo";
    const material = config.mode === "aposta" ? config.bet?.material : config.player;
    const pct = config.mode === "aposta" ? (slices.find((slice) => slice.id === material)?.pct ?? 0) : playerPct;
    const share =
      material && config.mode === "diario"
        ? challengeText(config.dailyLabel ?? "", material, pct, won)
        : material
          ? matchText(material, pct, config.mode === "aposta" ? betWon : won)
          : "Arena Elemental";
    return {
      share,
      view: { kicker, title, color, summary, rows, coins, extra: extraParts.join(" · "), primary, share: true },
    };
  }

  private async compartilhar(): Promise<void> {
    if (!this.shareText) return;
    try {
      const result = await shareText(this.shareText);
      if (result === "cancelado") return;
      if (result === "compartilhado") this.toast("Compartilhado");
      else if (result === "copiado") this.toast("Texto copiado");
      else this.toast(this.shareText);
    } catch {
      this.toast(this.shareText);
    }
  }

  private toast(text: string): void {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = text;
    el.classList.add("visivel");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => el.classList.remove("visivel"), 1700);
  }

  /** Some o aviso e desarma a habilidade. O toast vive fora da tela e, se ficar, cobre o resultado. */
  private limparHabilidadeArmada(): void {
    this.armed = null;
    const hint = document.getElementById("dica-toque");
    if (hint) hint.textContent = "Toque na arena para o surto";
    document.getElementById("hab-0")?.classList.remove("armada");
    document.getElementById("hab-1")?.classList.remove("armada");
    window.clearTimeout(this.toastTimer);
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.classList.remove("visivel");
    toast.textContent = "";
  }

  private cancelarContagem(): void {
    this.counting = false;
    window.clearTimeout(this.countTimer);
    document.getElementById("contagem")?.classList.add("oculto");
  }

  private comecarContagem(): void {
    this.cancelarContagem();
    this.counting = true;
    this.scene.running = false;
    const overlay = document.getElementById("contagem");
    const numero = document.getElementById("contagem-numero");
    overlay?.classList.remove("oculto");
    const passos = ["3", "2", "1", "VAI"];
    let indice = 0;
    const passo = () => {
      if (this.tela !== "partida") return;
      if (numero) {
        numero.textContent = passos[indice] ?? "";
        numero.classList.remove("pulsa");
        void numero.offsetWidth;
        numero.classList.add("pulsa");
      }
      playCountdown(indice);
      vibrate(indice === 3 ? [16, 24, 36] : 12);
      indice += 1;
      if (indice < passos.length) {
        this.countTimer = window.setTimeout(passo, 680);
        return;
      }
      this.countTimer = window.setTimeout(() => {
        overlay?.classList.add("oculto");
        this.counting = false;
        if (this.tela === "partida" && !this.paused && !this.tutorialOn) this.scene.running = true;
      }, 420);
    };
    passo();
  }
}
