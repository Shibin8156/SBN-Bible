import test from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "../data/canon.ts";
import {
  buildPickerCacheKey,
  getChapterNumbersForBook,
  getEstimatedVerseCountFallback,
  parseQuickJumpTarget,
  resolveVerseNumbersForPicker,
} from "./verse-navigation.ts";

test("getChapterNumbersForBook returns full canonical chapter list for 1 Samuel and Psalms", () => {
  const oneSamuel = CANON_66.find((b) => b.slug === "1-samuel");
  assert.ok(oneSamuel);
  const chapters = getChapterNumbersForBook(oneSamuel);
  assert.equal(chapters.length, 31);
  assert.equal(chapters[0], 1);
  assert.equal(chapters[chapters.length - 1], 31);

  const jude = CANON_66.find((b) => b.slug === "jude");
  assert.ok(jude);
  assert.deepEqual(getChapterNumbersForBook(jude), [1]);
});

test("resolveVerseNumbersForPicker extracts sorted unique verse numbers from chapter verses", () => {
  const list = resolveVerseNumbersForPicker([
    { verse: 3 },
    { verse: 1 },
    { verse: 2 },
    { verse: 2 },
  ]);
  assert.deepEqual(list, [1, 2, 3]);
});

test("resolveVerseNumbersForPicker falls back cleanly when verses are unavailable", () => {
  const fallback = resolveVerseNumbersForPicker(undefined, 27);
  assert.equal(fallback.length, 27);
  assert.equal(fallback[0], 1);
  assert.equal(fallback[26], 27);
  assert.equal(getEstimatedVerseCountFallback("PSA", 119), 176);
  assert.equal(getEstimatedVerseCountFallback("1SA", 10), 27);
});

test("parseQuickJumpTarget parses book, chapter, and specific verse", () => {
  const samuelTarget = parseQuickJumpTarget("1 Samuel 10:6", CANON_66);
  assert.ok(samuelTarget);
  assert.equal(samuelTarget.book.slug, "1-samuel");
  assert.equal(samuelTarget.chapter, 10);
  assert.equal(samuelTarget.verse, 6);

  const chapterOnly = parseQuickJumpTarget("Matthew 5", CANON_66);
  assert.ok(chapterOnly);
  assert.equal(chapterOnly.book.slug, "matthew");
  assert.equal(chapterOnly.chapter, 5);
  assert.equal(chapterOnly.verse, undefined);

  const rangeStart = parseQuickJumpTarget("Luke 5:10-20", CANON_66);
  assert.ok(rangeStart);
  assert.equal(rangeStart.book.slug, "luke");
  assert.equal(rangeStart.chapter, 5);
  assert.equal(rangeStart.verse, 10);
});

test("buildPickerCacheKey formats stable chapter cache keys", () => {
  assert.equal(buildPickerCacheKey("en-web", "1sa", 10), "en-web:1SA:10");
});
