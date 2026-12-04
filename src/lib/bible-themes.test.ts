import test from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "../data/canon";
import {
  BOOK_CATEGORY_THEMES,
  VERSE_HIGHLIGHT_CLASS_MAP,
  VERSE_HIGHLIGHT_SWATCHES,
  getBookCategoryTheme,
} from "./bible-themes";

test("BOOK_CATEGORY_THEMES covers every category used in CANON_66 with dual-theme classes", () => {
  const usedCategories = new Set(CANON_66.map((book) => book.category));
  assert.equal(usedCategories.size, 10);

  for (const cat of usedCategories) {
    const theme = getBookCategoryTheme(cat);
    assert.equal(theme.category, cat);
    assert.ok(theme.labelEn.length > 0);
    assert.ok(theme.labelMl.length > 0);
    assert.ok(theme.headerBgClass.includes("dark:"), `${cat} headerBgClass needs dark: variant`);
    assert.ok(theme.headerBorderClass.includes("dark:"), `${cat} headerBorderClass needs dark: variant`);
    assert.ok(theme.eyebrowTextClass.includes("dark:"), `${cat} eyebrowTextClass needs dark: variant`);
    assert.ok(theme.verseNumClass.includes("dark:"), `${cat} verseNumClass needs dark: variant`);
    assert.ok(theme.badgeClass.includes("dark:"), `${cat} badgeClass needs dark: variant`);
  }
  assert.equal(Object.keys(BOOK_CATEGORY_THEMES).length, 10);
});

test("VERSE_HIGHLIGHT_SWATCHES covers all 4 highlight colors with light and dark classes", () => {
  assert.equal(VERSE_HIGHLIGHT_SWATCHES.length, 4);
  for (const swatch of VERSE_HIGHLIGHT_SWATCHES) {
    assert.ok(swatch.verseBgClass.includes("dark:"), `${swatch.id} verseBgClass needs dark: variant`);
    assert.equal(VERSE_HIGHLIGHT_CLASS_MAP[swatch.id], swatch.verseBgClass);
  }
});
