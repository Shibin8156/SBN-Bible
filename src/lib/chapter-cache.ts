import type { VerseEntry } from "../types/bible";

export interface CachedChapterEntry {
  verses: VerseEntry[];
  sourceNote: string;
  requiresLicenseOrImport?: boolean;
  cachedAt: number;
}

export const DEFAULT_CHAPTER_CACHE_MAX_ENTRIES = 320;

export function buildChapterCacheKey(
  translationId: string,
  bookId: string,
  chapter: number
): string {
  return `${translationId}:${bookId.toUpperCase()}:${Math.max(1, Math.floor(chapter))}`;
}

/**
 * Bounded LRU-style in-memory cache for Bible chapters so switching back and forth
 * or stepping to prefetched chapters renders synchronously on the same frame.
 */
export class ChapterMemoryCache {
  private readonly maxEntries: number;
  private readonly entries = new Map<string, CachedChapterEntry>();

  constructor(maxEntries = DEFAULT_CHAPTER_CACHE_MAX_ENTRIES) {
    this.maxEntries = Math.max(16, Math.floor(maxEntries));
  }

  get(translationId: string, bookId: string, chapter: number): CachedChapterEntry | null {
    const key = buildChapterCacheKey(translationId, bookId, chapter);
    const hit = this.entries.get(key);
    if (!hit) return null;
    // Refresh recency order for LRU eviction
    this.entries.delete(key);
    this.entries.set(key, hit);
    return hit;
  }

  set(
    translationId: string,
    bookId: string,
    chapter: number,
    entry: Omit<CachedChapterEntry, "cachedAt"> & { cachedAt?: number }
  ): void {
    if (!entry.verses || entry.verses.length === 0) return;
    const key = buildChapterCacheKey(translationId, bookId, chapter);
    if (this.entries.has(key)) {
      this.entries.delete(key);
    }
    this.entries.set(key, {
      verses: entry.verses,
      sourceNote: entry.sourceNote,
      requiresLicenseOrImport: entry.requiresLicenseOrImport,
      cachedAt: entry.cachedAt ?? Date.now(),
    });
    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
  }

  has(translationId: string, bookId: string, chapter: number): boolean {
    return this.entries.has(buildChapterCacheKey(translationId, bookId, chapter));
  }

  get size(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
  }
}

export interface PrefetchChapterTarget {
  bookSlug: string;
  bookId: string;
  chapter: number;
}

/**
 * Computes deduplicated nearby chapters to quietly prefetch around the active chapter
 * so turning pages inside a book (and across book boundaries) never pauses.
 */
export function buildNearbyPrefetchTargets(params: {
  bookSlug: string;
  bookId: string;
  chapter: number;
  chapterCount: number;
  prevTarget?: PrefetchChapterTarget | null;
  nextTarget?: PrefetchChapterTarget | null;
  aheadCount?: number;
}): PrefetchChapterTarget[] {
  const { bookSlug, bookId, chapter, chapterCount, prevTarget, nextTarget, aheadCount = 3 } = params;
  const result: PrefetchChapterTarget[] = [];
  const seen = new Set<string>();

  const currentKey = `${bookId.toUpperCase()}:${chapter}`;
  seen.add(currentKey);

  const pushUnique = (target: PrefetchChapterTarget | null | undefined) => {
    if (!target || target.chapter < 1) return;
    const key = `${target.bookId.toUpperCase()}:${target.chapter}`;
    if (seen.has(key)) return;
    seen.add(key);
    result.push(target);
  };

  // Prioritize immediate next and previous chapters first
  pushUnique(nextTarget);
  pushUnique(prevTarget);

  // Then warm several chapters ahead inside the same book
  for (let step = 2; step <= aheadCount; step++) {
    const ch = chapter + step;
    if (ch <= chapterCount) {
      pushUnique({ bookSlug, bookId, chapter: ch });
    }
  }

  // And one extra chapter behind for instant back-turning
  if (chapter - 2 >= 1) {
    pushUnique({ bookSlug, bookId, chapter: chapter - 2 });
  }

  return result;
}
