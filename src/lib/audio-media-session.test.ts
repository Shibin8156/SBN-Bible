import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMediaSessionArtwork,
  buildSilentKeepAlivePcmBytes,
  clearAudioResumeBookmark,
  formatLockScreenMetadata,
  isTransientAudioFetchError,
  loadAudioResumeBookmark,
  parseAudioPlaybackMode,
  saveAudioResumeBookmark,
  shouldIgnoreMediaPauseEvent,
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

  it("builds imperceptibly dithered keep-alive PCM buffers", () => {
    const pcm = buildSilentKeepAlivePcmBytes(24000, 1);
    assert.equal(pcm.byteLength, 48000);
    const view = new DataView(pcm.buffer);
    let maxAbs = 0;
    let nonZero = 0;
    for (let i = 0; i < 24000; i++) {
      const s = view.getInt16(i * 2, true);
      maxAbs = Math.max(maxAbs, Math.abs(s));
      if (s !== 0) nonZero++;
    }
    assert.equal(maxAbs, 1);
    assert.equal(nonZero, 24000);
  });

  it("guards against transient source-swap pause events while accepting real pauses", () => {
    const base = {
      stopped: false,
      playingRealChunk: true,
      transitioning: false,
      ended: false,
      currentSrc: "blob:chunk-1",
      activeChunkUrl: "blob:chunk-1",
      nowMs: 2000,
      ignorePauseUntilMs: 1000,
    };

    // Genuine lock-screen / headphone pause
    assert.equal(shouldIgnoreMediaPauseEvent(base), false);

    // Ignored during active source swap
    assert.equal(shouldIgnoreMediaPauseEvent({ ...base, transitioning: true }), true);
    // Ignored inside post-swap grace window
    assert.equal(shouldIgnoreMediaPauseEvent({ ...base, nowMs: 900 }), true);
    // Ignored when browser fires stale pause for old keep-alive URL
    assert.equal(
      shouldIgnoreMediaPauseEvent({ ...base, currentSrc: "blob:keep-alive" }),
      true
    );
    // Ignored when track naturally ended
    assert.equal(shouldIgnoreMediaPauseEvent({ ...base, ended: true }), true);
    // Ignored when playing keep-alive between chunks
    assert.equal(shouldIgnoreMediaPauseEvent({ ...base, playingRealChunk: false }), true);
  });

  it("retries only transient network/server errors and never aborts or 429s", () => {
    assert.equal(isTransientAudioFetchError({ status: 502 }), true);
    assert.equal(isTransientAudioFetchError({ status: 503 }), true);
    assert.equal(isTransientAudioFetchError({ status: 408 }), true);
    assert.equal(isTransientAudioFetchError({ status: 429 }), false);
    assert.equal(isTransientAudioFetchError({ status: 400 }), false);
    assert.equal(isTransientAudioFetchError({ status: 503, aborted: true }), false);
    assert.equal(isTransientAudioFetchError({ error: new TypeError("Failed to fetch") }), true);
    assert.equal(isTransientAudioFetchError({ error: new Error("429 quota exceeded") }), false);
  });

  it("builds absolute MediaSession artwork URLs when origin is known", () => {
    assert.deepEqual(buildMediaSessionArtwork("https://sbn.example.com/"), [
      { src: "https://sbn.example.com/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "https://sbn.example.com/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    ]);
    assert.deepEqual(buildMediaSessionArtwork(), [
      { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    ]);
  });
});
