import type { SongDetail, SongSummary } from "../types/songs.ts";

export type ProjectorDisplayMode = "live" | "black" | "clear" | "logo";
export type ProjectorContentKind = "song" | "scripture" | "custom";
export type ProjectorLayoutPosition = "center" | "upper" | "lower-third";
export type ProjectorTransitionMode = "fade" | "instant";
export type ProjectorBackdropId =
  | "obsidian"
  | "espresso"
  | "sanctuary-blue"
  | "light-paper"
  | "visualizer-aurora"
  | "visualizer-liquid"
  | "visualizer-nebula"
  | "cross-sanctuary"
  | "starry-galilee"
  | "olive-sanctuary"
  | "galilee-dawn"
  | "jerusalem-light"
  | "shepherd-valley"
  | "sinai-horizon"
  | "sanctuary-pavilion";
export type ProjectorTextScale = "sm" | "md" | "lg" | "xl";
export type ProjectorScriptMode = "both" | "primary" | "secondary";
export type ProjectorBroadcastTheme = "lower-third-dark" | "chroma-green" | "transparent-key";
export type ProjectorBroadcastStyle = "glass" | "strip" | "side-fade";
export type ProjectorStageLayout = "classic" | "focus" | "compact";
export type ProjectorFontFamily = "sans" | "serif" | "condensed";
export type ProjectorTextAlign = "center" | "left" | "right";
export type ProjectorLineSpacing = "compact" | "normal" | "relaxed";
export type ProjectorTextShadowStrength = "none" | "soft" | "strong";
export type ProjectorSafeMargin = "tight" | "standard" | "wide";
export type ProjectorTransitionSpeed = "fast" | "normal" | "slow";
export type ProjectorFooterStyle = "standard" | "minimal" | "hidden";

export type ProjectorRemoteCommand =
  | { type: "step"; delta: number }
  | { type: "goto"; slideIndex: number }
  | { type: "mode"; mode: ProjectorDisplayMode }
  | { type: "project-schedule-item"; itemId: string; songDetail?: SongDetail }
  | {
      type: "set-music-meta";
      transposeSteps?: number;
      songCapo?: number;
      bpm?: number | null;
      bpmPulseEnabled?: boolean;
    };

export interface ProjectorState {
  songId: number | null;
  contentKind: ProjectorContentKind;
  songTitle: string;
  songNativeTitle: string;
  songAuthor: string;
  songKey: string;
  transposeSteps: number;
  songCapo: number;
  bpm: number | null;
  bpmPulseEnabled: boolean;
  slides: string[];
  slidesSecondary: string[];
  slideIndex: number;
  mode: ProjectorDisplayMode;
  backdrop: ProjectorBackdropId;
  textScale: ProjectorTextScale;
  scriptMode: ProjectorScriptMode;
  layoutPosition: ProjectorLayoutPosition;
  transitionMode: ProjectorTransitionMode;
  showSlideCounter: boolean;
  churchHeader: string;
  churchSubtitle: string;
  alertBanner: string;
  alertExpiresAt: number | null;
  quickTextOverlay: string;
  qrImageDataUrl: string;
  qrLabel: string;
  stageNote: string;
  speakerTimerEndsAt: number | null;
  speakerTimerLabel: string;
  broadcastTheme: ProjectorBroadcastTheme;
  broadcastStyle: ProjectorBroadcastStyle;
  stageLayout: ProjectorStageLayout;
  stageShowChords: boolean;
  backdropMotion: boolean;
  textReadabilityBoost: boolean;
  remoteControlEnabled: boolean;
  countdownEndsAt: number | null;
  countdownLabel: string;
  fontFamily: ProjectorFontFamily;
  textAlign: ProjectorTextAlign;
  lineSpacing: ProjectorLineSpacing;
  textShadowStrength: ProjectorTextShadowStrength;
  uppercaseLyrics: boolean;
  backdropDim: number;
  backdropBlur: boolean;
  safeMargin: ProjectorSafeMargin;
  transitionSpeed: ProjectorTransitionSpeed;
  footerStyle: ProjectorFooterStyle;
  stageShowClock: boolean;
  stageClock24h: boolean;
  stageShowNextSlide: boolean;
  stageShowNotes: boolean;
  serviceQueue: WorshipScheduleItem[];
  activeScheduleId: string | null;
  updatedAt: number;
}

export const PROJECTOR_CHANNEL_NAME = "sbn_worship_projector_v1";
export const PROJECTOR_PRESENCE_CHANNEL = "sbn_projector_presence_v1";
export const PROJECTOR_STORAGE_KEY = "sbn_projector_live_state_v2";
export const PROJECTOR_ROOM_STORAGE_KEY = "sbn_projector_room_v1";
export const WORSHIP_SETLIST_STORAGE_KEY = "sbn_worship_setlist_v1";

export function getRoomProjectorStorageKey(roomId?: string): string {
  const safe = sanitizeProjectorRoomId(roomId);
  if (!safe) return PROJECTOR_STORAGE_KEY;
  return `${PROJECTOR_STORAGE_KEY}:${safe.toLowerCase()}`;
}

export function nextMonotonicTimestamp(prevUpdatedAt: number, nowMs: number = Date.now()): number {
  const safePrev = Number.isFinite(prevUpdatedAt) ? prevUpdatedAt : 0;
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  return Math.max(safeNow, safePrev + 1);
}

export function sanitizeProjectorRoomId(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return /^[A-Za-z0-9_-]{3,32}$/.test(trimmed) ? trimmed : null;
}

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateShortProjectorRoomCode(length = 4): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return out;
}

