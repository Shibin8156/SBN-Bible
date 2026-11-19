import { registerSW } from "virtual:pwa-register";
import type { CanonBook, VerseEntry } from "../types/bible";
import { offlineDb } from "./offline-db";

export const SCRIPTURE_CACHE_NAME = "sbn-scripture-chapters-v1";
const STARTER_WARM_KEY = "sbn_starter_scripture_warmed_v1";

/**
 * Foundational chapters pre-cached quietly on first online visit so users can
 * immediately read key Old & New Testament passages offline via Workbox + IndexedDB.
 */
export const STARTER_CHAPTERS: Array<{ bookSlug: string; bookId: string; chapter: number }> = [
  { bookSlug: "john", bookId: "JHN", chapter: 1 },
  { bookSlug: "john", bookId: "JHN", chapter: 3 },
  { bookSlug: "john", bookId: "JHN", chapter: 4 },
  { bookSlug: "john", bookId: "JHN", chapter: 14 },
  { bookSlug: "john", bookId: "JHN", chapter: 15 },
  { bookSlug: "john", bookId: "JHN", chapter: 20 },
  { bookSlug: "genesis", bookId: "GEN", chapter: 1 },
  { bookSlug: "genesis", bookId: "GEN", chapter: 3 },
  { bookSlug: "genesis", bookId: "GEN", chapter: 12 },
  { bookSlug: "exodus", bookId: "EXO", chapter: 20 },
  { bookSlug: "psalms", bookId: "PSA", chapter: 1 },
  { bookSlug: "psalms", bookId: "PSA", chapter: 23 },
  { bookSlug: "psalms", bookId: "PSA", chapter: 91 },
  { bookSlug: "psalms", bookId: "PSA", chapter: 121 },
  { bookSlug: "proverbs", bookId: "PRO", chapter: 3 },
  { bookSlug: "isaiah", bookId: "ISA", chapter: 40 },
  { bookSlug: "isaiah", bookId: "ISA", chapter: 53 },
  { bookSlug: "matthew", bookId: "MAT", chapter: 5 },
  { bookSlug: "matthew", bookId: "MAT", chapter: 6 },
  { bookSlug: "matthew", bookId: "MAT", chapter: 28 },
  { bookSlug: "luke", bookId: "LUK", chapter: 2 },
  { bookSlug: "acts", bookId: "ACT", chapter: 2 },
  { bookSlug: "romans", bookId: "ROM", chapter: 8 },
  { bookSlug: "romans", bookId: "ROM", chapter: 12 },
  { bookSlug: "1-corinthians", bookId: "1CO", chapter: 13 },
  { bookSlug: "ephesians", bookId: "EPH", chapter: 2 },
  { bookSlug: "philippians", bookId: "PHP", chapter: 4 },
  { bookSlug: "hebrews", bookId: "HEB", chapter: 11 },
  { bookSlug: "revelation", bookId: "REV", chapter: 21 },
];

let swInitialized = false;

