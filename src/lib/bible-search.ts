import { CANON_66 } from "../data/canon.ts";
import type { CanonBook, VerseEntry } from "../types/bible.ts";

export type BibleCorpusRow = [
  bookId: string,
  chapter: number,
  verse: number,
  textEn: string,
  textMl: string,
];

export type BibleSearchScope = "all" | "ot" | "nt" | "gospels" | "wisdom";

export interface BibleVerseSearchHit {
  bookId: string;
  bookSlug: string;
  bookNameEn: string;
  bookNameMl: string;
  testament: "OT" | "NT";
  category: string;
  chapter: number;
  verse: number;
  verseKey: string;
  referenceEn: string;
  referenceMl: string;
  textEn: string;
  textMl: string;
  matchType: "ref" | "en" | "ml" | "manglish";
  matchedTerms: string[];
  score: number;
}

export interface BibleVerseSearchResult {
  query: string;
  normalizedPhonetic: string;
  detectedMode: "ref" | "ml" | "latin";
  total: number;
  items: BibleVerseSearchHit[];
}

export interface QuickVerseSearchSuggestion {
  query: string;
  labelEn: string;
  labelMl: string;
}

export const QUICK_VERSE_SEARCH_SUGGESTIONS: QuickVerseSearchSuggestion[] = [
  { query: "sneham", labelEn: "sneham (സ്നേഹം)", labelMl: "സ്നേഹം (sneham)" },
  { query: "viswasam", labelEn: "viswasam (വിശ്വാസം)", labelMl: "വിശ്വാസം (viswasam)" },
  { query: "samadhanam", labelEn: "samadhanam (സമാധാനം)", labelMl: "സമാധാനം (samadhanam)" },
  { query: "nalla idayan", labelEn: "nalla idayan", labelMl: "നല്ല ഇടയൻ" },
  { query: "raksha", labelEn: "raksha (രക്ഷ)", labelMl: "രക്ഷ (raksha)" },
  { query: "grace", labelEn: "grace", labelMl: "കൃപ (grace)" },
];

const MALAYALAM_INDEPENDENT_VOWELS: Record<string, string> = {
  അ: "a",
  ആ: "a",
  ഇ: "i",
  ഈ: "i",
  ഉ: "u",
  ഊ: "u",
  ഋ: "ri",
  ഌ: "li",
  എ: "e",
  ഏ: "e",
  ഐ: "ai",
  ഒ: "o",
  ഓ: "o",
  ഔ: "au",
};

const MALAYALAM_CONSONANTS: Record<string, string> = {
  ക: "k",
  ഖ: "kh",
  ഗ: "g",
  ഘ: "gh",
  ങ: "ng",
  ച: "ch",
  ഛ: "ch",
  ജ: "j",
  ഝ: "jh",
  ഞ: "nj",
  ട: "t",
  ഠ: "t",
  ഡ: "d",
  ഢ: "dh",
  ണ: "n",
  ത: "th",
  ഥ: "th",
  ദ: "d",
  ധ: "dh",
  ന: "n",
  ഩ: "n",
  പ: "p",
  ഫ: "ph",
  ബ: "b",
  ഭ: "bh",
  മ: "m",
  യ: "y",
  ര: "r",
  റ: "r",
  ല: "l",
  ള: "l",
  ഴ: "zh",
  വ: "v",
  ശ: "sh",
  ഷ: "sh",
  സ: "s",
  ഹ: "h",
};

const MALAYALAM_MATRAS: Record<string, string> = {
  "\u0d3e": "a", // ാ
  "\u0d3f": "i", // ി
  "\u0d40": "i", // ീ
  "\u0d41": "u", // ു
  "\u0d42": "u", // ൂ
  "\u0d43": "ri", // ൃ
  "\u0d44": "ri", // ൄ
  "\u0d46": "e", // െ
  "\u0d47": "e", // േ
  "\u0d48": "ai", // ൈ
  "\u0d4a": "o", // ൊ
  "\u0d4b": "o", // ോ
  "\u0d4c": "au", // ൌ
  "\u0d57": "au", // ൗ
};

const MALAYALAM_CHILLU: Record<string, string> = {
  "\u0d7a": "n", // ൺ
  "\u0d7b": "n", // ൻ
  "\u0d7c": "r", // ർ
  "\u0d7d": "l", // ൽ
  "\u0d7e": "l", // ൾ
  "\u0d7f": "k", // ൿ
};

const VIRAMA = "\u0d4d";

/**
 * Normalizes Malayalam Unicode variants (legacy chillu sequences with ZWJ, ZWNJ, and punctuation)
 * so exact Malayalam script search works reliably across input methods.
 */