export function getOrCreateProjectorRoomId(): string {
  if (typeof window === "undefined") return "default-room";
  try {
    const paramRoom = sanitizeProjectorRoomId(
      new URLSearchParams(window.location.search).get("room")
    );
    if (paramRoom) return paramRoom;

    const stored = sanitizeProjectorRoomId(
      window.localStorage.getItem(PROJECTOR_ROOM_STORAGE_KEY)
    );
    if (stored) return stored;

    const generated = generateShortProjectorRoomCode(4);
    window.localStorage.setItem(PROJECTOR_ROOM_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "SBN1";
  }
}

export type ProjectorOutputViewMode = "projector" | "stage" | "broadcast" | "md" | "remote";

export function buildProjectorOutputPath(
  roomId: string,
  viewMode: ProjectorOutputViewMode = "projector"
): string {
  const safe = sanitizeProjectorRoomId(roomId) || "sbn-live";
  if (viewMode === "remote") {
    return `/?remote=1&room=${encodeURIComponent(safe)}`;
  }
  const base = `/?projector=1&room=${encodeURIComponent(safe)}`;
  if (viewMode === "stage") return `${base}&view=stage`;
  if (viewMode === "broadcast") return `${base}&view=broadcast`;
  if (viewMode === "md") return `${base}&view=md`;
  return base;
}

export type DisplayExtensionStatus = "extended" | "single-or-mirrored" | "unknown";

export function getDisplayExtensionStatus(screenObj?: unknown): DisplayExtensionStatus {
  if (!screenObj || typeof screenObj !== "object") return "unknown";
  const ext = (screenObj as { isExtended?: unknown }).isExtended;
  if (ext === true) return "extended";
  if (ext === false) return "single-or-mirrored";
  return "unknown";
}

export function isRestrictedPreviewEnvironment(
  win?: { self?: unknown; top?: unknown; location?: { hostname?: string } } | null
): boolean {
  const target = win !== undefined ? win : typeof window !== "undefined" ? window : null;
  if (!target) return false;
  try {
    const inIframe =
      target.self !== undefined &&
      target.top !== undefined &&
      target.self !== target.top;
    const hostname = target.location?.hostname || "";
    const isAiStudioDevHost = /^ais-dev-/i.test(hostname);
    return inIframe || isAiStudioDevHost;
  } catch {
    return true;
  }
}

export const CHURCH_NAME_DISPLAY = "MCC Athinilam";
export const CHURCH_SUBTITLE_DEFAULT = "We proclaim Christ crucified";
export const CHURCH_LOGO_URL = "/assets/aistudio/1795053353257_06b2919c.png";

export const DEFAULT_PROJECTOR_STATE: ProjectorState = {
  songId: null,
  contentKind: "song",
  songTitle: "",
  songNativeTitle: "",
  songAuthor: "",
  songKey: "",
  transposeSteps: 0,
  songCapo: 0,
  bpm: null,
  bpmPulseEnabled: true,
  slides: [],
  slidesSecondary: [],
  slideIndex: 0,
  mode: "live",
  backdrop: "obsidian",
  textScale: "lg",
  scriptMode: "primary",
  layoutPosition: "center",
  transitionMode: "fade",
  showSlideCounter: true,
  churchHeader: CHURCH_NAME_DISPLAY,
  churchSubtitle: CHURCH_SUBTITLE_DEFAULT,
  alertBanner: "",
  alertExpiresAt: null,
  quickTextOverlay: "",
  qrImageDataUrl: "",
  qrLabel: "",
  stageNote: "",
  speakerTimerEndsAt: null,
  speakerTimerLabel: "Speaker Timer",
  broadcastTheme: "lower-third-dark",
  broadcastStyle: "glass",
  stageLayout: "classic",
  stageShowChords: true,
  backdropMotion: true,
  textReadabilityBoost: false,
  remoteControlEnabled: true,
  countdownEndsAt: null,
  countdownLabel: "Worship Service Begins In",
  fontFamily: "sans",
  textAlign: "center",
  lineSpacing: "normal",
  textShadowStrength: "soft",
  uppercaseLyrics: false,
  backdropDim: 66,
  backdropBlur: false,
  safeMargin: "standard",
  transitionSpeed: "normal",
  footerStyle: "standard",
  stageShowClock: true,
  stageClock24h: false,
  stageShowNextSlide: true,
  stageShowNotes: true,
  serviceQueue: [],
  activeScheduleId: null,
  updatedAt: 0,
};

const VALID_DISPLAY_MODES = new Set<ProjectorDisplayMode>(["live", "black", "clear", "logo"]);
const VALID_CONTENT_KINDS = new Set<ProjectorContentKind>(["song", "scripture", "custom"]);
const VALID_LAYOUT_POSITIONS = new Set<ProjectorLayoutPosition>(["center", "upper", "lower-third"]);
const VALID_TRANSITION_MODES = new Set<ProjectorTransitionMode>(["fade", "instant"]);
const VALID_TEXT_SCALES = new Set<ProjectorTextScale>(["sm", "md", "lg", "xl"]);
const VALID_SCRIPT_MODES = new Set<ProjectorScriptMode>(["both", "primary", "secondary"]);
const VALID_BROADCAST_THEMES = new Set<ProjectorBroadcastTheme>([
  "lower-third-dark",
  "chroma-green",
  "transparent-key",
]);
const VALID_BROADCAST_STYLES = new Set<ProjectorBroadcastStyle>(["glass", "strip", "side-fade"]);
const VALID_STAGE_LAYOUTS = new Set<ProjectorStageLayout>(["classic", "focus", "compact"]);
const VALID_FONT_FAMILIES = new Set<ProjectorFontFamily>(["sans", "serif", "condensed"]);
const VALID_TEXT_ALIGNS = new Set<ProjectorTextAlign>(["center", "left", "right"]);
const VALID_LINE_SPACINGS = new Set<ProjectorLineSpacing>(["compact", "normal", "relaxed"]);
const VALID_SHADOW_STRENGTHS = new Set<ProjectorTextShadowStrength>(["none", "soft", "strong"]);
const VALID_SAFE_MARGINS = new Set<ProjectorSafeMargin>(["tight", "standard", "wide"]);
const VALID_TRANSITION_SPEEDS = new Set<ProjectorTransitionSpeed>(["fast", "normal", "slow"]);
const VALID_FOOTER_STYLES = new Set<ProjectorFooterStyle>(["standard", "minimal", "hidden"]);
const VALID_BACKDROPS = new Set<ProjectorBackdropId>([
  "obsidian",
  "espresso",
  "sanctuary-blue",
  "light-paper",
  "visualizer-aurora",
  "visualizer-liquid",
  "visualizer-nebula",
  "cross-sanctuary",
  "starry-galilee",
  "olive-sanctuary",
  "galilee-dawn",
  "jerusalem-light",
  "shepherd-valley",
  "sinai-horizon",
  "sanctuary-pavilion",
]);

function coerceStringArray(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return input.filter((item): item is string => typeof item === "string");
}

function coerceString(input: unknown, fallback = ""): string {
  return typeof input === "string" ? input : fallback;
}

function coerceNullableNumber(input: unknown): number | null {
  return typeof input === "number" && Number.isFinite(input) ? input : null;
}

export function normalizeProjectorState(raw: unknown): ProjectorState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return DEFAULT_PROJECTOR_STATE;
  }
  const p = raw as Partial<ProjectorState>;
  const slides = coerceStringArray(p.slides);
  const slidesSecondary = coerceStringArray(p.slidesSecondary);
  const totalSlides = Math.max(slides.length, slidesSecondary.length);
  const rawHeader = coerceString(p.churchHeader, CHURCH_NAME_DISPLAY);
  const churchHeader =
    !rawHeader.trim() || rawHeader === "SBN BIBLE · Church Worship"
      ? CHURCH_NAME_DISPLAY
      : rawHeader;

  return {
    songId: typeof p.songId === "number" && Number.isFinite(p.songId) ? p.songId : null,
    contentKind:
      p.contentKind && VALID_CONTENT_KINDS.has(p.contentKind)
        ? p.contentKind
        : DEFAULT_PROJECTOR_STATE.contentKind,
    songTitle: coerceString(p.songTitle),
    songNativeTitle: coerceString(p.songNativeTitle),
    songAuthor: coerceString(p.songAuthor),
    songKey: coerceString(p.songKey),
    transposeSteps:
      typeof p.transposeSteps === "number" && Number.isFinite(p.transposeSteps)
        ? Math.max(-6, Math.min(6, Math.trunc(p.transposeSteps)))
        : 0,
    songCapo:
      typeof p.songCapo === "number" && Number.isFinite(p.songCapo)
        ? Math.max(0, Math.min(7, Math.trunc(p.songCapo)))
        : 0,
    bpm:
      typeof p.bpm === "number" && Number.isFinite(p.bpm)
        ? Math.max(40, Math.min(210, Math.round(p.bpm)))
        : null,
    bpmPulseEnabled: typeof p.bpmPulseEnabled === "boolean" ? p.bpmPulseEnabled : true,
    slides,
    slidesSecondary,
    slideIndex: clampSlideIndex(typeof p.slideIndex === "number" ? p.slideIndex : 0, totalSlides),
    mode:
      p.mode && VALID_DISPLAY_MODES.has(p.mode) ? p.mode : DEFAULT_PROJECTOR_STATE.mode,
    backdrop:
      p.backdrop && VALID_BACKDROPS.has(p.backdrop)
        ? p.backdrop
        : DEFAULT_PROJECTOR_STATE.backdrop,
    textScale:
      p.textScale && VALID_TEXT_SCALES.has(p.textScale)
        ? p.textScale
        : DEFAULT_PROJECTOR_STATE.textScale,
    scriptMode:
      p.scriptMode && VALID_SCRIPT_MODES.has(p.scriptMode)
        ? p.scriptMode
        : DEFAULT_PROJECTOR_STATE.scriptMode,
    layoutPosition:
      p.layoutPosition && VALID_LAYOUT_POSITIONS.has(p.layoutPosition)
        ? p.layoutPosition
        : DEFAULT_PROJECTOR_STATE.layoutPosition,
    transitionMode:
      p.transitionMode && VALID_TRANSITION_MODES.has(p.transitionMode)
        ? p.transitionMode
        : DEFAULT_PROJECTOR_STATE.transitionMode,
    showSlideCounter: typeof p.showSlideCounter === "boolean" ? p.showSlideCounter : true,
    churchHeader,
    churchSubtitle: coerceString(p.churchSubtitle, CHURCH_SUBTITLE_DEFAULT),
    alertBanner: coerceString(p.alertBanner),
    alertExpiresAt: coerceNullableNumber(p.alertExpiresAt),
    quickTextOverlay: coerceString(p.quickTextOverlay).trim(),
    qrImageDataUrl:
      typeof p.qrImageDataUrl === "string" && p.qrImageDataUrl.startsWith("data:image/")
        ? p.qrImageDataUrl
        : "",
    qrLabel: coerceString(p.qrLabel).trim(),
    stageNote: coerceString(p.stageNote),
    speakerTimerEndsAt: coerceNullableNumber(p.speakerTimerEndsAt),
    speakerTimerLabel: coerceString(p.speakerTimerLabel, "Speaker Timer"),
    broadcastTheme:
      p.broadcastTheme && VALID_BROADCAST_THEMES.has(p.broadcastTheme)
        ? p.broadcastTheme
        : DEFAULT_PROJECTOR_STATE.broadcastTheme,
    broadcastStyle:
      p.broadcastStyle && VALID_BROADCAST_STYLES.has(p.broadcastStyle)
        ? p.broadcastStyle
        : DEFAULT_PROJECTOR_STATE.broadcastStyle,
    stageLayout:
      p.stageLayout && VALID_STAGE_LAYOUTS.has(p.stageLayout)
        ? p.stageLayout
        : DEFAULT_PROJECTOR_STATE.stageLayout,
    stageShowChords: typeof p.stageShowChords === "boolean" ? p.stageShowChords : true,
    backdropMotion: typeof p.backdropMotion === "boolean" ? p.backdropMotion : true,
    textReadabilityBoost:
      typeof p.textReadabilityBoost === "boolean" ? p.textReadabilityBoost : false,
    remoteControlEnabled:
      typeof p.remoteControlEnabled === "boolean" ? p.remoteControlEnabled : true,
    countdownEndsAt: coerceNullableNumber(p.countdownEndsAt),
    countdownLabel: coerceString(p.countdownLabel, "Worship Service Begins In"),
    fontFamily:
      p.fontFamily && VALID_FONT_FAMILIES.has(p.fontFamily)
        ? p.fontFamily
        : DEFAULT_PROJECTOR_STATE.fontFamily,
    textAlign:
      p.textAlign && VALID_TEXT_ALIGNS.has(p.textAlign)
        ? p.textAlign
        : DEFAULT_PROJECTOR_STATE.textAlign,
    lineSpacing:
      p.lineSpacing && VALID_LINE_SPACINGS.has(p.lineSpacing)
        ? p.lineSpacing
        : DEFAULT_PROJECTOR_STATE.lineSpacing,
    textShadowStrength:
      p.textShadowStrength && VALID_SHADOW_STRENGTHS.has(p.textShadowStrength)
        ? p.textShadowStrength
        : DEFAULT_PROJECTOR_STATE.textShadowStrength,
    uppercaseLyrics: typeof p.uppercaseLyrics === "boolean" ? p.uppercaseLyrics : false,
    backdropDim:
      typeof p.backdropDim === "number" && Number.isFinite(p.backdropDim)
        ? Math.max(0, Math.min(85, Math.round(p.backdropDim)))
        : DEFAULT_PROJECTOR_STATE.backdropDim,
    backdropBlur: typeof p.backdropBlur === "boolean" ? p.backdropBlur : false,
    safeMargin:
      p.safeMargin && VALID_SAFE_MARGINS.has(p.safeMargin)
        ? p.safeMargin
        : DEFAULT_PROJECTOR_STATE.safeMargin,
    transitionSpeed:
      p.transitionSpeed && VALID_TRANSITION_SPEEDS.has(p.transitionSpeed)
        ? p.transitionSpeed
        : DEFAULT_PROJECTOR_STATE.transitionSpeed,
    footerStyle:
      p.footerStyle && VALID_FOOTER_STYLES.has(p.footerStyle)
        ? p.footerStyle
        : DEFAULT_PROJECTOR_STATE.footerStyle,
    stageShowClock: typeof p.stageShowClock === "boolean" ? p.stageShowClock : true,
    stageClock24h: typeof p.stageClock24h === "boolean" ? p.stageClock24h : false,
    stageShowNextSlide: typeof p.stageShowNextSlide === "boolean" ? p.stageShowNextSlide : true,
    stageShowNotes: typeof p.stageShowNotes === "boolean" ? p.stageShowNotes : true,
    serviceQueue: coerceWorshipScheduleList(p.serviceQueue),
    activeScheduleId:
      typeof p.activeScheduleId === "string" && p.activeScheduleId.trim()
        ? p.activeScheduleId
        : null,
    updatedAt: typeof p.updatedAt === "number" && Number.isFinite(p.updatedAt) ? p.updatedAt : 0,
  };
}

