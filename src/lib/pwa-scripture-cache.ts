import type { CanonBook, VerseEntry } from "../types/bible";
import { offlineDb } from "./offline-db";
import { downloadAllOfflineBundles } from "./offline-bundle-store";
import {
  canTriggerAutoUpdateReload,
  isAppShellCacheName,
  isServerBuildNewer,
  shouldAllowAutoReload,
  type AppVersionPayload,
} from "./pwa-update-helpers";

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

let onlineSyncBound = false;

function scheduleOfflinePackSync(): void {
  if (typeof window === "undefined" || !navigator.onLine) return;
  if (!onlineSyncBound) {
    onlineSyncBound = true;
    window.addEventListener("online", () => {
      void downloadAllOfflineBundles({ skipIfSaveData: true });
    });
  }
  const startSync = () => {
    void downloadAllOfflineBundles({ skipIfSaveData: true });
  };
  setTimeout(() => {
    if ("requestIdleCallback" in window && typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(startSync, { timeout: 4000 });
    } else {
      startSync();
    }
  }, 8000);
}

const DEV_SW_CLEANUP_RELOAD_KEY = "sbn_dev_sw_cleanup_reloaded";
const PROD_SW_RELOAD_AT_KEY = "sbn_prod_sw_reload_at_v1";
const PROD_UPDATE_INTERVAL_MS = 60 * 1000;
const DEV_UPDATE_INTERVAL_MS = 12 * 1000;

let activeSwRegistration: ServiceWorkerRegistration | null = null;
let reloadInFlight = false;
let checkUpdateInFlight: Promise<AppUpdateCheckResult> | null = null;
let baselineBuildRevision: string | null = null;
let hasActiveSwController = false;

export interface AppUpdateCheckResult {
  status: "updated" | "up-to-date" | "offline";
}

function getCurrentClientEntryScript(): string | null {
  if (typeof document === "undefined") return null;
  const scriptEl = document.querySelector('script[type="module"][src]');
  const src = scriptEl?.getAttribute("src") ?? null;
  if (!src) return null;
  try {
    return new URL(src, window.location.origin).pathname;
  } catch {
    return src;
  }
}

async function clearAppShellCachesOnly(): Promise<void> {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(isAppShellCacheName).map((key) => caches.delete(key)));
  } catch {
    // Ignore cache storage restrictions
  }
}

function isEmbeddedPreviewIframe(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function triggerSingleSafeReload(forceBypassLoopGuard = false): boolean {
  if (typeof window === "undefined" || reloadInFlight) return false;
  if (
    !shouldAllowAutoReload({
      isDev: Boolean(import.meta.env.DEV),
      isEmbeddedIframe: isEmbeddedPreviewIframe(),
      manual: forceBypassLoopGuard,
    })
  ) {
    return false;
  }
  if (!forceBypassLoopGuard) {
    try {
      const raw = window.sessionStorage.getItem(PROD_SW_RELOAD_AT_KEY);
      const lastTs = raw ? Number(raw) : null;
      if (!canTriggerAutoUpdateReload(lastTs, Date.now())) {
        return false;
      }
      window.sessionStorage.setItem(PROD_SW_RELOAD_AT_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors
    }
  }
  reloadInFlight = true;
  window.dispatchEvent(new CustomEvent("sbn-app-updating"));
  window.setTimeout(() => {
    window.location.reload();
  }, 150);
  return true;
}

export async function forceRefreshAppShell(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await clearAppShellCachesOnly();
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.update().catch(() => undefined)));
    }
  } catch {
    // Ignore service worker update restrictions
  }
  triggerSingleSafeReload(true);
}

