import type { PartidaConfig } from "../app/types";
import { formatInt, relationLine } from "../game/texto";
import { BASE_IDS, DERIVED_IDS, VISUAL, type MaterialId } from "../sim/materials";
import { REACTIONS } from "../sim/reactions";
import { CUSTO_DERIVADO, SKINS, COSMETICOS, multiplicadorDe } from "../game/economy";
import { PACOTES } from "../monetization/tipos";
import { SKILLS } from "../sim/skills";
import type { SaveData } from "../services/save";
import { swatchUrl } from "../render/swatch";

function slotHtml(): string {
  return `<div class="arena-slot">
    <div class="rotulos"></div>
    <i class="canto tl"></i><i class="canto tr"></i><i class="canto bl"></i><i class="canto br"></i>
    <p class="aviso" id="aviso"></p>
  </div>`;
}

function btn(acao: string, rotulo: string, classe = "", extra = ""): string {
  return `<button type="button" class="btn ${classe}" data-acao="${acao}" ${extra}>${rotulo}</button>`;
}

export function menuHtml(save: SaveData): string {
  return `<section class="tela menu ativa" data-tela="menu">
    <div class="menu-texto">
      <p class="ep">Arena Elemental · Ep. 01</p>
      <h1>Quatro<br>materiais.</h1>
      <p class="sub">Uma única arena.</p>
      <div class="menu-acoes">
        ${btn("jogar", "Jogar", "ouro")}
        <div class="linha">
          ${btn("aposta", "Aposta")}
          ${btn("diario", "Desafio diário")}
        </div>
        ${btn("materiais", "Materiais")}
        <div class="linha">
          ${btn("reacoes", "Reações")}
          ${btn("loja", "Loja")}
          ${btn("ajuda", "Ajuda")}
        </div>
      </div>
      <footer class="rodape">
        <span>${formatInt(save.cristais)} cristais</span>
        <span>sequência ${save.streak}</span>
        <span>recorde ${save.bestPct}%</span>
        ${btn("som", save.muted ? "Som mudo" : "Som ligado", "fino")}
      </footer>
    </div>
    <div class="arena-col">
      ${slotHtml()}
      <p class="selo">E ela vai encolher</p>
    </div>
  </section>`;
}

function card(id: MaterialId, universe: readonly MaterialId[], extra = "", acao = "escolher"): string {
  const visual = VISUAL[id];
  return `<button type="button" class="carta" data-acao="${acao}" data-id="${id}" ${extra}>
    <img class="amostra" alt="" src="${swatchUrl(id)}" />
    <span>
      <strong>${visual.nome}</strong>
      <small>${visual.frase}</small>
      <small class="rel">${relationLine(id, universe)}</small>
    </span>
  </button>`;
}

export function selectHtml(save: SaveData): string {
  const universe = [...BASE_IDS, ...save.unlocked];
  const cards = universe
    .map((id) => card(id, universe))
    .join("");
  return `<section class="tela escolha ativa" data-tela="escolha">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <p class="ep">Sua vez</p>
        <h1>Escolha seu material</h1>
        <p class="lead">Cada um vence um, perde para um e empata com o outro. Você começa embaixo, à esquerda.</p>
      </div>
    </header>
    <div class="lista">${cards}</div>
    ${btn("materiais", "Desbloquear mais materiais", "fantasma")}
  </section>`;
}

