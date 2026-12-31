import { CANON_66 } from "../data/canon.ts";
import { parseQuickBibleJump } from "./bible-quick-jump.ts";
import {
  MALAYALAM_STORY_CLUES,
  extractMalayalamBookReferences,
  normalizeMalayalamText,
} from "./malayalam-verse-nlp.ts";

export type VoiceVerseMatchKind = "named" | "story";

export interface VoiceVerseCandidate {
  id: string;
  kind: VoiceVerseMatchKind;
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  referenceEn: string;
  referenceMl: string;
  matchedPhrase: string;
  hint?: string;
}

interface StoryClue {
  id: string;
  patterns: RegExp[];
  bookSlug: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  hintEn: string;
  hintMl: string;
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  first: 1,
  two: 2,
  second: 2,
  three: 3,
  third: 3,
  four: 4,
  fourth: 4,
  five: 5,
  fifth: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
  // Malayalam spoken numbers (most frequent chapters/verses)
  "ഒന്ന്": 1,
  "ഒന്നിന്റെ": 1,
  "രണ്ട്": 2,
  "രണ്ടിന്റെ": 2,
  "മൂന്ന്": 3,
  "മൂന്നിന്റെ": 3,
  "നാല്": 4,
  "നാലിന്റെ": 4,
  "അഞ്ച്": 5,
  "ആറ്": 6,
  "ഏഴ്": 7,
  "എട്ട്": 8,
  "ഒമ്പത്": 9,
  "പത്ത്": 10,
  "ഇരുപത്തിമൂന്ന്": 23,
  "തൊണ്ണൂറ്റൊന്ന്": 91,
};

const STORY_CLUES: StoryClue[] = [
  {
    id: "david-goliath",
    patterns: [
      /\b(?:shepherd boy|five smooth stones|sling and (?:five )?stones|david and goliath)\b/i,
      /ദാവീദും ഗോലിയാത്തും|കവിണയും കല്ലും/,
    ],
    bookSlug: "1-samuel",
    chapter: 17,
    verse: 45,
    hintEn: "David & Goliath",
    hintMl: "ദാവീദും ഗോലിയാത്തും",
  },
  {
    id: "woman-at-well",
    patterns: [
      /\b(?:woman at the well|samaritan woman|living water)\b/i,
      /ശമര്യ\s*സ്ത്രീ|ജീവജലം/,
    ],
    bookSlug: "john",
    chapter: 4,
    verse: 14,
    hintEn: "Woman at the Well",
    hintMl: "കിണറ്റിൻകരയിലെ സ്ത്രീ",
  },
  {
    id: "good-shepherd",
    patterns: [
      /\b(?:lord is my shepherd|valley of the shadow of death|green pastures|still waters)\b/i,
      /നല്ല ഇടയൻ|യഹോവ എന്റെ ഇടയൻ|മരണനിഴലിൻ/,
    ],
    bookSlug: "psalms",
    chapter: 23,
    verse: 1,
    endVerse: 4,
    hintEn: "The Good Shepherd",
    hintMl: "നല്ല ഇടയൻ",
  },
  {
    id: "god-so-loved",
    patterns: [
      /\b(?:god so loved the world|only begotten son|shall not perish)\b/i,
      /ലോകത്തെ അത്രയധികം സ്നേഹിച്ചു/,
    ],
    bookSlug: "john",
    chapter: 3,
    verse: 16,
    hintEn: "God's Love",
    hintMl: "ദൈവസ്നേഹം",
  },
  {
    id: "prodigal-son",
    patterns: [/\b(?:prodigal son|lost son|fatted calf)\b/i, /മുടിയൻ പുത്രൻ/],
    bookSlug: "luke",
    chapter: 15,
    verse: 20,
    hintEn: "The Prodigal Son",
    hintMl: "മുടിയൻ പുത്രൻ",
  },
  {
    id: "armor-of-god",
    patterns: [
      /\b(?:whole armor of god|full armor of god|shield of faith|sword of the spirit)\b/i,
      /ദൈവത്തിന്റെ സർവ്വായുധവർഗ്ഗം/,
    ],
    bookSlug: "ephesians",
    chapter: 6,
    verse: 11,
    hintEn: "Armor of God",
    hintMl: "സർവ്വായുധവർഗ്ഗം",
  },
  {
    id: "faith-hope-love",
    patterns: [/\b(?:faith hope and love|faith, hope, and love|greatest of these is love)\b/i],
    bookSlug: "1-corinthians",
    chapter: 13,
    verse: 13,
    hintEn: "Way of Love",
    hintMl: "സ്നേഹത്തിന്റെ വഴി",
  },
  {
    id: "strengthens-me",
    patterns: [/\b(?:can do all things through christ|christ who strengthens me)\b/i],
    bookSlug: "philippians",
    chapter: 4,
    verse: 13,
    hintEn: "Strength in Christ",
    hintMl: "ക്രിസ്തുവിലുള്ള ബലം",
  },
  {
    id: "work-together-good",
    patterns: [/\b(?:all things work together for good)\b/i, /സകലവും നന്മയ്ക്കായി/],
    bookSlug: "romans",
    chapter: 8,
    verse: 28,
    hintEn: "All Things for Good",
    hintMl: "എല്ലാം നന്മയ്ക്കായി",
  },
  {
    id: "great-commission",
    patterns: [/\b(?:go therefore and make disciples|great commission)\b/i],
    bookSlug: "matthew",
    chapter: 28,
    verse: 19,
    hintEn: "Great Commission",
    hintMl: "മഹാനിയോഗം",
  },
  {
    id: "created-heavens-earth",
    patterns: [/\b(?:in the beginning god created the heavens and the earth)\b/i, /ആദിയിൽ ദൈവം ആകാശവും/],
    bookSlug: "genesis",
    chapter: 1,
    verse: 1,
    hintEn: "Creation",
    hintMl: "സൃഷ്ടി",
  },
  {
    id: "mount-transfiguration",
    patterns: [/\b(?:burning bush|i am that i am)\b/i, /കത്തുന്ന മുൾപ്പടർപ്പ്/],
    bookSlug: "exodus",
    chapter: 3,
    verse: 14,
    hintEn: "Burning Bush",
    hintMl: "കത്തുന്ന മുൾപ്പടർപ്പ്",
  },
];

