import type { ThemeMode } from "../types/bible";

export type ReaderPresetId = "auto" | "white" | "cream" | "slate" | "black" | "custom";

export interface ReaderAppearancePreference {
  presetId: ReaderPresetId;
  customBgColor: string;
  customTextColor: string;
}

export interface ReaderColorPreset {
  id: Exclude<ReaderPresetId, "custom">;
  labelEn: string;
  labelMl: string;
  previewBg: string;
  previewText: string;
  /** Split diagonal preview color when auto */
  splitBg?: string;
}

export interface ResolvedReaderColors {
  presetId: ReaderPresetId;
  backgroundColor: string;
  textColor: string;
  isDarkSurface: boolean;
  borderColor: string;
  mutedTextColor: string;
  hoverBgColor: string;
}

export const READER_APPEARANCE_STORAGE_KEY = "sbn_reader_appearance_v1";

export const DEFAULT_READER_APPEARANCE: ReaderAppearancePreference = {
  presetId: "auto",
  customBgColor: "#ffffff",
  customTextColor: "#000000",
};

export const READER_COLOR_PRESETS: ReaderColorPreset[] = [
  {
    id: "auto",
    labelEn: "Auto",
    labelMl: "ഓട്ടോ",
    previewBg: "#ffffff",
    previewText: "#000000",
    splitBg: "#000000",
  },
  {
    id: "white",
    labelEn: "White",
    labelMl: "വെള്ള",
    previewBg: "#ffffff",
    previewText: "#000000",
  },
  {
    id: "cream",
    labelEn: "Cream",
    labelMl: "ക്രീം",
    previewBg: "#f8f1e3",
    previewText: "#241c14",
  },
  {
    id: "slate",
    labelEn: "Slate",
    labelMl: "സ്ലേറ്റ്",
    previewBg: "#181c22",
    previewText: "#eef2f7",
  },
  {
    id: "black",
    labelEn: "Black",
    labelMl: "കറുപ്പ്",
    previewBg: "#000000",
    previewText: "#ffffff",
  },
];

export const READER_BG_SWATCHES: Array<{ hex: string; labelEn: string; labelMl: string }> = [
  { hex: "#ffffff", labelEn: "Pure White", labelMl: "തൂവെള്ള" },
  { hex: "#f8f1e3", labelEn: "Warm Cream", labelMl: "ക്രീം" },
  { hex: "#eaf2ed", labelEn: "Mint Paper", labelMl: "ഇളം പച്ച" },
  { hex: "#e8eff7", labelEn: "Sky Paper", labelMl: "ഇളം നീല" },
  { hex: "#181c22", labelEn: "Dark Slate", labelMl: "സ്ലേറ്റ്" },
  { hex: "#000000", labelEn: "Pure Black", labelMl: "കറുപ്പ്" },
];

export const READER_TEXT_SWATCHES: Array<{ hex: string; labelEn: string; labelMl: string }> = [
  { hex: "#000000", labelEn: "Pure Black", labelMl: "കറുപ്പ്" },
  { hex: "#241c14", labelEn: "Espresso", labelMl: "കടും തവിട്ട്" },
  { hex: "#1e3a5f", labelEn: "Navy Ink", labelMl: "നീല" },
  { hex: "#ffffff", labelEn: "Pure White", labelMl: "വെള്ള" },
  { hex: "#f3e5ab", labelEn: "Soft Gold", labelMl: "സ്വർണ്ണ നിറം" },
  { hex: "#cfe3ff", labelEn: "Ice Blue", labelMl: "ഇളം നീല" },
];

export function normalizeHexColor(hex: string, fallback = "#ffffff"): string {
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHexColor(hex, "#000000");
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function isLowContrastPair(bgHex: string, textHex: string): boolean {
  return getContrastRatio(bgHex, textHex) < 3.5;
}

export function isDarkHex(hex: string): boolean {
  return getRelativeLuminance(hex) < 0.24;
}

export function parseReaderAppearance(raw: string | null | undefined): ReaderAppearancePreference {
  if (!raw) return DEFAULT_READER_APPEARANCE;
  try {
    const parsed = JSON.parse(raw) as Partial<ReaderAppearancePreference>;
    const validPresets: ReaderPresetId[] = ["auto", "white", "cream", "slate", "black", "custom"];
    const presetId: ReaderPresetId = validPresets.includes(parsed.presetId as ReaderPresetId)
      ? (parsed.presetId as ReaderPresetId)
      : "auto";
    return {
      presetId,
      customBgColor: normalizeHexColor(parsed.customBgColor || "#ffffff", "#ffffff"),
      customTextColor: normalizeHexColor(parsed.customTextColor || "#000000", "#000000"),
    };
  } catch {
    return DEFAULT_READER_APPEARANCE;
  }
}

export function resolveReaderColors(
  pref: ReaderAppearancePreference,
  deviceTheme: ThemeMode
): ResolvedReaderColors {
  let backgroundColor: string;
  let textColor: string;

  switch (pref.presetId) {
    case "white":
      backgroundColor = "#ffffff";
      textColor = "#000000";
      break;
    case "cream":
      backgroundColor = "#f8f1e3";
      textColor = "#241c14";
      break;
    case "slate":
      backgroundColor = "#181c22";
      textColor = "#eef2f7";
      break;
    case "black":
      backgroundColor = "#000000";
      textColor = "#ffffff";
      break;
    case "custom":
      backgroundColor = normalizeHexColor(pref.customBgColor, "#ffffff");
      textColor = normalizeHexColor(pref.customTextColor, "#000000");
      break;
    case "auto":
    default:
      backgroundColor = deviceTheme === "dark" ? "#000000" : "#ffffff";
      textColor = deviceTheme === "dark" ? "#ffffff" : "#000000";
      break;
  }

  const darkSurface = isDarkHex(backgroundColor);
  return {
    presetId: pref.presetId,
    backgroundColor,
    textColor,
    isDarkSurface: darkSurface,
    borderColor: darkSurface ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.11)",
    mutedTextColor: darkSurface ? "rgba(255, 255, 255, 0.68)" : "rgba(0, 0, 0, 0.62)",
    hoverBgColor: darkSurface ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.035)",
  };
}

/**
 * Updates only the background color cleanly. If switching away from an unreadable pair
 * (e.g. dark background with black text), automatically picks readable white/black ink
 * unless the user already chose a contrasting color.
 */
export function applyCustomBackgroundColor(
  pref: ReaderAppearancePreference,
  nextBgHex: string,
  deviceTheme: ThemeMode
): ReaderAppearancePreference {
  const current = resolveReaderColors(pref, deviceTheme);
  const bg = normalizeHexColor(nextBgHex, current.backgroundColor);
  let text = current.textColor;
  if (getContrastRatio(bg, text) < 3.0) {
    text = isDarkHex(bg) ? "#ffffff" : "#000000";
  }
  return {
    presetId: "custom",
    customBgColor: bg,
    customTextColor: text,
  };
}

export function applyCustomFontColor(
  pref: ReaderAppearancePreference,
  nextTextHex: string,
  deviceTheme: ThemeMode
): ReaderAppearancePreference {
  const current = resolveReaderColors(pref, deviceTheme);
  const text = normalizeHexColor(nextTextHex, current.textColor);
  return {
    presetId: "custom",
    customBgColor: current.backgroundColor,
    customTextColor: text,
  };
}
