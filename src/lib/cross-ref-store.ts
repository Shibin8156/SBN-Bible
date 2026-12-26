import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { CANON_66 } from "../data/canon.ts";
import { CROSS_REFERENCES_DATA } from "../data/cross-references.ts";
import { loadBibleSearchIndex } from "./bible-search-store.ts";
import { searchBibleVerses } from "./bible-search.ts";
import {
  extractRelatedKeywords,
  getBidirectionalCuratedRefs,
} from "./verse-actions-helpers.ts";
import {
  classifyConnectionConfidence,
  findSharedConcepts,
  parseTskRangeRef,
  type DeepRelatedItem,
  type DeepRelatedResponse,
} from "./verse-related-helpers.ts";

type TskEdgeTuple = [toRef: string, votes: number];
type TskMap = Record<string, TskEdgeTuple[]>;

interface CrossRefDatabase {
  forward: TskMap;
  reverse: Map<string, TskEdgeTuple[]>;
}

let cachedDb: CrossRefDatabase | null = null;
let loadAttempted = false;

export function loadCrossRefDatabase(baseDir: string): CrossRefDatabase | null {
  if (cachedDb) return cachedDb;
  if (loadAttempted) return null;
  loadAttempted = true;

  const gzPath = path.resolve(baseDir, "data", "cross-references-tsk.json.gz");
  if (!fs.existsSync(gzPath)) {
    return null;
  }

  const compressed = fs.readFileSync(gzPath);
  const rawJson = zlib.gunzipSync(compressed).toString("utf8");
  const forward = JSON.parse(rawJson) as TskMap;

  // Build reverse citation index for high-signal bidirectional discovery
  const reverse = new Map<string, TskEdgeTuple[]>();
  for (const [fromKey, edges] of Object.entries(forward)) {
    for (const [toRef, votes] of edges) {
      if (votes < 10) continue;
      // Only index single-verse targets into reverse map to keep lookup ultra-sharp
      if (toRef.includes("-")) continue;
      const list = reverse.get(toRef);
      if (list) {
        list.push([fromKey, votes]);
      } else {
        reverse.set(toRef, [[fromKey, votes]]);
      }
    }
  }
  for (const list of reverse.values()) {
    list.sort((a, b) => b[1] - a[1]);
    if (list.length > 8) list.length = 8;
  }

  cachedDb = { forward, reverse };
  return cachedDb;
}

function getVersePairFromIndex(
  baseDir: string,
  bookId: string,
  chapter: number,
  verse: number
): { en: string; ml: string } {
  const index = loadBibleSearchIndex(baseDir);
  if (!index) return { en: "", ml: "" };
  const indices = index.chapterVerseIndices.get(`${bookId}:${chapter}`);
  if (!indices) return { en: "", ml: "" };
  for (let i = 0; i < indices.length; i++) {
    const row = index.verses[indices[i]];
    if (row.verse === verse) {
      return { en: row.textEn?.trim() || "", ml: row.textMl?.trim() || "" };
    }
  }
  return { en: "", ml: "" };
}

function getRangeTextPairFromIndex(
  baseDir: string,
  bookId: string,
  startChapter: number,
  startVerse: number,
  endChapter: number,
  endVerse: number
): { en: string; ml: string } {
  const index = loadBibleSearchIndex(baseDir);
  if (!index) return { en: "", ml: "" };

  // Cap range hydration to 4 verses for crisp readable preview snippets
  if (endChapter !== startChapter) {
    return getVersePairFromIndex(baseDir, bookId, startChapter, startVerse);
  }
  const indices = index.chapterVerseIndices.get(`${bookId}:${startChapter}`);
  if (!indices) return { en: "", ml: "" };

  const cappedEndV = Math.min(endVerse, startVerse + 3);
  const enParts: string[] = [];
  const mlParts: string[] = [];
  const showNumbers = cappedEndV > startVerse;

  for (let i = 0; i < indices.length; i++) {
    const row = index.verses[indices[i]];
    if (row.verse >= startVerse && row.verse <= cappedEndV) {
      const en = row.textEn?.trim();
      const ml = row.textMl?.trim();
      if (en) enParts.push(showNumbers ? `${row.verse} ${en}` : en);
      if (ml) mlParts.push(showNumbers ? `${row.verse} ${ml}` : ml);
    }
  }

  const suffix = endVerse > cappedEndV ? " …" : "";
  return {
    en: enParts.length > 0 ? `${enParts.join(" ")}${suffix}` : "",
    ml: mlParts.length > 0 ? `${mlParts.join(" ")}${suffix}` : "",
  };
}

