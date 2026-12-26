import { CANON_66 } from "../data/canon";
import { CURATED_CHAPTERS } from "../data/scripture-corpus";
import type { VerseEntry } from "../types/bible";
import type { SongCategoryInfo, SongDetail, SongSearchResult } from "../types/songs";
import type { BibleSearchScope, BibleVerseSearchResult } from "./bible-search";
import { offlineDb } from "./offline-db";
import {
  getOfflineBibleChapter,
  getOfflineBibleChapterSync,
  getOfflineSongById,
  getOfflineSongsCategories,
  isBibleBundleCached,
  isSongsBundleCached,
  searchOfflineBible,
  searchOfflineSongs,
} from "./offline-bundle-store";
import { ChapterMemoryCache } from "./chapter-cache";
import { isCoreOfflineTranslation } from "./offline-helpers";
import type { DeepRelatedResponse } from "./verse-related-helpers";

export interface ChapterTranslationPayload {
  verses: VerseEntry[];
  sourceNote: string;
  requiresLicenseOrImport?: boolean;
}

export interface ChapterResponsePayload {
  translations: Record<string, ChapterTranslationPayload>;
}

const chapterMemoryCache = new ChapterMemoryCache(320);
const inFlightChapterRequests = new Map<string, Promise<ChapterResponsePayload>>();

function findBookBySlugOrId(bookSlug: string) {
  const lower = bookSlug.toLowerCase();
  return (
    CANON_66.find((b) => b.slug.toLowerCase() === lower || b.id.toLowerCase() === lower) || null
  );
}

function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && !navigator.onLine;
}

function saveToMemoryCache(
  translationId: string,
  bookId: string,
  chapter: number,
  payload: ChapterTranslationPayload
): void {
  if (payload.verses && payload.verses.length > 0) {
    chapterMemoryCache.set(translationId, bookId, chapter, {
      verses: payload.verses,
      sourceNote: payload.sourceNote,
      requiresLicenseOrImport: payload.requiresLicenseOrImport,
    });
  }
}

export function clearChapterMemoryCache(): void {
  chapterMemoryCache.clear();
}

/**
 * Synchronously resolves cached chapter verses from the in-memory LRU cache,
 * the already-loaded full offline Bible index, or the bundled curated corpus.
 * Lets the Bible reader paint chapter changes immediately on the same frame.
 */
export function getCachedBibleChapterSync(
  bookSlugOrId: string,
  chapter: number,
  versions: string[]
): {
  translations: Record<string, ChapterTranslationPayload>;
  hasAll: boolean;
} {
  const book = findBookBySlugOrId(bookSlugOrId);
  const bookId = book?.id || bookSlugOrId.toUpperCase();
  const translations: Record<string, ChapterTranslationPayload> = {};
  let hasAll = versions.length > 0;

  for (const tId of versions) {
    const memHit = chapterMemoryCache.get(tId, bookId, chapter);
    if (memHit && memHit.verses.length > 0) {
      translations[tId] = {
        verses: memHit.verses,
        sourceNote: memHit.sourceNote,
        requiresLicenseOrImport: memHit.requiresLicenseOrImport,
      };
      continue;
    }

    if (isCoreOfflineTranslation(tId)) {
      const syncBundled = getOfflineBibleChapterSync(tId, bookId, chapter);
      if (syncBundled && syncBundled.length > 0) {
        const entry: ChapterTranslationPayload = {
          verses: syncBundled,
          sourceNote: "Offline Full Bible",
        };
        saveToMemoryCache(tId, bookId, chapter, entry);
        translations[tId] = entry;
        continue;
      }
    }

    hasAll = false;
  }

  return { translations, hasAll };
}

/**
 * Fetches chapter verses with instant memory cache, offline-first resolution for
 * EN (WEB) & ML (IRVMAL), IndexedDB/curated fallbacks, and in-flight deduplication.
 */
