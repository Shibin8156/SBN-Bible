import test from "node:test";
import assert from "node:assert/strict";
import {
  SHOWCASE_SLIDES,
  filterShowcaseSlides,
  formatShowcaseCounter,
  getNextQueueSlide,
  moveShowcaseQueueItem,
  resolveShowcaseLines,
  stepShowcaseSlide,
  stepShowcaseTextScale,
  toggleShowcasePin,
  toggleShowcaseStageState,
} from "./sbn-live-showcase.ts";

test("stepShowcaseSlide wraps cleanly in both directions", () => {
  assert.equal(stepShowcaseSlide(0, 1, 4), 1);
  assert.equal(stepShowcaseSlide(3, 1, 4), 0);
  assert.equal(stepShowcaseSlide(0, -1, 4), 3);
  assert.equal(stepShowcaseSlide(2, -1, 4), 1);
  assert.equal(stepShowcaseSlide(0, 1, 0), 0);
});

test("stepShowcaseTextScale clamps between sm and lg", () => {
  assert.equal(stepShowcaseTextScale("sm", -1), "sm");
  assert.equal(stepShowcaseTextScale("sm", 1), "md");
  assert.equal(stepShowcaseTextScale("md", 1), "lg");
  assert.equal(stepShowcaseTextScale("lg", 1), "lg");
  assert.equal(stepShowcaseTextScale("lg", -1), "md");
});

test("resolveShowcaseLines honors script mode and locale order", () => {
  const slide = SHOWCASE_SLIDES[0];
  assert.deepEqual(resolveShowcaseLines(slide, "en", "ml"), {
    primary: slide.primaryMl,
    secondary: null,
  });
  assert.deepEqual(resolveShowcaseLines(slide, "ml", "en"), {
    primary: slide.primaryEn,
    secondary: null,
  });
  assert.deepEqual(resolveShowcaseLines(slide, "en", "both"), {
    primary: slide.primaryEn,
    secondary: slide.primaryMl,
  });
  assert.deepEqual(resolveShowcaseLines(slide, "ml", "both"), {
    primary: slide.primaryMl,
    secondary: slide.primaryEn,
  });
});

test("toggleShowcaseStageState toggles off back to live mode", () => {
  assert.equal(toggleShowcaseStageState("live", "black"), "black");
  assert.equal(toggleShowcaseStageState("black", "black"), "live");
  assert.equal(toggleShowcaseStageState("black", "clear"), "clear");
  assert.equal(toggleShowcaseStageState("logo", "logo"), "live");
});

test("toggleShowcasePin adds and removes slide ids idempotently", () => {
  let pinned: string[] = [];
  pinned = toggleShowcasePin(pinned, "john-3-16");
  assert.deepEqual(pinned, ["john-3-16"]);
  pinned = toggleShowcasePin(pinned, "psalm-23-1");
  assert.deepEqual(pinned, ["john-3-16", "psalm-23-1"]);
  pinned = toggleShowcasePin(pinned, "john-3-16");
  assert.deepEqual(pinned, ["psalm-23-1"]);
});

test("formatShowcaseCounter pads values cleanly and matches deck size", () => {
  const expectedTotal = String(SHOWCASE_SLIDES.length).padStart(2, "0");
  assert.equal(formatShowcaseCounter(0, SHOWCASE_SLIDES.length), `01 / ${expectedTotal}`);
  assert.equal(
    formatShowcaseCounter(SHOWCASE_SLIDES.length - 1, SHOWCASE_SLIDES.length),
    `${expectedTotal} / ${expectedTotal}`
  );
  assert.equal(formatShowcaseCounter(9, 4), "04 / 04");
  assert.equal(formatShowcaseCounter(-2, 4), "01 / 04");
});

test("moveShowcaseQueueItem reorders items cleanly without mutating input", () => {
  const originalIds = SHOWCASE_SLIDES.map((s) => s.id);
  const movedUp = moveShowcaseQueueItem(SHOWCASE_SLIDES, "john-3-16", "up");
  assert.equal(movedUp[0].id, "john-3-16");
  assert.equal(movedUp[1].id, "psalm-23-1");
  assert.deepEqual(SHOWCASE_SLIDES.map((s) => s.id), originalIds);

  const movedEdge = moveShowcaseQueueItem(SHOWCASE_SLIDES, "psalm-23-1", "up");
  assert.deepEqual(movedEdge.map((s) => s.id), originalIds);

  const movedDown = moveShowcaseQueueItem(SHOWCASE_SLIDES, "psalm-23-1", "down");
  assert.equal(movedDown[0].id, "john-3-16");
  assert.equal(movedDown[1].id, "psalm-23-1");
});

test("filterShowcaseSlides filters scripture and worship entries accurately", () => {
  assert.equal(filterShowcaseSlides(SHOWCASE_SLIDES, "all").length, SHOWCASE_SLIDES.length);
  const scriptures = filterShowcaseSlides(SHOWCASE_SLIDES, "scripture");
  assert.ok(scriptures.length >= 3);
  assert.ok(scriptures.every((s) => s.kind === "scripture"));

  const songs = filterShowcaseSlides(SHOWCASE_SLIDES, "song");
  assert.ok(songs.length >= 2);
  assert.ok(songs.every((s) => s.kind === "song"));
});

test("getNextQueueSlide wraps around to the first item after the end", () => {
  assert.equal(getNextQueueSlide(SHOWCASE_SLIDES, 0)?.id, SHOWCASE_SLIDES[1].id);
  assert.equal(
    getNextQueueSlide(SHOWCASE_SLIDES, SHOWCASE_SLIDES.length - 1)?.id,
    SHOWCASE_SLIDES[0].id
  );
  assert.equal(getNextQueueSlide([SHOWCASE_SLIDES[0]], 0), null);
});
