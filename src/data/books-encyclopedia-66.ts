import type { BookCategory, Locale } from "../types/bible";
import type { BookEncyclopediaItem } from "../types/book-encyclopedia";
import { OT_BOOKS_ENCYCLOPEDIA } from "./books-encyclopedia-ot.ts";
import { NT_BOOKS_ENCYCLOPEDIA } from "./books-encyclopedia-nt.ts";

export const ALL_66_BOOKS_ENCYCLOPEDIA: BookEncyclopediaItem[] = [
  ...OT_BOOKS_ENCYCLOPEDIA,
  ...NT_BOOKS_ENCYCLOPEDIA,
];

export type BookTestamentFilter = "ALL" | "OT" | "NT";
export type BookCategoryFilter = "ALL" | BookCategory;
export type BookEvidenceTab = "all" | "inside" | "outside";

export interface BookFilterOptions {
  testament: BookTestamentFilter;
  category: BookCategoryFilter;
  query: string;
}

export const BOOK_CATEGORY_LABELS: Record<
  BookCategory,
  { en: string; ml: string }
> = {
  law: { en: "Torah / Law", ml: "ന്യായപ്രമാണം (തോറ)" },
  historical: { en: "Historical", ml: "ചരിത്ര പുസ്തകങ്ങൾ" },
  poetry_wisdom: { en: "Poetry & Wisdom", ml: "കാവ്യ-ജ്ഞാന സാഹിത്യം" },
  major_prophets: { en: "Major Prophets", ml: "വലിയ പ്രവാചകന്മാർ" },
  minor_prophets: { en: "Minor Prophets", ml: "ചെറിയ പ്രവാചകന്മാർ" },
  gospels: { en: "Gospels", ml: "സുവിശേഷങ്ങൾ" },
  acts: { en: "Early Church History", ml: "അപ്പൊസ്തല പ്രവൃത്തികൾ" },
  pauline_epistles: { en: "Pauline Epistles", ml: "പൗലോസ് ലേഖനങ്ങൾ" },
  general_epistles: { en: "General Epistles", ml: "കാതോലിക ലേഖനങ്ങൾ" },
  revelation: { en: "Apocalyptic Prophecy", ml: "വെളിപ്പാട് പ്രവചനം" },
};

export function getBookCategoryLabel(category: BookCategory, locale: Locale): string {
  return BOOK_CATEGORY_LABELS[category]?.[locale] ?? category;
}

export function getBookTestamentCounts(books: BookEncyclopediaItem[]): {
  ALL: number;
  OT: number;
  NT: number;
} {
  let OT = 0;
  let NT = 0;
  for (const book of books) {
    if (book.testament === "OT") OT += 1;
    else if (book.testament === "NT") NT += 1;
  }
  return { ALL: books.length, OT, NT };
}

export function filterBookEncyclopedia(
  books: BookEncyclopediaItem[],
  { testament, category, query }: BookFilterOptions
): BookEncyclopediaItem[] {
  const trimmed = query.trim();
  const q = trimmed.toLowerCase();

  return books.filter((book) => {
    if (testament !== "ALL" && book.testament !== testament) return false;
    if (category !== "ALL" && book.category !== category) return false;
    if (!q) return true;

    return (
      book.nameEn.toLowerCase().includes(q) ||
      book.nameMl.includes(trimmed) ||
      book.slug.toLowerCase().includes(q) ||
      book.bookId.toLowerCase().includes(q) ||
      book.originalTitle.toLowerCase().includes(q) ||
      book.authorEn.toLowerCase().includes(q) ||
      book.authorMl.includes(trimmed) ||
      book.genreEn.toLowerCase().includes(q) ||
      book.genreMl.includes(trimmed) ||
      book.keyFiguresEn.some((f) => f.toLowerCase().includes(q)) ||
      book.keyPlacesEn.some((p) => p.toLowerCase().includes(q)) ||
      book.internalEvidenceEn.toLowerCase().includes(q) ||
      book.internalEvidenceMl.includes(trimmed) ||
      book.manuscriptEvidenceEn.toLowerCase().includes(q) ||
      book.manuscriptEvidenceMl.includes(trimmed) ||
      book.archaeologyAndExternalEn.toLowerCase().includes(q) ||
      book.archaeologyAndExternalMl.includes(trimmed) ||
      book.themesEn.some((t) => t.toLowerCase().includes(q)) ||
      book.themesMl.some((t) => t.includes(trimmed))
    );
  });
}

/**
 * Estimates continuous reading time (~12 verses per minute average).
 */
export function estimateBookReadingMinutes(verseCount: number): number {
  if (!Number.isFinite(verseCount) || verseCount <= 0) return 1;
  return Math.max(2, Math.round(verseCount / 12));
}
