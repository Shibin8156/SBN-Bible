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
  isTransientAudioFetchError,
  setBrowserAudioSessionPlayback,
  shouldIgnoreMediaPauseEvent,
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

interface PreparedChunkUrl {
  chunkIndex: number;
  chunk: ChapterAudioChunk;
  wavUrl: string;
  mood: VerseMood | null;
}

const SAMPLE_RATE = 24000;
const MAX_CACHED_CHUNKS = 32;
const FETCH_RETRY_DELAYS_MS = [400, 900];

/**
 * Lock-screen-first continuous Audio Bible player powered by a SINGLE
 * persistent, DOM-mounted, synchronously unlocked HTMLAudioElement (<audio playsinline>).
 *
 * Key mobile lock-screen guarantees (iOS Safari, Android Chrome, installed PWAs):
 * - Mounted in document.body (visually hidden, not display:none) so mobile OSes
 *   keep its media pipeline prioritized when the screen locks.
 * - Prefetched next chunks are pre-encoded to Blob WAV URLs and swapped
 *   SYNCHRONOUSLY inside the `ended` event handler (0ms gap, no await) so the
 *   OS never tears down the background audio session between chunks.
 * - If a next chunk is still downloading when `ended` fires, or during chapter
 *   auto-advance, playback seamlessly flips to a tiny imperceptibly dithered
 *   keep-alive WAV loop until the real audio arrives.
 * - Guarded pause detection distinguishes real lock-screen/call/headphone pauses
 *   from transient pause events fired during `el.src` swaps.
 */
export class ContinuousAudioPlayer {
  private mediaEl: HTMLAudioElement | null = null;
  private currentMediaObjectUrl: string | null = null;
  private previousMediaObjectUrl: string | null = null;
  private mediaUnlocked = false;
  private transitioning = false;
  private ignorePauseUntilMs = 0;
  private transitionSeq = 0;
  private transitionTimer: number | null = null;
  private playingRealChunk = false;
  private activeChunkIndex = -1;
  private activeChunkStartedCb: (() => void) | null = null;

  private readyNext: PreparedChunkUrl | null = null;
  private mediaWaitResolve: ((outcome: "advanced" | "ended" | "error") => void) | null = null;
  private activeSessionContext: {
    myToken: number;
    callbacks: ContinuousAudioCallbacks;
    totalChunks: number;
  } | null = null;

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

  private nowMs(): number {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  private computeEffectiveRate(): number {
    const profile = getToneAcousticProfile(this.activeTone);
    return Math.max(0.5, Math.min(2, this.userSpeed * profile.rateMultiplier));
  }

  private beginInternalTransition(graceMs = 700): void {
    this.transitionSeq += 1;
    const seq = this.transitionSeq;
    this.transitioning = true;
    this.ignorePauseUntilMs = this.nowMs() + graceMs;
    if (this.transitionTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.transitionTimer);
      this.transitionTimer = null;
    }
    if (typeof window !== "undefined") {
      this.transitionTimer = window.setTimeout(() => {
        if (this.transitionSeq === seq) {
          this.transitioning = false;
          this.transitionTimer = null;
        }
      }, graceMs);
    }
  }