export function normalizeMalayalamSearchText(text: string): string {
  return text
    .replace(/\u0d23\u0d4d\u200d/g, "\u0d7a")
    .replace(/\u0d28\u0d4d\u200d/g, "\u0d7b")
    .replace(/\u0d30\u0d4d\u200d/g, "\u0d7c")
    .replace(/\u0d32\u0d4d\u200d/g, "\u0d7d")
    .replace(/\u0d33\u0d4d\u200d/g, "\u0d7e")
    .replace(/\u0d15\u0d4d\u200d/g, "\u0d7f")
    .replace(/(\u0d7b\u0d4d\u0d31|\u0d7b\u0d31)/g, "\u0d28\u0d4d\u0d31")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasMalayalamChars(text: string): boolean {
  return /[\u0d00-\u0d7f]/.test(text);
}

/**
 * Converts Malayalam script words into phonetic Latin text, preserving spaces for word boundaries.
 */
export function malayalamToPhonetic(text: string): string {
  const clean = normalizeMalayalamSearchText(text);
  let out = "";

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];

    // Special conjunct ന്റ -> "nt" (e.g., എന്റെ -> ente, കർത്താവിന്റെ -> karthavinte)
    if (ch === "ന" && clean[i + 1] === VIRAMA && clean[i + 2] === "റ") {
      out += "nt";
      i += 2;
      const next = clean[i + 1];
      if (next === VIRAMA) {
        i++;
      } else if (next && MALAYALAM_MATRAS[next]) {
        out += MALAYALAM_MATRAS[next];
        i++;
      } else {
        out += "a";
      }
      continue;
    }

    if (MALAYALAM_CHILLU[ch]) {
      out += MALAYALAM_CHILLU[ch];
      continue;
    }

    if (MALAYALAM_INDEPENDENT_VOWELS[ch]) {
      out += MALAYALAM_INDEPENDENT_VOWELS[ch];
      continue;
    }

    if (MALAYALAM_CONSONANTS[ch]) {
      const prev = i > 0 ? clean[i - 1] : "";
      const next = clean[i + 1];
      const nextAfterVirama = next === VIRAMA ? clean[i + 2] : "";
      // Intervocalic single Malayalam ട sounds like "d" in Manglish (e.g., ഇടയൻ -> idayan, വിടുതൽ -> viduthal),
      // while doubled ട്ട (ട + ് + ട) stays "t" (e.g., കുട്ടി -> kutti).
      const isSingleIntervocalicTa =
        ch === "ട" &&
        prev !== "" &&
        prev !== " " &&
        prev !== VIRAMA &&
        next !== VIRAMA &&
        nextAfterVirama !== "ട";

      out += isSingleIntervocalicTa ? "d" : MALAYALAM_CONSONANTS[ch];
      if (next === VIRAMA) {
        i++;
      } else if (next && MALAYALAM_MATRAS[next]) {
        out += MALAYALAM_MATRAS[next];
        i++;
      } else {
        out += "a";
      }
      continue;
    }

    if (ch === "\u0d02") {
      // Anusvara (ം)
      out += "m";
      continue;
    }

    if (ch === "\u0d03") {
      // Visarga (ഃ)
      out += "h";
      continue;
    }

    if (/[a-zA-Z0-9\s]/.test(ch)) {
      out += ch.toLowerCase();
    } else if (/[\p{P}\p{S}]/u.test(ch)) {
      out += " ";
    }
  }

  return normalizePhoneticLatin(out);
}

/**
 * Normalizes Latin / English text by folding apostrophes (God's -> gods, don't -> dont),
 * replacing punctuation/newlines with spaces, and lowercasing.
 */
export function cleanLatinSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Fast bounded Levenshtein distance check (early exit on length difference and row minimum).
 */
export function withinEditDistance(a: string, b: string, maxDist = 1): boolean {
  if (a === b) return true;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > maxDist) return false;
  if (la === 0) return lb <= maxDist;
  if (lb === 0) return la <= maxDist;

  let prev = new Array<number>(lb + 1);
  let curr = new Array<number>(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;

  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return false;
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[lb] <= maxDist;
}

export const LATIN_STOPWORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "in",
  "on",
  "to",
  "for",
  "is",
  "it",
  "be",
  "as",
  "at",
  "by",
  "my",
  "he",
  "me",
  "we",
  "us",
  "am",
  "are",
  "was",
  "were",
  "had",
  "has",
  "have",
  "will",
  "shall",
  "not",
  "but",
  "all",
  "that",
  "this",
  "with",
  "from",
  "they",
  "them",
  "him",
  "her",
  "she",
  "his",
  "who",
  "what",
  "when",
  "you",
  "your",
  "oru",
  "aa",
  "ee",
  "um",
  "nu",
]);

/**
 * Normalizes both romanized Malayalam and human-typed Manglish into a single canonical
 * phonetic string so spelling variations (e.g., sneham/sneeham, vishwasam/viswasam,
 * krupa/kripa, karthav/karthavu, nithya/nitya, swarggam/svargam, engkilum/enkilum,
 * kaalamaay/kalamai) match reliably.
 */
export function normalizePhoneticLatin(input: string): string {
  const tokens = cleanLatinSearchText(input)
    .split(/\s+/)
    .filter(Boolean);

  return tokens
    .map((raw) => {
      let w = raw
        .replace(/ksh/g, "ks")
        .replace(/ngk/g, "nk")
        .replace(/nth/g, "nt")
        .replace(/ndh/g, "nd")
        .replace(/zh/g, "z")
        .replace(/sh/g, "s")
        .replace(/ch/g, "c")
        .replace(/th/g, "t")
        .replace(/dh/g, "d")
        .replace(/bh/g, "b")
        .replace(/kh/g, "k")
        .replace(/gh/g, "g")
        .replace(/ph/g, "p")
        .replace(/jh/g, "j")
        .replace(/f/g, "p")
        .replace(/w/g, "v")
        .replace(/mb/g, "mp")
        .replace(/^ny/g, "nj")
        .replace(/([kghpbmvtdsj])ru/g, "$1ri")
        .replace(/aa+/g, "a")
        .replace(/ee+/g, "i")
        .replace(/ii+/g, "i")
        .replace(/oo+/g, "u")
        .replace(/uu+/g, "u")
        .replace(/ou|ow/g, "au")
        .replace(/([a-z])\1+/g, "$1")
        .replace(/([aeiou])h$/g, "$1")
        .replace(/ay$/g, "ai");

      // Handle Malayalam samvrithokaram (optional trailing "-u" e.g. karthavu vs karthav)
      if (w.length >= 5 && /[vkdtgpbmnlr]u$/.test(w)) {
        w = w.slice(0, -1);
      }

      return w;
    })
    .filter(Boolean)
    .join(" ");
}