function replaceSpokenNumberPhrases(input: string): string {
  let out = input
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\b(?:chapter|ch\.?)\b/gi, " ")
    .replace(/\b(?:verse|verses|vs\.?|v\.?)\b/gi, ":")
    .replace(/അധ്യായം/g, " ")
    .replace(/വാക്യം|വചനം/g, ":");

  // Handle compound numbers like "twenty three" -> "23", "one hundred nineteen" -> "119"
  out = out.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[\s-]+(one|two|three|four|five|six|seven|eight|nine)\b/gi,
    (_, tens: string, ones: string) =>
      String((NUMBER_WORDS[tens.toLowerCase()] || 0) + (NUMBER_WORDS[ones.toLowerCase()] || 0))
  );

  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const isLatin = /^[a-z]+$/i.test(word);
    const re = isLatin ? new RegExp(`\\b${escaped}\\b`, "gi") : new RegExp(escaped, "g");
    out = out.replace(re, String(num));
  }

  // Normalize "23 : 1" or "1 നു 1" or "1ന്റെ 1" -> "23:1"
  out = out
    .replace(/(\d+)\s*[:]\s*(\d+)/g, "$1:$2")
    .replace(/(\d+)\s+(?:to|through)\s+(\d+)/gi, "$1-$2")
    .replace(/\s+/g, " ")
    .trim();

  return out;
}

function buildReferenceLabel(
  bookSlug: string,
  chapter: number,
  verse: number,
  endVerse?: number
): { en: string; ml: string } {
  const book = CANON_66.find((b) => b.slug === bookSlug);
  const nameEn = book?.nameEn || bookSlug;
  const nameMl = book?.nameMl || nameEn;
  const suffix = endVerse && endVerse > verse ? `:${verse}-${endVerse}` : `:${verse}`;
  return {
    en: `${nameEn} ${chapter}${suffix}`,
    ml: `${nameMl} ${chapter}${suffix}`,
  };
}

/**
 * Extracts Bible references (named citations like "Turn to Psalm 23 verse 1" or "ഉല്പത്തി 1:1")
 * and sermon story/theme cues ("shepherd boy with a sling") from speech transcripts.
 */
