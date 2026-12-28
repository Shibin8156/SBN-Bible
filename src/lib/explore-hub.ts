import type { ExploreSection, Locale } from "../types/bible";

export interface ExploreArchiveCounts {
  books: number;
  patterns: number;
  characters: number;
  places: number;
  languages: number;
  crossrefs: number;
  timeline: number;
  topics: number;
  visuals: number;
  quizzes: number;
}

export interface ExploreModuleMeta {
  id: ExploreSection;
  index: string;
  featuredTier: "lead" | "bento" | "compact";
  subtitleEn: string;
  subtitleMl: string;
  countSuffixEn: string;
  countSuffixMl: string;
  accentHex: string;
}

export const EXPLORE_SECTION_ORDER: ExploreSection[] = [
  "books",
  "patterns",
  "characters",
  "places",
  "languages",
  "crossrefs",
  "timeline",
  "topics",
  "visuals",
  "quizzes",
  "search",
];

export const EXPLORE_MODULE_META: ExploreModuleMeta[] = [
  {
    id: "books",
    index: "01",
    featuredTier: "lead",
    subtitleEn: "Historical context, archaeology, and outlines across all 66 books.",
    subtitleMl: "66 പുസ്തകങ്ങളുടെയും ചരിത്രം, പുരാവസ്തു തെളിവുകൾ, ഘടന.",
    countSuffixEn: "Books",
    countSuffixMl: "പുസ്തകങ്ങൾ",
    accentHex: "#b58d4c",
  },
  {
    id: "patterns",
    index: "02",
    featuredTier: "bento",
    subtitleEn: "Cross-testament motifs, covenants, and fulfilled parallels.",
    subtitleMl: "പഴയ-പുതിയ നിയമ ഉടമ്പടികളും ആത്മീയ മാതൃകകളും.",
    countSuffixEn: "Studies",
    countSuffixMl: "പഠനങ്ങൾ",
    accentHex: "#7fa683",
  },
  {
    id: "languages",
    index: "03",
    featuredTier: "bento",
    subtitleEn: "Everyday Bible words and what they really mean in Hebrew & Greek.",
    subtitleMl: "പരിചിതമായ ബൈബിൾ വാക്കുകളുടെ ലളിതമായ ഹീബ്രു-ഗ്രീക്ക് അർത്ഥങ്ങൾ.",
    countSuffixEn: "Words",
    countSuffixMl: "വാക്കുകൾ",
    accentHex: "#6f8db8",
  },
  {
    id: "places",
    index: "04",
    featuredTier: "bento",
    subtitleEn: "Sacred geography, elevations, ruins, and ancient routes.",
    subtitleMl: "ചരിത്രസ്ഥലങ്ങളും ഭൂപ്രകൃതിയും പുരാതന പാതകളും.",
    countSuffixEn: "Sites",
    countSuffixMl: "സ്ഥലങ്ങൾ",
    accentHex: "#c97a57",
  },
  {
    id: "timeline",
    index: "05",
    featuredTier: "bento",
    subtitleEn: "Chronological arc from Creation and Exodus to the Apostles.",
    subtitleMl: "സൃഷ്ടി മുതൽ അപ്പോസ്തലപ്രവർത്തികൾ വരെയുള്ള കാലരേഖ.",
    countSuffixEn: "Events",
    countSuffixMl: "സംഭവങ്ങൾ",
    accentHex: "#d4b47b",
  },
  {
    id: "characters",
    index: "06",
    featuredTier: "compact",
    subtitleEn: "Biographies and relational networks of biblical figures.",
    subtitleMl: "വേദപുസ്തക വ്യക്തികളുടെ ജീവചരിത്രവും ബന്ധങ്ങളും.",
    countSuffixEn: "Profiles",
    countSuffixMl: "വ്യക്തികൾ",
    accentHex: "#c49a6c",
  },
  {
    id: "crossrefs",
    index: "07",
    featuredTier: "compact",
    subtitleEn: "Threaded links connecting promises to fulfilments.",
    subtitleMl: "വാക്യങ്ങളെ തമ്മിൽ ബന്ധിപ്പിക്കുന്ന റഫറൻസ് ശൃംഖല.",
    countSuffixEn: "Links",
    countSuffixMl: "റഫറൻസുകൾ",
    accentHex: "#8c9a76",
  },
  {
    id: "topics",
    index: "08",
    featuredTier: "compact",
    subtitleEn: "Feasts, Sabbath lamps, hospitality, and daily life.",
    subtitleMl: "ഉത്സവങ്ങളും ആചാരങ്ങളും പുരാതന ജീവിതരീതികളും.",
    countSuffixEn: "Topics",
    countSuffixMl: "വിഷയങ്ങൾ",
    accentHex: "#b07d62",
  },
  {
    id: "visuals",
    index: "09",
    featuredTier: "compact",
    subtitleEn: "High-resolution plates with zoom and motion studio.",
    subtitleMl: "ചിത്രശേഖരവും ആനിമേഷൻ സ്റ്റുഡിയോയും.",
    countSuffixEn: "Plates",
    countSuffixMl: "ചിത്രങ്ങൾ",
    accentHex: "#a68b67",
  },
  {
    id: "quizzes",
    index: "10",
    featuredTier: "compact",
    subtitleEn: "Interactive knowledge checks across Scripture history.",
    subtitleMl: "വേദപുസ്തക ചരിത്രത്തെ ആസ്പദമാക്കിയ ക്വിസ്.",
    countSuffixEn: "Questions",
    countSuffixMl: "ചോദ്യങ്ങൾ",
    accentHex: "#7b9c89",
  },
  {
    id: "search",
    index: "11",
    featuredTier: "compact",
    subtitleEn: "Unified lookup across verses, books, people, and places.",
    subtitleMl: "വാക്യങ്ങൾ, വ്യക്തികൾ, സ്ഥലങ്ങൾ എല്ലാം തിരയുക.",
    countSuffixEn: "Archive",
    countSuffixMl: "ശേഖരം",
    accentHex: "#9a743b",
  },
];