  private endInternalTransition(): void {
    if (this.transitionTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.transitionTimer);
      this.transitionTimer = null;
    }
    this.transitioning = false;
  }

  private reportMoodIfChanged(mood: VerseMood | null, cb: ContinuousAudioCallbacks): void {
    if (!mood) return;
    const label = VERSE_MOOD_LABELS[mood]?.[this.locale] ?? null;
    if (label !== this.lastReportedMood) {
      this.lastReportedMood = label;
      cb.onMoodChange(label);
    }
  }

  private clearReadyNext(): void {
    if (this.readyNext) {
      const url = this.readyNext.wavUrl;
      this.readyNext = null;
      if (url && url !== this.currentMediaObjectUrl && url !== this.previousMediaObjectUrl) {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // Ignore
        }
      }
    }
  }

  private ensureMediaElement(): HTMLAudioElement | null {
    if (typeof Audio === "undefined") return null;
    if (!this.mediaEl) {
      const el =
        typeof document !== "undefined" ? document.createElement("audio") : new Audio();
      el.preload = "auto";
      el.setAttribute("playsinline", "");
      el.setAttribute("webkit-playsinline", "");
      el.setAttribute("x-webkit-airplay", "allow");
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("data-sbn-audio-engine", "true");
      el.style.position = "fixed";
      el.style.width = "1px";
      el.style.height = "1px";
      el.style.left = "-9999px";
      el.style.top = "-9999px";
      el.style.opacity = "0";
      el.style.pointerEvents = "none";

      // Preserve natural voice pitch when user adjusts speed (0.5x – 2.0x)
      const pitchEl = el as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
        mozPreservesPitch?: boolean;
      };
      pitchEl.preservesPitch = true;
      pitchEl.webkitPreservesPitch = true;
      pitchEl.mozPreservesPitch = true;

      if (typeof document !== "undefined" && document.body && !el.parentNode) {
        document.body.appendChild(el);
      }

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

      el.addEventListener("playing", () => {
        if (this.stopped) return;
        if (
          this.playingRealChunk &&
          this.currentMediaObjectUrl &&
          el.currentSrc === this.currentMediaObjectUrl
        ) {
          this.endInternalTransition();
          this.mediaUnlocked = true;
          const startedCb = this.activeChunkStartedCb;
          this.activeChunkStartedCb = null;
          startedCb?.();
        }
      });

      el.addEventListener("pause", () => {
        if (
          shouldIgnoreMediaPauseEvent({
            stopped: this.stopped,
            playingRealChunk: this.playingRealChunk,
            transitioning: this.transitioning,
            ended: el.ended,
            currentSrc: el.currentSrc || el.src || "",
            activeChunkUrl: this.currentMediaObjectUrl,
            nowMs: this.nowMs(),
            ignorePauseUntilMs: this.ignorePauseUntilMs,
          })
        ) {
          return;
        }
        if (!this.paused) {
          this.paused = true;
          this.activeCallbacks?.onExternalPause?.();
        }
      });

      el.addEventListener("play", () => {
        if (this.transitioning || this.stopped || !this.playingRealChunk) return;
        if (
          this.currentMediaObjectUrl &&
          el.currentSrc &&
          el.currentSrc !== this.currentMediaObjectUrl
        ) {
          return;
        }
        if (this.paused) {
          this.paused = false;
          this.activeCallbacks?.onExternalPlay?.();
        }
      });

      el.addEventListener("ended", () => {
        if (!this.playingRealChunk || this.stopped) return;

        // If the next chunk is ALREADY prefetched and encoded, swap SYNCHRONOUSLY
        // inside the `ended` event callback (0ms gap, no await) so iOS/Android
        // keep the lock-screen audio pipeline unbroken!
        const nextPrepared = this.readyNext;
        const ctx = this.activeSessionContext;
        if (
          nextPrepared &&
          ctx &&
          ctx.myToken === this.runToken &&
          !this.paused &&
          nextPrepared.chunkIndex === this.activeChunkIndex + 1
        ) {
          this.readyNext = null;
          this.activeChunk = nextPrepared.chunk;
          this.activeChunkIndex = nextPrepared.chunkIndex;
          this.swapMediaObjectUrl(nextPrepared.wavUrl);
          this.beginInternalTransition(750);
          try {
            el.loop = false;
            el.src = nextPrepared.wavUrl;
            this.applyRateAndVolume();
            const p = el.play();
            if (p && typeof p.catch === "function") {
              p.catch(() => {
                if (this.runToken !== ctx.myToken || this.stopped) return;
                this.endInternalTransition();
                if (!this.paused) {
                  this.paused = true;
                  ctx.callbacks.onExternalPause?.();
                }
              });
            }
          } catch {
            // Fall through to normal ended handler
          }
          this.reportMoodIfChanged(nextPrepared.mood, ctx.callbacks);
          if (nextPrepared.chunk.startVerse !== this.lastReportedVerse) {
            this.lastReportedVerse = nextPrepared.chunk.startVerse;
            ctx.callbacks.onVerseChange(nextPrepared.chunk.startVerse);
          }
          const resolve = this.mediaWaitResolve;
          this.mediaWaitResolve = null;
          resolve?.("advanced");
          return;
        }

        // Otherwise immediately flip to the looping dithered keep-alive WAV so
        // the OS never kills the background session while fetching the next chunk
        // or transitioning to the next chapter.
        this.switchToKeepAliveSynchronously();
        const resolve = this.mediaWaitResolve;
        this.mediaWaitResolve = null;
        resolve?.("ended");
      });

      el.addEventListener("error", () => {
        if (!this.playingRealChunk) return;
        this.endInternalTransition();
        const resolve = this.mediaWaitResolve;
        this.mediaWaitResolve = null;
        resolve?.("error");
      });

      this.mediaEl = el;
    } else if (typeof document !== "undefined" && document.body && !this.mediaEl.parentNode) {
      document.body.appendChild(this.mediaEl);
    }
    return this.mediaEl;
  }

  private switchToKeepAliveSynchronously(): void {
    setBrowserAudioSessionPlayback(true);
    const el = this.ensureMediaElement();
    if (!el) return;

    const silentUrl = getSilentKeepAliveWavUrl();
    if (!silentUrl) return;

    // Avoid redundant reset if keep-alive is already actively playing
    if (
      !this.playingRealChunk &&
      !el.paused &&
      !el.ended &&
      (el.currentSrc === silentUrl || el.src === silentUrl)
    ) {
      this.mediaUnlocked = true;
      return;
    }

    this.playingRealChunk = false;
    this.activeChunkStartedCb = null;
    this.beginInternalTransition(650);
    try {
      el.loop = true;
      el.volume = 1;
      el.playbackRate = 1;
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
    if (this.previousMediaObjectUrl && this.previousMediaObjectUrl !== nextUrl) {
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
    this.clearReadyNext();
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

  public isActuallyPlaying(): boolean {
    if (!this.mediaEl || this.stopped || this.paused || !this.playingRealChunk) {
      return false;
    }
    return !this.mediaEl.paused && !this.mediaEl.ended;
  }

  public isUnlockedForBackground(): boolean {
    return this.mediaUnlocked;
  }

  public primeMediaSession(): void {
    this.switchToKeepAliveSynchronously();
  }

  public getCurrentVerse(): number | null {
    return this.lastReportedVerse;
  }

  public getActiveTone(): AudioReadingTone {
    return this.activeTone;
  }

  public getEffectiveRate(): number {
    return this.effectiveRate;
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
      this.beginInternalTransition(300);
      try {
        this.mediaEl.pause();
      } catch {
        // Ignore
      }
    }
  }

  public async resume(): Promise<boolean> {
    if (this.stopped || !this.paused) return false;
    this.paused = false;
    setBrowserAudioSessionPlayback(true);
    if (!this.mediaEl) return false;

    this.beginInternalTransition(650);
    try {
      if (this.playingRealChunk) {
        this.applyRateAndVolume();
      }
      await this.mediaEl.play();
      this.mediaUnlocked = true;
      return true;
    } catch {
      this.endInternalTransition();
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
    this.activeSessionContext = null;
    this.activeChunkStartedCb = null;
    this.clearReadyNext();

    if (this.mediaWaitResolve) {
      const resolve = this.mediaWaitResolve;
      this.mediaWaitResolve = null;
      resolve("ended");
    }

    this.activeChunk = null;
    this.activeChunkIndex = -1;

    if (preserveSession) {
      // Hold the unlock token & lock-screen session open on the SAME DOM-mounted
      // <audio> element WITHOUT calling removeAttribute("src") or load().
      this.switchToKeepAliveSynchronously();
    } else {
      this.playingRealChunk = false;
      this.beginInternalTransition(250);
      if (this.mediaEl) {
        try {
          this.mediaEl.pause();
        } catch {
          // Ignore
        }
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
    this.endInternalTransition();
    if (this.mediaEl) {
      try {
        this.mediaEl.pause();
        this.mediaEl.removeAttribute("src");
        this.mediaEl.load();
        if (this.mediaEl.parentNode) {
          this.mediaEl.parentNode.removeChild(this.mediaEl);
        }
      } catch {
        // Ignore
      }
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

    let lastErr: unknown = null;
    for (let attempt = 0; attempt <= FETCH_RETRY_DELAYS_MS.length; attempt++) {
      if (this.runToken !== myToken || signal.aborted) return null;
      try {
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
          const err = new Error(errText || `Audio stream failed (${resp.status})`);
          if (
            attempt < FETCH_RETRY_DELAYS_MS.length &&
            isTransientAudioFetchError({ status: resp.status, aborted: signal.aborted })
          ) {
            lastErr = err;
            await new Promise((r) => window.setTimeout(r, FETCH_RETRY_DELAYS_MS[attempt]));
            continue;
          }
          throw err;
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

        if (total === 0) {
          if (attempt < FETCH_RETRY_DELAYS_MS.length && !signal.aborted) {
            lastErr = new Error("Audio stream returned empty data.");
            await new Promise((r) => window.setTimeout(r, FETCH_RETRY_DELAYS_MS[attempt]));
            continue;
          }
          return null;
        }

        const merged = new Uint8Array(total);
        let offset = 0;
        for (const part of parts) {
          merged.set(part, offset);
          offset += part.byteLength;
        }
        const entry: CachedPcmChunk = { pcmBytes: merged, mood };
        this.storeCache(cacheKey, entry);
        return entry;
      } catch (err) {
        if (this.runToken !== myToken || signal.aborted) return null;
        lastErr = err;
        if (
          attempt < FETCH_RETRY_DELAYS_MS.length &&
          isTransientAudioFetchError({ error: err, aborted: signal.aborted })
        ) {
          await new Promise((r) => window.setTimeout(r, FETCH_RETRY_DELAYS_MS[attempt]));
          continue;
        }
        throw err;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("Audio stream failed");
  }

  private async startChunkOnElement(params: {
    pcmBytes: Uint8Array;
    chunkIndex: number;
    chunk: ChapterAudioChunk;
    callbacks: ContinuousAudioCallbacks;
    myToken: number;
    onStarted?: () => void;
  }): Promise<boolean> {
    const { pcmBytes, chunkIndex, chunk, callbacks, myToken, onStarted } = params;
    const el = this.ensureMediaElement();
    if (!el) return false;

    const wavUrl = createPcmWavObjectUrl(pcmBytes, SAMPLE_RATE);
    if (!wavUrl) return false;

    // Wait while explicitly paused before advancing to the next chunk
    while (this.paused && this.runToken === myToken && !this.stopped) {
      await new Promise((r) => window.setTimeout(r, 150));
    }
    if (this.runToken !== myToken || this.stopped) {
      try {
        URL.revokeObjectURL(wavUrl);
      } catch {
        // Ignore
      }
      return false;
    }

    this.activeChunk = chunk;
    this.activeChunkIndex = chunkIndex;
    this.activeCallbacks = callbacks;
    this.playingRealChunk = true;
    this.activeChunkStartedCb = onStarted ?? null;
    this.swapMediaObjectUrl(wavUrl);

    const attemptPlay = async () => {
      this.beginInternalTransition(750);
      try {
        el.loop = false;
        el.src = wavUrl;
        this.applyRateAndVolume();
        await el.play();
        this.mediaUnlocked = true;
        return true;
      } catch {
        this.endInternalTransition();
        return false;
      }
    };

    let started = await attemptPlay();
    if (!started && this.runToken === myToken && !this.stopped && !this.paused) {
      // One brief retry in case the OS was switching audio route (e.g. Bluetooth / lock transition)
      await new Promise((r) => window.setTimeout(r, 140));
      if (this.runToken !== myToken || this.stopped || this.paused) return false;
      started = await attemptPlay();
    }

    if (!started) {
      this.playingRealChunk = false;
      this.activeChunkStartedCb = null;
      return false;
    }

    if (this.runToken !== myToken || this.stopped) return false;
    if (this.activeChunkStartedCb) {
      const cb = this.activeChunkStartedCb;
      this.activeChunkStartedCb = null;
      cb();
    }
    return true;
  }

  private waitForCurrentChunkEnd(): Promise<"advanced" | "ended" | "error"> {
    return new Promise<"advanced" | "ended" | "error">((resolve) => {
      this.mediaWaitResolve = resolve;
    });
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
    const { verses, bookId, chapter, language, locale, prefs, rate, startFromVerse, callbacks } =
      params;

    // Preserve the unlocked DOM-mounted <audio> element synchronously inside the tap gesture
    // (without resetting keep-alive twice if already actively running).
    this.stop({ preserveSession: true });

    // Compact first chunk (~1-3 verses) so lock-screen playback starts quickly,
    // while subsequent chunks prefetch and pre-encode to Blob WAVs for 0ms chaining.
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
    this.activeSessionContext = {
      myToken,
      callbacks,
      totalChunks: chunks.length,
    };

    this.lastReportedVerse = chunks[0].startVerse;
    callbacks.onSpeakingChange(true);
    callbacks.onVerseChange(chunks[0].startVerse);
    callbacks.onLoadingChange(true);

    let firstAudioStarted = false;
    let prefetchedNext: Promise<CachedPcmChunk | null> | null = null;

    const schedulePrefetchForIndex = (nextIdx: number) => {
      if (nextIdx >= chunks.length) return;
      const nextChunk = chunks[nextIdx];
      const nextKey = this.getCacheKey(
        bookId,
        chapter,
        language,
        prefs.voice,
        prefs.tone,
        nextChunk
      );

      const prepareReadyUrl = (entry: CachedPcmChunk | null) => {
        if (!entry || this.runToken !== myToken || abortCtrl.signal.aborted) return;
        if (this.activeChunkIndex >= nextIdx) return;
        const wavUrl = createPcmWavObjectUrl(entry.pcmBytes, SAMPLE_RATE);
        if (!wavUrl) return;
        this.clearReadyNext();
        this.readyNext = {
          chunkIndex: nextIdx,
          chunk: nextChunk,
          wavUrl,
          mood: entry.mood,
        };
      };

      const cached = this.pcmCache.get(nextKey);
      if (cached) {
        prefetchedNext = Promise.resolve(cached);
        prepareReadyUrl(cached);
        return;
      }

      prefetchedNext = this.fetchChunkPcmBytes({
        chunk: nextChunk,
        bookId,
        chapter,
        language,
        prefs,
        signal: abortCtrl.signal,
        myToken,
      })
        .then((entry) => {
          prepareReadyUrl(entry);
          return entry;
        })
        .catch(() => null);
    };

    try {
      let i = 0;
      let alreadyPlayingCurrent = false;

      while (i < chunks.length) {
        if (this.runToken !== myToken || abortCtrl.signal.aborted) return;

        if (!alreadyPlayingCurrent) {
          const chunk = chunks[i];
          const cacheKey = this.getCacheKey(
            bookId,
            chapter,
            language,
            prefs.voice,
            prefs.tone,
            chunk
          );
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

          this.reportMoodIfChanged(chunkData.mood, callbacks);
          if (chunk.startVerse !== this.lastReportedVerse) {
            this.lastReportedVerse = chunk.startVerse;
            callbacks.onVerseChange(chunk.startVerse);
          }

          // Clear any stale prepared chunk matching <= i before starting i
          if (this.readyNext && this.readyNext.chunkIndex <= i) {
            this.clearReadyNext();
          }

          const started = await this.startChunkOnElement({
            pcmBytes: chunkData.pcmBytes,
            chunkIndex: i,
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
          if (!started) {
            throw new Error("Unable to play audio stream on this device.");
          }
        }

        // Prefetch & pre-encode chunk i + 1 immediately while chunk i plays!
        if (i + 1 < chunks.length) {
          schedulePrefetchForIndex(i + 1);
        }

        const outcome = await this.waitForCurrentChunkEnd();
        if (this.runToken !== myToken || abortCtrl.signal.aborted) return;

        if (outcome === "advanced") {
          // Next chunk (i + 1) already started SYNCHRONOUSLY inside `ended` event!
          prefetchedNext = null;
          alreadyPlayingCurrent = true;
          i += 1;
          continue;
        }

        if (outcome === "error") {
          throw new Error("Unable to decode audio chunk on this device.");
        }

        alreadyPlayingCurrent = false;
        i += 1;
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
