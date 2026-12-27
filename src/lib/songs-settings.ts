import type { Locale, ThemeMode } from "../types/bible";
import type { SongDetail } from "../types/songs";

export type SongsScriptMode = "both" | "primary" | "secondary";
export type SongsReaderThemeId = "auto" | "ivory" | "crisp" | "slate" | "oled" | "amber";
export type SongsTextAlign = "left" | "center";
export type SongsLineSpacing = "compact" | "normal" | "relaxed";
export type SongsFontWeight = "regular" | "semibold";
export type SongsCardStyle = "alternating" | "minimal" | "contrast";
export type SongsCopyFormat = "plain" | "slides" | "bilingual";
export type SongsDefaultCategory = "all" | "malayalam" | "sunday-school" | "english";

export interface SongsUserPreferences {
  scriptMode: SongsScriptMode;
  fontSize: number;
  textAlign: SongsTextAlign;
  lineSpacing: SongsLineSpacing;
  fontWeight: SongsFontWeight;
  readerTheme: SongsReaderThemeId;
  cardStyle: SongsCardStyle;
  focusHeader: boolean;
  showStanzaNumbers: boolean;
  showVerseJumpBar: boolean;
  showSongDetails: boolean;
  autoScrollTopOnNav: boolean;
  keyboardArrowNav: boolean;
  keepScreenAwake: boolean;
  autoScrollSpeed: number;
  copyFormat: SongsCopyFormat;
  defaultCategory: SongsDefaultCategory;
}

export interface SongStageAdjustment {
  transpose: number; // -6 to +6
  capo: number; // 0 to 7
  bpm?: number;
}

export interface SongsReaderThemePreset {
  id: SongsReaderThemeId;
  labelEn: string;
  labelMl: string;
  subtitleEn: string;
  subtitleMl: string;
  swatchBg: string;
  swatchInk: string;
  swatchAccent: string;
}

export const SONGS_PREFS_STORAGE_KEY = "sbn_songs_preferences_v1";
export const SONGS_STAGE_STORAGE_KEY = "sbn_songs_stage_adjustments_v1";

export const DEFAULT_SONGS_PREFERENCES: SongsUserPreferences = {
  scriptMode: "primary",
  fontSize: 21,
  textAlign: "left",
  lineSpacing: "normal",
  fontWeight: "regular",
  readerTheme: "auto",
  cardStyle: "alternating",
  focusHeader: false,
  showStanzaNumbers: true,
  showVerseJumpBar: false,
  showSongDetails: true,
  autoScrollTopOnNav: true,
  keyboardArrowNav: true,
  keepScreenAwake: false,
  autoScrollSpeed: 1.0,
  copyFormat: "plain",
  defaultCategory: "malayalam",
};

export const SONGS_READER_THEMES: readonly SongsReaderThemePreset[] = [
  {
    id: "auto",
    labelEn: "Auto",
    labelMl: "ഓട്ടോ",
    subtitleEn: "Follows app Light/Dark",
    subtitleMl: "ആപ്പ് തീം പിന്തുടരുന്നു",
    swatchBg: "#F4F8FD",
    swatchInk: "#0F213A",
    swatchAccent: "#1D4ED8",
  },
  {
    id: "ivory",
    labelEn: "Ivory Paper",
    labelMl: "ഐവറി പേപ്പർ",
    subtitleEn: "Warm hymnal cream",
    subtitleMl: "മൃദുവായ ക്രീം പേപ്പർ",
    swatchBg: "#FBF7EE",
    swatchInk: "#241C14",
    swatchAccent: "#9A6B2F",
  },
  {
    id: "crisp",
    labelEn: "Daylight",
    labelMl: "ബ്രൈറ്റ് ലൈറ്റ്",
    subtitleEn: "High-clarity crisp white",
    subtitleMl: "തെളിഞ്ഞ വെള്ള നിറം",
    swatchBg: "#FFFFFF",
    swatchInk: "#0B1930",
    swatchAccent: "#1D4ED8",
  },
  {
    id: "slate",
    labelEn: "Stage Slate",
    labelMl: "സ്റ്റേജ് സ്ലേറ്റ്",
    subtitleEn: "Low-glare blue slate",
    subtitleMl: "സ്റ്റേജ് ഡാർക്ക് സ്ലേറ്റ്",
    swatchBg: "#111C2E",
    swatchInk: "#EDF4FF",
    swatchAccent: "#38BDF8",
  },
  {
    id: "oled",
    labelEn: "OLED Night",
    labelMl: "കറുത്ത രാത്രി",
    subtitleEn: "Pitch black sanctuary",
    subtitleMl: "പൂർണ്ണ കറുപ്പ്",
    swatchBg: "#000000",
    swatchInk: "#FFFFFF",
    swatchAccent: "#60A5FA",
  },
  {
    id: "amber",
    labelEn: "Amber Stand",
    labelMl: "ആംബർ മോഡ്",
    subtitleEn: "Warm gold on obsidian",
    subtitleMl: "മങ്ങിയ വെളിച്ചത്തിന്",
    swatchBg: "#120F0C",
    swatchInk: "#F5DEB3",
    swatchAccent: "#E2A856",
  },
] as const;

