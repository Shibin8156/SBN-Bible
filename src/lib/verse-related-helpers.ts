import { CANON_66 } from "../data/canon.ts";
import type { CrossReferenceEntry } from "../types/bible.ts";
import { extractRelatedKeywords } from "./verse-actions-helpers.ts";

export type ConnectionConfidence = "core" | "strong" | "supporting";
export type RelatedItemSource = "curated" | "tsk" | "echo";
export type RelatedDirection = "outgoing" | "incoming" | "thematic";

export interface ParsedTskRef {
  raw: string;
  bookId: string;
  bookSlug: string;
  testament: "OT" | "NT";
  startChapter: number;
  startVerse: number;
  endChapter: number;
  endVerse: number;
  baseVerseKey: string;
  refLabelEn: string;
  refLabelMl: string;
  isRange: boolean;
}

export interface DeepRelatedItem {
  id: string;
  source: RelatedItemSource;
  direction: RelatedDirection;
  confidence: ConnectionConfidence;
  votes: number;
  targetVerseKey: string;
  targetBookId: string;
  targetBookSlug: string;
  targetTestament: "OT" | "NT";
  targetChapter: number;
  targetVerse: number;
  endChapter: number;
  endVerse: number;
  isRange: boolean;
  refLabelEn: string;
  refLabelMl: string;
  textEn: string;
  textMl: string;
  relationType?: CrossReferenceEntry["relationType"];
  explanationEn?: string;
  explanationMl?: string;
  sharedConcepts: string[];
}

export interface DeepRelatedCounts {
  total: number;
  curated: number;
  tsk: number;
  echo: number;
  ot: number;
  nt: number;
  sameBook: number;
  otherBooks: number;
}

export interface DeepRelatedResponse {
  sourceVerseKey: string;
  sourceBookId: string;
  sourceBookSlug: string;
  sourceChapter: number;
  sourceVerse: number;
  sourceRefLabelEn: string;
  sourceRefLabelMl: string;
  sourceTextEn: string;
  sourceTextMl: string;
  counts: DeepRelatedCounts;
  topThemes: string[];
  attribution: string;
  items: DeepRelatedItem[];
}

export interface RelatedTrailNode {
  bookSlug: string;
  bookId: string;
  chapter: number;
  verse: number;
  verseKey: string;
  refLabelEn: string;
  refLabelMl: string;
}

export function classifyConnectionConfidence(votes: number): ConnectionConfidence {
  if (votes >= 100) return "core";
  if (votes >= 25) return "strong";
  return "supporting";
}

export function parseTskRangeRef(raw: string): ParsedTskRef | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const dashIdx = trimmed.indexOf("-");
  const startPart = dashIdx >= 0 ? trimmed.slice(0, dashIdx) : trimmed;
  const endPart = dashIdx >= 0 ? trimmed.slice(dashIdx + 1) : "";

  const startPieces = startPart.split(".");
  if (startPieces.length !== 3) return null;
  const bookId = startPieces[0];
  const startChapter = Number(startPieces[1]);
  const startVerse = Number(startPieces[2]);
  if (!bookId || !Number.isFinite(startChapter) || !Number.isFinite(startVerse)) {
    return null;
  }

  const book = CANON_66.find((b) => b.id === bookId);
  if (!book) return null;

  let endChapter = startChapter;
  let endVerse = startVerse;
  if (endPart) {
    const endPieces = endPart.split(".");
    if (endPieces.length === 1) {
      const parsedEndV = Number(endPieces[0]);
      if (Number.isFinite(parsedEndV) && parsedEndV >= startVerse) {
        endVerse = parsedEndV;
      }
    } else if (endPieces.length === 2) {
      const parsedEndC = Number(endPieces[0]);
      const parsedEndV = Number(endPieces[1]);
      if (Number.isFinite(parsedEndC) && Number.isFinite(parsedEndV)) {
        endChapter = parsedEndC;
        endVerse = parsedEndV;
      }
    }
  }

  const isRange = endChapter !== startChapter || endVerse !== startVerse;
  const suffixEn = !isRange
    ? `${startChapter}:${startVerse}`
    : endChapter === startChapter
      ? `${startChapter}:${startVerse}–${endVerse}`
      : `${startChapter}:${startVerse}–${endChapter}:${endVerse}`;

  return {
    raw: trimmed,
    bookId: book.id,
    bookSlug: book.slug,
    testament: book.testament,
    startChapter,
    startVerse,
    endChapter,
    endVerse,
    baseVerseKey: `${book.id}.${startChapter}.${startVerse}`,
    refLabelEn: `${book.nameEn} ${suffixEn}`,
    refLabelMl: `${book.nameMl} ${suffixEn}`,
    isRange,
  };
}

function normalizeConceptToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")
    .trim();
}

/**
 * Simple light stemming so "loved"/"love"/"loves", "drinks"/"drink", "water"/"waters" match cleanly.
 */
function stemEnglishWord(word: string): string {
  if (word.length <= 4) return word;
  if (word.endsWith("ies") && word.length > 5) return `${word.slice(0, -3)}y`;
  if (word.endsWith("eth") && word.length > 5) return word.slice(0, -3);
  if (word.endsWith("ing") && word.length > 6) return word.slice(0, -3);
  if (word.endsWith("ed") && word.length > 5) return word.slice(0, -2);
  if (word.endsWith("es") && word.length > 5) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 4) return word.slice(0, -1);
  return word;
}

export function findSharedConcepts(
  sourceText: string,
  targetText: string,
  maxConcepts = 3
): string[] {
  if (!sourceText || !targetText || maxConcepts <= 0) return [];
  const sourceKeywords = extractRelatedKeywords(sourceText, 12);
  if (sourceKeywords.length === 0) return [];

  const targetStems = new Set(
    targetText
      .split(/\s+/)
      .map((w) => {
        const clean = normalizeConceptToken(w);
        if (!clean) return "";
        return /[\u0D00-\u0D7F]/.test(clean) ? clean : stemEnglishWord(clean);
      })
      .filter(Boolean)
  );

  const matched: string[] = [];
  const seen = new Set<string>();
  for (const kw of sourceKeywords) {
    const isMl = /[\u0D00-\u0D7F]/.test(kw);
    const stem = isMl ? kw : stemEnglishWord(kw);
    if (seen.has(stem)) continue;
    if (targetStems.has(stem) || (!isMl && targetStems.has(kw))) {
      seen.add(stem);
      matched.push(kw);
      if (matched.length >= maxConcepts) break;
    }
  }
  return matched;
}

export function pushRelatedTrail(
  trail: RelatedTrailNode[],
  nextNode: RelatedTrailNode,
  maxDepth = 8
): RelatedTrailNode[] {
  const existingIdx = trail.findIndex((n) => n.verseKey === nextNode.verseKey);
  if (existingIdx >= 0) {
    return trail.slice(0, existingIdx + 1);
  }
  const appended = [...trail, nextNode];
  if (appended.length > maxDepth) {
    return appended.slice(appended.length - maxDepth);
  }
  return appended;
}

export function popRelatedTrail(trail: RelatedTrailNode[]): RelatedTrailNode[] {
  if (trail.length <= 1) return trail;
  return trail.slice(0, -1);
}
