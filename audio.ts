type Voice = "click" | "place" | "success" | "error" | "unlock" | "win";

interface DastgahScale {
  name: string;
  notes: number[];
  drone: number;
}

// Authentic Persian-inspired microtonal tunings (approximate Hz frequencies with subtle koron intervals)
const SCALES: DastgahScale[] = [
  {
    name: "homayoun",
    // D, Eb-koron (~308), F#, G, A, Bb, C, D5, Eb5, F#5
    notes: [293.66, 308.0, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33, 616.0, 739.99],
    drone: 146.83,
  },
  {
    name: "shour",
    // D, E-koron (~321), F, G, A, Bb, C, D5, E5-koron, F5
    notes: [293.66, 321.0, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33, 642.0, 698.46],
    drone: 146.83,
  },
  {
    name: "esfahan",
    // G, A, Bb, C, D, Eb, F#, G5, A5
    notes: [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 554.37, 587.33, 659.25],
    drone: 196.0,
  },
  {
    name: "mahour",
    // C, D, E, F, G, A, B, C5, D5
    notes: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33],
    drone: 130.81,
  },
];

// Gentle, non-mechanical phrase contours (scale degree indices + rest markers `-1`)
const PHRASES: number[][] = [
  [0, 2, 3, 4, 3, 2, 1, 0],
  [4, 5, 6, 7, 5, 4, 3],
  [3, 4, 6, 5, 4, 2, 3],
  [0, 1, 3, 2, 4, 3, 0],
  [7, 6, 4, 5, 3, 2, 0],
  [2, 3, 5, 4, 3, 1, 0],
  [4, 3, 2, 3, 4, 6, 5, 4],
  [0, 3, 4, 7, 6, 4, 3, 2],
];

class GameAudio {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private phraseTimer: number | null = null;
  private currentScaleIndex = 0;
  private phraseCount = 0;

  soundOn = true;
  musicOn = true;
  soundVolume = 0.7;
  musicVolume = 0.45;

  private ensure() {
    if (typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        this.ctx = new Ctor();

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.soundOn ? this.soundVolume : 0;
        this.sfxGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicOn ? this.musicVolume : 0;
        this.musicGain.connect(this.ctx.destination);

        // Soft Persian courtyard echo bus (feedback delay with warm lowpass)
        const delay = this.ctx.createDelay(1.0);
        delay.delayTime.value = 0.34;
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 1850;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.34;
        const wet = this.ctx.createGain();
        wet.gain.value = 0.42;

        this.reverbBus = this.ctx.createGain();
        this.reverbBus.connect(this.musicGain);
        this.reverbBus.connect(delay);
        delay.connect(filter);
        filter.connect(feedback);
        feedback.connect(delay);
        filter.connect(wet);
        wet.connect(this.musicGain);

        // Reusable breath noise buffer for soft Ney flute texture (always integer frame count!)
        const sampleRate = Math.max(8000, Math.round(this.ctx.sampleRate || 44100));
        const bufferSize = Math.max(1, Math.round(sampleRate * 1.5));
        const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      if (this.ctx.state === "suspended") {
        void Promise.resolve(this.ctx.resume()).catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private updateGains() {
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.sfxGain) {
        this.sfxGain.gain.cancelScheduledValues(now);
        this.sfxGain.gain.setTargetAtTime(this.soundOn ? this.soundVolume : 0, now, 0.03);
      }
      if (this.musicGain) {
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setTargetAtTime(this.musicOn ? this.musicVolume : 0, now, 0.08);
      }
    } catch {
      /* ignore Web Audio restrictions */
    }
  }

  setSound(on: boolean) {
    this.soundOn = on;
    this.updateGains();
    if (on) this.ping("click", 0.02);
  }

  setSoundVolume(volume: number) {
    this.soundVolume = Math.max(0, Math.min(1, volume));
    this.updateGains();
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    this.updateGains();
    if (on) this.startMusic();
    else this.stopMusic();
  }

  setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    this.updateGains();
  }

  setChapterMood(chapterId: number) {
    const nextIndex = (chapterId - 1) % SCALES.length;
    this.currentScaleIndex = nextIndex;
  }

