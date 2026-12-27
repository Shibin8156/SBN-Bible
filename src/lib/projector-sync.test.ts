import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROJECTOR_STATE,
  CHURCH_NAME_DISPLAY,
  addScheduleItem,
  addSongToSetlist,
  buildBibleVerseSlides,
  buildProjectorCustomPatch,
  buildProjectorOutputPath,
  buildProjectorScripturePatch,
  buildProjectorSongPatch,
  clampSlideIndex,
  createSongScheduleItem,
  customSongToDetail,
  extractRoomStateFromChannelMessage,
  formatCountdownRemaining,
  generateShortProjectorRoomCode,
  getDisplayExtensionStatus,
  getNextScheduleItem,
  getNextSetlistSong,
  getProjectorFooterTitle,
  getRoomProjectorStorageKey,
  isRestrictedPreviewEnvironment,
  mergeSetlistIntoSchedule,
  moveScheduleItem,
  moveSetlistSong,
  nextMonotonicTimestamp,
  normalizeProjectorState,
  parseWorshipScheduleImport,
  removeScheduleItem,
  removeSongFromSetlist,
  sanitizeProjectorRoomId,
  splitLyricsToSlides,
  stepProjectorSlide,
  stripProjectorStanzaNumbers,
  toggleProjectorMode,
  type ProjectorState,
  type WorshipScheduleItem,
} from "./projector-sync.ts";
import type { SongDetail, SongSummary } from "../types/songs.ts";

const SONG_A: SongSummary = {
  id: 1,
  title: "Aa Yesuve",
  nativeTitle: "ആ യേശുവേ",
  category: "malayalam",
  categoryLabelEn: "Malayalam",
  categoryLabelMl: "മലയാളം",
  key: "C",
  author: "Author A",
  hasDualScript: true,
  hasYoutube: false,
  slideCount: 3,
  previewLine: "Line 1",
};

const SONG_B: SongSummary = {
  id: 2,
  title: "Joyful Heart",
  nativeTitle: "",
  category: "sunday-school",
  categoryLabelEn: "Sunday School",
  categoryLabelMl: "സൺഡേ സ്കൂൾ",
  key: "G",
  author: "",
  hasDualScript: false,
  hasYoutube: true,
  slideCount: 2,
  previewLine: "A joyful heart",
};

test("slide clamping and stepping enforce bounds and return to live output", () => {
  assert.equal(clampSlideIndex(-4, 5), 0);
  assert.equal(clampSlideIndex(9, 5), 4);
  assert.equal(clampSlideIndex(2, 0), 0);

  const state: ProjectorState = {
    ...DEFAULT_PROJECTOR_STATE,
    songId: 1,
    slides: ["S1", "S2", "S3"],
    slidesSecondary: ["M1", "M2", "M3"],
    slideIndex: 0,
    mode: "black",
  };

  const stepped = stepProjectorSlide(state, 1);
  assert.equal(stepped.slideIndex, 1);
  assert.equal(stepped.mode, "live");

  const capped = stepProjectorSlide(stepped, 10);
  assert.equal(capped.slideIndex, 2);
});

test("toggleProjectorMode toggles cleanly between special screens and live mode", () => {
  assert.equal(toggleProjectorMode("live", "black"), "black");
  assert.equal(toggleProjectorMode("black", "black"), "live");
  assert.equal(toggleProjectorMode("black", "clear"), "clear");
  assert.equal(toggleProjectorMode("clear", "logo"), "logo");
  assert.equal(toggleProjectorMode("logo", "logo"), "live");
});

test("worship setlist add, deduplicate, reorder, remove, and next-song helpers work cleanly", () => {
  let list = addSongToSetlist([], SONG_A);
  list = addSongToSetlist(list, SONG_A);
  list = addSongToSetlist(list, SONG_B);
  assert.equal(list.length, 2);

  list = moveSetlistSong(list, SONG_B.id, "up");
  assert.deepEqual(
    list.map((s) => s.id),
    [2, 1]
  );

  assert.equal(getNextSetlistSong(list, 2)?.id, 1);
  assert.equal(getNextSetlistSong(list, 1), null);

  list = removeSongFromSetlist(list, 2);
  assert.deepEqual(
    list.map((s) => s.id),
    [1]
  );
});

test("buildProjectorSongPatch resets slideIndex and populates song slides", () => {
  const detail: SongDetail = {
    id: 42,
    title: "Ennu Kanum",
    nativeTitle: "എന്നു കാണും",
    category: "malayalam",
    categoryLabelEn: "Malayalam",
    categoryLabelMl: "മലയാളം",
    key: "D",
    author: "T K Samuel",
    notes: "",
    tags: "",
    youtubeUrl: "",
    slides: ["Verse 1", "Verse 2"],
    slidesSecondary: ["V1", "V2"],
  };

  const patch = buildProjectorSongPatch(detail);
  assert.equal(patch.songId, 42);
  assert.equal(patch.contentKind, "song");
  assert.equal(patch.slideIndex, 0);
  assert.equal(patch.mode, "live");
  assert.equal(patch.slides?.length, 2);
});