export async function fetchBibleChapterOfflineAware(
  bookSlug: string,
  chapter: number,
  versions: string[],
  options?: { bypassMemoryCache?: boolean }
): Promise<ChapterResponsePayload> {
  const book = findBookBySlugOrId(bookSlug);
  const bookId = book?.id || bookSlug.toUpperCase();
  const sortedVersionsKey = [...versions].sort().join(",");
  const requestKey = `${bookId}:${chapter}:${sortedVersionsKey}`;

  if (!options?.bypassMemoryCache) {
    const syncHit = getCachedBibleChapterSync(bookId, chapter, versions);
    if (syncHit.hasAll) {
      return { translations: syncHit.translations };
    }

    const existing = inFlightChapterRequests.get(requestKey);
    if (existing) {
      return existing;
    }
  }

  const task = (async (): Promise<ChapterResponsePayload> => {
    const offline = isBrowserOffline();
    const allCore = versions.length > 0 && versions.every((v) => isCoreOfflineTranslation(v));
    const bibleCached = allCore ? await isBibleBundleCached() : false;

    const tryLocalChapter = async (
      targetVersions: string[],
      includeCurated = true
    ): Promise<Record<string, ChapterTranslationPayload>> => {
      const localMap: Record<string, ChapterTranslationPayload> = {};
      for (const tId of targetVersions) {
        if (!options?.bypassMemoryCache) {
          const memHit = chapterMemoryCache.get(tId, bookId, chapter);
          if (memHit && memHit.verses.length > 0) {
            localMap[tId] = {
              verses: memHit.verses,
              sourceNote: memHit.sourceNote,
              requiresLicenseOrImport: memHit.requiresLicenseOrImport,
            };
            continue;
          }
        }

        if (isCoreOfflineTranslation(tId)) {
          const bundled = await getOfflineBibleChapter(tId, bookId, chapter);
          if (bundled && bundled.length > 0) {
            const entry: ChapterTranslationPayload = {
              verses: bundled,
              sourceNote: "Offline Full Bible",
            };
            saveToMemoryCache(tId, bookId, chapter, entry);
            localMap[tId] = entry;
            continue;
          }
        }

        const key = `${tId}:${bookId}:${chapter}`;
        try {
          const cached = await offlineDb.cachedChapters.get(key);
          if (cached?.verses && cached.verses.length > 0) {
            const entry: ChapterTranslationPayload = {
              verses: cached.verses,
              sourceNote: "Offline Cache",
            };
            saveToMemoryCache(tId, bookId, chapter, entry);
            localMap[tId] = entry;
            continue;
          }
        } catch {
          // Ignore IndexedDB errors
        }

        if (includeCurated && CURATED_CHAPTERS[key]) {
          localMap[tId] = {
            verses: CURATED_CHAPTERS[key],
            sourceNote: "Bundled Offline Corpus",
          };
        }
      }
      return localMap;
    };

    // Serve instantaneously from the full local Bible bundle when cached or offline
    if (offline || bibleCached) {
      const local = await tryLocalChapter(versions, offline);
      const hasAll = versions.every((v) => (local[v]?.verses?.length || 0) > 0);
      if (hasAll || offline) {
        const translations: Record<string, ChapterTranslationPayload> = {};
        for (const v of versions) {
          translations[v] = local[v] || { verses: [], sourceNote: "Unavailable offline" };
        }
        return { translations };
      }
    }

    // Check IndexedDB full cached chapters before hitting the network so revisited chapters resolve locally in ~1ms
    if (!options?.bypassMemoryCache) {
      const localWarm = await tryLocalChapter(versions, false);
      const hasAllLocal = versions.every((v) => (localWarm[v]?.verses?.length || 0) > 0);
      if (hasAllLocal) {
        return { translations: localWarm };
      }
    }

    try {
      const resp = await fetch(
        `/api/bible/chapter?book=${encodeURIComponent(bookSlug)}&chapter=${chapter}&versions=${encodeURIComponent(versions.join(","))}`
      );
      if (!resp.ok) throw new Error(`Chapter fetch failed (${resp.status})`);
      const data = (await resp.json()) as ChapterResponsePayload;
      const translations: Record<string, ChapterTranslationPayload> = {};

      for (const tId of versions) {
        const tr = data.translations?.[tId];
        const verses = tr?.verses || [];
        if (verses.length > 0) {
          const entry: ChapterTranslationPayload = {
            verses,
            sourceNote: tr?.sourceNote || "",
            requiresLicenseOrImport: tr?.requiresLicenseOrImport,
          };
          translations[tId] = entry;
          saveToMemoryCache(tId, bookId, chapter, entry);
          void offlineDb.cachedChapters.put({
            id: `${tId}:${bookId}:${chapter}`,
            translationId: tId,
            bookId,
            chapter,
            verses,
            cachedAt: Date.now(),
          });
        } else {
          const localFallback = await tryLocalChapter([tId]);
          translations[tId] = localFallback[tId] || {
            verses: [],
            sourceNote: tr?.sourceNote || "",
            requiresLicenseOrImport: tr?.requiresLicenseOrImport,
          };
        }
      }
      return { translations };
    } catch {
      const local = await tryLocalChapter(versions);
      const translations: Record<string, ChapterTranslationPayload> = {};
      for (const v of versions) {
        translations[v] = local[v] || { verses: [], sourceNote: "Unavailable offline" };
      }
      return { translations };
    }
  })().finally(() => {
    inFlightChapterRequests.delete(requestKey);
  });

  if (!options?.bypassMemoryCache) {
    inFlightChapterRequests.set(requestKey, task);
  }
  return task;
}

