import {
  DEFAULT_READER_APPEARANCE,
  parseReaderAppearance,
  type ReaderAppearancePreference,
  type ReaderPresetId,
} from "./reader-appearance";
import {
  DEFAULT_MALAYALAM_FONT_ID,
  isValidMalayalamFontId,
  type MalayalamFontId,
} from "./malayalam-font";

export type BibleEnglishFont = "serif" | "editorial" | "sans";
export type BibleFontWeight = "regular" | "medium";
export type BibleLineSpacing = "compact" | "balanced" | "relaxed";
export type BibleVerseSpacing = "tight" | "normal" | "airy";
export type BibleLetterSpacing = "tight" | "normal" | "wide";
export type BibleTextAlign = "left" | "justify";
export type BibleChapterHeaderStyle = "rich" | "minimal";
export type BibleReadingFlow = "verse-by-verse" | "paragraph";
export type BibleColumnMeasure = "narrow" | "balanced" | "wide";
export type BibleParallelLayout = "columns" | "interleaved";
export type BibleVerseNumbersStyle = "superscript" | "badge" | "hidden";
export type BibleCopyFormat = "reference" | "inline" | "plain";
export type BibleReadingProfileId = "classic" | "devotional" | "pulpit" | "sanctuary";

export interface BibleReaderSettings {
  fontSize: number;
  englishFont: BibleEnglishFont;
  fontWeight: BibleFontWeight;
  lineSpacing: BibleLineSpacing;
  verseSpacing: BibleVerseSpacing;
  letterSpacing: BibleLetterSpacing;
  textAlign: BibleTextAlign;
  blueLightWarmth: number; // 0 to 40 (%)
  chapterHeaderStyle: BibleChapterHeaderStyle;
  showChapterProgress: boolean;
  readingFlow: BibleReadingFlow;
  columnMeasure: BibleColumnMeasure;
  parallelLayout: BibleParallelLayout;
  verseNumbersStyle: BibleVerseNumbersStyle;
  showDropCap: boolean;
  showHeadings: boolean;
  showPersonalMarks: boolean;
  copyFormat: BibleCopyFormat;
  keepScreenAwake: boolean;
  keyboardNavigation: boolean;
  swipeChapters: boolean;
  autoHideToolbar: boolean;
}

export const BIBLE_SETTINGS_STORAGE_KEY = "sbn_bible_reader_settings_v1";

export const DEFAULT_BIBLE_READER_SETTINGS: BibleReaderSettings = {
  fontSize: 19,
  englishFont: "serif",
  fontWeight: "regular",
  lineSpacing: "balanced",
  verseSpacing: "normal",
  letterSpacing: "normal",
  textAlign: "left",
  blueLightWarmth: 0,
  chapterHeaderStyle: "rich",
  showChapterProgress: true,
  readingFlow: "verse-by-verse",
  columnMeasure: "balanced",
  parallelLayout: "columns",
  verseNumbersStyle: "superscript",
  showDropCap: true,
  showHeadings: true,
  showPersonalMarks: true,
  copyFormat: "reference",
  keepScreenAwake: false,
  keyboardNavigation: true,
  swipeChapters: true,
  autoHideToolbar: true,
};

export interface BibleReadingProfile {
  id: BibleReadingProfileId;
  labelEn: string;
  labelMl: string;
  descEn: string;
  descMl: string;
  appearancePresetId: Exclude<ReaderPresetId, "custom">;
  settingsPatch: Partial<BibleReaderSettings>;
}

