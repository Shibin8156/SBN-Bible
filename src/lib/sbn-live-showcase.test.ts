import test from "node:test";
import assert from "node:assert/strict";
import {
  SHOWCASE_SLIDES,
  formatShowcaseCounter,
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
  assert.equal(formatShowcaseCounter(0, SHOWCASE_SLIDES.length), "01 / 04");
  assert.equal(formatShowcaseCounter(3, SHOWCASE_SLIDES.length), "04 / 04");
  assert.equal(formatShowcaseCounter(9, 4), "04 / 04");
  assert.equal(formatShowcaseCounter(-2, 4), "01 / 04");
});