/**
 * Quietly warms a chapter into the in-memory LRU cache and IndexedDB so the next
 * page turn renders synchronously with zero loading state.
 */
export function prefetchBibleChapter(
  bookSlug: string,
  chapter: number,
  versions: string[]
): void {
  if (typeof window === "undefined" || versions.length === 0) return;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData && isBrowserOffline()) return;

  const book = findBookBySlugOrId(bookSlug);
  const bookId = book?.id || bookSlug.toUpperCase();
  const syncHit = getCachedBibleChapterSync(bookId, chapter, versions);
  if (syncHit.hasAll) return;

  // Respect data saver for non-core remote translations
  if (conn?.saveData && versions.some((v) => !isCoreOfflineTranslation(v))) {
    return;
  }

  void fetchBibleChapterOfflineAware(bookSlug, chapter, versions).catch(() => {
    // Silent background prefetch
  });
}

/**
 * Searches all 31,106 parallel EN/ML Bible verses offline (with Manglish & reference support).
 * Uses the local cached bundle immediately when ready or offline; falls back seamlessly on errors.
 */
export async function searchBibleOfflineAware(options: {
  query: string;
  scope?: BibleSearchScope;
  limit?: number;
}): Promise<BibleVerseSearchResult> {
  const scope = options.scope || "all";
  const limit = options.limit || 40;
  const offline = isBrowserOffline();
  const cached = await isBibleBundleCached();

  if (offline || cached) {
    const local = await searchOfflineBible({ query: options.query, scope, limit });
    if (local) return local;
    if (offline) {
      throw new Error("Offline Bible search bundle is not downloaded yet.");
    }
  }

  try {
    const params = new URLSearchParams({
      q: options.query,
      scope,
      limit: String(limit),
    });
    const resp = await fetch(`/api/bible/search?${params.toString()}`, { cache: "no-store" });
    if (!resp.ok) throw new Error(`Bible search failed (${resp.status})`);
    return (await resp.json()) as BibleVerseSearchResult;
  } catch (err) {
    const local = await searchOfflineBible({ query: options.query, scope, limit });
    if (local) return local;
    throw err;
  }
}

interface SongsCategoriesPayload {
  totalSongs: number;
  categories: SongCategoryInfo[];
}

let songsCategoriesMemoryCache: SongsCategoriesPayload | null = null;
const songsSearchMemoryCache = new Map<string, SongSearchResult>();
const songDetailMemoryCache = new Map<number, SongDetail>();

function buildSongsSearchCacheKey(options: {
  category?: string;
  query?: string;
  letter?: string;
  ids?: number[];
  page?: number;
  limit?: number;
}): string {
  const idsKey = options.ids !== undefined ? options.ids.join(",") : "*";
  return `${options.category || "all"}|${options.query || ""}|${options.letter || "ALL"}|${options.page || 1}|${options.limit || 40}|${idsKey}`;
}

function setBoundedMap<K, V>(map: Map<K, V>, key: K, value: V, maxSize: number): void {
  if (map.has(key)) map.delete(key);
  map.set(key, value);
  if (map.size > maxSize) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
}

export function getCachedSongsCategoriesSync(): SongsCategoriesPayload | null {
  return songsCategoriesMemoryCache;
}

export function getCachedSongsSearchSync(options: {
  category?: string;
  query?: string;
  letter?: string;
  ids?: number[];
  page?: number;
  limit?: number;
}): SongSearchResult | null {
  return songsSearchMemoryCache.get(buildSongsSearchCacheKey(options)) ?? null;
}

export function getCachedSongDetailSync(id: number): SongDetail | null {
  return songDetailMemoryCache.get(id) ?? null;
}

/**
 * Fetches worship song categories offline-first when the Songs bundle is cached or offline.
 */
export async function fetchSongsCategoriesOfflineAware(): Promise<SongsCategoriesPayload> {
  if (songsCategoriesMemoryCache) return songsCategoriesMemoryCache;

  const offline = isBrowserOffline();
  const cached = await isSongsBundleCached();

  if (offline || cached) {
    const local = await getOfflineSongsCategories();
    if (local) {
      songsCategoriesMemoryCache = local;
      return local;
    }
    if (offline) {
      throw new Error("Offline songs catalog is not downloaded yet.");
    }
  }

  try {
    const resp = await fetch("/api/songs/categories?v=4936");
    if (!resp.ok) throw new Error(`Categories fetch failed (${resp.status})`);
    const data = (await resp.json()) as SongsCategoriesPayload;
    songsCategoriesMemoryCache = data;
    return data;
  } catch (err) {
    const local = await getOfflineSongsCategories();
    if (local) {
      songsCategoriesMemoryCache = local;
      return local;
    }
    throw err;
  }
}