export const BIBLE_READING_PROFILES: readonly BibleReadingProfile[] = [
  {
    id: "classic",
    labelEn: "Classic Study",
    labelMl: "ക്ലാസിക് പഠനം",
    descEn: "Verses & study notes",
    descMl: "വാക്യവും പഠനവും",
    appearancePresetId: "auto",
    settingsPatch: {
      fontSize: 19,
      englishFont: "serif",
      fontWeight: "regular",
      lineSpacing: "balanced",
      verseSpacing: "normal",
      letterSpacing: "normal",
      readingFlow: "verse-by-verse",
      chapterHeaderStyle: "rich",
      verseNumbersStyle: "superscript",
      blueLightWarmth: 0,
    },
  },
  {
    id: "devotional",
    labelEn: "Devotional",
    labelMl: "ധ്യാന വായന",
    descEn: "Ivory book prose",
    descMl: "ധ്യാന പുസ്തക രൂപം",
    appearancePresetId: "cream",
    settingsPatch: {
      fontSize: 20,
      englishFont: "editorial",
      fontWeight: "regular",
      lineSpacing: "relaxed",
      verseSpacing: "normal",
      letterSpacing: "normal",
      readingFlow: "paragraph",
      chapterHeaderStyle: "rich",
      verseNumbersStyle: "superscript",
      blueLightWarmth: 10,
    },
  },
  {
    id: "pulpit",
    labelEn: "Pulpit Large",
    labelMl: "വലിയ അക്ഷരം",
    descEn: "24px large print",
    descMl: "വലിയ അക്ഷര വായന",
    appearancePresetId: "white",
    settingsPatch: {
      fontSize: 24,
      englishFont: "sans",
      fontWeight: "medium",
      lineSpacing: "relaxed",
      verseSpacing: "airy",
      letterSpacing: "wide",
      readingFlow: "verse-by-verse",
      chapterHeaderStyle: "minimal",
      verseNumbersStyle: "badge",
      blueLightWarmth: 0,
    },
  },
  {
    id: "sanctuary",
    labelEn: "Night Warmth",
    labelMl: "രാത്രി സന്ധ്യ",
    descEn: "Warm amber night",
    descMl: "കണ്ണിനു സുഖ സന്ധ്യ",
    appearancePresetId: "sepia-night",
    settingsPatch: {
      fontSize: 20,
      englishFont: "serif",
      fontWeight: "regular",
      lineSpacing: "relaxed",
      verseSpacing: "normal",
      letterSpacing: "normal",
      readingFlow: "verse-by-verse",
      chapterHeaderStyle: "minimal",
      verseNumbersStyle: "superscript",
      blueLightWarmth: 20,
    },
  },
] as const;

export function findMatchingReadingProfile(
  settings: BibleReaderSettings,
  appearance: ReaderAppearancePreference
): BibleReadingProfileId | null {
  for (const profile of BIBLE_READING_PROFILES) {
    if (appearance.presetId !== profile.appearancePresetId) continue;
    const entries = Object.entries(profile.settingsPatch) as Array<
      [keyof BibleReaderSettings, BibleReaderSettings[keyof BibleReaderSettings]]
    >;
    if (entries.every(([key, val]) => settings[key] === val)) {
      return profile.id;
    }
  }
  return null;
}

export interface BibleEnglishFontOption {
  id: BibleEnglishFont;
  labelEn: string;
  labelMl: string;
  subtitleEn: string;
  subtitleMl: string;
  fontFamily: string;
  sampleText: string;
}

export const BIBLE_ENGLISH_FONT_OPTIONS: readonly BibleEnglishFontOption[] = [
  {
    id: "serif",
    labelEn: "Source Serif",
    labelMl: "സോഴ്സ് സെരിഫ്",
    subtitleEn: "Classic Bible serif",
    subtitleMl: "ക്ലാസിക് ബൈബിൾ സെരിഫ്",
    fontFamily: '"Source Serif 4", Georgia, serif',
    sampleText: "In the beginning was the Word.",
  },
  {
    id: "editorial",
    labelEn: "Newsreader",
    labelMl: "ന്യൂസ്റീഡർ",
    subtitleEn: "Editorial book print",
    subtitleMl: "പുസ്തക അച്ചടി ശൈലി",
    fontFamily: '"Newsreader", "Source Serif 4", Georgia, serif',
    sampleText: "In the beginning was the Word.",
  },
  {
    id: "sans",
    labelEn: "Jakarta Sans",
    labelMl: "ജക്കാർത്ത സാൻസ്",
    subtitleEn: "Crisp modern sans",
    subtitleMl: "വൃത്തിയുള്ള സ്ക്രീൻ സാൻസ്",
    fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
    sampleText: "In the beginning was the Word.",
  },
] as const;

export function clampBibleFontSize(size: number): number {
  if (!Number.isFinite(size)) return DEFAULT_BIBLE_READER_SETTINGS.fontSize;
  return Math.max(14, Math.min(32, Math.round(size)));
}

export function clampBlueLightWarmth(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BIBLE_READER_SETTINGS.blueLightWarmth;
  return Math.max(0, Math.min(40, Math.round(value / 5) * 5));
}

function pickOne<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  fallback: T
): T {
  return typeof raw === "string" && (allowed as readonly string[]).includes(raw)
    ? (raw as T)
    : fallback;
}

