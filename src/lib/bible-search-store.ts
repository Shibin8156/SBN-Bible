import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import zlib from "node:zlib";
import type { VerseEntry } from "../types/bible.ts";
import {
  buildBibleSearchIndex,
  buildBibleSearchIndexAsync,
  getChapterVersesFromIndex,
  type BibleCorpusRow,
  type BibleSearchIndex,
} from "./bible-search.ts";

const gunzipAsync = promisify(zlib.gunzip);
let cachedIndex: BibleSearchIndex | null = null;
let inFlightBiblePromise: Promise<BibleSearchIndex | null> | null = null;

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

export async function loadBibleSearchIndexAsync(
  baseDir: string
): Promise<BibleSearchIndex | null> {
  if (cachedIndex) return cachedIndex;
  if (inFlightBiblePromise) return inFlightBiblePromise;

  inFlightBiblePromise = (async () => {
    const gzPath = path.resolve(baseDir, "data", "bible-corpus-parallel.json.gz");
    if (!fs.existsSync(gzPath)) {
      return null;
    }

    const compressed = await fs.promises.readFile(gzPath);
    const decompressed = await gunzipAsync(compressed);
    const rows = JSON.parse(decompressed.toString("utf8")) as BibleCorpusRow[];
    const built = await buildBibleSearchIndexAsync(rows);
    cachedIndex = built;
    return built;
  })().finally(() => {
    inFlightBiblePromise = null;
  });

  return inFlightBiblePromise;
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

  return getChapterVersesFromIndex(index, translationId, bookId, chapter);
}

export async function getLocalCorpusChapterAsync(
  baseDir: string,
  translationId: string,
  bookId: string,
  chapter: number
): Promise<VerseEntry[] | null> {
  if (translationId !== "en-web" && translationId !== "ml-irvmal") {
    return null;
  }

  const index = await loadBibleSearchIndexAsync(baseDir);
  if (!index) return null;

  return getChapterVersesFromIndex(index, translationId, bookId, chapter);
}
