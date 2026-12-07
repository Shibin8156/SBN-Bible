import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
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
  getMalayalamSearchStems,
  hasMalayalamChars,
  LATIN_STOPWORDS,
  malayalamToPhonetic,
  normalizeMalayalamSearchText,
  normalizePhoneticLatin,
  withinEditDistance,
} from "./bible-search.ts";

interface IndexedSongLine {
  raw: string;
  cleanDisplay: string;
  slideIdx: number;
  mlNorm: string;
  mlNoSpaces: string;
  enClean: string;
  enWords: string[];
  phonetic: string;
  phoneticWords: string[];
  phoneticNoSpaces: string;
}

interface IndexedSongSlide {
  slideIdx: number;
  mlNorm: string;
  enClean: string;
  enWords: string[];
  phonetic: string;
  phoneticWords: string[];
  phoneticNoSpaces: string;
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
  titlePhoneticWords: string[];
  titlePhoneticNoSpaces: string;
  fullClean: string;
  fullCleanWords: string[];
  fullCleanWordSet: Set<string>;
  fullMlNorm: string;
  fullMlNoSpaces: string;
  fullPhonetic: string;
  fullPhoneticWords: string[];
  fullPhoneticWordSet: Set<string>;
  fullPhoneticNoSpaces: string;
  slides: IndexedSongSlide[];
  lines: IndexedSongLine[];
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

function uniqueWords(tokens: string[]): string[] {
  if (tokens.length === 0) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tokens) {
    if (t && !seen.has(t)) {
      seen.add(t);
      out.push(t);
    }
  }
  return out;
}

export function buildSongsIndex(rawCatalog: RawSongsCatalog): SongsCatalogIndex {
  const catMetaMap = new Map<string, { labelEn: string; labelMl: string; count: number }>();
  for (const c of rawCatalog.categories) {
    catMetaMap.set(c.id, { labelEn: c.labelEn, labelMl: c.labelMl, count: 0 });
  }

  const songs: IndexedSong[] = [];
  const byId = new Map<number, IndexedSong>();

  for (const raw of rawCatalog.songs) {
    const existingMeta = catMetaMap.get(raw.c);
    if (existingMeta) {
      existingMeta.count += 1;
    } else {
      catMetaMap.set(raw.c, { labelEn: raw.c, labelMl: raw.c, count: 1 });
    }
    const meta = catMetaMap.get(raw.c)!;
    const hasDualScript = Boolean(raw.s2 && raw.s2.some((line) => line.trim().length > 0));

    const summary: SongSummary = {
      id: raw.id,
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
    const titlePhonetic = [
      hasMalayalamChars(summary.nativeTitle) ? malayalamToPhonetic(summary.nativeTitle) : "",
      normalizePhoneticLatin(summary.title),
    ]
      .filter(Boolean)
      .join(" ")
      .trim();
    const titlePhoneticWords = uniqueWords(titlePhonetic ? titlePhonetic.split(" ") : []);

    const slideCount = Math.max(raw.s.length, raw.s2?.length || 0);
    const slides: IndexedSongSlide[] = [];
    const lines: IndexedSongLine[] = [];

    const allCleanChunks: string[] = [titleClean, cleanLatinSearchText(raw.a), cleanLatinSearchText(raw.g), cleanLatinSearchText(raw.n)];
    const allMlChunks: string[] = [nativeTitleNorm];
    const allPhoneticChunks: string[] = [titlePhonetic];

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

        const mlNorm = normalizeMalayalamSearchText(`${l1NoNum} ${l2NoNum}`);
        const enClean = cleanLatinSearchText(`${l1NoNum} ${l2NoNum}`);
        const enWords = uniqueWords(enClean ? enClean.split(" ") : []);

        const p1 = hasMalayalamChars(l1NoNum) ? malayalamToPhonetic(l1NoNum) : normalizePhoneticLatin(l1NoNum);
        const p2 = l2NoNum
          ? hasMalayalamChars(l2NoNum)
            ? malayalamToPhonetic(l2NoNum)
            : normalizePhoneticLatin(l2NoNum)
          : "";
        const phonetic = [p1, p2].filter(Boolean).join(" ").trim();
        const phoneticWords = uniqueWords(phonetic ? phonetic.split(" ") : []);

        lines.push({
          raw: displayRaw,
          cleanDisplay,
          slideIdx: si,
          mlNorm,
          mlNoSpaces: mlNorm.replace(/\s+/g, ""),
          enClean,
          enWords,
          phonetic,
          phoneticWords,
          phoneticNoSpaces: phonetic.replace(/\s+/g, ""),
        });

        if (enClean) slideCleanParts.push(enClean);
        if (mlNorm) slideMlParts.push(mlNorm);
        if (phonetic) slidePhoneticParts.push(phonetic);
      }

      const slideEnClean = slideCleanParts.join(" ").trim();
      const slideMlNorm = slideMlParts.join(" ").trim();
      const slidePhonetic = slidePhoneticParts.join(" ").trim();

      slides.push({
        slideIdx: si,
        mlNorm: slideMlNorm,
        enClean: slideEnClean,
        enWords: uniqueWords(slideEnClean ? slideEnClean.split(" ") : []),
        phonetic: slidePhonetic,
        phoneticWords: uniqueWords(slidePhonetic ? slidePhonetic.split(" ") : []),
        phoneticNoSpaces: slidePhonetic.replace(/\s+/g, ""),
      });

      if (slideEnClean) allCleanChunks.push(slideEnClean);
      if (slideMlNorm) allMlChunks.push(slideMlNorm);
      if (slidePhonetic) allPhoneticChunks.push(slidePhonetic);
    }

    const fullClean = allCleanChunks.filter(Boolean).join(" ").trim();
    const fullCleanWords = uniqueWords(fullClean ? fullClean.split(" ") : []);
    const fullMlNorm = allMlChunks.filter(Boolean).join(" ").trim();
    const fullPhonetic = allPhoneticChunks.filter(Boolean).join(" ").trim();
    const fullPhoneticWords = uniqueWords(fullPhonetic ? fullPhonetic.split(" ") : []);

    const indexed: IndexedSong = {
      raw,
      catLabelEn: meta.labelEn,
      catLabelMl: meta.labelMl,
      firstLetter: normalizeFirstLetter(summary.title),
      titleClean,
      nativeTitleNorm,
      authorClean: cleanLatinSearchText(raw.a),
      titlePhonetic,
      titlePhoneticWords,
      titlePhoneticNoSpaces: titlePhonetic.replace(/\s+/g, ""),
      fullClean,
      fullCleanWords,
      fullCleanWordSet: new Set(fullCleanWords),
      fullMlNorm,
      fullMlNoSpaces: fullMlNorm.replace(/\s+/g, ""),
      fullPhonetic,
      fullPhoneticWords,
      fullPhoneticWordSet: new Set(fullPhoneticWords),
      fullPhoneticNoSpaces: fullPhonetic.replace(/\s+/g, ""),
      slides,
      lines,
      summary,
    };

    songs.push(indexed);
    byId.set(raw.id, indexed);
  }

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

  return {
    source: rawCatalog.source,
    totalSongs: songs.length,
    categories,
    songs,
    byId,
  };
}