export function getExploreModuleCount(
  section: ExploreSection,
  counts: ExploreArchiveCounts
): number | null {
  switch (section) {
    case "books":
      return counts.books;
    case "patterns":
      return counts.patterns;
    case "characters":
      return counts.characters;
    case "places":
      return counts.places;
    case "languages":
      return counts.languages;
    case "crossrefs":
      return counts.crossrefs;
    case "timeline":
      return counts.timeline;
    case "topics":
      return counts.topics;
    case "visuals":
      return counts.visuals;
    case "quizzes":
      return counts.quizzes;
    case "search":
      return null;
  }
}

export function formatExploreModuleCount(
  section: ExploreSection,
  counts: ExploreArchiveCounts,
  locale: Locale
): string {
  const meta = EXPLORE_MODULE_META.find((m) => m.id === section);
  const value = getExploreModuleCount(section, counts);
  if (value === null || !meta) {
    return locale === "ml" ? "സമ്പൂർണ്ണ തിരച്ചിൽ" : "Full Index";
  }
  const suffix = locale === "ml" ? meta.countSuffixMl : meta.countSuffixEn;
  return `${value.toLocaleString()} ${suffix}`;
}

export function getAdjacentExploreSection(
  current: ExploreSection,
  delta: number
): ExploreSection {
  const len = EXPLORE_SECTION_ORDER.length;
  const idx = EXPLORE_SECTION_ORDER.indexOf(current);
  const base = idx === -1 ? 0 : idx;
  const nextIdx = (base + delta + len) % len;
  return EXPLORE_SECTION_ORDER[nextIdx];
}

export function stepExploreBookId<T extends { bookId: string }>(
  books: T[],
  currentBookId: string,
  delta: number
): string {
  if (books.length === 0) return currentBookId;
  const idx = books.findIndex((b) => b.bookId === currentBookId);
  const base = idx === -1 ? 0 : idx;
  const nextIdx = (base + delta + books.length) % books.length;
  return books[nextIdx].bookId;
}

export function pickRandomExploreBookId<T extends { bookId: string }>(
  books: T[],
  currentBookId: string,
  randomValue: number = Math.random()
): string {
  if (books.length === 0) return currentBookId;
  if (books.length === 1) return books[0].bookId;
  const candidates = books.filter((b) => b.bookId !== currentBookId);
  const clamped = Math.max(0, Math.min(0.999999, randomValue));
  const idx = Math.floor(clamped * candidates.length);
  return candidates[idx].bookId;
}