  /** Santoor: delicate shimmering hammered-string pluck (detuned dual partial + harmonic) */
  private playSantoor(freq: number, at: number, duration = 1.6, gain = 0.12) {
    const ctx = this.ctx;
    if (!ctx || !this.reverbBus) return;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, at);
    out.gain.linearRampToValueAtTime(gain, at + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    const oscA = ctx.createOscillator();
    oscA.type = "triangle";
    oscA.frequency.setValueAtTime(freq, at);

    const oscB = ctx.createOscillator();
    oscB.type = "sine";
    oscB.frequency.setValueAtTime(freq * 1.0025, at);

    const overtone = ctx.createOscillator();
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, at);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.28, at);
    overGain.gain.exponentialRampToValueAtTime(0.001, at + duration * 0.45);

    oscA.connect(out);
    oscB.connect(out);
    overtone.connect(overGain);
    overGain.connect(out);
    out.connect(this.reverbBus);

    oscA.start(at);
    oscB.start(at);
    overtone.start(at);
    oscA.stop(at + duration + 0.06);
    oscB.stop(at + duration + 0.06);
    overtone.stop(at + duration + 0.06);
  }

  /** Setar / Tar: warm woody plucked string melody voice */
  private playSetar(freq: number, at: number, duration = 1.35, gain = 0.11) {
    const ctx = this.ctx;
    if (!ctx || !this.reverbBus) return;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, at);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(freq * 5.2, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.3), at + duration * 0.7);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(gain, at + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.reverbBus);
    osc.start(at);
    osc.stop(at + duration + 0.06);
  }

  /** Ney (Persian reed flute): warm breathy sustained note with gentle vibrato */
  private playNey(freq: number, at: number, duration = 2.4, gain = 0.095) {
    const ctx = this.ctx;
    if (!ctx || !this.reverbBus) return;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 0.985, at);
    osc.frequency.exponentialRampToValueAtTime(freq, at + 0.16);

    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = 4.8;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0.0, at);
    vibGain.gain.linearRampToValueAtTime(freq * 0.007, at + 0.45);
    vibrato.connect(vibGain);
    vibGain.connect(osc.frequency);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(gain, at + 0.36);
    env.gain.setValueAtTime(gain * 0.85, at + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    osc.connect(env);
    env.connect(this.reverbBus);

    // Subtle airy breath overtone
    if (this.noiseBuffer) {
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = freq * 1.9;
      bp.Q.value = 6.5;
      const bEnv = ctx.createGain();
      bEnv.gain.setValueAtTime(0.0001, at);
      bEnv.gain.linearRampToValueAtTime(gain * 0.22, at + 0.3);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      breath.connect(bp);
      bp.connect(bEnv);
      bEnv.connect(this.reverbBus);
      breath.start(at);
      breath.stop(at + duration + 0.05);
    }

    osc.start(at);
    vibrato.start(at);
    osc.stop(at + duration + 0.08);
    vibrato.stop(at + duration + 0.08);
  }

  private scheduleNextPhrase() {
    if (!this.musicOn) return;
    const ctx = this.ensure();
    if (!ctx) return;

    try {
      const scale = SCALES[this.currentScaleIndex % SCALES.length];
      const phrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      const startAt = ctx.currentTime + 0.12;
      const tempoBase = 0.56 + Math.random() * 0.22; // calm, contemplative rubato

      // Gentle low drone on phrase start (warm tanbur/setar bass string)
      this.playSetar(scale.drone, startAt, 3.6, 0.055);
      if (this.phraseCount % 3 === 1) {
        const neyNote = scale.notes[phrase[phrase.length - 1] % scale.notes.length];
        this.playNey(neyNote, startAt + 0.5, 2.9, 0.07);
      }

      let cursor = startAt;
      const useSetarLead = this.phraseCount % 2 === 1;

      phrase.forEach((degree, idx) => {
        const noteFreq = scale.notes[Math.min(degree, scale.notes.length - 1)];
        const jitter = 0.88 + Math.random() * 0.26;
        const step = tempoBase * jitter;

        if (useSetarLead && idx % 2 === 0) {
          this.playSetar(noteFreq, cursor, 1.5, 0.095);
        } else {
          this.playSantoor(noteFreq, cursor, 1.65, 0.11);
        }

        // Delicate riz/tremolo flourish on selected notes for authentic santoor shimmer
        if (idx === phrase.length - 1) {
          this.playSantoor(noteFreq, cursor + 0.14, 2.0, 0.07);
        }

        cursor += step;
      });

      this.phraseCount += 1;
      // Generous breathing room between phrases so the music stays relaxing & never tiresome
      const pauseMs = Math.max(1200, Math.round((cursor - ctx.currentTime) * 1000 + 1150 + Math.random() * 1450));
      this.phraseTimer = window.setTimeout(() => this.scheduleNextPhrase(), pauseMs);
    } catch {
      this.phraseTimer = null;
    }
  }

  startMusic() {
    const ctx = this.ensure();
    if (!ctx || !this.musicOn) return;
    if (this.phraseTimer !== null) return;
    this.updateGains();
    this.scheduleNextPhrase();
  }

  stopMusic() {
    if (this.phraseTimer !== null) {
      window.clearTimeout(this.phraseTimer);
      this.phraseTimer = null;
    }
  }

  private tone(freq: number, start: number, duration: number, type: OscillatorType = "sine", gain = 0.12) {
    try {
      const ctx = this.ensure();
      if (!ctx || !this.sfxGain) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      env.gain.setValueAtTime(0.0001, ctx.currentTime + start);
      env.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration + 0.05);
    } catch {
      /* never let audio errors break game/shop interactions */
    }
  }

  ping(kind: Voice, delay = 0) {
    if (!this.soundOn) return;
    switch (kind) {
      case "click":
        this.tone(640, delay, 0.055, "triangle", 0.07);
        break;
      case "place":
        this.tone(510, delay, 0.085, "triangle", 0.09);
        break;
      case "success":
        this.tone(523.25, delay, 0.18, "triangle", 0.11);
        this.tone(659.25, delay + 0.08, 0.22, "triangle", 0.1);
        this.tone(783.99, delay + 0.16, 0.34, "sine", 0.1);
        break;
      case "win":
        [523.25, 587.33, 698.46, 783.99, 1046.5].forEach((note, index) =>
          this.tone(note, delay + index * 0.1, 0.48, "triangle", 0.1)
        );
        break;
      case "unlock":
        [392, 523.25, 659.25, 783.99].forEach((note, index) =>
          this.tone(note, delay + index * 0.09, 0.42, "sine", 0.09)
        );
        break;
      case "error":
        this.tone(215, delay, 0.14, "triangle", 0.075);
        this.tone(175, delay + 0.08, 0.22, "sine", 0.065);
        break;
    }
  }
}

export const audio = new GameAudio();
