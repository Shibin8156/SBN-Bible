import { TRANSLATIONS } from "../data/canon";
import type { CanonBook, TranslationMeta } from "../types/bible";

export interface ProjectorBiblePrefs {
  primaryVersionId: string;
  secondaryVersionId: string | null;
  versesPerSlide: 1 | 2;
  autoSyncLive: boolean;
}

export interface ProjectorVersionPreset {
  id: string;
  labelEn: string;
  labelMl: string;
  primaryVersionId: string;
  secondaryVersionId: string | null;
}

export const PROJECTOR_BIBLE_PREFS_KEY = "sbn-live-bible-prefs-v1";

export const DEFAULT_PROJECTOR_BIBLE_PREFS: ProjectorBiblePrefs = {
  primaryVersionId: "ml-irvmal",
  secondaryVersionId: null,
  versesPerSlide: 1,
  autoSyncLive: true,
};

/**
 * All openly accessible translations usable directly inside SBN Live projection
 * (excludes gated/license-only versions such as BSI until imported).
 */
export const PROJECTOR_BIBLE_VERSIONS: TranslationMeta[] = TRANSLATIONS.filter(
  (t) => !t.requiresLicenseOrImport
);

export const PROJECTOR_MALAYALAM_VERSIONS: TranslationMeta[] =
  PROJECTOR_BIBLE_VERSIONS.filter((t) => t.languageCode === "ml");

export const PROJECTOR_ENGLISH_VERSIONS: TranslationMeta[] =
  PROJECTOR_BIBLE_VERSIONS.filter((t) => t.languageCode === "en");

const VERSION_MAP = new Map<string, TranslationMeta>(
  PROJECTOR_BIBLE_VERSIONS.map((t) => [t.id, t])
);

const SHORT_NAMES: Record<string, string> = {
  "ml-irvmal": "IRVMAL (Modern ML)",
  "ml-mcb": "ML-MCB (Contemporary)",
  "ml-sat": "Satyavedapusthakam 1910",
  "ml-wp": "ML-WP (Classic)",
  "ml-fbi": "ML-FBI (Open Bible)",
  "en-web": "WEB (Modern EN)",
  "en-bsb": "BSB (Berean Standard)",
  "en-nkjv": "NKJV (New King James)",
  "en-kjv": "KJV (1769 Classic)",
  "en-asv": "ASV (1901)",
  "en-bbe": "BBE (Basic English)",
  "en-fbv": "FBV (Free Bible)",
};

export const PROJECTOR_VERSION_PRESETS: ProjectorVersionPreset[] = [
  {
    id: "ml-irvmal-only",
    labelEn: "IRVMAL",
    labelMl: "IRVMAL",
    primaryVersionId: "ml-irvmal",
    secondaryVersionId: null,
  },
  {
    id: "ml-wp-only",
    labelEn: "ML Classic",
    labelMl: "ക്ലാസിക്",
    primaryVersionId: "ml-wp",
    secondaryVersionId: null,
  },
  {
    id: "ml-en-parallel",
    labelEn: "ML + EN",
    labelMl: "ML + EN",
    primaryVersionId: "ml-irvmal",
    secondaryVersionId: "en-web",
  },
  {
    id: "en-ml-parallel",
    labelEn: "EN + ML",
    labelMl: "EN + ML",
    primaryVersionId: "en-web",
    secondaryVersionId: "ml-irvmal",
  },
  {
    id: "en-bsb-only",
    labelEn: "BSB",
    labelMl: "BSB",
    primaryVersionId: "en-bsb",
    secondaryVersionId: null,
  },
  {
    id: "en-nkjv-only",
    labelEn: "NKJV",
    labelMl: "NKJV",
    primaryVersionId: "en-nkjv",
    secondaryVersionId: null,
  },
  {
    id: "en-kjv-only",
    labelEn: "KJV",
    labelMl: "KJV",
    primaryVersionId: "en-kjv",
    secondaryVersionId: null,
  },
];

export function isValidProjectorVersionId(id: string | null | undefined): id is string {
  return Boolean(id && VERSION_MAP.has(id));
}

export function getProjectorVersionMeta(id: string): TranslationMeta {
  return VERSION_MAP.get(id) || PROJECTOR_BIBLE_VERSIONS.find((t) => t.id === "ml-irvmal")!;
}

export function getProjectorVersionShortName(id: string): string {
  return SHORT_NAMES[id] || getProjectorVersionMeta(id).code;
}

export function normalizeProjectorVersionPair(
  primaryId: string | null | undefined,
  secondaryId: string | null | undefined
): { primaryVersionId: string; secondaryVersionId: string | null } {
  const validPrimary = isValidProjectorVersionId(primaryId)
    ? primaryId
    : DEFAULT_PROJECTOR_BIBLE_PREFS.primaryVersionId;

  const validSecondary =
    isValidProjectorVersionId(secondaryId) && secondaryId !== validPrimary
      ? secondaryId
      : null;

  return {
    primaryVersionId: validPrimary,
    secondaryVersionId: validSecondary,
  };
}