/**
 * Generates Manglish noun/verb root stems so searching a base word like "sneham"
 * also finds inflected Malayalam forms like "സ്നേഹിച്ചു" (snehichu) in John 3:16
 * and "സ്നേഹിക്കുന്നു" (snehikunu), while keeping exact word matches higher scored.
 */
export function getMalayalamSearchStems(phoneticWord: string): string[] {
  const stems = new Set<string>();
  const suffixes = [
    "unnu",
    "unu",
    "ichu",
    "icu",
    "idum",
    "uvan",
    "am",
    "an",
    "um",
    "il",
    "al",
    "te",
    "ku",
    "kal",
    "ode",
    "ude",
    "ai",
    "a",
    "e",
  ];

  for (const sfx of suffixes) {
    if (phoneticWord.length - sfx.length >= 4 && phoneticWord.endsWith(sfx)) {
      stems.add(phoneticWord.slice(0, -sfx.length));
    }
  }

  return Array.from(stems);
}

export interface ParsedBibleVerseRefQuery {
  book: CanonBook;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
}

const BOOK_ABBREV_MAP: Record<string, string> = {
  gen: "GEN",
  ge: "GEN",
  ex: "EXO",
  exo: "EXO",
  exod: "EXO",
  lev: "LEV",
  num: "NUM",
  deut: "DEU",
  dt: "DEU",
  josh: "JOS",
  judg: "JDG",
  ruth: "RUT",
  "1sam": "1SA",
  "2sam": "2SA",
  "1sa": "1SA",
  "2sa": "2SA",
  "1ki": "1KI",
  "2ki": "2KI",
  "1kgs": "1KI",
  "2kgs": "2KI",
  "1chr": "1CH",
  "2chr": "2CH",
  ezra: "EZR",
  neh: "NEH",
  esth: "EST",
  job: "JOB",
  ps: "PSA",
  psa: "PSA",
  psalm: "PSA",
  psalms: "PSA",
  prov: "PRO",
  pr: "PRO",
  eccl: "ECC",
  song: "SNG",
  isa: "ISA",
  jer: "JER",
  lam: "LAM",
  ezek: "EZK",
  dan: "DAN",
  hos: "HOS",
  joel: "JOL",
  amos: "AMO",
  obad: "OBA",
  jonah: "JON",
  mic: "MIC",
  nah: "NAM",
  hab: "HAB",
  zeph: "ZEP",
  hag: "HAG",
  zech: "ZEC",
  mal: "MAL",
  matt: "MAT",
  mt: "MAT",
  mk: "MRK",
  mar: "MRK",
  lk: "LUK",
  lu: "LUK",
  jn: "JHN",
  joh: "JHN",
  jhn: "JHN",
  acts: "ACT",
  ac: "ACT",
  rom: "ROM",
  ro: "ROM",
  "1cor": "1CO",
  "2cor": "2CO",
  "1co": "1CO",
  "2co": "2CO",
  gal: "GAL",
  eph: "EPH",
  phil: "PHP",
  php: "PHP",
  col: "COL",
  "1thess": "1TH",
  "2thess": "2TH",
  "1th": "1TH",
  "2th": "2TH",
  "1tim": "1TI",
  "2tim": "2TI",
  "1ti": "1TI",
  "2ti": "2TI",
  titus: "TIT",
  phlm: "PHM",
  heb: "HEB",
  jas: "JAS",
  jam: "JAS",
  "1pet": "1PE",
  "2pet": "2PE",
  "1pe": "1PE",
  "2pe": "2PE",
  "1jn": "1JN",
  "2jn": "2JN",
  "3jn": "3JN",
  "1john": "1JN",
  "2john": "2JN",
  "3john": "3JN",
  jude: "JUD",
  rev: "REV",
  re: "REV",
};

export function parseBibleVerseQueryRef(
  rawQuery: string,
  canon: CanonBook[] = CANON_66
): ParsedBibleVerseRefQuery | null {
  const cleaned = normalizeMalayalamSearchText(rawQuery).replace(/[.,;]+$/g, "");
  if (!cleaned) return null;

  const m = cleaned.match(/^(.+?)\s+(\d{1,3})(?::(\d{1,3})(?:\s*-\s*(\d{1,3}))?)?$/);
  if (!m) return null;

  const rawBook = m[1].trim();
  const chapter = parseInt(m[2], 10);
  const verseStart = m[3] ? parseInt(m[3], 10) : undefined;
  const verseEnd = m[4] ? parseInt(m[4], 10) : undefined;
  if (!Number.isFinite(chapter) || chapter < 1) return null;

  const lower = rawBook.toLowerCase();
  const compact = lower.replace(/\s+/g, "");
  const abbrevId = BOOK_ABBREV_MAP[compact];

  const book =
    (abbrevId ? canon.find((b) => b.id === abbrevId) : undefined) ||
    canon.find((b) => {
      const mlNorm = normalizeMalayalamSearchText(b.nameMl);
      return (
        b.nameEn.toLowerCase() === lower ||
        b.slug === lower.replace(/\s+/g, "-") ||
        mlNorm === rawBook ||
        b.nameEn.toLowerCase().startsWith(lower) ||
        (hasMalayalamChars(rawBook) && mlNorm.startsWith(rawBook))
      );
    });

  if (!book) return null;

  return {
    book,
    chapter: Math.min(chapter, book.chapterCount),
    verseStart,
    verseEnd,
  };
}