export function normalizeBibleReaderSettings(
  raw: Partial<BibleReaderSettings> | null | undefined
): BibleReaderSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_BIBLE_READER_SETTINGS };
  }

  return {
    fontSize:
      typeof raw.fontSize === "number"
        ? clampBibleFontSize(raw.fontSize)
        : DEFAULT_BIBLE_READER_SETTINGS.fontSize,
    englishFont: pickOne(
      raw.englishFont,
      ["serif", "editorial", "sans"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.englishFont
    ),
    fontWeight: pickOne(
      raw.fontWeight,
      ["regular", "medium"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.fontWeight
    ),
    lineSpacing: pickOne(
      raw.lineSpacing,
      ["compact", "balanced", "relaxed"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.lineSpacing
    ),
    verseSpacing: pickOne(
      raw.verseSpacing,
      ["tight", "normal", "airy"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.verseSpacing
    ),
    letterSpacing: pickOne(
      raw.letterSpacing,
      ["tight", "normal", "wide"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.letterSpacing
    ),
    textAlign: pickOne(
      raw.textAlign,
      ["left", "justify"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.textAlign
    ),
    blueLightWarmth:
      typeof raw.blueLightWarmth === "number"
        ? clampBlueLightWarmth(raw.blueLightWarmth)
        : DEFAULT_BIBLE_READER_SETTINGS.blueLightWarmth,
    chapterHeaderStyle: pickOne(
      raw.chapterHeaderStyle,
      ["rich", "minimal"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.chapterHeaderStyle
    ),
    showChapterProgress:
      typeof raw.showChapterProgress === "boolean"
        ? raw.showChapterProgress
        : DEFAULT_BIBLE_READER_SETTINGS.showChapterProgress,
    readingFlow: pickOne(
      raw.readingFlow,
      ["verse-by-verse", "paragraph"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.readingFlow
    ),
    columnMeasure: pickOne(
      raw.columnMeasure,
      ["narrow", "balanced", "wide"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.columnMeasure
    ),
    parallelLayout: pickOne(
      raw.parallelLayout,
      ["columns", "interleaved"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.parallelLayout
    ),
    verseNumbersStyle: pickOne(
      raw.verseNumbersStyle,
      ["superscript", "badge", "hidden"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.verseNumbersStyle
    ),
    showDropCap:
      typeof raw.showDropCap === "boolean"
        ? raw.showDropCap
        : DEFAULT_BIBLE_READER_SETTINGS.showDropCap,
    showHeadings:
      typeof raw.showHeadings === "boolean"
        ? raw.showHeadings
        : DEFAULT_BIBLE_READER_SETTINGS.showHeadings,
    showPersonalMarks:
      typeof raw.showPersonalMarks === "boolean"
        ? raw.showPersonalMarks
        : DEFAULT_BIBLE_READER_SETTINGS.showPersonalMarks,
    copyFormat: pickOne(
      raw.copyFormat,
      ["reference", "inline", "plain"] as const,
      DEFAULT_BIBLE_READER_SETTINGS.copyFormat
    ),
    keepScreenAwake:
      typeof raw.keepScreenAwake === "boolean"
        ? raw.keepScreenAwake
        : DEFAULT_BIBLE_READER_SETTINGS.keepScreenAwake,
    keyboardNavigation:
      typeof raw.keyboardNavigation === "boolean"
        ? raw.keyboardNavigation
        : DEFAULT_BIBLE_READER_SETTINGS.keyboardNavigation,
    swipeChapters:
      typeof raw.swipeChapters === "boolean"
        ? raw.swipeChapters
        : DEFAULT_BIBLE_READER_SETTINGS.swipeChapters,
    autoHideToolbar:
      typeof raw.autoHideToolbar === "boolean"
        ? raw.autoHideToolbar
        : DEFAULT_BIBLE_READER_SETTINGS.autoHideToolbar,
  };
}

export function parseBibleReaderSettings(raw: string | null | undefined): BibleReaderSettings {
  if (!raw) return { ...DEFAULT_BIBLE_READER_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<BibleReaderSettings>;
    return normalizeBibleReaderSettings(parsed);
  } catch {
    return { ...DEFAULT_BIBLE_READER_SETTINGS };
  }
}

export function loadBibleReaderSettings(
  customStorage?: Pick<Storage, "getItem">
): BibleReaderSettings {
  try {
    const storage =
      customStorage ?? (typeof window !== "undefined" ? window.localStorage : null);
    return parseBibleReaderSettings(storage?.getItem(BIBLE_SETTINGS_STORAGE_KEY));
  } catch {
    return { ...DEFAULT_BIBLE_READER_SETTINGS };
  }
}

export function saveBibleReaderSettings(
  settings: BibleReaderSettings,
  customStorage?: Pick<Storage, "setItem">
): BibleReaderSettings {
  const normalized = normalizeBibleReaderSettings(settings);
  try {
    const storage =
      customStorage ?? (typeof window !== "undefined" ? window.localStorage : null);
    storage?.setItem(BIBLE_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage write errors in restricted browsing contexts
  }
  return normalized;
}

export interface ResolvedBibleTypographyTokens {
  englishFontFamily: string;
  lineHeightNumber: number;
  fontWeightClass: string;
  textAlignClass: string;
  letterSpacingClass: string;
  verseListSpacingClass: string;
  verseRowPaddingClass: string;
  columnMaxWidthClass: string;
  warmOverlayOpacity: number;
}

export function resolveBibleTypographyTokens(
  settings: BibleReaderSettings
): ResolvedBibleTypographyTokens {
  const fontOpt =
    BIBLE_ENGLISH_FONT_OPTIONS.find((f) => f.id === settings.englishFont) ||
    BIBLE_ENGLISH_FONT_OPTIONS[0];

  const lineHeightNumber =
    settings.lineSpacing === "compact"
      ? 1.54
      : settings.lineSpacing === "relaxed"
      ? 2.12
      : 1.82;

  const fontWeightClass = settings.fontWeight === "medium" ? "font-medium" : "font-normal";
  const textAlignClass = settings.textAlign === "justify" ? "text-justify" : "text-left";
  const letterSpacingClass =
    settings.letterSpacing === "tight"
      ? "tracking-[-0.015em]"
      : settings.letterSpacing === "wide"
      ? "tracking-[0.025em]"
      : "tracking-normal";

  const verseListSpacingClass =
    settings.verseSpacing === "tight"
      ? "space-y-0.5"
      : settings.verseSpacing === "airy"
      ? "space-y-3"
      : "space-y-1.5";

  const verseRowPaddingClass =
    settings.verseSpacing === "tight"
      ? "py-1"
      : settings.verseSpacing === "airy"
      ? "py-2.5"
      : "py-1.5";

  const columnMaxWidthClass =
    settings.columnMeasure === "narrow"
      ? "max-w-xl"
      : settings.columnMeasure === "wide"
      ? "max-w-5xl"
      : "max-w-3xl";

  return {
    englishFontFamily: fontOpt.fontFamily,
    lineHeightNumber,
    fontWeightClass,
    textAlignClass,
    letterSpacingClass,
    verseListSpacingClass,
    verseRowPaddingClass,
    columnMaxWidthClass,
    warmOverlayOpacity: clampBlueLightWarmth(settings.blueLightWarmth) / 100,
  };
}

export function formatCopiedScripture(params: {
  reference: string;
  translationCode: string;
  verses: ReadonlyArray<{ verse: number; text: string }>;
  format: BibleCopyFormat;
}): string {
  const { reference, translationCode, verses, format } = params;
  const cleanVerses = verses
    .map((v) => ({ verse: v.verse, text: v.text.trim() }))
    .filter((v) => v.text.length > 0);
  if (cleanVerses.length === 0) return "";

  if (format === "plain") {
    return cleanVerses.map((v) => v.text).join(" ");
  }

  if (format === "inline") {
    const body = cleanVerses.map((v) => v.text).join(" ");
    return `“${body}” — ${reference} (${translationCode})`;
  }

  const lines = cleanVerses.map((v) => `${v.verse}. ${v.text}`);
  return `${reference} (${translationCode})\n${lines.join("\n")}`;
}

export interface BibleSettingsBackupPayload {
  type: "sbn-bible-settings-backup";
  version: 1;
  exportedAt: string;
  settings: BibleReaderSettings;
  appearance: ReaderAppearancePreference;
  malayalamFontId: MalayalamFontId;
}

export function buildBibleSettingsExportPayload(params: {
  settings: BibleReaderSettings;
  appearance: ReaderAppearancePreference;
  malayalamFontId: MalayalamFontId;
}): BibleSettingsBackupPayload {
  return {
    type: "sbn-bible-settings-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: normalizeBibleReaderSettings(params.settings),
    appearance: params.appearance,
    malayalamFontId: isValidMalayalamFontId(params.malayalamFontId)
      ? params.malayalamFontId
      : DEFAULT_MALAYALAM_FONT_ID,
  };
}

export function parseBibleSettingsImportPayload(raw: string): {
  settings: BibleReaderSettings;
  appearance: ReaderAppearancePreference;
  malayalamFontId: MalayalamFontId;
} | null {
  try {
    const parsed = JSON.parse(raw) as Partial<BibleSettingsBackupPayload>;
    if (!parsed || typeof parsed !== "object") return null;

    if (parsed.type === "sbn-bible-settings-backup") {
      return {
        settings: normalizeBibleReaderSettings(parsed.settings),
        appearance: parsed.appearance
          ? parseReaderAppearance(JSON.stringify(parsed.appearance))
          : { ...DEFAULT_READER_APPEARANCE },
        malayalamFontId: isValidMalayalamFontId(parsed.malayalamFontId)
          ? parsed.malayalamFontId
          : DEFAULT_MALAYALAM_FONT_ID,
      };
    }

    // Also allow plain BibleReaderSettings object directly
    if ("fontSize" in parsed || "readingFlow" in parsed || "verseNumbersStyle" in parsed) {
      return {
        settings: normalizeBibleReaderSettings(parsed as Partial<BibleReaderSettings>),
        appearance: { ...DEFAULT_READER_APPEARANCE },
        malayalamFontId: DEFAULT_MALAYALAM_FONT_ID,
      };
    }
    return null;
  } catch {
    return null;
  }
}
