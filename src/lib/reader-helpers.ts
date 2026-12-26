import type { CanonBook, VerseEntry } from "../types/bible.ts";

export const RECENT_PASSAGES_STORAGE_KEY = "sbn_reader_recents_v1";
export const LAST_READING_STATE_STORAGE_KEY = "sbn_last_reading_state_v1";
export const MAX_RECENT_PASSAGES = 10;

export const DEFAULT_READING_BOOK_SLUG = "john";
export const DEFAULT_READING_BOOK_ID = "JHN";
export const DEFAULT_READING_CHAPTER = 4;
export const DEFAULT_PRIMARY_TRANSLATION_ID = "ml-irvmal";

export interface LastReadingState {
  bookSlug: string;
  bookId: string;
  chapter: number;
  verse: number;
  primaryId: string;
  compareId: string | null;
  updatedAt: number;
}

export const AUDIO_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
export const SLEEP_TIMER_OPTIONS = [0, 5, 10, 15, 30, 60, 120] as const;

export interface RecentPassageEntry {
  bookId: string;
  bookSlug: string;
  chapter: number;
  verse: number;
  translationId: string;
  translationCode: string;
  labelEn: string;
  labelMl: string;
  visitedAt: number;
}

export interface ChapterTarget {
  book: CanonBook;
  chapter: number;
}

export interface SpeechTimelineEstimate {
  elapsedSeconds: number;
  totalSeconds: number;
  progress: number;
  currentIndex: number;
}

export interface SwipeGestureResult {
  direction: -1 | 1 | 0;
}

export function getAdjacentChapter(
  books: ReadonlyArray<CanonBook>,
  currentBookSlug: string,
  currentChapter: number,
  direction: -1 | 1
): ChapterTarget | null {
  if (books.length === 0) return null;
  const idx = books.findIndex(
    (b) => b.slug.toLowerCase() === currentBookSlug.trim().toLowerCase()
  );
  if (idx < 0) return null;

  const currentBook = books[idx];
  const safeChapter = Math.max(1, Math.min(currentBook.chapterCount, Math.floor(currentChapter)));

  if (direction === 1) {
    if (safeChapter < currentBook.chapterCount) {
      return { book: currentBook, chapter: safeChapter + 1 };
    }
    if (idx + 1 < books.length) {
      return { book: books[idx + 1], chapter: 1 };
    }
    return null;
  }

  if (safeChapter > 1) {
    return { book: currentBook, chapter: safeChapter - 1 };
  }
  if (idx > 0) {
    const prevBook = books[idx - 1];
    return { book: prevBook, chapter: prevBook.chapterCount };
  }
  return null;
}

function getStorage(customStorage?: Pick<Storage, "getItem" | "setItem">): Pick<Storage, "getItem" | "setItem"> | null {
  if (customStorage) return customStorage;
  if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
  return null;
}

export function loadRecentPassages(
  customStorage?: Pick<Storage, "getItem" | "setItem">
): RecentPassageEntry[] {
  const storage = getStorage(customStorage);
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_PASSAGES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentPassageEntry =>
          Boolean(item) &&
          typeof item.bookId === "string" &&
          typeof item.bookSlug === "string" &&
          typeof item.chapter === "number" &&
          typeof item.verse === "number" &&
          typeof item.translationId === "string"
      )
      .slice(0, MAX_RECENT_PASSAGES);
  } catch {
    return [];
  }
}

