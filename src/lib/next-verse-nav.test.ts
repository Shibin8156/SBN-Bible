import test from "node:test";
import assert from "node:assert/strict";
import { findNextVerseInChapters } from "./next-verse-nav.ts";

test("findNextVerseInChapters advances to the following verse in the same chapter", () => {
  const result = findNextVerseInChapters({
    current: { bookSlug: "john", chapter: 3, verse: 16 },
    chapterPrimary: [
      { verse: 16, verseKey: "JHN.3.16", text: "For God so loved the world" },
      { verse: 17, verseKey: "JHN.3.17", text: "For God did not send his Son" },
    ],
    chapterSecondary: [
      { verse: 17, verseKey: "JHN.3.17", text: "ദൈവം തന്റെ പുത്രനെ അയച്ചില്ല" },
    ],
  });

  assert.equal(result.needsNextChapter, false);
  assert.equal(result.endOfBook, false);
  assert.equal(result.nextVerse?.referenceEn, "John 3:17");
  assert.equal(result.nextVerse?.referenceMl, "യോഹന്നാൻ 3:17");
  assert.equal(result.nextVerse?.slidePrimary, "17 For God did not send his Son");
  assert.equal(result.nextVerse?.slideSecondary, "17 ദൈവം തന്റെ പുത്രനെ അയച്ചില്ല");
  assert.equal(result.nextVerse?.isNextChapter, false);
});

test("findNextVerseInChapters rolls past a multi-verse range endVerse", () => {
  const result = findNextVerseInChapters({
    current: { bookSlug: "psalms", chapter: 23, verse: 1, endVerse: 2 },
    chapterPrimary: [
      { verse: 1, verseKey: "PSA.23.1", text: "The Lord is my shepherd" },
      { verse: 2, verseKey: "PSA.23.2", text: "He makes me lie down" },
      { verse: 3, verseKey: "PSA.23.3", text: "He restores my soul" },
    ],
  });

  assert.equal(result.nextVerse?.verse, 3);
  assert.equal(result.nextVerse?.referenceEn, "Psalms 23:3");
  assert.equal(result.nextVerse?.sourceKey, "psalms:23:2");
});

test("findNextVerseInChapters requests and resolves the next chapter at chapter end", () => {
  const ask = findNextVerseInChapters({
    current: { bookSlug: "psalms", chapter: 23, verse: 6 },
    chapterPrimary: [{ verse: 6, verseKey: "PSA.23.6", text: "Surely goodness and mercy" }],
  });
  assert.equal(ask.needsNextChapter, true);
  assert.equal(ask.nextChapterNumber, 24);
  assert.equal(ask.endOfBook, false);

  const resolved = findNextVerseInChapters({
    current: { bookSlug: "psalms", chapter: 23, verse: 6 },
    chapterPrimary: [{ verse: 6, verseKey: "PSA.23.6", text: "Surely goodness and mercy" }],
    nextChapterPrimary: [{ verse: 1, verseKey: "PSA.24.1", text: "The earth is Yahweh's" }],
  });
  assert.equal(resolved.nextVerse?.chapter, 24);
  assert.equal(resolved.nextVerse?.verse, 1);
  assert.equal(resolved.nextVerse?.isNextChapter, true);
  assert.equal(resolved.nextVerse?.referenceEn, "Psalms 24:1");
});

test("findNextVerseInChapters detects endOfBook at the final verse of Revelation", () => {
  const result = findNextVerseInChapters({
    current: { bookSlug: "revelation", chapter: 22, verse: 21 },
    chapterPrimary: [{ verse: 21, verseKey: "REV.22.21", text: "The grace of the Lord Jesus" }],
  });
  assert.equal(result.nextVerse, null);
  assert.equal(result.needsNextChapter, false);
  assert.equal(result.endOfBook, true);
});
