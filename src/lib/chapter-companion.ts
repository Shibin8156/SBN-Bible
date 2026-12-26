import { CANON_66 } from "../data/canon";
import { CANON_ARCHIVE } from "../data/canon-archive";
import { CROSS_REFERENCES_DATA } from "../data/cross-references";
import {
  BOOK_ENCYCLOPEDIA,
  CHARACTERS_DATA,
  PLACES_DATA,
  type BookEncyclopediaItem,
  type CharacterProfile,
  type PlaceData,
} from "../data/encyclopedia";
import { ORIGINAL_WORDS_DATA } from "../data/original-words";
import { ALL_PATTERN_STUDIES } from "../data/patterns-data";
import type {
  CanonBook,
  Locale,
  OriginalWordEntry,
  VerseEntry,
} from "../types/bible";
import type { MeasurementEntry } from "../types/measurements";
import { extractEntitiesFromTexts, findVerseEntities } from "./verse-entities";

export interface ChapterMainPoint {
  id: string;
  verse: number;
  heading: string;
  excerpt: string;
  kind: "heading" | "milestone";
}

export interface ChapterCharacterMention {
  profile: CharacterProfile;
  verseNumbers: number[];
  isBookContext: boolean;
}

export interface ChapterPlaceMention {
  place: PlaceData;
  verseNumbers: number[];
  isBookContext: boolean;
}

export interface ChapterLinkingVerse {
  id: string;
  sourceVerse?: number;
  targetBookSlug: string;
  targetChapter: number;
  targetVerse: number;
  refLabelEn: string;
  refLabelMl: string;
  relationType: string;
  explanationEn: string;
  explanationMl: string;
  isBookLevel?: boolean;
}

export interface ChapterPatternLink {
  id: string;
  titleEn: string;
  titleMl: string;
  mainPassageRef: string;
}

export interface ChapterMapPin {
  place: PlaceData;
  x: number;
  y: number;
  verseNumbers: number[];
  isBookContext: boolean;
}

export interface ChapterMapProjection {
  scope: "levant" | "mediterranean";
  pins: ChapterMapPin[];
}

export interface ChapterCompanionData {
  bookOverview: {
    authorEn: string;
    authorMl: string;
    eraLabel: string;
    originalTitle: string;
    synopsisEn: string;
    synopsisMl: string;
    themesEn: string[];
    themesMl: string[];
    outlineEn: string[];
    encyclopedia?: BookEncyclopediaItem;
  };
  mainPoints: ChapterMainPoint[];
  characters: ChapterCharacterMention[];
  places: ChapterPlaceMention[];
  mapProjection: ChapterMapProjection;
  linkingVerses: ChapterLinkingVerse[];
  originalWords: OriginalWordEntry[];
  measurements: MeasurementEntry[];
  relatedPatterns: ChapterPatternLink[];
}

const BOOK_BY_ID = new Map<string, CanonBook>(CANON_66.map((b) => [b.id, b]));
const CHARACTER_BY_ID = new Map<string, CharacterProfile>(
  CHARACTERS_DATA.map((c) => [c.id, c])
);
const PLACE_BY_ID = new Map<string, PlaceData>(PLACES_DATA.map((p) => [p.id, p]));

