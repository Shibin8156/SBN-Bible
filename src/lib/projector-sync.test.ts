import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROJECTOR_STATE,
  addSongToSetlist,
  buildProjectorSongPatch,
  clampSlideIndex,
  getNextSetlistSong,
  moveSetlistSong,
  removeSongFromSetlist,
  stepProjectorSlide,
  toggleProjectorMode,
  type ProjectorState,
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
  assert.equal(patch.slideIndex, 0);
  assert.equal(patch.mode, "live");
  assert.equal(patch.slides?.length, 2);
});
