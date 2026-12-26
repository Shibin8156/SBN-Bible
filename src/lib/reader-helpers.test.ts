import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CANON_66 } from "../data/canon.ts";
import {
  detectChapterSwipeDirection,
  estimateSpeechTimeline,
  formatAudioClock,
  formatResumeReadingLabel,
  formatSleepTimerLabel,
  getAdjacentChapter,
  isMobileViewportWidth,
  loadLastReadingState,
  loadRecentPassages,
  MAX_RECENT_PASSAGES,
  nextMobileEntityDetailState,
  normalizeLastReadingState,
  recordRecentPassage,
  resolveSeekVerseIndex,
  saveLastReadingState,
  shouldUseNativeBookNames,
} from "./reader-helpers.ts";

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("getAdjacentChapter", () => {
  it("moves to next and previous chapters inside the same book", () => {
    const next = getAdjacentChapter(CANON_66, "2-thessalonians", 1, 1);
    assert.equal(next?.book.slug, "2-thessalonians");
    assert.equal(next?.chapter, 2);

    const prev = getAdjacentChapter(CANON_66, "2-thessalonians", 2, -1);
    assert.equal(prev?.book.slug, "2-thessalonians");
    assert.equal(prev?.chapter, 1);
  });

  it("crosses book boundaries cleanly forward and backward", () => {
    const forward = getAdjacentChapter(CANON_66, "1-thessalonians", 5, 1);
    assert.equal(forward?.book.slug, "2-thessalonians");
    assert.equal(forward?.chapter, 1);

    const backward = getAdjacentChapter(CANON_66, "2-thessalonians", 1, -1);
    assert.equal(backward?.book.slug, "1-thessalonians");
    assert.equal(backward?.chapter, 5);
  });

  it("returns null at Genesis 1 backward and Revelation 22 forward", () => {
    assert.equal(getAdjacentChapter(CANON_66, "genesis", 1, -1), null);
    assert.equal(getAdjacentChapter(CANON_66, "revelation", 22, 1), null);
  });
});

describe("recent passages storage", () => {
  it("records, deduplicates, orders newest-first, and caps at MAX_RECENT_PASSAGES", () => {
    const storage = createMemoryStorage();
    recordRecentPassage(
      {
        bookId: "1TH",
        bookSlug: "1-thessalonians",
        chapter: 1,
        verse: 1,
        translationId: "ml-irvmal",
        translationCode: "IRVMAL",
        labelEn: "1 Thessalonians",
        labelMl: "1 തെസ്സലൊനീക്യർ",
        visitedAt: 100,
      },
      storage
    );

    for (let i = 1; i <= 12; i++) {
      recordRecentPassage(
        {
          bookId: "PSA",
          bookSlug: "psalms",
          chapter: i,
          verse: 1,
          translationId: "ml-irvmal",
          translationCode: "IRVMAL",
          labelEn: "Psalms",
          labelMl: "സങ്കീർത്തനങ്ങൾ",
          visitedAt: 100 + i,
        },
        storage
      );
    }

    const list = loadRecentPassages(storage);
    assert.equal(list.length, MAX_RECENT_PASSAGES);
    assert.equal(list[0].bookId, "PSA");
    assert.equal(list[0].chapter, 12);

    // Re-visiting an older chapter moves it to the front without duplicating
    const updated = recordRecentPassage(
      {
        bookId: "PSA",
        bookSlug: "psalms",
        chapter: 10,
        verse: 3,
        translationId: "ml-irvmal",
        translationCode: "IRVMAL",
        labelEn: "Psalms",
        labelMl: "സങ്കീർത്തനങ്ങൾ",
        visitedAt: 500,
      },
      storage
    );
    assert.equal(updated.length, MAX_RECENT_PASSAGES);
    assert.equal(updated[0].chapter, 10);
    assert.equal(updated[0].verse, 3);
    assert.equal(updated.filter((x) => x.bookId === "PSA" && x.chapter === 10).length, 1);
  });
});

describe("speech timeline & seek helpers", () => {
  const sampleVerses = [
    { verse: 1, text: "Paul, Silvanus, and Timothy, to the assembly of the Thessalonians in God." },
    { verse: 2, text: "Grace to you and peace from God our Father and the Lord Jesus Christ." },
    { verse: 3, text: "We are bound to always give thanks to God for you, brothers." },
    { verse: 4, text: "So that we ourselves boast about you in the assemblies of God." },
  ];

  it("computes shorter total duration when speech rate increases", () => {
    const normal = estimateSpeechTimeline(sampleVerses, 1, 1, false);
    const fast = estimateSpeechTimeline(sampleVerses, 1, 2, false);
    assert.ok(normal.totalSeconds > fast.totalSeconds);
    assert.equal(normal.elapsedSeconds, 0);
    assert.equal(normal.progress, 0);
  });

  it("resolves seek ratio back to expected verse index", () => {
    assert.equal(resolveSeekVerseIndex(sampleVerses, 0, 1, false), 0);
    assert.equal(resolveSeekVerseIndex(sampleVerses, 1, 1, false), 3);
    const mid = resolveSeekVerseIndex(sampleVerses, 0.55, 1, false);
    assert.ok(mid >= 1 && mid <= 3);
  });

  it("formats audio clock and sleep timer labels cleanly", () => {
    assert.equal(formatAudioClock(8), "00:08");
    assert.equal(formatAudioClock(274), "04:34");
    assert.equal(formatAudioClock(3665), "1:01:05");
    assert.equal(formatSleepTimerLabel(0, "en"), "Timer Off");
    assert.equal(formatSleepTimerLabel(15, "en"), "15 Minutes");
    assert.equal(formatSleepTimerLabel(60, "en"), "1 Hour");
    assert.equal(formatSleepTimerLabel(120, "en"), "2 Hours");
    assert.equal(formatSleepTimerLabel(15, "ml"), "15 മിനിറ്റ്");
  });
});

