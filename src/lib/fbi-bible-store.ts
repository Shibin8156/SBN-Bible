import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import type { VerseEntry } from "../types/bible";

/**
 * Compact representation of FreeBiblesIndia/Malayalam_Bible USFM corpus:
 * data[bookId][chapterNumber] -> Array<[verseNumber, verseText]>
 */
export type FbiBibleData = Record<string, Record<string, Array<[number, string]>>>;

let cachedFbiData: FbiBibleData | null = null;

export function extractFbiChapter(
  data: FbiBibleData,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  const key = bookId.toUpperCase();
  const pairs = data[key]?.[String(chapter)];
  if (!Array.isArray(pairs) || pairs.length === 0) return null;

  const entries: VerseEntry[] = [];
  for (const [verseNum, rawText] of pairs) {
    const cleanText = String(rawText ?? "")
      .replace(/\\[a-z0-9]+/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!Number.isFinite(verseNum) || verseNum <= 0 || !cleanText) continue;
    entries.push({
      verse: verseNum,
      verseKey: `${key}.${chapter}.${verseNum}`,
      text: cleanText,
    });
  }
  return entries.length > 0 ? entries : null;
}

export function loadFbiBibleData(baseDir: string): FbiBibleData | null {
  if (cachedFbiData) return cachedFbiData;

  const gzPath = path.resolve(baseDir, "data", "bible-fbi.json.gz");
  if (!fs.existsSync(gzPath)) {
    return null;
  }

  const compressed = fs.readFileSync(gzPath);
  const rawJson = zlib.gunzipSync(compressed).toString("utf8");
  const parsed = JSON.parse(rawJson) as FbiBibleData;
  if (!parsed || typeof parsed !== "object" || Object.keys(parsed).length === 0) {
    return null;
  }
  cachedFbiData = parsed;
  return cachedFbiData;
}

export function getFbiChapter(
  baseDir: string,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  const data = loadFbiBibleData(baseDir);
  if (!data) return null;
  return extractFbiChapter(data, bookId, chapter);
}
