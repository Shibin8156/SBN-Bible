import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import zlib from "node:zlib";
import type { RawSongsCatalog } from "../types/songs.ts";
import { buildSongsIndex, buildSongsIndexAsync, type SongsCatalogIndex } from "./songs-search.ts";

export {
  buildSongsIndex,
  buildSongsIndexAsync,
  getSongDetailById,
  searchSongsIndex,
  type SongsCatalogIndex,
} from "./songs-search.ts";

const gunzipAsync = promisify(zlib.gunzip);
let cachedCatalogIndex: SongsCatalogIndex | null = null;
let inFlightCatalogPromise: Promise<SongsCatalogIndex> | null = null;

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

export async function getSongsCatalogIndexAsync(
  baseDir = process.cwd()
): Promise<SongsCatalogIndex> {
  if (cachedCatalogIndex) return cachedCatalogIndex;
  if (inFlightCatalogPromise) return inFlightCatalogPromise;

  inFlightCatalogPromise = (async () => {
    const gzPath = path.resolve(baseDir, "data/songs-catalog.json.gz");
    const jsonPath = path.resolve(baseDir, "data/songs-catalog.json");

    let rawCatalog: RawSongsCatalog;
    if (fs.existsSync(gzPath)) {
      const compressed = await fs.promises.readFile(gzPath);
      const decompressed = await gunzipAsync(compressed);
      rawCatalog = JSON.parse(decompressed.toString("utf-8")) as RawSongsCatalog;
    } else if (fs.existsSync(jsonPath)) {
      rawCatalog = JSON.parse(await fs.promises.readFile(jsonPath, "utf-8")) as RawSongsCatalog;
    } else {
      rawCatalog = { source: "bibintomj/verseview-to-propresenter", categories: [], songs: [] };
    }

    const built = await buildSongsIndexAsync(rawCatalog);
    cachedCatalogIndex = built;
    return built;
  })().finally(() => {
    inFlightCatalogPromise = null;
  });

  return inFlightCatalogPromise;
}
