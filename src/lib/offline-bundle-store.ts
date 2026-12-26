import type { VerseEntry } from "../types/bible";
import type {
  RawSongsCatalog,
  SongCategoryInfo,
  SongDetail,
  SongSearchResult,
} from "../types/songs";
import {
  buildBibleSearchIndex,
  getChapterVersesFromIndex,
  searchBibleVerses,
  type BibleCorpusRow,
  type BibleSearchIndex,
  type BibleSearchScope,
  type BibleVerseSearchResult,
} from "./bible-search";
import {
  buildSongsIndex,
  getSongDetailById,
  searchSongsIndex,
  type SongsCatalogIndex,
} from "./songs-search";
import {
  computeCombinedProgress,
  isGzipBytes,
  isLikelyJsonBytes,
  OFFLINE_BIBLE_BUNDLE_URL,
  OFFLINE_BUNDLES_CACHE_NAME,
  OFFLINE_MANIFEST_URL,
  OFFLINE_META_STORAGE_KEY,
  OFFLINE_SONGS_BUNDLE_URL,
  shouldRefreshBundle,
  type OfflineBundleStatus,
  type OfflineManifest,
} from "./offline-helpers";

interface StoredOfflineMeta {
  bibleVersion?: string;
  songsVersion?: string;
  bibleSizeBytes?: number;
  songsSizeBytes?: number;
  lastSyncedAt?: number;
}

export const OFFLINE_BUNDLES_EVENT = "sbn-offline-bundles-updated";

let bibleIndexMemory: BibleSearchIndex | null = null;
let bibleIndexPromise: Promise<BibleSearchIndex | null> | null = null;

let songsIndexMemory: SongsCatalogIndex | null = null;
let songsIndexPromise: Promise<SongsCatalogIndex | null> | null = null;

let downloadInFlight: Promise<OfflineBundleStatus> | null = null;

let currentStatus: OfflineBundleStatus = {
  bibleReady: false,
  songsReady: false,
  bibleSizeBytes: 0,
  songsSizeBytes: 0,
  downloading: false,
  phase: "idle",
  progress: 0,
  error: null,
  lastSyncedAt: null,
  version: null,
};

function emitStatus(patch: Partial<OfflineBundleStatus>): OfflineBundleStatus {
  currentStatus = { ...currentStatus, ...patch };
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(OFFLINE_BUNDLES_EVENT, { detail: currentStatus })
    );
  }
  return currentStatus;
}

function readStoredMeta(): StoredOfflineMeta {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(OFFLINE_META_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as StoredOfflineMeta;
  } catch {
    return {};
  }
}

function writeStoredMeta(meta: StoredOfflineMeta): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OFFLINE_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

async function decodeBundleBytesToJson<T>(bytes: Uint8Array): Promise<T> {
  if (isGzipBytes(bytes)) {
    if (typeof DecompressionStream === "undefined") {
      throw new Error("Browser does not support DecompressionStream for offline gzip bundles");
    }
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream("gzip"));
    const text = await new Response(stream).text();
    return JSON.parse(text) as T;
  }

  if (isLikelyJsonBytes(bytes)) {
    const text = new TextDecoder("utf-8").decode(bytes);
    return JSON.parse(text) as T;
  }

  throw new Error("Offline bundle payload is neither valid gzip nor JSON");
}

async function openOfflineCache(): Promise<Cache | null> {
  if (typeof window === "undefined" || !("caches" in window)) return null;
  try {
    return await caches.open(OFFLINE_BUNDLES_CACHE_NAME);
  } catch {
    return null;
  }
}

export async function refreshOfflineBundleStatus(): Promise<OfflineBundleStatus> {
  const cache = await openOfflineCache();
  const meta = readStoredMeta();

  let bibleReady = false;
  let songsReady = false;
  let bibleSizeBytes = meta.bibleSizeBytes || 0;
  let songsSizeBytes = meta.songsSizeBytes || 0;

  if (cache) {
    try {
      const [bibleMatch, songsMatch] = await Promise.all([
        cache.match(OFFLINE_BIBLE_BUNDLE_URL),
        cache.match(OFFLINE_SONGS_BUNDLE_URL),
      ]);
      if (bibleMatch) {
        bibleReady = true;
        const len = Number(bibleMatch.headers.get("content-length") || "0");
        if (len > 0) bibleSizeBytes = len;
      }
      if (songsMatch) {
        songsReady = true;
        const len = Number(songsMatch.headers.get("content-length") || "0");
        if (len > 0) songsSizeBytes = len;
      }
    } catch {
      // Ignore cache lookup errors
    }
  }

  return emitStatus({
    bibleReady,
    songsReady,
    bibleSizeBytes,
    songsSizeBytes,
    lastSyncedAt: meta.lastSyncedAt || null,
    version: meta.bibleVersion || meta.songsVersion || null,
    phase: currentStatus.downloading
      ? currentStatus.phase
      : bibleReady && songsReady
        ? "done"
        : currentStatus.phase,
    progress: currentStatus.downloading
      ? currentStatus.progress
      : bibleReady && songsReady
        ? 100
        : currentStatus.progress,
  });
}