const BOOK_DEFAULT_CHARACTERS: Record<string, string[]> = {
  GEN: ["abraham", "jacob", "joseph"],
  EXO: ["moses"],
  LEV: ["moses"],
  NUM: ["moses"],
  DEU: ["moses"],
  JOS: ["joshua"],
  JDG: ["deborah", "gideon"],
  RUT: ["ruth"],
  "1SA": ["samuel", "david"],
  "2SA": ["david"],
  "1KI": ["solomon", "elijah"],
  "2KI": ["elijah"],
  PSA: ["david"],
  PRO: ["solomon"],
  ECC: ["solomon"],
  SNG: ["solomon"],
  ISA: ["isaiah"],
  JER: ["jeremiah"],
  LAM: ["jeremiah"],
  EZK: ["ezekiel"],
  DAN: ["daniel"],
  JON: ["jonah"],
  EST: ["esther"],
  EZR: ["ezra"],
  NEH: ["nehemiah"],
  JOB: ["job"],
  MAT: ["jesus", "peter"],
  MRK: ["jesus", "peter"],
  LUK: ["jesus", "mary-mother"],
  JHN: ["jesus", "john"],
  ACT: ["peter", "paul"],
  ROM: ["paul"],
  "1CO": ["paul"],
  "2CO": ["paul"],
  GAL: ["paul"],
  EPH: ["paul"],
  PHP: ["paul"],
  COL: ["paul"],
  "1TH": ["paul"],
  "2TH": ["paul"],
  "1TI": ["paul", "timothy"],
  "2TI": ["paul", "timothy"],
  TIT: ["paul"],
  PHM: ["paul"],
  HEB: ["jesus"],
  JAS: ["jesus"],
  "1PE": ["peter"],
  "2PE": ["peter"],
  "1JN": ["john", "jesus"],
  "2JN": ["john"],
  "3JN": ["john"],
  JUD: ["jesus"],
  REV: ["john", "jesus"],
};

const BOOK_DEFAULT_PLACES: Record<string, string[]> = {
  GEN: ["ur", "bethel", "hebron"],
  EXO: ["sinai"],
  LEV: ["sinai"],
  NUM: ["sinai"],
  DEU: ["jordan-river"],
  JOS: ["jericho", "shiloh"],
  JDG: ["shiloh"],
  RUT: ["bethlehem"],
  "1SA": ["shiloh", "bethlehem"],
  "2SA": ["jerusalem", "hebron"],
  "1KI": ["jerusalem", "mount-carmel"],
  "2KI": ["samaria-city", "jerusalem"],
  EZR: ["babylon", "jerusalem"],
  NEH: ["susa", "jerusalem"],
  EST: ["susa"],
  PSA: ["jerusalem"],
  PRO: ["jerusalem"],
  ISA: ["jerusalem"],
  JER: ["jerusalem", "babylon"],
  LAM: ["jerusalem"],
  EZK: ["babylon"],
  DAN: ["babylon"],
  JON: ["nineveh", "joppa"],
  MAT: ["bethlehem", "capernaum", "jerusalem"],
  MRK: ["capernaum", "sea-of-galilee", "jerusalem"],
  LUK: ["nazareth", "bethlehem", "jerusalem"],
  JHN: ["jerusalem", "capernaum", "sychar"],
  ACT: ["jerusalem", "antioch", "rome"],
  ROM: ["rome", "corinth"],
  "1CO": ["corinth", "ephesus"],
  "2CO": ["corinth"],
  GAL: ["antioch"],
  EPH: ["ephesus"],
  PHP: ["philippi"],
  COL: ["colossae"],
  "1TH": ["thessalonica"],
  "2TH": ["thessalonica"],
  "1TI": ["ephesus"],
  "2TI": ["rome", "ephesus"],
  REV: ["patmos", "ephesus", "smyrna"],
};

export function parseVerseKeyParts(
  verseKey: string
): { book: CanonBook; chapter: number; verse: number } | null {
  const m = /^([A-Z0-9]{3})\.(\d+)\.(\d+)$/i.exec(verseKey.trim());
  if (!m) return null;
  const book = BOOK_BY_ID.get(m[1].toUpperCase());
  if (!book) return null;
  return {
    book,
    chapter: Math.max(1, parseInt(m[2], 10) || 1),
    verse: Math.max(1, parseInt(m[3], 10) || 1),
  };
}