export function detectVoiceVerseCandidates(transcript: string): VoiceVerseCandidate[] {
  const trimmed = (transcript || "").trim();
  if (!trimmed) return [];

  const results: VoiceVerseCandidate[] = [];
  const seenKeys = new Set<string>();

  const pushCandidate = (candidate: VoiceVerseCandidate) => {
    const key = `${candidate.bookSlug}:${candidate.chapter}:${candidate.verse}:${candidate.endVerse || ""}`;
    if (seenKeys.has(key)) return;
    if (
      candidate.kind === "named" &&
      candidate.verse === 1 &&
      !candidate.endVerse &&
      results.some(
        (r) =>
          r.kind === "named" &&
          r.bookSlug === candidate.bookSlug &&
          r.chapter === candidate.chapter &&
          (r.verse > 1 || Boolean(r.endVerse))
      )
    ) {
      return;
    }
    seenKeys.add(key);
    results.push(candidate);
  };

  // 0. Dedicated Malayalam / Manglish natural-speech reference extraction
  const mlRefs = extractMalayalamBookReferences(trimmed);
  for (const ref of mlRefs) {
    const refs = buildReferenceLabel(ref.bookSlug, ref.chapter, ref.verse, ref.endVerse);
    pushCandidate({
      id: `named-${ref.bookSlug}-${ref.chapter}-${ref.verse}`,
      kind: "named",
      bookSlug: ref.bookSlug,
      chapter: ref.chapter,
      verse: ref.verse,
      endVerse: ref.endVerse,
      referenceEn: refs.en,
      referenceMl: refs.ml,
      matchedPhrase: trimmed,
    });
  }

  // 1. Direct & spoken-number reference scan (English + shorthand)
  const normalizedMl = normalizeMalayalamText(trimmed);
  const normalized = replaceSpokenNumberPhrases(normalizedMl);
  const cleanTokens = normalized
    .replace(
      /^(?:please\s+)?(?:turn\s+(?:with\s+me\s+)?to|open\s+(?:your\s+bibles?\s+)?to|read\s+from|let'?s\s+read|look\s+at|in\s+the\s+book\s+of|ദയവായി\s+വായിക്കുക|തുറക്കുക)\s+/i,
      ""
    )
    .trim();

  // Try sliding substrings so sentences like "Today let us read from Romans 8:28 together" match
  // Avoid ASCII `\b` before non-ASCII scripts like Malayalam so Unicode book names match reliably.
  const attemptQueries = [cleanTokens, normalized];
  const refMatches = cleanTokens.matchAll(
    /(?:^|\s)((?:[1-3]\s+)?[a-z\u0d00-\u0d7f]{2,24})\s+(\d{1,3})(?:\s*[:.]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?|\s+(\d{1,3}))?/gi
  );
  for (const m of refMatches) {
    const ch = m[2];
    const vStart = m[3] || m[5];
    const vEnd = m[4];
    const candidateStr = vStart
      ? `${m[1]} ${ch}:${vStart}${vEnd ? `-${vEnd}` : ""}`
      : `${m[1]} ${ch}`;
    attemptQueries.unshift(candidateStr);
  }

  for (const q of attemptQueries) {
    const parsed = parseQuickBibleJump(q, CANON_66);
    if (parsed) {
      const verse = parsed.verse ?? 1;
      const refs = buildReferenceLabel(
        parsed.book.slug,
        parsed.chapter,
        verse,
        parsed.endVerse
      );
      pushCandidate({
        id: `named-${parsed.book.slug}-${parsed.chapter}-${verse}`,
        kind: "named",
        bookSlug: parsed.book.slug,
        chapter: parsed.chapter,
        verse,
        endVerse: parsed.endVerse,
        referenceEn: refs.en,
        referenceMl: refs.ml,
        matchedPhrase: trimmed,
      });
    }
  }

  // 2. Malayalam rich sermon story, quote & theme matching (normalized Unicode + chillus)
  for (const clue of MALAYALAM_STORY_CLUES) {
    if (clue.patterns.some((re) => re.test(normalizedMl))) {
      const refs = buildReferenceLabel(
        clue.bookSlug,
        clue.chapter,
        clue.verse,
        clue.endVerse
      );
      pushCandidate({
        id: `story-${clue.id}`,
        kind: "story",
        bookSlug: clue.bookSlug,
        chapter: clue.chapter,
        verse: clue.verse,
        endVerse: clue.endVerse,
        referenceEn: refs.en,
        referenceMl: refs.ml,
        matchedPhrase: trimmed,
        hint: `${clue.hintMl} · ${clue.hintEn}`,
      });
    }
  }

  // 3. English & fallback story / semantic theme clue matching
  for (const clue of STORY_CLUES) {
    if (clue.patterns.some((re) => re.test(normalizedMl) || re.test(trimmed))) {
      const refs = buildReferenceLabel(
        clue.bookSlug,
        clue.chapter,
        clue.verse,
        clue.endVerse
      );
      pushCandidate({
        id: `story-${clue.id}`,
        kind: "story",
        bookSlug: clue.bookSlug,
        chapter: clue.chapter,
        verse: clue.verse,
        endVerse: clue.endVerse,
        referenceEn: refs.en,
        referenceMl: refs.ml,
        matchedPhrase: trimmed,
        hint: `${clue.hintEn} · ${clue.hintMl}`,
      });
    }
  }

  return results;
}

/**
 * Simple Levenshtein distance for "Did you mean...?" Bible book typo recovery.
 */
function editDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

/**
 * Suggests a likely Bible book reference when an operator types a near-miss typo
 * (e.g. "Jhon 3:16" -> "John 3:16", "Pslm 23" -> "Psalms 23", "Genisis 1" -> "Genesis 1").
 */
export function suggestBibleQueryTypoFix(rawQuery: string): string | null {
  const trimmed = (rawQuery || "").trim();
  if (trimmed.length < 3) return null;
  if (parseQuickBibleJump(trimmed, CANON_66)) return null;

  const m = trimmed.match(/^([1-3]?\s*[A-Za-z]+)(?:\s+(.+))?$/);
  if (!m) return null;

  const bookDraft = m[1].toLowerCase().replace(/\s+/g, "");
  const rest = m[2]?.trim() || "";
  if (bookDraft.length < 3) return null;

  let bestBook: (typeof CANON_66)[number] | null = null;
  let bestDist = Infinity;

  for (const book of CANON_66) {
    const cleanName = book.nameEn.toLowerCase().replace(/\s+/g, "");
    const d = editDistance(bookDraft, cleanName);
    const maxAllowed = cleanName.length <= 5 ? 2 : 3;
    if (d <= maxAllowed && d < bestDist) {
      bestDist = d;
      bestBook = book;
    }
  }

  if (!bestBook) return null;
  return rest ? `${bestBook.nameEn} ${rest}` : bestBook.nameEn;
}
