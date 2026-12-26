import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CANON_66 } from "../data/canon";
import { extractFbiChapter, getFbiChapter, loadFbiBibleData } from "./fbi-bible-store";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("FBI Malayalam Open Bible dataset loads all 66 books without leftover USFM tags", () => {
  const data = loadFbiBibleData(ROOT_DIR);
  assert.ok(data, "Expected data/bible-fbi.json.gz to load");
  if (!data) return;

  assert.equal(Object.keys(data).length, 66);
  for (const book of CANON_66) {
    const bookChapters = data[book.id];
    const chCount: number = bookChapters ? Object.keys(bookChapters).length : 0;
    assert.equal(chCount, book.chapterCount, `Expected ${book.id} to have ${book.chapterCount} chapters`);
  }

  const psa3 = getFbiChapter(ROOT_DIR, "PSA", 3);
  assert.ok(psa3 && psa3.length > 0);
  assert.ok(psa3.every((v) => !v.text.includes("\\")), "Expected no leftover USFM tags in PSA 3");

  const jhn3 = getFbiChapter(ROOT_DIR, "JHN", 3);
  assert.ok(jhn3 && jhn3[15]?.text.includes("നിത്യജീവൻ"));
  assert.equal(extractFbiChapter(data, "NOPE", 1), null);
});