export function codexHtml(save: SaveData): string {
  const universe = [...BASE_IDS, ...DERIVED_IDS];
  const ready = BASE_IDS.map((id) => {
    const skills = SKILLS[id];
    return `<article class="carta estatica">
      <img class="amostra" alt="" src="${swatchUrl(id)}" />
      <span>
        <strong>${VISUAL[id].nome}</strong>
        <small>${VISUAL[id].frase}</small>
        <small class="rel">${relationLine(id, universe)}</small>
        <small>${skills[0].nome}: ${skills[0].descricao} ${skills[1].nome}: ${skills[1].descricao}</small>
      </span>
    </article>`;
  }).join("");
  const extras = DERIVED_IDS.map((id) => {
    const cost = CUSTO_DERIVADO[id] ?? 0;
    const owned = save.unlocked.includes(id);
    const reacao = REACTIONS.find((item) => item.produto === id);
    const achou = reacao ? save.descobertas.includes(reacao.id) : false;
    const skills = SKILLS[id];
    const action = owned
      ? `<span class="etiqueta">Desbloqueado</span>`
      : !achou
        ? `<span class="etiqueta">Descubra a reação primeiro</span>`
        : save.cristais >= cost
        ? btn("desbloquear", `Desbloquear · ${formatInt(cost)} cristais`, "ouro", `data-id="${id}"`)
        : `<span class="etiqueta">Faltam ${formatInt(cost - save.cristais)} cristais</span>`;
    return `<article class="carta estatica ${owned ? "" : "travada"}">
      <img class="amostra" alt="" src="${swatchUrl(id)}" />
      <span>
        <strong>${VISUAL[id].nome}</strong>
        <small>${VISUAL[id].frase}</small>
        <small class="rel">${relationLine(id, universe)}</small>
        <small>${skills[0].nome}: ${skills[0].descricao} ${skills[1].nome}: ${skills[1].descricao}</small>
        ${action}
      </span>
    </article>`;
  }).join("");
  return `<section class="tela materiais ativa" data-tela="materiais">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <p class="ep">${formatInt(save.cristais)} cristais · ${save.wins} vitórias</p>
        <h1>Materiais</h1>
        <p class="lead">Os oito já entram na arena. Os derivados nascem nas reações e só viram escolha depois de descobertos e comprados com cristais.</p>
      </div>
    </header>
    <h2>Prontos para jogar</h2>
    <div class="lista">${ready}</div>
    <h2>Para desbloquear</h2>
    <div class="lista">${extras}</div>
  </section>`;
}

export function betHtml(save: SaveData, material: MaterialId, amount: number, dupla: MaterialId | null = null): string {
  const choices = BASE_IDS.map((id) => {
    const on = id === material ? "escolhida" : "";
    return `<button type="button" class="carta compacta ${on}" data-acao="aposta-mat" data-id="${id}">
      <img class="amostra" alt="" src="${swatchUrl(id)}" />
      <strong>${VISUAL[id].nome}</strong>
      <small>${multiplicadorDe(id).toFixed(1)}×</small>
      <small>${dupla === id ? "dupla" : "toque de novo p/ dupla"}</small>
    </button>`;
  }).join("");
  const presets = [10, 25, 50];
  const presetButtons = presets
    .map((value) => {
      const disabled = save.cristais < value ? "disabled" : "";
      const on = amount === value ? "escolhida" : "";
      return `<button type="button" class="btn ${on}" data-acao="aposta-valor" data-valor="${value}" ${disabled}>${value}</button>`;
    })
    .join("");
  const allDisabled = save.cristais < 10 ? "disabled" : "";
  const allOn = amount === save.cristais && save.cristais >= 10 ? "escolhida" : "";
  const canStart = save.cristais >= 10 && amount >= 10 && amount <= save.cristais;
  return `<section class="tela aposta ativa" data-tela="aposta">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <p class="ep">${formatInt(save.cristais)} cristais</p>
        <h1>Quem leva a arena?</h1>
        <p class="lead">Quatro materiais jogam sozinhos. O multiplicador aparece em cada um. Aposta dupla paga menos porque cobre dois. Empate devolve os cristais. Cristais não viram dinheiro.</p>
      </div>
    </header>
    <div class="lista horizontal">${choices}</div>
    <p class="lead">Valor da aposta</p>
    <div class="linha apostas">
      ${presetButtons}
      <button type="button" class="btn ${allOn}" data-acao="aposta-valor" data-valor="tudo" ${allDisabled}>Tudo</button>
    </div>
    ${btn("aposta-ir", canStart ? `Apostar ${formatInt(amount)} em ${VISUAL[material].nome}` : "Moedas insuficientes", "ouro", canStart ? "" : "disabled")}
  </section>`;
}

