import test from "node:test";
import assert from "node:assert/strict";
import {
  BUILT_IN_LIVE_SCENES,
  applyLiveSceneMacro,
  extractLiveScenePatch,
} from "./live-scenes.ts";
import { DEFAULT_PROJECTOR_STATE } from "./projector-sync.ts";

test("BUILT_IN_LIVE_SCENES provides Worship, Scripture, Sermon, Prayer, and Logo Hold", () => {
  const ids = BUILT_IN_LIVE_SCENES.map((s) => s.id);
  assert.deepEqual(ids, ["worship", "scripture", "sermon", "prayer", "intermission"]);
});

test("applyLiveSceneMacro updates look settings while keeping active slide content untouched", () => {
  const state = {
    ...DEFAULT_PROJECTOR_STATE,
    songId: 42,
    songTitle: "Amazing Grace",
    slides: ["Amazing grace how sweet the sound"],
  };
  const sermon = BUILT_IN_LIVE_SCENES.find((s) => s.id === "sermon")!;
  const updated = applyLiveSceneMacro(state, sermon);

  assert.equal(updated.songId, 42);
  assert.equal(updated.songTitle, "Amazing Grace");
  assert.deepEqual(updated.slides, ["Amazing grace how sweet the sound"]);
  assert.equal(updated.layoutPosition, "lower-third");
  assert.equal(updated.broadcastStyle, "side-fade");
  assert.equal(updated.stageLayout, "compact");

  const extracted = extractLiveScenePatch(updated);
  assert.equal(extracted.layoutPosition, "lower-third");
  assert.equal(extracted.backdrop, "obsidian");
});