export function recordRecentPassage(
  entry: Omit<RecentPassageEntry, "visitedAt"> & { visitedAt?: number },
  customStorage?: Pick<Storage, "getItem" | "setItem">
): RecentPassageEntry[] {
  const existing = loadRecentPassages(customStorage);
  const nextItem: RecentPassageEntry = {
    ...entry,
    chapter: Math.max(1, Math.floor(entry.chapter)),
    verse: Math.max(1, Math.floor(entry.verse)),
    visitedAt: entry.visitedAt ?? Date.now(),
  };

  const dedupKey = `${nextItem.bookId}:${nextItem.chapter}:${nextItem.translationId}`;
  const filtered = existing.filter(
    (item) => `${item.bookId}:${item.chapter}:${item.translationId}` !== dedupKey
  );
  const updated = [nextItem, ...filtered].slice(0, MAX_RECENT_PASSAGES);

  const storage = getStorage(customStorage);
  if (storage) {
    try {
      storage.setItem(RECENT_PASSAGES_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore quota errors
    }
  }
  return updated;
}

export function normalizeLastReadingState(
  raw: Partial<LastReadingState> & {
    translationId?: string;
    compareTranslationId?: string | null;
  },
  books: ReadonlyArray<CanonBook>,
  validTranslationIds: ReadonlySet<string> | ReadonlyArray<string>,
  fallbackTranslationId = DEFAULT_PRIMARY_TRANSLATION_ID
): LastReadingState | null {
  if (!raw || books.length === 0) return null;
  const validIds =
    validTranslationIds instanceof Set ? validTranslationIds : new Set(validTranslationIds);

  const requestedSlug = typeof raw.bookSlug === "string" ? raw.bookSlug.trim().toLowerCase() : "";
  const requestedId = typeof raw.bookId === "string" ? raw.bookId.trim().toUpperCase() : "";
  const matchedBook =
    books.find((b) => b.slug.toLowerCase() === requestedSlug) ||
    books.find((b) => b.id.toUpperCase() === requestedId) ||
    books.find((b) => b.slug === DEFAULT_READING_BOOK_SLUG) ||
    books[0];

  const rawChapter = typeof raw.chapter === "number" && Number.isFinite(raw.chapter) ? Math.floor(raw.chapter) : 1;
  const chapter = Math.max(1, Math.min(matchedBook.chapterCount, rawChapter));

  const rawVerse = typeof raw.verse === "number" && Number.isFinite(raw.verse) ? Math.floor(raw.verse) : 1;
  const verse = Math.max(1, Math.min(200, rawVerse));

  const rawPrimary =
    typeof raw.primaryId === "string"
      ? raw.primaryId
      : typeof raw.translationId === "string"
        ? raw.translationId
        : "";
  const safeFallback = validIds.has(fallbackTranslationId)
    ? fallbackTranslationId
    : [...validIds][0] || DEFAULT_PRIMARY_TRANSLATION_ID;
  const primaryId = validIds.has(rawPrimary) ? rawPrimary : safeFallback;

  const rawCompare =
    typeof raw.compareId === "string"
      ? raw.compareId
      : typeof raw.compareTranslationId === "string"
        ? raw.compareTranslationId
        : null;
  const compareId =
    rawCompare && rawCompare !== primaryId && validIds.has(rawCompare) ? rawCompare : null;

  const updatedAt =
    typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) && raw.updatedAt > 0
      ? raw.updatedAt
      : Date.now();

  return {
    bookSlug: matchedBook.slug,
    bookId: matchedBook.id,
    chapter,
    verse,
    primaryId,
    compareId,
    updatedAt,
  };
}

export function loadLastReadingState(
  books: ReadonlyArray<CanonBook>,
  validTranslationIds: ReadonlySet<string> | ReadonlyArray<string>,
  customStorage?: Pick<Storage, "getItem" | "setItem">
): LastReadingState | null {
  const storage = getStorage(customStorage);
  if (!storage) return null;
  try {
    const raw = storage.getItem(LAST_READING_STATE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LastReadingState>;
      if (parsed && typeof parsed === "object") {
        const normalized = normalizeLastReadingState(parsed, books, validTranslationIds);
        if (normalized) return normalized;
      }
    }
  } catch {
    // Fall through to recents migration
  }

  // Seamless one-time migration from existing recent passages list
  const recents = loadRecentPassages(storage);
  if (recents.length > 0) {
    const latest = recents[0];
    return normalizeLastReadingState(
      {
        bookSlug: latest.bookSlug,
        bookId: latest.bookId,
        chapter: latest.chapter,
        verse: latest.verse,
        primaryId: latest.translationId,
        compareId: null,
        updatedAt: latest.visitedAt,
      },
      books,
      validTranslationIds
    );
  }
  return null;
}

