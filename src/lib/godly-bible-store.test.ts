import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CANON_66 } from "../data/canon";
import {
  extractChapterFromCompactBible,
  getGodlyMalayalamChapter,
  loadGodlyMalayalamBooks,
  type CompactBibleBooks,
} from "./godly-bible-store";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("extractChapterFromCompactBible returns 1-based VerseEntry list with normalized text", () => {
  const mockBooks: CompactBibleBooks = Array.from({ length: 66 }, () => []);
  mockBooks[0] = [["  ആദിയിൽ\n ദൈവം സൃഷ്ടിച്ചു.  ", "ഭൂമി പാഴായിരുന്നു."]];

  const verses = extractChapterFromCompactBible(mockBooks, "GEN", 1);
  assert.ok(verses);
  assert.equal(verses.length, 2);
  assert.deepEqual(verses[0], {
    verse: 1,
    verseKey: "GEN.1.1",
    text: "ആദിയിൽ ദൈവം സൃഷ്ടിച്ചു.",
  });
  assert.equal(verses[1]?.verse, 2);
  assert.equal(extractChapterFromCompactBible(mockBooks, "GEN", 99), null);
  assert.equal(extractChapterFromCompactBible(mockBooks, "NOPE", 1), null);
});

test("data/bible-ml-wp.json.gz loads all 66 books matching CANON_66 chapter counts", () => {
  const books = loadGodlyMalayalamBooks(ROOT_DIR);
  assert.ok(books, "Expected gzipped Malayalam database to load");
  if (!books) return;
  assert.equal(books.length, 66);

  let totalChapters = 0;
  let totalVerses = 0;
  for (let i = 0; i < CANON_66.length; i++) {
    const canonBook = CANON_66[i];
    const chapters: string[][] = books[i];
    assert.equal(
      chapters.length,
      canonBook.chapterCount,
      `Expected ${canonBook.id} to have ${canonBook.chapterCount} chapters`
    );
    totalChapters += chapters.length;
    for (let ch = 0; ch < chapters.length; ch++) {
      assert.ok(
        chapters[ch].length > 0,
        `Expected ${canonBook.id} chapter ${ch + 1} to have verses`
      );
      totalVerses += chapters[ch].length;
    }
  }

  assert.equal(totalChapters, 1189);
  assert.equal(totalVerses, 31105);
});

test("getGodlyMalayalamChapter returns verified verses across OT & NT", () => {
  const gen1 = getGodlyMalayalamChapter(ROOT_DIR, "GEN", 1);
  assert.ok(gen1 && gen1.length === 31);
  assert.equal(gen1[0]?.verseKey, "GEN.1.1");
  assert.ok(gen1[0]?.text.includes("ആദിയിൽ ദൈവം"));

  const exo22 = getGodlyMalayalamChapter(ROOT_DIR, "EXO", 22);
  assert.ok(exo22 && exo22.length > 0);
  assert.equal(exo22[0]?.verse, 1);

  const psa23 = getGodlyMalayalamChapter(ROOT_DIR, "PSA", 23);
  assert.ok(psa23 && psa23.length === 6);
  assert.ok(psa23[0]?.text.includes("ഇടയനാകുന്നു"));

  const jhn3 = getGodlyMalayalamChapter(ROOT_DIR, "JHN", 3);
  assert.ok(jhn3 && jhn3.length === 36);
  assert.ok(jhn3[15]?.text.includes("നിത്യജീവൻ"));

  const rev22 = getGodlyMalayalamChapter(ROOT_DIR, "REV", 22);
  assert.ok(rev22 && rev22.length === 21);
  assert.equal(rev22[20]?.verse, 21);
  assert.ok(rev22[20]?.text.includes("ആമേൻ"));
});