export function getLineHeightForSpacing(spacing: SongsLineSpacing): number {
  switch (spacing) {
    case "compact":
      return 1.44;
    case "relaxed":
      return 1.88;
    case "normal":
    default:
      return 1.62;
  }
}

export function clampSongFontSize(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return DEFAULT_SONGS_PREFERENCES.fontSize;
  return Math.min(40, Math.max(15, Math.round(num)));
}

export function clampAutoScrollSpeed(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 1.0;
  return Math.min(3.0, Math.max(0.4, Math.round(num * 10) / 10));
}

export function parseSongsPreferences(
  raw: string | null | undefined
): SongsUserPreferences {
  if (!raw) return { ...DEFAULT_SONGS_PREFERENCES };
  try {
    const parsed = JSON.parse(raw) as Partial<SongsUserPreferences>;
    const validScripts: SongsScriptMode[] = ["primary", "both", "secondary"];
    const validAligns: SongsTextAlign[] = ["left", "center"];
    const validSpacings: SongsLineSpacing[] = ["compact", "normal", "relaxed"];
    const validWeights: SongsFontWeight[] = ["regular", "semibold"];
    const validThemes: SongsReaderThemeId[] = [
      "auto",
      "ivory",
      "crisp",
      "slate",
      "oled",
      "amber",
    ];
    const validCards: SongsCardStyle[] = ["alternating", "minimal", "contrast"];
    const validCopies: SongsCopyFormat[] = ["plain", "slides", "bilingual"];
    const validCategories: SongsDefaultCategory[] = [
      "all",
      "malayalam",
      "sunday-school",
      "english",
    ];

    return {
      scriptMode: validScripts.includes(parsed.scriptMode as SongsScriptMode)
        ? (parsed.scriptMode as SongsScriptMode)
        : DEFAULT_SONGS_PREFERENCES.scriptMode,
      fontSize: clampSongFontSize(parsed.fontSize),
      textAlign: validAligns.includes(parsed.textAlign as SongsTextAlign)
        ? (parsed.textAlign as SongsTextAlign)
        : DEFAULT_SONGS_PREFERENCES.textAlign,
      lineSpacing: validSpacings.includes(parsed.lineSpacing as SongsLineSpacing)
        ? (parsed.lineSpacing as SongsLineSpacing)
        : DEFAULT_SONGS_PREFERENCES.lineSpacing,
      fontWeight: validWeights.includes(parsed.fontWeight as SongsFontWeight)
        ? (parsed.fontWeight as SongsFontWeight)
        : DEFAULT_SONGS_PREFERENCES.fontWeight,
      readerTheme: validThemes.includes(parsed.readerTheme as SongsReaderThemeId)
        ? (parsed.readerTheme as SongsReaderThemeId)
        : DEFAULT_SONGS_PREFERENCES.readerTheme,
      cardStyle: validCards.includes(parsed.cardStyle as SongsCardStyle)
        ? (parsed.cardStyle as SongsCardStyle)
        : DEFAULT_SONGS_PREFERENCES.cardStyle,
      focusHeader:
        typeof parsed.focusHeader === "boolean"
          ? parsed.focusHeader
          : DEFAULT_SONGS_PREFERENCES.focusHeader,
      showStanzaNumbers:
        typeof parsed.showStanzaNumbers === "boolean"
          ? parsed.showStanzaNumbers
          : DEFAULT_SONGS_PREFERENCES.showStanzaNumbers,
      showVerseJumpBar:
        typeof parsed.showVerseJumpBar === "boolean"
          ? parsed.showVerseJumpBar
          : DEFAULT_SONGS_PREFERENCES.showVerseJumpBar,
      showSongDetails:
        typeof parsed.showSongDetails === "boolean"
          ? parsed.showSongDetails
          : DEFAULT_SONGS_PREFERENCES.showSongDetails,
      autoScrollTopOnNav:
        typeof parsed.autoScrollTopOnNav === "boolean"
          ? parsed.autoScrollTopOnNav
          : DEFAULT_SONGS_PREFERENCES.autoScrollTopOnNav,
      keyboardArrowNav:
        typeof parsed.keyboardArrowNav === "boolean"
          ? parsed.keyboardArrowNav
          : DEFAULT_SONGS_PREFERENCES.keyboardArrowNav,
      keepScreenAwake:
        typeof parsed.keepScreenAwake === "boolean"
          ? parsed.keepScreenAwake
          : DEFAULT_SONGS_PREFERENCES.keepScreenAwake,
      autoScrollSpeed: clampAutoScrollSpeed(parsed.autoScrollSpeed),
      copyFormat: validCopies.includes(parsed.copyFormat as SongsCopyFormat)
        ? (parsed.copyFormat as SongsCopyFormat)
        : DEFAULT_SONGS_PREFERENCES.copyFormat,
      defaultCategory: validCategories.includes(
        parsed.defaultCategory as SongsDefaultCategory
      )
        ? (parsed.defaultCategory as SongsDefaultCategory)
        : DEFAULT_SONGS_PREFERENCES.defaultCategory,
    };
  } catch {
    return { ...DEFAULT_SONGS_PREFERENCES };
  }
}

