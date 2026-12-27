import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { CANON_66 } from "../data/canon.ts";
import type { VerseEntry } from "../types/bible.ts";
import {
  extractChapterFromCompactBible,
  type CompactBibleBooks,
} from "./godly-bible-store.ts";

let cachedNkjvBooks: CompactBibleBooks | null = null;

export function loadNkjvBooks(baseDir: string): CompactBibleBooks | null {
  if (cachedNkjvBooks) return cachedNkjvBooks;

  const gzPath = path.resolve(baseDir, "data", "bible-en-nkjv.json.gz");
  if (!fs.existsSync(gzPath)) {
    return null;
  }

  const compressed = fs.readFileSync(gzPath);
  const rawJson = zlib.gunzipSync(compressed).toString("utf8");
  const parsed = JSON.parse(rawJson) as CompactBibleBooks;
  if (!Array.isArray(parsed) || parsed.length !== CANON_66.length) {
    return null;
  }
  cachedNkjvBooks = parsed;
  return cachedNkjvBooks;
}

export function getNkjvChapter(
  baseDir: string,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  const books = loadNkjvBooks(baseDir);
  if (!books) return null;
  return extractChapterFromCompactBible(books, bookId, chapter);
}
