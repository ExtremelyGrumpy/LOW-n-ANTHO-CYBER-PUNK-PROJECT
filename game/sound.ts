/* NEON GRID — tiny WebAudio synth SFX */

type Kind =
  | "shoot"
  | "laser"
  | "rail"
  | "missile"
  | "kill"
  | "bigboom"
  | "boom"
  | "build"
  | "upgrade"
  | "sell"
  | "leak"
  | "wave"
  | "clear"
  | "power"
  | "emp"
  | "emp_tick"
  | "flame"
  | "alarm"
  | "win"
  | "lose"
  | "click";

const LAST: Record<string, number> = {};
const MIN_GAP: Partial<Record<Kind, number>> = {
  shoot: 0.07,
  laser: 0.09,
  rail: 0.2,
  missile: 0.15,
  kill: 0.05,
  flame: 0.18,
  emp_tick: 0.3,
  boom: 0.1,
};

class SoundFX {
  ctx: AudioContext | null = null;
  muted = false;

  init() {
    if (!this.ctx) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number
  ) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, freq: number) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  play(kind: Kind) {
    if (this.muted || !this.ctx) return;
    const now = performance.now();
    const gap = MIN_GAP[kind];
    if (gap) {
      if (now - (LAST[kind] || 0) < gap * 1000) return;
      LAST[kind] = now;
    }
    switch (kind) {
      case "shoot":
        this.tone(880, 0.05, "square", 0.02, 320);
        break;
      case "laser":
        this.tone(1400, 0.06, "sawtooth", 0.015, 900);
        break;
      case "rail":
        this.tone(120, 0.3, "square", 0.08, 40);
        this.noise(0.15, 0.06, 2000);
        break;
      case "missile":
        this.noise(0.25, 0.03, 900);
        this.tone(300, 0.2, "sawtooth", 0.02, 700);
        break;
      case "kill":
        this.noise(0.1, 0.05, 1600);
        break;
      case "bigboom":
        this.noise(0.7, 0.16, 400);
        this.tone(90, 0.5, "square", 0.1, 35);
        break;
      case "boom":
        this.noise(0.3, 0.1, 700);
        this.tone(140, 0.25, "square", 0.06, 50);
        break;
      case "build":
        this.tone(420, 0.08, "square", 0.05);
        setTimeout(() => this.ctx && this.tone(640, 0.1, "square", 0.05), 70);
        break;
      case "upgrade":
        this.tone(520, 0.09, "square", 0.06);
        setTimeout(() => this.ctx && this.tone(780, 0.09, "square", 0.06), 80);
        setTimeout(() => this.ctx && this.tone(1040, 0.12, "square", 0.06), 160);
        break;
      case "sell":
        this.tone(600, 0.1, "sawtooth", 0.04, 200);
        break;
      case "leak":
        this.tone(200, 0.35, "sawtooth", 0.1, 120);
        break;
      case "wave":
        this.tone(300, 0.12, "square", 0.05);
        setTimeout(() => this.ctx && this.tone(400, 0.12, "square", 0.05), 120);
        break;
      case "clear":
        this.tone(660, 0.1, "square", 0.06);
        setTimeout(() => this.ctx && this.tone(880, 0.15, "square", 0.06), 110);
        break;
      case "power":
        this.tone(200, 0.3, "sawtooth", 0.07, 1200);
        break;
      case "emp":
        this.tone(60, 0.6, "sine", 0.14, 2400);
        this.noise(0.5, 0.05, 3000);
        break;
      case "emp_tick":
        this.tone(1200, 0.07, "sine", 0.02, 400);
        break;
      case "flame":
        this.noise(0.16, 0.025, 500);
        break;
      case "alarm":
        this.tone(700, 0.3, "square", 0.09, 350);
        setTimeout(() => this.ctx && this.tone(700, 0.3, "square", 0.09, 350), 350);
        break;
      case "win":
        [523, 659, 784, 1046].forEach((f, i) =>
          setTimeout(() => this.ctx && this.tone(f, 0.22, "square", 0.07), i * 180)
        );
        break;
      case "lose":
        [400, 300, 200, 120].forEach((f, i) =>
          setTimeout(() => this.ctx && this.tone(f, 0.3, "sawtooth", 0.08), i * 220)
        );
        break;
      case "click":
        this.tone(1000, 0.03, "square", 0.03);
        break;
    }
  }
}

export const sfx = new SoundFX();