export interface ProjectorChannelEnvelope {
  room: string;
  state: ProjectorState;
}

export function extractRoomStateFromChannelMessage(
  data: unknown,
  expectedRoomId: string
): ProjectorState | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const expectedKey = expectedRoomId.trim().toLowerCase();
  const maybeEnv = data as { room?: unknown; state?: unknown };
  if (typeof maybeEnv.room === "string" && maybeEnv.state && typeof maybeEnv.state === "object") {
    if (maybeEnv.room.trim().toLowerCase() !== expectedKey) {
      return null;
    }
    return normalizeProjectorState(maybeEnv.state);
  }
  return null;
}

export function clampSlideIndex(index: number, totalSlides: number): number {
  if (totalSlides <= 0 || !Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(totalSlides - 1, Math.floor(index)));
}

export function getSlideCountFromState(
  state: Pick<ProjectorState, "slides" | "slidesSecondary">
): number {
  return Math.max(state.slides.length, state.slidesSecondary.length);
}

export function getProjectorFooterTitle(
  state: Pick<ProjectorState, "songTitle" | "songNativeTitle" | "scriptMode">
): string {
  if (state.scriptMode === "secondary") {
    return state.songTitle || state.songNativeTitle;
  }
  return state.songNativeTitle || state.songTitle;
}

const NUMERIC_LYRIC_WORDS =
  /^(?:st|nd|rd|th|thousand|hundred|million|times|hours|days|years|months|weeks|minutes|seconds|reasons|commandments|disciples|apostles|tribes|books|percent|fold)\b/i;

export function stripProjectorStanzaNumbers(text: string): string {
  if (!text) return "";
  const cleanedLines: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      cleanedLines.push("");
      continue;
    }

    if (/^(?:(?:verse|stanza|v)\s*)?\d{1,2}[.)\-:]?$/i.test(trimmed)) {
      continue;
    }

    let line = rawLine;
    line = line.replace(/^\s*(?:verse|stanza)\s+\d{1,2}\s*[:.\-\s]\s*/i, "");
    line = line.replace(/^\s*v\d{1,2}\s*[:.\-]\s*/i, "");
    line = line.replace(/^\s*[\[(]\d{1,2}[\])]\s*[:.\-]?\s*/, "");

    const punctMatch = line.match(/^\s*(\d{1,2})[.):\-]\s*(.*)$/);
    if (
      punctMatch &&
      punctMatch[2].trim().length > 0 &&
      !NUMERIC_LYRIC_WORDS.test(punctMatch[2].trim())
    ) {
      line = punctMatch[2];
    } else {
      const spaceMatch = line.match(/^\s*(\d{1,2})\s+(.*)$/);
      if (
        spaceMatch &&
        spaceMatch[2].trim().length > 0 &&
        !NUMERIC_LYRIC_WORDS.test(spaceMatch[2].trim())
      ) {
        line = spaceMatch[2];
      }
    }

    cleanedLines.push(line.trimStart());
  }

  return cleanedLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function stepProjectorSlide(state: ProjectorState, delta: number): ProjectorState {
  const total = getSlideCountFromState(state);
  if (total <= 0) return state;
  const nextIdx = clampSlideIndex(state.slideIndex + delta, total);
  return {
    ...state,
    slideIndex: nextIdx,
    mode: "live",
    updatedAt: nextMonotonicTimestamp(state.updatedAt),
  };
}

export function toggleProjectorMode(
  current: ProjectorDisplayMode,
  target: Exclude<ProjectorDisplayMode, "live">
): ProjectorDisplayMode {
  return current === target ? "live" : target;
}

export function buildProjectorSongPatch(song: SongDetail): Partial<ProjectorState> {
  return {
    songId: song.id,
    contentKind: "song",
    songTitle: song.title,
    songNativeTitle: song.nativeTitle,
    songAuthor: song.author,
    songKey: song.key,
    transposeSteps: 0,
    songCapo: 0,
    bpm: null,
    slides: song.slides,
    slidesSecondary: song.slidesSecondary,
    slideIndex: 0,
    mode: "live",
    qrImageDataUrl: "",
    qrLabel: "",
    updatedAt: Date.now(),
  };
}

