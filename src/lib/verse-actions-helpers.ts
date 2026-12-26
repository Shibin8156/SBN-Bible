import { CANON_66 } from "../data/canon.ts";
import type { CrossReferenceEntry, Locale } from "../types/bible.ts";

export type ShareAspectRatio = "square" | "story" | "wide";

export interface NormalizedRelatedRef {
  id: string;
  direction: "outgoing" | "incoming";
  targetVerseKey: string;
  targetBookId: string;
  targetBookSlug: string;
  targetChapter: number;
  targetVerse: number;
  targetRefLabelEn: string;
  targetRefLabelMl: string;
  relationType: CrossReferenceEntry["relationType"];
  connectionStatus: CrossReferenceEntry["connectionStatus"];
  explanationEn: string;
  explanationMl: string;
  sourceName: string;
}

export interface DiffToken {
  text: string;
  isDifferent: boolean;
}

export interface MultiVersionCopyEntry {
  code: string;
  text: string;
}

const EN_STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "have", "has", "had",
  "was", "were", "are", "been", "being", "will", "would", "shall", "should",
  "could", "can", "may", "might", "must", "not", "but", "into", "unto", "upon",
  "about", "over", "under", "after", "before", "between", "through", "during",
  "without", "again", "then", "than", "when", "where", "which", "while", "what",
  "who", "whom", "whose", "they", "them", "their", "theirs", "there", "these",
  "those", "your", "yours", "yourself", "our", "ours", "him", "his", "himself",
  "her", "hers", "herself", "its", "itself", "you", "said", "says", "say", "saying",
  "come", "came", "went", "going", "also", "all", "any", "each", "both", "more",
  "most", "some", "such", "only", "own", "same", "just", "very", "now", "here",
  "one", "two", "out", "off", "down", "back", "still", "even", "because", "because",
  "therefor", "therefore", "thus", "unto", "thee", "thou", "thy", "thine", "hath",
  "doth", "ye", "shalt", "did", "does", "done", "let", "made", "make", "take",
  "took", "give", "gave", "put", "saw", "seen", "see", "got", "get", "know",
  "knew", "like", "man", "men", "well", "way", "day", "things", "thing",
]);

const ML_STOP_WORDS = new Set([
  "അവൻ", "അവൾ", "അവർ", "അതു", "അത്", "ഇതു", "ഇത്", "എന്ന", "എന്നു", "എന്ന്",
  "എന്റെ", "നിന്റെ", "അവന്റെ", "അവരുടെ", "തന്റെ", "നമ്മുടെ", "നിങ്ങളുടെ",
  "ഞാൻ", "നീ", "നാം", "നിങ്ങൾ", "ഒരു", "ആ", "ഈ", "ഉം", "ആണ്", "ആകുന്നു",
  "ആയിരുന്നു", "ഉണ്ടു", "ഉണ്ട്", "ഇല്ല", "അല്ല", "അപ്പോൾ", "എന്നാൽ", "പക്ഷേ",
  "പോലെ", "വേണ്ടി", "കൂടെ", "നിന്നു", "നിന്ന്", "വരെ", "കുറിച്ചു", "കുറിച്ച്",
  "പറഞ്ഞു", "പറയുന്നു", "ചെയ്തു", "വന്നു", "പോയി", "കൊണ്ടു", "കൊണ്ട്", "ആയി",
  "ആകയാൽ", "അതിനാൽ", "അതിനു", "തന്നെ", "എല്ലാം", "ഏവരും", "ആരും", "മറ്റു",
  "ഇങ്ങനെ", "എങ്ങനെ", "അവിടെ", "ഇവിടെ", "നിന്നും", "അവനോടു", "അവരോടു", "അവളോടു",
]);

function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .trim();
}

export function extractRelatedKeywords(text: string, maxTerms = 3): string[] {
  if (!text || maxTerms <= 0) return [];
  const rawTokens = text.split(/\s+/);
  const seen = new Set<string>();
  const scored: Array<{ word: string; score: number }> = [];

  for (const raw of rawTokens) {
    const cleaned = normalizeToken(raw);
    if (!cleaned || seen.has(cleaned)) continue;
    const hasMl = /[\u0D00-\u0D7F]/.test(cleaned);
    const minLen = hasMl ? 3 : 4;
    if (cleaned.length < minLen) continue;
    if (hasMl ? ML_STOP_WORDS.has(cleaned) : EN_STOP_WORDS.has(cleaned)) continue;
    seen.add(cleaned);

    // Prefer distinctive, slightly longer content words over short generic terms.
    const lengthBonus = Math.min(cleaned.length, 14);
    const scriptBonus = hasMl ? 2 : 0;
    scored.push({ word: cleaned, score: lengthBonus + scriptBonus });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxTerms)
    .map((item) => item.word);
}

