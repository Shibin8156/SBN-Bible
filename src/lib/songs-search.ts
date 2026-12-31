import type {
  RawSongRecord,
  RawSongsCatalog,
  SongCategoryInfo,
  SongDetail,
  SongSearchResult,
  SongSummary,
} from "../types/songs.ts";
import {
  cleanLatinSearchText,
  containsIgnoringSpaces,
  getMalayalamSearchStems,
  hasFuzzyWordMatch,
  hasMalayalamChars,
  hasWordPrefix,
  LATIN_STOPWORDS,
  malayalamToPhonetic,
  normalizeMalayalamSearchText,
  normalizePhoneticLatin,
} from "./bible-search.ts";

interface ExtractedSongLine {
  cleanDisplay: string;
  mlNorm: string;
  enClean: string;
  phonetic: string;
}

interface ExtractedSongSlide {
  mlNorm: string;
  enClean: string;
  phonetic: string;
}

interface IndexedSong {
  raw: RawSongRecord;
  catLabelEn: string;
  catLabelMl: string;
  firstLetter: string;
  titleClean: string;
  nativeTitleNorm: string;
  authorClean: string;
  titlePhonetic: string;
  fullClean: string;
  fullMlNorm: string;
  fullPhonetic: string;
  summary: SongSummary;
}

export interface SongsCatalogIndex {
  source: string;
  totalSongs: number;
  categories: SongCategoryInfo[];
  songs: IndexedSong[];
  byId: Map<number, IndexedSong>;
}

function getPreviewLine(song: RawSongRecord): string {
  const firstSlide =
    song.s.find((sl) => sl.trim().length > 0) ||
    song.s2?.find((sl) => sl.trim().length > 0) ||
    "";
  const firstLine = firstSlide.split(/\r?\n/).find((l) => l.trim().length > 0) || "";
  return firstLine.trim().slice(0, 120);
}

function normalizeFirstLetter(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) return "#";
  const ch = trimmed.charAt(0).toUpperCase();
  if (ch >= "A" && ch <= "Z") return ch;
  return "#";
}

function cleanLineForDisplay(line: string): string {
  return line
    .replace(/^\s*(?:[Vv]erse\s*|പല്ലവി\s*|ചരണം\s*)?\d+[.):\-\s]+/, "")
    .replace(/[;\-–]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripSlideLineNumbers(slideText: string): string {
  return slideText.replace(/(?:^|\r?\n)\s*\d+[.):\-\s]+/g, " ").trim();
}

