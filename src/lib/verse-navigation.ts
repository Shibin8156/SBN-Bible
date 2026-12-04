import type { CanonBook, VerseEntry } from "../types/bible.ts";
import { parsePassageRefOrRange } from "./passage-selection.ts";

export type ReaderPickerStep = "book" | "chapter" | "verse";

export interface QuickJumpTarget {
  book: CanonBook;
  chapter: number;
  verse?: number;
}

const KNOWN_CHAPTER_VERSE_COUNTS: Record<string, number> = {
  "PSA.117": 2,
  "PSA.119": 176,
  "PSA.23": 6,
  "PSA.1": 6,
  "1SA.10": 27,
  "JHN.1": 51,
  "JHN.3": 36,
  "JHN.4": 54,
  "LUK.5": 39,
  "MAT.5": 48,
  "ROM.8": 39,
  "1CO.13": 13,
};

export function getChapterNumbersForBook(book: CanonBook): number[] {
  const count = Math.max(1, Math.floor(book.chapterCount || 1));
  return Array.from({ length: count }, (_, idx) => idx + 1);
}

export function resolveVerseNumbersForPicker(
  verses: ReadonlyArray<Pick<VerseEntry, "verse">> | undefined | null,
  fallbackCount = 31
): number[] {
  if (verses && verses.length > 0) {
    const unique = new Set<number>();
    for (const entry of verses) {
      if (Number.isFinite(entry.verse) && entry.verse >= 1) {
        unique.add(Math.floor(entry.verse));
      }
    }
    if (unique.size > 0) {
      return Array.from(unique).sort((a, b) => a - b);
    }
  }
  const safeCount = Math.max(1, Math.floor(fallbackCount || 1));
  return Array.from({ length: safeCount }, (_, idx) => idx + 1);
}

export function getEstimatedVerseCountFallback(bookId: string, chapter: number): number {
  const key = `${bookId.toUpperCase()}.${Math.max(1, Math.floor(chapter))}`;
  return KNOWN_CHAPTER_VERSE_COUNTS[key] ?? 31;
}

export function parseQuickJumpTarget(
  raw: string,
  canon: CanonBook[]
): QuickJumpTarget | null {
  const parsed = parsePassageRefOrRange(raw, canon);
  if (!parsed) return null;

  const verse =
    parsed.selection.mode === "single"
      ? parsed.selection.verse
      : parsed.selection.mode === "range"
        ? parsed.selection.start
        : undefined;

  return {
    book: parsed.book,
    chapter: parsed.chapter,
    ...(verse !== undefined ? { verse } : {}),
  };
}

export function buildPickerCacheKey(
  translationId: string,
  bookId: string,
  chapter: number
): string {
  return `${translationId}:${bookId.toUpperCase()}:${Math.max(1, Math.floor(chapter))}`;
}
