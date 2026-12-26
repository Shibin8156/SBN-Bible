import { CANON_66 } from "../data/canon.ts";
import type { CanonBook } from "../types/bible.ts";
import { parsePassageRefOrRange } from "./passage-selection.ts";

export type BookFilterCategory = "all" | "ot" | "nt" | "gospels" | "epistles";

export interface QuickBibleJumpTarget {
  book: CanonBook;
  chapter: number;
  verse?: number;
  endVerse?: number;
  hasExplicitVerse: boolean;
}

export const RECENT_PROJECTOR_BOOKS_STORAGE_KEY = "sbn-live-recent-books-v1";

export const DEFAULT_RECENT_BOOK_SLUGS: string[] = [
  "psalms",
  "john",
  "matthew",
  "romans",
  "isaiah",
  "genesis",
  "1-corinthians",
  "acts",
];

const BOOK_ABBREVIATIONS: Record<string, string[]> = {
  genesis: ["gen", "ge", "gn", "ulpathi"],
  exodus: ["exo", "ex", "exod", "purappadu"],
  leviticus: ["lev", "le", "lv"],
  numbers: ["num", "nu", "nm", "nb"],
  deuteronomy: ["deu", "deut", "dt", "de"],
  joshua: ["jos", "josh", "yoshuva"],
  judges: ["jdg", "judg", "jg"],
  ruth: ["rut", "ru", "rth"],
  "1-samuel": ["1sa", "1sam", "1sm", "1 sam", "1 samuel"],
  "2-samuel": ["2sa", "2sam", "2sm", "2 sam", "2 samuel"],
  "1-kings": ["1ki", "1kgs", "1kg", "1 kgs", "1 kings"],
  "2-kings": ["2ki", "2kgs", "2kg", "2 kgs", "2 kings"],
  "1-chronicles": ["1ch", "1chr", "1chron", "1 chronicles"],
  "2-chronicles": ["2ch", "2chr", "2chron", "2 chronicles"],
  ezra: ["ezr", "ezra"],
  nehemiah: ["neh", "ne"],
  esther: ["est", "esth", "es"],
  job: ["job", "jb", "iyyob"],
  psalms: ["ps", "psa", "psalm", "psm", "pss", "sank", "sankee", "sankeerthanam"],
  proverbs: ["pro", "prov", "prv", "pr", "sadrisya"],
  ecclesiastes: ["ecc", "eccl", "eccles", "qo"],
  "song-of-solomon": ["sng", "song", "sos", "ss", "sol", "uthama"],
  isaiah: ["isa", "is", "yesaya"],
  jeremiah: ["jer", "je", "jr", "yiremya"],
  lamentations: ["lam", "la"],
  ezekiel: ["ezk", "eze", "ezek"],
  daniel: ["dan", "da", "dn"],
  hosea: ["hos", "ho"],
  joel: ["jol", "joe", "jl"],
  amos: ["amo", "am"],
  obadiah: ["oba", "ob", "obad"],
  jonah: ["jon", "jnh"],
  micah: ["mic", "mc"],
  nahum: ["nam", "na", "nah"],
  habakkuk: ["hab", "hb"],
  zephaniah: ["zep", "zeph", "zp"],
  haggai: ["hag", "hg"],
  zechariah: ["zec", "zech", "zc"],
  malachi: ["mal", "ml"],
  matthew: ["mat", "matt", "mt", "mathew", "mathai"],
  mark: ["mrk", "mk", "mar", "mr", "markos"],
  luke: ["luk", "lk", "lu", "lukkos"],
  john: ["jhn", "jn", "joh", "jhon", "yoh", "yohan", "yohannan"],
  acts: ["act", "ac", "acts", "pravarthi"],
  romans: ["rom", "ro", "rm", "romar"],
  "1-corinthians": ["1co", "1cor", "1 cor", "1st cor", "1 corinthians"],
  "2-corinthians": ["2co", "2cor", "2 cor", "2nd cor", "2 corinthians"],
  galatians: ["gal", "ga"],
  ephesians: ["eph", "ep"],
  philippians: ["php", "phil", "phi", "pp"],
  colossians: ["col", "co"],
  "1-thessalonians": ["1th", "1thess", "1thes", "1 thess"],
  "2-thessalonians": ["2th", "2thess", "2thes", "2 thess"],
  "1-timothy": ["1ti", "1tim", "1tm", "1 tim"],
  "2-timothy": ["2ti", "2tim", "2tm", "2 tim"],
  titus: ["tit", "ti"],
  philemon: ["phm", "phlm", "phile"],
  hebrews: ["heb", "he", "ebrayar"],
  james: ["jas", "jam", "jm", "js", "yakkob"],
  "1-peter": ["1pe", "1pet", "1pt", "1p", "1 peter"],
  "2-peter": ["2pe", "2pet", "2pt", "2p", "2 peter"],
  "1-john": ["1jn", "1jhn", "1jo", "1john", "1 john"],
  "2-john": ["2jn", "2jhn", "2jo", "2john", "2 john"],
  "3-john": ["3jn", "3jhn", "3jo", "3john", "3 john"],
  jude: ["jud", "jd"],
  revelation: ["rev", "re", "rv", "apoc", "velippadu"],
};

function normalizeBookQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\./g, "")
    .replace(/\s+/g, " ");
}

function compactAlnum(raw: string): string {
  return normalizeBookQuery(raw).replace(/[^a-z0-9\u0d00-\u0d7f]/g, "");
}

export function matchesBookCategory(
  book: CanonBook,
  category: BookFilterCategory
): boolean {
  if (category === "all") return true;
  if (category === "ot") return book.testament === "OT";
  if (category === "nt") return book.testament === "NT";
  if (category === "gospels") return book.category === "gospels";
  if (category === "epistles") {
    return (
      book.category === "pauline_epistles" ||
      book.category === "general_epistles"
    );
  }
  return true;
}

function scoreBookMatch(
  book: CanonBook,
  bookIndex: number,
  rawQuery: string
): number {
  const norm = normalizeBookQuery(rawQuery);
  const compact = compactAlnum(rawQuery);
  if (!norm && !compact) return 1;

  const enLower = book.nameEn.toLowerCase();
  const enCompact = compactAlnum(book.nameEn);
  const mlTrim = book.nameMl.trim();
  const mlCompact = compactAlnum(book.nameMl);
  const idLower = book.id.toLowerCase();
  const slugLower = book.slug.toLowerCase();
  const abbrevs = BOOK_ABBREVIATIONS[book.slug] || [];

  // Exact match signals
  if (
    enLower === norm ||
    enCompact === compact ||
    idLower === compact ||
    slugLower === norm ||
    mlTrim === rawQuery.trim() ||
    mlCompact === compact ||
    abbrevs.some((a) => a === norm || compactAlnum(a) === compact)
  ) {
    return 100;
  }

  // Prefix match signals
  if (enLower.startsWith(norm) || enCompact.startsWith(compact)) {
    return 85;
  }
  if (mlTrim.startsWith(rawQuery.trim()) || (mlCompact && mlCompact.startsWith(compact))) {
    return 85;
  }
  if (abbrevs.some((a) => a.startsWith(norm) || compactAlnum(a).startsWith(compact))) {
    return 78;
  }

  // Multi-word start match (e.g. "solomon" in "Song of Solomon", "cor" in "1 Corinthians")
  const words = enLower.split(/\s+/);
  if (words.some((w) => w.startsWith(norm))) {
    return 65;
  }

  // Substring match
  if (
    enLower.includes(norm) ||
    enCompact.includes(compact) ||
    mlTrim.includes(rawQuery.trim()) ||
    abbrevs.some((a) => a.includes(norm))
  ) {
    return 45;
  }

  // Canonical book number match (1-66), lowest priority when digit can also match "1 Samuel"
  if (/^\d{1,2}$/.test(norm)) {
    const num = Number(norm);
    if (num >= 1 && num <= 66 && bookIndex + 1 === num) {
      return 25;
    }
  }

  return 0;
}

export function findBookByQuickQuery(
  query: string,
  canon: CanonBook[] = CANON_66
): CanonBook | undefined {
  const norm = normalizeBookQuery(query);
  if (!norm) return undefined;

  let bestBook: CanonBook | undefined;
  let bestScore = 0;

  for (let i = 0; i < canon.length; i += 1) {
    const score = scoreBookMatch(canon[i], i, query);
    if (score > bestScore) {
      bestScore = score;
      bestBook = canon[i];
    }
  }

  return bestScore >= 45 ? bestBook : undefined;
}