function indexRawSong(
  raw: RawSongRecord,
  rawIdx: number,
  catMetaMap: Map<string, { labelEn: string; labelMl: string; count: number }>,
  categoryNumberMap: Map<string, number>
): IndexedSong {
  const existingMeta = catMetaMap.get(raw.c);
  if (existingMeta) {
    existingMeta.count += 1;
  } else {
    catMetaMap.set(raw.c, { labelEn: raw.c, labelMl: raw.c, count: 1 });
  }
  const meta = catMetaMap.get(raw.c)!;
  const categorySeq = (categoryNumberMap.get(raw.c) ?? 0) + 1;
  categoryNumberMap.set(raw.c, categorySeq);
  const catalogNumber = rawIdx + 1;
  const hasDualScript = Boolean(raw.s2 && raw.s2.some((line) => line.trim().length > 0));

  const summary: SongSummary = {
    id: raw.id,
    songNumber: categorySeq,
    catalogNumber,
    title: raw.t || raw.t2 || `Song #${raw.id}`,
    nativeTitle: raw.t2 || "",
    category: raw.c,
    categoryLabelEn: meta.labelEn,
    categoryLabelMl: meta.labelMl,
    key: raw.k,
    author: raw.a,
    hasDualScript,
    hasYoutube: Boolean(raw.y && /^https?:\/\//i.test(raw.y)),
    slideCount: Math.max(raw.s.length, raw.s2?.length || 0),
    previewLine: getPreviewLine(raw),
  };

  const titleClean = cleanLatinSearchText(`${summary.title} ${summary.nativeTitle}`);
  const nativeTitleNorm = normalizeMalayalamSearchText(`${summary.nativeTitle} ${summary.title}`);
  const authorClean = cleanLatinSearchText(raw.a);
  const titlePhonetic = [
    hasMalayalamChars(summary.nativeTitle) ? malayalamToPhonetic(summary.nativeTitle) : "",
    normalizePhoneticLatin(summary.title),
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  const slideCount = Math.max(raw.s.length, raw.s2?.length || 0);
  const allCleanChunks: string[] = [
    titleClean,
    authorClean,
    cleanLatinSearchText(raw.g),
    cleanLatinSearchText(raw.n),
  ];
  const allMlChunks: string[] = [nativeTitleNorm];
  const allPhoneticChunks: string[] = [titlePhonetic];

  for (let si = 0; si < slideCount; si++) {
    const s1 = raw.s[si] ? stripSlideLineNumbers(raw.s[si]) : "";
    const s2 = raw.s2?.[si] ? stripSlideLineNumbers(raw.s2[si]) : "";
    if (!s1 && !s2) continue;

    const combined = s1 && s2 ? `${s1} ${s2}` : s1 || s2;
    const slideEnClean = cleanLatinSearchText(combined);
    const slideMlNorm = hasMalayalamChars(combined) ? normalizeMalayalamSearchText(combined) : "";

    const p1 = s1
      ? hasMalayalamChars(s1)
        ? malayalamToPhonetic(s1)
        : normalizePhoneticLatin(s1)
      : "";
    const p2 = s2
      ? hasMalayalamChars(s2)
        ? malayalamToPhonetic(s2)
        : normalizePhoneticLatin(s2)
      : "";
    const slidePhonetic = p1 && p2 ? `${p1} ${p2}` : p1 || p2;

    if (slideEnClean) allCleanChunks.push(slideEnClean);
    if (slideMlNorm) allMlChunks.push(slideMlNorm);
    if (slidePhonetic) allPhoneticChunks.push(slidePhonetic);
  }

  const fullClean = allCleanChunks.filter(Boolean).join(" ").trim();
  const fullMlNorm = allMlChunks.filter(Boolean).join(" ").trim();
  const fullPhonetic = allPhoneticChunks.filter(Boolean).join(" ").trim();

  return {
    raw,
    catLabelEn: meta.labelEn,
    catLabelMl: meta.labelMl,
    firstLetter: normalizeFirstLetter(summary.title),
    titleClean,
    nativeTitleNorm,
    authorClean,
    titlePhonetic,
    fullClean,
    fullMlNorm,
    fullPhonetic,
    summary,
  };
}

function finalizeSongsCategories(
  catMetaMap: Map<string, { labelEn: string; labelMl: string; count: number }>
): SongCategoryInfo[] {
  const categories: SongCategoryInfo[] = [];
  for (const [id, meta] of catMetaMap.entries()) {
    if (meta.count > 0) {
      categories.push({
        id,
        labelEn: meta.labelEn,
        labelMl: meta.labelMl,
        count: meta.count,
      });
    }
  }
  return categories;
}

export function buildSongsIndex(rawCatalog: RawSongsCatalog): SongsCatalogIndex {
  const catMetaMap = new Map<string, { labelEn: string; labelMl: string; count: number }>();
  for (const c of rawCatalog.categories) {
    catMetaMap.set(c.id, { labelEn: c.labelEn, labelMl: c.labelMl, count: 0 });
  }

  const songs: IndexedSong[] = [];
  const byId = new Map<number, IndexedSong>();
  const categoryNumberMap = new Map<string, number>();

  for (let rawIdx = 0; rawIdx < rawCatalog.songs.length; rawIdx++) {
    const indexed = indexRawSong(rawCatalog.songs[rawIdx], rawIdx, catMetaMap, categoryNumberMap);
    songs.push(indexed);
    byId.set(indexed.raw.id, indexed);
  }

  return {
    source: rawCatalog.source,
    totalSongs: songs.length,
    categories: finalizeSongsCategories(catMetaMap),
    songs,
    byId,
  };
}

export async function buildSongsIndexAsync(
  rawCatalog: RawSongsCatalog,
  chunkSize = 30
): Promise<SongsCatalogIndex> {
  const catMetaMap = new Map<string, { labelEn: string; labelMl: string; count: number }>();
  for (const c of rawCatalog.categories) {
    catMetaMap.set(c.id, { labelEn: c.labelEn, labelMl: c.labelMl, count: 0 });
  }

  const songs: IndexedSong[] = [];
  const byId = new Map<number, IndexedSong>();
  const categoryNumberMap = new Map<string, number>();

  for (let rawIdx = 0; rawIdx < rawCatalog.songs.length; rawIdx++) {
    const indexed = indexRawSong(rawCatalog.songs[rawIdx], rawIdx, catMetaMap, categoryNumberMap);
    songs.push(indexed);
    byId.set(indexed.raw.id, indexed);

    if ((rawIdx + 1) % chunkSize === 0 && rawIdx + 1 < rawCatalog.songs.length) {
      await new Promise<void>((resolve) => setTimeout(resolve, 2));
    }
  }

  return {
    source: rawCatalog.source,
    totalSongs: songs.length,
    categories: finalizeSongsCategories(catMetaMap),
    songs,
    byId,
  };
}

function tokenMatchesText(
  hay: string,
  tok: string,
  stems?: string[],
  allowFuzzy = false
): boolean {
  if (!hay) return false;
  if (hasWordPrefix(hay, tok)) return true;
  if (tok.length >= 4 && hay.includes(tok)) return true;
  if (stems && stems.some((st) => hasWordPrefix(hay, st))) return true;
  if (allowFuzzy && tok.length >= 5) {
    return hasFuzzyWordMatch(hay, tok, tok.length >= 8 ? 2 : 1);
  }
  return false;
}

function extractSongSlidesAndLines(raw: RawSongRecord): {
  slides: ExtractedSongSlide[];
  lines: ExtractedSongLine[];
} {
  const slideCount = Math.max(raw.s.length, raw.s2?.length || 0);
  const slides: ExtractedSongSlide[] = [];
  const lines: ExtractedSongLine[] = [];

  for (let si = 0; si < slideCount; si++) {
    const sPrimary = raw.s[si] || "";
    const sSecondary = raw.s2?.[si] || "";
    const primaryLines = sPrimary.split(/\r?\n/);
    const secondaryLines = sSecondary.split(/\r?\n/);
    const lineCount = Math.max(primaryLines.length, secondaryLines.length);

    const slideCleanParts: string[] = [];
    const slideMlParts: string[] = [];
    const slidePhoneticParts: string[] = [];

    for (let li = 0; li < lineCount; li++) {
      const l1 = (primaryLines[li] || "").trim();
      const l2 = (secondaryLines[li] || "").trim();
      if (!l1 && !l2) continue;

      const displayRaw = l1 || l2;
      const cleanDisplay = cleanLineForDisplay(displayRaw) || displayRaw;
      const l1NoNum = l1.replace(/^\s*\d+[.):\-\s]+/, "");
      const l2NoNum = l2.replace(/^\s*\d+[.):\-\s]+/, "");
      const combinedNoNum = l1NoNum && l2NoNum ? `${l1NoNum} ${l2NoNum}` : l1NoNum || l2NoNum;

      const mlNorm = hasMalayalamChars(combinedNoNum)
        ? normalizeMalayalamSearchText(combinedNoNum)
        : "";
      const enClean = cleanLatinSearchText(combinedNoNum);

      const p1 = l1NoNum
        ? hasMalayalamChars(l1NoNum)
          ? malayalamToPhonetic(l1NoNum)
          : normalizePhoneticLatin(l1NoNum)
        : "";
      const p2 = l2NoNum
        ? hasMalayalamChars(l2NoNum)
          ? malayalamToPhonetic(l2NoNum)
          : normalizePhoneticLatin(l2NoNum)
        : "";
      const phonetic = p1 && p2 ? `${p1} ${p2}` : p1 || p2;

      lines.push({
        cleanDisplay,
        mlNorm,
        enClean,
        phonetic,
      });

      if (enClean) slideCleanParts.push(enClean);
      if (mlNorm) slideMlParts.push(mlNorm);
      if (phonetic) slidePhoneticParts.push(phonetic);
    }

    slides.push({
      mlNorm: slideMlParts.join(" ").trim(),
      enClean: slideCleanParts.join(" ").trim(),
      phonetic: slidePhoneticParts.join(" ").trim(),
    });
  }

  return { slides, lines };
}