export function buildBibleVerseSlides(params: {
  primaryVerses: Array<{ verse: number; text: string }>;
  secondaryVerses?: Array<{ verse: number; text: string }>;
  versesPerSlide?: number;
}): { slides: string[]; slidesSecondary: string[] } {
  const perSlide = Math.max(1, Math.min(4, Math.floor(params.versesPerSlide ?? 1)));
  const primary = params.primaryVerses || [];
  const secondaryMap = new Map<number, string>();
  for (const v of params.secondaryVerses || []) {
    secondaryMap.set(v.verse, v.text);
  }

  const slides: string[] = [];
  const slidesSecondary: string[] = [];

  for (let i = 0; i < primary.length; i += perSlide) {
    const chunk = primary.slice(i, i + perSlide);
    slides.push(chunk.map((v) => `${v.verse}  ${v.text.trim()}`).join("\n"));

    if (secondaryMap.size > 0) {
      const secLines = chunk
        .map((v) => {
          const t = secondaryMap.get(v.verse)?.trim();
          return t ? `${v.verse}  ${t}` : "";
        })
        .filter(Boolean);
      slidesSecondary.push(secLines.join("\n"));
    }
  }

  return {
    slides,
    slidesSecondary: secondaryMap.size > 0 ? slidesSecondary : [],
  };
}

export function buildProjectorScripturePatch(params: {
  reference: string;
  versionLabel: string;
  slides: string[];
  slidesSecondary?: string[];
}): Partial<ProjectorState> {
  const cleanRef = params.reference.trim();
  const hasSec = Boolean(
    params.slidesSecondary && params.slidesSecondary.some((line) => line.trim().length > 0)
  );
  return {
    songId: null,
    contentKind: "scripture",
    songTitle: cleanRef,
    songNativeTitle: cleanRef,
    songAuthor: params.versionLabel.trim(),
    songKey: "",
    slides: params.slides,
    slidesSecondary: hasSec ? params.slidesSecondary! : [],
    slideIndex: 0,
    mode: "live",
    scriptMode: hasSec ? "both" : "primary",
    qrImageDataUrl: "",
    qrLabel: "",
    updatedAt: Date.now(),
  };
}

export function buildProjectorCustomPatch(params: {
  title: string;
  bodyText: string;
}): Partial<ProjectorState> {
  const blocks = params.bodyText
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const slides = blocks.length > 0 ? blocks : [params.title.trim() || "Welcome"];
  const title = params.title.trim() || "Announcement";
  return {
    songId: null,
    contentKind: "custom",
    songTitle: title,
    songNativeTitle: title,
    songAuthor: "",
    songKey: "",
    slides,
    slidesSecondary: [],
    slideIndex: 0,
    mode: "live",
    scriptMode: "primary",
    qrImageDataUrl: "",
    qrLabel: "",
    updatedAt: Date.now(),
  };
}

export function formatCountdownRemaining(
  endsAt: number | null,
  nowMs: number = Date.now()
): string | null {
  if (!endsAt || !Number.isFinite(endsAt)) return null;
  const remainingSec = Math.max(0, Math.ceil((endsAt - nowMs) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatSpeakerTimer(
  endsAt: number | null,
  nowMs: number = Date.now()
): { display: string; overtime: boolean } | null {
  if (!endsAt || !Number.isFinite(endsAt)) return null;
  const diffSec = Math.round((endsAt - nowMs) / 1000);
  const overtime = diffSec < 0;
  const absSec = Math.abs(diffSec);
  const mins = Math.floor(absSec / 60);
  const secs = absSec % 60;
  const clock = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return {
    display: overtime ? `-${clock}` : clock,
    overtime,
  };
}

export function getActiveAlertBannerText(
  state: Pick<ProjectorState, "alertBanner" | "alertExpiresAt">,
  nowMs: number = Date.now()
): string {
  const text = (state.alertBanner || "").trim();
  if (!text) return "";
  if (
    typeof state.alertExpiresAt === "number" &&
    Number.isFinite(state.alertExpiresAt) &&
    state.alertExpiresAt > 0 &&
    nowMs >= state.alertExpiresAt
  ) {
    return "";
  }
  return text;
}

export function formatAlertExpiryRemaining(
  expiresAt: number | null | undefined,
  nowMs: number = Date.now()
): string | null {
  if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt) || expiresAt <= 0) {
    return null;
  }
  const remSec = Math.max(0, Math.ceil((expiresAt - nowMs) / 1000));
  if (remSec <= 0) return null;
  if (remSec < 60) return `${remSec}s`;
  const mins = Math.floor(remSec / 60);
  const secs = remSec % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function formatNurseryAlertMessage(badgeCode: string, customNote?: string): string {
  const cleanBadge = badgeCode.trim().replace(/^#/, "");
  const cleanCustom = customNote?.trim() || "";
  if (cleanBadge && cleanCustom) {
    return `Nursery #${cleanBadge} · ${cleanCustom}`;
  }
  if (cleanBadge) {
    return `Parents of Badge #${cleanBadge} — Please check the Nursery`;
  }
  return cleanCustom;
}

export function applyRemoteProjectorCommand(
  state: ProjectorState,
  command: ProjectorRemoteCommand,
  nowMs: number = Date.now(),
  resolvedSongDetail?: SongDetail | null
): { applied: boolean; state: ProjectorState; reason?: string } {
  if (state.remoteControlEnabled === false) {
    return {
      applied: false,
      state,
      reason: "Remote control is locked by the booth operator.",
    };
  }

  const total = getSlideCountFromState(state);
  if (command.type === "step") {
    const delta = Number.isFinite(command.delta) ? Math.trunc(command.delta) : 0;
    if (total <= 0) {
      return { applied: false, state, reason: "No active slides loaded." };
    }
    const nextIdx = clampSlideIndex(state.slideIndex + delta, total);
    return {
      applied: true,
      state: {
        ...state,
        slideIndex: nextIdx,
        mode: "live",
        updatedAt: nowMs,
      },
    };
  }

  if (command.type === "goto") {
    if (total <= 0) {
      return { applied: false, state, reason: "No active slides loaded." };
    }
    const nextIdx = clampSlideIndex(command.slideIndex, total);
    return {
      applied: true,
      state: {
        ...state,
        slideIndex: nextIdx,
        mode: "live",
        updatedAt: nowMs,
      },
    };
  }

  if (command.type === "mode") {
    const validModes: ProjectorDisplayMode[] = ["live", "black", "clear", "logo"];
    if (!validModes.includes(command.mode)) {
      return { applied: false, state, reason: "Invalid display mode." };
    }
    return {
      applied: true,
      state: {
        ...state,
        mode: command.mode,
        updatedAt: nowMs,
      },
    };
  }

  if (command.type === "project-schedule-item") {
    const itemId = typeof command.itemId === "string" ? command.itemId.trim() : "";
    if (!itemId) {
      return { applied: false, state, reason: "Missing queue item ID." };
    }
    const item = (state.serviceQueue || []).find((entry) => entry.id === itemId);
    if (!item) {
      return { applied: false, state, reason: "Selected queue item was not found." };
    }
    if (item.kind === "scripture") {
      const patch = buildProjectorScripturePatch({
        reference: item.reference,
        versionLabel: item.versionLabel,
        slides: item.slides,
        slidesSecondary: item.slidesSecondary,
      });
      return {
        applied: true,
        state: {
          ...state,
          ...patch,
          activeScheduleId: item.id,
          mode: "live",
          updatedAt: nowMs,
        },
      };
    }
    if (item.kind === "custom") {
      const hasSec = Boolean(
        item.slidesSecondary && item.slidesSecondary.some((s) => s.trim().length > 0)
      );
      return {
        applied: true,
        state: {
          ...state,
          songId: null,
          contentKind: "custom",
          songTitle: item.title,
          songNativeTitle: item.title,
          songAuthor: "",
          songKey: "",
          slides: item.slides,
          slidesSecondary: item.slidesSecondary || [],
          slideIndex: 0,
          mode: "live",
          scriptMode: hasSec ? "both" : "primary",
          activeScheduleId: item.id,
          updatedAt: nowMs,
        },
      };
    }
    const candidateDetail = resolvedSongDetail ?? command.songDetail ?? null;
    const detail: SongDetail =
      candidateDetail && (candidateDetail.slides.length > 0 || candidateDetail.slidesSecondary.length > 0)
        ? candidateDetail
        : {
            id: item.song.id,
            title: item.song.title,
            nativeTitle: item.song.nativeTitle,
            category: item.song.category,
            categoryLabelEn: item.song.categoryLabelEn,
            categoryLabelMl: item.song.categoryLabelMl,
            key: item.song.key,
            author: item.song.author,
            notes: "",
            tags: "",
            youtubeUrl: "",
            slides:
              item.slides && item.slides.length > 0
                ? item.slides
                : [item.song.previewLine || item.song.nativeTitle || item.song.title],
            slidesSecondary: item.slidesSecondary || [],
          };
    const patch = buildProjectorSongPatch(detail);
    return {
      applied: true,
      state: {
        ...state,
        ...patch,
        activeScheduleId: item.id,
        mode: "live",
        updatedAt: nowMs,
      },
    };
  }

  if (command.type === "set-music-meta") {
    return {
      applied: true,
      state: normalizeProjectorState({
        ...state,
        ...(typeof command.transposeSteps === "number"
          ? { transposeSteps: command.transposeSteps }
          : {}),
        ...(typeof command.songCapo === "number" ? { songCapo: command.songCapo } : {}),
        ...(command.bpm !== undefined ? { bpm: command.bpm } : {}),
        ...(typeof command.bpmPulseEnabled === "boolean"
          ? { bpmPulseEnabled: command.bpmPulseEnabled }
          : {}),
        updatedAt: nowMs,
      }),
    };
  }

  return { applied: false, state, reason: "Unsupported remote command." };
}

export function addSongToSetlist(setlist: SongSummary[], song: SongSummary): SongSummary[] {
  if (setlist.some((s) => s.id === song.id)) return setlist;
  return [...setlist, song];
}

export function removeSongFromSetlist(setlist: SongSummary[], songId: number): SongSummary[] {
  return setlist.filter((s) => s.id !== songId);
}

export function moveSetlistSong(
  setlist: SongSummary[],
  songId: number,
  direction: "up" | "down"
): SongSummary[] {
  const idx = setlist.findIndex((s) => s.id === songId);
  if (idx < 0) return setlist;
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= setlist.length) return setlist;
  const copy = [...setlist];
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export function getNextSetlistSong(
  setlist: SongSummary[],
  currentSongId: number | null
): SongSummary | null {
  if (setlist.length === 0) return null;
  if (currentSongId === null) return setlist[0];
  const idx = setlist.findIndex((s) => s.id === currentSongId);
  if (idx < 0) return setlist[0];
  if (idx + 1 < setlist.length) return setlist[idx + 1];
  return null;
}

export function loadWorshipSetlist(): SongSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WORSHIP_SETLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SongSummary[]) : [];
  } catch {
    return [];
  }
}

