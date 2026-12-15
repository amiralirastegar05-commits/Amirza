type Voice = "click" | "place" | "success" | "error" | "unlock" | "win";

class GameAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicGain: GainNode | null = null;
  private musicStep = 0;
  soundOn = true;
  musicOn = true;

  private ensure() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  setSound(on: boolean) {
    this.soundOn = on;
    if (on) this.ping("click", 0.02);
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    if (on) this.startMusic();
    else this.stopMusic();
  }

  private pluck(freq: number, at: number, duration = 0.55, gain = 0.18) {
    const ctx = this.ensure();
    if (!ctx || !this.musicGain) return;
    const osc = ctx.createOscillator();
    const local = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    local.gain.setValueAtTime(0.0001, at);
    local.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    local.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(local);
    local.connect(this.musicGain);
    osc.start(at);
    osc.stop(at + duration + 0.05);
  }

  startMusic() {
    const ctx = this.ensure();
    if (!ctx || !this.musicOn) return;
    this.stopMusic();
    // A soft santoor-like phrase in a Persian Segah-flavoured scale.
    const notes = [293.66, 311.13, 349.23, 392.0, 415.3, 466.16, 523.25, 466.16, 415.3, 392.0, 349.23, 311.13];
    const tick = () => {
      if (!this.musicOn) return;
      if (this.musicOn) {
        const at = (this.ctx?.currentTime ?? 0) + 0.05;
        const note = notes[this.musicStep % notes.length];
        this.pluck(note, at);
        if (this.musicStep % 4 === 0) this.pluck(note / 2, at, 0.9, 0.09);
        this.musicStep += 1;
      }
    };
    this.musicStep = 0;
    tick();
    this.musicTimer = window.setInterval(tick, 640);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tone(freq: number, start: number, duration: number, type: OscillatorType = "sine", gain = 0.12) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    env.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    env.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
    osc.connect(env);
    env.connect(this.master);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + duration + 0.05);
  }

  ping(kind: Voice, delay = 0) {
    if (!this.soundOn) return;
    switch (kind) {
      case "click":
        this.tone(660, delay, 0.06, "triangle", 0.06);
        break;
      case "place":
        this.tone(520, delay, 0.09, "triangle", 0.08);
        break;
      case "success":
        this.tone(523.25, delay, 0.18, "sine", 0.1);
        this.tone(659.25, delay + 0.08, 0.2, "sine", 0.09);
        this.tone(783.99, delay + 0.17, 0.3, "triangle", 0.08);
        break;
      case "win":
        [523.25, 587.33, 698.46, 783.99, 880].forEach((note, index) =>
          this.tone(note, delay + index * 0.11, 0.5, "triangle", 0.09)
        );
        break;
      case "unlock":
        [392, 523.25, 659.25, 783.99].forEach((note, index) =>
          this.tone(note, delay + index * 0.09, 0.4, "sine", 0.08)
        );
        break;
      case "error":
        this.tone(220, delay, 0.16, "sawtooth", 0.045);
        this.tone(174, delay + 0.09, 0.24, "sawtooth", 0.04);
        break;
    }
  }
}

export const audio = new GameAudio();
