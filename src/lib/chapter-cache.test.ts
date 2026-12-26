import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildChapterCacheKey,
  buildNearbyPrefetchTargets,
  ChapterMemoryCache,
} from "./chapter-cache";

describe("ChapterMemoryCache", () => {
  it("stores, retrieves, and ignores empty verse lists", () => {
    const cache = new ChapterMemoryCache(32);
    cache.set("ml-irvmal", "jhn", 1, {
      verses: [{ verse: 1, verseKey: "JHN.1.1", text: "ആദിയിൽ വചനം ഉണ്ടായിരുന്നു." }],
      sourceNote: "Offline Full Bible",
    });

    cache.set("ml-irvmal", "jhn", 2, {
      verses: [],
      sourceNote: "Empty",
    });

    assert.equal(cache.has("ml-irvmal", "JHN", 1), true);
    assert.equal(cache.has("ml-irvmal", "JHN", 2), false);
    assert.equal(cache.get("ml-irvmal", "JHN", 1)?.verses[0].verse, 1);
    assert.equal(buildChapterCacheKey("en-web", "gen", 3.9), "en-web:GEN:3");
  });

  it("evicts least recently used entries when exceeding maxEntries", () => {
    const cache = new ChapterMemoryCache(16);
    for (let ch = 1; ch <= 16; ch++) {
      cache.set("en-web", "PSA", ch, {
        verses: [{ verse: 1, verseKey: `PSA.${ch}.1`, text: `Psalm ${ch}` }],
        sourceNote: "Test",
      });
    }
    // Touch chapter 1 so chapter 2 becomes oldest
    assert.ok(cache.get("en-web", "PSA", 1));
    cache.set("en-web", "PSA", 17, {
      verses: [{ verse: 1, verseKey: "PSA.17.1", text: "Psalm 17" }],
      sourceNote: "Test",
    });

    assert.equal(cache.size, 16);
    assert.equal(cache.has("en-web", "PSA", 1), true);
    assert.equal(cache.has("en-web", "PSA", 2), false);
    assert.equal(cache.has("en-web", "PSA", 17), true);
  });
});

describe("buildNearbyPrefetchTargets", () => {
  it("prioritizes immediate next and prev chapters, then nearby chapters in the book without duplicates", () => {
    const targets = buildNearbyPrefetchTargets({
      bookSlug: "john",
      bookId: "JHN",
      chapter: 4,
      chapterCount: 21,
      prevTarget: { bookSlug: "john", bookId: "JHN", chapter: 3 },
      nextTarget: { bookSlug: "john", bookId: "JHN", chapter: 5 },
      aheadCount: 3,
    });

    assert.deepEqual(
      targets.map((t) => `${t.bookId}:${t.chapter}`),
      ["JHN:5", "JHN:3", "JHN:6", "JHN:7", "JHN:2"]
    );
  });

  it("handles cross-book boundary cleanly at chapter 1 and final chapter", () => {
    const targets = buildNearbyPrefetchTargets({
      bookSlug: "2-thessalonians",
      bookId: "2TH",
      chapter: 1,
      chapterCount: 3,
      prevTarget: { bookSlug: "1-thessalonians", bookId: "1TH", chapter: 5 },
      nextTarget: { bookSlug: "2-thessalonians", bookId: "2TH", chapter: 2 },
      aheadCount: 3,
    });

    assert.deepEqual(
      targets.map((t) => `${t.bookId}:${t.chapter}`),
      ["2TH:2", "1TH:5", "2TH:3"]
    );
  });
});