export function dailyHtml(label: string, material: MaterialId, best: string): string {
  const visual = VISUAL[material];
  return `<section class="tela diario ativa" data-tela="diario">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <p class="ep">Desafio ${label}</p>
        <h1>Hoje todo mundo é ${visual.nome}</h1>
        <p class="lead">A semente, os cantos e os rivais são os mesmos para quem jogar nesta data, no horário de Brasília. ${best}</p>
      </div>
    </header>
    <div class="destaque-material">
      <img class="amostra grande" alt="" src="${swatchUrl(material)}" />
      <p>${visual.frase}</p>
    </div>
    ${btn("diario-ir", "Entrar na arena", "ouro")}
  </section>`;
}

export function battleHtml(config: PartidaConfig, speed: number): string {
  const faixa =
    config.mode === "aposta" && config.bet
      ? `Aposta em ${VISUAL[config.bet.material].nome}${config.bet.segundo ? ` e ${VISUAL[config.bet.segundo].nome}` : ""} · ${formatInt(config.bet.amount)} cristais · ${(config.bet.multiplicador ?? 2).toFixed(1)}×`
      : config.mode === "diario"
        ? `Desafio ${config.dailyLabel ?? ""} · mesma arena para todo mundo`
        : "Domine a arena antes que ela feche";
  const commands =
    config.player === null
      ? `<p class="lead espectador">A inteligência joga os quatro. Você só assiste.</p>
         ${btn("velocidade", `${speed}×`, "fino", 'id="btn-vel"')}`
      : `<div class="energia">
          <div class="energia-rotulo"><span>Energia</span><span id="energia-num">70</span></div>
          <div class="trilho grosso"><span id="energia-fill" class="fill"></span></div>
        </div>
        <button type="button" class="btn hab" data-acao="hab" data-i="0" id="hab-0">
          <span class="hab-nome" id="hab-nome-0">1</span>
          <small>tecla 1</small>
          <span class="cd" id="cd-0"></span>
        </button>
        <button type="button" class="btn hab" data-acao="hab" data-i="1" id="hab-1">
          <span class="hab-nome" id="hab-nome-1">2</span>
          <small>tecla 2</small>
          <span class="cd" id="cd-1"></span>
        </button>
        <p class="dica-toque" id="dica-toque">Toque na arena para o surto</p>`;
  return `<section class="tela partida ativa" data-tela="partida">
    <header class="hud-top">
      ${btn("pausar", "Pausa", "fino")}
      <div class="centro-hud">
        <p class="faixa">${faixa}</p>
        <p class="tempo" id="tempo">1:00</p>
      </div>
      ${btn("velocidade", `${speed}×`, "fino", 'id="btn-vel-top"')}
    </header>
    <div class="miolo">
      <div class="placar" id="placar"></div>
      <div class="arena-col">${slotHtml()}</div>
      <div class="comandos">${commands}</div>
    </div>
    <div class="overlay oculto" id="contagem">
      <p class="contagem-numero" id="contagem-numero">3</p>
    </div>
    <div class="overlay oculto" id="tutorial">
      <div class="cartao-dica">
        <p class="ep" id="tutorial-passo">Dica 1 de 3</p>
        <p class="lead" id="tutorial-texto"></p>
        ${btn("dica-ok", "Entendi", "ouro")}
      </div>
    </div>
    <div class="overlay oculto" id="pausa">
      <div class="cartao-dica">
        <p class="ep">Pausa</p>
        <h2>A arena espera</h2>
        ${btn("continuar", "Continuar", "ouro")}
        ${btn("reiniciar", "Reiniciar")}
        ${btn("som", "Som", "fino", 'id="btn-som-pausa"')}
        ${btn("menu", "Sair")}
        <p class="lead">Sair não dá cristais desta partida. Arraste na arena para apontar a corrente.</p>
      </div>
    </div>
  </section>`;
}

export interface ResultView {
  kicker: string;
  title: string;
  color: string;
  summary: string;
  rows: { nome: string; pct: number; hex: string; marca: string }[];
  coins: string;
  extra: string;
  primary: string;
  share: boolean;
}

