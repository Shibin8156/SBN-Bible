import test from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "../data/canon";
import {
  expandVerseNumbers,
  formatPassageApiQuery,
  formatPassageDisplay,
  formatVerseSelectionLabel,
  isVerseInSelection,
  normalizeVerseRange,
  parsePassageRefOrRange,
} from "./passage-selection";

test("normalizeVerseRange handles single, forward, reversed, and clamped ranges", () => {
  assert.deepEqual(normalizeVerseRange(10), { mode: "single", verse: 10 });
  assert.deepEqual(normalizeVerseRange(10, 10), { mode: "single", verse: 10 });
  assert.deepEqual(normalizeVerseRange(10, 20), { mode: "range", start: 10, end: 20 });
  assert.deepEqual(normalizeVerseRange(20, 10), { mode: "range", start: 10, end: 20 });
  assert.deepEqual(normalizeVerseRange(10, 50, 39), { mode: "range", start: 10, end: 39 });
});

test("parsePassageRefOrRange parses single verse, verse ranges with spaces/dashes, and whole chapter", () => {
  const single = parsePassageRefOrRange("Luke 5:10", CANON_66);
  assert.equal(single?.book.id, "LUK");
  assert.equal(single?.chapter, 5);
  assert.deepEqual(single?.selection, { mode: "single", verse: 10 });

  const spacedDashRange = parsePassageRefOrRange("Luke 5:10 - 20", CANON_66);
  assert.equal(spacedDashRange?.book.id, "LUK");
  assert.equal(spacedDashRange?.chapter, 5);
  assert.deepEqual(spacedDashRange?.selection, { mode: "range", start: 10, end: 20 });

  const canonicalRange = parsePassageRefOrRange("LUK.5.10-20", CANON_66);
  assert.equal(canonicalRange?.book.id, "LUK");
  assert.equal(canonicalRange?.chapter, 5);
  assert.deepEqual(canonicalRange?.selection, { mode: "range", start: 10, end: 20 });

  const spokenToRange = parsePassageRefOrRange("Luke 5 10 to 20", CANON_66);
  assert.equal(spokenToRange?.book.id, "LUK");
  assert.equal(spokenToRange?.chapter, 5);
  assert.deepEqual(spokenToRange?.selection, { mode: "range", start: 10, end: 20 });

  const wholeChapter = parsePassageRefOrRange("Luke Chapter 5", CANON_66);
  assert.equal(wholeChapter?.book.id, "LUK");
  assert.equal(wholeChapter?.chapter, 5);
  assert.deepEqual(wholeChapter?.selection, { mode: "all" });
});

test("format helpers produce readable EN/ML labels and canonical API queries", () => {
  const luke = CANON_66.find((b) => b.id === "LUK")!;
  const range = { mode: "range" as const, start: 10, end: 20 };

  assert.equal(formatPassageDisplay(luke, 5, range, "en"), "Luke 5:10–20");
  assert.equal(formatPassageDisplay(luke, 5, range, "ml"), `${luke.nameMl} 5:10–20`);
  assert.equal(formatVerseSelectionLabel(range, "en"), "10–20");
  assert.equal(formatPassageApiQuery(luke, 5, range), "LUK.5.10-20");

  const single = { mode: "single" as const, verse: 10 };
  assert.equal(formatPassageApiQuery(luke, 5, single), "LUK.5.10");
  assert.equal(formatVerseSelectionLabel(single, "en"), "10");
});

test("expandVerseNumbers and isVerseInSelection cover range bounds accurately", () => {
  const range = { mode: "range" as const, start: 10, end: 20 };
  const expanded = expandVerseNumbers(range, 39);
  assert.equal(expanded.length, 11);
  assert.equal(expanded[0], 10);
  assert.equal(expanded[10], 20);
  assert.equal(isVerseInSelection(9, range), false);
  assert.equal(isVerseInSelection(10, range), true);
  assert.equal(isVerseInSelection(15, range), true);
  assert.equal(isVerseInSelection(20, range), true);
  assert.equal(isVerseInSelection(21, range), false);
});
