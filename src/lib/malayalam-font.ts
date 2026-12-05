export type MalayalamFontId =
  | "nupuram"
  | "gayathri"
  | "meera"
  | "noto-sans"
  | "noto-serif";

export interface MalayalamFontPreset {
  id: MalayalamFontId;
  labelEn: string;
  labelMl: string;
  subtitleEn: string;
  sansStack: string;
  serifStack: string;
  canvasFamily: string;
}

export const MALAYALAM_FONT_STORAGE_KEY = "sbn_malayalam_font_v2";
export const MALAYALAM_FONT_CHANNEL = "sbn-malayalam-font";
export const DEFAULT_MALAYALAM_FONT_ID: MalayalamFontId = "noto-sans";

export const MALAYALAM_FONT_PRESETS: readonly MalayalamFontPreset[] = [
  {
    id: "noto-sans",
    labelEn: "Noto Sans Malayalam",
    labelMl: "നോട്ടോ സാൻസ് മലയാളം",
    subtitleEn: "Clean neutral screen sans-serif",
    sansStack: '"Plus Jakarta Sans", "Noto Sans Malayalam", system-ui, sans-serif',
    serifStack: '"Plus Jakarta Sans", "Noto Sans Malayalam", system-ui, sans-serif',
    canvasFamily: '"Plus Jakarta Sans", "Noto Sans Malayalam", sans-serif',
  },
  {
    id: "noto-serif",
    labelEn: "Noto Serif Malayalam",
    labelMl: "നോട്ടോ സെരിഫ് മലയാളം",
    subtitleEn: "Traditional modulated print serif",
    sansStack: '"Plus Jakarta Sans", "Noto Sans Malayalam", system-ui, sans-serif',
    serifStack: '"Source Serif 4", "Noto Serif Malayalam", Georgia, serif',
    canvasFamily: '"Source Serif 4", "Noto Serif Malayalam", serif',
  },
  {
    id: "nupuram",
    labelEn: "Nupuram (Modern)",
    labelMl: "നൂപുരം (ആധുനികം)",
    subtitleEn: "Contemporary variable geometric-humanist",
    sansStack: '"Plus Jakarta Sans", "Nupuram", "Noto Sans Malayalam", system-ui, sans-serif',
    serifStack: '"Source Serif 4", "Nupuram", "Noto Sans Malayalam", serif',
    canvasFamily: '"Plus Jakarta Sans", "Nupuram", "Noto Sans Malayalam", sans-serif',
  },
  {
    id: "gayathri",
    labelEn: "Gayathri (Minimal)",
    labelMl: "ഗായത്രി (ലളിതം)",
    subtitleEn: "Sleek editorial modern curves",
    sansStack: '"Plus Jakarta Sans", "Gayathri", "Noto Sans Malayalam", system-ui, sans-serif',
    serifStack: '"Source Serif 4", "Gayathri", "Noto Sans Malayalam", serif',
    canvasFamily: '"Plus Jakarta Sans", "Gayathri", "Noto Sans Malayalam", sans-serif',
  },
  {
    id: "meera",
    labelEn: "RIT Meera New",
    labelMl: "മീര ന്യൂ (ക്ലാസിക്)",
    subtitleEn: "Crisp Kerala print & Bible standard",
    sansStack: '"Plus Jakarta Sans", "RIT Meera New", "Noto Sans Malayalam", system-ui, sans-serif',
    serifStack: '"Source Serif 4", "RIT Meera New", "Noto Serif Malayalam", serif',
    canvasFamily: '"Plus Jakarta Sans", "RIT Meera New", "Noto Sans Malayalam", sans-serif',
  },
] as const;

export function isValidMalayalamFontId(value: unknown): value is MalayalamFontId {
  return (
    typeof value === "string" &&
    MALAYALAM_FONT_PRESETS.some((preset) => preset.id === value)
  );
}

export function getMalayalamFontPreset(id: unknown): MalayalamFontPreset {
  if (isValidMalayalamFontId(id)) {
    const found = MALAYALAM_FONT_PRESETS.find((preset) => preset.id === id);
    if (found) return found;
  }
  return MALAYALAM_FONT_PRESETS[0];
}

export function readStoredMalayalamFontId(
  storage?: Pick<Storage, "getItem"> | null
): MalayalamFontId {
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    const raw = store?.getItem(MALAYALAM_FONT_STORAGE_KEY);
    return isValidMalayalamFontId(raw) ? raw : DEFAULT_MALAYALAM_FONT_ID;
  } catch {
    return DEFAULT_MALAYALAM_FONT_ID;
  }
}

export function applyMalayalamFontToDocument(
  id: MalayalamFontId,
  doc?: Document | null
): MalayalamFontPreset {
  const preset = getMalayalamFontPreset(id);
  const targetDoc = doc ?? (typeof document !== "undefined" ? document : null);
  if (targetDoc?.documentElement) {
    const root = targetDoc.documentElement;
    const mlFallback =
      preset.id === "gayathri"
        ? '"Gayathri", "Noto Sans Malayalam"'
        : preset.id === "meera"
        ? '"RIT Meera New", "Noto Sans Malayalam"'
        : preset.id === "nupuram"
        ? '"Nupuram", "Noto Sans Malayalam"'
        : '"Noto Sans Malayalam"';
    root.dataset.mlFont = preset.id;
    root.style.setProperty("--font-sans-ml", preset.sansStack);
    root.style.setProperty("--font-serif-ml", preset.serifStack);
    root.style.setProperty(
      "--font-display",
      `"Outfit", "Plus Jakarta Sans", ${mlFallback}, system-ui, sans-serif`
    );
    root.style.setProperty("--font-sans", preset.sansStack);
    root.style.setProperty(
      "--font-archive-sans",
      `"Inter Tight", "Outfit", ${mlFallback}, system-ui, sans-serif`
    );
    root.style.setProperty(
      "--font-archive-serif",
      `"Newsreader", "Source Serif 4", ${
        preset.id === "noto-serif" ? '"Noto Serif Malayalam"' : mlFallback
      }, Georgia, serif`
    );
  }
  return preset;
}

export function persistAndBroadcastMalayalamFont(
  id: MalayalamFontId,
  storage?: Pick<Storage, "setItem"> | null
): MalayalamFontPreset {
  const preset = getMalayalamFontPreset(id);
  try {
    const store = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
    store?.setItem(MALAYALAM_FONT_STORAGE_KEY, preset.id);
  } catch {
    // Ignore storage write errors in private browsing
  }
  applyMalayalamFontToDocument(preset.id);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("sbn:malayalam-font-change", { detail: preset.id })
    );
    if ("BroadcastChannel" in window) {
      try {
        const ch = new BroadcastChannel(MALAYALAM_FONT_CHANNEL);
        ch.postMessage(preset.id);
        ch.close();
      } catch {
        // Ignore BroadcastChannel errors
      }
    }
  }
  return preset;
}
