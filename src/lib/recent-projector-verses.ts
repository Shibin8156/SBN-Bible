import { CANON_66 } from "../data/canon.ts";
import type { CanonBook, Locale } from "../types/bible.ts";
import { parsePassageRefOrRange } from "./passage-selection.ts";

export const RECENT_PROJECTOR_VERSES_STORAGE_KEY = "sbn-live-recent-verses-v1";
export const MAX_UNPINNED_RECENT_VERSES = 15;

export interface RecentProjectorVerse {
  id: string;
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  referenceEn: string;
  referenceMl: string;
  snippetEn?: string;
  snippetMl?: string;
  pinned: boolean;
  openedAt: number;
  hitCount: number;
}

export interface UpsertRecentVerseInput {
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  referenceEn?: string;
  referenceMl?: string;
  snippetEn?: string;
  snippetMl?: string;
  pinned?: boolean;
}

export function buildRecentVerseId(
  bookSlug: string,
  chapter: number,
  verse: number,
  endVerse?: number
): string {
  const safeChapter = Math.max(1, Math.floor(chapter) || 1);
  const safeVerse = Math.max(1, Math.floor(verse) || 1);
  const safeEnd =
    typeof endVerse === "number" && Number.isFinite(endVerse) && endVerse > safeVerse
      ? Math.floor(endVerse)
      : undefined;
  return safeEnd
    ? `${bookSlug}:${safeChapter}:${safeVerse}-${safeEnd}`
    : `${bookSlug}:${safeChapter}:${safeVerse}`;
}

export function formatRecentVerseReference(
  bookSlug: string,
  chapter: number,
  verse: number,
  endVerse?: number,
  locale: Locale = "en",
  canon: CanonBook[] = CANON_66
): string {
  const book = canon.find((b) => b.slug === bookSlug);
  const name = book ? (locale === "ml" ? book.nameMl : book.nameEn) : bookSlug;
  const safeChapter = Math.max(1, Math.floor(chapter) || 1);
  const safeVerse = Math.max(1, Math.floor(verse) || 1);
  const safeEnd =
    typeof endVerse === "number" && Number.isFinite(endVerse) && endVerse > safeVerse
      ? Math.floor(endVerse)
      : undefined;
  return safeEnd
    ? `${name} ${safeChapter}:${safeVerse}-${safeEnd}`
    : `${name} ${safeChapter}:${safeVerse}`;
}

export function cleanRecentVerseSnippet(raw?: string, maxLen = 115): string | undefined {
  if (!raw) return undefined;
  const normalized = raw
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/^\s*\d+\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return undefined;
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

export function extractLiveVerseRangeFromSlideText(
  slideText?: string
): { verse: number; endVerse?: number } | null {
  if (!slideText) return null;
  const lines = slideText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const verseNums: number[] = [];
  for (const line of lines) {
    const m = /^(\d{1,3})(?:\.)?\s+\S/.exec(line);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (Number.isFinite(n) && n >= 1 && n <= 200) {
        verseNums.push(n);
      }
    }
  }
  if (verseNums.length === 0) return null;
  const first = verseNums[0];
  const last = verseNums[verseNums.length - 1];
  return last > first ? { verse: first, endVerse: last } : { verse: first };
}

export function parseVerseRangeFromSelection(
  verseSelection?: string
): { verse: number; endVerse?: number } | null {
  if (!verseSelection) return null;
  const trimmed = verseSelection.trim();
  const m = /^(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/.exec(trimmed);
  if (!m) return null;
  const start = Number.parseInt(m[1], 10);
  if (!Number.isFinite(start) || start < 1) return null;
  const end = m[2] ? Number.parseInt(m[2], 10) : undefined;
  if (end && Number.isFinite(end) && end > start) {
    return { verse: start, endVerse: end };
  }
  return { verse: start };
}

export function parseRecentVerseLookupInput(
  query: string,
  canon: CanonBook[] = CANON_66
): UpsertRecentVerseInput | null {
  const parsed = parsePassageRefOrRange(query, canon);
  if (!parsed) return null;
  let verse = 1;
  let endVerse: number | undefined;
  if (parsed.selection.mode === "single") {
    verse = parsed.selection.verse;
  } else if (parsed.selection.mode === "range") {
    verse = parsed.selection.start;
    endVerse = parsed.selection.end;
  }
  return {
    bookSlug: parsed.book.slug,
    chapter: parsed.chapter,
    verse,
    endVerse,
    referenceEn: formatRecentVerseReference(parsed.book.slug, parsed.chapter, verse, endVerse, "en", canon),
    referenceMl: formatRecentVerseReference(parsed.book.slug, parsed.chapter, verse, endVerse, "ml", canon),
  };
}

export function sortRecentProjectorVerses(
  items: RecentProjectorVerse[]
): RecentProjectorVerse[] {
  return [...items].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.openedAt - a.openedAt;
  });
}

