import Dexie, { type Table } from "dexie";
import type { StudyResult, VerseEntry } from "../types/bible";
import type { PatternCategoryId, PatternStudy } from "../types/patterns";

export interface CachedChapterRecord {
  id: string; // `${translationId}:${bookId}:${chapter}`
  translationId: string;
  bookId: string;
  chapter: number;
  verses: VerseEntry[];
  cachedAt: number;
}

export interface BookmarkRecord {
  verseKey: string;
  translationId: string;
  bookSlug: string;
  chapter: number;
  verse: number;
  label: string;
  previewText: string;
  createdAt: number;
}

export interface HighlightRecord {
  verseKey: string;
  color: "amber" | "sage" | "sky" | "rose";
  label: string;
  previewText: string;
  updatedAt: number;
}

export interface NoteRecord {
  id?: number;
  targetType: "verse" | "chapter" | "character" | "place" | "topic" | "study";
  targetId: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface SavedStudyRecord {
  id?: number;
  title: string;
  passageOrTopic: string;
  study: StudyResult;
  createdAt: number;
}

export interface SavedPatternRecord {
  id?: number;
  slug: string;
  title: string;
  categoryId: PatternCategoryId;
  queryPrompt?: string;
  patternStudy: PatternStudy;
  createdAt: number;
}

export interface PrayerEntryRecord {
  id?: number;
  category: string;
  relatedVerseKey?: string;
  entryText: string;
  answered: boolean;
  createdAt: number;
}

export interface ReadingPlanProgressRecord {
  planId: string;
  completedDays: number[];
  startedAt: number;
  updatedAt: number;
}

export interface ReadingPositionRecord {
  id: "last_position";
  bookSlug: string;
  bookId: string;
  chapter: number;
  verse?: number;
  translationId: string;
  compareTranslationId: string | null;
  updatedAt: number;
}

class BibleExplorerDexie extends Dexie {
  cachedChapters!: Table<CachedChapterRecord, string>;
  bookmarks!: Table<BookmarkRecord, string>;
  highlights!: Table<HighlightRecord, string>;
  notes!: Table<NoteRecord, number>;
  savedStudies!: Table<SavedStudyRecord, number>;
  savedPatterns!: Table<SavedPatternRecord, number>;
  prayers!: Table<PrayerEntryRecord, number>;
  planProgress!: Table<ReadingPlanProgressRecord, string>;
  readingPosition!: Table<ReadingPositionRecord, string>;

  constructor() {
    super("bible_explorer_db_v1");
    this.version(1).stores({
      cachedChapters: "id, translationId, bookId, cachedAt",
      bookmarks: "verseKey, createdAt",
      highlights: "verseKey, color, updatedAt",
      notes: "++id, targetType, targetId, updatedAt",
      savedStudies: "++id, passageOrTopic, createdAt",
      prayers: "++id, category, createdAt",
      planProgress: "planId, updatedAt",
      readingPosition: "id",
    });
    this.version(2).stores({
      cachedChapters: "id, translationId, bookId, cachedAt",
      bookmarks: "verseKey, createdAt",
      highlights: "verseKey, color, updatedAt",
      notes: "++id, targetType, targetId, updatedAt",
      savedStudies: "++id, passageOrTopic, createdAt",
      savedPatterns: "++id, slug, categoryId, createdAt",
      prayers: "++id, category, createdAt",
      planProgress: "planId, updatedAt",
      readingPosition: "id",
    });
  }
}

export const offlineDb = new BibleExplorerDexie();
