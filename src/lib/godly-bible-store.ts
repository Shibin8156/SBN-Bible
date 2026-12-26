import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { CANON_66 } from "../data/canon.ts";
import type { VerseEntry } from "../types/bible.ts";

/**
 * Compact representation of godlytalias/Bible-Database Malayalam/bible.json:
 * books[bookIndex][chapterIndex][verseIndex] -> verse text string
 */
export type CompactBibleBooks = string[][][];

const BOOK_INDEX_BY_ID = new Map<string, number>(
  CANON_66.map((book, index) => [book.id, index])
);

let cachedGodlyMlBooks: CompactBibleBooks | null = null;

export function extractChapterFromCompactBible(
  books: CompactBibleBooks,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  const bookIndex = BOOK_INDEX_BY_ID.get(bookId.toUpperCase());
  if (bookIndex === undefined) return null;

  const chapters = books[bookIndex];
  if (!Array.isArray(chapters)) return null;

  const verseTexts = chapters[chapter - 1];
  if (!Array.isArray(verseTexts) || verseTexts.length === 0) return null;

  const entries: VerseEntry[] = [];
  for (let i = 0; i < verseTexts.length; i++) {
    const cleanText = String(verseTexts[i] ?? "").replace(/\s+/g, " ").trim();
    if (!cleanText) continue;
    const verseNum = i + 1;
    entries.push({
      verse: verseNum,
      verseKey: `${bookId.toUpperCase()}.${chapter}.${verseNum}`,
      text: cleanText,
    });
  }
  return entries.length > 0 ? entries : null;
}

export function loadGodlyMalayalamBooks(baseDir: string): CompactBibleBooks | null {
  if (cachedGodlyMlBooks) return cachedGodlyMlBooks;

  const gzPath = path.resolve(baseDir, "data", "bible-ml-wp.json.gz");
  if (!fs.existsSync(gzPath)) {
    return null;
  }

  const compressed = fs.readFileSync(gzPath);
  const rawJson = zlib.gunzipSync(compressed).toString("utf8");
  const parsed = JSON.parse(rawJson) as CompactBibleBooks;
  if (!Array.isArray(parsed) || parsed.length !== CANON_66.length) {
    return null;
  }
  cachedGodlyMlBooks = parsed;
  return cachedGodlyMlBooks;
}

export function getGodlyMalayalamChapter(
  baseDir: string,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  const books = loadGodlyMalayalamBooks(baseDir);
  if (!books) return null;
  return extractChapterFromCompactBible(books, bookId, chapter);
}
