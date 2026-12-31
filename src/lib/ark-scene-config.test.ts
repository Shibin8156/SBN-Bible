import test from "node:test";
import assert from "node:assert/strict";
import {
  computeCodexBreathAngle,
  computeCodexRibbonTransform,
  computeHarmonicWaveOffset,
  computeScrollChoreography,
  dampScalar,
  SANCTUARY_CAMERA_PRESETS,
  SANCTUARY_FOCUS_ORDER,
} from "./ark-scene-config.ts";

test("SANCTUARY_FOCUS_ORDER covers overview, bible, songs, and live presets with FOV", () => {
  assert.deepEqual(SANCTUARY_FOCUS_ORDER, ["overview", "bible", "songs", "live"]);
  for (const key of SANCTUARY_FOCUS_ORDER) {
    const preset = SANCTUARY_CAMERA_PRESETS[key];
    assert.equal(preset.id, key);
    assert.equal(preset.cameraPos.length, 3);
    assert.equal(preset.lookAt.length, 3);
    assert.ok(preset.fov >= 28 && preset.fov <= 52);
    assert.ok(preset.labelEn.length > 0);
    assert.ok(preset.labelMl.length > 0);
    assert.ok(preset.accentHex.startsWith("#"));
  }
});

test("computeCodexRibbonTransform places all 66 spine plates along a finite inner ring", () => {
  const radius = 1.54;
  for (let i = 0; i < 66; i++) {
    const t = computeCodexRibbonTransform(i, 66, radius, 1.5);
    assert.ok(Number.isFinite(t.x));
    assert.ok(Number.isFinite(t.y));
    assert.ok(Number.isFinite(t.z));
    const radialDist = Math.hypot(t.x, t.z);
    assert.ok(Math.abs(radialDist - radius) < 0.01);
  }
});

test("computeHarmonicWaveOffset produces bounded low-amplitude displacement", () => {
  const amp = 0.04;
  for (let i = 0; i < 24; i++) {
    const val = computeHarmonicWaveOffset((i / 24) * Math.PI * 2, 2.3, amp);
    assert.ok(Number.isFinite(val));
    assert.ok(Math.abs(val) <= amp * 1.35);
  }
});

test("computeCodexBreathAngle stays subtle and freezes when reducedMotion is enabled", () => {
  assert.equal(computeCodexBreathAngle(3.2, true), 0);
  const active = computeCodexBreathAngle(1.85, false);
  assert.ok(Math.abs(active) <= 0.046);
  assert.ok(Math.abs(active) > 0.01);
});

test("computeScrollChoreography drifts camera and rings with scroll and freezes motion when reduced", () => {
  const start = computeScrollChoreography(0, false);
  const mid = computeScrollChoreography(0.5, false);
  const end = computeScrollChoreography(1, false);
  assert.ok(end.camOffsetZ > start.camOffsetZ);
  assert.ok(end.ringTwist > mid.ringTwist);
  assert.ok(end.veilOpacity > start.veilOpacity && end.veilOpacity <= 0.86);

  const reducedEnd = computeScrollChoreography(1, true);
  assert.equal(reducedEnd.camOffsetZ, 0);
  assert.equal(reducedEnd.sculptureYaw, 0);
  assert.equal(reducedEnd.ringTwist, 0);
  assert.ok(reducedEnd.veilOpacity > 0.25);
});

test("dampScalar moves smoothly toward target and clamps extreme delta steps", () => {
  const next = dampScalar(0, 10, 5, 0.016);
  assert.ok(next > 0 && next < 10);
  const clamped = dampScalar(0, 10, 5, 99);
  assert.ok(clamped < 10);
});
