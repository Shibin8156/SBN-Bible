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

interface IndexedSong {
  raw: RawSongRecord;
  catLabelEn: string;
  catLabelMl: string;
  firstLetter: string;
  titleLower: string;
  nativeTitleLower: string;
  authorLower: string;
  fullTextLower: string;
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
  const firstSlide = song.s.find((sl) => sl.trim().length > 0) || song.s2?.find((sl) => sl.trim().length > 0) || "";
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

    const indexed: IndexedSong = {
      raw,
      catLabelEn: meta.labelEn,
      catLabelMl: meta.labelMl,
      firstLetter: normalizeFirstLetter(summary.title),
      titleLower: summary.title.toLowerCase(),
      nativeTitleLower: summary.nativeTitle.toLowerCase(),
      authorLower: raw.a.toLowerCase(),
      fullTextLower: [
        summary.title,
        summary.nativeTitle,
        raw.a,
        raw.g,
        raw.n,
        raw.s.join(" "),
        raw.s2?.join(" ") || "",
      ]
        .join(" \n ")
        .toLowerCase(),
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
  const q = (options.query || "").trim().toLowerCase();
  const letter = (options.letter || "").trim().toUpperCase();
  const limit = Math.min(100, Math.max(1, Math.floor(options.limit || 40)));
  const pageRequested = Math.max(1, Math.floor(options.page || 1));
  const idSet =
    Array.isArray(options.ids) && options.ids.length > 0 ? new Set(options.ids) : null;

  let filtered: IndexedSong[];

  if (options.ids && options.ids.length === 0) {
    filtered = [];
  } else {
    const titleMatches: IndexedSong[] = [];
    const bodyMatches: IndexedSong[] = [];

    for (const item of index.songs) {
      if (idSet && !idSet.has(item.raw.id)) continue;
      if (category && category !== "all" && item.raw.c !== category) continue;
      if (letter && letter !== "ALL" && item.firstLetter !== letter) continue;

      if (!q) {
        titleMatches.push(item);
        continue;
      }

      if (
        item.titleLower.includes(q) ||
        item.nativeTitleLower.includes(q) ||
        item.authorLower.includes(q)
      ) {
        titleMatches.push(item);
      } else if (item.fullTextLower.includes(q)) {
        bodyMatches.push(item);
      }
    }

    filtered = q ? [...titleMatches, ...bodyMatches] : titleMatches;
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(pageRequested, totalPages);
  const start = (safePage - 1) * limit;
  const items = filtered.slice(start, start + limit).map((s) => s.summary);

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