export function getDeepRelatedVerses(
  baseDir: string,
  bookSlugOrId: string,
  chapter: number,
  verse: number,
  maxTotal = 28
): DeepRelatedResponse | null {
  const lower = bookSlugOrId.trim().toLowerCase();
  const book = CANON_66.find(
    (b) => b.slug.toLowerCase() === lower || b.id.toLowerCase() === lower
  );
  if (!book) return null;

  const safeCh = Math.max(1, Math.min(chapter, book.chapterCount));
  const safeV = Math.max(1, verse);
  const sourceVerseKey = `${book.id}.${safeCh}.${safeV}`;
  const sourcePair = getVersePairFromIndex(baseDir, book.id, safeCh, safeV);

  const items: DeepRelatedItem[] = [];
  const seenBaseKeys = new Set<string>([sourceVerseKey]);

  // Tier 1: Curated bilingual editorial cross-references
  const curated = getBidirectionalCuratedRefs(sourceVerseKey, CROSS_REFERENCES_DATA);
  for (const ref of curated) {
    if (seenBaseKeys.has(ref.targetVerseKey)) continue;
    seenBaseKeys.add(ref.targetVerseKey);
    const targetBook = CANON_66.find((b) => b.id === ref.targetBookId);
    const pair = getVersePairFromIndex(
      baseDir,
      ref.targetBookId,
      ref.targetChapter,
      ref.targetVerse
    );
    const shared = findSharedConcepts(sourcePair.en, pair.en, 3);
    items.push({
      id: `curated:${ref.id}`,
      source: "curated",
      direction: ref.direction,
      confidence: ref.connectionStatus === "established" ? "core" : "strong",
      votes: 999,
      targetVerseKey: ref.targetVerseKey,
      targetBookId: ref.targetBookId,
      targetBookSlug: ref.targetBookSlug,
      targetTestament: targetBook?.testament || "NT",
      targetChapter: ref.targetChapter,
      targetVerse: ref.targetVerse,
      endChapter: ref.targetChapter,
      endVerse: ref.targetVerse,
      isRange: false,
      refLabelEn: ref.targetRefLabelEn,
      refLabelMl: ref.targetRefLabelMl,
      textEn: pair.en,
      textMl: pair.ml,
      relationType: ref.relationType,
      explanationEn: ref.explanationEn,
      explanationMl: ref.explanationMl,
      sharedConcepts: shared,
    });
  }

  // Tier 2: Verified Treasury of Scripture Knowledge / OpenBible.info (CC-BY) edges
  const db = loadCrossRefDatabase(baseDir);
  if (db) {
    const rawForward = db.forward[sourceVerseKey] || [];
    const rawReverse = db.reverse.get(sourceVerseKey) || [];

    const merged: Array<{ toRef: string; votes: number; direction: "outgoing" | "incoming" }> = [
      ...rawForward.map(([toRef, votes]) => ({ toRef, votes, direction: "outgoing" as const })),
      ...rawReverse.map(([toRef, votes]) => ({ toRef, votes, direction: "incoming" as const })),
    ];
    merged.sort((a, b) => b.votes - a.votes);

    for (const edge of merged) {
      if (items.length >= maxTotal) break;
      const parsed = parseTskRangeRef(edge.toRef);
      if (!parsed || seenBaseKeys.has(parsed.baseVerseKey)) continue;
      seenBaseKeys.add(parsed.baseVerseKey);

      const pair = parsed.isRange
        ? getRangeTextPairFromIndex(
            baseDir,
            parsed.bookId,
            parsed.startChapter,
            parsed.startVerse,
            parsed.endChapter,
            parsed.endVerse
          )
        : getVersePairFromIndex(
            baseDir,
            parsed.bookId,
            parsed.startChapter,
            parsed.startVerse
          );

      const shared = findSharedConcepts(sourcePair.en, pair.en, 3);
      items.push({
        id: `tsk:${edge.direction}:${parsed.raw}`,
        source: "tsk",
        direction: edge.direction,
        confidence: classifyConnectionConfidence(edge.votes),
        votes: edge.votes,
        targetVerseKey: parsed.baseVerseKey,
        targetBookId: parsed.bookId,
        targetBookSlug: parsed.bookSlug,
        targetTestament: parsed.testament,
        targetChapter: parsed.startChapter,
        targetVerse: parsed.startVerse,
        endChapter: parsed.endChapter,
        endVerse: parsed.endVerse,
        isRange: parsed.isRange,
        refLabelEn: parsed.refLabelEn,
        refLabelMl: parsed.refLabelMl,
        textEn: pair.en,
        textMl: pair.ml,
        sharedConcepts: shared,
      });
    }
  }

  // Tier 3: Smart Scripture keyword echoes (guarantees even obscure verses have rich links)
  const index = loadBibleSearchIndex(baseDir);
  if (index && items.length < 12) {
    const keywords = extractRelatedKeywords(sourcePair.en || sourcePair.ml, 4);
    const echoScore = new Map<
      string,
      { bookId: string; bookSlug: string; testament: "OT" | "NT"; ch: number; v: number; refEn: string; refMl: string; en: string; ml: string; hits: number; score: number }
    >();

    for (const kw of keywords) {
      const res = searchBibleVerses(index, { query: kw, scope: "all", limit: 10 });
      for (const hit of res.items) {
        if (seenBaseKeys.has(hit.verseKey)) continue;
        const prev = echoScore.get(hit.verseKey);
        if (prev) {
          prev.hits += 1;
          prev.score += hit.score;
        } else {
          echoScore.set(hit.verseKey, {
            bookId: hit.bookId,
            bookSlug: hit.bookSlug,
            testament: hit.testament,
            ch: hit.chapter,
            v: hit.verse,
            refEn: hit.referenceEn,
            refMl: hit.referenceMl,
            en: hit.textEn,
            ml: hit.textMl,
            hits: 1,
            score: hit.score,
          });
        }
      }
    }

    const rankedEchoes = Array.from(echoScore.entries())
      .sort(([, a], [, b]) => {
        if (b.hits !== a.hits) return b.hits - a.hits;
        return b.score - a.score;
      })
      .slice(0, Math.max(0, 12 - items.length));

    for (const [vKey, e] of rankedEchoes) {
      if (seenBaseKeys.has(vKey)) continue;
      seenBaseKeys.add(vKey);
      items.push({
        id: `echo:${vKey}`,
        source: "echo",
        direction: "thematic",
        confidence: e.hits >= 2 ? "strong" : "supporting",
        votes: e.hits,
        targetVerseKey: vKey,
        targetBookId: e.bookId,
        targetBookSlug: e.bookSlug,
        targetTestament: e.testament,
        targetChapter: e.ch,
        targetVerse: e.v,
        endChapter: e.ch,
        endVerse: e.v,
        isRange: false,
        refLabelEn: e.refEn,
        refLabelMl: e.refMl,
        textEn: e.en,
        textMl: e.ml,
        sharedConcepts: findSharedConcepts(sourcePair.en, e.en, 3),
      });
    }
  }

  // Compute live cluster theme tags across the verified connections
  const themeFreq = new Map<string, number>();
  for (const item of items) {
    for (const c of item.sharedConcepts) {
      themeFreq.set(c, (themeFreq.get(c) || 0) + 1);
    }
  }
  const topThemes = Array.from(themeFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);

  const counts = {
    total: items.length,
    curated: items.filter((i) => i.source === "curated").length,
    tsk: items.filter((i) => i.source === "tsk").length,
    echo: items.filter((i) => i.source === "echo").length,
    ot: items.filter((i) => i.targetTestament === "OT").length,
    nt: items.filter((i) => i.targetTestament === "NT").length,
    sameBook: items.filter((i) => i.targetBookId === book.id).length,
    otherBooks: items.filter((i) => i.targetBookId !== book.id).length,
  };

  return {
    sourceVerseKey,
    sourceBookId: book.id,
    sourceBookSlug: book.slug,
    sourceChapter: safeCh,
    sourceVerse: safeV,
    sourceRefLabelEn: `${book.nameEn} ${safeCh}:${safeV}`,
    sourceRefLabelMl: `${book.nameMl} ${safeCh}:${safeV}`,
    sourceTextEn: sourcePair.en,
    sourceTextMl: sourcePair.ml,
    counts,
    topThemes,
    attribution: "Treasury of Scripture Knowledge · OpenBible.info (CC BY 4.0)",
    items,
  };
}