export async function checkForAppUpdate(options?: { manual?: boolean }): Promise<AppUpdateCheckResult> {
  if (typeof window === "undefined") return { status: "up-to-date" };
  if (!navigator.onLine) return { status: "offline" };
  if (checkUpdateInFlight) return checkUpdateInFlight;

  const task = (async (): Promise<AppUpdateCheckResult> => {
    const manual = Boolean(options?.manual);
    let foundNewVersion = false;

    if ("serviceWorker" in navigator) {
      try {
        const reg =
          activeSwRegistration ||
          (await navigator.serviceWorker.getRegistration("/")) ||
          (await navigator.serviceWorker.register("/sw.js", {
            scope: "/",
            updateViaCache: "none",
          }));
        activeSwRegistration = reg;

        await reg.update();

        if (reg.waiting) {
          foundNewVersion = true;
          reg.waiting.postMessage({ type: "SKIP_WAITING" });
        } else if (reg.installing && hasActiveSwController) {
          foundNewVersion = true;
        }
      } catch {
        // Continue to server version check
      }
    }

    try {
      const resp = await fetch(`/api/app-version?_=${Date.now()}`, { cache: "no-store" });
      if (resp.ok) {
        const payload = (await resp.json()) as AppVersionPayload;
        const clientEntryScript = getCurrentClientEntryScript();
        const latestRevision = payload.buildRevision ?? payload.swRevision ?? payload.entryScript ?? null;

        if (!baselineBuildRevision && latestRevision) {
          baselineBuildRevision = latestRevision;
        }

        const prodMismatch = isServerBuildNewer({
          clientEntryScript,
          serverEntryScript: payload.entryScript,
          mode: payload.mode,
        });
        const revisionChanged =
          baselineBuildRevision !== null &&
          latestRevision !== null &&
          baselineBuildRevision !== latestRevision;

        if (prodMismatch || revisionChanged) {
          foundNewVersion = true;
          baselineBuildRevision = latestRevision;
          await clearAppShellCachesOnly();
          if ("serviceWorker" in navigator && !import.meta.env.DEV) {
            const regs = await navigator.serviceWorker.getRegistrations();
            await Promise.all(regs.map((reg) => reg.update().catch(() => undefined)));
          }
          triggerSingleSafeReload(manual);
          return { status: "updated" };
        }
      }
    } catch {
      // Offline or transient error
    }

    if (foundNewVersion) {
      await clearAppShellCachesOnly();
      triggerSingleSafeReload(manual);
      return { status: "updated" };
    }

    if (manual) {
      await clearAppShellCachesOnly();
      triggerSingleSafeReload(true);
      return { status: "updated" };
    }

    return { status: "up-to-date" };
  })().finally(() => {
    checkUpdateInFlight = null;
  });

  checkUpdateInFlight = task;
  return task;
}

/**
 * Registers the PWA Service Worker in both development and production (`updateViaCache: "none"`),
 * checks `/api/app-version` on boot, resume/focus/online, and periodic intervals, and
 * automatically refreshes installed PWAs whenever app code or bundles update.
 */
export function initScriptureServiceWorker(): void {
  if (swInitialized || typeof window === "undefined") return;
  swInitialized = true;

  try {
    window.sessionStorage.removeItem(DEV_SW_CLEANUP_RELOAD_KEY);
  } catch {
    // Ignore storage access errors
  }

  if (import.meta.env.DEV) {
    // In development/preview, unregister any stale service workers and clear app-shell caches
    // so live edits and server restarts never trap the preview iframe in stale assets or reload loops.
    void clearAppShellCachesOnly();
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((reg) => reg.unregister().catch(() => false))))
        .catch(() => undefined);
    }
    scheduleOfflinePackSync();
    return;
  }

  if ("serviceWorker" in navigator) {
    hasActiveSwController = Boolean(navigator.serviceWorker.controller);

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hasActiveSwController) {
        hasActiveSwController = true;
        return;
      }
      triggerSingleSafeReload(false);
    });

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        activeSwRegistration = registration;

        if (registration.waiting) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            if (installing.state === "installed") {
              if (navigator.serviceWorker.controller) {
                installing.postMessage({ type: "SKIP_WAITING" });
                triggerSingleSafeReload(false);
              } else {
                window.dispatchEvent(new CustomEvent("sbn-pwa-offline-ready"));
              }
            }
          });
        });

        window.dispatchEvent(new CustomEvent("sbn-pwa-offline-ready"));
        void checkForAppUpdate();
      })
      .catch(() => {
        // Still allow offline bundle caching via Cache Storage / IndexedDB in restricted contexts
      })
      .finally(() => {
        scheduleOfflinePackSync();
      });
  } else {
    void checkForAppUpdate();
    scheduleOfflinePackSync();
  }

  if (!isEmbeddedPreviewIframe()) {
    const onResume = () => {
      if (document.visibilityState !== "hidden" && navigator.onLine) {
        void checkForAppUpdate();
      }
    };
    window.addEventListener("visibilitychange", onResume);
    window.addEventListener("focus", onResume);
    window.addEventListener("pageshow", onResume);
    window.addEventListener("online", onResume);
    window.setInterval(() => {
      if (document.visibilityState !== "hidden" && navigator.onLine) {
        void checkForAppUpdate();
      }
    }, import.meta.env.DEV ? DEV_UPDATE_INTERVAL_MS : PROD_UPDATE_INTERVAL_MS);
  }

  scheduleOfflinePackSync();
}
