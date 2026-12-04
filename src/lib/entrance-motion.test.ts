import test from "node:test";
import assert from "node:assert/strict";
import { getSubtleEntrancePreset } from "./entrance-motion";

test("card entrance uses subtle opacity + translateY without layout-shifting properties", () => {
  const preset = getSubtleEntrancePreset(false, { kind: "card", index: 2, baseDelay: 0.02 });
  assert.equal(preset.initial.opacity, 0);
  assert.equal(preset.initial.y, 5);
  assert.equal(preset.animate.opacity, 1);
  assert.equal(preset.animate.y, 0);
  assert.equal(preset.transition.delay, 0.09);
  assert.ok(preset.transition.duration <= 0.3, "duration should remain subtle and brisk");
  assert.equal("height" in preset.initial, false);
  assert.equal("margin" in preset.initial, false);
});

test("badge entrance uses subtle opacity + micro-scale", () => {
  const preset = getSubtleEntrancePreset(false, { kind: "badge", index: 1 });
  assert.equal(preset.initial.opacity, 0);
  assert.equal(preset.initial.scale, 0.93);
  assert.equal(preset.animate.opacity, 1);
  assert.equal(preset.animate.scale, 1);
  assert.equal(preset.transition.delay, 0.03);
});

test("stagger index is capped so long reference lists settle promptly", () => {
  const fifth = getSubtleEntrancePreset(false, { kind: "card", index: 5 });
  const twentieth = getSubtleEntrancePreset(false, { kind: "card", index: 20 });
  assert.equal(twentieth.transition.delay, fifth.transition.delay);
});

test("reduced motion disables offsets, scaling, and delays", () => {
  const card = getSubtleEntrancePreset(true, { kind: "card", index: 4, baseDelay: 0.05 });
  assert.deepEqual(card.initial, { opacity: 1, y: 0 });
  assert.deepEqual(card.animate, { opacity: 1, y: 0 });
  assert.equal(card.transition.duration, 0);
  assert.equal(card.transition.delay, 0);

  const badge = getSubtleEntrancePreset(true, { kind: "badge", index: 3 });
  assert.deepEqual(badge.initial, { opacity: 1, scale: 1 });
  assert.deepEqual(badge.animate, { opacity: 1, scale: 1 });
  assert.equal(badge.transition.duration, 0);
});
