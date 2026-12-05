import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSongsIndex,
  getSongDetailById,
  getSongsCatalogIndex,
  searchSongsIndex,
} from "./songs-store.ts";
import type { RawSongsCatalog } from "../types/songs.ts";

const FIXTURE_CATALOG: RawSongsCatalog = {
  source: "test-fixture",
  categories: [
    { id: "malayalam", labelEn: "Malayalam", labelMl: "മലയാളം" },
    { id: "english", labelEn: "English", labelMl: "ഇംഗ്ലീഷ്" },
  ],
  songs: [
    {
      id: 101,
      t: "Aa Yesuve",
      t2: "ആ യേശുവേ",
      c: "malayalam",
      k: "C",
      a: "T K Samuel",
      n: "",
      g: "",
      y: "https://www.youtube.com/watch?v=abc",
      s: ["ആ യേശുവേ എൻ പ്രിയനേ", "കൃപയാൽ നടത്തണമേ"],
      s2: ["Aa yeshuve en priyane", "Kripayaal nadathaname"],
    },
    {
      id: 102,
      t: "Grace Alone",
      t2: "",
      c: "english",
      k: "G",
      a: "Public Domain",
      n: "",
      g: "",
      y: "",
      s: ["By grace alone we stand today", "And sing of Yeshuva's mercy"],
    },
    {
      id: 103,
      t: "Swarggame En Puram",
      t2: "സ്വർഗ്ഗമേ എൻ പുരം",
      c: "malayalam",
      k: "D",
      a: "",
      n: "",
      g: "",
      y: "",
      s: ["ആ സ്വർഗ്ഗമേ എൻ പുരം", "കണ്ടിടും എൻ പ്രിയനെ"],
      s2: ["Aa swarggame en puram", "Kandidum en priyane"],
    },
  ],
};

test("buildSongsIndex and searchSongsIndex prioritize title matches and filter categories", () => {
  const index = buildSongsIndex(FIXTURE_CATALOG);
  assert.equal(index.totalSongs, 3);
  assert.equal(index.categories[0].count, 2);
  assert.equal(index.categories[1].count, 1);

  const mlOnly = searchSongsIndex(index, { category: "malayalam" });
  assert.equal(mlOnly.total, 2);

  // "yeshuve" appears in title of 101 ("Aa Yesuve") and lyrics of 102 ("Yeshuva's" no, let's test "priyan")
  const priyanMatches = searchSongsIndex(index, { query: "priyane" });
  assert.equal(priyanMatches.total, 2);

  const titlePriority = searchSongsIndex(index, { query: "swarggame" });
  assert.equal(titlePriority.items[0].id, 103);

  const byLetter = searchSongsIndex(index, { letter: "G" });
  assert.equal(byLetter.total, 1);
  assert.equal(byLetter.items[0].id, 102);

  const savedEmpty = searchSongsIndex(index, { ids: [] });
  assert.equal(savedEmpty.total, 0);

  const detail = getSongDetailById(index, 101);
  assert.ok(detail);
  assert.equal(detail.slides.length, 2);
  assert.equal(detail.slidesSecondary.length, 2);
  assert.equal(detail.youtubeUrl, "https://www.youtube.com/watch?v=abc");
});

test("real exported VerseView songs catalog loads cleanly with Malayalam, English, and Sunday School songs only", () => {
  const realIndex = getSongsCatalogIndex(process.cwd());
  assert.equal(realIndex.totalSongs, 4936);
  assert.deepEqual(
    realIndex.categories.map((c) => c.id).sort(),
    ["english", "malayalam", "sunday-school"]
  );
  const mlCat = realIndex.categories.find((c) => c.id === "malayalam");
  assert.ok(mlCat);
  assert.equal(mlCat.count, 4785);

  const searchRes = searchSongsIndex(realIndex, {
    category: "malayalam",
    query: "ennu kanum",
  });
  assert.ok(searchRes.total >= 1);
  const song = getSongDetailById(realIndex, searchRes.items[0].id);
  assert.ok(song);
  assert.ok(song.slides.length >= 1);
  assert.ok(song.slidesSecondary.length >= 1);
});
