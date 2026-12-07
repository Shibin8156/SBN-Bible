import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import type { VerseEntry } from "../types/bible.ts";
import {
  buildBibleSearchIndex,
  type BibleCorpusRow,
  type BibleSearchIndex,
} from "./bible-search.ts";

let cachedIndex: BibleSearchIndex | null = null;

export function loadBibleSearchIndex(baseDir: string): BibleSearchIndex | null {
  if (cachedIndex) return cachedIndex;

  const gzPath = path.resolve(baseDir, "data", "bible-corpus-parallel.json.gz");
  if (!fs.existsSync(gzPath)) {
    return null;
  }

  const compressed = fs.readFileSync(gzPath);
  const rawJson = zlib.gunzipSync(compressed).toString("utf8");
  const rows = JSON.parse(rawJson) as BibleCorpusRow[];
  cachedIndex = buildBibleSearchIndex(rows);
  return cachedIndex;
}

export function getLocalCorpusChapter(
  baseDir: string,
  translationId: string,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  if (translationId !== "en-web" && translationId !== "ml-irvmal") {
    return null;
  }

  const index = loadBibleSearchIndex(baseDir);
  if (!index) return null;

  const ch = index.chaptersByKey.get(`${bookId}:${chapter}`);
  if (!ch) return null;

  const verses = translationId === "ml-irvmal" ? ch.ml : ch.en;
  return verses.length > 0 ? verses : null;
}
