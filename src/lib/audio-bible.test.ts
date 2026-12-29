import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildChapterAudioChunks,
  buildChapterStreamUrl,
  buildVerseNarrationStyle,
  buildVoicePreviewText,
  DEFAULT_AUDIO_BIBLE_PREFS,
  detectVerseMood,
  fingerprintText,
  getToneAcousticProfile,
  isDailyQuotaError,
  isRateLimitError,
  joinVersesWithBreath,
  parseAudioBiblePrefs,
  parseRetryDelayMs,
  prepareVerseTextForSpeech,
  resolveChapterStreamVerse,
  resolveVerseInChunk,
  splitInt16PcmBytes,
  stripWavHeaderIfPresent,
  validateChapterStreamQuery,
  validateTtsRequest,
  validateTtsStreamRequest,
  wrapInt16PcmAsWav,
} from "./audio-bible.ts";

describe("audio-bible narration helpers", () => {
  it("detects emotional moods accurately across English and Malayalam verses", () => {
    assert.equal(
      detectVerseMood({
        text: "Guide me in your truth, and teach me, for you are the God of my salvation. I wait for you all day long.",
        bookId: "PSA",
        language: "en",
      }),
      "prayer"
    );
    assert.equal(
      detectVerseMood({
        text: "അങ്ങയുടെ സത്യത്തിൽ എന്നെ നടത്തി പഠിപ്പിക്കേണമേ; ദിവസം മുഴുവൻ ഞാൻ അങ്ങേയ്ക്കായി കാത്തിരിക്കുന്നു.",
        bookId: "PSA",
        language: "ml",
      }),
      "prayer"
    );
    assert.equal(
      detectVerseMood({
        text: "The Lord is my shepherd; I shall not want. He leads me beside still waters.",
        bookId: "PSA",
        language: "en",
      }),
      "comfort"
    );
    assert.equal(
      detectVerseMood({
        text: "യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല.",
        bookId: "PSA",
        language: "ml",
      }),
      "comfort"
    );
    assert.equal(
      detectVerseMood({
        text: "Rejoice in the Lord always; again I will say, rejoice!",
        bookId: "PHP",
        language: "en",
      }),
      "joy"
    );
    assert.equal(
      detectVerseMood({
        text: "കർത്താവിൽ എപ്പോഴും സന്തോഷിപ്പിൻ; സന്തോഷിപ്പിൻ എന്നു ഞാൻ പിന്നെയും പറയുന്നു.",
        bookId: "PHP",
        language: "ml",
      }),
      "joy"
    );
    assert.equal(
      detectVerseMood({
        text: "യേശു അവളോട്: എനിക്ക് കുടിക്കുവാൻ കുറച്ച് വെള്ളം തരിക എന്നു പറഞ്ഞു.",
        bookId: "JHN",
        language: "ml",
      }),
      "dialogue"
    );
  });

  it("builds concise, natural, non-dramatic narration directions in English and Malayalam", () => {
    const ml = buildVerseNarrationStyle({
      text: "യേശു കരഞ്ഞു.",
      bookId: "JHN",
      language: "ml",
      tone: "natural",
    });
    assert.match(ml.style, /Malayalam/);
    assert.ok(ml.style.length < 130, "style should stay concise to prevent dramatic over-acting");

    const enDevotional = buildVerseNarrationStyle({
      text: "In the beginning God created the heavens and the earth.",
      bookId: "GEN",
      language: "en",
      tone: "devotional",
    });
    assert.match(enDevotional.style, /soft, gentle/i);
    assert.match(enDevotional.inlinePrompt, /softly/i);
    assert.doesNotMatch(enDevotional.style, /never robotic|candlelight/i);
  });

  it("parses preferences safely with defaults", () => {
    assert.deepEqual(parseAudioBiblePrefs(null), DEFAULT_AUDIO_BIBLE_PREFS);
    assert.deepEqual(parseAudioBiblePrefs("{bad-json"), DEFAULT_AUDIO_BIBLE_PREFS);
    assert.deepEqual(
      parseAudioBiblePrefs(JSON.stringify({ voice: "Charon", tone: "reverent" })),
      { voice: "Charon", tone: "reverent", speed: 1, autoNextChapter: true }
    );
    assert.deepEqual(
      parseAudioBiblePrefs(
        JSON.stringify({ voice: "Fenrir", tone: "quiet", speed: 1.25, autoNextChapter: false })
      ),
      { voice: "Fenrir", tone: "quiet", speed: 1.25, autoNextChapter: false }
    );
    assert.deepEqual(
      parseAudioBiblePrefs(JSON.stringify({ voice: "invalid-voice", tone: "invalid-tone", speed: 9 })),
      { ...DEFAULT_AUDIO_BIBLE_PREFS, speed: 2 }
    );
  });

  it("provides pitch-neutral distinct acoustic tone profiles, breath-safe verse joining, and voice preview text", () => {
    const natural = getToneAcousticProfile("natural");
    const devotional = getToneAcousticProfile("devotional");
    const quiet = getToneAcousticProfile("quiet");
    assert.equal(natural.rateMultiplier, 1);
    assert.equal(devotional.rateMultiplier, 1);
    assert.equal(quiet.rateMultiplier, 1);
    assert.ok(quiet.highShelfDb < natural.highShelfDb);
    assert.ok(devotional.lowShelfDb > natural.lowShelfDb);
    assert.ok(quiet.gainLevel < natural.gainLevel);

    const quietStyle = buildVerseNarrationStyle({
      text: "The Lord is my shepherd.",
      bookId: "PSA",
      language: "en",
      tone: "quiet",
    });
    assert.match(quietStyle.style, /quiet, hushed/i);
    assert.match(quietStyle.inlinePrompt, /bedtime/i);

    assert.equal(
      joinVersesWithBreath(["First verse without stop", "Second verse ends:", "Third verse!"]),
      "First verse without stop. Second verse ends. Third verse!"
    );
    assert.match(buildVoicePreviewText("en"), /shepherd/i);
    assert.match(buildVoicePreviewText("ml"), /ഇടയ/);
  });

  it("preserves Malayalam ZWJ/ZWNJ while normalizing whitespace and em-dashes", () => {
    const raw = "  ദാവീദി\u0d28\u0d4d\u200d\u0d31\u0d46   കീർത്തനം —   ശാന്തമായി  ";
    const cleaned = prepareVerseTextForSpeech(raw);
    assert.equal(cleaned, "ദാവീദി\u0d28\u0d4d\u200d\u0d31\u0d46 കീർത്തനം, ശാന്തമായി");
  });

  it("validates TTS payloads strictly and rejects oversized or empty text", () => {
    assert.equal(validateTtsRequest({ text: "   " }).ok, false);
    assert.equal(validateTtsRequest({ text: "a".repeat(1205) }).ok, false);
    const valid = validateTtsRequest({
      text: "The Lord is my shepherd.",
      language: "en",
      voice: "Zephyr",
      tone: "devotional",
      bookId: "psa",
      chapter: 23,
      verse: 1,
    });
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.data.voice, "Zephyr");
      assert.equal(valid.data.tone, "devotional");
      assert.equal(valid.data.bookId, "PSA");
      assert.equal(valid.data.chapter, 23);
      assert.equal(valid.data.verse, 1);
    }
  });

  it("groups chapter verses into continuous narration chunks starting from any verse", () => {
    const verses = Array.from({ length: 12 }, (_, i) => ({
      verse: i + 1,
      text: `Verse ${i + 1} speaks of goodness, mercy, and gentle peace.`,
    }));
    const full = buildChapterAudioChunks(verses, { language: "en", maxVersesPerChunk: 6 });
    assert.equal(full.length, 2);
    assert.equal(full[0].startVerse, 1);
    assert.equal(full[0].endVerse, 6);
    assert.equal(full[1].startVerse, 7);
    assert.equal(full[1].endVerse, 12);

    const resumed = buildChapterAudioChunks(verses, { language: "en", startFromVerse: 5, maxVersesPerChunk: 6 });
    assert.equal(resumed[0].startVerse, 5);
    assert.equal(resolveVerseInChunk(resumed[0], 0.01), 5);
    assert.equal(resolveVerseInChunk(resumed[0], 0.99), 10);
  });

  it("validates streaming narration chunks up to 4500 chars and splits odd-byte PCM safely", () => {
    assert.equal(validateTtsStreamRequest({ text: "" }).ok, false);
    assert.equal(validateTtsStreamRequest({ text: "x".repeat(4501) }).ok, false);
    assert.equal(validateTtsStreamRequest({ text: "x".repeat(2200), language: "ml" }).ok, true);

    const a = new Uint8Array([1, 2, 3]);
    const step1 = splitInt16PcmBytes(a, null);
    assert.deepEqual(Array.from(step1.evenBytes), [1, 2]);
    assert.deepEqual(Array.from(step1.remainder ?? []), [3]);

    const b = new Uint8Array([4, 5, 6]);
    const step2 = splitInt16PcmBytes(b, step1.remainder);
    assert.deepEqual(Array.from(step2.evenBytes), [3, 4, 5, 6]);
    assert.equal(step2.remainder, null);
  });

  it("validates chapter stream queries, builds stream URLs, and tracks verses across continuous chapter streams", () => {
    assert.equal(validateChapterStreamQuery({}).ok, false);
    assert.equal(validateChapterStreamQuery({ bookId: "INVALID!", chapter: 1 }).ok, false);
    assert.equal(validateChapterStreamQuery({ bookId: "PSA", chapter: 0 }).ok, false);

    const valid = validateChapterStreamQuery({
      bookId: "psa",
      chapter: "23",
      translationId: "en-web",
      language: "en",
      voice: "Charon",
      tone: "reverent",
      startVerse: "3",
    });
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.deepEqual(valid.data, {
        bookId: "PSA",
        chapter: 23,
        translationId: "en-web",
        language: "en",
        voice: "Charon",
        tone: "reverent",
        startVerse: 3,
      });
      const url = buildChapterStreamUrl(valid.data);
      assert.match(url, /^\/api\/audio\/chapter-stream\?/);
      assert.match(url, /bookId=PSA/);
      assert.match(url, /chapter=23/);
      assert.match(url, /startVerse=3/);
    }

    const verses = Array.from({ length: 10 }, (_, i) => ({
      verse: i + 1,
      text: `Verse ${i + 1} speaks of goodness, mercy, peace, and steadfast love forever.`,
    }));
    const chunks = buildChapterAudioChunks(verses, {
      language: "en",
      firstChunkMaxChars: 140,
      maxCharsPerChunk: 280,
      maxVersesPerChunk: 4,
    });
    assert.ok(chunks.length >= 2);
    const startState = resolveChapterStreamVerse({
      chunks,
      elapsedSeconds: 0.2,
      language: "en",
      knownDurationSeconds: Number.POSITIVE_INFINITY,
    });
    assert.equal(startState.verse, 1);
    assert.equal(startState.chunkIndex, 0);
    assert.ok(Number.isFinite(startState.effectiveDurationSeconds));

    const midState = resolveChapterStreamVerse({
      chunks,
      elapsedSeconds: startState.estimatedTotalSeconds * 0.75,
      language: "en",
      knownDurationSeconds: startState.estimatedTotalSeconds,
    });
    assert.ok(midState.verse >= 6 && midState.verse <= 10);
    assert.ok(midState.chunkIndex >= 1);
  });

  it("detects daily rate limits, parses retry delays, and wraps PCM as valid WAV", () => {
    const dailyErr = new Error(
      "429 Rate limit exceeded for model gemini-3.8-flash-lite-tts (limit: 10 requests per day on Free Tier). Please retry in 14h52m47s or upgrade."
    );
    assert.equal(isRateLimitError(dailyErr), true);
    assert.equal(isDailyQuotaError(dailyErr), true);
    assert.equal(
      parseRetryDelayMs(dailyErr),
      (14 * 3600 + 52 * 60 + 47) * 1000
    );

    const shortErr = new Error("429 RESOURCE_EXHAUSTED: Please retry in 12.5s");
    assert.equal(isRateLimitError(shortErr), true);
    assert.equal(isDailyQuotaError(shortErr), false);
    assert.equal(parseRetryDelayMs(shortErr), 12_500);

    assert.equal(isRateLimitError(new Error("Internal server error 500")), false);
    assert.equal(parseRetryDelayMs(new Error("no delay"), 60_000), 60_000);

    const pcm = new Uint8Array([0x01, 0x00, 0x02, 0x00, 0xff]); // odd byte trimmed
    const wav = wrapInt16PcmAsWav(pcm, 24000, 1);
    assert.equal(wav.byteLength, 44 + 4);
    assert.equal(String.fromCharCode(...wav.slice(0, 4)), "RIFF");
    assert.equal(String.fromCharCode(...wav.slice(8, 12)), "WAVE");
    assert.equal(String.fromCharCode(...wav.slice(36, 40)), "data");
    const view = new DataView(wav.buffer);
    assert.equal(view.getUint32(4, true), 40);
    assert.equal(view.getUint32(24, true), 24000);
    assert.equal(view.getUint32(40, true), 4);
  });

  it("fingerprints distinct equal-length texts uniquely and strips stray WAV headers safely", () => {
    const a = "In the beginning God made heaven.";
    const b = "At the beginning God made lights.";
    assert.equal(a.length, b.length);
    assert.notEqual(fingerprintText(a), fingerprintText(b));
    assert.equal(fingerprintText(a), fingerprintText(a));

    const rawPcm = new Uint8Array([0x10, 0x20, 0x30, 0x40, 0x50, 0x60]);
    assert.deepEqual(Array.from(stripWavHeaderIfPresent(rawPcm)), Array.from(rawPcm));

    const wav = wrapInt16PcmAsWav(rawPcm, 24000, 1);
    assert.deepEqual(Array.from(stripWavHeaderIfPresent(wav)), Array.from(rawPcm));
  });
});

