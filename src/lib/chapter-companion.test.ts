import test from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "../data/canon";
import { CURATED_CHAPTERS } from "../data/scripture-corpus";
import { buildChapterCompanion, parseVerseKeyParts, projectChapterPlacesToMap } from "./chapter-companion";

test("parseVerseKeyParts resolves valid OSIS-style keys and rejects malformed keys", () => {
  const jhn = parseVerseKeyParts("JHN.4.14");
  assert.ok(jhn);
  assert.equal(jhn.book.slug, "john");
  assert.equal(jhn.chapter, 4);
  assert.equal(jhn.verse, 14);

  assert.equal(parseVerseKeyParts("invalid"), null);
});

test("buildChapterCompanion extracts people, places, map pins, original words, linking verses, and main points for John 4", () => {
  const johnBook = CANON_66.find((b) => b.id === "JHN")!;
  const verses = CURATED_CHAPTERS["en-web:JHN:4"] ?? [];
  const data = buildChapterCompanion(johnBook, 4, verses, "en");

  assert.ok(data.mainPoints.length >= 1, "should produce main points");
  assert.ok(
    data.characters.some((c) => c.profile.id === "jesus" || c.profile.id === "samaritan-woman"),
    "should identify key characters in John 4"
  );
  assert.ok(
    data.places.some((p) => p.place.id === "sychar" || p.place.id === "samaria-city"),
    "should identify Samaria/Sychar places in John 4"
  );
  assert.equal(data.mapProjection.scope, "levant");
  assert.ok(data.mapProjection.pins.length >= 1);
  assert.ok(data.linkingVerses.length >= 1, "should include cross-reference linking verses");
  assert.ok(data.originalWords.length >= 1, "should include Greek lexicon entries");
});

test("buildChapterCompanion falls back cleanly to book setting and mediterranean map when needed", () => {
  const romBook = CANON_66.find((b) => b.id === "ROM")!;
  const data = buildChapterCompanion(romBook, 8, [
    { verse: 1, verseKey: "ROM.8.1", text: "There is therefore now no condemnation to those who are in Christ Jesus." },
  ], "en");

  assert.ok(data.places.length >= 1, "should fall back to Roman destination context");
  assert.equal(data.places[0].isBookContext, true);
  const projection = projectChapterPlacesToMap(data.places);
  assert.equal(projection.scope, "mediterranean");
  assert.ok(projection.pins[0].x >= 8 && projection.pins[0].x <= 92);
  assert.ok(projection.pins[0].y >= 10 && projection.pins[0].y <= 88);
});