async function fetchAndStoreChapter(
  bookSlug: string,
  bookId: string,
  chapter: number,
  versions: string[]
): Promise<boolean> {
  const queryVersions = versions.join(",");
  const url = `/api/bible/chapter?book=${encodeURIComponent(bookSlug)}&chapter=${chapter}&versions=${queryVersions}`;

  try {
    const resp = await fetch(url);
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      translations?: Record<string, { verses?: VerseEntry[] }>;
    };
    if (!data.translations) return false;

    for (const tId of versions) {
      const verses = data.translations[tId]?.verses;
      if (Array.isArray(verses) && verses.length > 0) {
        await offlineDb.cachedChapters.put({
          id: `${tId}:${bookId}:${chapter}`,
          translationId: tId,
          bookId,
          chapter,
          verses,
          cachedAt: Date.now(),
        });
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Pre-warms starter chapters in both English (WEB) and Malayalam (IRVMAL) so
 * Workbox's runtime cache and IndexedDB both hold core scripture after the first visit.
 */
export async function prewarmStarterScripture(force = false): Promise<number> {
  if (typeof window === "undefined" || !navigator.onLine) return 0;
  try {
    if (!force && window.localStorage.getItem(STARTER_WARM_KEY) === "1") {
      return 0;
    }
  } catch {
    // Ignore storage access errors
  }

  let cachedCount = 0;
  const batchSize = 3;
  const defaultVersions = ["en-web", "ml-irvmal"];

  for (let i = 0; i < STARTER_CHAPTERS.length; i += batchSize) {
    if (!navigator.onLine) break;
    const slice = STARTER_CHAPTERS.slice(i, i + batchSize);
    const results = await Promise.all(
      slice.map(async (item) => {
        const existingEn = await offlineDb.cachedChapters.get(`en-web:${item.bookId}:${item.chapter}`);
        const existingMl = await offlineDb.cachedChapters.get(`ml-irvmal:${item.bookId}:${item.chapter}`);
        if (!force && existingEn && existingMl) {
          // Still touch single-version & paired endpoints lightly if SW cache is fresh
          return true;
        }
        return fetchAndStoreChapter(item.bookSlug, item.bookId, item.chapter, defaultVersions);
      })
    );
    cachedCount += results.filter(Boolean).length;
    await new Promise((r) => setTimeout(r, 120));
  }

  if (cachedCount > 0) {
    try {
      window.localStorage.setItem(STARTER_WARM_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new CustomEvent("sbn-scripture-cache-updated"));
  }
  return cachedCount;
}

/**
 * Downloads and caches every chapter of a selected Bible book through the Workbox-intercepted
 * `/api/bible/chapter` endpoint plus IndexedDB so the entire book works completely offline.
 */
export async function cacheBookOffline(
  book: CanonBook,
  versions: string[],
  onProgress?: (completed: number, total: number) => void
): Promise<{ completed: number; total: number }> {
  const total = book.chapterCount;
  let completed = 0;
  const batchSize = 3;

  for (let start = 1; start <= total; start += batchSize) {
    if (typeof navigator !== "undefined" && !navigator.onLine) break;
    const chapters: number[] = [];
    for (let c = start; c < start + batchSize && c <= total; c++) {
      chapters.push(c);
    }

    await Promise.all(
      chapters.map(async (ch) => {
        const ok = await fetchAndStoreChapter(book.slug, book.id, ch, versions);
        if (ok) completed += 1;
        onProgress?.(completed, total);
      })
    );
  }

  window.dispatchEvent(new CustomEvent("sbn-scripture-cache-updated"));
  return { completed, total };
}

export async function getOfflineScriptureStats(): Promise<{
  indexedDbChapters: number;
  workboxCachedUrls: number;
}> {
  let indexedDbChapters = 0;
  let workboxCachedUrls = 0;

  try {
    indexedDbChapters = await offlineDb.cachedChapters.count();
  } catch {
    indexedDbChapters = 0;
  }

  try {
    if ("caches" in window) {
      const cache = await caches.open(SCRIPTURE_CACHE_NAME);
      const keys = await cache.keys();
      workboxCachedUrls = keys.length;
    }
  } catch {
    workboxCachedUrls = 0;
  }

  return { indexedDbChapters, workboxCachedUrls };
}

/**
 * Registers the Workbox service worker via `virtual:pwa-register` and triggers
 * background scripture caching after registration on first visit.
 */
export function initScriptureServiceWorker(): void {
  if (swInitialized || typeof window === "undefined") return;
  swInitialized = true;

  registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(new CustomEvent("sbn-pwa-offline-ready"));
      // Warm starter scripture passages once offline shell is ready
      setTimeout(() => {
        void prewarmStarterScripture(false);
      }, 1500);
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        setTimeout(() => {
          void prewarmStarterScripture(false);
        }, 2500);
      }
    },
    onRegisterError() {
      // Fall back gracefully to IndexedDB offline storage if SW cannot register in restricted contexts
    },
  });
}