export function loadSongsPreferences(): SongsUserPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_SONGS_PREFERENCES };
  try {
    return parseSongsPreferences(window.localStorage.getItem(SONGS_PREFS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_SONGS_PREFERENCES };
  }
}

export function saveSongsPreferences(prefs: SongsUserPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SONGS_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ResolvedSongsThemeTokens {
  isForcedTheme: boolean;
  isDarkSurface: boolean;
  articleStyle?: Record<string, string>;
  baseCardStyle?: Record<string, string>;
  altCardStyle?: Record<string, string>;
  primaryTextColor?: string;
  secondaryTextColor?: string;
  numberAccentColor?: string;
}

export function resolveSongsThemeTokens(
  themeId: SongsReaderThemeId,
  appTheme: ThemeMode
): ResolvedSongsThemeTokens {
  if (themeId === "auto") {
    return {
      isForcedTheme: false,
      isDarkSurface: appTheme === "dark",
    };
  }

  switch (themeId) {
    case "ivory":
      return {
        isForcedTheme: true,
        isDarkSurface: false,
        articleStyle: {
          backgroundColor: "#FBF7EE",
          borderColor: "rgba(120, 86, 40, 0.16)",
        },
        baseCardStyle: {
          backgroundColor: "rgba(255, 253, 248, 0.85)",
          borderColor: "rgba(120, 86, 40, 0.10)",
        },
        altCardStyle: {
          backgroundColor: "rgba(241, 232, 214, 0.72)",
          borderColor: "rgba(154, 107, 47, 0.18)",
        },
        primaryTextColor: "#241C14",
        secondaryTextColor: "#5C4B38",
        numberAccentColor: "#9A6B2F",
      };
    case "crisp":
      return {
        isForcedTheme: true,
        isDarkSurface: false,
        articleStyle: {
          backgroundColor: "#FFFFFF",
          borderColor: "rgba(15, 33, 58, 0.12)",
        },
        baseCardStyle: {
          backgroundColor: "#FFFFFF",
          borderColor: "rgba(15, 33, 58, 0.08)",
        },
        altCardStyle: {
          backgroundColor: "#F2F6FC",
          borderColor: "rgba(29, 78, 216, 0.12)",
        },
        primaryTextColor: "#0B1930",
        secondaryTextColor: "#334E73",
        numberAccentColor: "#1D4ED8",
      };
    case "slate":
      return {
        isForcedTheme: true,
        isDarkSurface: true,
        articleStyle: {
          backgroundColor: "#0F192A",
          borderColor: "rgba(147, 197, 253, 0.16)",
        },
        baseCardStyle: {
          backgroundColor: "rgba(19, 32, 54, 0.72)",
          borderColor: "rgba(147, 197, 253, 0.10)",
        },
        altCardStyle: {
          backgroundColor: "rgba(24, 42, 70, 0.90)",
          borderColor: "rgba(56, 189, 248, 0.18)",
        },
        primaryTextColor: "#F0F6FF",
        secondaryTextColor: "#B6CCE8",
        numberAccentColor: "#38BDF8",
      };
    case "oled":
      return {
        isForcedTheme: true,
        isDarkSurface: true,
        articleStyle: {
          backgroundColor: "#000000",
          borderColor: "rgba(255, 255, 255, 0.16)",
        },
        baseCardStyle: {
          backgroundColor: "#070709",
          borderColor: "rgba(255, 255, 255, 0.10)",
        },
        altCardStyle: {
          backgroundColor: "#10131A",
          borderColor: "rgba(96, 165, 250, 0.20)",
        },
        primaryTextColor: "#FFFFFF",
        secondaryTextColor: "#CBD5E1",
        numberAccentColor: "#60A5FA",
      };
    case "amber":
      return {
        isForcedTheme: true,
        isDarkSurface: true,
        articleStyle: {
          backgroundColor: "#120F0C",
          borderColor: "rgba(226, 168, 86, 0.20)",
        },
        baseCardStyle: {
          backgroundColor: "#17130F",
          borderColor: "rgba(226, 168, 86, 0.12)",
        },
        altCardStyle: {
          backgroundColor: "#201A14",
          borderColor: "rgba(226, 168, 86, 0.22)",
        },
        primaryTextColor: "#F7E6C4",
        secondaryTextColor: "#D6BA8A",
        numberAccentColor: "#E8B45E",
      };
  }
}

const SHARP_NOTES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

const FLAT_NOTES = [
  "C",
  "Db",
  "D",
  "Eb",
  "E",
  "F",
  "Gb",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

const NOTE_TO_INDEX: Record<string, number> = {
  C: 0,
  "B#": 0,
  "C#": 1,
  DB: 1,
  D: 2,
  "D#": 3,
  EB: 3,
  E: 4,
  FB: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  GB: 6,
  G: 7,
  "G#": 8,
  AB: 8,
  A: 9,
  "A#": 10,
  BB: 10,
  B: 11,
  CB: 11,
};

export const COMMON_MUSICAL_KEYS = [
  "C",
  "Cm",
  "D",
  "Dm",
  "E",
  "Em",
  "F",
  "Fm",
  "G",
  "Gm",
  "A",
  "Am",
  "Bb",
  "B",
] as const;

/**
 * Transposes a musical key string (e.g. "G", "Am", "Bb Major", "F#m")
 * by a semitone delta (-11 to +11). Preserves minor suffix and optional qualifiers.
 */
export function transposeMusicalKey(
  rawKey: string | null | undefined,
  semitones: number,
  preferFlats = false
): string {
  const cleaned = (rawKey || "").trim();
  if (!cleaned) return "";
  const match = cleaned.match(/^([A-Ga-g])([#b♯♭]?)(.*)$/);
  if (!match) return cleaned;

  const [, letterRaw, accidentalRaw, suffix] = match;
  const accidental = accidentalRaw.replace("♯", "#").replace("♭", "b");
  const lookup = `${letterRaw.toUpperCase()}${accidental.toUpperCase()}`;
  const startIndex = NOTE_TO_INDEX[lookup];
  if (startIndex === undefined) return cleaned;

  const delta = Math.trunc(semitones);
  const nextIndex = (((startIndex + delta) % 12) + 12) % 12;
  const useFlats =
    preferFlats ||
    (accidental === "b" && delta !== 0 ? true : [1, 3, 5, 8, 10].includes(nextIndex) && delta < 0);
  const noteName = useFlats ? FLAT_NOTES[nextIndex] : SHARP_NOTES[nextIndex];
  return `${noteName}${suffix}`;
}

/**
 * Given the sounding key and capo fret (0..7), returns the chord-shape key to play.
 */
export function computeCapoShapeKey(
  soundingKey: string | null | undefined,
  capoFret: number
): string {
  const fret = Math.max(0, Math.min(11, Math.trunc(capoFret)));
  if (!soundingKey || fret === 0) return (soundingKey || "").trim();
  return transposeMusicalKey(soundingKey, -fret, true);
}

export function loadStageAdjustmentsMap(): Record<string, SongStageAdjustment> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SONGS_STAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<SongStageAdjustment>>;
    const out: Record<string, SongStageAdjustment> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === "object") {
        out[k] = {
          transpose:
            typeof v.transpose === "number"
              ? Math.max(-6, Math.min(6, Math.trunc(v.transpose)))
              : 0,
          capo:
            typeof v.capo === "number" ? Math.max(0, Math.min(7, Math.trunc(v.capo))) : 0,
          bpm:
            typeof v.bpm === "number" && Number.isFinite(v.bpm)
              ? Math.max(40, Math.min(200, Math.round(v.bpm)))
              : undefined,
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStageAdjustmentsMap(map: Record<string, SongStageAdjustment>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SONGS_STAGE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatSongLyricsForCopy(
  song: Pick<
    SongDetail,
    "title" | "nativeTitle" | "slides" | "slidesSecondary" | "key" | "author"
  >,
  options: {
    scriptMode: SongsScriptMode;
    copyFormat: SongsCopyFormat;
    hasDualScript: boolean;
    effectiveKey?: string;
  }
): string {
  const { scriptMode, copyFormat, hasDualScript, effectiveKey } = options;
  const header =
    song.nativeTitle && song.nativeTitle !== song.title
      ? `${song.nativeTitle} (${song.title})`
      : song.title;

  const metaParts: string[] = [];
  const keyLabel = (effectiveKey || song.key || "").trim();
  if (keyLabel) metaParts.push(`Key: ${keyLabel}`);
  if (song.author?.trim()) metaParts.push(song.author.trim());

  const slideCount = Math.max(song.slides.length, song.slidesSecondary.length);
  const blocks: string[] = [];

  for (let i = 0; i < slideCount; i++) {
    const primary = song.slides[i]?.trim() || "";
    const secondary = song.slidesSecondary[i]?.trim() || "";

    let chunk = "";
    if (copyFormat === "bilingual" && hasDualScript) {
      chunk = [primary, secondary].filter(Boolean).join("\n");
    } else if (scriptMode === "primary" || !hasDualScript) {
      chunk = primary;
    } else if (scriptMode === "secondary") {
      chunk = secondary || primary;
    } else {
      chunk = [primary, secondary].filter(Boolean).join("\n");
    }

    if (!chunk) continue;
    if (copyFormat === "slides") {
      blocks.push(`[Slide ${i + 1}]\n${chunk}`);
    } else {
      blocks.push(chunk);
    }
  }

  const headLines = metaParts.length > 0 ? `${header}\n${metaParts.join(" · ")}` : header;
  return `${headLines}\n\n${blocks.join("\n\n")}`.trim();
}

export interface SongsBackupPayload {
  version: 1;
  savedIds: number[];
  preferences?: Partial<SongsUserPreferences>;
}

export function buildSongsBackupJson(
  savedIds: number[],
  preferences: SongsUserPreferences
): string {
  const payload: SongsBackupPayload = {
    version: 1,
    savedIds: savedIds.filter((n) => typeof n === "number" && Number.isFinite(n)),
    preferences,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseSongsBackupJson(raw: string): SongsBackupPayload | null {
  try {
    const parsed = JSON.parse(raw) as Partial<SongsBackupPayload>;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.savedIds)) {
      return null;
    }
    const cleanIds = Array.from(
      new Set(
        parsed.savedIds.filter(
          (n): n is number => typeof n === "number" && Number.isInteger(n) && n > 0
        )
      )
    );
    return {
      version: 1,
      savedIds: cleanIds,
      preferences:
        parsed.preferences && typeof parsed.preferences === "object"
          ? parseSongsPreferences(JSON.stringify(parsed.preferences))
          : undefined,
    };
  } catch {
    return null;
  }
}

export function getDisplayThemeLabel(
  id: SongsReaderThemeId,
  locale: Locale
): string {
  const found = SONGS_READER_THEMES.find((t) => t.id === id);
  if (!found) return id;
  return locale === "ml" ? found.labelMl : found.labelEn;
}