test("stripProjectorStanzaNumbers removes stanza prefixes across Malayalam, Manglish, and English without harming lyric numbers", () => {
  assert.equal(
    stripProjectorStanzaNumbers("1 ആ കരതാരിൽ മുഖമൊന്നമർത്തി\nഒന്നു കരയാൻ(2)"),
    "ആ കരതാരിൽ മുഖമൊന്നമർത്തി\nഒന്നു കരയാൻ(2)"
  );
  assert.equal(
    stripProjectorStanzaNumbers("2. പാപപരിഹാരം ചെയ്യാൻ\n3) ശിരസ്സിൽ"),
    "പാപപരിഹാരം ചെയ്യാൻ\nശിരസ്സിൽ"
  );
  assert.equal(
    stripProjectorStanzaNumbers("1.തന്നത്താൻ ഒഴിച്ച്\n4.യേശുക്രിസ്തു"),
    "തന്നത്താൻ ഒഴിച്ച്\nയേശുക്രിസ്തു"
  );
  assert.equal(
    stripProjectorStanzaNumbers("3 aa krooshitha ropathil nokki\n4.paapaparihaaram"),
    "aa krooshitha ropathil nokki\npaapaparihaaram"
  );
  assert.equal(
    stripProjectorStanzaNumbers("Verse 2: Amazing grace\n[3] How sweet the sound"),
    "Amazing grace\nHow sweet the sound"
  );
  assert.equal(
    stripProjectorStanzaNumbers("1st and 2nd Corinthians\n10,000 reasons\n70 times 7"),
    "1st and 2nd Corinthians\n10,000 reasons\n70 times 7"
  );
});

test("projector defaults to primary script and omits Manglish footer title when Malayalam title exists", () => {
  assert.equal(DEFAULT_PROJECTOR_STATE.scriptMode, "primary");
  assert.equal(
    getProjectorFooterTitle({
      songNativeTitle: "ആ കരതാരിൽ മുഖമൊന്നമർത്തി",
      songTitle: "Aa karathaaril mukhamonnamarthi",
      scriptMode: "primary",
    }),
    "ആ കരതാരിൽ മുഖമൊന്നമർത്തി"
  );
  assert.equal(
    getProjectorFooterTitle({
      songNativeTitle: "ആ കരതാരിൽ മുഖമൊന്നമർത്തി",
      songTitle: "Aa karathaaril mukhamonnamarthi",
      scriptMode: "both",
    }),
    "ആ കരതാരിൽ മുഖമൊന്നമർത്തി"
  );
  assert.equal(
    getProjectorFooterTitle({
      songNativeTitle: "ആ കരതാരിൽ മുഖമൊന്നമർത്തി",
      songTitle: "Aa karathaaril mukhamonnamarthi",
      scriptMode: "secondary",
    }),
    "Aa karathaaril mukhamonnamarthi"
  );
  assert.equal(
    getProjectorFooterTitle({
      songNativeTitle: "",
      songTitle: "Amazing Grace",
      scriptMode: "primary",
    }),
    "Amazing Grace"
  );
});

test("buildBibleVerseSlides and buildProjectorScripturePatch group dual-language verses cleanly", () => {
  const { slides, slidesSecondary } = buildBibleVerseSlides({
    primaryVerses: [
      { verse: 1, text: "The Lord is my shepherd;" },
      { verse: 2, text: "He makes me lie down in green pastures." },
      { verse: 3, text: "He restores my soul." },
    ],
    secondaryVerses: [
      { verse: 1, text: "യഹോവ എന്റെ ഇടയനാകുന്നു;" },
      { verse: 2, text: "പച്ചയായ പുൽപ്പുറങ്ങളിൽ അവൻ എന്നെ കിടത്തുന്നു." },
      { verse: 3, text: "എന്റെ പ്രാണനെ അവൻ തണുപ്പിക്കുന്നു." },
    ],
    versesPerSlide: 2,
  });

  assert.equal(slides.length, 2);
  assert.equal(slidesSecondary.length, 2);
  assert.match(slides[0], /^1\s+The Lord/);
  assert.match(slides[0], /\n2\s+He makes/);

  const patch = buildProjectorScripturePatch({
    reference: "Psalm 23:1–3",
    versionLabel: "WEB · IRVMAL",
    slides,
    slidesSecondary,
  });
  assert.equal(patch.contentKind, "scripture");
  assert.equal(patch.scriptMode, "both");
  assert.equal(patch.songTitle, "Psalm 23:1–3");
  assert.equal(patch.songAuthor, "WEB · IRVMAL");
});

