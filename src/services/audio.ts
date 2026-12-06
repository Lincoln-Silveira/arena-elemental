let ctx: AudioContext | null = null;
let muted = false;
let noiseBuffer: AudioBuffer | null = null;

export function setMuted(value: boolean): void {
  muted = value;
}

export function isMuted(): boolean {
  return muted;
}

export function sharedAudio(): AudioContext | null {
  try {
    return context();
  } catch {
    return null;
  }
}

export function playCapture(): void {
  withAudio((audio) => voice(audio, 880, 0.06, "square", 0.02, 200));
}

export function playClash(): void {
  withAudio((audio) => {
    noise(audio, 0.09, 0.05, 900);
    voice(audio, 180, 0.08, "sawtooth", 0.03, -40);
  });
}

export function playEliminate(): void {
  withAudio((audio) => {
    voice(audio, 440, 0.12, "triangle", 0.04, -200);
    voice(audio, 220, 0.22, "sine", 0.04, -80, 0.08);
  });
}

export function playReaction(): void {
  withAudio((audio) => {
    voice(audio, 520, 0.1, "square", 0.03, 180);
    voice(audio, 780, 0.16, "triangle", 0.028, 60, 0.05);
    noise(audio, 0.12, 0.03, 2400, 0.02);
  });
}

export function unlockAudio(): void {
  try {
    const audio = context();
    if (audio.state === "suspended") void audio.resume().catch(() => undefined);
  } catch {
    /* o navegador pode recusar áudio */
  }
}

function context(): AudioContext {
  if (!ctx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) throw new Error("sem áudio");
    ctx = new Ctx();
  }
  return ctx;
}

function withAudio(run: (audio: AudioContext) => void): void {
  if (muted) return;
  try {
    const audio = context();
    if (audio.state === "suspended") void audio.resume().catch(() => undefined);
    run(audio);
  } catch {
    /* sem áudio */
  }
}

function voice(
  audio: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gain: number,
  slide = 0,
  delay = 0,
): void {
  const t = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  const start = Math.max(40, freq);
  osc.frequency.setValueAtTime(start, t);
  if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(40, start + slide), t + duration);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(t);
  osc.stop(t + duration + 0.03);
}

function noise(audio: AudioContext, duration: number, gain: number, freq: number, delay = 0): void {
  if (!noiseBuffer || noiseBuffer.sampleRate !== audio.sampleRate) {
    noiseBuffer = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.45), audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(freq, audio.currentTime + delay);
  const amp = audio.createGain();
  const t = audio.currentTime + delay;
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(audio.destination);
  source.start(t);
  source.stop(t + duration + 0.03);
}

export function playClick(): void {
  withAudio((audio) => {
    voice(audio, 740, 0.04, "square", 0.025);
    voice(audio, 1180, 0.03, "triangle", 0.015, 0, 0.01);
  });
}

export function playSurge(freq: number): void {
  withAudio((audio) => {
    noise(audio, 0.18, 0.07, 1600);
    voice(audio, freq, 0.22, "sawtooth", 0.04, -freq * 0.62);
    voice(audio, freq * 1.5, 0.14, "triangle", 0.02, -80);
  });
}

export function playSkill(freq: number): void {
  withAudio((audio) => {
    voice(audio, freq * 1.4, 0.1, "square", 0.03, freq * 0.4);
    voice(audio, freq * 2, 0.18, "triangle", 0.028, 120, 0.03);
    noise(audio, 0.12, 0.03, 2200, 0.02);
  });
}

export function playShrink(): void {
  withAudio((audio) => {
    noise(audio, 0.42, 0.08, 240);
    voice(audio, 78, 0.46, "sine", 0.06, -36);
    voice(audio, 46, 0.5, "triangle", 0.03, -12, 0.04);
  });
}

export function playWin(): void {
  withAudio((audio) => {
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, index) => {
      voice(audio, freq, 0.22, "triangle", 0.045, 0, index * 0.09);
      voice(audio, freq * 2, 0.12, "sine", 0.012, 0, index * 0.09);
    });
    noise(audio, 0.2, 0.02, 3200, 0.28);
  });
}

export function playLose(): void {
  withAudio((audio) => {
    voice(audio, 311, 0.2, "sine", 0.04, -70);
    voice(audio, 196, 0.32, "triangle", 0.035, -50, 0.12);
    voice(audio, 130, 0.4, "sine", 0.03, -20, 0.22);
  });
}

export function playError(): void {
  withAudio((audio) => {
    voice(audio, 140, 0.07, "square", 0.03, -30);
  });
}

/** 0, 1 e 2 são os números; 3 é o “vai”. */
export function playCountdown(step: number): void {
  const freqs = [392, 494, 587, 784];
  const freq = freqs[step] ?? 784;
  withAudio((audio) => {
    voice(audio, freq, step === 3 ? 0.22 : 0.09, "square", step === 3 ? 0.04 : 0.028);
    if (step === 3) voice(audio, freq * 1.5, 0.2, "triangle", 0.02, 40);
  });
}