export function saveWorshipSetlist(setlist: SongSummary[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WORSHIP_SETLIST_STORAGE_KEY, JSON.stringify(setlist));
  } catch {
    // Ignore storage quota errors
  }
}

export const WORSHIP_SCHEDULE_STORAGE_KEY = "sbn_worship_schedule_v1";
export const CUSTOM_SONGS_STORAGE_KEY = "sbn_custom_songs_v1";

export interface ScheduleSectionFields {
  sectionId?: string;
  sectionLabel?: string;
  plannedMinutes?: number;
}

export type WorshipScheduleItem =
  | (ScheduleSectionFields & {
      id: string;
      kind: "song";
      song: SongSummary;
      slides?: string[];
      slidesSecondary?: string[];
    })
  | (ScheduleSectionFields & {
      id: string;
      kind: "scripture";
      reference: string;
      versionLabel: string;
      slides: string[];
      slidesSecondary: string[];
    })
  | (ScheduleSectionFields & {
      id: string;
      kind: "custom";
      title: string;
      slides: string[];
      slidesSecondary?: string[];
    });

function pickScheduleSectionFields(entry: Partial<WorshipScheduleItem>): ScheduleSectionFields {
  return {
    ...(typeof entry.sectionId === "string" && entry.sectionId.trim()
      ? { sectionId: entry.sectionId.trim() }
      : {}),
    ...(typeof entry.sectionLabel === "string" && entry.sectionLabel.trim()
      ? { sectionLabel: entry.sectionLabel.trim() }
      : {}),
    ...(typeof entry.plannedMinutes === "number" && Number.isFinite(entry.plannedMinutes)
      ? { plannedMinutes: Math.max(1, Math.min(180, Math.round(entry.plannedMinutes))) }
      : {}),
  };
}

function coerceWorshipScheduleList(input: unknown): WorshipScheduleItem[] {
  if (!Array.isArray(input)) return [];
  const valid: WorshipScheduleItem[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Partial<WorshipScheduleItem>;
    const sec = pickScheduleSectionFields(item);
    if (
      item.kind === "song" &&
      typeof item.id === "string" &&
      item.song &&
      typeof item.song.id === "number" &&
      typeof item.song.title === "string"
    ) {
      valid.push({
        ...sec,
        id: item.id,
        kind: "song",
        song: item.song,
        ...(Array.isArray(item.slides)
          ? { slides: item.slides.filter((s): s is string => typeof s === "string") }
          : {}),
        ...(Array.isArray(item.slidesSecondary)
          ? {
              slidesSecondary: item.slidesSecondary.filter(
                (s): s is string => typeof s === "string"
              ),
            }
          : {}),
      });
    } else if (
      item.kind === "scripture" &&
      typeof item.id === "string" &&
      typeof item.reference === "string" &&
      Array.isArray(item.slides)
    ) {
      valid.push({
        ...sec,
        id: item.id,
        kind: "scripture",
        reference: item.reference,
        versionLabel: typeof item.versionLabel === "string" ? item.versionLabel : "WEB",
        slides: item.slides.filter((s): s is string => typeof s === "string"),
        slidesSecondary: Array.isArray(item.slidesSecondary)
          ? item.slidesSecondary.filter((s): s is string => typeof s === "string")
          : [],
      });
    } else if (
      item.kind === "custom" &&
      typeof item.id === "string" &&
      typeof item.title === "string" &&
      Array.isArray(item.slides)
    ) {
      valid.push({
        ...sec,
        id: item.id,
        kind: "custom",
        title: item.title,
        slides: item.slides.filter((s): s is string => typeof s === "string"),
        slidesSecondary: Array.isArray(item.slidesSecondary)
          ? item.slidesSecondary.filter((s): s is string => typeof s === "string")
          : [],
      });
    }
  }
  return valid;
}

export function buildSyncedServiceQueue(
  schedule: WorshipScheduleItem[],
  customSongs: CustomSongRecord[] = []
): WorshipScheduleItem[] {
  const customMap = new Map<number, CustomSongRecord>();
  for (const cs of customSongs) {
    customMap.set(cs.id, cs);
  }
  return schedule.map((item) => {
    if (item.kind !== "song") return item;
    const customMatch = customMap.get(item.song.id);
    if (customMatch) {
      return {
        ...item,
        slides: customMatch.slides,
        slidesSecondary: customMatch.slidesSecondary,
      };
    }
    return item;
  });
}

export function areServiceQueuesEqual(
  a: WorshipScheduleItem[] | undefined,
  b: WorshipScheduleItem[] | undefined
): boolean {
  const listA = a || [];
  const listB = b || [];
  if (listA.length !== listB.length) return false;
  return JSON.stringify(listA) === JSON.stringify(listB);
}

export function createSongScheduleItem(song: SongSummary): WorshipScheduleItem {
  return {
    id: `song-${song.id}`,
    kind: "song",
    song,
  };
}

export function addScheduleItem(
  schedule: WorshipScheduleItem[],
  item: WorshipScheduleItem
): WorshipScheduleItem[] {
  if (schedule.some((existing) => existing.id === item.id)) {
    return schedule;
  }
  if (
    item.kind === "scripture" &&
    schedule.some(
      (existing) =>
        existing.kind === "scripture" &&
        existing.reference === item.reference &&
        existing.versionLabel === item.versionLabel
    )
  ) {
    return schedule;
  }
  return [...schedule, item];
}

export function removeScheduleItem(
  schedule: WorshipScheduleItem[],
  itemId: string
): WorshipScheduleItem[] {
  return schedule.filter((item) => item.id !== itemId);
}

export function moveScheduleItem(
  schedule: WorshipScheduleItem[],
  itemId: string,
  direction: "up" | "down"
): WorshipScheduleItem[] {
  const idx = schedule.findIndex((item) => item.id === itemId);
  if (idx < 0) return schedule;
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= schedule.length) return schedule;
  const copy = [...schedule];
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export function getNextScheduleItem(
  schedule: WorshipScheduleItem[],
  activeScheduleId: string | null
): WorshipScheduleItem | null {
  if (schedule.length === 0) return null;
  if (!activeScheduleId) return schedule[0];
  const idx = schedule.findIndex((item) => item.id === activeScheduleId);
  if (idx < 0) return schedule[0];
  return idx + 1 < schedule.length ? schedule[idx + 1] : null;
}

