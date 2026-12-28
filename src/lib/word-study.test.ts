import test from "node:test";
import assert from "node:assert/strict";
import { ORIGINAL_WORDS_DATA } from "../data/original-words";
import {
  filterRootWords,
  formatVerseRefLabel,
  getCommonWordTitle,
  getFrequencyLabel,
  getRelatedRootWords,
  getWordDisplayId,
  stepRootWordId,
} from "./word-study";

test("ORIGINAL_WORDS_DATA provides balanced common-word-first bilingual entries", () => {
  assert.equal(ORIGINAL_WORDS_DATA.length, 100);
  const hebrewCount = ORIGINAL_WORDS_DATA.filter((w) => w.language === "hebrew").length;
  const greekCount = ORIGINAL_WORDS_DATA.filter((w) => w.language === "greek").length;
  assert.equal(hebrewCount, 50);
  assert.equal(greekCount, 50);

  const seenStrongs = new Set<string>();
  const topicCounts: Record<string, number> = {};
  const tamilRange = /[\u0B80-\u0BFF]/;

  for (const w of ORIGINAL_WORDS_DATA) {
    assert.ok(!seenStrongs.has(w.strongsId), `duplicate strongsId: ${w.strongsId}`);
    seenStrongs.add(w.strongsId);
    const topicKey = w.topic ?? "none";
    topicCounts[topicKey] = (topicCounts[topicKey] ?? 0) + 1;
    assert.ok(w.commonWordEn && w.commonWordEn.trim().length > 0, `missing commonWordEn on ${w.strongsId}`);
    assert.ok(w.commonWordMl && w.commonWordMl.trim().length > 0, `missing commonWordMl on ${w.strongsId}`);
    assert.ok(w.simpleMeaningEn && w.simpleMeaningEn.length > 20, `missing simpleMeaningEn on ${w.strongsId}`);
    assert.ok(w.wordPictureEn && w.wordPictureEn.length > 10, `missing wordPictureEn on ${w.strongsId}`);
    assert.ok(!tamilRange.test(JSON.stringify(w)), `stray Tamil character found in ${w.strongsId}`);
  }

  assert.deepEqual(topicCounts, {
    gods_heart: 25,
    daily_life: 25,
    creation_spirit: 25,
    worship_promise: 25,
  });
});

test("formatVerseRefLabel turns OSIS keys into friendly English and Malayalam references", () => {
  assert.equal(formatVerseRefLabel("JHN.3.16", "en"), "John 3:16");
  assert.equal(formatVerseRefLabel("NUM.6.26", "en"), "Numbers 6:26");
  assert.equal(formatVerseRefLabel("JHN.3.16", "ml"), "യോഹന്നാൻ 3:16");
  assert.equal(formatVerseRefLabel("UNKNOWN.1.1", "en"), "UNKNOWN.1.1");
});

test("filterRootWords matches common English, Malayalam, transliteration, topic, and language", () => {
  const byPeace = filterRootWords(ORIGINAL_WORDS_DATA, { query: "peace" });
  assert.ok(byPeace.some((w) => w.strongsId === "H7965"));

  const byShalom = filterRootWords(ORIGINAL_WORDS_DATA, { query: "Shalom" });
  assert.ok(byShalom.some((w) => getCommonWordTitle(w, "en") === "Peace"));

  const byMlLove = filterRootWords(ORIGINAL_WORDS_DATA, { query: "സ്നേഹം" });
  assert.ok(byMlLove.some((w) => w.strongsId === "G25"));

  const godsHeartHebrew = filterRootWords(ORIGINAL_WORDS_DATA, {
    language: "hebrew",
    topic: "gods_heart",
  });
  assert.ok(godsHeartHebrew.length >= 2);
  assert.ok(godsHeartHebrew.every((w) => w.language === "hebrew" && w.topic === "gods_heart"));
});

test("getRelatedRootWords and stepRootWordId navigate cleanly without duplicates", () => {
  const love = ORIGINAL_WORDS_DATA.find((w) => w.strongsId === "G25")!;
  const related = getRelatedRootWords(love, ORIGINAL_WORDS_DATA, 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.strongsId !== "G25"));

  const firstId = getWordDisplayId(ORIGINAL_WORDS_DATA[0]);
  const lastId = getWordDisplayId(ORIGINAL_WORDS_DATA[ORIGINAL_WORDS_DATA.length - 1]);
  assert.equal(stepRootWordId(ORIGINAL_WORDS_DATA, firstId, -1), lastId);
  assert.equal(stepRootWordId(ORIGINAL_WORDS_DATA, lastId, 1), firstId);
  assert.equal(getFrequencyLabel(250, "en"), "Very common in the Bible");
  assert.equal(getFrequencyLabel(5, "en"), "Rare & special word");
});
