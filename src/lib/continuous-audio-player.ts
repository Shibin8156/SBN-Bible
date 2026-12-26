import {
  buildChapterAudioChunks,
  buildVoicePreviewText,
  estimateChunkSecondsAtNormalRate,
  fingerprintText,
  getToneAcousticProfile,
  resolveVerseInChunk,
  splitInt16PcmBytes,
  stripWavHeaderIfPresent,
  VERSE_MOOD_LABELS,
  type AudioBibleLanguage,
  type AudioBiblePreferences,
  type AudioReadingTone,
  type AudioVerseItem,
  type AudioVoiceId,
  type ChapterAudioChunk,
  type VerseMood,
} from "./audio-bible";
import {
  createPcmWavObjectUrl,
  getSilentKeepAliveWavUrl,
  setBrowserAudioSessionPlayback,
} from "./audio-media-session";

export interface ContinuousAudioCallbacks {
  onLoadingChange: (loading: boolean) => void;
  onSpeakingChange: (speaking: boolean) => void;
  onVerseChange: (verse: number) => void;
  onMoodChange: (moodLabel: string | null) => void;
  onComplete: () => void;
  onError: (err: Error, currentVerse: number) => void;
  onExternalPause?: () => void;
  onExternalPlay?: () => void;
}

interface ScheduledChunkSpan {
  chunk: ChapterAudioChunk;
  startCtxTime: number;
  estimatedEndCtxTime: number;
  actualEndCtxTime: number | null;
  streamFinished: boolean;
  mood: VerseMood | null;
}

interface ScheduledNodeEntry {
  source: AudioBufferSourceNode;
  buffer: AudioBuffer;
  startCtxTime: number;
  span: ScheduledChunkSpan;
}

interface CachedPcmChunk {
  pcmBytes: Uint8Array;
  mood: VerseMood | null;
}

const SAMPLE_RATE = 24000;
const MAX_CACHED_CHUNKS = 24;
const PREFETCH_LOOKAHEAD_SEC = 25;

/**
 * Studio-grade gapless continuous Audio Bible player backed by Web Audio API +
 * raw L16 PCM streaming from `/api/audio/tts/stream`.
 *
 * - Smooth acoustic mastering chain (warmth low-shelf, vocal presence, softness high-shelf, master gain)
 * - Zero-pop fade-in and fade-out across play, pause, stop, and voice switches
 * - Instant 0ms live tone switching (`Auto Feel`, `Devotional`, `Storytelling`, `Reverent`, `Quiet Rest`)
 * - Gapless buffer rescheduling on live speed/tone changes (no overlap, no drift)
 * - Safe rapid voice switching via strict run-token cancellation
 * - Built-in one-tap voice preview sample playback
 */
export class ContinuousAudioPlayer {
  private ctx: AudioContext | null = null;
  private lowShelfFilter: BiquadFilterNode | null = null;
  private presenceFilter: BiquadFilterNode | null = null;
  private highShelfFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;

  private previewCtx: AudioContext | null = null;
  private previewLowShelf: BiquadFilterNode | null = null;
  private previewPresence: BiquadFilterNode | null = null;
  private previewHighShelf: BiquadFilterNode | null = null;
  private previewGain: GainNode | null = null;

  private activeNodes: ScheduledNodeEntry[] = [];
  private abortController: AbortController | null = null;
  private previewAbortController: AbortController | null = null;
  private previewSource: AudioBufferSourceNode | null = null;
  private progressTimer: number | null = null;

  private nextStartTime = 0;
  private userSpeed = 1;
  private activeTone: AudioReadingTone = "natural";
  private effectiveRate = 1;
  private paused = false;
  private stopped = true;
  private runToken = 0;
  private previewToken = 0;

  private scheduledSpans: ScheduledChunkSpan[] = [];
  private lastReportedVerse: number | null = null;
  private lastReportedMood: string | null = null;
  private locale: "en" | "ml" = "en";
  private pcmCache = new Map<string, CachedPcmChunk>();
  private previewCache = new Map<string, Uint8Array>();

  // Lock-screen & background playback elements
  private keepAliveEl: HTMLAudioElement | null = null;
  private mediaEl: HTMLAudioElement | null = null;
  private currentMediaObjectUrl: string | null = null;
  private usingMediaElement = false;
  private internalMediaAction = false;
  private activeMediaCallbacks: ContinuousAudioCallbacks | null = null;
  private activeMediaSpan: ScheduledChunkSpan | null = null;
  private mediaEndedResolve: (() => void) | null = null;

