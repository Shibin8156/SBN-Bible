import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import type { RawSongsCatalog } from "../types/songs.ts";
import { buildSongsIndex, type SongsCatalogIndex } from "./songs-search.ts";

export {
  buildSongsIndex,
  getSongDetailById,
  searchSongsIndex,
  type SongsCatalogIndex,
} from "./songs-search.ts";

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
