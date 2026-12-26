import test from "node:test";
import assert from "node:assert/strict";
import {
  filterCanonBooks,
  findBookByQuickQuery,
  loadRecentProjectorBooks,
  parseQuickBibleJump,
} from "./bible-quick-jump.ts";

test("findBookByQuickQuery resolves English, shorthand, numbered, and Malayalam names", () => {
  assert.equal(findBookByQuickQuery("jn")?.slug, "john");
  assert.equal(findBookByQuickQuery("ps")?.slug, "psalms");
  assert.equal(findBookByQuickQuery("1co")?.slug, "1-corinthians");
  assert.equal(findBookByQuickQuery("rom")?.slug, "romans");
  assert.equal(findBookByQuickQuery("rev")?.slug, "revelation");
  assert.equal(findBookByQuickQuery("യോഹ")?.slug, "john");
  assert.equal(findBookByQuickQuery("സങ്കീ")?.slug, "psalms");
});

test("filterCanonBooks scopes by category and prioritizes exact/abbreviation matches", () => {
  const jnMatches = filterCanonBooks("jn", "all");
  assert.equal(jnMatches[0]?.slug, "john");

  const gospelMatches = filterCanonBooks("", "gospels");
  assert.deepEqual(
    gospelMatches.map((b) => b.slug),
    ["matthew", "mark", "luke", "john"]
  );

  const otPsalms = filterCanonBooks("ps", "ot");
  assert.equal(otPsalms[0]?.slug, "psalms");

  const ntPsalms = filterCanonBooks("ps", "nt");
  assert.equal(ntPsalms.some((b) => b.slug === "psalms"), false);
});

test("parseQuickBibleJump handles compact, spaced, Malayalam, and numbered references", () => {
  const jn316 = parseQuickBibleJump("jn 3 16");
  assert.equal(jn316?.book.slug, "john");
  assert.equal(jn316?.chapter, 3);
  assert.equal(jn316?.verse, 16);
  assert.equal(jn316?.hasExplicitVerse, true);

  const compact = parseQuickBibleJump("jn3:16");
  assert.equal(compact?.book.slug, "john");
  assert.equal(compact?.chapter, 3);
  assert.equal(compact?.verse, 16);

  const ps23 = parseQuickBibleJump("ps23");
  assert.equal(ps23?.book.slug, "psalms");
  assert.equal(ps23?.chapter, 23);
  assert.equal(ps23?.hasExplicitVerse, false);

  const cor13 = parseQuickBibleJump("1co 13:4-7");
  assert.equal(cor13?.book.slug, "1-corinthians");
  assert.equal(cor13?.chapter, 13);
  assert.equal(cor13?.verse, 4);
  assert.equal(cor13?.endVerse, 7);

  const mlJump = parseQuickBibleJump("യോഹന്നാൻ 3:16");
  assert.equal(mlJump?.book.slug, "john");
  assert.equal(mlJump?.chapter, 3);
  assert.equal(mlJump?.verse, 16);

  const clamped = parseQuickBibleJump("jn 99");
  assert.equal(clamped?.book.slug, "john");
  assert.equal(clamped?.chapter, 21);
});

test("loadRecentProjectorBooks returns church staples cleanly without window", () => {
  const defaults = loadRecentProjectorBooks();
  assert.equal(defaults.length, 8);
  assert.equal(defaults[0]?.slug, "psalms");
  assert.equal(defaults[1]?.slug, "john");
});