export function mergeSetlistIntoSchedule(
  schedule: WorshipScheduleItem[],
  setlist: SongSummary[]
): WorshipScheduleItem[] {
  let next = [...schedule];
  for (const song of setlist) {
    next = addScheduleItem(next, createSongScheduleItem(song));
  }
  return next;
}

export function loadWorshipSchedule(): WorshipScheduleItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WORSHIP_SCHEDULE_STORAGE_KEY);
    if (raw) {
      const parsed = parseWorshipScheduleImport(raw);
      if (parsed) return parsed;
    }
    return loadWorshipSetlist().map(createSongScheduleItem);
  } catch {
    return [];
  }
}

export function saveWorshipSchedule(schedule: WorshipScheduleItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WORSHIP_SCHEDULE_STORAGE_KEY, JSON.stringify(schedule));
  } catch {
    // Ignore storage quota errors
  }
}

export function parseWorshipScheduleImport(rawText: string): WorshipScheduleItem[] | null {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    const candidateArray = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as { items?: unknown }).items)
        ? (parsed as { items: unknown[] }).items
        : null;
    if (!candidateArray) return null;

    const valid: WorshipScheduleItem[] = [];
    for (const entry of candidateArray) {
      if (!entry || typeof entry !== "object") continue;
      const item = entry as Partial<WorshipScheduleItem>;
      if (
        item.kind === "song" &&
        typeof item.id === "string" &&
        item.song &&
        typeof item.song.id === "number" &&
        typeof item.song.title === "string"
      ) {
        valid.push(item as WorshipScheduleItem);
      } else if (
        item.kind === "scripture" &&
        typeof item.id === "string" &&
        typeof item.reference === "string" &&
        Array.isArray(item.slides)
      ) {
        valid.push({
          id: item.id,
          kind: "scripture",
          reference: item.reference,
          versionLabel: typeof item.versionLabel === "string" ? item.versionLabel : "WEB",
          slides: item.slides.filter((s): s is string => typeof s === "string"),
          slidesSecondary: Array.isArray(item.slidesSecondary)
            ? item.slidesSecondary.filter((s): s is string => typeof s === "string")
            : [],
        });
      } else if (
        item.kind === "custom" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        Array.isArray(item.slides)
      ) {
        valid.push({
          id: item.id,
          kind: "custom",
          title: item.title,
          slides: item.slides.filter((s): s is string => typeof s === "string"),
          slidesSecondary: Array.isArray(item.slidesSecondary)
            ? item.slidesSecondary.filter((s): s is string => typeof s === "string")
            : [],
        });
      }
    }
    return valid;
  } catch {
    return null;
  }
}

export interface CustomSongRecord {
  id: number;
  title: string;
  nativeTitle: string;
  key: string;
  author: string;
  slides: string[];
  slidesSecondary: string[];
  updatedAt: number;
}

export function splitLyricsToSlides(rawText: string): string[] {
  return rawText
    .split(/\r?\n\s*\r?\n/)
    .map((block) => block.trim())
    .filter(Boolean);
}

export function customSongToSummary(song: CustomSongRecord): SongSummary {
  const firstLine = song.slides[0]?.split(/\r?\n/)[0]?.trim() || song.title;
  return {
    id: song.id,
    title: song.title,
    nativeTitle: song.nativeTitle || song.title,
    category: "english",
    categoryLabelEn: "Custom Song",
    categoryLabelMl: "സ്വന്തം ഗാനം",
    key: song.key,
    author: song.author || "Church Custom",
    hasDualScript: song.slidesSecondary.some((s) => s.trim().length > 0),
    hasYoutube: false,
    slideCount: song.slides.length,
    previewLine: firstLine,
  };
}

export function customSongToDetail(song: CustomSongRecord): SongDetail {
  return {
    id: song.id,
    title: song.title,
    nativeTitle: song.nativeTitle || song.title,
    category: "english",
    categoryLabelEn: "Custom Song",
    categoryLabelMl: "സ്വന്തം ഗാനം",
    key: song.key,
    author: song.author || "Church Custom",
    notes: "",
    tags: "custom",
    youtubeUrl: "",
    slides: song.slides,
    slidesSecondary: song.slidesSecondary,
  };
}

export function loadCustomWorshipSongs(): CustomSongRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_SONGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomSongRecord =>
        Boolean(item) &&
        typeof item.id === "number" &&
        typeof item.title === "string" &&
        Array.isArray(item.slides)
    );
  } catch {
    return [];
  }
}

export function saveCustomWorshipSongs(songs: CustomSongRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_SONGS_STORAGE_KEY, JSON.stringify(songs));
  } catch {
    // Ignore storage quota errors
  }
}

export interface WorshipStageTemplate {
  id: string;
  labelEn: string;
  labelMl: string;
  title: string;
  slides: string[];
  slidesSecondary: string[];
}

export const WORSHIP_STAGE_TEMPLATES: WorshipStageTemplate[] = [
  {
    id: "welcome-silence",
    labelEn: "Sunday Welcome",
    labelMl: "ഞായറാഴ്ച സ്വാഗതം",
    title: "Welcome to Worship",
    slides: [
      "Welcome to MCC Athinilam Worship Service\n“The Lord is in His holy temple; let all the earth keep silence before Him.”\n— Habakkuk 2:20",
      "Please silence mobile phones and prepare your hearts for worship.",
    ],
    slidesSecondary: [
      "MCC അതിനിലം ആരാധനയിലേക്ക് സ്വാഗതം\n“യഹോവ തന്റെ വിശുദ്ധ മന്ദിരത്തിൽ ഉണ്ട്; സർവ്വഭൂമിയും അവന്റെ സന്നിധിയിൽ മൗനമായിരിക്കട്ടെ.”",
      "ദയവായി മൊബൈൽ ഫോണുകൾ സൈലന്റ് ആക്കി ആരാധനയ്ക്കായി ഒരുങ്ങുക.",
    ],
  },
  {
    id: "lords-prayer",
    labelEn: "The Lord's Prayer",
    labelMl: "കർത്തൃപ്രാർത്ഥന",
    title: "The Lord's Prayer · Matthew 6:9–13",
    slides: [
      "Our Father in heaven,\nhallowed be Your name.\nYour kingdom come,\nYour will be done,\non earth as it is in heaven.",
      "Give us this day our daily bread,\nand forgive us our debts,\nas we also have forgiven our debtors.",
      "And lead us not into temptation,\nbut deliver us from evil.\nFor Yours is the kingdom and the power and the glory forever. Amen.",
    ],
    slidesSecondary: [
      "സ്വർഗ്ഗസ്ഥനായ ഞങ്ങളുടെ പിതാവേ,\nനിന്റെ നാമം വിശുദ്ധീകരിക്കപ്പെടേണമേ.\nനിന്റെ രാജ്യം വരേണമേ;\nനിന്റെ ഇഷ്ടം സ്വർഗ്ഗത്തിലെപ്പോലെ ഭൂമിയിലും ആകേണമേ.",
      "ഞങ്ങൾക്ക് ആവശ്യമുള്ള ആഹാരം ഇന്നു തരേണമേ.\nഞങ്ങളുടെ കടക്കാരോടു ഞങ്ങൾ ക്ഷമിച്ചിരിക്കുന്നതുപോലെ\nഞങ്ങളുടെ കടങ്ങളെ ഞങ്ങളോടും ക്ഷമിക്കേണമേ.",
      "ഞങ്ങളെ പരീക്ഷയിൽ കടത്താതെ ദുഷ്ടനിൽ നിന്നു വിടുവിക്കേണമേ.\nരാജ്യവും ശക്തിയും മഹത്വവും എന്നേക്കും നിനക്കുള്ളതല്ലോ. ആമേൻ.",
    ],
  },
  {
    id: "apostles-creed",
    labelEn: "Apostles' Creed",
    labelMl: "വിശ്വാസപ്രമാണം",
    title: "The Apostles' Creed",
    slides: [
      "I believe in God, the Father Almighty,\nCreator of heaven and earth,\nand in Jesus Christ, His only Son, our Lord.",
      "Who was conceived by the Holy Spirit,\nborn of the Virgin Mary,\nsuffered under Pontius Pilate,\nwas crucified, died, and was buried.",
      "The third day He rose again from the dead.\nHe ascended into heaven,\nand sits at the right hand of God the Father Almighty.",
      "I believe in the Holy Spirit,\nthe holy universal Church,\nthe communion of saints, the forgiveness of sins,\nthe resurrection of the body, and the life everlasting. Amen.",
    ],
    slidesSecondary: [
      "സർവ്വശക്തനായ പിതാവും ആകാശത്തിന്റെയും ഭൂമിയുടെയും സ്രഷ്ടാവുമായ ദൈവത്തിൽ ഞാൻ വിശ്വസിക്കുന്നു.",
      "അവിടുത്തെ ഏകപുത്രനും നമ്മുടെ കർത്താവുമായ യേശുക്രിസ്തുവിലും ഞാൻ വിശ്വസിക്കുന്നു.",
      "മൂന്നാം നാൾ മരിച്ചവരിൽ നിന്ന് ഉയിർത്തെഴുന്നേറ്റു;\nസ്വർഗ്ഗത്തിലേക്കു കരേറി സർവ്വശക്തനായ പിതാവിന്റെ വലതുഭാഗത്തിരിക്കുന്നു.",
      "പരിശുദ്ധാത്മാവിലും, വിശുദ്ധ ക്രിസ്തീയ സഭയിലും,\nപാപമോചനത്തിലും, ശരീരത്തിന്റെ ഉയിർപ്പിലും, നിത്യജീവനിലും ഞാൻ വിശ്വസിക്കുന്നു. ആമേൻ.",
    ],
  },
  {
    id: "benediction",
    labelEn: "Benediction (2 Cor 13:14)",
    labelMl: "ആശീർവാദം",
    title: "Benediction · 2 Corinthians 13:14",
    slides: [
      "May the grace of the Lord Jesus Christ,\nand the love of God,\nand the fellowship of the Holy Spirit\nbe with you all. Amen.",
    ],
    slidesSecondary: [
      "കർത്താവായ യേശുക്രിസ്തുവിന്റെ കൃപയും\nദൈവത്തിന്റെ സ്നേഹവും\nപരിശുദ്ധാത്മാവിന്റെ കൂട്ടായ്മയും\nനിങ്ങളോട് എല്ലാവരോടും കൂടെ ഇരിക്കുമാറാകട്ടെ. ആമേൻ.",
    ],
  },
];