describe("swipe and language helpers", () => {
  it("recognizes deliberate horizontal swipes and ignores vertical scrolls", () => {
    assert.equal(detectChapterSwipeDirection(-110, 12), 1);
    assert.equal(detectChapterSwipeDirection(110, -10), -1);
    assert.equal(detectChapterSwipeDirection(-35, 5), 0);
    assert.equal(detectChapterSwipeDirection(-80, 90), 0);
  });

  it("uses native Malayalam book names when locale or primary edition is Malayalam", () => {
    assert.equal(shouldUseNativeBookNames("en", "ml-irvmal"), true);
    assert.equal(shouldUseNativeBookNames("ml", "en-web"), true);
    assert.equal(shouldUseNativeBookNames("en", "en-web"), false);
  });

  it("treats only viewports below 768px as mobile reader view", () => {
    assert.equal(isMobileViewportWidth(390), true);
    assert.equal(isMobileViewportWidth(767), true);
    assert.equal(isMobileViewportWidth(768), false);
    assert.equal(isMobileViewportWidth(1440), false);
  });

  it("toggles mobile nested character/place detail open and closed cleanly", () => {
    const s1 = nextMobileEntityDetailState({ open: false, activeIndex: 0 }, 1);
    assert.deepEqual(s1, { open: true, activeIndex: 1 });

    // Tapping a different entity switches while staying open
    const s2 = nextMobileEntityDetailState(s1, 0);
    assert.deepEqual(s2, { open: true, activeIndex: 0 });

    // Tapping the already open entity collapses the nested detail panel
    const s3 = nextMobileEntityDetailState(s2, 0);
    assert.deepEqual(s3, { open: false, activeIndex: 0 });
  });
});

describe("last reading state persistence", () => {
  const validTrans = new Set(["ml-irvmal", "ml-wp", "en-web", "en-kjv"]);

  it("saves and restores exact book, chapter, verse, primary version, and compare version", () => {
    const storage = createMemoryStorage();
    saveLastReadingState(
      {
        bookSlug: "psalms",
        chapter: 23,
        verse: 4,
        primaryId: "ml-wp",
        compareId: "en-web",
        updatedAt: 123456,
      },
      CANON_66,
      validTrans,
      storage
    );

    const restored = loadLastReadingState(CANON_66, validTrans, storage);
    assert.ok(restored);
    assert.equal(restored.bookSlug, "psalms");
    assert.equal(restored.bookId, "PSA");
    assert.equal(restored.chapter, 23);
    assert.equal(restored.verse, 4);
    assert.equal(restored.primaryId, "ml-wp");
    assert.equal(restored.compareId, "en-web");
  });

  it("clamps invalid chapters/verses and clears invalid or duplicate compare translation", () => {
    const normalized = normalizeLastReadingState(
      {
        bookSlug: "jude",
        chapter: 99,
        verse: -5,
        primaryId: "ml-wp",
        compareId: "ml-wp",
      },
      CANON_66,
      validTrans
    );
    assert.ok(normalized);
    assert.equal(normalized.bookSlug, "jude");
    assert.equal(normalized.chapter, 1);
    assert.equal(normalized.verse, 1);
    assert.equal(normalized.primaryId, "ml-wp");
    assert.equal(normalized.compareId, null);

    const fallbackTrans = normalizeLastReadingState(
      {
        bookSlug: "unknown-book",
        chapter: 10,
        primaryId: "nonexistent-version",
        compareId: "also-missing",
      },
      CANON_66,
      validTrans
    );
    assert.ok(fallbackTrans);
    assert.equal(fallbackTrans.bookSlug, "john");
    assert.equal(fallbackTrans.primaryId, "ml-irvmal");
    assert.equal(fallbackTrans.compareId, null);
  });

  it("migrates seamlessly from legacy recent passages when no dedicated state exists", () => {
    const storage = createMemoryStorage();
    recordRecentPassage(
      {
        bookId: "ROM",
        bookSlug: "romans",
        chapter: 8,
        verse: 28,
        translationId: "ml-wp",
        translationCode: "ML-WP",
        labelEn: "Romans",
        labelMl: "റോമർ",
        visitedAt: 5000,
      },
      storage
    );
    const migrated = loadLastReadingState(CANON_66, validTrans, storage);
    assert.ok(migrated);
    assert.equal(migrated.bookSlug, "romans");
    assert.equal(migrated.chapter, 8);
    assert.equal(migrated.verse, 28);
    assert.equal(migrated.primaryId, "ml-wp");
    assert.equal(migrated.compareId, null);
  });

  it("formats compact Continue Reading labels with version codes and optional compare", () => {
    assert.equal(
      formatResumeReadingLabel({
        bookName: "Psalms",
        chapter: 23,
        verse: 1,
        primaryCode: "ML-WP",
        prefix: "Continue",
      }),
      "Continue: Psalms 23 · ML-WP"
    );
    assert.equal(
      formatResumeReadingLabel({
        bookName: "Psalms",
        chapter: 23,
        verse: 4,
        primaryCode: "ML-WP",
        compareCode: "WEB",
        prefix: "Continue",
      }),
      "Continue: Psalms 23:4 · ML-WP + WEB"
    );
  });
});

