import test from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "../data/canon";
import {
  PROJECTOR_BIBLE_VERSIONS,
  PROJECTOR_ENGLISH_VERSIONS,
  PROJECTOR_MALAYALAM_VERSIONS,
  buildChapterReferenceForVersion,
  formatProjectionVersionLabel,
  getVersionRequestList,
  matchesVersionPreset,
  normalizeProjectorVersionPair,
  swapProjectorVersionPair,
  PROJECTOR_VERSION_PRESETS,
} from "./projector-bible-versions";

test("PROJECTOR_BIBLE_VERSIONS includes open Malayalam and English translations only", () => {
  assert.ok(PROJECTOR_MALAYALAM_VERSIONS.length >= 5);
  assert.ok(PROJECTOR_ENGLISH_VERSIONS.length >= 6);
  assert.equal(
    PROJECTOR_BIBLE_VERSIONS.some((v) => v.requiresLicenseOrImport),
    false
  );
  assert.ok(PROJECTOR_BIBLE_VERSIONS.some((v) => v.id === "en-nkjv"));
  assert.ok(PROJECTOR_BIBLE_VERSIONS.some((v) => v.id === "en-kjv"));
  assert.ok(PROJECTOR_BIBLE_VERSIONS.some((v) => v.id === "en-bsb"));
  assert.ok(PROJECTOR_BIBLE_VERSIONS.some((v) => v.id === "ml-mcb"));
  assert.ok(PROJECTOR_BIBLE_VERSIONS.some((v) => v.id === "ml-wp"));
});

test("normalizeProjectorVersionPair deduplicates identical pairs and falls back safely", () => {
  assert.deepEqual(normalizeProjectorVersionPair("ml-wp", "ml-wp"), {
    primaryVersionId: "ml-wp",
    secondaryVersionId: null,
  });
  assert.deepEqual(normalizeProjectorVersionPair("unknown-id", "en-kjv"), {
    primaryVersionId: "ml-irvmal",
    secondaryVersionId: "en-kjv",
  });
  assert.deepEqual(normalizeProjectorVersionPair("en-bsb", "invalid"), {
    primaryVersionId: "en-bsb",
    secondaryVersionId: null,
  });
});

test("formatProjectionVersionLabel accurately reflects NKJV, KJV, BSB, ML-WP and parallel pairs", () => {
  assert.equal(formatProjectionVersionLabel("en-nkjv", null), "NKJV");
  assert.equal(formatProjectionVersionLabel("en-kjv", null), "KJV");
  assert.equal(formatProjectionVersionLabel("en-bsb", null), "BSB");
  assert.equal(formatProjectionVersionLabel("ml-wp", null), "ML-WP");
  assert.equal(formatProjectionVersionLabel("ml-irvmal", "en-web"), "IRVMAL · WEB");
  assert.equal(formatProjectionVersionLabel("en-kjv", "ml-wp"), "KJV · ML-WP");
});

test("swapProjectorVersionPair flips primary and secondary cleanly", () => {
  assert.deepEqual(swapProjectorVersionPair("ml-irvmal", "en-kjv"), {
    primaryVersionId: "en-kjv",
    secondaryVersionId: "ml-irvmal",
  });
  assert.deepEqual(swapProjectorVersionPair("en-web", null), {
    primaryVersionId: "en-web",
    secondaryVersionId: null,
  });
});

test("getVersionRequestList and buildChapterReferenceForVersion match selected primary language", () => {
  const psalms = CANON_66.find((b) => b.slug === "psalms")!;
  assert.deepEqual(getVersionRequestList("ml-irvmal", "en-bsb"), ["ml-irvmal", "en-bsb"]);
  assert.deepEqual(getVersionRequestList("en-kjv", null), ["en-kjv"]);
  assert.equal(buildChapterReferenceForVersion(psalms, 23, "ml-wp"), "സങ്കീർത്തനങ്ങൾ 23");
  assert.equal(buildChapterReferenceForVersion(psalms, 23, "en-kjv"), "Psalms 23");
});

test("matchesVersionPreset detects active preset accurately", () => {
  const mlEn = PROJECTOR_VERSION_PRESETS.find((p) => p.id === "ml-en-parallel")!;
  assert.equal(matchesVersionPreset(mlEn, "ml-irvmal", "en-web"), true);
  assert.equal(matchesVersionPreset(mlEn, "en-web", "ml-irvmal"), false);
});