test("buildProjectorCustomPatch splits announcement slides by blank lines", () => {
  const patch = buildProjectorCustomPatch({
    title: "Welcome & Notices",
    bodyText: "Welcome to Sunday Worship\n\nFellowship Lunch after service\nMain Hall",
  });
  assert.equal(patch.contentKind, "custom");
  assert.equal(patch.slides?.length, 2);
  assert.equal(patch.slides?.[1], "Fellowship Lunch after service\nMain Hall");
});

test("formatCountdownRemaining formats minutes and seconds cleanly and clamps at zero", () => {
  assert.equal(formatCountdownRemaining(null, 1000), null);
  assert.equal(formatCountdownRemaining(125_000, 0), "02:05");
  assert.equal(formatCountdownRemaining(500, 1000), "00:00");
});

test("sanitizeProjectorRoomId and buildProjectorOutputPath validate room tokens safely", () => {
  assert.equal(sanitizeProjectorRoomId(" sbn-A1B2 "), "sbn-A1B2");
  assert.equal(sanitizeProjectorRoomId("sanctuary_01"), "sanctuary_01");
  assert.equal(sanitizeProjectorRoomId("ab"), null);
  assert.equal(sanitizeProjectorRoomId("../secret"), null);
  assert.equal(sanitizeProjectorRoomId("room with space"), null);
  assert.equal(sanitizeProjectorRoomId("a".repeat(33)), null);

  assert.equal(buildProjectorOutputPath("MCC-99"), "/?projector=1&room=MCC-99");
  assert.equal(buildProjectorOutputPath("MCC-99", "stage"), "/?projector=1&room=MCC-99&view=stage");
  assert.equal(buildProjectorOutputPath("bad/room"), "/?projector=1&room=sbn-live");

  const code = generateShortProjectorRoomCode(4);
  assert.match(code, /^[A-Z2-9]{4}$/);
  assert.ok(sanitizeProjectorRoomId(code));
});

test("getDisplayExtensionStatus identifies extended, single-or-mirrored, and unsupported displays", () => {
  assert.equal(getDisplayExtensionStatus({ isExtended: true }), "extended");
  assert.equal(getDisplayExtensionStatus({ isExtended: false }), "single-or-mirrored");
  assert.equal(getDisplayExtensionStatus({}), "unknown");
  assert.equal(getDisplayExtensionStatus(null), "unknown");
});

test("unified VerseView WorshipScheduleItem supports mixed songs, scripture, custom slides, and JSON import/export", () => {
  const songItem = createSongScheduleItem(SONG_A);
  const scriptureItem: WorshipScheduleItem = {
    id: "scripture-psalm-23",
    kind: "scripture",
    reference: "Psalm 23:1–3",
    versionLabel: "WEB · IRVMAL",
    slides: ["1 The Lord is my shepherd"],
    slidesSecondary: ["1 യഹോവ എന്റെ ഇടയനാകുന്നു"],
  };
  const customItem: WorshipScheduleItem = {
    id: "custom-welcome",
    kind: "custom",
    title: "Sunday Welcome",
    slides: ["Welcome to MCC Athinilam"],
  };

  let schedule = addScheduleItem([], songItem);
  schedule = addScheduleItem(schedule, scriptureItem);
  schedule = addScheduleItem(schedule, scriptureItem); // dedupe scripture
  schedule = addScheduleItem(schedule, customItem);
  assert.equal(schedule.length, 3);

  schedule = moveScheduleItem(schedule, customItem.id, "up");
  assert.deepEqual(
    schedule.map((i) => i.id),
    ["song-1", "custom-welcome", "scripture-psalm-23"]
  );

  assert.equal(getNextScheduleItem(schedule, "song-1")?.id, "custom-welcome");
  assert.equal(getNextScheduleItem(schedule, "scripture-psalm-23"), null);

  schedule = mergeSetlistIntoSchedule(schedule, [SONG_A, SONG_B]);
  assert.equal(schedule.length, 4);

  const imported = parseWorshipScheduleImport(JSON.stringify(schedule));
  assert.equal(imported?.length, 4);
  assert.equal(parseWorshipScheduleImport("not-json"), null);

  schedule = removeScheduleItem(schedule, "custom-welcome");
  assert.equal(schedule.length, 3);
});