export function upsertRecentProjectorVerse(
  existing: RecentProjectorVerse[],
  input: UpsertRecentVerseInput,
  options?: { maxUnpinned?: number; now?: number }
): RecentProjectorVerse[] {
  const bookSlug = input.bookSlug.trim();
  if (!bookSlug) return existing;

  const chapter = Math.max(1, Math.floor(input.chapter) || 1);
  const verse = Math.max(1, Math.floor(input.verse) || 1);
  const endVerse =
    typeof input.endVerse === "number" && Number.isFinite(input.endVerse) && input.endVerse > verse
      ? Math.floor(input.endVerse)
      : undefined;

  const id = buildRecentVerseId(bookSlug, chapter, verse, endVerse);
  const prev = existing.find((item) => item.id === id);
  const now = options?.now ?? Date.now();
  const maxUnpinned = Math.max(1, options?.maxUnpinned ?? MAX_UNPINNED_RECENT_VERSES);

  const nextEntry: RecentProjectorVerse = {
    id,
    bookSlug,
    chapter,
    verse,
    ...(endVerse ? { endVerse } : {}),
    referenceEn:
      input.referenceEn?.trim() ||
      prev?.referenceEn ||
      formatRecentVerseReference(bookSlug, chapter, verse, endVerse, "en"),
    referenceMl:
      input.referenceMl?.trim() ||
      prev?.referenceMl ||
      formatRecentVerseReference(bookSlug, chapter, verse, endVerse, "ml"),
    snippetEn: cleanRecentVerseSnippet(input.snippetEn) ?? prev?.snippetEn,
    snippetMl: cleanRecentVerseSnippet(input.snippetMl) ?? prev?.snippetMl,
    pinned: typeof input.pinned === "boolean" ? input.pinned : Boolean(prev?.pinned),
    openedAt: prev ? Math.max(now, prev.openedAt + 1) : now,
    hitCount: (prev?.hitCount ?? 0) + 1,
  };

  const withoutDup = existing.filter((item) => item.id !== id);
  const merged = sortRecentProjectorVerses([nextEntry, ...withoutDup]);

  const pinnedItems = merged.filter((item) => item.pinned);
  const unpinnedItems = merged.filter((item) => !item.pinned).slice(0, maxUnpinned);

  return sortRecentProjectorVerses([...pinnedItems, ...unpinnedItems]);
}

export function togglePinRecentProjectorVerse(
  items: RecentProjectorVerse[],
  id: string,
  forcePinned?: boolean
): RecentProjectorVerse[] {
  let found = false;
  const updated = items.map((item) => {
    if (item.id !== id) return item;
    found = true;
    return {
      ...item,
      pinned: typeof forcePinned === "boolean" ? forcePinned : !item.pinned,
    };
  });
  return found ? sortRecentProjectorVerses(updated) : items;
}

export function removeRecentProjectorVerse(
  items: RecentProjectorVerse[],
  id: string
): RecentProjectorVerse[] {
  return items.filter((item) => item.id !== id);
}

export function clearUnpinnedRecentProjectorVerses(
  items: RecentProjectorVerse[]
): RecentProjectorVerse[] {
  return sortRecentProjectorVerses(items.filter((item) => item.pinned));
}

function isValidRecentVerseRecord(raw: unknown): raw is RecentProjectorVerse {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.bookSlug === "string" &&
    typeof r.chapter === "number" &&
    Number.isFinite(r.chapter) &&
    r.chapter >= 1 &&
    typeof r.verse === "number" &&
    Number.isFinite(r.verse) &&
    r.verse >= 1 &&
    typeof r.referenceEn === "string" &&
    typeof r.referenceMl === "string" &&
    typeof r.pinned === "boolean" &&
    typeof r.openedAt === "number"
  );
}

export function loadRecentProjectorVerses(): RecentProjectorVerse[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_PROJECTOR_VERSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortRecentProjectorVerses(parsed.filter(isValidRecentVerseRecord));
  } catch {
    return [];
  }
}

export function saveRecentProjectorVerses(items: RecentProjectorVerse[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      RECENT_PROJECTOR_VERSES_STORAGE_KEY,
      JSON.stringify(sortRecentProjectorVerses(items))
    );
  } catch {
    // Ignore storage write errors (e.g., private browsing quota)
  }
}