export function hasExactWord(hay: string, tok: string): boolean {
  const len = tok.length;
  if (!hay || len === 0 || hay.length < len) return false;
  let idx = hay.indexOf(tok);
  while (idx !== -1) {
    const beforeOk = idx === 0 || hay.charCodeAt(idx - 1) === 32;
    const afterIdx = idx + len;
    const afterOk = afterIdx === hay.length || hay.charCodeAt(afterIdx) === 32;
    if (beforeOk && afterOk) return true;
    idx = hay.indexOf(tok, idx + 1);
  }
  return false;
}

export function hasWordPrefix(hay: string, prefix: string): boolean {
  const len = prefix.length;
  if (!hay || len === 0 || hay.length < len) return false;
  let idx = hay.indexOf(prefix);
  while (idx !== -1) {
    if (idx === 0 || hay.charCodeAt(idx - 1) === 32) return true;
    idx = hay.indexOf(prefix, idx + 1);
  }
  return false;
}

export function containsIgnoringSpaces(hay: string, needleNoSpaces: string): boolean {
  const nLen = needleNoSpaces.length;
  if (!hay || nLen === 0 || hay.length < nLen) return false;
  const firstChar = needleNoSpaces[0];
  let start = hay.indexOf(firstChar);
  while (start !== -1) {
    let hi = start;
    let ni = 0;
    while (hi < hay.length && ni < nLen) {
      const hc = hay.charCodeAt(hi);
      if (hc === 32) {
        hi++;
        continue;
      }
      if (hc !== needleNoSpaces.charCodeAt(ni)) break;
      hi++;
      ni++;
    }
    if (ni === nLen) return true;
    start = hay.indexOf(firstChar, start + 1);
  }
  return false;
}

export function hasFuzzyWordMatch(hay: string, tok: string, maxDist: number): boolean {
  if (!hay || tok.length < 5) return false;
  const firstChar = tok[0];
  const minLen = tok.length - maxDist;
  const maxLen = tok.length + maxDist;
  let idx = hay.indexOf(firstChar);
  while (idx !== -1) {
    if (idx === 0 || hay.charCodeAt(idx - 1) === 32) {
      let end = hay.indexOf(" ", idx);
      if (end === -1) end = hay.length;
      const wLen = end - idx;
      if (wLen >= minLen && wLen <= maxLen) {
        if (withinEditDistance(hay.slice(idx, end), tok, maxDist)) return true;
      }
    }
    idx = hay.indexOf(firstChar, idx + 1);
  }
  return false;
}

interface IndexedBibleVerse {
  book: CanonBook;
  chapter: number;
  verse: number;
  textEn: string;
  textMl: string;
  enClean: string;
  mlNorm: string;
  mlPhonetic: string;
}

export interface BibleSearchIndex {
  verses: IndexedBibleVerse[];
  chapterVerseIndices: Map<string, number[]>;
}

export function getChapterVersesFromIndex(
  index: BibleSearchIndex,
  translationId: "en-web" | "ml-irvmal",
  bookId: string,
  chapter: number
): VerseEntry[] | null {
  const indices = index.chapterVerseIndices.get(`${bookId}:${chapter}`);
  if (!indices || indices.length === 0) return null;

  const isMl = translationId === "ml-irvmal";
  const out: VerseEntry[] = [];
  for (let i = 0; i < indices.length; i++) {
    const v = index.verses[indices[i]];
    const text = isMl ? v.textMl : v.textEn;
    if (text) {
      out.push({
        verse: v.verse,
        verseKey: `${v.book.id}.${v.chapter}.${v.verse}`,
        text,
      });
    }
  }
  return out.length > 0 ? out : null;
}

export function buildBibleSearchIndex(
  rows: BibleCorpusRow[],
  canon: CanonBook[] = CANON_66
): BibleSearchIndex {
  const bookById = new Map<string, CanonBook>();
  for (const b of canon) {
    bookById.set(b.id, b);
  }

  const verses: IndexedBibleVerse[] = [];
  const chapterVerseIndices = new Map<string, number[]>();

  for (const row of rows) {
    const [bookId, chapter, verse, rawEn, rawMl] = row;
    const book = bookById.get(bookId);
    if (!book) continue;

    const textEn = rawEn || "";
    const textMl = rawMl || "";
    const mlNormRaw = normalizeMalayalamSearchText(textMl);
    const mlNorm = mlNormRaw === textMl ? textMl : mlNormRaw;
    const mlPhonetic = malayalamToPhonetic(mlNorm);
    const enClean = cleanLatinSearchText(textEn);

    const idx = verses.length;
    verses.push({
      book,
      chapter,
      verse,
      textEn,
      textMl,
      enClean,
      mlNorm,
      mlPhonetic,
    });

    const chKey = `${bookId}:${chapter}`;
    let bucket = chapterVerseIndices.get(chKey);
    if (!bucket) {
      bucket = [];
      chapterVerseIndices.set(chKey, bucket);
    }
    bucket.push(idx);
  }

  return { verses, chapterVerseIndices };
}