test("splitLyricsToSlides and customSongToDetail build clean custom worship songs", () => {
  const slides = splitLyricsToSlides("Verse 1 line 1\nline 2\n\nChorus line 1\nline 2");
  assert.equal(slides.length, 2);
  const detail = customSongToDetail({
    id: -101,
    title: "New Song",
    nativeTitle: "പുതിയ ഗാനം",
    key: "G",
    author: "Choir",
    slides,
    slidesSecondary: ["V1", "Chorus"],
    updatedAt: 1000,
  });
  assert.equal(detail.id, -101);
  assert.equal(detail.slides.length, 2);
  assert.equal(detail.categoryLabelEn, "Custom Song");
});

test("getRoomProjectorStorageKey scopes keys cleanly and case-insensitively", () => {
  const keyA = getRoomProjectorStorageKey("MCC-01");
  const keyB = getRoomProjectorStorageKey("mcc-01");
  const keyC = getRoomProjectorStorageKey("SANCTUARY-2");
  assert.equal(keyA, keyB);
  assert.notEqual(keyA, keyC);
  assert.ok(keyA.includes("mcc-01"));
  assert.equal(getRoomProjectorStorageKey("bad/room"), "sbn_projector_live_state_v2");
});

test("nextMonotonicTimestamp advances strictly even on same-millisecond updates or clock skew", () => {
  assert.equal(nextMonotonicTimestamp(1000, 1000), 1001);
  assert.equal(nextMonotonicTimestamp(2000, 1500), 2001);
  assert.equal(nextMonotonicTimestamp(1000, 5000), 5000);
});

test("normalizeProjectorState sanitizes invalid enums, non-string slides, legacy header, and out-of-range slideIndex", () => {
  const normalized = normalizeProjectorState({
    mode: "invalid-mode",
    contentKind: "unknown",
    layoutPosition: "sideways",
    transitionMode: "explode",
    textScale: "giant",
    scriptMode: "triple",
    broadcastTheme: "neon",
    backdrop: "missing-bg",
    churchHeader: "SBN BIBLE · Church Worship",
    slides: ["Line 1", 42, null, "Line 2"],
    slidesSecondary: [true, "Ml 1"],
    slideIndex: 99,
  });

  assert.equal(normalized.mode, "live");
  assert.equal(normalized.contentKind, "song");
  assert.equal(normalized.layoutPosition, "center");
  assert.equal(normalized.transitionMode, "fade");
  assert.equal(normalized.textScale, DEFAULT_PROJECTOR_STATE.textScale);
  assert.equal(normalized.scriptMode, DEFAULT_PROJECTOR_STATE.scriptMode);
  assert.equal(normalized.broadcastTheme, DEFAULT_PROJECTOR_STATE.broadcastTheme);
  assert.equal(normalized.backdrop, DEFAULT_PROJECTOR_STATE.backdrop);
  assert.equal(normalized.churchHeader, CHURCH_NAME_DISPLAY);
  assert.deepEqual(normalized.slides, ["Line 1", "Line 2"]);
  assert.deepEqual(normalized.slidesSecondary, ["Ml 1"]);
  assert.equal(normalized.slideIndex, 1);
});

test("extractRoomStateFromChannelMessage enforces room isolation and rejects unwrapped payloads", () => {
  const rawState: ProjectorState = {
    ...DEFAULT_PROJECTOR_STATE,
    songTitle: "Psalm 23",
    slides: ["1 The Lord is my shepherd"],
    updatedAt: 1234,
  };
  assert.equal(extractRoomStateFromChannelMessage(rawState, "ROOM-1"), null);
  assert.equal(
    extractRoomStateFromChannelMessage({ room: "ROOM-2", state: rawState }, "ROOM-1"),
    null
  );
  const matched = extractRoomStateFromChannelMessage(
    { room: "room-1", state: rawState },
    "ROOM-1"
  );
  assert.ok(matched);
  assert.equal(matched.songTitle, "Psalm 23");
  assert.equal(matched.updatedAt, 1234);
});

test("isRestrictedPreviewEnvironment detects iframe previews and ais-dev hosts accurately", () => {
  const topObj = {};
  assert.equal(
    isRestrictedPreviewEnvironment({ self: topObj, top: topObj, location: { hostname: "localhost" } }),
    false
  );
  assert.equal(
    isRestrictedPreviewEnvironment({
      self: topObj,
      top: topObj,
      location: { hostname: "ais-pre-abc.run.app" },
    }),
    false
  );
  assert.equal(
    isRestrictedPreviewEnvironment({
      self: topObj,
      top: topObj,
      location: { hostname: "ais-dev-abc.asia-east1.run.app" },
    }),
    true
  );
  assert.equal(
    isRestrictedPreviewEnvironment({
      self: {},
      top: topObj,
      location: { hostname: "example.com" },
    }),
    true
  );
});

