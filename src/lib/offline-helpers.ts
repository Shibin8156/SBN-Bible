export interface OfflineBundleEntry {
  url: string;
  sizeBytes: number;
  version: string;
  updatedAt: number;
}

export interface OfflineManifest {
  version: string;
  bible: OfflineBundleEntry;
  songs: OfflineBundleEntry;
}

export interface OfflineBundleStatus {
  bibleReady: boolean;
  songsReady: boolean;
  bibleSizeBytes: number;
  songsSizeBytes: number;
  downloading: boolean;
  phase: "idle" | "bible" | "songs" | "done" | "error";
  progress: number;
  error: string | null;
  lastSyncedAt: number | null;
  version: string | null;
}

export const OFFLINE_BUNDLES_CACHE_NAME = "sbn-offline-bundles-v1";
export const OFFLINE_BIBLE_BUNDLE_URL = "/api/offline/bible-bundle";
export const OFFLINE_SONGS_BUNDLE_URL = "/api/offline/songs-bundle";
export const OFFLINE_MANIFEST_URL = "/api/offline/manifest";
export const OFFLINE_META_STORAGE_KEY = "sbn_offline_bundles_meta_v1";

/**
 * Checks whether the first two bytes match the gzip magic header (0x1f 0x8b).
 */
export function isGzipBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

/**
 * Checks whether a byte buffer looks like plain UTF-8 JSON (after skipping BOM & whitespace).
 */
export function isLikelyJsonBytes(bytes: Uint8Array): boolean {
  let i = 0;
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    i = 3;
  }
  while (i < bytes.length && i < 64) {
    const b = bytes[i];
    if (b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d) {
      i += 1;
      continue;
    }
    return b === 0x7b /* { */ || b === 0x5b /* [ */;
  }
  return false;
}

/**
 * Formats byte counts concisely for storage UI (e.g., "3.3 MB", "420 KB").
 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Computes combined download progress percentage (0..100) across Bible and Songs bundles.
 */
export function computeCombinedProgress(
  bibleLoaded: number,
  bibleTotal: number,
  songsLoaded: number,
  songsTotal: number
): number {
  const safeBibleTotal = Math.max(0, bibleTotal);
  const safeSongsTotal = Math.max(0, songsTotal);
  const grandTotal = safeBibleTotal + safeSongsTotal;
  if (grandTotal <= 0) return 0;
  const loaded =
    Math.min(Math.max(0, bibleLoaded), safeBibleTotal) +
    Math.min(Math.max(0, songsLoaded), safeSongsTotal);
  return Math.max(0, Math.min(100, Math.round((loaded / grandTotal) * 100)));
}

/**
 * Builds a deterministic manifest version string from file stats so clients only
 * re-download bundles when the underlying data file changes.
 */
export function buildBundleVersion(sizeBytes: number, mtimeMs: number): string {
  const safeSize = Math.max(0, Math.floor(sizeBytes));
  const safeTime = Math.max(0, Math.floor(mtimeMs));
  return `${safeSize}-${safeTime}`;
}

/**
 * Determines whether a stored bundle needs refreshing against a remote manifest version.
 */
export function shouldRefreshBundle(
  isCached: boolean,
  cachedVersion: string | undefined,
  remoteVersion: string | undefined,
  force = false
): boolean {
  if (force) return true;
  if (!isCached) return true;
  if (remoteVersion && cachedVersion && cachedVersion !== remoteVersion) return true;
  return false;
}

/**
 * Decides whether a translation ID is fully contained in the offline Bible corpus bundle.
 */
export function isCoreOfflineTranslation(translationId: string): boolean {
  return translationId === "en-web" || translationId === "ml-irvmal";
}

/**
 * Computes a concise user-facing offline readiness label.
 */
export function getOfflineStatusSummary(
  status: Pick<OfflineBundleStatus, "bibleReady" | "songsReady" | "downloading" | "progress">,
  locale: "en" | "ml"
): string {
  if (status.downloading) {
    return locale === "ml"
      ? `ഓഫ്‌ലൈൻ ഡാറ്റ ഡൗൺലോഡ് ചെയ്യുന്നു (${status.progress}%)`
      : `Syncing Bible & Songs for offline (${status.progress}%)`;
  }
  if (status.bibleReady && status.songsReady) {
    return locale === "ml"
      ? "ഓഫ്‌ലൈൻ മോഡ് — ബൈബിളും ഗാനങ്ങളും ലഭ്യമാണ്"
      : "Offline Mode — Full Bible & Songs ready";
  }
  if (status.bibleReady) {
    return locale === "ml"
      ? "ഓഫ്‌ലൈൻ മോഡ് — സമ്പൂർണ്ണ ബൈബിൾ ലഭ്യമാണ്"
      : "Offline Mode — Full Bible ready";
  }
  if (status.songsReady) {
    return locale === "ml"
      ? "ഓഫ്‌ലൈൻ മോഡ് — ഗാനങ്ങളും കാഷ് ചെയ്ത അധ്യായങ്ങളും ലഭ്യമാണ്"
      : "Offline Mode — Songs & cached chapters ready";
  }
  return locale === "ml"
    ? "ഓഫ്‌ലൈൻ മോഡ് — കാഷ് ചെയ്ത തിരുവചനം ലഭ്യമാണ്"
    : "Offline Mode — Reading cached scripture";
}
