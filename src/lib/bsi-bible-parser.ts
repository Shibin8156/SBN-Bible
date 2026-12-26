import { CANON_66 } from "../data/canon.ts";
import type { VerseEntry } from "../types/bible.ts";

export interface ImportedChapterBatch {
  bookId: string;
  chapter: number;
  verses: VerseEntry[];
}

export interface ParsedImportBundle {
  translationId?: string;
  chapters: ImportedChapterBatch[];
  totalVerses: number;
}

type ApiBibleNode = {
  name?: string;
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  items?: ApiBibleNode[];
};

const VALID_BOOK_IDS = new Set(CANON_66.map((b) => b.id.toUpperCase()));

function normalizeBookId(raw?: string): string | null {
  if (!raw) return null;
  const clean = raw.trim().toUpperCase();
  if (VALID_BOOK_IDS.has(clean)) return clean;
  const found = CANON_66.find(
    (b) =>
      b.id.toUpperCase() === clean ||
      b.slug.toLowerCase() === clean.toLowerCase() ||
      b.nameEn.toLowerCase() === clean.toLowerCase()
  );
  return found ? found.id : null;
}

function cleanUsfmText(input: string): string {
  return input
    // Remove footnote & cross-reference blocks \f ... \f* and \x ... \x*
    .replace(/\\f\b[\s\S]*?\\f\*/g, " ")
    .replace(/\\x\b[\s\S]*?\\x\*/g, " ")
    // Remove inline attribute pipe metadata like |strong="G1234" before closing tag
    .replace(/\|[^\\*\n]+(?=(\\[a-zA-Z0-9+]+\*))?/g, "")
    // Strip USFM closing tags (\w*, \add*, \nd*, etc.) and opening markers (\w, \p, \q1, etc.)
    .replace(/\\[a-zA-Z0-9+]+\*/g, "")
    .replace(/\\[a-zA-Z0-9+]+\s?/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses API.Bible JSON chapter payloads (`content` tree or plain HTML/text fallback)
 * into normalized VerseEntry records.
 */
export function parseApiBibleChapterPayload(
  payload: unknown,
  bookId: string,
  chapter: number
): VerseEntry[] {
  if (!payload || typeof payload !== "object") return [];
  const root = payload as { data?: { content?: unknown } };
  const content = root.data?.content;

  const verseBuckets = new Map<number, { parts: string[]; heading?: string }>();
  let pendingHeading: string | undefined;

  function appendVerseText(verseNum: number, text: string) {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean) return;
    const existing = verseBuckets.get(verseNum);
    if (existing) {
      existing.parts.push(clean);
    } else {
      verseBuckets.set(verseNum, {
        parts: [clean],
        ...(pendingHeading ? { heading: pendingHeading } : {}),
      });
      pendingHeading = undefined;
    }
  }

  function extractPlainText(node: ApiBibleNode): string {
    if (typeof node.text === "string") return node.text;
    if (!Array.isArray(node.items)) return "";
    return node.items.map(extractPlainText).join("");
  }

  function walk(node: ApiBibleNode, activeVerse: number | null) {
    const style = typeof node.attrs?.style === "string" ? node.attrs.style : "";
    if (
      node.type === "tag" &&
      node.name === "para" &&
      /^(s\d*|ms\d*|mr|d)$/.test(style)
    ) {
      const heading = extractPlainText(node).replace(/\s+/g, " ").trim();
      if (heading) pendingHeading = heading;
      return;
    }

    if (node.type === "tag" && node.name === "verse") {
      const numRaw = node.attrs?.number ?? node.attrs?.sid;
      let parsedNum: number | null = null;
      if (typeof numRaw === "number" && Number.isFinite(numRaw)) {
        parsedNum = numRaw;
      } else if (typeof numRaw === "string") {
        const match = numRaw.match(/(\d+)$/);
        if (match) parsedNum = parseInt(match[1], 10);
      }
      const nextVerse = parsedNum ?? activeVerse;
      if (Array.isArray(node.items)) {
        for (const child of node.items) {
          walk(child, nextVerse);
        }
      }
      return;
    }

    if (typeof node.text === "string") {
      if (activeVerse !== null && activeVerse > 0) {
        appendVerseText(activeVerse, node.text);
      }
      return;
    }

    let currentVerse = activeVerse;
    if (Array.isArray(node.items)) {
      for (const child of node.items) {
        if (child.type === "tag" && child.name === "verse") {
          const rawNum = child.attrs?.number;
          if (typeof rawNum === "string" || typeof rawNum === "number") {
            const num = parseInt(String(rawNum), 10);
            if (Number.isFinite(num) && num > 0) {
              currentVerse = num;
              continue;
            }
          }
          if (Array.isArray(child.items) && child.items.length > 0) {
            walk(child, currentVerse);
          }
          continue;
        }
        walk(child, currentVerse);
      }
    }
  }

  if (Array.isArray(content)) {
    for (const node of content as ApiBibleNode[]) {
      walk(node, null);
    }
  } else if (typeof content === "string") {
    const stripped = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const verseMatches = [...stripped.matchAll(/(\d+)\s+([^0-9]+?)(?=(?:\s+\d+\s)|$)/g)];
    for (const match of verseMatches) {
      const vNum = parseInt(match[1], 10);
      if (Number.isFinite(vNum) && vNum > 0) {
        appendVerseText(vNum, match[2]);
      }
    }
  }

  return Array.from(verseBuckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([verse, bucket]) => ({
      verse,
      verseKey: `${bookId}.${chapter}.${verse}`,
      text: bucket.parts.join(" ").replace(/\s+/g, " ").trim(),
      ...(bucket.heading ? { sectionHeading: bucket.heading } : {}),
    }));
}

/**
 * Parses either a JSON Scripture bundle or a USFM (.usfm/.sfm) text file
 * into chapter-grouped VerseEntry batches ready for IndexedDB caching.
 */
export function parseImportedBibleFile(
  rawText: string,
  fallbackTranslationId = "ml-bsi"
): ParsedImportBundle | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // 1. JSON formats
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as
        | {
            translationId?: string;
            verses?: Array<{
              bookId?: string;
              book?: string;
              chapter: number;
              verse: number;
              text: string;
              sectionHeading?: string;
            }>;
          }
        | Array<{
            bookId?: string;
            book?: string;
            chapter: number;
            verse: number;
            text: string;
            sectionHeading?: string;
          }>;

      const list = Array.isArray(parsed) ? parsed : parsed.verses;
      const translationId =
        (!Array.isArray(parsed) && parsed.translationId) || fallbackTranslationId;

      if (!Array.isArray(list) || list.length === 0) return null;

      const grouped = new Map<string, ImportedChapterBatch>();
      let totalVerses = 0;

      for (const item of list) {
        const bId = normalizeBookId(item.bookId || item.book);
        const ch = Number(item.chapter);
        const vNum = Number(item.verse);
        const text = typeof item.text === "string" ? item.text.replace(/\s+/g, " ").trim() : "";
        if (!bId || !Number.isFinite(ch) || ch <= 0 || !Number.isFinite(vNum) || vNum <= 0 || !text) {
          continue;
        }
        const key = `${bId}:${ch}`;
        const batch = grouped.get(key) || { bookId: bId, chapter: ch, verses: [] };
        batch.verses.push({
          verse: vNum,
          verseKey: `${bId}.${ch}.${vNum}`,
          text,
          ...(item.sectionHeading ? { sectionHeading: item.sectionHeading.trim() } : {}),
        });
        grouped.set(key, batch);
        totalVerses += 1;
      }

      if (totalVerses === 0) return null;
      return {
        translationId,
        chapters: Array.from(grouped.values()),
        totalVerses,
      };
    } catch {
      return null;
    }
  }

  // 2. USFM (.usfm / .sfm) format
  if (/\\(?:id|c|v)\s+/.test(trimmed)) {
    const lines = trimmed.split(/\r?\n/);
    let currentBookId: string | null = null;
    let currentChapter = 0;
    let currentVerse = 0;
    let pendingHeading: string | undefined;
    const chaptersMap = new Map<string, ImportedChapterBatch>();
    let totalVerses = 0;

    const pushOrAppendVerse = (verseNum: number, rawSegment: string) => {
      if (!currentBookId || currentChapter <= 0 || verseNum <= 0) return;
      const text = cleanUsfmText(rawSegment);
      if (!text) return;
      const key = `${currentBookId}:${currentChapter}`;
      const batch = chaptersMap.get(key) || {
        bookId: currentBookId,
        chapter: currentChapter,
        verses: [],
      };
      const existing = batch.verses.find((v) => v.verse === verseNum);
      if (existing) {
        existing.text = `${existing.text} ${text}`.replace(/\s+/g, " ").trim();
      } else {
        batch.verses.push({
          verse: verseNum,
          verseKey: `${currentBookId}.${currentChapter}.${verseNum}`,
          text,
          ...(pendingHeading ? { sectionHeading: pendingHeading } : {}),
        });
        pendingHeading = undefined;
        totalVerses += 1;
      }
      chaptersMap.set(key, batch);
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const idMatch = line.match(/^\\id\s+([A-Za-z0-9]+)/);
      if (idMatch) {
        currentBookId = normalizeBookId(idMatch[1]);
        currentChapter = 0;
        currentVerse = 0;
        continue;
      }

      const chapMatch = line.match(/^\\c\s+(\d+)/);
      if (chapMatch) {
        currentChapter = parseInt(chapMatch[1], 10);
        currentVerse = 0;
        pendingHeading = undefined;
        continue;
      }

      const headingMatch = line.match(/^\\(?:s\d*|ms\d*)\s+(.+)$/);
      if (headingMatch) {
        pendingHeading = cleanUsfmText(headingMatch[1]);
        continue;
      }

      const verseMatch = line.match(/^\\v\s+(\d+)(?:-\d+)?\s+([\s\S]+)$/);
      if (verseMatch) {
        currentVerse = parseInt(verseMatch[1], 10);
        pushOrAppendVerse(currentVerse, verseMatch[2]);
        continue;
      }

      // Continuation paragraph lines inside active verse
      if (currentVerse > 0 && /^\\(?:p|q\d*|m|li\d*|pi\d*)\b/.test(line)) {
        const rest = line.replace(/^\\[a-zA-Z0-9]+\s*/, "");
        if (rest) pushOrAppendVerse(currentVerse, rest);
      } else if (currentVerse > 0 && !line.startsWith("\\")) {
        pushOrAppendVerse(currentVerse, line);
      }
    }

    if (totalVerses === 0) return null;
    return {
      translationId: fallbackTranslationId,
      chapters: Array.from(chaptersMap.values()),
      totalVerses,
    };
  }

  return null;
}