function tokenMatchesWordList(
  tok: string,
  words: string[],
  wordSet?: Set<string>,
  stems?: string[],
  allowFuzzy = false
): boolean {
  if (wordSet?.has(tok)) return true;
  for (const w of words) {
    if (w === tok || w.startsWith(tok)) return true;
    if (tok.length >= 4 && w.includes(tok)) return true;
    if (stems && stems.some((st) => w.startsWith(st))) return true;
    if (
      allowFuzzy &&
      tok.length >= 5 &&
      w[0] === tok[0] &&
      withinEditDistance(w, tok, tok.length >= 8 ? 2 : 1)
    ) {
      return true;
    }
  }
  return false;
}

function pickBestMatchedLineMl(
  song: IndexedSong,
  mlQuery: string,
  mlNoSpaces: string,
  mlTokens: string[],
  mlPhoneticStems: Array<{ token: string; stems: string[] }>
): string | undefined {
  let bestScore = 0;
  let bestLine: string | undefined;

  for (const line of song.lines) {
    let score = 0;
    if (mlQuery.length >= 2 && line.mlNorm.includes(mlQuery)) {
      score = 100;
    } else if (mlNoSpaces.length >= 4 && line.mlNoSpaces.includes(mlNoSpaces)) {
      score = 90;
    } else {
      for (let i = 0; i < mlTokens.length; i++) {
        const tok = mlTokens[i];
        const stemInfo = mlPhoneticStems[i];
        if (line.mlNorm.includes(tok)) {
          score += 25;
        } else if (
          stemInfo &&
          tokenMatchesWordList(stemInfo.token, line.phoneticWords, undefined, stemInfo.stems, false)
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
  song: IndexedSong,
  enCleanQuery: string,
  phoneticQuery: string,
  phoneticNoSpaces: string,
  enContentTokens: string[],
  phoneticContentStems: Array<{ token: string; stems: string[] }>
): string | undefined {
  let bestScore = 0;
  let bestLine: string | undefined;

  for (const line of song.lines) {
    let score = 0;
    if (enCleanQuery.length >= 3 && line.enClean.includes(enCleanQuery)) {
      score = 120;
    } else if (phoneticQuery.length >= 3 && line.phonetic.includes(phoneticQuery)) {
      score = 110;
    } else if (phoneticNoSpaces.length >= 5 && line.phoneticNoSpaces.includes(phoneticNoSpaces)) {
      score = 95;
    } else {
      for (const tok of enContentTokens) {
        if (tokenMatchesWordList(tok, line.enWords, undefined, undefined, true)) {
          score += 22;
        }
      }
      for (const { token, stems } of phoneticContentStems) {
        if (tokenMatchesWordList(token, line.phoneticWords, undefined, stems, true)) {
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

  let ranked: Array<{ song: IndexedSong; score: number; matchedLine?: string }> = [];

  if (options.ids && options.ids.length === 0) {
    ranked = [];
  } else if (!rawQuery) {
    for (const song of index.songs) {
      if (idSet && !idSet.has(song.raw.id)) continue;
      if (category && category !== "all" && song.raw.c !== category) continue;
      if (letter && letter !== "ALL" && song.firstLetter !== letter) continue;
      ranked.push({ song, score: 1 });
    }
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
  } else if (hasMalayalamChars(rawQuery)) {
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
    const mlPhoneticStemsFlat = mlTokenItems.flatMap((it) => it.phStems);
    const minPartial = Math.max(2, Math.ceil(mlTokenItems.length * 0.55));

    const matchesMlItem = (song: IndexedSong, item: (typeof mlTokenItems)[number]) => {
      if (song.fullMlNorm.includes(item.tok)) return true;
      if (item.mlRoot && song.fullMlNorm.includes(item.mlRoot)) return true;
      return item.phStems.some(({ token, stems }) =>
        tokenMatchesWordList(token, song.fullPhoneticWords, song.fullPhoneticWordSet, stems, false)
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
      } else if (mlNoSpaces.length >= 4 && song.fullMlNoSpaces.includes(mlNoSpaces)) {
        score = 370;
      } else if (mlTokens.length > 0 && mlTokens.every((t) => song.fullMlNorm.includes(t))) {
        const sameLine = song.lines.some((l) => mlTokens.every((t) => l.mlNorm.includes(t)));
        const sameSlide =
          !sameLine && song.slides.some((sl) => mlTokens.every((t) => sl.mlNorm.includes(t)));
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
        const matchedLine =
          score < 500
            ? pickBestMatchedLineMl(song, mlQuery, mlNoSpaces, mlTokens, mlPhoneticStemsFlat)
            : undefined;
        ranked.push({ song, score, matchedLine });
      }
    }
  } else {
    const enCleanQuery = cleanLatinSearchText(rawQuery);
    const enTokens = enCleanQuery.split(/\s+/).filter((t) => t.length >= 2);
    const enContentRaw = enTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    const enContentTokens = enContentRaw.length >= 2 ? enContentRaw : enTokens;

    const phoneticQuery = normalizePhoneticLatin(rawQuery);
    const phoneticNoSpaces = phoneticQuery.replace(/\s+/g, "");
    const phoneticTokens = phoneticQuery.split(/\s+/).filter((t) => t.length >= 2);
    const phoneticContentRaw = phoneticTokens.filter((t) => !LATIN_STOPWORDS.has(t));
    const phoneticContentTokens =
      phoneticContentRaw.length >= 2 ? phoneticContentRaw : phoneticTokens;
    const phoneticContentStems = phoneticContentTokens.map((t) => ({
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
      if (enCleanQuery && (song.titleClean.includes(enCleanQuery) || song.authorClean.includes(enCleanQuery))) {
        score = song.titleClean.startsWith(enCleanQuery) ? 650 : 600;
      } else if (phoneticQuery.length >= 3 && song.titlePhonetic.includes(phoneticQuery)) {
        score = 560;
      } else if (
        phoneticNoSpaces.length >= 5 &&
        song.titlePhoneticNoSpaces.includes(phoneticNoSpaces)
      ) {
        score = 530;
      } else if (
        enTokens.length > 0 &&
        enTokens.every((t) => song.titleClean.includes(t) || song.authorClean.includes(t))
      ) {
        score = 490;
      } else if (
        phoneticTokens.length > 0 &&
        phoneticTokens.every((t) =>
          tokenMatchesWordList(t, song.titlePhoneticWords, undefined, undefined, false)
        )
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
        song.fullPhoneticNoSpaces.includes(phoneticNoSpaces)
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
            if (tokenMatchesWordList(t, song.fullCleanWords, song.fullCleanWordSet, undefined, false)) {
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
              if (tokenMatchesWordList(t, song.fullCleanWords, song.fullCleanWordSet, undefined, true)) {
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
              tokenMatchesWordList(
                item.token,
                song.fullPhoneticWords,
                song.fullPhoneticWordSet,
                item.stems,
                false
              ) ||
              (item.token.length >= 6 && song.fullPhoneticNoSpaces.includes(item.token))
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
              if (
                tokenMatchesWordList(
                  item.token,
                  song.fullPhoneticWords,
                  song.fullPhoneticWordSet,
                  item.stems,
                  true
                )
              ) {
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
          // Check if tokens cluster on a single line or single slide for higher rank
          const sameLine = song.lines.some(
            (l) =>
              (allEn &&
                enContentTokens.every((t) =>
                  tokenMatchesWordList(t, l.enWords, undefined, undefined, t.length >= 5)
                )) ||
              (allPh &&
                phoneticContentStems.every(({ token, stems }) =>
                  tokenMatchesWordList(token, l.phoneticWords, undefined, stems, token.length >= 5)
                ))
          );
          const sameSlide =
            !sameLine &&
            song.slides.some(
              (sl) =>
                (allEn &&
                  enContentTokens.every((t) =>
                    tokenMatchesWordList(t, sl.enWords, undefined, undefined, t.length >= 5)
                  )) ||
                (allPh &&
                  phoneticContentStems.every(({ token, stems }) =>
                    tokenMatchesWordList(
                      token,
                      sl.phoneticWords,
                      undefined,
                      stems,
                      token.length >= 5
                    )
                  ))
            );
          score = sameLine ? 335 : sameSlide ? 285 : 220;
        } else if (
          (enContentTokens.length >= 3 && enTokenMatched >= enMinPartial) ||
          (phoneticContentStems.length >= 3 && phTokenMatched >= phMinPartial)
        ) {
          // Partial remembered-line fallback weighted by longer/rarer words + slide clustering
          const enRatio = enTotalWeight > 0 ? enMatchedWeight / enTotalWeight : 0;
          const phRatio = phTotalWeight > 0 ? phMatchedWeight / phTotalWeight : 0;
          const bestRatio = Math.max(enRatio, phRatio);

          const bestSlideCluster = song.slides.reduce((best, sl) => {
            const cEn =
              enContentTokens.length > 0
                ? enContentTokens.filter((t) =>
                    tokenMatchesWordList(t, sl.enWords, undefined, undefined, t.length >= 5)
                  ).length
                : 0;
            const cPh =
              phoneticContentStems.length > 0
                ? phoneticContentStems.filter(({ token, stems }) =>
                    tokenMatchesWordList(
                      token,
                      sl.phoneticWords,
                      undefined,
                      stems,
                      token.length >= 5
                    )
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
        const matchedLine =
          score < 470
            ? pickBestMatchedLineLatin(
                song,
                enCleanQuery,
                phoneticQuery,
                phoneticNoSpaces,
                enContentTokens,
                phoneticContentStems
              )
            : undefined;
        ranked.push({ song, score, matchedLine });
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
  const items = ranked.slice(start, start + limit).map(({ song, matchedLine }) =>
    matchedLine ? { ...song.summary, matchedLine } : song.summary
  );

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
  const { raw, catLabelEn, catLabelMl } = found;
  return {
    id: raw.id,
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

let cachedCatalogIndex: SongsCatalogIndex | null = null;

export function getSongsCatalogIndex(baseDir = process.cwd()): SongsCatalogIndex {
  if (cachedCatalogIndex) return cachedCatalogIndex;
  const gzPath = path.resolve(baseDir, "data/songs-catalog.json.gz");
  const jsonPath = path.resolve(baseDir, "data/songs-catalog.json");

  let rawCatalog: RawSongsCatalog;
  if (fs.existsSync(gzPath)) {
    const compressed = fs.readFileSync(gzPath);
    const decompressed = zlib.gunzipSync(compressed);
    rawCatalog = JSON.parse(decompressed.toString("utf-8")) as RawSongsCatalog;
  } else if (fs.existsSync(jsonPath)) {
    rawCatalog = JSON.parse(fs.readFileSync(jsonPath, "utf-8")) as RawSongsCatalog;
  } else {
    rawCatalog = { source: "bibintomj/verseview-to-propresenter", categories: [], songs: [] };
  }

  cachedCatalogIndex = buildSongsIndex(rawCatalog);
  return cachedCatalogIndex;
}