/**
 * Searches all 4,936 worship songs (Malayalam, Manglish, English, partial lines)
 * locally when cached or offline, otherwise via server API with local fallback.
 */
export async function searchSongsOfflineAware(options: {
  category?: string;
  query?: string;
  letter?: string;
  ids?: number[];
  page?: number;
  limit?: number;
}): Promise<SongSearchResult> {
  const cacheKey = buildSongsSearchCacheKey(options);
  const memHit = songsSearchMemoryCache.get(cacheKey);
  if (memHit) return memHit;

  const offline = isBrowserOffline();
  const cached = await isSongsBundleCached();

  if (offline || cached) {
    const local = await searchOfflineSongs(options);
    if (local) {
      setBoundedMap(songsSearchMemoryCache, cacheKey, local, 80);
      return local;
    }
    if (offline) {
      throw new Error("Offline songs catalog is not downloaded yet.");
    }
  }

  const params = new URLSearchParams();
  params.set("v", "4936");
  params.set("category", options.category || "all");
  params.set("page", String(options.page || 1));
  params.set("limit", String(options.limit || 40));
  if (options.query) params.set("q", options.query);
  if (options.letter && options.letter !== "ALL") params.set("letter", options.letter);
  if (options.ids !== undefined) params.set("ids", options.ids.join(","));

  try {
    const resp = await fetch(`/api/songs/search?${params.toString()}`);
    if (!resp.ok) throw new Error(`Song search failed (${resp.status})`);
    const data = (await resp.json()) as SongSearchResult;
    setBoundedMap(songsSearchMemoryCache, cacheKey, data, 80);
    return data;
  } catch (err) {
    const local = await searchOfflineSongs(options);
    if (local) {
      setBoundedMap(songsSearchMemoryCache, cacheKey, local, 80);
      return local;
    }
    throw err;
  }
}

/**
 * Fetches full song lyrics & dual-script slides offline-first when cached or offline.
 */
export async function fetchSongDetailOfflineAware(id: number): Promise<SongDetail> {
  const memHit = songDetailMemoryCache.get(id);
  if (memHit) return memHit;

  const offline = isBrowserOffline();
  const cached = await isSongsBundleCached();

  if (offline || cached) {
    const local = await getOfflineSongById(id);
    if (local) {
      setBoundedMap(songDetailMemoryCache, id, local, 160);
      return local;
    }
    if (offline) {
      throw new Error("Offline song lyrics are not downloaded yet.");
    }
  }

  try {
    const resp = await fetch(`/api/songs/${id}`);
    if (!resp.ok) throw new Error(`Song detail fetch failed (${resp.status})`);
    const data = (await resp.json()) as { song: SongDetail };
    setBoundedMap(songDetailMemoryCache, id, data.song, 160);
    return data.song;
  } catch (err) {
    const local = await getOfflineSongById(id);
    if (local) {
      setBoundedMap(songDetailMemoryCache, id, local, 160);
      return local;
    }
    throw err;
  }
}

const relatedMemoryCache = new Map<string, DeepRelatedResponse>();

/**
 * Fetches deep verified cross-references (Curated + 298K TSK/OpenBible CC-BY + Reverse Index + Echoes)
 * with instant in-memory caching for seamless breadcrumb chain tracing.
 */
export async function fetchRelatedVersesOfflineAware(
  bookSlug: string,
  chapter: number,
  verse: number,
  limit = 28
): Promise<DeepRelatedResponse | null> {
  const cacheKey = `${bookSlug.toLowerCase()}:${chapter}:${verse}:${limit}`;
  const cached = relatedMemoryCache.get(cacheKey);
  if (cached) return cached;

  if (isBrowserOffline()) return null;

  try {
    const params = new URLSearchParams({
      book: bookSlug,
      chapter: String(chapter),
      verse: String(verse),
      limit: String(limit),
    });
    const resp = await fetch(`/api/bible/related?${params.toString()}`);
    if (!resp.ok) return null;
    const data = (await resp.json()) as DeepRelatedResponse;
    relatedMemoryCache.set(cacheKey, data);
    if (relatedMemoryCache.size > 120) {
      const oldestKey = relatedMemoryCache.keys().next().value;
      if (oldestKey) relatedMemoryCache.delete(oldestKey);
    }
    return data;
  } catch {
    return null;
  }
}
