import test from "node:test";
import assert from "node:assert/strict";
import {
  EXPLORE_MODULE_META,
  EXPLORE_SECTION_ORDER,
  formatExploreModuleCount,
  getAdjacentExploreSection,
  getExploreModuleCount,
  pickRandomExploreBookId,
  stepExploreBookId,
} from "./explore-hub";

const SAMPLE_COUNTS = {
  books: 66,
  patterns: 25,
  characters: 52,
  places: 44,
  languages: 38,
  crossrefs: 90,
  timeline: 28,
  topics: 24,
  visuals: 19,
  quizzes: 18,
};

test("module metadata covers every Explore section in order", () => {
  assert.equal(EXPLORE_MODULE_META.length, EXPLORE_SECTION_ORDER.length);
  for (const id of EXPLORE_SECTION_ORDER) {
    assert.ok(
      EXPLORE_MODULE_META.some((m) => m.id === id),
      `Missing metadata for ${id}`
    );
  }
});

test("count lookup and formatting produce exact localized strings", () => {
  assert.equal(getExploreModuleCount("books", SAMPLE_COUNTS), 66);
  assert.equal(getExploreModuleCount("search", SAMPLE_COUNTS), null);
  assert.equal(formatExploreModuleCount("places", SAMPLE_COUNTS, "en"), "44 Sites");
  assert.equal(formatExploreModuleCount("books", SAMPLE_COUNTS, "ml"), "66 പുസ്തകങ്ങൾ");
  assert.equal(formatExploreModuleCount("search", SAMPLE_COUNTS, "en"), "Full Index");
});

test("adjacent Explore section wraps cleanly forward and backward", () => {
  assert.equal(getAdjacentExploreSection("books", -1), "search");
  assert.equal(getAdjacentExploreSection("search", 1), "books");
  assert.equal(getAdjacentExploreSection("characters", 1), "places");
});

test("book stepping and random picker never stall on current book", () => {
  const books = [{ bookId: "GEN" }, { bookId: "EXO" }, { bookId: "LEV" }];
  assert.equal(stepExploreBookId(books, "GEN", -1), "LEV");
  assert.equal(stepExploreBookId(books, "LEV", 1), "GEN");
  assert.equal(stepExploreBookId(books, "GEN", 1), "EXO");

  const picked = pickRandomExploreBookId(books, "GEN", 0.0);
  assert.equal(picked, "EXO");
  const pickedLast = pickRandomExploreBookId(books, "GEN", 0.99);
  assert.equal(pickedLast, "LEV");
  assert.equal(pickRandomExploreBookId([{ bookId: "GEN" }], "GEN", 0.5), "GEN");
});
