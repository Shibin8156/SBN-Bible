import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyConnectionConfidence,
  findSharedConcepts,
  parseTskRangeRef,
  popRelatedTrail,
  pushRelatedTrail,
  type RelatedTrailNode,
} from "./verse-related-helpers.ts";
import { getDeepRelatedVerses } from "./cross-ref-store.ts";

test("parseTskRangeRef handles single verse, same-chapter range, and cross-chapter range", () => {
  const single = parseTskRangeRef("REV.4.11");
  assert.equal(single?.bookId, "REV");
  assert.equal(single?.bookSlug, "revelation");
  assert.equal(single?.isRange, false);
  assert.equal(single?.refLabelEn, "Revelation 4:11");

  const sameCh = parseTskRangeRef("JHN.7.38-39");
  assert.equal(sameCh?.startChapter, 7);
  assert.equal(sameCh?.startVerse, 38);
  assert.equal(sameCh?.endVerse, 39);
  assert.equal(sameCh?.isRange, true);
  assert.equal(sameCh?.refLabelEn, "John 7:38–39");

  const crossCh = parseTskRangeRef("PRO.8.22-9.5");
  assert.equal(crossCh?.endChapter, 9);
  assert.equal(crossCh?.endVerse, 5);
  assert.equal(crossCh?.refLabelEn, "Proverbs 8:22–9:5");
});

test("classifyConnectionConfidence grades vote consensus cleanly", () => {
  assert.equal(classifyConnectionConfidence(250), "core");
  assert.equal(classifyConnectionConfidence(48), "strong");
  assert.equal(classifyConnectionConfidence(8), "supporting");
});

test("findSharedConcepts stems English words and detects shared scripture themes", () => {
  const shared = findSharedConcepts(
    "whoever drinks of the water that I will give him will never thirst again",
    "If anyone is thirsty, let him come to me and drink"
  );
  assert.ok(shared.some((w) => w.startsWith("drink") || w.startsWith("thirst")));
});

test("pushRelatedTrail and popRelatedTrail manage exploration breadcrumb cleanly", () => {
  const a: RelatedTrailNode = {
    bookSlug: "john",
    bookId: "JHN",
    chapter: 4,
    verse: 14,
    verseKey: "JHN.4.14",
    refLabelEn: "John 4:14",
    refLabelMl: "യോഹന്നാൻ 4:14",
  };
  const b: RelatedTrailNode = {
    bookSlug: "isaiah",
    bookId: "ISA",
    chapter: 12,
    verse: 3,
    verseKey: "ISA.12.3",
    refLabelEn: "Isaiah 12:3",
    refLabelMl: "യെശയ്യാവു 12:3",
  };
  const t1 = pushRelatedTrail([a], b);
  assert.equal(t1.length, 2);
  const tRewind = pushRelatedTrail(t1, a);
  assert.equal(tRewind.length, 1);
  const tPopped = popRelatedTrail(t1);
  assert.equal(tPopped.length, 1);
  assert.equal(tPopped[0].verseKey, "JHN.4.14");
});

test("getDeepRelatedVerses returns rich verified TSK + curated cross-references across OT, NT, and obscure verses", () => {
  const jhn316 = getDeepRelatedVerses(process.cwd(), "john", 3, 16);
  assert.ok(jhn316);
  assert.ok(jhn316.counts.total >= 10);
  assert.ok(jhn316.items.some((i) => i.targetVerseKey === "ROM.5.8"));
  assert.ok(jhn316.items[0].textEn.length > 0);
  assert.ok(jhn316.items[0].textMl.length > 0);

  const psa23 = getDeepRelatedVerses(process.cwd(), "psalms", 23, 1);
  assert.ok(psa23);
  assert.ok(psa23.counts.nt > 0);
  assert.ok(psa23.items.some((i) => i.targetVerseKey === "JHN.10.11"));

  const obscure = getDeepRelatedVerses(process.cwd(), "3-john", 1, 2);
  assert.ok(obscure);
  assert.ok(obscure.counts.total >= 6);
});
