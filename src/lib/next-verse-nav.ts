import { CANON_66 } from "../data/canon.ts";
import type { CanonBook, VerseEntry } from "../types/bible.ts";

export interface ActiveScriptureRef {
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
}

export interface NextBibleVersePayload {
  sourceKey: string;
  bookSlug: string;
  chapter: number;
  verse: number;
  referenceEn: string;
  referenceMl: string;
  primaryText: string;
  secondaryText: string;
  slidePrimary: string;
  slideSecondary: string;
  isNextChapter: boolean;
}

export function buildScriptureSourceKey(ref: ActiveScriptureRef): string {
  const afterVerse =
    typeof ref.endVerse === "number" && ref.endVerse > ref.verse ? ref.endVerse : ref.verse;
  return `${ref.bookSlug}:${ref.chapter}:${afterVerse}`;
}

export function getNextChapterInBook(
  bookSlug: string,
  chapter: number,
  canon: CanonBook[] = CANON_66
): number | null {
  const book = canon.find((b) => b.slug === bookSlug);
  if (!book) return null;
  return chapter + 1 <= book.chapterCount ? chapter + 1 : null;
}

export function findNextVerseInChapters(input: {
  current: ActiveScriptureRef;
  chapterPrimary: VerseEntry[];
  chapterSecondary?: VerseEntry[];
  nextChapterPrimary?: VerseEntry[];
  nextChapterSecondary?: VerseEntry[];
  canon?: CanonBook[];
}): {
  nextVerse: NextBibleVersePayload | null;
  needsNextChapter: boolean;
  nextChapterNumber: number | null;
  endOfBook: boolean;
} {
  const {
    current,
    chapterPrimary,
    chapterSecondary = [],
    nextChapterPrimary = [],
    nextChapterSecondary = [],
    canon = CANON_66,
  } = input;

  const book = canon.find((b) => b.slug === current.bookSlug);
  const bookNameEn = book?.nameEn ?? current.bookSlug;
  const bookNameMl = book?.nameMl ?? bookNameEn;
  const afterVerse =
    typeof current.endVerse === "number" && current.endVerse > current.verse
      ? current.endVerse
      : current.verse;
  const sourceKey = buildScriptureSourceKey(current);

  const sortedCurrent = [...chapterPrimary].sort((a, b) => a.verse - b.verse);
  const sameChapterNext = sortedCurrent.find((v) => v.verse > afterVerse);

  if (sameChapterNext) {
    const secText =
      chapterSecondary.find((v) => v.verse === sameChapterNext.verse)?.text || "";
    return {
      nextVerse: {
        sourceKey,
        bookSlug: current.bookSlug,
        chapter: current.chapter,
        verse: sameChapterNext.verse,
        referenceEn: `${bookNameEn} ${current.chapter}:${sameChapterNext.verse}`,
        referenceMl: `${bookNameMl} ${current.chapter}:${sameChapterNext.verse}`,
        primaryText: sameChapterNext.text,
        secondaryText: secText,
        slidePrimary: `${sameChapterNext.verse} ${sameChapterNext.text}`,
        slideSecondary: secText ? `${sameChapterNext.verse} ${secText}` : "",
        isNextChapter: false,
      },
      needsNextChapter: false,
      nextChapterNumber: null,
      endOfBook: false,
    };
  }

  const nextChapterNumber = getNextChapterInBook(current.bookSlug, current.chapter, canon);
  if (nextChapterNumber === null) {
    return {
      nextVerse: null,
      needsNextChapter: false,
      nextChapterNumber: null,
      endOfBook: true,
    };
  }

  if (nextChapterPrimary.length === 0) {
    return {
      nextVerse: null,
      needsNextChapter: true,
      nextChapterNumber,
      endOfBook: false,
    };
  }

  const firstNext = [...nextChapterPrimary].sort((a, b) => a.verse - b.verse)[0];
  const secText = nextChapterSecondary.find((v) => v.verse === firstNext.verse)?.text || "";

  return {
    nextVerse: {
      sourceKey,
      bookSlug: current.bookSlug,
      chapter: nextChapterNumber,
      verse: firstNext.verse,
      referenceEn: `${bookNameEn} ${nextChapterNumber}:${firstNext.verse}`,
      referenceMl: `${bookNameMl} ${nextChapterNumber}:${firstNext.verse}`,
      primaryText: firstNext.text,
      secondaryText: secText,
      slidePrimary: `${firstNext.verse} ${firstNext.text}`,
      slideSecondary: secText ? `${firstNext.verse} ${secText}` : "",
      isNextChapter: true,
    },
    needsNextChapter: false,
    nextChapterNumber,
    endOfBook: false,
  };
}