function pickBestMatchedLineMl(
  lines: ExtractedSongLine[],
  mlQuery: string,
  mlNoSpaces: string,
  mlTokens: string[],
  mlPhoneticStems: Array<{ token: string; stems: string[] }>
): string | undefined {
  let bestScore = 0;
  let bestLine: string | undefined;

  for (const line of lines) {
    let score = 0;
    if (mlQuery.length >= 2 && line.mlNorm.includes(mlQuery)) {
      score = 100;
    } else if (mlNoSpaces.length >= 4 && containsIgnoringSpaces(line.mlNorm, mlNoSpaces)) {
      score = 90;
    } else {
      for (let i = 0; i < mlTokens.length; i++) {
        const tok = mlTokens[i];
        const stemInfo = mlPhoneticStems[i];
        if (line.mlNorm.includes(tok)) {
          score += 25;
        } else if (
          stemInfo &&
          tokenMatchesText(line.phonetic, stemInfo.token, stemInfo.stems, false)
        ) {
          score += 18;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestLine = line.cleanDisplay;
    }
  }

  return bestLine;
}

function pickBestMatchedLineLatin(
  lines: ExtractedSongLine[],
  enCleanQuery: string,
  phoneticQuery: string,
  phoneticNoSpaces: string,
  enContentTokens: string[],
  phoneticContentStems: Array<{ token: string; stems: string[] }>
): string | undefined {
  let bestScore = 0;
  let bestLine: string | undefined;

  for (const line of lines) {
    let score = 0;
    if (enCleanQuery.length >= 3 && line.enClean.includes(enCleanQuery)) {
      score = 120;
    } else if (phoneticQuery.length >= 3 && line.phonetic.includes(phoneticQuery)) {
      score = 110;
    } else if (phoneticNoSpaces.length >= 5 && containsIgnoringSpaces(line.phonetic, phoneticNoSpaces)) {
      score = 95;
    } else {
      for (const tok of enContentTokens) {
        if (tokenMatchesText(line.enClean, tok, undefined, true)) {
          score += 22;
        }
      }
      for (const { token, stems } of phoneticContentStems) {
        if (tokenMatchesText(line.phonetic, token, stems, true)) {
          score += 20;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestLine = line.cleanDisplay;
    }
  }

  return bestLine;
}

export function searchSongsIndex(
  index: SongsCatalogIndex,
  options: {
    category?: string;
    query?: string;
    letter?: string;
    ids?: number[];
    page?: number;
    limit?: number;
  }
): SongSearchResult {
  const category = (options.category || "all").trim().toLowerCase();
  const rawQuery = (options.query || "").trim();
  const letter = (options.letter || "").trim().toUpperCase();
  const limit = Math.min(100, Math.max(1, Math.floor(options.limit || 40)));
  const pageRequested = Math.max(1, Math.floor(options.page || 1));
  const idSet =
    Array.isArray(options.ids) && options.ids.length > 0 ? new Set(options.ids) : null;

  const ranked: Array<{ song: IndexedSong; score: number }> = [];
  const isMalayalamQuery = rawQuery.length >= 2 && hasMalayalamChars(rawQuery);

  let mlQuery = "";
  let mlNoSpaces = "";
  let mlTokens: string[] = [];
  let mlPhoneticStemsFlat: Array<{ token: string; stems: string[] }> = [];

  let enCleanQuery = "";
  let phoneticQuery = "";
  let phoneticNoSpaces = "";
  let enContentTokens: string[] = [];
  let phoneticContentStems: Array<{ token: string; stems: string[] }> = [];

  const numericMatch = rawQuery.match(/^#?(\d+)(?:\.)?$/);
  const queryNumberStr = numericMatch ? numericMatch[1] : "";
  const queryNumberVal = queryNumberStr ? Number(queryNumberStr) : null;

  if (options.ids && options.ids.length === 0) {
    // Empty filter
  } else if (!rawQuery) {
    for (const song of index.songs) {
      if (idSet && !idSet.has(song.raw.id)) continue;
      if (category && category !== "all" && song.raw.c !== category) continue;
      if (letter && letter !== "ALL" && song.firstLetter !== letter) continue;
      ranked.push({ song, score: 1 });
    }
  } else if (queryNumberVal !== null && Number.isFinite(queryNumberVal)) {
    for (const song of index.songs) {
      if (idSet && !idSet.has(song.raw.id)) continue;
      if (category && category !== "all" && song.raw.c !== category) continue;
      if (letter && letter !== "ALL" && song.firstLetter !== letter) continue;

      const primaryNum =
        category === "all"
          ? song.summary.catalogNumber ?? song.summary.songNumber
          : song.summary.songNumber ?? song.summary.catalogNumber;
      const secondaryNum =
        category === "all" ? song.summary.songNumber : song.summary.catalogNumber;

      if (primaryNum === queryNumberVal) {
        ranked.push({ song, score: 900 });
      } else if (secondaryNum === queryNumberVal) {
        ranked.push({ song, score: 800 });
      } else if (
        primaryNum !== undefined &&
        String(primaryNum).startsWith(queryNumberStr)
      ) {
        ranked.push({ song, score: 500 });
      } else if (
        song.titleClean.includes(queryNumberStr) ||
        song.fullClean.includes(queryNumberStr)
      ) {
        ranked.push({ song, score: 200 });
      }
    }
    ranked.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const an = a.song.summary.songNumber ?? a.song.summary.catalogNumber ?? 0;
      const bn = b.song.summary.songNumber ?? b.song.summary.catalogNumber ?? 0;
      return an - bn;
    });
  } else if (rawQuery.length === 1) {
    const q1 = rawQuery.toLowerCase();
    for (const song of index.songs) {
      if (idSet && !idSet.has(song.raw.id)) continue;
      if (category && category !== "all" && song.raw.c !== category) continue;
      if (letter && letter !== "ALL" && song.firstLetter !== letter) continue;
      if (song.titleClean.includes(q1) || song.fullMlNorm.includes(q1)) {
        ranked.push({ song, score: 100 });
      }
    }
  } else if (isMalayalamQuery) {
    mlQuery = normalizeMalayalamSearchText(rawQuery);
    mlNoSpaces = mlQuery.replace(/\s+/g, "");
    mlTokens = mlQuery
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
    mlPhoneticStemsFlat = mlTokenItems.flatMap((it) => it.phStems);
    const minPartial = Math.max(2, Math.ceil(mlTokenItems.length * 0.55));

    const matchesMlItem = (song: IndexedSong, item: (typeof mlTokenItems)[number]) => {
      if (song.fullMlNorm.includes(item.tok)) return true;
      if (item.mlRoot && song.fullMlNorm.includes(item.mlRoot)) return true;
      return item.phStems.some(({ token, stems }) =>
        tokenMatchesText(song.fullPhonetic, token, stems, false)
      );
    };

    for (const song of index.songs) {
      if (idSet && !idSet.has(song.raw.id)) continue;
      if (category && category !== "all" && song.raw.c !== category) continue;
      if (letter && letter !== "ALL" && song.firstLetter !== letter) continue;

      let score = 0;

      if (song.nativeTitleNorm.includes(mlQuery)) {
        score = 620;
      } else if (mlTokens.length > 0 && mlTokens.every((t) => song.nativeTitleNorm.includes(t))) {
        score = 520;
      } else if (song.fullMlNorm.includes(mlQuery)) {
        score = mlTokens.length > 1 ? 450 : 380;
      } else if (mlNoSpaces.length >= 4 && containsIgnoringSpaces(song.fullMlNorm, mlNoSpaces)) {
        score = 370;
      } else if (mlTokens.length > 0 && mlTokens.every((t) => song.fullMlNorm.includes(t))) {
        const { slides, lines } = extractSongSlidesAndLines(song.raw);
        const sameLine = lines.some((l) => mlTokens.every((t) => l.mlNorm.includes(t)));
        const sameSlide =
          !sameLine && slides.some((sl) => mlTokens.every((t) => sl.mlNorm.includes(t)));
        score = sameLine ? 340 : sameSlide ? 290 : 230;
      } else if (
        mlTokenItems.length > 0 &&
        mlTokenItems.every((item) => matchesMlItem(song, item))
      ) {
        score = 210;
      } else if (mlTokenItems.length >= 2) {
        let matched = 0;
        for (const item of mlTokenItems) {
          if (matchesMlItem(song, item)) {
            matched++;
          }
        }
        if (matched >= minPartial) {
          score = Math.round(90 + (matched / mlTokenItems.length) * 90);
        }
      }

      if (score > 0) {
        ranked.push({ song, score });
      }
    }
  } else {
    enCleanQuery = cleanLatinSearchText(rawQuery);
    const enTokens = enCleanQuery.split(/\s+/).filter((t) => t.length >= 2);
    const enContentRaw = enTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    enContentTokens = enContentRaw.length >= 2 ? enContentRaw : enTokens;

    phoneticQuery = normalizePhoneticLatin(rawQuery);
    phoneticNoSpaces = phoneticQuery.replace(/\s+/g, "");
    const phoneticTokens = phoneticQuery.split(/\s+/).filter((t) => t.length >= 2);
    const phoneticContentRaw = phoneticTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    const phoneticContentTokens =
      phoneticContentRaw.length >= 2 ? phoneticContentRaw : phoneticTokens;
    phoneticContentStems = phoneticContentTokens.map((t) => ({
      token: t,
      stems: getMalayalamSearchStems(t),
    }));

    const enMinPartial = Math.max(2, Math.ceil(enContentTokens.length * 0.55));
    const phMinPartial = Math.max(2, Math.ceil(phoneticContentTokens.length * 0.55));

    for (const song of index.songs) {
      if (idSet && !idSet.has(song.raw.id)) continue;
      if (category && category !== "all" && song.raw.c !== category) continue;
      if (letter && letter !== "ALL" && song.firstLetter !== letter) continue;

      let score = 0;

      // 1. Title & Author matches (highest priority)
      if (
        enCleanQuery &&
        (song.titleClean.includes(enCleanQuery) || song.authorClean.includes(enCleanQuery))
      ) {
        score = song.titleClean.startsWith(enCleanQuery) ? 650 : 600;
      } else if (phoneticQuery.length >= 3 && song.titlePhonetic.includes(phoneticQuery)) {
        score = 560;
      } else if (
        phoneticNoSpaces.length >= 5 &&
        containsIgnoringSpaces(song.titlePhonetic, phoneticNoSpaces)
      ) {
        score = 530;
      } else if (
        enTokens.length > 0 &&
        enTokens.every((t) => song.titleClean.includes(t) || song.authorClean.includes(t))
      ) {
        score = 490;
      } else if (
        phoneticTokens.length > 0 &&
        phoneticTokens.every((t) => tokenMatchesText(song.titlePhonetic, t, undefined, false))
      ) {
        score = 470;
      }
      // 2. Contiguous phrase inside clean lyrics (ignoring punctuation/newlines)
      else if (enCleanQuery.length >= 2 && song.fullClean.includes(enCleanQuery)) {
        score = enTokens.length > 1 ? 430 : 375;
      }
      // 3. Contiguous Manglish phonetic phrase across song lyrics
      else if (phoneticQuery.length >= 3 && song.fullPhonetic.includes(phoneticQuery)) {
        score = phoneticTokens.length > 1 ? 405 : 365;
      }
      // 4. Compound word match without spaces (e.g., "yesurajane" <-> "yeshu raajane")
      else if (
        phoneticNoSpaces.length >= 5 &&
        containsIgnoringSpaces(song.fullPhonetic, phoneticNoSpaces)
      ) {
        score = 355;
      } else {
        // 5. Token-based matching (fast exact/prefix/stem pass, then selective fuzzy pass)
        let enTokenMatched = 0;
        let enMatchedWeight = 0;
        let enTotalWeight = 0;
        if (enContentTokens.length > 0) {
          const unmatchedEn: string[] = [];
          for (const t of enContentTokens) {
            const wgt = t.length >= 6 ? 2 : 1;
            enTotalWeight += wgt;
            if (tokenMatchesText(song.fullClean, t, undefined, false)) {
              enTokenMatched++;
              enMatchedWeight += wgt;
            } else if (t.length >= 5) {
              unmatchedEn.push(t);
            }
          }
          if (
            unmatchedEn.length > 0 &&
            (enContentTokens.length === 1 || enTokenMatched >= 1)
          ) {
            for (const t of unmatchedEn) {
              if (tokenMatchesText(song.fullClean, t, undefined, true)) {
                enTokenMatched++;
                enMatchedWeight += t.length >= 6 ? 2 : 1;
              }
            }
          }
        }

        let phTokenMatched = 0;
        let phMatchedWeight = 0;
        let phTotalWeight = 0;
        if (phoneticContentStems.length > 0) {
          const unmatchedPh: Array<{ token: string; stems: string[] }> = [];
          for (const item of phoneticContentStems) {
            const wgt = item.token.length >= 6 ? 2 : 1;
            phTotalWeight += wgt;
            if (
              tokenMatchesText(song.fullPhonetic, item.token, item.stems, false) ||
              (item.token.length >= 6 && containsIgnoringSpaces(song.fullPhonetic, item.token))
            ) {
              phTokenMatched++;
              phMatchedWeight += wgt;
            } else if (item.token.length >= 5) {
              unmatchedPh.push(item);
            }
          }
          if (
            unmatchedPh.length > 0 &&
            (phoneticContentStems.length === 1 || phTokenMatched >= 1)
          ) {
            for (const item of unmatchedPh) {
              if (tokenMatchesText(song.fullPhonetic, item.token, item.stems, true)) {
                phTokenMatched++;
                phMatchedWeight += item.token.length >= 6 ? 2 : 1;
              }
            }
          }
        }

        const allEn = enContentTokens.length > 0 && enTokenMatched === enContentTokens.length;
        const allPh =
          phoneticContentStems.length > 0 && phTokenMatched === phoneticContentStems.length;

        if (allEn || allPh) {
          const { slides, lines } = extractSongSlidesAndLines(song.raw);
          const sameLine = lines.some(
            (l) =>
              (allEn &&
                enContentTokens.every((t) =>
                  tokenMatchesText(l.enClean, t, undefined, t.length >= 5)
                )) ||
              (allPh &&
                phoneticContentStems.every(({ token, stems }) =>
                  tokenMatchesText(l.phonetic, token, stems, token.length >= 5)
                ))
          );
          const sameSlide =
            !sameLine &&
            slides.some(
              (sl) =>
                (allEn &&
                  enContentTokens.every((t) =>
                    tokenMatchesText(sl.enClean, t, undefined, t.length >= 5)
                  )) ||
                (allPh &&
                  phoneticContentStems.every(({ token, stems }) =>
                    tokenMatchesText(sl.phonetic, token, stems, token.length >= 5)
                  ))
            );
          score = sameLine ? 335 : sameSlide ? 285 : 220;
        } else if (
          (enContentTokens.length >= 3 && enTokenMatched >= enMinPartial) ||
          (phoneticContentStems.length >= 3 && phTokenMatched >= phMinPartial)
        ) {
          const enRatio = enTotalWeight > 0 ? enMatchedWeight / enTotalWeight : 0;
          const phRatio = phTotalWeight > 0 ? phMatchedWeight / phTotalWeight : 0;
          const bestRatio = Math.max(enRatio, phRatio);

          const { slides } = extractSongSlidesAndLines(song.raw);
          const bestSlideCluster = slides.reduce((best, sl) => {
            const cEn =
              enContentTokens.length > 0
                ? enContentTokens.filter((t) =>
                    tokenMatchesText(sl.enClean, t, undefined, t.length >= 5)
                  ).length
                : 0;
            const cPh =
              phoneticContentStems.length > 0
                ? phoneticContentStems.filter(({ token, stems }) =>
                    tokenMatchesText(sl.phonetic, token, stems, token.length >= 5)
                  ).length
                : 0;
            return Math.max(best, cEn, cPh);
          }, 0);

          const clusterBonus = bestSlideCluster >= 2 ? 35 : 0;
          score = Math.round(75 + bestRatio * 95 + clusterBonus);
        } else if (
          enTokens.length === 1 &&
          enTokens[0].length >= 5 &&
          (enTokenMatched > 0 || phTokenMatched > 0)
        ) {
          score = 120;
        }
      }

      if (score > 0) {
        ranked.push({ song, score });
      }
    }
  }

  if (rawQuery.length >= 2) {
    ranked.sort((a, b) => b.score - a.score);
  }

  const total = ranked.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(pageRequested, totalPages);
  const start = (safePage - 1) * limit;
  const items = ranked.slice(start, start + limit).map(({ song, score }) => {
    if (rawQuery.length < 2) return song.summary;
    const threshold = isMalayalamQuery ? 500 : 470;
    if (score >= threshold) return song.summary;

    const { lines } = extractSongSlidesAndLines(song.raw);
    const matchedLine = isMalayalamQuery
      ? pickBestMatchedLineMl(lines, mlQuery, mlNoSpaces, mlTokens, mlPhoneticStemsFlat)
      : pickBestMatchedLineLatin(
          lines,
          enCleanQuery,
          phoneticQuery,
          phoneticNoSpaces,
          enContentTokens,
          phoneticContentStems
        );
    return matchedLine ? { ...song.summary, matchedLine } : song.summary;
  });

  return {
    total,
    page: safePage,
    limit,
    totalPages,
    items,
  };
}

export function getSongDetailById(index: SongsCatalogIndex, id: number): SongDetail | null {
  const found = index.byId.get(id);
  if (!found) return null;
  const { raw, catLabelEn, catLabelMl, summary } = found;
  return {
    id: raw.id,
    songNumber: summary.songNumber,
    catalogNumber: summary.catalogNumber,
    title: raw.t || raw.t2 || `Song #${raw.id}`,
    nativeTitle: raw.t2 || "",
    category: raw.c,
    categoryLabelEn: catLabelEn,
    categoryLabelMl: catLabelMl,
    key: raw.k,
    author: raw.a,
    notes: raw.n,
    tags: raw.g,
    youtubeUrl: raw.y && /^https?:\/\//i.test(raw.y) ? raw.y : "",
    slides: raw.s,
    slidesSecondary: raw.s2 || [],
  };
}
