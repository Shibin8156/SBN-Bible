import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CANON_66 } from "../data/canon.ts";
import { getNkjvChapter, loadNkjvBooks } from "./nkjv-bible-store.ts";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

test("data/bible-en-nkjv.json.gz loads all 66 books matching CANON_66 chapter counts", () => {
  const books = loadNkjvBooks(ROOT_DIR);
  assert.ok(books, "Expected data/bible-en-nkjv.json.gz to load");
  assert.equal(books.length, CANON_66.length);

  for (let i = 0; i < CANON_66.length; i++) {
    assert.equal(
      books[i].length,
      CANON_66[i].chapterCount,
      `Chapter count mismatch for ${CANON_66[i].id}`
    );
  }
});

test("getNkjvChapter returns clean, properly spaced verses across OT and NT", () => {
  const gen1 = getNkjvChapter(ROOT_DIR, "GEN", 1);
  assert.ok(gen1 && gen1.length === 31);
  assert.match(gen1[0].text, /In the beginning God created/);
  assert.match(gen1[3].text, /that it was good/);
  assert.match(gen1[15].text, /He made the stars also/);
  assert.match(gen1[29].text, /there is life, I have given/);
  assert.match(gen1[30].text, /indeed it was very good/);

  const psa23 = getNkjvChapter(ROOT_DIR, "PSA", 23);
  assert.ok(psa23 && psa23.length === 6);
  assert.match(psa23[0].text, /The Lord is my shepherd; I shall not want\./);

  const jhn3 = getNkjvChapter(ROOT_DIR, "JHN", 3);
  assert.ok(jhn3 && jhn3.length === 36);
  assert.match(jhn3[15].text, /For God so loved the world/);

  const rom8 = getNkjvChapter(ROOT_DIR, "ROM", 8);
  assert.ok(rom8 && rom8.length === 39);
  assert.match(rom8[27].text, /all things work together for good/);

  const rev22 = getNkjvChapter(ROOT_DIR, "REV", 22);
  assert.ok(rev22 && rev22.length === 21);
  assert.match(rev22[20].text, /Amen\./);
});