function truncateClean(text: string, maxLen = 105): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export function projectChapterPlacesToMap(
  placeMentions: ChapterPlaceMention[]
): ChapterMapProjection {
  if (placeMentions.length === 0) {
    return { scope: "levant", pins: [] };
  }

  const allInLevantCore = placeMentions.every(
    ({ place }) =>
      place.lat >= 30.8 &&
      place.lat <= 33.8 &&
      place.lon >= 34.2 &&
      place.lon <= 36.6
  );

  const scope: ChapterMapProjection["scope"] = allInLevantCore
    ? "levant"
    : "mediterranean";

  // Bounds tuned carefully for clean geographical silhouette readability
  const bounds =
    scope === "levant"
      ? { minLat: 30.9, maxLat: 33.6, minLon: 34.3, maxLon: 36.45 }
      : { minLat: 27.5, maxLat: 43.0, minLon: 11.0, maxLon: 49.5 };

  const rawPins: ChapterMapPin[] = placeMentions.map((pm) => {
    const xRaw =
      ((pm.place.lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * 100;
    const yRaw =
      100 -
      ((pm.place.lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * 100;
    return {
      place: pm.place,
      x: Math.max(8, Math.min(92, Number(xRaw.toFixed(2)))),
      y: Math.max(10, Math.min(88, Number(yRaw.toFixed(2)))),
      verseNumbers: pm.verseNumbers,
      isBookContext: pm.isBookContext,
    };
  });

  // Slight deterministic separation if two nearby sites overlap heavily on wide map
  for (let i = 0; i < rawPins.length; i++) {
    for (let j = i + 1; j < rawPins.length; j++) {
      const dx = rawPins[j].x - rawPins[i].x;
      const dy = rawPins[j].y - rawPins[i].y;
      if (Math.hypot(dx, dy) < 6) {
        rawPins[j].x = Math.min(92, rawPins[j].x + 4.5);
        rawPins[j].y = Math.max(10, rawPins[j].y - 3.5);
      }
    }
  }

  return { scope, pins: rawPins };
}

export function buildChapterCompanion(
  book: CanonBook,
  chapter: number,
  verses: VerseEntry[],
  locale: Locale
): ChapterCompanionData {
  const archiveMeta = CANON_ARCHIVE.find((b) => b.bookId === book.id);
  const encyclopedia = BOOK_ENCYCLOPEDIA.find((b) => b.bookId === book.id);

  // 1. Main Points (Pericope section headings first, supplemented by structural verse anchors)
  const mainPoints: ChapterMainPoint[] = [];
  for (const v of verses) {
    if (v.sectionHeading?.trim()) {
      mainPoints.push({
        id: `hd-${v.verse}`,
        verse: v.verse,
        heading: v.sectionHeading.trim(),
        excerpt: truncateClean(v.text, 90),
        kind: "heading",
      });
    }
  }

  if (mainPoints.length === 0 && verses.length > 0) {
    const indices =
      verses.length >= 12
        ? [0, Math.floor(verses.length * 0.35), Math.floor(verses.length * 0.7), verses.length - 1]
        : verses.length >= 4
          ? [0, Math.floor(verses.length / 2), verses.length - 1]
          : [0];
    const uniqueIndices = Array.from(new Set(indices)).filter(
      (idx) => idx >= 0 && idx < verses.length
    );
    const pointLabelsEn = ["Opening Focus", "Central Turning Point", "Key Emphasis", "Closing Summary"];
    const pointLabelsMl = ["ആരംഭ ആശയം", "പ്രധാന വഴിത്തിരിവ്", "പ്രത്യേക ഊന്നൽ", "ഉപസംഹാരം"];

    uniqueIndices.forEach((vIdx, orderIdx) => {
      const v = verses[vIdx];
      mainPoints.push({
        id: `ms-${v.verse}`,
        verse: v.verse,
        heading:
          locale === "ml"
            ? `${pointLabelsMl[orderIdx] ?? "പ്രധാന വാക്യം"} · വാ. ${v.verse}`
            : `${pointLabelsEn[orderIdx] ?? "Key Point"} · v.${v.verse}`,
        excerpt: truncateClean(v.text, 102),
        kind: "milestone",
      });
    });
  }

  // 2. Characters & Places across all verses of the chapter
  const charVerses = new Map<string, number[]>();
  const placeVerses = new Map<string, number[]>();

  for (const v of verses) {
    const matches = findVerseEntities(v.text, {
      bookId: book.id,
      chapter,
      verse: v.verse,
    });
    for (const m of matches) {
      if (m.kind === "character") {
        const list = charVerses.get(m.id) ?? [];
        if (!list.includes(v.verse)) list.push(v.verse);
        charVerses.set(m.id, list);
      } else if (m.kind === "place") {
        const list = placeVerses.get(m.id) ?? [];
        if (!list.includes(v.verse)) list.push(v.verse);
        placeVerses.set(m.id, list);
      }
    }
  }

  let characters: ChapterCharacterMention[] = Array.from(charVerses.entries())
    .map(([id, vList]) => {
      const profile = CHARACTER_BY_ID.get(id);
      return profile ? { profile, verseNumbers: vList, isBookContext: false } : null;
    })
    .filter((item): item is ChapterCharacterMention => item !== null)
    .sort((a, b) => b.verseNumbers.length - a.verseNumbers.length);

  if (characters.length === 0) {
    const fallbackIds = BOOK_DEFAULT_CHARACTERS[book.id] ?? ["jesus"];
    characters = fallbackIds
      .map((id) => CHARACTER_BY_ID.get(id))
      .filter((p): p is CharacterProfile => Boolean(p))
      .map((profile) => ({ profile, verseNumbers: [], isBookContext: true }));
  }

  let places: ChapterPlaceMention[] = Array.from(placeVerses.entries())
    .map(([id, vList]) => {
      const place = PLACE_BY_ID.get(id);
      return place ? { place, verseNumbers: vList, isBookContext: false } : null;
    })
    .filter((item): item is ChapterPlaceMention => item !== null)
    .sort((a, b) => b.verseNumbers.length - a.verseNumbers.length);

  if (places.length === 0) {
    const fallbackPlaceIds = BOOK_DEFAULT_PLACES[book.id] ?? [
      book.testament === "OT" ? "jerusalem" : "jerusalem",
    ];
    places = fallbackPlaceIds
      .map((id) => PLACE_BY_ID.get(id))
      .filter((p): p is PlaceData => Boolean(p))
      .map((place) => ({ place, verseNumbers: [], isBookContext: true }));
  }

  // 3. Measurements mentioned in the chapter
  const { measurements } = extractEntitiesFromTexts(
    verses.map((v) => ({
      text: v.text,
      context: { bookId: book.id, chapter, verse: v.verse },
    }))
  );

  // 4. Linking Verses (incoming & outgoing cross-references for this chapter, with book fallback)
  const chapterPrefix = `${book.id}.${chapter}.`;
  const linkingVerses: ChapterLinkingVerse[] = [];
  const seenLinkIds = new Set<string>();

  for (const xr of CROSS_REFERENCES_DATA) {
    if (xr.fromVerseKey.startsWith(chapterPrefix)) {
      const src = parseVerseKeyParts(xr.fromVerseKey);
      seenLinkIds.add(xr.id);
      linkingVerses.push({
        id: xr.id,
        sourceVerse: src?.verse,
        targetBookSlug: xr.toBookSlug,
        targetChapter: xr.toChapter,
        targetVerse: xr.toVerse,
        refLabelEn: xr.toRefLabelEn,
        refLabelMl: xr.toRefLabelMl,
        relationType: xr.relationType,
        explanationEn: xr.explanationEn,
        explanationMl: xr.explanationMl,
      });
    } else if (xr.toVerseKey.startsWith(chapterPrefix)) {
      const src = parseVerseKeyParts(xr.fromVerseKey);
      const dst = parseVerseKeyParts(xr.toVerseKey);
      if (src) {
        seenLinkIds.add(xr.id);
        linkingVerses.push({
          id: `${xr.id}-rev`,
          sourceVerse: dst?.verse,
          targetBookSlug: src.book.slug,
          targetChapter: src.chapter,
          targetVerse: src.verse,
          refLabelEn: `${src.book.nameEn} ${src.chapter}:${src.verse}`,
          refLabelMl: `${src.book.nameMl} ${src.chapter}:${src.verse}`,
          relationType: xr.relationType,
          explanationEn: xr.explanationEn,
          explanationMl: xr.explanationMl,
        });
      }
    }
  }

  if (linkingVerses.length === 0) {
    const bookPrefix = `${book.id}.`;
    for (const xr of CROSS_REFERENCES_DATA) {
      if (seenLinkIds.has(xr.id)) continue;
      if (xr.fromVerseKey.startsWith(bookPrefix) || xr.toVerseKey.startsWith(bookPrefix)) {
        const src = parseVerseKeyParts(xr.fromVerseKey);
        linkingVerses.push({
          id: `bk-${xr.id}`,
          targetBookSlug: xr.toBookSlug,
          targetChapter: xr.toChapter,
          targetVerse: xr.toVerse,
          refLabelEn: src
            ? `${src.book.nameEn} ${src.chapter}:${src.verse} → ${xr.toRefLabelEn}`
            : xr.toRefLabelEn,
          refLabelMl: src
            ? `${src.book.nameMl} ${src.chapter}:${src.verse} → ${xr.toRefLabelMl}`
            : xr.toRefLabelMl,
          relationType: xr.relationType,
          explanationEn: xr.explanationEn,
          explanationMl: xr.explanationMl,
          isBookLevel: true,
        });
      }
      if (linkingVerses.length >= 4) break;
    }
  }

  // 5. Original Hebrew / Greek Words for this chapter (fallback to book-level notable terms)
  let originalWords = ORIGINAL_WORDS_DATA.filter((w) =>
    w.verseKey.startsWith(chapterPrefix)
  );
  if (originalWords.length === 0) {
    originalWords = ORIGINAL_WORDS_DATA.filter((w) =>
      w.verseKey.startsWith(`${book.id}.`)
    ).slice(0, 3);
  }

  // 6. Related Biblical Pattern Studies mentioning this book
  const relatedPatterns: ChapterPatternLink[] = ALL_PATTERN_STUDIES.filter(
    (p) =>
      p.introduction.mainPassageBookSlug === book.slug ||
      p.bibleReferences.some((r) => r.bookSlug === book.slug) ||
      p.individualEventStudies.some((ev) => ev.bookSlug === book.slug)
  )
    .slice(0, 3)
    .map((p) => ({
      id: p.id,
      titleEn: p.introduction.titleEn,
      titleMl: p.introduction.titleMl,
      mainPassageRef: p.introduction.mainPassageRef,
    }));

  return {
    bookOverview: {
      authorEn: encyclopedia?.authorEn || archiveMeta?.authorEn || "Sacred Scribes",
      authorMl: encyclopedia?.authorMl || archiveMeta?.authorMl || "വിശുദ്ധ എഴുത്തുകാർ",
      eraLabel: encyclopedia?.dateRange || archiveMeta?.eraLabel || book.testament,
      originalTitle: archiveMeta?.originalTitle || book.nameEn,
      synopsisEn: encyclopedia?.purposeEn || archiveMeta?.synopsisEn || "",
      synopsisMl: encyclopedia?.purposeMl || archiveMeta?.synopsisMl || "",
      themesEn: encyclopedia?.themesEn || [],
      themesMl: encyclopedia?.themesMl || [],
      outlineEn: encyclopedia?.outlineEn || [],
      encyclopedia,
    },
    mainPoints,
    characters: characters.slice(0, 6),
    places: places.slice(0, 5),
    mapProjection: projectChapterPlacesToMap(places.slice(0, 5)),
    linkingVerses: linkingVerses.slice(0, 6),
    originalWords: originalWords.slice(0, 5),
    measurements,
    relatedPatterns,
  };
}