  private createSafeAudioContext(): AudioContext {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      return new AudioCtx({ sampleRate: SAMPLE_RATE });
    } catch {
      return new AudioCtx();
    }
  }

  private computeEffectiveRate(): number {
    const profile = getToneAcousticProfile(this.activeTone);
    return Math.max(0.5, Math.min(2, this.userSpeed * profile.rateMultiplier));
  }

  private ensureAudioGraph(): { ctx: AudioContext; inputNode: AudioNode; gainNode: GainNode } {
    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = this.createSafeAudioContext();

      this.lowShelfFilter = this.ctx.createBiquadFilter();
      this.lowShelfFilter.type = "lowshelf";
      this.lowShelfFilter.frequency.value = 180;

      this.presenceFilter = this.ctx.createBiquadFilter();
      this.presenceFilter.type = "peaking";
      this.presenceFilter.frequency.value = 2800;
      this.presenceFilter.Q.value = 1.1;

      this.highShelfFilter = this.ctx.createBiquadFilter();
      this.highShelfFilter.type = "highshelf";
      this.highShelfFilter.frequency.value = 6500;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.lowShelfFilter.connect(this.presenceFilter);
      this.presenceFilter.connect(this.highShelfFilter);
      this.highShelfFilter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.applyToneFilters(this.activeTone, true);
    }

    return {
      ctx: this.ctx,
      inputNode: this.lowShelfFilter!,
      gainNode: this.masterGain!,
    };
  }

  private ensurePreviewGraph(tone: AudioReadingTone): { ctx: AudioContext; inputNode: AudioNode } {
    if (!this.previewCtx || this.previewCtx.state === "closed") {
      this.previewCtx = this.createSafeAudioContext();
      this.previewLowShelf = this.previewCtx.createBiquadFilter();
      this.previewLowShelf.type = "lowshelf";
      this.previewLowShelf.frequency.value = 180;

      this.previewPresence = this.previewCtx.createBiquadFilter();
      this.previewPresence.type = "peaking";
      this.previewPresence.frequency.value = 2800;
      this.previewPresence.Q.value = 1.1;

      this.previewHighShelf = this.previewCtx.createBiquadFilter();
      this.previewHighShelf.type = "highshelf";
      this.previewHighShelf.frequency.value = 6500;

      this.previewGain = this.previewCtx.createGain();
      this.previewGain.gain.value = 1;

      this.previewLowShelf.connect(this.previewPresence);
      this.previewPresence.connect(this.previewHighShelf);
      this.previewHighShelf.connect(this.previewGain);
      this.previewGain.connect(this.previewCtx.destination);
    }

    const profile = getToneAcousticProfile(tone);
    const now = this.previewCtx.currentTime;
    this.previewLowShelf!.gain.setValueAtTime(profile.lowShelfDb, now);
    this.previewPresence!.gain.setValueAtTime(profile.presenceDb, now);
    this.previewHighShelf!.gain.setValueAtTime(profile.highShelfDb, now);
    this.previewGain!.gain.setValueAtTime(profile.gainLevel, now);

    return { ctx: this.previewCtx, inputNode: this.previewLowShelf! };
  }

  private applyToneFilters(tone: AudioReadingTone, immediate = false): void {
    if (!this.ctx || !this.lowShelfFilter || !this.presenceFilter || !this.highShelfFilter || !this.masterGain) {
      return;
    }
    const profile = getToneAcousticProfile(tone);
    const now = this.ctx.currentTime;
    const tc = 0.08;
    if (immediate) {
      this.lowShelfFilter.gain.setValueAtTime(profile.lowShelfDb, now);
      this.presenceFilter.gain.setValueAtTime(profile.presenceDb, now);
      this.highShelfFilter.gain.setValueAtTime(profile.highShelfDb, now);
    } else {
      this.lowShelfFilter.gain.setTargetAtTime(profile.lowShelfDb, now, tc);
      this.presenceFilter.gain.setTargetAtTime(profile.presenceDb, now, tc);
      this.highShelfFilter.gain.setTargetAtTime(profile.highShelfDb, now, tc);
    }
    if (!this.paused && !this.stopped) {
      this.masterGain.gain.setTargetAtTime(profile.gainLevel, now, 0.06);
    }
  }

  private fadeInMaster(): void {
    if (!this.ctx || !this.masterGain) return;
    const profile = getToneAcousticProfile(this.activeTone);
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(profile.gainLevel, now + 0.045);
    } catch {
      // Ignore gain scheduling race
    }
  }

  private fadeOutMaster(durationSec = 0.035): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + durationSec);
    } catch {
      // Ignore gain scheduling race
    }
  }

  public isPaused(): boolean {
    return this.paused && !this.stopped;
  }

  public isActive(): boolean {
    return !this.stopped;
  }

  public getCurrentVerse(): number | null {
    return this.lastReportedVerse;
  }

  public getActiveTone(): AudioReadingTone {
    return this.activeTone;
  }

  private ensureKeepAliveElement(): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    if (!this.keepAliveEl) {
      const url = getSilentKeepAliveWavUrl();
      if (!url) return null;
      const el = new Audio(url);
      el.loop = true;
      el.preload = "auto";
      el.volume = 1;
      el.setAttribute("playsinline", "");
      el.setAttribute("webkit-playsinline", "");
      this.keepAliveEl = el;
    }
    return this.keepAliveEl;
  }

  private startKeepAlive(): void {
    setBrowserAudioSessionPlayback(true);
    const el = this.ensureKeepAliveElement();
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => {
        // Browser may block autoplay outside gesture; retry on next gesture
      });
    }
  }

  private pauseKeepAlive(): void {
    if (!this.keepAliveEl) return;
    if (!this.keepAliveEl.paused) {
      try {
        this.keepAliveEl.pause();
      } catch {
        // Ignore
      }
    }
  }

  private ensureMediaElement(): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    if (!this.mediaEl) {
      const el = new Audio();
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      el.setAttribute("webkit-playsinline", "");
      const pitchEl = el as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      pitchEl.preservesPitch = true;
      pitchEl.webkitPreservesPitch = true;
      pitchEl.mozPreservesPitch = true;

      el.addEventListener("timeupdate", () => {
        if (!this.usingMediaElement || this.stopped || this.paused) return;
        const span = this.activeMediaSpan;
        const cb = this.activeMediaCallbacks;
        if (!span || !cb || !Number.isFinite(el.duration) || el.duration <= 0) return;
        const progress = Math.max(0, Math.min(0.9999, el.currentTime / el.duration));
        const verseNow = resolveVerseInChunk(span.chunk, progress);
        if (verseNow !== this.lastReportedVerse) {
          this.lastReportedVerse = verseNow;
          cb.onVerseChange(verseNow);
        }
      });

      el.addEventListener("pause", () => {
        if (this.internalMediaAction || this.stopped || !this.usingMediaElement) return;
        if (el.ended) return;
        if (!this.paused) {
          this.paused = true;
          this.pauseKeepAlive();
          this.activeMediaCallbacks?.onExternalPause?.();
        }
      });

      el.addEventListener("play", () => {
        if (this.internalMediaAction || this.stopped || !this.usingMediaElement) return;
        if (this.paused) {
          this.paused = false;
          this.activeMediaCallbacks?.onExternalPlay?.();
        }
      });

      el.addEventListener("ended", () => {
        const resolve = this.mediaEndedResolve;
        this.mediaEndedResolve = null;
        resolve?.();
      });

      el.addEventListener("error", () => {
        const resolve = this.mediaEndedResolve;
        this.mediaEndedResolve = null;
        resolve?.();
      });

      this.mediaEl = el;
    }
    return this.mediaEl;
  }

  private applyRateAndVolumeToMediaElement(): void {
    if (!this.mediaEl) return;
    const profile = getToneAcousticProfile(this.activeTone);
    try {
      this.mediaEl.playbackRate = this.effectiveRate;
      this.mediaEl.volume = Math.max(0, Math.min(1, profile.gainLevel));
    } catch {
      // Ignore unsupported range
    }
  }

  private revokeCurrentMediaUrl(): void {
    if (this.currentMediaObjectUrl) {
      try {
        URL.revokeObjectURL(this.currentMediaObjectUrl);
      } catch {
        // Ignore
      }
      this.currentMediaObjectUrl = null;
    }
  }

  private async fetchChunkPcmBytes(params: {
    chunk: ChapterAudioChunk;
    bookId: string;
    chapter: number;
    language: AudioBibleLanguage;
    prefs: AudioBiblePreferences;
    signal: AbortSignal;
    myToken: number;
  }): Promise<{ pcmBytes: Uint8Array; mood: VerseMood | null } | null> {
    const { chunk, bookId, chapter, language, prefs, signal, myToken } = params;
    const cacheKey = this.getCacheKey(bookId, chapter, language, prefs.voice, prefs.tone, chunk);
    const cached = this.pcmCache.get(cacheKey);
    if (cached) return cached;

    const resp = await fetch("/api/audio/tts/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        text: chunk.combinedText,
        language,
        voice: prefs.voice,
        tone: prefs.tone,
        bookId,
        chapter,
        verse: chunk.startVerse,
      }),
    });

    if (!resp.ok || !resp.body) {
      const errText = await resp.text().catch(() => "");
      throw new Error(errText || `Audio stream failed (${resp.status})`);
    }

    const headerMood = resp.headers.get("X-Audio-Mood") as VerseMood | null;
    const mood = headerMood && headerMood in VERSE_MOOD_LABELS ? headerMood : null;

    const reader = resp.body.getReader();
    let carry: Uint8Array | null = null;
    let checkedHeader = false;
    const parts: Uint8Array[] = [];
    let total = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (this.runToken !== myToken || signal.aborted) {
        void reader.cancel().catch(() => {});
        return null;
      }
      if (!value || value.byteLength === 0) continue;
      const payloadBytes = checkedHeader ? value : stripWavHeaderIfPresent(value);
      checkedHeader = true;
      const { evenBytes, remainder } = splitInt16PcmBytes(payloadBytes, carry);
      carry = remainder;
      if (evenBytes.byteLength === 0) continue;
      const copy = new Uint8Array(evenBytes.byteLength);
      copy.set(evenBytes);
      parts.push(copy);
      total += copy.byteLength;
    }

    if (total === 0) return null;
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
      merged.set(part, offset);
      offset += part.byteLength;
    }
    const entry: CachedPcmChunk = { pcmBytes: merged, mood };
    this.storeCache(cacheKey, entry);
    return entry;
  }

  private async playPcmViaMediaElement(params: {
    pcmBytes: Uint8Array;
    span: ScheduledChunkSpan;
    callbacks: ContinuousAudioCallbacks;
    myToken: number;
    onStarted?: () => void;
  }): Promise<boolean> {
    const { pcmBytes, span, callbacks, myToken, onStarted } = params;
    const el = this.ensureMediaElement();
    if (!el) return false;

    const wavUrl = createPcmWavObjectUrl(pcmBytes, SAMPLE_RATE);
    if (!wavUrl) return false;

    this.usingMediaElement = true;
    this.activeMediaSpan = span;
    this.activeMediaCallbacks = callbacks;
    this.revokeCurrentMediaUrl();
    this.currentMediaObjectUrl = wavUrl;

    this.internalMediaAction = true;
    try {
      el.src = wavUrl;
      this.applyRateAndVolumeToMediaElement();
      await el.play();
      // Pause silent keep-alive once real audio is actively driving the lock-screen session
      this.pauseKeepAlive();
    } catch {
      this.internalMediaAction = false;
      this.usingMediaElement = false;
      return false;
    }
    this.internalMediaAction = false;

    if (this.runToken !== myToken || this.stopped) return false;
    onStarted?.();

    await new Promise<void>((resolve) => {
      this.mediaEndedResolve = resolve;
    });

    // Restore silent keep-alive right after chunk finishes so the lock-screen session never drops
    if (this.runToken === myToken && !this.stopped && !this.paused) {
      this.startKeepAlive();
    }
    this.usingMediaElement = false;
    this.activeMediaSpan = null;
    return true;
  }

  private applyRateToActiveAndQueued(newRate: number): void {
    const safeRate = Math.max(0.5, Math.min(2, Number.isFinite(newRate) ? newRate : 1));
    if (Math.abs(safeRate - this.effectiveRate) < 0.001) return;
    const oldRate = this.effectiveRate;
    this.effectiveRate = safeRate;

    if (!this.ctx || this.activeNodes.length === 0) return;
    const now = this.ctx.currentTime;
    const { inputNode } = this.ensureAudioGraph();

    const stillPlaying: ScheduledNodeEntry[] = [];
    const futureEntries: ScheduledNodeEntry[] = [];

    for (const entry of this.activeNodes) {
      if (entry.startCtxTime <= now + 0.015) {
        try {
          entry.source.playbackRate.setTargetAtTime(safeRate, now, 0.02);
        } catch {
          // Node already ended
        }
        stillPlaying.push(entry);
      } else {
        try {
          entry.source.onended = null;
          entry.source.stop();
          entry.source.disconnect();
        } catch {
          // Ignore
        }
        futureEntries.push(entry);
      }
    }

    let cursor = now + 0.02;
    if (stillPlaying.length > 0) {
      const tail = stillPlaying[stillPlaying.length - 1];
      const elapsedOnTail = Math.max(0, (now - tail.startCtxTime) * oldRate);
      const remainingBufferSec = Math.max(0, tail.buffer.duration - elapsedOnTail);
      cursor = now + remainingBufferSec / safeRate;
      tail.span.actualEndCtxTime = cursor;
    }

    const rebuilt: ScheduledNodeEntry[] = [...stillPlaying];
    const spanEndUpdates = new Map<ScheduledChunkSpan, number>();
    if (stillPlaying.length > 0) {
      const tail = stillPlaying[stillPlaying.length - 1];
      spanEndUpdates.set(tail.span, cursor);
    }

    for (const old of futureEntries) {
      const source = this.ctx.createBufferSource();
      source.buffer = old.buffer;
      source.playbackRate.value = safeRate;
      source.connect(inputNode);

      const startAt = Math.max(now + 0.02, cursor);
      const dur = old.buffer.duration / safeRate;
      cursor = startAt + dur;

      if (!spanEndUpdates.has(old.span) && !stillPlaying.some((n) => n.span === old.span)) {
        old.span.startCtxTime = startAt;
      }
      spanEndUpdates.set(old.span, cursor);

      const nextEntry: ScheduledNodeEntry = {
        source,
        buffer: old.buffer,
        startCtxTime: startAt,
        span: old.span,
      };
      source.onended = () => {
        this.activeNodes = this.activeNodes.filter((n) => n !== nextEntry);
        source.disconnect();
      };
      source.start(startAt);
      rebuilt.push(nextEntry);
    }

    for (const [span, newEnd] of spanEndUpdates.entries()) {
      span.actualEndCtxTime = newEnd;
    }

    this.activeNodes = rebuilt;
    this.nextStartTime = Math.max(now + 0.02, cursor);
  }

  public setPlaybackRate(rate: number): void {
    this.userSpeed = Math.max(0.5, Math.min(2, Number.isFinite(rate) ? rate : 1));
    this.effectiveRate = this.computeEffectiveRate();
    if (this.mediaEl) {
      try {
        this.mediaEl.playbackRate = this.effectiveRate;
      } catch {
        // Ignore
      }
    }
    this.applyRateToActiveAndQueued(this.effectiveRate);
  }

  public setTone(tone: AudioReadingTone): void {
    this.activeTone = tone;
    this.applyToneFilters(tone, false);
    this.effectiveRate = this.computeEffectiveRate();
    this.applyRateAndVolumeToMediaElement();
    this.applyRateToActiveAndQueued(this.effectiveRate);
  }

  public async pause(): Promise<void> {
    if (this.stopped || this.paused) return;
    this.paused = true;
    this.pauseKeepAlive();

    if (this.usingMediaElement && this.mediaEl) {
      this.internalMediaAction = true;
      try {
        this.mediaEl.pause();
      } catch {
        // Ignore
      }
      this.internalMediaAction = false;
    }

    this.fadeOutMaster(0.03);
    if (this.ctx && this.ctx.state === "running") {
      try {
        await new Promise((r) => window.setTimeout(r, 32));
        if (this.paused && this.ctx.state === "running") {
          await this.ctx.suspend();
        }
      } catch {
        // Ignore suspend errors
      }
    }
  }

  public async resume(): Promise<boolean> {
    if (this.stopped || !this.paused) return false;
    this.paused = false;
    setBrowserAudioSessionPlayback(true);

    if (this.usingMediaElement && this.mediaEl) {
      this.internalMediaAction = true;
      try {
        this.applyRateAndVolumeToMediaElement();
        await this.mediaEl.play();
        this.internalMediaAction = false;
        return true;
      } catch {
        this.internalMediaAction = false;
        return false;
      }
    }

    this.startKeepAlive();
    if (this.ctx && this.ctx.state === "suspended") {
      try {
        await this.ctx.resume();
        this.fadeInMaster();
        return true;
      } catch {
        return false;
      }
    }
    this.fadeInMaster();
    return true;
  }

  public stopPreview(): void {
    this.previewToken += 1;
    this.previewAbortController?.abort();
    this.previewAbortController = null;
    if (this.previewSource) {
      try {
        this.previewSource.onended = null;
        this.previewSource.stop();
        this.previewSource.disconnect();
      } catch {
        // Already ended
      }
      this.previewSource = null;
    }
  }

  public stop(options?: { preserveSession?: boolean }): void {
    const preserveSession = Boolean(options?.preserveSession);
    this.runToken += 1;
    this.stopped = true;
    this.paused = false;
    this.stopPreview();

    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    this.abortController?.abort();
    this.abortController = null;

    if (preserveSession) {
      this.startKeepAlive();
    } else {
      this.pauseKeepAlive();
      setBrowserAudioSessionPlayback(false);
    }

    if (this.mediaEndedResolve) {
      const resolve = this.mediaEndedResolve;
      this.mediaEndedResolve = null;
      resolve();
    }
    if (this.mediaEl) {
      this.internalMediaAction = true;
      try {
        this.mediaEl.pause();
        this.mediaEl.removeAttribute("src");
        this.mediaEl.load();
      } catch {
        // Ignore
      }
      this.internalMediaAction = false;
    }
    this.usingMediaElement = false;
    this.activeMediaSpan = null;
    this.activeMediaCallbacks = null;
    this.revokeCurrentMediaUrl();

    this.fadeOutMaster(0.025);
    const nodesToStop = this.activeNodes;
    this.activeNodes = [];
    for (const entry of nodesToStop) {
      try {
        entry.source.onended = null;
        entry.source.stop();
        entry.source.disconnect();
      } catch {
        // Already ended
      }
    }

    this.scheduledSpans = [];
    this.lastReportedVerse = null;
    this.lastReportedMood = null;
    this.nextStartTime = 0;
  }

  public dispose(): void {
    this.stop({ preserveSession: false });
    if (this.keepAliveEl) {
      try {
        this.keepAliveEl.pause();
        this.keepAliveEl.removeAttribute("src");
        this.keepAliveEl.load();
      } catch {
        // Ignore
      }
      this.keepAliveEl = null;
    }
    if (this.mediaEl) {
      try {
        this.mediaEl.pause();
        this.mediaEl.removeAttribute("src");
        this.mediaEl.load();
      } catch {
        // Ignore
      }
      this.mediaEl = null;
    }
    if (this.ctx && this.ctx.state !== "closed") {
      void this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.lowShelfFilter = null;
    this.presenceFilter = null;
    this.highShelfFilter = null;
    this.masterGain = null;
    if (this.previewCtx && this.previewCtx.state !== "closed") {
      void this.previewCtx.close().catch(() => {});
    }
    this.previewCtx = null;
    this.previewLowShelf = null;
    this.previewPresence = null;
    this.previewHighShelf = null;
    this.previewGain = null;
    this.pcmCache.clear();
    this.previewCache.clear();
  }

  private getCacheKey(
    bookId: string,
    chapter: number,
    language: AudioBibleLanguage,
    voice: AudioVoiceId,
    tone: AudioReadingTone,
    chunk: ChapterAudioChunk
  ): string {
    return `${bookId}:${chapter}:${language}:${voice}:${tone}:${chunk.startVerse}-${chunk.endVerse}:${fingerprintText(chunk.combinedText)}`;
  }

  private storeCache(key: string, entry: CachedPcmChunk): void {
    if (this.pcmCache.has(key)) this.pcmCache.delete(key);
    this.pcmCache.set(key, entry);
    if (this.pcmCache.size > MAX_CACHED_CHUNKS) {
      const oldestKey = this.pcmCache.keys().next().value;
      if (oldestKey !== undefined) this.pcmCache.delete(oldestKey);
    }
  }

  private decodePcmToBuffer(ctx: AudioContext, evenBytes: Uint8Array): AudioBuffer | null {
    const sampleCount = Math.floor(evenBytes.byteLength / 2);
    if (sampleCount === 0) return null;
    const aligned = new ArrayBuffer(sampleCount * 2);
    const alignedBytes = new Uint8Array(aligned);
    alignedBytes.set(evenBytes.subarray(0, sampleCount * 2));
    const int16 = new Int16Array(aligned);
    const audioBuffer = ctx.createBuffer(1, sampleCount, SAMPLE_RATE);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channelData[i] = int16[i] / 32768;
    }
    return audioBuffer;
  }

  private schedulePcmBuffer(
    ctx: AudioContext,
    inputNode: AudioNode,
    evenBytes: Uint8Array,
    span: ScheduledChunkSpan,
    onFirstNode?: () => void
  ): { duration: number; endTime: number; source: AudioBufferSourceNode } | null {
    const audioBuffer = this.decodePcmToBuffer(ctx, evenBytes);
    if (!audioBuffer) return null;

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = this.effectiveRate;
    source.connect(inputNode);

    const startAt = Math.max(ctx.currentTime + 0.04, this.nextStartTime);
    const playedDuration = audioBuffer.duration / this.effectiveRate;
    this.nextStartTime = startAt + playedDuration;

    const entry: ScheduledNodeEntry = {
      source,
      buffer: audioBuffer,
      startCtxTime: startAt,
      span,
    };
    this.activeNodes.push(entry);
    source.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== entry);
      source.disconnect();
    };
    source.start(startAt);
    onFirstNode?.();

    return { duration: playedDuration, endTime: this.nextStartTime, source };
  }

  public async previewVoice(params: {
    voice: AudioVoiceId;
    tone: AudioReadingTone;
    language: AudioBibleLanguage;
    speed?: number;
    onStateChange?: (playing: boolean) => void;
    onFallback?: () => void;
  }): Promise<void> {
    const { voice, tone, language, speed = 1, onStateChange, onFallback } = params;
    this.stopPreview();
    const myPreviewToken = this.previewToken;
    const abortCtrl = new AbortController();
    this.previewAbortController = abortCtrl;

    onStateChange?.(true);
    try {
      // Use an isolated AudioContext for voice previews so auditioning a voice
      // never resumes or overlaps a paused chapter's playback position.
      const { ctx, inputNode } = this.ensurePreviewGraph(tone);
      if (ctx.state === "suspended") await ctx.resume();

      const previewKey = `${language}:${voice}:${tone}`;
      let pcmBytes = this.previewCache.get(previewKey);

      if (!pcmBytes) {
        const resp = await fetch("/api/audio/tts/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortCtrl.signal,
          body: JSON.stringify({
            text: buildVoicePreviewText(language),
            language,
            voice,
            tone,
            bookId: "PSA",
            chapter: 23,
            verse: 1,
          }),
        });
        if (!resp.ok || !resp.body) {
          throw new Error(`Preview failed (${resp.status})`);
        }
        const reader = resp.body.getReader();
        let carry: Uint8Array | null = null;
        let checkedHeader = false;
        const parts: Uint8Array[] = [];
        let total = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (this.previewToken !== myPreviewToken || abortCtrl.signal.aborted) {
            void reader.cancel().catch(() => {});
            return;
          }
          if (!value || value.byteLength === 0) continue;
          const payloadBytes = checkedHeader ? value : stripWavHeaderIfPresent(value);
          checkedHeader = true;
          const { evenBytes, remainder } = splitInt16PcmBytes(payloadBytes, carry);
          carry = remainder;
          if (evenBytes.byteLength === 0) continue;
          const copy = new Uint8Array(evenBytes.byteLength);
          copy.set(evenBytes);
          parts.push(copy);
          total += copy.byteLength;
        }
        if (total === 0) throw new Error("Empty preview stream");
        pcmBytes = new Uint8Array(total);
        let offset = 0;
        for (const p of parts) {
          pcmBytes.set(p, offset);
          offset += p.byteLength;
        }
        this.previewCache.set(previewKey, pcmBytes);
      }

      if (this.previewToken !== myPreviewToken || abortCtrl.signal.aborted) return;

      const audioBuffer = this.decodePcmToBuffer(ctx, pcmBytes);
      if (!audioBuffer) throw new Error("Invalid preview PCM");
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      const profile = getToneAcousticProfile(tone);
      source.playbackRate.value = Math.max(0.5, Math.min(2, speed * profile.rateMultiplier));
      source.connect(inputNode);
      this.previewSource = source;
      source.onended = () => {
        if (this.previewSource === source) this.previewSource = null;
        source.disconnect();
        if (this.previewToken === myPreviewToken) onStateChange?.(false);
      };
      source.start();
    } catch {
      if (this.previewToken !== myPreviewToken || abortCtrl.signal.aborted) return;
      onStateChange?.(false);
      onFallback?.();
    }
  }

  public async playChapter(params: {
    verses: ReadonlyArray<AudioVerseItem>;
    bookId: string;
    chapter: number;
    language: AudioBibleLanguage;
    locale: "en" | "ml";
    prefs: AudioBiblePreferences;
    rate: number;
    startFromVerse?: number | null;
    callbacks: ContinuousAudioCallbacks;
  }): Promise<void> {
    const { verses, bookId, chapter, language, locale, prefs, rate, startFromVerse, callbacks } = params;
    this.stop({ preserveSession: true });

    const chunks = buildChapterAudioChunks(verses, {
      language,
      startFromVerse,
      firstChunkMaxChars: 1100,
      maxCharsPerChunk: 1600,
      maxVersesPerChunk: 8,
    });
    if (chunks.length === 0) {
      this.pauseKeepAlive();
      setBrowserAudioSessionPlayback(false);
      callbacks.onComplete();
      return;
    }

    this.stopped = false;
    this.paused = false;
    this.locale = locale;
    this.userSpeed = Math.max(0.5, Math.min(2, rate));
    this.activeTone = prefs.tone;
    this.effectiveRate = this.computeEffectiveRate();

    // Immediately claim playback audioSession & start looping silent keep-alive
    // inside the user gesture so iOS/Android preserve background playback on lock.
    this.startKeepAlive();
    this.ensureMediaElement();

    const myToken = this.runToken;
    const abortCtrl = new AbortController();
    this.abortController = abortCtrl;

    let ctx: AudioContext | null = null;
    let inputNode: AudioNode | null = null;
    try {
      const graph = this.ensureAudioGraph();
      ctx = graph.ctx;
      inputNode = graph.inputNode;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      this.applyToneFilters(prefs.tone, true);
      this.fadeInMaster();
    } catch {
      ctx = null;
      inputNode = null;
    }

    this.nextStartTime = ctx ? ctx.currentTime + 0.05 : 0;
    this.lastReportedVerse = chunks[0].startVerse;
    callbacks.onSpeakingChange(true);
    callbacks.onVerseChange(chunks[0].startVerse);
    callbacks.onLoadingChange(true);

    let allStreamsDone = false;
    let firstAudioStarted = false;
    let prefetchedNext: Promise<{ pcmBytes: Uint8Array; mood: VerseMood | null } | null> | null =
      null;

    const startProgressLoop = () => {
      if (!ctx || this.progressTimer !== null) return;
      const activeCtx = ctx;
      this.progressTimer = window.setInterval(() => {
        if (this.runToken !== myToken || this.stopped || this.paused || this.usingMediaElement) {
          return;
        }
        const now = activeCtx.currentTime;

        let activeSpan: ScheduledChunkSpan | undefined;
        for (const span of this.scheduledSpans) {
          const spanEnd =
            span.streamFinished && span.actualEndCtxTime !== null
              ? span.actualEndCtxTime
              : Math.max(span.estimatedEndCtxTime, span.actualEndCtxTime ?? 0);
          if (now >= span.startCtxTime && now < spanEnd) {
            activeSpan = span;
            break;
          }
        }
        if (!activeSpan && this.scheduledSpans.length > 0) {
          const last = this.scheduledSpans[this.scheduledSpans.length - 1];
          if (now >= last.startCtxTime) activeSpan = last;
        }

        if (activeSpan) {
          const spanEnd =
            activeSpan.streamFinished && activeSpan.actualEndCtxTime !== null
              ? activeSpan.actualEndCtxTime
              : Math.max(activeSpan.estimatedEndCtxTime, activeSpan.actualEndCtxTime ?? 0);
          const totalDur = Math.max(0.5, spanEnd - activeSpan.startCtxTime);
          const progress = Math.max(0, Math.min(0.9999, (now - activeSpan.startCtxTime) / totalDur));
          const verseNow = resolveVerseInChunk(activeSpan.chunk, progress);
          if (verseNow !== this.lastReportedVerse) {
            this.lastReportedVerse = verseNow;
            callbacks.onVerseChange(verseNow);
          }
          if (activeSpan.mood) {
            const label = VERSE_MOOD_LABELS[activeSpan.mood]?.[this.locale] ?? null;
            if (label !== this.lastReportedMood) {
              this.lastReportedMood = label;
              callbacks.onMoodChange(label);
            }
          }
        }

        if (allStreamsDone && this.activeNodes.length === 0 && now >= this.nextStartTime - 0.05) {
          this.stop({ preserveSession: true });
          callbacks.onSpeakingChange(false);
          callbacks.onLoadingChange(false);
          callbacks.onComplete();
        }
      }, 180);
    };

    const waitForWebAudioDrain = async () => {
      if (!ctx) return;
      while (
        this.runToken === myToken &&
        !this.stopped &&
        !abortCtrl.signal.aborted &&
        (this.paused || this.activeNodes.length > 0)
      ) {
        await new Promise((r) => window.setTimeout(r, 120));
      }
    };

    try {
      let playedAnyViaMediaElement = false;

      for (let i = 0; i < chunks.length; i++) {
        if (this.runToken !== myToken || abortCtrl.signal.aborted) return;

        const chunk = chunks[i];
        const cacheKey = this.getCacheKey(bookId, chapter, language, prefs.voice, prefs.tone, chunk);
        const estimatedSec =
          estimateChunkSecondsAtNormalRate(chunk.combinedText, language) / this.effectiveRate;

        const span: ScheduledChunkSpan = {
          chunk,
          startCtxTime: ctx ? Math.max(ctx.currentTime + 0.04, this.nextStartTime) : 0,
          estimatedEndCtxTime:
            (ctx ? Math.max(ctx.currentTime + 0.04, this.nextStartTime) : 0) + estimatedSec,
          actualEndCtxTime: null,
          streamFinished: false,
          mood: null,
        };
        this.scheduledSpans.push(span);

        const isHidden =
          typeof document !== "undefined" && document.visibilityState === "hidden";
        const cached = this.pcmCache.get(cacheKey);
        const shouldUseMediaElement =
          Boolean(cached) || isHidden || i > 0 || !ctx || !inputNode || playedAnyViaMediaElement;

        if (shouldUseMediaElement) {
          // Ensure any prior Web Audio streaming chunk finishes cleanly before switching to <audio>
          if (!playedAnyViaMediaElement && this.activeNodes.length > 0) {
            await waitForWebAudioDrain();
            if (this.runToken !== myToken || abortCtrl.signal.aborted) return;
          }

          let chunkData: { pcmBytes: Uint8Array; mood: VerseMood | null } | null = null;
          if (cached) {
            chunkData = cached;
            prefetchedNext = null;
          } else if (prefetchedNext) {
            chunkData = await prefetchedNext;
            prefetchedNext = null;
          } else {
            chunkData = await this.fetchChunkPcmBytes({
              chunk,
              bookId,
              chapter,
              language,
              prefs,
              signal: abortCtrl.signal,
              myToken,
            });
          }

          if (this.runToken !== myToken || abortCtrl.signal.aborted) return;
          if (!chunkData || chunkData.pcmBytes.byteLength < 2) {
            throw new Error("Audio stream returned no playable audio.");
          }

          span.mood = chunkData.mood;
          span.streamFinished = true;
          if (chunkData.mood) {
            const label = VERSE_MOOD_LABELS[chunkData.mood]?.[this.locale] ?? null;
            if (label !== this.lastReportedMood) {
              this.lastReportedMood = label;
              callbacks.onMoodChange(label);
            }
          }

          // Prefetch the very next chunk immediately while the current chunk plays on <audio>,
          // guaranteeing zero-gap transitions even when the phone screen is locked!
          if (i + 1 < chunks.length) {
            const nextChunk = chunks[i + 1];
            const nextKey = this.getCacheKey(
              bookId,
              chapter,
              language,
              prefs.voice,
              prefs.tone,
              nextChunk
            );
            if (!this.pcmCache.has(nextKey)) {
              prefetchedNext = this.fetchChunkPcmBytes({
                chunk: nextChunk,
                bookId,
                chapter,
                language,
                prefs,
                signal: abortCtrl.signal,
                myToken,
              }).catch(() => null);
            }
          }

          if (chunk.startVerse !== this.lastReportedVerse) {
            this.lastReportedVerse = chunk.startVerse;
            callbacks.onVerseChange(chunk.startVerse);
          }

          const played = await this.playPcmViaMediaElement({
            pcmBytes: chunkData.pcmBytes,
            span,
            callbacks,
            myToken,
            onStarted: () => {
              if (!firstAudioStarted) {
                firstAudioStarted = true;
                callbacks.onLoadingChange(false);
              }
            },
          });

          if (this.runToken !== myToken || abortCtrl.signal.aborted) return;
          if (played) {
            playedAnyViaMediaElement = true;
            continue;
          }
          // If native <audio> playback was blocked, fall back gracefully to Web Audio below
          if (!ctx || !inputNode) {
            throw new Error("Audio playback element unavailable.");
          }
          const scheduledFallback = this.schedulePcmBuffer(
            ctx,
            inputNode,
            chunkData.pcmBytes,
            span,
            () => {
              if (!firstAudioStarted) {
                firstAudioStarted = true;
                callbacks.onLoadingChange(false);
                startProgressLoop();
              }
            }
          );
          if (scheduledFallback) {
            span.actualEndCtxTime = scheduledFallback.endTime;
            span.startCtxTime = scheduledFallback.endTime - scheduledFallback.duration;
          }
          continue;
        }

        // Foreground uncached first chunk: stream directly into Web Audio for instant first-word latency
        if (!ctx || !inputNode) continue;
        const streamCtx = ctx;
        const streamInput = inputNode;
        while (
          this.runToken === myToken &&
          !abortCtrl.signal.aborted &&
          (this.paused || this.nextStartTime - streamCtx.currentTime > PREFETCH_LOOKAHEAD_SEC)
        ) {
          await new Promise((r) => window.setTimeout(r, 250));
        }
        if (this.runToken !== myToken || abortCtrl.signal.aborted) return;

        const resp = await fetch("/api/audio/tts/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortCtrl.signal,
          body: JSON.stringify({
            text: chunk.combinedText,
            language,
            voice: prefs.voice,
            tone: prefs.tone,
            bookId,
            chapter,
            verse: chunk.startVerse,
          }),
        });

        if (!resp.ok || !resp.body) {
          const errText = await resp.text().catch(() => "");
          throw new Error(errText || `Audio stream failed (${resp.status})`);
        }

        const headerMood = resp.headers.get("X-Audio-Mood") as VerseMood | null;
        if (headerMood && headerMood in VERSE_MOOD_LABELS) {
          span.mood = headerMood;
          const label = VERSE_MOOD_LABELS[headerMood][this.locale];
          this.lastReportedMood = label;
          callbacks.onMoodChange(label);
        }

        const reader = resp.body.getReader();
        let carry: Uint8Array | null = null;
        let checkedHeader = false;
        const collectedParts: Uint8Array[] = [];
        let chunkFirstScheduled = false;
        let totalCollectedBytes = 0;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (this.runToken !== myToken || abortCtrl.signal.aborted) {
            void reader.cancel().catch(() => {});
            return;
          }
          if (!value || value.byteLength === 0) continue;

          const payloadBytes = checkedHeader ? value : stripWavHeaderIfPresent(value);
          checkedHeader = true;
          const { evenBytes, remainder } = splitInt16PcmBytes(payloadBytes, carry);
          carry = remainder;
          if (evenBytes.byteLength === 0) continue;

          const copyForCache = new Uint8Array(evenBytes.byteLength);
          copyForCache.set(evenBytes);
          collectedParts.push(copyForCache);
          totalCollectedBytes += copyForCache.byteLength;

          const scheduled = this.schedulePcmBuffer(streamCtx, streamInput, evenBytes, span, () => {
            if (!chunkFirstScheduled) {
              chunkFirstScheduled = true;
              span.startCtxTime = Math.max(
                streamCtx.currentTime,
                this.nextStartTime - evenBytes.byteLength / 2 / SAMPLE_RATE / this.effectiveRate
              );
              span.estimatedEndCtxTime = span.startCtxTime + estimatedSec;
            }
            if (!firstAudioStarted) {
              firstAudioStarted = true;
              callbacks.onLoadingChange(false);
              startProgressLoop();
            }
          });
          if (scheduled) {
            span.actualEndCtxTime = scheduled.endTime;
          }
        }

        span.streamFinished = true;
        if (totalCollectedBytes > 0) {
          const merged = new Uint8Array(totalCollectedBytes);
          let offset = 0;
          for (const part of collectedParts) {
            merged.set(part, offset);
            offset += part.byteLength;
          }
          this.storeCache(cacheKey, { pcmBytes: merged, mood: span.mood });
        }

        // Kick off prefetch for chunk 1 immediately while chunk 0 finishes playing
        if (i + 1 < chunks.length) {
          const nextChunk = chunks[i + 1];
          const nextKey = this.getCacheKey(
            bookId,
            chapter,
            language,
            prefs.voice,
            prefs.tone,
            nextChunk
          );
          if (!this.pcmCache.has(nextKey)) {
            prefetchedNext = this.fetchChunkPcmBytes({
              chunk: nextChunk,
              bookId,
              chapter,
              language,
              prefs,
              signal: abortCtrl.signal,
              myToken,
            }).catch(() => null);
          }
        }
      }

      allStreamsDone = true;
      callbacks.onLoadingChange(false);
      if (!firstAudioStarted && this.runToken === myToken) {
        throw new Error("Audio stream returned no playable audio.");
      }

      // If every chunk played via native <audio>, complete immediately without waiting on setInterval!
      if (playedAnyViaMediaElement && this.activeNodes.length === 0 && this.runToken === myToken) {
        this.stop({ preserveSession: true });
        callbacks.onSpeakingChange(false);
        callbacks.onLoadingChange(false);
        callbacks.onComplete();
      }
    } catch (err) {
      if (this.runToken !== myToken || abortCtrl.signal.aborted) return;
      const resumeVerse = this.lastReportedVerse ?? chunks[0].startVerse;
      this.stop({ preserveSession: false });
      callbacks.onLoadingChange(false);
      callbacks.onError(
        err instanceof Error ? err : new Error("Continuous audio stream failed"),
        resumeVerse
      );
    }
  }
}
