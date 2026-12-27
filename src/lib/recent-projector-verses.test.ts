import test from "node:test";
import assert from "node:assert/strict";
import {
  buildRecentVerseId,
  cleanRecentVerseSnippet,
  clearUnpinnedRecentProjectorVerses,
  extractLiveVerseRangeFromSlideText,
  formatRecentVerseReference,
  parseVerseRangeFromSelection,
  removeRecentProjectorVerse,
  togglePinRecentProjectorVerse,
  upsertRecentProjectorVerse,
  type RecentProjectorVerse,
} from "./recent-projector-verses.ts";

test("buildRecentVerseId formats single and range verse identifiers consistently", () => {
  assert.equal(buildRecentVerseId("john", 3, 16), "john:3:16");
  assert.equal(buildRecentVerseId("psalms", 23, 1, 4), "psalms:23:1-4");
  assert.equal(buildRecentVerseId("psalms", 23, 4, 4), "psalms:23:4");
});

test("formatRecentVerseReference resolves localized English and Malayalam references", () => {
  assert.equal(formatRecentVerseReference("john", 3, 16, undefined, "en"), "John 3:16");
  assert.equal(formatRecentVerseReference("john", 3, 16, undefined, "ml"), "യോഹന്നാൻ 3:16");
  assert.equal(formatRecentVerseReference("romans", 8, 28, 30, "en"), "Romans 8:28-30");
});

test("upsertRecentProjectorVerse deduplicates, increments hitCount, and preserves pinned Core verses", () => {
  let list: RecentProjectorVerse[] = [];
  list = upsertRecentProjectorVerse(
    list,
    {
      bookSlug: "john",
      chapter: 3,
      verse: 16,
      snippetEn: "16 For God so loved the world...",
      pinned: true,
    },
    { now: 1000, maxUnpinned: 3 }
  );

  // Add 4 unpinned cross-reference verses (cap = 3)
  list = upsertRecentProjectorVerse(list, { bookSlug: "romans", chapter: 8, verse: 28 }, { now: 2000, maxUnpinned: 3 });
  list = upsertRecentProjectorVerse(list, { bookSlug: "psalms", chapter: 23, verse: 1 }, { now: 3000, maxUnpinned: 3 });
  list = upsertRecentProjectorVerse(list, { bookSlug: "isaiah", chapter: 41, verse: 10 }, { now: 4000, maxUnpinned: 3 });
  list = upsertRecentProjectorVerse(list, { bookSlug: "philippians", chapter: 4, verse: 13 }, { now: 5000, maxUnpinned: 3 });

  // Core pinned verse stays at index 0 and is NEVER evicted
  assert.equal(list[0].id, "john:3:16");
  assert.equal(list[0].pinned, true);
  assert.equal(list[0].snippetEn, "For God so loved the world...");
  assert.equal(list.length, 4); // 1 pinned + 3 unpinned

  // Oldest unpinned (Romans 8:28) was evicted
  assert.equal(list.some((item) => item.id === "romans:8:28"), false);

  // Re-opening John 3:16 updates hitCount and preserves snippet & pin
  list = upsertRecentProjectorVerse(
    list,
    {
      bookSlug: "john",
      chapter: 3,
      verse: 16,
      snippetMl: "16 എന്തെന്നാൽ ദൈവം...",
    },
    { now: 6000, maxUnpinned: 3 }
  );
  assert.equal(list[0].hitCount, 2);
  assert.equal(list[0].pinned, true);
  assert.equal(list[0].snippetEn, "For God so loved the world...");
  assert.equal(list[0].snippetMl, "എന്തെന്നാൽ ദൈവം...");
});

test("togglePinRecentProjectorVerse, remove, and clearUnpinned preserve Core Subject verses", () => {
  let list: RecentProjectorVerse[] = [];
  list = upsertRecentProjectorVerse(list, { bookSlug: "john", chapter: 3, verse: 16 }, { now: 100 });
  list = upsertRecentProjectorVerse(list, { bookSlug: "romans", chapter: 8, verse: 28 }, { now: 200 });

  assert.equal(list[0].id, "romans:8:28");

  // Pin John 3:16 -> jumps ahead of Romans 8:28 even though Romans is newer
  list = togglePinRecentProjectorVerse(list, "john:3:16");
  assert.equal(list[0].id, "john:3:16");
  assert.equal(list[0].pinned, true);

  // Clear unpinned removes Romans 8:28 while keeping Core John 3:16
  list = clearUnpinnedRecentProjectorVerses(list);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, "john:3:16");

  // Explicit remove works on any entry
  list = removeRecentProjectorVerse(list, "john:3:16");
  assert.equal(list.length, 0);
});

test("extractLiveVerseRangeFromSlideText and parseVerseRangeFromSelection detect single and multi-verse slides", () => {
  assert.deepEqual(
    extractLiveVerseRangeFromSlideText("16. For God so loved the world"),
    { verse: 16 }
  );
  assert.deepEqual(
    extractLiveVerseRangeFromSlideText("1 The Lord is my shepherd\n2 He makes me lie down"),
    { verse: 1, endVerse: 2 }
  );
  assert.equal(extractLiveVerseRangeFromSlideText("Amazing grace how sweet the sound"), null);
  assert.deepEqual(parseVerseRangeFromSelection("1-4"), { verse: 1, endVerse: 4 });
  assert.equal(cleanRecentVerseSnippet("  16. For God so loved  \n the world  "), "For God so loved the world");
});
