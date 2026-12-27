import {
  buildChapterAudioChunks,
  buildVoicePreviewText,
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
  onProgressChange?: (positionSeconds: number, durationSeconds: number) => void;
}

interface CachedPcmChunk {
  pcmBytes: Uint8Array;
  mood: VerseMood | null;
}

const SAMPLE_RATE = 24000;
const MAX_CACHED_CHUNKS = 32;

/**
 * Lock-screen-first continuous Audio Bible player powered by a SINGLE
 * persistent, synchronously unlocked HTMLAudioElement (<audio playsinline>).
 *
 * Why a single persistent <audio> element instead of Web Audio AudioContext?
 * - Mobile OSes (iOS Safari, Android Chrome, installed PWAs) suspend Web Audio
 *   AudioContext shortly after the screen locks, killing playback.
 * - A real <audio playsinline> element unlocked synchronously inside the user's
 *   tap gesture keeps playing reliably with the screen locked, phone in pocket,
 *   earbuds connected, or screen muted (with navigator.audioSession = "playback").
 * - Swapping src directly to the next prefetched WAV Blob URL (without calling
 *   removeAttribute("src") or load()) preserves the unlock token and lock-screen
 *   Now Playing card seamlessly across chunks and across chapters.
 */
export class ContinuousAudioPlayer {
  private mediaEl: HTMLAudioElement | null = null;
  private currentMediaObjectUrl: string | null = null;
  private previousMediaObjectUrl: string | null = null;
  private mediaUnlocked = false;
  private internalMediaAction = false;
  private playingRealChunk = false;
  private mediaEndedResolve: (() => void) | null = null;

  private activeCallbacks: ContinuousAudioCallbacks | null = null;
  private activeChunk: ChapterAudioChunk | null = null;
  private abortController: AbortController | null = null;

  private previewCtx: AudioContext | null = null;
  private previewSource: AudioBufferSourceNode | null = null;
  private previewAbortController: AbortController | null = null;

  private userSpeed = 1;
  private activeTone: AudioReadingTone = "natural";
  private effectiveRate = 1;
  private paused = false;
  private stopped = true;
  private runToken = 0;
  private previewToken = 0;

  private lastReportedVerse: number | null = null;
  private lastReportedMood: string | null = null;
  private locale: "en" | "ml" = "en";
  private pcmCache = new Map<string, CachedPcmChunk>();
  private previewCache = new Map<string, Uint8Array>();

  private computeEffectiveRate(): number {
    const profile = getToneAcousticProfile(this.activeTone);
    return Math.max(0.5, Math.min(2, this.userSpeed * profile.rateMultiplier));
  }