export async function buildBibleSearchIndexAsync(
  rows: BibleCorpusRow[],
  canon: CanonBook[] = CANON_66,
  chunkSize = 250
): Promise<BibleSearchIndex> {
  const bookById = new Map<string, CanonBook>();
  for (const b of canon) {
    bookById.set(b.id, b);
  }

  const verses: IndexedBibleVerse[] = [];
  const chapterVerseIndices = new Map<string, number[]>();

  for (let rowIdx = 0; rowIdx < rows.length; rowIdx++) {
    const [bookId, chapter, verse, rawEn, rawMl] = rows[rowIdx];
    const book = bookById.get(bookId);
    if (!book) continue;

    const textEn = rawEn || "";
    const textMl = rawMl || "";
    const mlNormRaw = normalizeMalayalamSearchText(textMl);
    const mlNorm = mlNormRaw === textMl ? textMl : mlNormRaw;
    const mlPhonetic = malayalamToPhonetic(mlNorm);
    const enClean = cleanLatinSearchText(textEn);

    const idx = verses.length;
    verses.push({
      book,
      chapter,
      verse,
      textEn,
      textMl,
      enClean,
      mlNorm,
      mlPhonetic,
    });

    const chKey = `${bookId}:${chapter}`;
    let bucket = chapterVerseIndices.get(chKey);
    if (!bucket) {
      bucket = [];
      chapterVerseIndices.set(chKey, bucket);
    }
    bucket.push(idx);

    if ((rowIdx + 1) % chunkSize === 0 && rowIdx + 1 < rows.length) {
      await new Promise<void>((resolve) => setTimeout(resolve, 2));
    }
  }

  return { verses, chapterVerseIndices };
}