export function swapProjectorVersionPair(
  primaryId: string,
  secondaryId: string | null
): { primaryVersionId: string; secondaryVersionId: string | null } {
  if (!secondaryId || secondaryId === primaryId) {
    return normalizeProjectorVersionPair(primaryId, null);
  }
  return normalizeProjectorVersionPair(secondaryId, primaryId);
}

export function getVersionRequestList(
  primaryId: string,
  secondaryId: string | null
): string[] {
  const pair = normalizeProjectorVersionPair(primaryId, secondaryId);
  return pair.secondaryVersionId
    ? [pair.primaryVersionId, pair.secondaryVersionId]
    : [pair.primaryVersionId];
}

export function formatProjectionVersionLabel(
  primaryId: string,
  secondaryId: string | null
): string {
  const pair = normalizeProjectorVersionPair(primaryId, secondaryId);
  const pCode = getProjectorVersionMeta(pair.primaryVersionId).code;
  if (!pair.secondaryVersionId) return pCode;
  const sCode = getProjectorVersionMeta(pair.secondaryVersionId).code;
  return `${pCode} · ${sCode}`;
}

export function isMalayalamPrimary(primaryId: string): boolean {
  return getProjectorVersionMeta(primaryId).languageCode === "ml";
}

export function buildChapterReferenceForVersion(
  book: CanonBook,
  chapter: number,
  primaryId: string
): string {
  const bookName = isMalayalamPrimary(primaryId) ? book.nameMl : book.nameEn;
  return `${bookName} ${chapter}`;
}

export function matchesVersionPreset(
  preset: ProjectorVersionPreset,
  primaryId: string,
  secondaryId: string | null
): boolean {
  const pair = normalizeProjectorVersionPair(primaryId, secondaryId);
  return (
    pair.primaryVersionId === preset.primaryVersionId &&
    pair.secondaryVersionId === preset.secondaryVersionId
  );
}

export function loadProjectorBiblePrefs(): ProjectorBiblePrefs {
  if (typeof window === "undefined") {
    return DEFAULT_PROJECTOR_BIBLE_PREFS;
  }
  try {
    const raw = window.localStorage.getItem(PROJECTOR_BIBLE_PREFS_KEY);
    if (!raw) return DEFAULT_PROJECTOR_BIBLE_PREFS;
    const parsed = JSON.parse(raw) as Partial<ProjectorBiblePrefs>;
    const pair = normalizeProjectorVersionPair(
      parsed.primaryVersionId,
      parsed.secondaryVersionId
    );
    return {
      ...pair,
      versesPerSlide: parsed.versesPerSlide === 2 ? 2 : 1,
      autoSyncLive: parsed.autoSyncLive !== false,
    };
  } catch {
    return DEFAULT_PROJECTOR_BIBLE_PREFS;
  }
}

export function saveProjectorBiblePrefs(prefs: ProjectorBiblePrefs): void {
  if (typeof window === "undefined") return;
  try {
    const pair = normalizeProjectorVersionPair(
      prefs.primaryVersionId,
      prefs.secondaryVersionId
    );
    window.localStorage.setItem(
      PROJECTOR_BIBLE_PREFS_KEY,
      JSON.stringify({
        ...pair,
        versesPerSlide: prefs.versesPerSlide === 2 ? 2 : 1,
        autoSyncLive: prefs.autoSyncLive !== false,
      })
    );
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export interface SavedBibleVersionSet {
  id: string;
  label: string;
  primaryVersionId: string;
  secondaryVersionId: string | null;
}

const SAVED_VERSION_SETS_KEY = "sbn-live-bible-version-sets-v1";

export function loadSavedBibleVersionSets(): SavedBibleVersionSet[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_VERSION_SETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedBibleVersionSet =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.label === "string" &&
          typeof item.primaryVersionId === "string"
      )
      .map((item) => {
        const pair = normalizeProjectorVersionPair(
          item.primaryVersionId,
          item.secondaryVersionId
        );
        return {
          id: item.id,
          label: item.label.trim().slice(0, 32) || "Custom Set",
          ...pair,
        };
      });
  } catch {
    return [];
  }
}

export function saveCustomBibleVersionSet(
  label: string,
  primaryId: string,
  secondaryId: string | null
): SavedBibleVersionSet[] {
  const pair = normalizeProjectorVersionPair(primaryId, secondaryId);
  const cleanLabel =
    label.trim().slice(0, 32) ||
    formatProjectionVersionLabel(pair.primaryVersionId, pair.secondaryVersionId);
  const existing = loadSavedBibleVersionSets();
  const created: SavedBibleVersionSet = {
    id: `set-${Date.now()}`,
    label: cleanLabel,
    ...pair,
  };
  const next = [created, ...existing.filter((s) => s.label !== cleanLabel)].slice(0, 8);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SAVED_VERSION_SETS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function deleteCustomBibleVersionSet(setId: string): SavedBibleVersionSet[] {
  const next = loadSavedBibleVersionSets().filter((s) => s.id !== setId);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SAVED_VERSION_SETS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