  private ensureMediaElement(): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    if (!this.mediaEl) {
      const el = new Audio();
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      el.setAttribute("webkit-playsinline", "");

      // Preserve natural voice pitch when user adjusts speed (0.5x – 2.0x)
      const pitchEl = el as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      pitchEl.preservesPitch = true;
      pitchEl.webkitPreservesPitch = true;
      pitchEl.mozPreservesPitch = true;

      el.addEventListener("timeupdate", () => {
        if (!this.playingRealChunk || this.stopped || this.paused) return;
        const chunk = this.activeChunk;
        const cb = this.activeCallbacks;
        if (!chunk || !cb || !Number.isFinite(el.duration) || el.duration <= 0) return;

        const progress = Math.max(0, Math.min(0.9999, el.currentTime / el.duration));
        const verseNow = resolveVerseInChunk(chunk, progress);
        if (verseNow !== this.lastReportedVerse) {
          this.lastReportedVerse = verseNow;
          cb.onVerseChange(verseNow);
        }
        cb.onProgressChange?.(el.currentTime, el.duration);
      });

      el.addEventListener("pause", () => {
        if (this.internalMediaAction || this.stopped || !this.playingRealChunk) return;
        if (el.ended) return;
        if (!this.paused) {
          this.paused = true;
          this.activeCallbacks?.onExternalPause?.();
        }
      });

      el.addEventListener("play", () => {
        if (this.internalMediaAction || this.stopped || !this.playingRealChunk) return;
        if (this.paused) {
          this.paused = false;
          this.activeCallbacks?.onExternalPlay?.();
        }
      });

      el.addEventListener("ended", () => {
        if (!this.playingRealChunk) return;
        const resolve = this.mediaEndedResolve;
        this.mediaEndedResolve = null;
        resolve?.();
      });

      el.addEventListener("error", () => {
        if (!this.playingRealChunk) return;
        const resolve = this.mediaEndedResolve;
        this.mediaEndedResolve = null;
        resolve?.();
      });

      this.mediaEl = el;
    }
    return this.mediaEl;
  }

  /**
   * Unlocks the SINGLE persistent <audio> element synchronously inside the user
   * tap gesture (before any `await`). On iOS Safari and Android Chrome, this
   * grants permanent permission for subsequent async chunk & next-chapter swaps
   * even while the phone screen is locked.
   */
  private unlockOrKeepAliveSynchronously(): void {
    setBrowserAudioSessionPlayback(true);
    const el = this.ensureMediaElement();
    if (!el) return;

    const silentUrl = getSilentKeepAliveWavUrl();
    if (!silentUrl) return;

    this.playingRealChunk = false;
    this.internalMediaAction = true;
    try {
      el.loop = true;
      el.volume = 1;
      el.src = silentUrl;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            this.mediaUnlocked = true;
          })
          .catch(() => {
            // Will retry on next user gesture
          });
      } else {
        this.mediaUnlocked = true;
      }
    } catch {
      // Ignore restricted autoplay errors
    } finally {
      this.internalMediaAction = false;
    }
  }

  private applyRateAndVolume(): void {
    if (!this.mediaEl) return;
    const profile = getToneAcousticProfile(this.activeTone);
    try {
      this.mediaEl.playbackRate = this.effectiveRate;
      this.mediaEl.volume = Math.max(0, Math.min(1, profile.gainLevel));
    } catch {
      // Ignore unsupported range
    }
  }

  private swapMediaObjectUrl(nextUrl: string): void {
    // Keep the previous Blob URL alive until the *following* chunk replaces it,
    // preventing premature revocation while the OS decoder drains tail frames.
    if (this.previousMediaObjectUrl) {
      try {
        URL.revokeObjectURL(this.previousMediaObjectUrl);
      } catch {
        // Ignore
      }
    }
    this.previousMediaObjectUrl = this.currentMediaObjectUrl;
    this.currentMediaObjectUrl = nextUrl;
  }

  private clearAllMediaObjectUrls(): void {
    if (this.previousMediaObjectUrl) {
      try {
        URL.revokeObjectURL(this.previousMediaObjectUrl);
      } catch {
        // Ignore
      }
      this.previousMediaObjectUrl = null;
    }
    if (this.currentMediaObjectUrl) {
      try {
        URL.revokeObjectURL(this.currentMediaObjectUrl);
      } catch {
        // Ignore
      }
      this.currentMediaObjectUrl = null;
    }
  }

  public isPaused(): boolean {
    return this.paused && !this.stopped;
  }

  public isActive(): boolean {
    return !this.stopped;
  }

  public isUnlockedForBackground(): boolean {
    return this.mediaUnlocked;
  }

  public primeMediaSession(): void {
    this.unlockOrKeepAliveSynchronously();
  }

  public getCurrentVerse(): number | null {
    return this.lastReportedVerse;
  }

  public getActiveTone(): AudioReadingTone {
    return this.activeTone;
  }

  public setPlaybackRate(rate: number): void {
    this.userSpeed = Math.max(0.5, Math.min(2, Number.isFinite(rate) ? rate : 1));
    this.effectiveRate = this.computeEffectiveRate();
    if (this.mediaEl && this.playingRealChunk) {
      try {
        this.mediaEl.playbackRate = this.effectiveRate;
      } catch {
        // Ignore
      }
    }
  }

  public setTone(tone: AudioReadingTone): void {
    this.activeTone = tone;
    this.effectiveRate = this.computeEffectiveRate();
    if (this.playingRealChunk) {
      this.applyRateAndVolume();
    }
  }

  public async pause(): Promise<void> {
    if (this.stopped || this.paused) return;
    this.paused = true;
    if (this.mediaEl) {
      this.internalMediaAction = true;
      try {
        this.mediaEl.pause();
      } catch {
        // Ignore
      }
      this.internalMediaAction = false;
    }
  }

  public async resume(): Promise<boolean> {
    if (this.stopped || !this.paused) return false;
    this.paused = false;
    setBrowserAudioSessionPlayback(true);
    if (!this.mediaEl) return false;

    this.internalMediaAction = true;
    try {
      if (this.playingRealChunk) {
        this.applyRateAndVolume();
      }
      await this.mediaEl.play();
      this.mediaUnlocked = true;
      this.internalMediaAction = false;
      return true;
    } catch {
      this.internalMediaAction = false;
      return false;
    }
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

    this.abortController?.abort();
    this.abortController = null;

    if (this.mediaEndedResolve) {
      const resolve = this.mediaEndedResolve;
      this.mediaEndedResolve = null;
      resolve();
    }

    this.playingRealChunk = false;
    this.activeChunk = null;

    if (preserveSession) {
      // Hold the unlock token & lock-screen session open on the SAME <audio> element
      // WITHOUT calling removeAttribute("src") or load().
      this.unlockOrKeepAliveSynchronously();
    } else {
      if (this.mediaEl) {
        this.internalMediaAction = true;
        try {
          this.mediaEl.pause();
        } catch {
          // Ignore
        }
        this.internalMediaAction = false;
      }
      setBrowserAudioSessionPlayback(false);
      this.clearAllMediaObjectUrls();
    }

    this.activeCallbacks = null;
    this.lastReportedVerse = null;
    this.lastReportedMood = null;
  }

  public dispose(): void {
    this.stop({ preserveSession: false });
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
      this.mediaEl = null;
      this.mediaUnlocked = false;
    }
    this.clearAllMediaObjectUrls();
    if (this.previewCtx && this.previewCtx.state !== "closed") {
      void this.previewCtx.close().catch(() => {});
    }
    this.previewCtx = null;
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
    let hash = 0x811c9dc5;
    for (let i = 0; i < chunk.combinedText.length; i++) {
      hash ^= chunk.combinedText.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    const fp = (hash >>> 0).toString(16).padStart(8, "0");
    return `${bookId}:${chapter}:${language}:${voice}:${tone}:${chunk.startVerse}-${chunk.endVerse}:${fp}`;
  }

  private storeCache(key: string, entry: CachedPcmChunk): void {
    if (this.pcmCache.has(key)) this.pcmCache.delete(key);
    this.pcmCache.set(key, entry);
    if (this.pcmCache.size > MAX_CACHED_CHUNKS) {
      const oldestKey = this.pcmCache.keys().next().value;
      if (oldestKey !== undefined) this.pcmCache.delete(oldestKey);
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
  }): Promise<CachedPcmChunk | null> {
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

  private async playChunkOnUnlockedElement(params: {
    pcmBytes: Uint8Array;
    chunk: ChapterAudioChunk;
    callbacks: ContinuousAudioCallbacks;
    myToken: number;
    onStarted?: () => void;
  }): Promise<boolean> {
    const { pcmBytes, chunk, callbacks, myToken, onStarted } = params;
    const el = this.ensureMediaElement();
    if (!el) return false;

    const wavUrl = createPcmWavObjectUrl(pcmBytes, SAMPLE_RATE);
    if (!wavUrl) return false;

    // Wait while explicitly paused before advancing to the next chunk
    while (this.paused && this.runToken === myToken && !this.stopped) {
      await new Promise((r) => window.setTimeout(r, 150));
    }
    if (this.runToken !== myToken || this.stopped) return false;

    this.activeChunk = chunk;
    this.activeCallbacks = callbacks;
    this.playingRealChunk = true;
    this.swapMediaObjectUrl(wavUrl);

    const attemptPlay = async () => {
      this.internalMediaAction = true;
      try {
        el.loop = false;
        el.src = wavUrl;
        this.applyRateAndVolume();
        await el.play();
        this.mediaUnlocked = true;
        return true;
      } catch {
        return false;
      } finally {
        this.internalMediaAction = false;
      }
    };

    let started = await attemptPlay();
    if (!started && this.runToken === myToken && !this.stopped && !this.paused) {
      // One brief retry in case the OS was switching audio route (e.g. Bluetooth / lock transition)
      await new Promise((r) => window.setTimeout(r, 120));
      if (this.runToken !== myToken || this.stopped || this.paused) return false;
      started = await attemptPlay();
    }

    if (!started) {
      this.playingRealChunk = false;
      return false;
    }

    if (this.runToken !== myToken || this.stopped) return false;
    onStarted?.();

    await new Promise<void>((resolve) => {
      this.mediaEndedResolve = resolve;
    });

    this.playingRealChunk = false;
    this.activeChunk = null;
    return true;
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.previewCtx || this.previewCtx.state === "closed") {
        this.previewCtx = new AudioCtx();
      }
      const ctx = this.previewCtx;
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

      const sampleCount = Math.floor(pcmBytes.byteLength / 2);
      const aligned = new ArrayBuffer(sampleCount * 2);
      new Uint8Array(aligned).set(pcmBytes.subarray(0, sampleCount * 2));
      const int16 = new Int16Array(aligned);
      const buffer = ctx.createBuffer(1, sampleCount, SAMPLE_RATE);
      const channelData = buffer.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) channelData[i] = int16[i] / 32768;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const profile = getToneAcousticProfile(tone);
      source.playbackRate.value = Math.max(0.5, Math.min(2, speed * profile.rateMultiplier));
      const gain = ctx.createGain();
      gain.gain.value = profile.gainLevel;
      source.connect(gain);
      gain.connect(ctx.destination);
      this.previewSource = source;
      source.onended = () => {
        if (this.previewSource === source) this.previewSource = null;
        source.disconnect();
        gain.disconnect();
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

    // Preserve the unlocked <audio> element synchronously right inside the tap gesture!
    this.stop({ preserveSession: true });

    // Use a compact first chunk (~1-3 verses) so native <audio> playback starts fast
    // right from the very first syllable, while subsequent chunks prefetch ahead seamlessly.
    const chunks = buildChapterAudioChunks(verses, {
      language,
      startFromVerse,
      firstChunkMaxChars: 420,
      maxCharsPerChunk: 1500,
      maxVersesPerChunk: 8,
    });
    if (chunks.length === 0) {
      this.stop({ preserveSession: false });
      callbacks.onComplete();
      return;
    }

    this.stopped = false;
    this.paused = false;
    this.locale = locale;
    this.userSpeed = Math.max(0.5, Math.min(2, rate));
    this.activeTone = prefs.tone;
    this.effectiveRate = this.computeEffectiveRate();
    this.activeCallbacks = callbacks;

    const myToken = this.runToken;
    const abortCtrl = new AbortController();
    this.abortController = abortCtrl;

    this.lastReportedVerse = chunks[0].startVerse;
    callbacks.onSpeakingChange(true);
    callbacks.onVerseChange(chunks[0].startVerse);
    callbacks.onLoadingChange(true);

    let firstAudioStarted = false;
    let prefetchedNext: Promise<CachedPcmChunk | null> | null = null;

    try {
      for (let i = 0; i < chunks.length; i++) {
        if (this.runToken !== myToken || abortCtrl.signal.aborted) return;

        const chunk = chunks[i];
        const cacheKey = this.getCacheKey(bookId, chapter, language, prefs.voice, prefs.tone, chunk);
        const cached = this.pcmCache.get(cacheKey);

        let chunkData: CachedPcmChunk | null = null;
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

        if (chunkData.mood) {
          const label = VERSE_MOOD_LABELS[chunkData.mood]?.[this.locale] ?? null;
          if (label !== this.lastReportedMood) {
            this.lastReportedMood = label;
            callbacks.onMoodChange(label);
          }
        }

        // Prefetch the very next chunk immediately while the current chunk plays on <audio>,
        // so chunk transitions have zero gap even with the phone locked in a pocket!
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

        const played = await this.playChunkOnUnlockedElement({
          pcmBytes: chunkData.pcmBytes,
          chunk,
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
        if (!played) {
          throw new Error("Unable to play audio stream on this device.");
        }
      }

      if (this.runToken === myToken) {
        // Hold session alive on the same <audio> element so Auto-Next / Repeat transitions
        // keep the lock-screen card unbroken!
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
