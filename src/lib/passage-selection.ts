import type { CanonBook, Locale } from "../types/bible.ts";
import { findBookBySlugOrQuery } from "../data/canon.ts";

export type VerseSelection =
  | { mode: "single"; verse: number }
  | { mode: "range"; start: number; end: number }
  | { mode: "all" };

export interface ParsedPassageRef {
  book: CanonBook;
  chapter: number;
  selection: VerseSelection;
}

export function normalizeVerseRange(
  startInput: number,
  endInput?: number | null,
  maxVerse?: number
): VerseSelection {
  const clamp = (n: number) => {
    const safe = Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1;
    return maxVerse && maxVerse >= 1 ? Math.min(maxVerse, safe) : safe;
  };
  const a = clamp(startInput);
  if (endInput === undefined || endInput === null || !Number.isFinite(endInput)) {
    return { mode: "single", verse: a };
  }
  const b = clamp(endInput);
  if (a === b) {
    return { mode: "single", verse: a };
  }
  return a < b
    ? { mode: "range", start: a, end: b }
    : { mode: "range", start: b, end: a };
}

export function formatPassageDisplay(
  book: CanonBook,
  chapter: number,
  selection: VerseSelection,
  locale: Locale
): string {
  const bookName = locale === "ml" ? book.nameMl : book.nameEn;
  if (selection.mode === "all") {
    return locale === "ml" ? `${bookName} ${chapter}` : `${bookName} Chapter ${chapter}`;
  }
  if (selection.mode === "range") {
    return `${bookName} ${chapter}:${selection.start}–${selection.end}`;
  }
  return `${bookName} ${chapter}:${selection.verse}`;
}

export function formatVerseSelectionLabel(
  selection: VerseSelection,
  locale: Locale
): string {
  if (selection.mode === "all") {
    return locale === "ml" ? "മുഴുവൻ" : "Whole Ch.";
  }
  if (selection.mode === "range") {
    return `${selection.start}–${selection.end}`;
  }
  return String(selection.verse);
}

export function formatPassageApiQuery(
  book: CanonBook,
  chapter: number,
  selection: VerseSelection
): string {
  if (selection.mode === "all") {
    return `${book.nameEn} Chapter ${chapter}`;
  }
  if (selection.mode === "range") {
    return `${book.id}.${chapter}.${selection.start}-${selection.end}`;
  }
  return `${book.id}.${chapter}.${selection.verse}`;
}

export function findBookSmart(query: string, canon: CanonBook[]): CanonBook | undefined {
  const direct = findBookBySlugOrQuery(query);
  if (direct) return direct;
  const normalized = query
    .trim()
    .toLowerCase()
    .replace(/^(\d)\s+/, "$1-")
    .replace(/\s+/g, "-");
  if (!normalized) return undefined;
  return canon.find(
    (b) =>
      b.slug.startsWith(normalized) ||
      b.nameEn.toLowerCase().replace(/\s+/g, "").startsWith(normalized.replace(/-/g, ""))
  );
}

export function parsePassageRefOrRange(
  raw: string,
  canon: CanonBook[]
): ParsedPassageRef | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes(",")) return null;

  // 1. Canonical key: JHN.4.14, LUK.5.10-20, LUK.5.10–20, or JHN.4
  const keyMatch = /^([A-Z0-9]{3})\.(\d+)(?:\.(\d+)(?:\s*[-–—]\s*(\d+))?)?$/i.exec(trimmed);
  if (keyMatch) {
    const book = canon.find((b) => b.id === keyMatch[1].toUpperCase());
    if (book) {
      const chapter = Math.max(1, Math.min(book.chapterCount, parseInt(keyMatch[2], 10) || 1));
      if (!keyMatch[3]) {
        return { book, chapter, selection: { mode: "all" } };
      }
      const start = parseInt(keyMatch[3], 10) || 1;
      const end = keyMatch[4] ? parseInt(keyMatch[4], 10) : undefined;
      return { book, chapter, selection: normalizeVerseRange(start, end) };
    }
  }

  // 2. Human-readable text: "Luke 5:10", "Luke 5:10 - 20", "Luke 5:10–20", "Luke 5 10 to 20", "Luke Chapter 5"
  const textMatch =
    /^(.+?)\s+(?:ch(?:apter)?\.?\s*)?(\d+)(?:(?:\s*[:.]\s*|\s+)(\d+)(?:\s*(?:[-–—]|to)\s*(\d+))?)?$/i.exec(
      trimmed
    );
  if (!textMatch) return null;

  const book = findBookSmart(textMatch[1], canon);
  if (!book) return null;

  const chapter = Math.max(1, Math.min(book.chapterCount, parseInt(textMatch[2], 10) || 1));
  if (!textMatch[3]) {
    return { book, chapter, selection: { mode: "all" } };
  }
  const start = parseInt(textMatch[3], 10) || 1;
  const end = textMatch[4] ? parseInt(textMatch[4], 10) : undefined;
  return { book, chapter, selection: normalizeVerseRange(start, end) };
}

export function expandVerseNumbers(
  selection: VerseSelection,
  chapterVerseCount: number
): number[] {
  const safeCount = Math.max(1, chapterVerseCount);
  if (selection.mode === "all") {
    return Array.from({ length: safeCount }, (_, i) => i + 1);
  }
  if (selection.mode === "single") {
    return [selection.verse];
  }
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const list: number[] = [];
  for (let v = start; v <= end; v += 1) {
    list.push(v);
  }
  return list;
}

export function isVerseInSelection(verse: number, selection: VerseSelection): boolean {
  if (selection.mode === "all") return true;
  if (selection.mode === "single") return verse === selection.verse;
  return verse >= selection.start && verse <= selection.end;
}