export function getOfflineBundleStatusSnapshot(): OfflineBundleStatus {
  return currentStatus;
}

export async function isBibleBundleCached(): Promise<boolean> {
  if (bibleIndexMemory) return true;
  const cache = await openOfflineCache();
  if (!cache) return false;
  try {
    const match = await cache.match(OFFLINE_BIBLE_BUNDLE_URL);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function isSongsBundleCached(): Promise<boolean> {
  if (songsIndexMemory) return true;
  const cache = await openOfflineCache();
  if (!cache) return false;
  try {
    const match = await cache.match(OFFLINE_SONGS_BUNDLE_URL);
    return Boolean(match);
  } catch {
    return false;
  }
}

async function downloadBundleWithProgress(
  url: string,
  expectedSizeBytes: number,
  onLoaded: (loadedBytes: number, totalBytes: number) => void
): Promise<Uint8Array> {
  const resp = await fetch(url, { cache: "no-store" });
  if (!resp.ok) {
    throw new Error(`Failed to download offline bundle (${resp.status})`);
  }

  const headerLen = Number(resp.headers.get("content-length") || "0");
  const totalBytes = headerLen > 0 ? headerLen : Math.max(expectedSizeBytes, 1);

  if (!resp.body) {
    const buf = new Uint8Array(await resp.arrayBuffer());
    onLoaded(buf.byteLength, buf.byteLength);
    return buf;
  }

  const reader = resp.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      chunks.push(value);
      loaded += value.byteLength;
      onLoaded(loaded, Math.max(totalBytes, loaded));
    }
  }

  const combined = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

async function fetchRemoteManifest(): Promise<OfflineManifest | null> {
  try {
    const resp = await fetch(OFFLINE_MANIFEST_URL, { cache: "no-store" });
    if (!resp.ok) return null;
    return (await resp.json()) as OfflineManifest;
  } catch {
    return null;
  }
}

function shouldRespectDataSaver(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

/**
 * Downloads both the complete 66-book parallel Bible corpus (3.3 MB gz) and the
 * complete 4,936-song worship catalog (2.6 MB gz) into browser Cache Storage.
 */
export async function downloadAllOfflineBundles(options?: {
  force?: boolean;
  skipIfSaveData?: boolean;
  onProgress?: (status: OfflineBundleStatus) => void;
}): Promise<OfflineBundleStatus> {
  if (typeof window === "undefined") return currentStatus;
  if (options?.skipIfSaveData && shouldRespectDataSaver()) {
    return refreshOfflineBundleStatus();
  }
  if (downloadInFlight) {
    return downloadInFlight;
  }

  downloadInFlight = (async () => {
    const force = Boolean(options?.force);
    const cache = await openOfflineCache();
    if (!cache) {
      const next = emitStatus({
        downloading: false,
        phase: "error",
        error: "Offline storage is unavailable in this browser context.",
      });
      options?.onProgress?.(next);
      return next;
    }

    const before = await refreshOfflineBundleStatus();
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      const next = emitStatus({
        downloading: false,
        error: before.bibleReady && before.songsReady ? null : "Reconnect to internet to download offline data.",
      });
      options?.onProgress?.(next);
      return next;
    }

    const meta = readStoredMeta();
    const manifest = await fetchRemoteManifest();
    const estBibleTotal = manifest?.bible?.sizeBytes || 3_450_000;
    const estSongsTotal = manifest?.songs?.sizeBytes || 2_750_000;

    const needBible = shouldRefreshBundle(
      before.bibleReady,
      meta.bibleVersion,
      manifest?.bible?.version,
      force
    );
    const needSongs = shouldRefreshBundle(
      before.songsReady,
      meta.songsVersion,
      manifest?.songs?.version,
      force
    );

    if (!needBible && !needSongs) {
      const next = emitStatus({
        downloading: false,
        phase: "done",
        progress: 100,
        error: null,
      });
      options?.onProgress?.(next);
      return next;
    }

    let bibleLoaded = needBible ? 0 : estBibleTotal;
    let bibleTotal = estBibleTotal;
    let songsLoaded = needSongs ? 0 : estSongsTotal;
    let songsTotal = estSongsTotal;
    let nextBibleSize = before.bibleSizeBytes;
    let nextSongsSize = before.songsSizeBytes;

    const publishProgress = (phase: "bible" | "songs") => {
      const pct = computeCombinedProgress(bibleLoaded, bibleTotal, songsLoaded, songsTotal);
      const next = emitStatus({
        downloading: true,
        phase,
        progress: pct,
        error: null,
      });
      options?.onProgress?.(next);
    };

    try {
      let nextBibleReady = before.bibleReady;
      let nextSongsReady = before.songsReady;
      const nextMeta: StoredOfflineMeta = { ...meta };

      if (needBible) {
        publishProgress("bible");
        const bytes = await downloadBundleWithProgress(
          OFFLINE_BIBLE_BUNDLE_URL,
          estBibleTotal,
          (loaded, total) => {
            bibleLoaded = loaded;
            bibleTotal = total;
            publishProgress("bible");
          }
        );
        if (!isGzipBytes(bytes) && !isLikelyJsonBytes(bytes)) {
          throw new Error("Downloaded Bible archive is invalid.");
        }
        const headers = new Headers({
          "Content-Type": isGzipBytes(bytes) ? "application/octet-stream" : "application/json",
          "Content-Length": String(bytes.byteLength),
          "X-SBN-Version": manifest?.bible?.version || "",
        });
        await cache.put(OFFLINE_BIBLE_BUNDLE_URL, new Response(bytes.slice(), { headers }));
        bibleIndexMemory = null;
        bibleIndexPromise = null;
        nextBibleReady = true;
        nextBibleSize = bytes.byteLength;
        nextMeta.bibleVersion = manifest?.bible?.version;
        nextMeta.bibleSizeBytes = bytes.byteLength;
        bibleLoaded = bibleTotal;
      }

      if (needSongs) {
        publishProgress("songs");
        const bytes = await downloadBundleWithProgress(
          OFFLINE_SONGS_BUNDLE_URL,
          estSongsTotal,
          (loaded, total) => {
            songsLoaded = loaded;
            songsTotal = total;
            publishProgress("songs");
          }
        );
        if (!isGzipBytes(bytes) && !isLikelyJsonBytes(bytes)) {
          throw new Error("Downloaded Songs archive is invalid.");
        }
        const headers = new Headers({
          "Content-Type": isGzipBytes(bytes) ? "application/octet-stream" : "application/json",
          "Content-Length": String(bytes.byteLength),
          "X-SBN-Version": manifest?.songs?.version || "",
        });
        await cache.put(OFFLINE_SONGS_BUNDLE_URL, new Response(bytes.slice(), { headers }));
        songsIndexMemory = null;
        songsIndexPromise = null;
        nextSongsReady = true;
        nextSongsSize = bytes.byteLength;
        nextMeta.songsVersion = manifest?.songs?.version;
        nextMeta.songsSizeBytes = bytes.byteLength;
        songsLoaded = songsTotal;
      }

      nextMeta.lastSyncedAt = Date.now();
      writeStoredMeta(nextMeta);

      const done = emitStatus({
        bibleReady: nextBibleReady,
        songsReady: nextSongsReady,
        bibleSizeBytes: nextBibleSize,
        songsSizeBytes: nextSongsSize,
        downloading: false,
        phase: "done",
        progress: 100,
        error: null,
        lastSyncedAt: nextMeta.lastSyncedAt,
        version: manifest?.version || nextMeta.bibleVersion || null,
      });
      options?.onProgress?.(done);
      return done;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not complete offline sync.";
      const failed = emitStatus({
        downloading: false,
        phase: "error",
        error: msg,
      });
      options?.onProgress?.(failed);
      return failed;
    } finally {
      downloadInFlight = null;
    }
  })();

  return downloadInFlight;
}

export async function clearOfflineBundles(): Promise<OfflineBundleStatus> {
  bibleIndexMemory = null;
  bibleIndexPromise = null;
  songsIndexMemory = null;
  songsIndexPromise = null;

  if (typeof window !== "undefined") {
    try {
      if ("caches" in window) {
        await caches.delete(OFFLINE_BUNDLES_CACHE_NAME);
      }
      window.localStorage.removeItem(OFFLINE_META_STORAGE_KEY);
    } catch {
      // Ignore cleanup errors
    }
  }

  return emitStatus({
    bibleReady: false,
    songsReady: false,
    bibleSizeBytes: 0,
    songsSizeBytes: 0,
    downloading: false,
    phase: "idle",
    progress: 0,
    error: null,
    lastSyncedAt: null,
    version: null,
  });
}

async function getBibleBundleIndex(): Promise<BibleSearchIndex | null> {
  if (bibleIndexMemory) return bibleIndexMemory;
  if (bibleIndexPromise) return bibleIndexPromise;

  bibleIndexPromise = (async () => {
    const cache = await openOfflineCache();
    if (!cache) return null;
    const match = await cache.match(OFFLINE_BIBLE_BUNDLE_URL);
    if (!match) return null;
    try {
      const bytes = new Uint8Array(await match.arrayBuffer());
      const rows = await decodeBundleBytesToJson<BibleCorpusRow[]>(bytes);
      const index = buildBibleSearchIndex(rows);
      bibleIndexMemory = index;
      return index;
    } catch {
      return null;
    }
  })();

  const result = await bibleIndexPromise;
  if (!result) bibleIndexPromise = null;
  return result;
}

async function getSongsBundleIndex(): Promise<SongsCatalogIndex | null> {
  if (songsIndexMemory) return songsIndexMemory;
  if (songsIndexPromise) return songsIndexPromise;

  songsIndexPromise = (async () => {
    const cache = await openOfflineCache();
    if (!cache) return null;
    const match = await cache.match(OFFLINE_SONGS_BUNDLE_URL);
    if (!match) return null;
    try {
      const bytes = new Uint8Array(await match.arrayBuffer());
      const rawCatalog = await decodeBundleBytesToJson<RawSongsCatalog>(bytes);
      const index = buildSongsIndex(rawCatalog);
      songsIndexMemory = index;
      return index;
    } catch {
      return null;
    }
  })();

  const result = await songsIndexPromise;
  if (!result) songsIndexPromise = null;
  return result;
}

export async function getOfflineBibleChapter(
  translationId: string,
  bookId: string,
  chapter: number
): Promise<VerseEntry[] | null> {
  if (translationId !== "en-web" && translationId !== "ml-irvmal") return null;
  const index = await getBibleBundleIndex();
  if (!index) return null;
  return getChapterVersesFromIndex(index, translationId, bookId, chapter);
}

/**
 * Synchronous chapter lookup when the offline Bible bundle index is already warm in memory.
 * Enables zero-latency, zero-loading-screen chapter turns.
 */
export function getOfflineBibleChapterSync(
  translationId: string,
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  if (translationId !== "en-web" && translationId !== "ml-irvmal") return null;
  if (!bibleIndexMemory) return null;
  return getChapterVersesFromIndex(bibleIndexMemory, translationId, bookId, chapter);
}

export async function searchOfflineBible(options: {
  query: string;
  scope?: BibleSearchScope;
  limit?: number;
}): Promise<BibleVerseSearchResult | null> {
  const index = await getBibleBundleIndex();
  if (!index) return null;
  return searchBibleVerses(index, {
    query: options.query,
    scope: options.scope || "all",
    limit: options.limit || 40,
  });
}

export async function getOfflineSongsCategories(): Promise<{
  totalSongs: number;
  categories: SongCategoryInfo[];
} | null> {
  const index = await getSongsBundleIndex();
  if (!index) return null;
  return {
    totalSongs: index.totalSongs,
    categories: index.categories,
  };
}

export async function searchOfflineSongs(options: {
  category?: string;
  query?: string;
  letter?: string;
  ids?: number[];
  page?: number;
  limit?: number;
}): Promise<SongSearchResult | null> {
  const index = await getSongsBundleIndex();
  if (!index) return null;
  return searchSongsIndex(index, options);
}

export async function getOfflineSongById(id: number): Promise<SongDetail | null> {
  const index = await getSongsBundleIndex();
  if (!index) return null;
  return getSongDetailById(index, id);
}