export function readStoredProjectorState(roomId?: string): ProjectorState {
  if (typeof window === "undefined") return DEFAULT_PROJECTOR_STATE;
  try {
    const safeRoom = sanitizeProjectorRoomId(roomId);
    if (safeRoom) {
      const scopedRaw = window.localStorage.getItem(getRoomProjectorStorageKey(safeRoom));
      if (!scopedRaw) return DEFAULT_PROJECTOR_STATE;
      return normalizeProjectorState(JSON.parse(scopedRaw));
    }
    const raw = window.localStorage.getItem(PROJECTOR_STORAGE_KEY);
    if (!raw) return DEFAULT_PROJECTOR_STATE;
    return normalizeProjectorState(JSON.parse(raw));
  } catch {
    return DEFAULT_PROJECTOR_STATE;
  }
}

export function publishProjectorState(state: ProjectorState, roomId?: string): void {
  if (typeof window === "undefined") return;
  const activeRoom = sanitizeProjectorRoomId(roomId) || getOrCreateProjectorRoomId();
  const normalized = normalizeProjectorState(state);
  const serialized = JSON.stringify(normalized);
  try {
    window.localStorage.setItem(getRoomProjectorStorageKey(activeRoom), serialized);
    window.localStorage.setItem(PROJECTOR_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
      const envelope: ProjectorChannelEnvelope = { room: activeRoom, state: normalized };
      ch.postMessage(envelope);
      ch.close();
    } catch {
      // Fallback to storage & server SSE
    }
  }
  if (typeof navigator === "undefined" || navigator.onLine) {
    try {
      void fetch("/api/projector/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: activeRoom, state: normalized }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Offline fallback remains active via localStorage + BroadcastChannel
    }
  }
}

export async function sendRemoteProjectorCommand(
  roomId: string,
  command: ProjectorRemoteCommand
): Promise<{ ok: boolean; error?: string; state?: ProjectorState }> {
  const activeRoom = sanitizeProjectorRoomId(roomId) || getOrCreateProjectorRoomId();
  try {
    const res = await fetch("/api/projector/command", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ room: activeRoom, command }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      state?: ProjectorState;
    } | null;
    if (!res.ok) {
      return {
        ok: false,
        error: data?.error || "Unable to send remote command.",
        state: data?.state ? normalizeProjectorState(data.state) : undefined,
      };
    }
    if (data?.state) {
      const normalized = normalizeProjectorState(data.state);
      const serialized = JSON.stringify(normalized);
      try {
        window.localStorage.setItem(getRoomProjectorStorageKey(activeRoom), serialized);
        window.localStorage.setItem(PROJECTOR_STORAGE_KEY, serialized);
      } catch {
        // Ignore storage restrictions
      }
      if (typeof BroadcastChannel !== "undefined") {
        try {
          const ch = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
          const envelope: ProjectorChannelEnvelope = { room: activeRoom, state: normalized };
          ch.postMessage(envelope);
          ch.close();
        } catch {
          // Ignore BroadcastChannel error
        }
      }
      return { ok: true, state: normalized };
    }
    return { ok: true };
  } catch {
    // Offline/local fallback via room-scoped stored state + BroadcastChannel
    const current = readStoredProjectorState(activeRoom);
    const res = applyRemoteProjectorCommand(
      current,
      command,
      nextMonotonicTimestamp(current.updatedAt)
    );
    if (!res.applied) {
      return { ok: false, error: res.reason };
    }
    publishProjectorState(res.state, activeRoom);
    return { ok: true, state: res.state };
  }
}

export function subscribeProjectorState(
  onState: (state: ProjectorState) => void,
  roomId?: string,
  onConnectionChange?: (connected: boolean) => void,
  role: "output" | "remote" | "console" = "output"
): () => void {
  if (typeof window === "undefined") return () => {};

  const activeRoom = sanitizeProjectorRoomId(roomId) || getOrCreateProjectorRoomId();
  const roomStorageKey = getRoomProjectorStorageKey(activeRoom);
  let latestUpdatedAt = 0;
  let sseOpen = false;
  let lastLocalSyncAt = 0;

  const updateConnection = () => {
    const localFresh = lastLocalSyncAt > 0 && Date.now() - lastLocalSyncAt < 10000;
    onConnectionChange?.(sseOpen || localFresh);
  };

  const emit = (raw: unknown, source: "sse" | "local") => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
    const normalized = normalizeProjectorState(raw);
    const incomingUpdatedAt = normalized.updatedAt;
    // Allow newer updates or server-authoritative resets (incomingUpdatedAt > 0 && diff > 60s backwards only from SSE)
    if (incomingUpdatedAt > 0 && incomingUpdatedAt < latestUpdatedAt) {
      const backwardsSkewMs = latestUpdatedAt - incomingUpdatedAt;
      if (source !== "sse" || backwardsSkewMs < 5000) {
        return;
      }
    }
    if (incomingUpdatedAt > 0) {
      latestUpdatedAt = incomingUpdatedAt;
    }
    if (source === "local") {
      lastLocalSyncAt = Date.now();
    } else {
      sseOpen = true;
    }
    updateConnection();
    onState(normalized);
  };

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      bc = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
      bc.onmessage = (event) => {
        const roomState = extractRoomStateFromChannelMessage(event.data, activeRoom);
        if (roomState) {
          emit(roomState, "local");
        }
      };
    } catch {
      bc = null;
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === roomStorageKey && e.newValue) {
      try {
        emit(JSON.parse(e.newValue), "local");
      } catch {
        // Ignore malformed payload
      }
    }
  };
  window.addEventListener("storage", onStorage);

  let es: EventSource | null = null;
  const connectStream = () => {
    if (typeof EventSource === "undefined") return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    if (es) return;
    try {
      es = new EventSource(
        `/api/projector/stream?room=${encodeURIComponent(activeRoom)}&role=${encodeURIComponent(role)}`
      );
      es.onopen = () => {
        sseOpen = true;
        updateConnection();
      };
      es.onerror = () => {
        sseOpen = false;
        updateConnection();
      };
      es.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as { state?: unknown };
          if (parsed?.state) {
            emit(parsed.state, "sse");
          }
        } catch {
          // Ignore keepalive or malformed frame
        }
      };
    } catch {
      es = null;
    }
  };
  const disconnectStream = () => {
    sseOpen = false;
    if (es) {
      es.close();
      es = null;
    }
    updateConnection();
  };
  connectStream();
  window.addEventListener("online", connectStream);
  window.addEventListener("offline", disconnectStream);

  return () => {
    window.removeEventListener("online", connectStream);
    window.removeEventListener("offline", disconnectStream);
    disconnectStream();
    window.removeEventListener("storage", onStorage);
    if (bc) {
      bc.close();
    }
  };
}

