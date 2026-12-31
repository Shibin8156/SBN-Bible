export const ALL_PAD_KEYS = [
  "C",
  "C#",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

export type PadKeyNote = (typeof ALL_PAD_KEYS)[number];

const FLAT_TO_CANONICAL: Record<string, PadKeyNote> = {
  C: "C",
  "B#": "C",
  "C#": "C#",
  DB: "C#",
  D: "D",
  "D#": "Eb",
  EB: "Eb",
  E: "E",
  FB: "E",
  F: "F",
  "E#": "F",
  "F#": "F#",
  GB: "F#",
  G: "G",
  "G#": "Ab",
  AB: "Ab",
  A: "A",
  "A#": "Bb",
  BB: "Bb",
  B: "B",
  CB: "B",
};

const PAD_KEY_ROOT_HZ: Record<PadKeyNote, number> = {
  C: 130.81,
  "C#": 138.59,
  D: 146.83,
  Eb: 155.56,
  E: 164.81,
  F: 174.61,
  "F#": 92.5,
  G: 98.0,
  Ab: 103.83,
  A: 110.0,
  Bb: 116.54,
  B: 123.47,
};

export function normalizePadKey(rawKey?: string | null): PadKeyNote {
  if (!rawKey || typeof rawKey !== "string") return "C";
  const cleaned = rawKey
    .trim()
    .replace(/♯/g, "#")
    .replace(/♭/g, "b");
  const m = cleaned.match(/^([A-Ga-g][#b]?)/);
  if (!m) return "C";
  const upper = m[1].toUpperCase();
  return FLAT_TO_CANONICAL[upper] || "C";
}

export function musicalKeyToRootHz(key: PadKeyNote): number {
  return PAD_KEY_ROOT_HZ[key] ?? PAD_KEY_ROOT_HZ.C;
}

/**
 * Pure Web Audio API continuous worship pad drone synthesizer.
 * Zero external audio assets required; cleanly warms in/out and disposes on unmount.
 */
export class AmbientWorshipPadEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private oscRoot: OscillatorNode | null = null;
  private oscFifth: OscillatorNode | null = null;
  private oscOctaveLeft: OscillatorNode | null = null;
  private oscOctaveRight: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private playing = false;
  private currentKey: PadKeyNote = "C";
  private currentVolume = 0.38;

  private ensureGraph(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx || this.ctx.state === "closed") {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      filter.Q.value = 0.9;

      const rootHz = musicalKeyToRootHz(this.currentKey);

      const oscRoot = ctx.createOscillator();
      oscRoot.type = "sine";
      oscRoot.frequency.value = rootHz;

      const oscFifth = ctx.createOscillator();
      oscFifth.type = "triangle";
      oscFifth.frequency.value = rootHz * 1.4983;

      const oscOctaveLeft = ctx.createOscillator();
      oscOctaveLeft.type = "sawtooth";
      oscOctaveLeft.frequency.value = rootHz * 2.003;

      const oscOctaveRight = ctx.createOscillator();
      oscOctaveRight.type = "sawtooth";
      oscOctaveRight.frequency.value = rootHz * 1.997;

      const gRoot = ctx.createGain();
      gRoot.gain.value = 0.55;
      const gFifth = ctx.createGain();
      gFifth.gain.value = 0.28;
      const gOct = ctx.createGain();
      gOct.gain.value = 0.14;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 130;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      oscRoot.connect(gRoot).connect(filter);
      oscFifth.connect(gFifth).connect(filter);
      oscOctaveLeft.connect(gOct).connect(filter);
      oscOctaveRight.connect(gOct).connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      oscRoot.start();
      oscFifth.start();
      oscOctaveLeft.start();
      oscOctaveRight.start();
      lfo.start();

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.filterNode = filter;
      this.oscRoot = oscRoot;
      this.oscFifth = oscFifth;
      this.oscOctaveLeft = oscOctaveLeft;
      this.oscOctaveRight = oscOctaveRight;
      this.lfoOsc = lfo;
    }

    return this.ctx;
  }

  public start(key: PadKeyNote, volume: number): boolean {
    this.currentKey = normalizePadKey(key);
    this.currentVolume = Math.max(0, Math.min(1, volume));
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    this.applyKeyFrequencies(this.currentKey, 0.25);
    const targetGain = Math.max(0.0001, this.currentVolume * 0.26);
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetGain, now, 0.55);
    this.playing = true;
    return true;
  }

  public setKey(key: PadKeyNote): void {
    const next = normalizePadKey(key);
    if (next === this.currentKey) return;
    this.currentKey = next;
    if (this.playing) {
      this.applyKeyFrequencies(next, 0.45);
    }
  }

  public setVolume(volume: number): void {
    this.currentVolume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.masterGain || !this.playing) return;
    const targetGain = Math.max(0.0001, this.currentVolume * 0.26);
    this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
  }

  public stop(): void {
    this.playing = false;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.4);
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  private applyKeyFrequencies(key: PadKeyNote, glideTimeConst: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const rootHz = musicalKeyToRootHz(key);
    this.oscRoot?.frequency.setTargetAtTime(rootHz, now, glideTimeConst);
    this.oscFifth?.frequency.setTargetAtTime(rootHz * 1.4983, now, glideTimeConst);
    this.oscOctaveLeft?.frequency.setTargetAtTime(rootHz * 2.003, now, glideTimeConst);
    this.oscOctaveRight?.frequency.setTargetAtTime(rootHz * 1.997, now, glideTimeConst);
  }

  public dispose(): void {
    this.playing = false;
    try {
      this.oscRoot?.stop();
      this.oscFifth?.stop();
      this.oscOctaveLeft?.stop();
      this.oscOctaveRight?.stop();
      this.lfoOsc?.stop();
    } catch {
      // ignore stopped nodes
    }
    this.filterNode?.disconnect();
    this.masterGain?.disconnect();
    if (this.ctx && this.ctx.state !== "closed") {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.masterGain = null;
    this.filterNode = null;
    this.oscRoot = null;
    this.oscFifth = null;
    this.oscOctaveLeft = null;
    this.oscOctaveRight = null;
    this.lfoOsc = null;
  }
}