function parseVerseKey(verseKey: string): { bookId: string; chapter: number; verse: number } | null {
  const parts = verseKey.split(".");
  if (parts.length !== 3) return null;
  const chapter = Number(parts[1]);
  const verse = Number(parts[2]);
  if (!parts[0] || !Number.isFinite(chapter) || !Number.isFinite(verse)) return null;
  return { bookId: parts[0], chapter, verse };
}

export function getBidirectionalCuratedRefs(
  verseKey: string,
  entries: CrossReferenceEntry[]
): NormalizedRelatedRef[] {
  if (!verseKey) return [];
  const result: NormalizedRelatedRef[] = [];
  const seenTargetKeys = new Set<string>();

  for (const xr of entries) {
    if (xr.fromVerseKey === verseKey) {
      const parsed = parseVerseKey(xr.toVerseKey);
      const book =
        CANON_66.find((b) => b.slug === xr.toBookSlug) ||
        (parsed ? CANON_66.find((b) => b.id === parsed.bookId) : undefined);
      if (!book || seenTargetKeys.has(xr.toVerseKey)) continue;
      seenTargetKeys.add(xr.toVerseKey);
      result.push({
        id: `${xr.id}:out`,
        direction: "outgoing",
        targetVerseKey: xr.toVerseKey,
        targetBookId: book.id,
        targetBookSlug: book.slug,
        targetChapter: xr.toChapter,
        targetVerse: xr.toVerse,
        targetRefLabelEn: xr.toRefLabelEn,
        targetRefLabelMl: xr.toRefLabelMl,
        relationType: xr.relationType,
        connectionStatus: xr.connectionStatus,
        explanationEn: xr.explanationEn,
        explanationMl: xr.explanationMl,
        sourceName: xr.sourceName,
      });
    } else if (xr.toVerseKey === verseKey) {
      const parsed = parseVerseKey(xr.fromVerseKey);
      if (!parsed || seenTargetKeys.has(xr.fromVerseKey)) continue;
      const book = CANON_66.find((b) => b.id === parsed.bookId);
      if (!book) continue;
      seenTargetKeys.add(xr.fromVerseKey);
      result.push({
        id: `${xr.id}:in`,
        direction: "incoming",
        targetVerseKey: xr.fromVerseKey,
        targetBookId: book.id,
        targetBookSlug: book.slug,
        targetChapter: parsed.chapter,
        targetVerse: parsed.verse,
        targetRefLabelEn: `${book.nameEn} ${parsed.chapter}:${parsed.verse}`,
        targetRefLabelMl: `${book.nameMl} ${parsed.chapter}:${parsed.verse}`,
        relationType: xr.relationType,
        connectionStatus: xr.connectionStatus,
        explanationEn: xr.explanationEn,
        explanationMl: xr.explanationMl,
        sourceName: xr.sourceName,
      });
    }
  }

  return result;
}

export function computeWordDiffTokens(baseText: string, compareText: string): DiffToken[] {
  if (!compareText.trim()) return [];
  const baseWords = new Set(
    baseText
      .split(/\s+/)
      .map((w) => normalizeToken(w))
      .filter(Boolean)
  );

  return compareText
    .split(/(\s+)/)
    .filter((segment) => segment.length > 0)
    .map((segment) => {
      if (/^\s+$/.test(segment)) {
        return { text: segment, isDifferent: false };
      }
      const norm = normalizeToken(segment);
      if (!norm) {
        return { text: segment, isDifferent: false };
      }
      return { text: segment, isDifferent: !baseWords.has(norm) };
    });
}

export function getShareCanvasDimensions(aspect: ShareAspectRatio): {
  width: number;
  height: number;
} {
  switch (aspect) {
    case "story":
      return { width: 1080, height: 1920 };
    case "wide":
      return { width: 1600, height: 900 };
    case "square":
    default:
      return { width: 1080, height: 1080 };
  }
}

export function wrapCanvasText(
  measureWidth: (text: string) => number,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n+/);
  const allLines: string[] = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (measureWidth(candidate) > maxWidth && currentLine) {
        allLines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = candidate;
      }
    }

    if (currentLine) {
      allLines.push(currentLine);
    }
  }

  return allLines;
}

export function formatMultiVersionCopyText(
  refLabel: string,
  entries: MultiVersionCopyEntry[],
  locale: Locale = "en"
): string {
  const header =
    locale === "ml"
      ? `${refLabel} — വിവർത്തന താരതമ്യം`
      : `${refLabel} — Version Comparison`;
  const body = entries
    .filter((e) => e.text.trim().length > 0)
    .map((e) => `[${e.code}] ${e.text.trim()}`)
    .join("\n\n");
  return body ? `${header}\n\n${body}` : header;
}