export function resultHtml(view: ResultView): string {
  const rows = view.rows
    .map(
      (row) => `<li class="${row.marca ? "voce" : ""}">
        <i style="background:${row.hex}"></i>
        <span>${row.nome}${row.marca}</span>
        <strong>${Math.round(row.pct)}%</strong>
      </li>`,
    )
    .join("");
  const share = view.share ? btn("compartilhar", "Compartilhar") : "";
  const faiscas = Array.from({ length: 16 }, (_, i) => `<i style="--i:${i};background:${view.color}"></i>`).join("");
  return `<section class="tela resultado ativa" data-tela="resultado">
    <div class="faiscas" aria-hidden="true">${faiscas}</div>
    <p class="ep">Arena Elemental</p>
    <p class="kicker">${view.kicker}</p>
    <h1 class="vencedor entra" style="color:${view.color}">${view.title}</h1>
    <p class="lead resumo">${view.summary}</p>
    <ul class="ranking">${rows}</ul>
    <p class="moedas-linha">${view.coins}</p>
    <p class="lead">${view.extra}</p>
    ${btn("de-novo", view.primary, "ouro gigante")}
    <div class="linha">
      ${btn("menu", "Menu")}
      ${share}
    </div>
  </section>`;
}

export function reacoesHtml(descobertas: readonly string[]): string {
  const cards = REACTIONS.map((reacao) => {
    const aberta = descobertas.includes(reacao.id);
    return `<article class="carta estatica ${aberta ? "" : "travada"}">
      <span>
        <strong>${aberta ? reacao.nome : "???"}</strong>
        <small>${aberta ? reacao.frase : "Ainda não vista numa partida."}</small>
        <small>${aberta ? `+${reacao.premio} cristais na descoberta` : "Jogue para descobrir"}</small>
      </span>
    </article>`;
  }).join("");
  return `<section class="tela materiais ativa" data-tela="reacoes">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <p class="ep">${descobertas.length} de ${REACTIONS.length}</p>
        <h1>Reações descobertas</h1>
        <p class="lead">Quando dois elementos se encontram, pode nascer um terceiro. Cada reação nova paga cristais.</p>
      </div>
    </header>
    <div class="lista">${cards}</div>
  </section>`;
}

export function lojaHtml(cristais: number): string {
  const pacotes = PACOTES.map(
    (pacote) => `<article class="carta estatica">
      <span>
        <strong>${pacote.nome}</strong>
        <small>${formatInt(pacote.cristais)} cristais · ${pacote.preco}</small>
        ${btn("pacote", "Em breve", "ouro", `data-id="${pacote.id}"`)}
      </span>
    </article>`,
  ).join("");
  const skins = SKINS.map(
    (skin) => `${btn("skin", `${skin.nome} · ${formatInt(skin.custo)}`, "", `data-id="${skin.id}"`)}`,
  ).join("");
  const molduras = COSMETICOS.map(
    (item) => `${btn("cosmetico", `${item.nome} · ${formatInt(item.custo)}`, "", `data-id="${item.id}"`)}`,
  ).join("");
  return `<section class="tela materiais ativa" data-tela="loja">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <p class="ep">${formatInt(cristais)} cristais</p>
        <h1>Loja</h1>
        <p class="lead">Os pacotes em reais ainda não cobram. Cristais não podem ser trocados por dinheiro.</p>
      </div>
    </header>
    <h2>Pacotes</h2>
    <div class="lista">${pacotes}</div>
    <h2>Paletas</h2>
    <div class="linha">${skins}</div>
    <h2>Arena</h2>
    <div class="linha">${molduras}</div>
  </section>`;
}

export function ajudaHtml(): string {
  return `<section class="tela materiais ativa" data-tela="ajuda">
    <header class="topo-simples">
      ${btn("menu", "Voltar", "fino")}
      <div>
        <h1>Ajuda</h1>
        <p class="lead">Arraste na arena para apontar a corrente do seu material. Um toque curto solta o surto. As teclas 1 e 2, ou os botões, armam a habilidade.</p>
        <p class="lead">Cristais são a moeda do jogo. Você ganha em vitória, participação, bônus diário, desafio e reações. Gasta em apostas, derivados, paletas e molduras. Se o saldo zera, entra uma recarga grátis para você não ficar travado.</p>
        <p class="lead">Isto não é aposta com dinheiro real. Cristais não viram dinheiro, não saem do aparelho e os preços em reais da loja ainda não cobram.</p>
      </div>
    </header>
  </section>`;
}