export function filterCanonBooks(
  query: string,
  category: BookFilterCategory = "all",
  canon: CanonBook[] = CANON_66
): CanonBook[] {
  const scoped = canon.filter((b) => matchesBookCategory(b, category));
  const clean = query.trim();
  if (!clean) return scoped;

  const ranked = scoped
    .map((book) => {
      const canonicalIdx = canon.indexOf(book);
      return {
        book,
        canonicalIdx,
        score: scoreBookMatch(book, canonicalIdx, clean),
      };
    })
    .filter((entry) => entry.score > 0);

  ranked.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.canonicalIdx - b.canonicalIdx;
  });

  return ranked.map((r) => r.book);
}

/**
 * Parses fast Bible jumps such as:
 * - "jn 3 16", "jn3:16", "John 3:16"
 * - "ps 23", "ps23", "Psalms 119:105"
 * - "1co 13 4-7", "1cor13:4", "rom 8 28"
 * - "യോഹന്നാൻ 3:16", "സങ്കീ 23"
 */
export function parseQuickBibleJump(
  raw: string,
  canon: CanonBook[] = CANON_66
): QuickBibleJumpTarget | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes(",")) return null;

  // 1. Standard parser handles canonical IDs & full book names with ranges
  const standard = parsePassageRefOrRange(trimmed, canon);
  if (standard) {
    if (standard.selection.mode === "all") {
      return {
        book: standard.book,
        chapter: standard.chapter,
        hasExplicitVerse: false,
      };
    }
    if (standard.selection.mode === "single") {
      return {
        book: standard.book,
        chapter: standard.chapter,
        verse: standard.selection.verse,
        hasExplicitVerse: true,
      };
    }
    return {
      book: standard.book,
      chapter: standard.chapter,
      verse: standard.selection.start,
      endVerse: standard.selection.end,
      hasExplicitVerse: true,
    };
  }

  // 2. Compact / shorthand parser: "jn3:16", "ps23", "1co13 4", "സങ്കീ 23:4"
  const match =
    /^([1-3]?\s*[a-zA-Z\u0d00-\u0d7f][a-zA-Z\u0d00-\u0d7f\s.]*?)\s*(?:ch(?:apter)?\.?\s*)?(\d+)(?:(?:\s*[:.]\s*|\s+)(\d+)(?:\s*(?:[-–—]|to)\s*(\d+))?)?$/i.exec(
      trimmed
    );
  if (!match) return null;

  const bookQuery = match[1].trim();
  const book = findBookByQuickQuery(bookQuery, canon);
  if (!book) return null;

  const parsedCh = parseInt(match[2], 10);
  if (!Number.isFinite(parsedCh) || parsedCh < 1) return null;
  const chapter = Math.min(book.chapterCount, parsedCh);

  if (!match[3]) {
    return {
      book,
      chapter,
      hasExplicitVerse: false,
    };
  }

  const startVerse = Math.max(1, parseInt(match[3], 10) || 1);
  const endVerse = match[4] ? Math.max(startVerse, parseInt(match[4], 10) || startVerse) : undefined;

  return {
    book,
    chapter,
    verse: startVerse,
    endVerse,
    hasExplicitVerse: true,
  };
}

export function loadRecentProjectorBooks(
  canon: CanonBook[] = CANON_66
): CanonBook[] {
  const validSlugs = new Set(canon.map((b) => b.slug));
  let slugs = DEFAULT_RECENT_BOOK_SLUGS;

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(RECENT_PROJECTOR_BOOKS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter(
            (s): s is string => typeof s === "string" && validSlugs.has(s)
          );
          if (filtered.length > 0) {
            slugs = filtered;
          }
        }
      }
    } catch {
      // Ignore storage read issues
    }
  }

  const seen = new Set<string>();
  const books: CanonBook[] = [];
  for (const slug of slugs) {
    if (seen.has(slug)) continue;
    const found = canon.find((b) => b.slug === slug);
    if (found) {
      seen.add(slug);
      books.push(found);
    }
    if (books.length >= 8) break;
  }
  return books;
}

export function recordRecentProjectorBook(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRecentProjectorBooks().map((b) => b.slug);
    const next = [slug, ...existing.filter((s) => s !== slug)].slice(0, 8);
    window.localStorage.setItem(
      RECENT_PROJECTOR_BOOKS_STORAGE_KEY,
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage write issues
  }
}
