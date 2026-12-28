import { wrapInt16PcmAsWav } from "./audio-bible";

export type AudioPlaybackMode = "auto-next" | "repeat-chapter" | "stop-after";

export interface AudioResumeBookmark {
  bookId: string;
  bookSlug: string;
  bookName: string;
  chapter: number;
  verse: number;
  translationId: string;
  translationCode: string;
  updatedAt: number;
}

export const AUDIO_PLAYBACK_MODE_STORAGE_KEY = "sbn_audio_playback_mode_v1";
export const AUDIO_RESUME_STORAGE_KEY = "sbn_audio_resume_bookmark_v1";

export function parseAudioPlaybackMode(
  raw: string | null | undefined,
  fallbackAutoNext = true
): AudioPlaybackMode {
  if (raw === "auto-next" || raw === "repeat-chapter" || raw === "stop-after") {
    return raw;
  }
  return fallbackAutoNext ? "auto-next" : "stop-after";
}

export function loadAudioResumeBookmark(
  storage?: Pick<Storage, "getItem">
): AudioResumeBookmark | null {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!store) return null;
  try {
    const raw = store.getItem(AUDIO_RESUME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AudioResumeBookmark> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (
      typeof parsed.bookId !== "string" ||
      !parsed.bookId.trim() ||
      typeof parsed.bookSlug !== "string" ||
      !parsed.bookSlug.trim() ||
      typeof parsed.bookName !== "string" ||
      !parsed.bookName.trim() ||
      typeof parsed.chapter !== "number" ||
      !Number.isFinite(parsed.chapter) ||
      parsed.chapter < 1 ||
      typeof parsed.verse !== "number" ||
      !Number.isFinite(parsed.verse) ||
      parsed.verse < 1 ||
      typeof parsed.translationId !== "string" ||
      !parsed.translationId.trim()
    ) {
      return null;
    }
    return {
      bookId: parsed.bookId,
      bookSlug: parsed.bookSlug,
      bookName: parsed.bookName,
      chapter: Math.floor(parsed.chapter),
      verse: Math.floor(parsed.verse),
      translationId: parsed.translationId,
      translationCode:
        typeof parsed.translationCode === "string" ? parsed.translationCode : "",
      updatedAt:
        typeof parsed.updatedAt === "number" && Number.isFinite(parsed.updatedAt)
          ? parsed.updatedAt
          : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveAudioResumeBookmark(
  bookmark: AudioResumeBookmark,
  storage?: Pick<Storage, "setItem">
): void {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(AUDIO_RESUME_STORAGE_KEY, JSON.stringify(bookmark));
  } catch {
    // Ignore storage quota / privacy restrictions
  }
}

export function clearAudioResumeBookmark(storage?: Pick<Storage, "removeItem">): void {
  const store = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!store) return;
  try {
    store.removeItem(AUDIO_RESUME_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatLockScreenMetadata(params: {
  bookName: string;
  chapter: number;
  verse: number | null;
  narratorName: string;
  translationCode: string;
  locale: "en" | "ml";
}): {
  title: string;
  artist: string;
  album: string;
} {
  const { bookName, chapter, verse, narratorName, translationCode, locale } = params;
  const title =
    verse && verse > 0
      ? `${bookName} ${chapter}:${verse}`
      : `${bookName} ${chapter}`;
  const artist = [narratorName, translationCode].filter(Boolean).join(" · ") || "SBN BIBLE";
  const album = locale === "ml" ? "SBN ബൈബിൾ ഓഡിയോ" : "SBN Bible Audio";
  return { title, artist, album };
}

interface NavigatorWithAudioSession extends Navigator {
  audioSession?: {
    type: "auto" | "playback" | "transient" | "transient-solo" | "ambient" | "play-and-record";
  };
}

/**
 * Hints iOS Safari (16.4+) / supporting browsers to classify audio as full
 * media playback so Scripture continues playing when the phone locks or when
 * the hardware silent/mute switch is engaged.
 */
export function setBrowserAudioSessionPlayback(active: boolean): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as NavigatorWithAudioSession;
  if (!nav.audioSession) return;
  try {
    nav.audioSession.type = active ? "playback" : "auto";
  } catch {
    // Ignore unsupported audioSession transitions
  }
}

/**
 * Builds a tiny silent 16-bit mono PCM buffer with imperceptible ±1 LSB dither
 * (~-90 dBFS). It is completely inaudible on speakers and earbuds while
 * preventing mobile OS silence detectors from suspending the background audio
 * session during network fetches or chapter transitions.
 */
export function buildSilentKeepAlivePcmBytes(
  sampleRate = 24000,
  durationSeconds = 2
): Uint8Array {
  const safeRate = Math.max(8000, Math.floor(Number.isFinite(sampleRate) ? sampleRate : 24000));
  const safeSeconds = Math.max(0.5, Math.min(5, Number.isFinite(durationSeconds) ? durationSeconds : 2));
  const sampleCount = Math.floor(safeRate * safeSeconds);
  const bytes = new Uint8Array(sampleCount * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < sampleCount; i++) {
    // Deterministic alternating ±1 LSB sub-audible dither (peak ~ -90 dBFS)
    const sample = i % 2 === 0 ? 1 : -1;
    view.setInt16(i * 2, sample, true);
  }
  return bytes;
}

/**
 * Pure guard distinguishing transient HTMLAudioElement pause events fired during
 * source swaps, keep-alive transitions, or track endings from real external pauses
 * (lock-screen Pause button, phone call, headphone disconnect).
 */
export function shouldIgnoreMediaPauseEvent(state: {
  stopped: boolean;
  playingRealChunk: boolean;
  transitioning: boolean;
  ended: boolean;
  currentSrc: string;
  activeChunkUrl: string | null;
  nowMs: number;
  ignorePauseUntilMs: number;
}): boolean {
  if (state.stopped || !state.playingRealChunk) return true;
  if (state.transitioning || state.ended) return true;
  if (state.nowMs < state.ignorePauseUntilMs) return true;
  if (
    state.activeChunkUrl &&
    state.currentSrc &&
    state.currentSrc !== state.activeChunkUrl
  ) {
    return true;
  }
  return false;
}

/**
 * Determines whether a failed audio chunk fetch is a transient mobile network
 * or gateway blip worth retrying automatically before falling back.
 */
export function isTransientAudioFetchError(params: {
  status?: number | null;
  error?: unknown;
  aborted?: boolean;
}): boolean {
  if (params.aborted) return false;
  const status = params.status;
  if (typeof status === "number") {
    if (status === 400 || status === 401 || status === 403 || status === 404 || status === 429) {
      return false;
    }
    return status === 408 || status === 425 || (status >= 500 && status <= 599);
  }
  if (params.error) {
    const name = params.error instanceof Error ? params.error.name : "";
    if (name === "AbortError") return false;
    const msg = params.error instanceof Error ? params.error.message : String(params.error);
    if (/\b(400|401|403|404|429)\b/.test(msg)) return false;
    return true;
  }
  return false;
}

let cachedSilentWavUrl: string | null = null;

/**
 * Synthesizes a tiny 2-second imperceptibly dithered silent 24kHz mono WAV Blob
 * URL in memory. Played on a looping DOM-mounted inline <audio> element so mobile
 * OSes keep the lock-screen media session alive across streaming chunks and
 * chapter transitions without extra network requests.
 */
export function getSilentKeepAliveWavUrl(): string | null {
  if (typeof window === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) {
    return null;
  }
  if (cachedSilentWavUrl) return cachedSilentWavUrl;
  try {
    const silentPcm = buildSilentKeepAlivePcmBytes(24000, 2);
    const wavBytes = wrapInt16PcmAsWav(silentPcm, 24000, 1);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    cachedSilentWavUrl = URL.createObjectURL(blob);
    return cachedSilentWavUrl;
  } catch {
    return null;
  }
}

export function createPcmWavObjectUrl(pcmBytes: Uint8Array, sampleRate = 24000): string | null {
  if (typeof URL === "undefined" || !URL.createObjectURL || pcmBytes.byteLength < 2) {
    return null;
  }
  try {
    const wavBytes = wrapInt16PcmAsWav(pcmBytes, sampleRate, 1);
    const blob = new Blob([wavBytes.buffer as ArrayBuffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrevChapter?: () => void;
  onNextChapter?: () => void;
  onSkipBackward?: () => void;
  onSkipForward?: () => void;
  onSeekTo?: (seconds: number) => void;
}

export function buildMediaSessionArtwork(origin?: string): MediaImage[] {
  const base = origin && /^https?:\/\//i.test(origin) ? origin.replace(/\/+$/, "") : "";
  return [
    { src: `${base}/pwa-192x192.png`, sizes: "192x192", type: "image/png" },
    { src: `${base}/pwa-512x512.png`, sizes: "512x512", type: "image/png" },
  ];
}

/**
 * Manages the browser MediaSession API for lock-screen cards, Bluetooth/earbud
 * controls, car stereos, and live progress scrubbing.
 */
export class AudioMediaSessionController {
  private supported =
    typeof navigator !== "undefined" &&
    "mediaSession" in navigator &&
    typeof navigator.mediaSession !== "undefined";

  public setHandlers(handlers: MediaSessionHandlers): void {
    if (!this.supported) return;
    const ms = navigator.mediaSession;
    const safeBind = (action: MediaSessionAction, fn: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {
        // Some browsers do not support every MediaSession action
      }
    };

    safeBind("play", () => handlers.onPlay());
    safeBind("pause", () => handlers.onPause());
    safeBind("stop", () => handlers.onStop());
    safeBind("previoustrack", handlers.onPrevChapter ? () => handlers.onPrevChapter?.() : null);
    safeBind("nexttrack", handlers.onNextChapter ? () => handlers.onNextChapter?.() : null);
    safeBind(
      "seekbackward",
      handlers.onSkipBackward ? () => handlers.onSkipBackward?.() : null
    );
    safeBind(
      "seekforward",
      handlers.onSkipForward ? () => handlers.onSkipForward?.() : null
    );
    safeBind(
      "seekto",
      handlers.onSeekTo
        ? (details) => {
            if (typeof details.seekTime === "number" && Number.isFinite(details.seekTime)) {
              handlers.onSeekTo?.(details.seekTime);
            }
          }
        : null
    );
  }

  public updateMetadata(params: {
    title: string;
    artist: string;
    album: string;
  }): void {
    if (!this.supported || typeof MediaMetadata === "undefined") return;
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : undefined;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: params.title,
        artist: params.artist,
        album: params.album,
        artwork: buildMediaSessionArtwork(origin),
      });
    } catch {
      // Ignore MediaMetadata errors in restricted webviews
    }
  }

  public updatePlaybackState(state: MediaSessionPlaybackState): void {
    if (!this.supported) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // Ignore
    }
  }

  public updatePositionState(params: {
    durationSeconds: number;
    positionSeconds: number;
    playbackRate: number;
  }): void {
    if (!this.supported || typeof navigator.mediaSession.setPositionState !== "function") {
      return;
    }
    const duration = Math.max(0, Number.isFinite(params.durationSeconds) ? params.durationSeconds : 0);
    if (duration <= 0) return;
    const position = Math.max(
      0,
      Math.min(duration, Number.isFinite(params.positionSeconds) ? params.positionSeconds : 0)
    );
    const playbackRate = Math.max(
      0.5,
      Math.min(2, Number.isFinite(params.playbackRate) ? params.playbackRate : 1)
    );
    try {
      navigator.mediaSession.setPositionState({ duration, position, playbackRate });
    } catch {
      // Ignore out-of-range position updates
    }
  }

  public clear(): void {
    if (!this.supported) return;
    try {
      navigator.mediaSession.playbackState = "none";
      navigator.mediaSession.metadata = null;
    } catch {
      // Ignore
    }
    const actions: MediaSessionAction[] = [
      "play",
      "pause",
      "stop",
      "previoustrack",
      "nexttrack",
      "seekbackward",
      "seekforward",
      "seekto",
    ];
    for (const action of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, null);
      } catch {
        // Ignore
      }
    }
  }
}
