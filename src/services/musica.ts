import { isMuted, sharedAudio } from "./audio";

type Cena = "menu" | "partida" | "off";

let cena: Cena = "off";
let tensao = 0;
let timer = 0;
let passo = 0;
let proximaNota = 0;

const MENU = [262, 330, 392, 330, 294, 370, 440, 370];
const PARTIDA = [196, 247, 294, 247, 220, 262, 330, 247];

export function musicaCena(proxima: Cena): void {
  cena = proxima;
  if (proxima === "off" || isMuted()) {
    window.clearInterval(timer);
    timer = 0;
    return;
  }
  if (!timer) timer = window.setInterval(batida, 50);
}

export function musicaTensao(nivel: number): void {
  tensao = Math.max(0, Math.min(4, nivel));
}

export function musicaParar(): void {
  musicaCena("off");
}

function batida(): void {
  if (isMuted() || cena === "off") return;
  const audio = sharedAudio();
  if (!audio || audio.state !== "running") return;
  const escala = cena === "menu" ? MENU : PARTIDA;
  const nota = escala[passo % escala.length] ?? 220;
  const grave = cena === "partida" && passo % 4 === 0;
  const t = audio.currentTime;
  if (t < proximaNota) return;
  proximaNota = t + (cena === "menu" ? 0.34 : Math.max(0.16, 0.32 - tensao * 0.035));
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = cena === "menu" ? "triangle" : "sawtooth";
  const freq = nota * (1 + tensao * 0.045);
  osc.frequency.setValueAtTime(freq, t);
  const ganho = cena === "menu" ? 0.018 : 0.022 + tensao * 0.004;
  amp.gain.setValueAtTime(ganho, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + (cena === "menu" ? 0.22 : 0.16));
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.24);
  if (grave) {
    const baixo = audio.createOscillator();
    const g2 = audio.createGain();
    baixo.type = "sine";
    baixo.frequency.setValueAtTime(nota / 2, t);
    g2.gain.setValueAtTime(0.03, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    baixo.connect(g2);
    g2.connect(audio.destination);
    baixo.start(t);
    baixo.stop(t + 0.3);
  }
  passo += 1;
}