function matchesScope(
  v: IndexedBibleVerse,
  scope: BibleSearchScope,
  bookSlug?: string
): boolean {
  if (bookSlug && bookSlug !== "all" && v.book.slug !== bookSlug) {
    return false;
  }
  switch (scope) {
    case "ot":
      return v.book.testament === "OT";
    case "nt":
      return v.book.testament === "NT";
    case "gospels":
      return v.book.category === "gospels";
    case "wisdom":
      return v.book.category === "poetry_wisdom";
    case "all":
    default:
      return true;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const BIBLE_EN_EQUIVALENTS: Record<string, string[]> = {
  lord: ["yahweh", "jehovah"],
  jehovah: ["yahweh", "lord"],
  yahweh: ["lord", "jehovah"],
  want: ["lack"],
  lack: ["want"],
  plans: ["thoughts", "purposes"],
  plan: ["thought", "purpose"],
  thoughts: ["plans"],
  charity: ["love"],
  love: ["charity"],
  ghost: ["spirit"],
  brethren: ["brothers"],
  brothers: ["brethren"],
  ye: ["you"],
  thee: ["you"],
  thou: ["you"],
  thy: ["your"],
  thine: ["your"],
  shepard: ["shepherd"],
  shepherd: ["shepard"],
};

function matchesEnglishWordOrEquiv(
  enClean: string,
  tok: string,
  allowFuzzy: boolean
): "exact" | "equiv" | null {
  if (hasWordPrefix(enClean, tok)) return "exact";
  if (allowFuzzy && tok.length >= 5 && hasFuzzyWordMatch(enClean, tok, tok.length >= 7 ? 2 : 1)) {
    return "exact";
  }
  const eqs = BIBLE_EN_EQUIVALENTS[tok];
  if (eqs) {
    for (const eq of eqs) {
      if (hasWordPrefix(enClean, eq)) return "equiv";
    }
  }
  return null;
}

export function searchBibleVerses(
  index: BibleSearchIndex,
  options: {
    query: string;
    scope?: BibleSearchScope;
    bookSlug?: string;
    limit?: number;
  },
  canon: CanonBook[] = CANON_66
): BibleVerseSearchResult {
  const rawQuery = (options.query || "").trim();
  const scope = options.scope || "all";
  const limit = Math.min(100, Math.max(1, options.limit || 45));
  const phoneticQuery = hasMalayalamChars(rawQuery)
    ? malayalamToPhonetic(rawQuery)
    : normalizePhoneticLatin(rawQuery);
  const detectedMode: BibleVerseSearchResult["detectedMode"] = hasMalayalamChars(rawQuery)
    ? "ml"
    : "latin";

  if (rawQuery.length < 2) {
    return {
      query: rawQuery,
      normalizedPhonetic: phoneticQuery,
      detectedMode,
      total: 0,
      items: [],
    };
  }

  // 1. Direct verse/chapter reference match (e.g. "John 3:16", "യോഹന്നാൻ 3:16", "Ps 23:1-3")
  const parsedRef = parseBibleVerseQueryRef(rawQuery, canon);
  if (parsedRef) {
    const refHits: BibleVerseSearchHit[] = [];
    for (const v of index.verses) {
      if (v.book.id !== parsedRef.book.id || v.chapter !== parsedRef.chapter) continue;
      if (
        parsedRef.verseStart !== undefined &&
        (v.verse < parsedRef.verseStart ||
          v.verse > (parsedRef.verseEnd ?? parsedRef.verseStart))
      ) {
        continue;
      }
      refHits.push({
        bookId: v.book.id,
        bookSlug: v.book.slug,
        bookNameEn: v.book.nameEn,
        bookNameMl: v.book.nameMl,
        testament: v.book.testament,
        category: v.book.category,
        chapter: v.chapter,
        verse: v.verse,
        verseKey: `${v.book.id}.${v.chapter}.${v.verse}`,
        referenceEn: `${v.book.nameEn} ${v.chapter}:${v.verse}`,
        referenceMl: `${v.book.nameMl} ${v.chapter}:${v.verse}`,
        textEn: v.textEn,
        textMl: v.textMl,
        matchType: "ref",
        matchedTerms: [],
        score: 1000 - v.verse,
      });
    }
    if (refHits.length > 0) {
      return {
        query: rawQuery,
        normalizedPhonetic: phoneticQuery,
        detectedMode: "ref",
        total: refHits.length,
        items: refHits.slice(0, limit),
      };
    }
  }

  const hits: BibleVerseSearchHit[] = [];

  // 2. Malayalam Unicode query path
  if (hasMalayalamChars(rawQuery)) {
    const mlQuery = normalizeMalayalamSearchText(rawQuery);
    const mlNoSpaces = mlQuery.replace(/\s+/g, "");
    const mlTokens = mlQuery
      .replace(/[.,;:!?'"()\-—–/…]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const mlTokenItems = mlTokens.map((tok) => {
      const ph = malayalamToPhonetic(tok);
      const phTokens = ph ? ph.split(/\s+/).filter((t) => t.length >= 2) : [];
      const mlRoot = tok.length >= 6 ? tok.slice(0, 4) : "";
      return {
        tok,
        mlRoot,
        phStems: phTokens.map((pt) => ({
          token: pt,
          stems: getMalayalamSearchStems(pt),
        })),
      };
    });

    if (mlTokenItems.length === 0) {
      return {
        query: rawQuery,
        normalizedPhonetic: phoneticQuery,
        detectedMode: "ml",
        total: 0,
        items: [],
      };
    }

    const minPartialTokens = Math.max(2, Math.ceil(mlTokenItems.length * 0.6));

    const matchesMlTokenItem = (v: IndexedBibleVerse, item: (typeof mlTokenItems)[number]) => {
      if (v.mlNorm.includes(item.tok)) return true;
      if (item.mlRoot && v.mlNorm.includes(item.mlRoot)) return true;
      return item.phStems.some(
        ({ token, stems }) =>
          hasWordPrefix(v.mlPhonetic, token) ||
          stems.some((st) => hasWordPrefix(v.mlPhonetic, st))
      );
    };

    for (const v of index.verses) {
      if (!matchesScope(v, scope, options.bookSlug)) continue;
      let score = 0;

      if (v.mlNorm.includes(mlQuery)) {
        score += mlTokens.length > 1 ? 260 : 180;
        if (
          v.mlNorm.startsWith(mlQuery) ||
          v.mlNorm.includes(` ${mlQuery} `) ||
          v.mlNorm.endsWith(mlQuery)
        ) {
          score += 50;
        }
      } else if (mlNoSpaces.length >= 4 && containsIgnoringSpaces(v.mlNorm, mlNoSpaces)) {
        // Handles compound vs spaced Malayalam (e.g., "യേശു രാജൻ" vs "യേശുരാജൻ")
        score += 170;
      } else if (mlTokens.every((t) => v.mlNorm.includes(t))) {
        score += 130;
      } else if (mlTokenItems.every((item) => matchesMlTokenItem(v, item))) {
        score += 108;
      } else if (mlTokenItems.length >= 2) {
        // Partial remembered line coverage in Malayalam
        let matched = 0;
        for (const item of mlTokenItems) {
          if (matchesMlTokenItem(v, item)) {
            matched++;
          }
        }
        if (matched >= minPartialTokens) {
          score += Math.round(55 + (matched / mlTokenItems.length) * 60);
        } else {
          continue;
        }
      } else {
        continue;
      }

      hits.push({
        bookId: v.book.id,
        bookSlug: v.book.slug,
        bookNameEn: v.book.nameEn,
        bookNameMl: v.book.nameMl,
        testament: v.book.testament,
        category: v.book.category,
        chapter: v.chapter,
        verse: v.verse,
        verseKey: `${v.book.id}.${v.chapter}.${v.verse}`,
        referenceEn: `${v.book.nameEn} ${v.chapter}:${v.verse}`,
        referenceMl: `${v.book.nameMl} ${v.chapter}:${v.verse}`,
        textEn: v.textEn,
        textMl: v.textMl,
        matchType: "ml",
        matchedTerms: mlTokens,
        score,
      });
    }
  } else {
    // 3. Latin query path -> Searches BOTH English text AND Malayalam Manglish phonetic index simultaneously!
    const enCleanQuery = cleanLatinSearchText(rawQuery);
    const enTokens = enCleanQuery.split(/\s+/).filter((t) => t.length >= 2);
    const enContentRaw = enTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    const enContentTokens = enContentRaw.length >= 2 ? enContentRaw : enTokens;

    const phoneticTokens = phoneticQuery.split(/\s+/).filter((t) => t.length >= 2);
    const phoneticNoSpaces = phoneticQuery.replace(/\s+/g, "");
    const phoneticContentRaw = phoneticTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    const phoneticContentTokens =
      phoneticContentRaw.length >= 2 ? phoneticContentRaw : phoneticTokens;
    const phoneticTokenStems = phoneticTokens.map((t) => ({
      token: t,
      stems: getMalayalamSearchStems(t),
    }));
    const phoneticContentStems = phoneticContentTokens.map((t) => ({
      token: t,
      stems: getMalayalamSearchStems(t),
    }));

    const wholeCleanPhraseRe =
      enTokens.length > 0 ? new RegExp(`\\b${escapeRegExp(enCleanQuery)}\\b`) : null;
    const enMinPartial = Math.max(2, Math.ceil(enContentTokens.length * 0.6));
    const mlMinPartial = Math.max(2, Math.ceil(phoneticContentTokens.length * 0.6));

    for (const v of index.verses) {
      if (!matchesScope(v, scope, options.bookSlug)) continue;

      let enScore = 0;
      if (enTokens.length > 0 && v.enClean) {
        if (wholeCleanPhraseRe?.test(v.enClean)) {
          enScore += enTokens.length > 1 ? 305 : 210;
          const enWords = v.enClean.split(" ");
          const matchCount = enWords.filter((w) => enTokens.includes(w)).length;
          enScore += Math.min(30, Math.max(0, matchCount - 1) * 10);
          enScore += Math.max(0, 16 - Math.floor(enWords.length / 2));
        } else if (v.enClean.includes(enCleanQuery)) {
          enScore += 155;
        } else if (enTokens.every((t) => hasExactWord(v.enClean, t))) {
          enScore += 170;
        } else if (enTokens.every((t) => hasWordPrefix(v.enClean, t))) {
          enScore += 115;
        } else if (
          enTokens.length === 1 &&
          enTokens[0].length >= 4 &&
          v.enClean.includes(enTokens[0])
        ) {
          enScore += 65;
        } else if (
          enTokens.length === 1 &&
          enTokens[0].length >= 5 &&
          hasFuzzyWordMatch(v.enClean, enTokens[0], enTokens[0].length >= 7 ? 2 : 1)
        ) {
          enScore += 70;
        } else if (enContentTokens.length >= 2) {
          // Partial remembered-line coverage (handles skipped words or KJV/NIV wording differences)
          let matched = 0;
          let exactContent = 0;
          let matchedWeight = 0;
          let totalWeight = 0;
          for (const tok of enContentTokens) {
            const wgt = tok.length >= 6 ? 2 : 1;
            totalWeight += wgt;
            const res = matchesEnglishWordOrEquiv(v.enClean, tok, true);
            if (res) {
              matched++;
              matchedWeight += res === "exact" ? wgt : wgt * 0.85;
              if (res === "exact") exactContent++;
            }
          }
          if (matched >= enMinPartial && exactContent >= 1) {
            let bonus = 0;
            for (const t of enTokens) {
              if (hasExactWord(v.enClean, t)) bonus += 2;
            }
            if (
              enTokens[0] &&
              (v.enClean === enTokens[0] || v.enClean.startsWith(`${enTokens[0]} `))
            ) {
              bonus += 8;
            }
            enScore += Math.round(52 + (matchedWeight / Math.max(1, totalWeight)) * 75 + bonus);
          }
        }
      }

      let mgScore = 0;
      if (phoneticTokens.length > 0 && v.mlPhonetic) {
        if (phoneticQuery.length >= 3 && v.mlPhonetic.includes(phoneticQuery)) {
          const exactWordMatch = phoneticTokens.every((t) => hasExactWord(v.mlPhonetic, t));
          if (exactWordMatch) {
            mgScore += phoneticTokens.length > 1 ? 285 : 220;
            const mlPhoneticWords = v.mlPhonetic.split(" ");
            const matchCount = mlPhoneticWords.filter(
              (w) =>
                phoneticTokens.includes(w) ||
                phoneticTokenStems.some((ps) => ps.stems.some((st) => w.startsWith(st)))
            ).length;
            mgScore += Math.min(30, Math.max(0, matchCount - 1) * 10);
            mgScore += Math.max(0, 16 - Math.floor(mlPhoneticWords.length / 2));
          } else {
            mgScore += 155;
          }
        } else if (
          phoneticNoSpaces.length >= 5 &&
          containsIgnoringSpaces(v.mlPhonetic, phoneticNoSpaces)
        ) {
          mgScore += 175;
        } else if (phoneticTokens.every((t) => hasWordPrefix(v.mlPhonetic, t))) {
          mgScore += 145;
        } else if (phoneticTokens.every((t) => v.mlPhonetic.includes(t))) {
          mgScore += 110;
        } else if (
          phoneticTokenStems.every(
            ({ token, stems }) =>
              hasWordPrefix(v.mlPhonetic, token) ||
              stems.some((st) => hasWordPrefix(v.mlPhonetic, st))
          )
        ) {
          mgScore += 85;
        } else if (
          phoneticTokens.length === 1 &&
          phoneticTokens[0].length >= 5 &&
          hasFuzzyWordMatch(v.mlPhonetic, phoneticTokens[0], 1)
        ) {
          mgScore += 70;
        } else if (phoneticContentTokens.length >= 3) {
          // Partial remembered-line Manglish coverage (handles skipped/differently-remembered words)
          let matched = 0;
          let matchedWeight = 0;
          let totalWeight = 0;
          for (const { token, stems } of phoneticContentStems) {
            const wgt = token.length >= 6 ? 2 : 1;
            totalWeight += wgt;
            if (
              hasWordPrefix(v.mlPhonetic, token) ||
              (token.length >= 4 && v.mlPhonetic.includes(token)) ||
              stems.some((st) => hasWordPrefix(v.mlPhonetic, st)) ||
              (token.length >= 5 && hasFuzzyWordMatch(v.mlPhonetic, token, 1)) ||
              (token.length >= 6 && containsIgnoringSpaces(v.mlPhonetic, token))
            ) {
              matched++;
              matchedWeight += wgt;
            }
          }
          if (matched >= mlMinPartial) {
            mgScore += Math.round(50 + (matchedWeight / Math.max(1, totalWeight)) * 75);
          }
        }
      }

      if (enScore === 0 && mgScore === 0) continue;

      const matchType: BibleVerseSearchHit["matchType"] = mgScore > enScore ? "manglish" : "en";
      const bestScore = Math.max(enScore, mgScore) + (enScore > 0 && mgScore > 0 ? 30 : 0);

      hits.push({
        bookId: v.book.id,
        bookSlug: v.book.slug,
        bookNameEn: v.book.nameEn,
        bookNameMl: v.book.nameMl,
        testament: v.book.testament,
        category: v.book.category,
        chapter: v.chapter,
        verse: v.verse,
        verseKey: `${v.book.id}.${v.chapter}.${v.verse}`,
        referenceEn: `${v.book.nameEn} ${v.chapter}:${v.verse}`,
        referenceMl: `${v.book.nameMl} ${v.chapter}:${v.verse}`,
        textEn: v.textEn,
        textMl: v.textMl,
        matchType,
        matchedTerms: matchType === "manglish" ? phoneticTokens : enTokens,
        score: bestScore,
      });
    }
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return 0;
  });

  return {
    query: rawQuery,
    normalizedPhonetic: phoneticQuery,
    detectedMode,
    total: hits.length,
    items: hits.slice(0, limit),
  };
}

export interface HighlightSegment {
  text: string;
  highlight: boolean;
}

/**
 * Splits English or Malayalam verse text into highlighted/plain segments.
 * For Manglish queries against Malayalam text, highlights the actual Malayalam word(s)
 * whose phonetic representation matches the Manglish query or stem.
 */
export function findHighlightedParts(
  text: string,
  query: string,
  targetLang: "en" | "ml"
): HighlightSegment[] {
  const cleanQuery = query.trim();
  if (!text || cleanQuery.length < 2) {
    return [{ text, highlight: false }];
  }

  if (targetLang === "ml" && !hasMalayalamChars(cleanQuery)) {
    const rawLatinTokens = cleanLatinSearchText(cleanQuery)
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const nonStopRaw = rawLatinTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    const filteredQuery = (nonStopRaw.length > 0 ? nonStopRaw : rawLatinTokens).join(" ");
    const phoneticQ = normalizePhoneticLatin(filteredQuery);
    const qTokens = phoneticQ.split(/\s+/).filter((t) => t.length >= 2);
    if (qTokens.length === 0) return [{ text, highlight: false }];
    const tokenStems = qTokens.flatMap((t) => [t, ...getMalayalamSearchStems(t)]);

    const parts = text.split(/(\s+)/);
    return parts.map((part) => {
      if (!part.trim()) return { text: part, highlight: false };
      const pWord = malayalamToPhonetic(part);
      const hit =
        Boolean(pWord) &&
        tokenStems.some((tok) =>
          tok.length >= 3 ? pWord.includes(tok) || pWord.startsWith(tok) : pWord === tok || pWord.startsWith(tok)
        );
      return { text: part, highlight: hit };
    });
  }

  const rawTerms = (
    targetLang === "ml" ? normalizeMalayalamSearchText(cleanQuery) : cleanQuery
  )
    .split(/\s+/)
    .map((t) => t.trim().replace(/^[.,;:!?'"()]+|[.,;:!?'"()]+$/g, ""))
    .filter((t) => t.length >= 2);

  if (rawTerms.length === 0) {
    return [{ text, highlight: false }];
  }

  let normalizedTerms = rawTerms;
  if (targetLang === "en") {
    const contentTerms = rawTerms.filter((t) => !LATIN_STOPWORDS.has(t.toLowerCase()));
    const base = contentTerms.length > 0 ? contentTerms : rawTerms;
    const expanded = new Set<string>(base);
    for (const t of base) {
      const eqs = BIBLE_EN_EQUIVALENTS[t.toLowerCase()];
      if (eqs) {
        for (const eq of eqs) expanded.add(eq);
      }
    }
    normalizedTerms = Array.from(expanded);
  }

  const pattern = normalizedTerms.map(escapeRegExp).join("|");
  const regex = new RegExp(`(${pattern})`, targetLang === "en" ? "gi" : "g");
  const pieces = text.split(regex);

  return pieces
    .map((p, idx) => ({
      text: p,
      highlight: idx % 2 === 1,
    }))
    .filter((seg) => seg.text.length > 0);
}
