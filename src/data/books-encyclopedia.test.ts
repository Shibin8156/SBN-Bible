import test from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "./canon";
import { BOOK_ENCYCLOPEDIA } from "./encyclopedia";
import {
  BOOK_CATEGORY_LABELS,
  estimateBookReadingMinutes,
  filterBookEncyclopedia,
  getBookCategoryLabel,
  getBookTestamentCounts,
} from "./books-encyclopedia-66";

test("BOOK_ENCYCLOPEDIA covers all 66 canonical books in exact CANON_66 order", () => {
  assert.equal(BOOK_ENCYCLOPEDIA.length, 66);
  assert.equal(CANON_66.length, 66);

  CANON_66.forEach((canonBook, idx) => {
    const entry = BOOK_ENCYCLOPEDIA[idx];
    assert.ok(entry, `Missing entry at index ${idx} (${canonBook.id})`);
    assert.equal(entry.bookNumber, idx + 1, `bookNumber mismatch for ${canonBook.id}`);
    assert.equal(entry.bookId, canonBook.id, `bookId mismatch at index ${idx}`);
    assert.equal(entry.slug, canonBook.slug, `slug mismatch for ${canonBook.id}`);
    assert.equal(entry.testament, canonBook.testament, `testament mismatch for ${canonBook.id}`);
    assert.equal(entry.category, canonBook.category, `category mismatch for ${canonBook.id}`);
    assert.equal(entry.chapterCount, canonBook.chapterCount, `chapterCount mismatch for ${canonBook.id}`);
  });
});

test("every book across the 66-book encyclopedia includes complete Inside-Bible and Outside-Bible bilingual fields", () => {
  for (const book of BOOK_ENCYCLOPEDIA) {
    assert.ok(book.verseCount > 0, `${book.bookId}: missing verseCount`);
    assert.ok(book.originalTitle.trim().length > 2, `${book.bookId}: missing originalTitle`);
    assert.ok(book.originalLanguageEn.trim().length > 2, `${book.bookId}: missing originalLanguageEn`);
    assert.ok(book.originalLanguageMl.trim().length > 2, `${book.bookId}: missing originalLanguageMl`);
    assert.ok(book.genreEn.trim().length > 3, `${book.bookId}: missing genreEn`);
    assert.ok(book.genreMl.trim().length > 3, `${book.bookId}: missing genreMl`);
    assert.ok(book.historicalSettingEn.trim().length > 10, `${book.bookId}: missing historicalSettingEn`);
    assert.ok(book.historicalSettingMl.trim().length > 5, `${book.bookId}: missing historicalSettingMl`);
    assert.ok(book.internalEvidenceEn.trim().length > 20, `${book.bookId}: missing internalEvidenceEn`);
    assert.ok(book.internalEvidenceMl.trim().length > 10, `${book.bookId}: missing internalEvidenceMl`);
    assert.ok(book.manuscriptEvidenceEn.trim().length > 15, `${book.bookId}: missing manuscriptEvidenceEn`);
    assert.ok(book.manuscriptEvidenceMl.trim().length > 10, `${book.bookId}: missing manuscriptEvidenceMl`);
    assert.ok(book.archaeologyAndExternalEn.trim().length > 20, `${book.bookId}: missing archaeologyAndExternalEn`);
    assert.ok(book.archaeologyAndExternalMl.trim().length > 10, `${book.bookId}: missing archaeologyAndExternalMl`);
    assert.ok(book.canonAndReceptionEn.trim().length > 15, `${book.bookId}: missing canonAndReceptionEn`);
    assert.ok(book.canonAndReceptionMl.trim().length > 10, `${book.bookId}: missing canonAndReceptionMl`);
    assert.ok(book.keyFiguresEn.length >= 1, `${book.bookId}: missing keyFiguresEn`);
    assert.ok(book.keyPlacesEn.length >= 1, `${book.bookId}: missing keyPlacesEn`);
    assert.ok(book.distinctiveFeaturesEn.length >= 2, `${book.bookId}: expected >= 2 distinctiveFeaturesEn`);
    assert.ok(book.distinctiveFeaturesMl.length >= 2, `${book.bookId}: expected >= 2 distinctiveFeaturesMl`);
    assert.ok(book.themesEn.length >= 3, `${book.bookId}: expected >= 3 themesEn`);
    assert.ok(book.themesMl.length >= 3, `${book.bookId}: expected >= 3 themesMl`);
    assert.ok(book.outlineEn.length >= 2, `${book.bookId}: expected >= 2 outlineEn sections`);
    assert.ok(book.keyVerses.length >= 2, `${book.bookId}: expected >= 2 keyVerses`);

    for (const vk of book.keyVerses) {
      const [id, chStr, vStr] = vk.split(".");
      assert.equal(id, book.bookId, `${book.bookId}: keyVerse ${vk} must reference ${book.bookId}`);
      const ch = parseInt(chStr, 10);
      const v = parseInt(vStr, 10);
      assert.ok(ch >= 1 && ch <= book.chapterCount, `${book.bookId}: keyVerse ${vk} chapter out of bounds`);
      assert.ok(v >= 1, `${book.bookId}: keyVerse ${vk} verse invalid`);
    }
  }
});

test("testament counts, filtering, reading time, and category labels work cleanly", () => {
  const counts = getBookTestamentCounts(BOOK_ENCYCLOPEDIA);
  assert.deepEqual(counts, { ALL: 66, OT: 39, NT: 27 });

  const otOnly = filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
    testament: "OT",
    category: "ALL",
    query: "",
  });
  assert.equal(otOnly.length, 39);

  const ntOnly = filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
    testament: "NT",
    category: "ALL",
    query: "",
  });
  assert.equal(ntOnly.length, 27);

  const byArchaeologyQuery = filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
    testament: "ALL",
    category: "ALL",
    query: "Tel Dan",
  });
  assert.ok(byArchaeologyQuery.some((b) => b.bookId === "2SA" || b.bookId === "1KI"));

  const byMalayalamQuery = filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
    testament: "ALL",
    category: "ALL",
    query: "വെളിപ്പാട്",
  });
  assert.equal(byMalayalamQuery.length, 1);
  assert.equal(byMalayalamQuery[0].bookId, "REV");

  const byManuscriptQuery = filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
    testament: "NT",
    category: "ALL",
    query: "P52",
  });
  assert.ok(byManuscriptQuery.some((b) => b.bookId === "JHN"));

  const byMalayalamEvidence = filterBookEncyclopedia(BOOK_ENCYCLOPEDIA, {
    testament: "OT",
    category: "ALL",
    query: "നബോനിദസ്",
  });
  assert.ok(byMalayalamEvidence.some((b) => b.bookId === "DAN"));

  assert.equal(estimateBookReadingMinutes(1533), 128);
  assert.equal(estimateBookReadingMinutes(14), 2);
  assert.equal(getBookCategoryLabel("minor_prophets", "en"), "Minor Prophets");
  assert.equal(getBookCategoryLabel("gospels", "ml"), "സുവിശേഷങ്ങൾ");

  for (const book of BOOK_ENCYCLOPEDIA) {
    assert.ok(BOOK_CATEGORY_LABELS[book.category], `${book.bookId}: missing category label`);
    assert.ok(getBookCategoryLabel(book.category, "en").length > 2);
    assert.ok(getBookCategoryLabel(book.category, "ml").length > 2);
  }
});
