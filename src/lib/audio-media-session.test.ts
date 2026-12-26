import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clearAudioResumeBookmark,
  formatLockScreenMetadata,
  loadAudioResumeBookmark,
  parseAudioPlaybackMode,
  saveAudioResumeBookmark,
} from "./audio-media-session.ts";

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe("audio-media-session helpers", () => {
  it("parses playback mode safely with backward-compatible fallback", () => {
    assert.equal(parseAudioPlaybackMode("auto-next", false), "auto-next");
    assert.equal(parseAudioPlaybackMode("repeat-chapter", false), "repeat-chapter");
    assert.equal(parseAudioPlaybackMode("stop-after", true), "stop-after");
    assert.equal(parseAudioPlaybackMode(null, true), "auto-next");
    assert.equal(parseAudioPlaybackMode("invalid", false), "stop-after");
  });

  it("saves, loads, validates, and clears listening resume bookmarks", () => {
    const storage = createMemoryStorage();
    assert.equal(loadAudioResumeBookmark(storage), null);

    saveAudioResumeBookmark(
      {
        bookId: "PSA",
        bookSlug: "psalms",
        bookName: "Psalms",
        chapter: 23,
        verse: 4,
        translationId: "en-web",
        translationCode: "WEB",
        updatedAt: 1700000000000,
      },
      storage
    );

    const loaded = loadAudioResumeBookmark(storage);
    assert.deepEqual(loaded, {
      bookId: "PSA",
      bookSlug: "psalms",
      bookName: "Psalms",
      chapter: 23,
      verse: 4,
      translationId: "en-web",
      translationCode: "WEB",
      updatedAt: 1700000000000,
    });

    storage.setItem("sbn_audio_resume_bookmark_v1", "{bad-json");
    assert.equal(loadAudioResumeBookmark(storage), null);

    saveAudioResumeBookmark(
      {
        bookId: "JHN",
        bookSlug: "john",
        bookName: "John",
        chapter: 3,
        verse: 16,
        translationId: "ml-bsi",
        translationCode: "ML",
        updatedAt: 1700000000001,
      },
      storage
    );
    clearAudioResumeBookmark(storage);
    assert.equal(loadAudioResumeBookmark(storage), null);
  });

  it("formats lock-screen metadata clearly in English and Malayalam", () => {
    assert.deepEqual(
      formatLockScreenMetadata({
        bookName: "Psalms",
        chapter: 23,
        verse: 1,
        narratorName: "Grace",
        translationCode: "WEB",
        locale: "en",
      }),
      {
        title: "Psalms 23:1",
        artist: "Grace · WEB",
        album: "SBN Bible Audio",
      }
    );

    assert.deepEqual(
      formatLockScreenMetadata({
        bookName: "സങ്കീർത്തനങ്ങൾ",
        chapter: 91,
        verse: null,
        narratorName: "ശമൂവേൽ",
        translationCode: "OV",
        locale: "ml",
      }),
      {
        title: "സങ്കീർത്തനങ്ങൾ 91",
        artist: "ശമൂവേൽ · OV",
        album: "SBN ബൈബിൾ ഓഡിയോ",
      }
    );
  });
});