export type ProjectorDisplayPreferenceKeys =
  | "backdrop"
  | "textScale"
  | "scriptMode"
  | "layoutPosition"
  | "transitionMode"
  | "transitionSpeed"
  | "showSlideCounter"
  | "footerStyle"
  | "churchHeader"
  | "churchSubtitle"
  | "broadcastTheme"
  | "broadcastStyle"
  | "stageLayout"
  | "stageShowChords"
  | "bpmPulseEnabled"
  | "backdropMotion"
  | "backdropDim"
  | "backdropBlur"
  | "textReadabilityBoost"
  | "fontFamily"
  | "textAlign"
  | "lineSpacing"
  | "textShadowStrength"
  | "uppercaseLyrics"
  | "safeMargin"
  | "stageShowClock"
  | "stageClock24h"
  | "stageShowNextSlide"
  | "stageShowNotes"
  | "remoteControlEnabled";

export type ProjectorDisplayPreferences = Pick<ProjectorState, ProjectorDisplayPreferenceKeys>;

export interface ProjectorThemePreset {
  id: string;
  nameEn: string;
  nameMl: string;
  subtitleEn: string;
  subtitleMl: string;
  previewBg: string;
  previewAccent: string;
  patch: Partial<ProjectorDisplayPreferences>;
}

export const PROJECTOR_THEME_PRESETS: ProjectorThemePreset[] = [
  {
    id: "cathedral-gold",
    nameEn: "Cathedral Gold",
    nameMl: "സുവർണ്ണ സങ്കേതം",
    subtitleEn: "Classic serif · Centered · Warm gold",
    subtitleMl: "ക്ലാസിക് സെരിഫ് · സുവർണ്ണ നിറം",
    previewBg: "linear-gradient(135deg, #1b140d 0%, #09090b 100%)",
    previewAccent: "#e5c384",
    patch: {
      backdrop: "sanctuary-pavilion",
      fontFamily: "serif",
      textScale: "lg",
      textAlign: "center",
      layoutPosition: "center",
      lineSpacing: "normal",
      textShadowStrength: "soft",
      uppercaseLyrics: false,
      backdropDim: 68,
      backdropBlur: false,
      backdropMotion: true,
      textReadabilityBoost: false,
      safeMargin: "standard",
      footerStyle: "standard",
    },
  },
  {
    id: "daylight-hall",
    nameEn: "Daylight Hall",
    nameMl: "പകൽ വെളിച്ചം",
    subtitleEn: "Bright warm paper · High daylight legibility",
    subtitleMl: "തെളിഞ്ഞ പകൽ ഹാൾ തീം",
    previewBg: "linear-gradient(135deg, #faf6ee 0%, #ebe1cf 100%)",
    previewAccent: "#7d5721",
    patch: {
      backdrop: "light-paper",
      fontFamily: "sans",
      textScale: "lg",
      textAlign: "center",
      layoutPosition: "center",
      lineSpacing: "relaxed",
      textShadowStrength: "none",
      uppercaseLyrics: false,
      backdropDim: 0,
      backdropBlur: false,
      textReadabilityBoost: false,
      safeMargin: "standard",
      footerStyle: "standard",
    },
  },
  {
    id: "modern-stage",
    nameEn: "Modern Stage",
    nameMl: "ആധുനിക സ്റ്റേജ്",
    subtitleEn: "Condensed uppercase · Bold drop shadow",
    subtitleMl: "വലിയ അക്ഷരങ്ങൾ · ആഴമുള്ള നിഴൽ",
    previewBg: "linear-gradient(135deg, #0d1c2e 0%, #060911 100%)",
    previewAccent: "#9ec5eb",
    patch: {
      backdrop: "cross-sanctuary",
      fontFamily: "condensed",
      textScale: "xl",
      textAlign: "center",
      layoutPosition: "center",
      lineSpacing: "compact",
      textShadowStrength: "strong",
      uppercaseLyrics: true,
      backdropDim: 70,
      backdropBlur: true,
      backdropMotion: true,
      textReadabilityBoost: false,
      safeMargin: "wide",
      footerStyle: "minimal",
    },
  },
  {
    id: "broadcast-lower3rd",
    nameEn: "Broadcast Lower-3rd",
    nameMl: "ലൈവ് സ്ട്രീം ലോവർ-3rd",
    subtitleEn: "Bottom bar · Clean stream-safe framing",
    subtitleMl: "താഴെയുള്ള ബാർ · സ്ട്രീം സജ്ജം",
    previewBg: "linear-gradient(135deg, #0b111b 0%, #151d2b 100%)",
    previewAccent: "#34d399",
    patch: {
      backdrop: "starry-galilee",
      fontFamily: "sans",
      textScale: "md",
      textAlign: "center",
      layoutPosition: "lower-third",
      lineSpacing: "normal",
      textShadowStrength: "soft",
      uppercaseLyrics: false,
      backdropDim: 62,
      backdropBlur: false,
      broadcastTheme: "lower-third-dark",
      safeMargin: "standard",
      footerStyle: "minimal",
    },
  },
  {
    id: "high-contrast",
    nameEn: "High Contrast",
    nameMl: "ഹൈ കോൺട്രാസ്റ്റ്",
    subtitleEn: "Pure obsidian · XL text · Accessibility boost",
    subtitleMl: "വ്യക്തത കൂടിയ വലിയ അക്ഷരങ്ങൾ",
    previewBg: "linear-gradient(135deg, #000000 0%, #18181b 100%)",
    previewAccent: "#fbbf24",
    patch: {
      backdrop: "obsidian",
      fontFamily: "sans",
      textScale: "xl",
      textAlign: "center",
      layoutPosition: "center",
      lineSpacing: "relaxed",
      textShadowStrength: "strong",
      uppercaseLyrics: false,
      backdropDim: 82,
      backdropBlur: true,
      textReadabilityBoost: true,
      safeMargin: "wide",
      footerStyle: "standard",
    },
  },
];

export function extractProjectorDisplayPreferences(
  state: ProjectorState
): ProjectorDisplayPreferences {
  return {
    backdrop: state.backdrop,
    textScale: state.textScale,
    scriptMode: state.scriptMode,
    layoutPosition: state.layoutPosition,
    transitionMode: state.transitionMode,
    transitionSpeed: state.transitionSpeed,
    showSlideCounter: state.showSlideCounter,
    footerStyle: state.footerStyle,
    churchHeader: state.churchHeader,
    churchSubtitle: state.churchSubtitle,
    broadcastTheme: state.broadcastTheme,
    broadcastStyle: state.broadcastStyle,
    stageLayout: state.stageLayout,
    stageShowChords: state.stageShowChords,
    bpmPulseEnabled: state.bpmPulseEnabled,
    backdropMotion: state.backdropMotion,
    backdropDim: state.backdropDim,
    backdropBlur: state.backdropBlur,
    textReadabilityBoost: state.textReadabilityBoost,
    fontFamily: state.fontFamily,
    textAlign: state.textAlign,
    lineSpacing: state.lineSpacing,
    textShadowStrength: state.textShadowStrength,
    uppercaseLyrics: state.uppercaseLyrics,
    safeMargin: state.safeMargin,
    stageShowClock: state.stageShowClock,
    stageClock24h: state.stageClock24h,
    stageShowNextSlide: state.stageShowNextSlide,
    stageShowNotes: state.stageShowNotes,
    remoteControlEnabled: state.remoteControlEnabled,
  };
}

export function resetProjectorDisplayPreferences(state: ProjectorState): ProjectorState {
  const defaults = extractProjectorDisplayPreferences(DEFAULT_PROJECTOR_STATE);
  return {
    ...state,
    ...defaults,
    updatedAt: nextMonotonicTimestamp(state.updatedAt),
  };
}

export function parseProjectorSettingsImport(
  rawJson: string,
  currentState: ProjectorState
): Partial<ProjectorDisplayPreferences> | null {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const candidate = parsed.settings && typeof parsed.settings === "object" ? parsed.settings : parsed;
    const normalized = normalizeProjectorState({
      ...currentState,
      ...(candidate as Record<string, unknown>),
    });
    return extractProjectorDisplayPreferences(normalized);
  } catch {
    return null;
  }
}