export function saveLastReadingState(
  state: Partial<LastReadingState> & {
    bookSlug: string;
    chapter: number;
    primaryId: string;
  },
  books: ReadonlyArray<CanonBook>,
  validTranslationIds: ReadonlySet<string> | ReadonlyArray<string>,
  customStorage?: Pick<Storage, "getItem" | "setItem">
): LastReadingState | null {
  const normalized = normalizeLastReadingState(state, books, validTranslationIds);
  if (!normalized) return null;
  const storage = getStorage(customStorage);
  if (storage) {
    try {
      storage.setItem(LAST_READING_STATE_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors in private/restricted storage contexts
    }
  }
  return normalized;
}

export function formatResumeReadingLabel(params: {
  bookName: string;
  chapter: number;
  verse?: number;
  primaryCode?: string | null;
  compareCode?: string | null;
  prefix: string;
}): string {
  const { bookName, chapter, verse, primaryCode, compareCode, prefix } = params;
  const verseSuffix = verse && verse > 1 ? `:${verse}` : "";
  const versionPart = primaryCode
    ? compareCode && compareCode !== primaryCode
      ? ` · ${primaryCode} + ${compareCode}`
      : ` · ${primaryCode}`
    : "";
  return `${prefix}: ${bookName} ${chapter}${verseSuffix}${versionPart}`;
}

function estimateVerseDurationSeconds(
  text: string,
  rate: number,
  isMalayalam: boolean
): number {
  const safeRate = Math.max(0.5, Math.min(2.5, Number.isFinite(rate) ? rate : 1));
  const cleaned = text.trim();
  if (!cleaned) return 1;
  const words = cleaned.split(/\s+/).filter(Boolean).length;
  // Malayalam agglutinative words carry ~1.35x syllables of average English words
  const baseWordsPerSecond = isMalayalam ? 1.85 : 2.55;
  return Math.max(1.4, words / (baseWordsPerSecond * safeRate));
}

export function estimateSpeechTimeline(
  verses: ReadonlyArray<Pick<VerseEntry, "verse" | "text">>,
  currentVerse: number | null,
  rate: number,
  isMalayalam = false
): SpeechTimelineEstimate {
  if (verses.length === 0) {
    return { elapsedSeconds: 0, totalSeconds: 0, progress: 0, currentIndex: 0 };
  }

  const durations = verses.map((v) => estimateVerseDurationSeconds(v.text, rate, isMalayalam));
  const totalSeconds = durations.reduce((sum, d) => sum + d, 0);

  let currentIndex = 0;
  if (currentVerse !== null) {
    const found = verses.findIndex((v) => v.verse === currentVerse);
    if (found >= 0) currentIndex = found;
  }

  const elapsedSeconds =
    currentVerse === null
      ? 0
      : durations.slice(0, currentIndex).reduce((sum, d) => sum + d, 0);

  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, elapsedSeconds / totalSeconds)) : 0;

  return {
    elapsedSeconds,
    totalSeconds,
    progress,
    currentIndex,
  };
}

export function resolveSeekVerseIndex(
  verses: ReadonlyArray<Pick<VerseEntry, "verse" | "text">>,
  ratio: number,
  rate = 1,
  isMalayalam = false
): number {
  if (verses.length === 0) return 0;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  if (clamped <= 0) return 0;
  if (clamped >= 1) return verses.length - 1;

  const durations = verses.map((v) => estimateVerseDurationSeconds(v.text, rate, isMalayalam));
  const total = durations.reduce((sum, d) => sum + d, 0);
  const target = clamped * total;

  let acc = 0;
  for (let i = 0; i < durations.length; i++) {
    acc += durations[i];
    if (target <= acc) return i;
  }
  return verses.length - 1;
}

export function formatAudioClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatSleepTimerLabel(minutes: number, locale: "en" | "ml"): string {
  if (minutes <= 0) return locale === "ml" ? "ടൈമർ ഓഫ്" : "Timer Off";
  if (minutes < 60) {
    return locale === "ml" ? `${minutes} മിനിറ്റ്` : `${minutes} Minutes`;
  }
  const hrs = minutes / 60;
  if (locale === "ml") {
    return `${hrs} മണിക്കൂർ`;
  }
  return hrs === 1 ? "1 Hour" : `${hrs} Hours`;
}

export function detectChapterSwipeDirection(
  deltaX: number,
  deltaY: number,
  minDistance = 68
): SwipeGestureResult["direction"] {
  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);
  if (absX < minDistance) return 0;
  if (absX < absY * 1.6) return 0;
  // Swipe left (negative deltaX) advances to next chapter (+1)
  return deltaX < 0 ? 1 : -1;
}

export function shouldUseNativeBookNames(locale: "en" | "ml", primaryTranslationId: string): boolean {
  return locale === "ml" || primaryTranslationId.startsWith("ml-");
}

export const MOBILE_VIEWPORT_MAX_WIDTH = 767;

export function isMobileViewportWidth(width: number): boolean {
  return Number.isFinite(width) && width <= MOBILE_VIEWPORT_MAX_WIDTH;
}

export interface MobileEntityDetailState {
  open: boolean;
  activeIndex: number;
}

export function nextMobileEntityDetailState(
  current: MobileEntityDetailState,
  tappedIndex: number
): MobileEntityDetailState {
  const safeIndex = Math.max(0, Math.floor(tappedIndex));
  if (current.open && current.activeIndex === safeIndex) {
    return { open: false, activeIndex: safeIndex };
  }
  return { open: true, activeIndex: safeIndex };
}
