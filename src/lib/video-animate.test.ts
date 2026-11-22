import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildVideoDownloadFilename,
  estimateBase64ByteSize,
  MAX_IMAGE_UPLOAD_BYTES,
  normalizeVideoMimeType,
  parseDataUrlToBase64,
  validateVideoAnimationRequest,
} from "./video-animate.ts";

// Valid 64-byte dummy base64 string
const SAMPLE_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("video-animate pure helpers", () => {
  it("normalizes image mime types cleanly", () => {
    assert.equal(normalizeVideoMimeType("IMAGE/JPG; charset=utf-8"), "image/jpeg");
    assert.equal(normalizeVideoMimeType("image/png"), "image/png");
    assert.equal(normalizeVideoMimeType("image/webp"), "image/webp");
    assert.equal(normalizeVideoMimeType(undefined), "");
  });

  it("parses valid data URLs and rejects invalid ones", () => {
    const parsed = parseDataUrlToBase64(`data:image/jpeg;base64,${SAMPLE_B64}`);
    assert.ok(parsed);
    assert.equal(parsed.mimeType, "image/jpeg");
    assert.equal(parsed.base64, SAMPLE_B64);

    assert.equal(parseDataUrlToBase64("not-a-data-url"), null);
    assert.equal(parseDataUrlToBase64("data:image/png;base64,"), null);
  });

  it("validates supported mime types, aspect ratios, and default prompts", () => {
    const ok169 = validateVideoAnimationRequest({
      imageBase64: SAMPLE_B64,
      mimeType: "image/png",
      aspectRatio: "16:9",
      prompt: "Soft lantern glow swaying gently.",
    });
    assert.equal(ok169.ok, true);
    if (ok169.ok) {
      assert.equal(ok169.aspectRatio, "16:9");
      assert.equal(ok169.mimeType, "image/png");
      assert.equal(ok169.prompt, "Soft lantern glow swaying gently.");
    }

    const ok916 = validateVideoAnimationRequest({
      imageBase64: `data:image/webp;base64,${SAMPLE_B64}`,
      aspectRatio: "9:16",
      prompt: "",
    });
    assert.equal(ok916.ok, true);
    if (ok916.ok) {
      assert.equal(ok916.aspectRatio, "9:16");
      assert.equal(ok916.mimeType, "image/webp");
      assert.ok(ok916.prompt.length > 10);
    }
  });

  it("rejects empty images, unsupported mime types, invalid aspect ratios, and oversized payloads", () => {
    const missingImg = validateVideoAnimationRequest({
      imageBase64: "",
      mimeType: "image/png",
      aspectRatio: "16:9",
    });
    assert.equal(missingImg.ok, false);

    const badMime = validateVideoAnimationRequest({
      imageBase64: SAMPLE_B64,
      mimeType: "image/gif",
      aspectRatio: "16:9",
    });
    assert.equal(badMime.ok, false);

    const badRatio = validateVideoAnimationRequest({
      imageBase64: SAMPLE_B64,
      mimeType: "image/png",
      aspectRatio: "1:1",
    });
    assert.equal(badRatio.ok, false);

    const hugeChars = Math.ceil(((MAX_IMAGE_UPLOAD_BYTES + 1024) * 4) / 3);
    const oversized = validateVideoAnimationRequest({
      imageBase64: "A".repeat(hugeChars),
      mimeType: "image/jpeg",
      aspectRatio: "16:9",
    });
    assert.equal(oversized.ok, false);
    assert.ok(estimateBase64ByteSize("QUJD") === 3);
  });

  it("formats sanitized download filenames with aspect ratio", () => {
    assert.equal(
      buildVideoDownloadFilename("Second Temple Complex!", "9:16", "video/mp4"),
      "second-temple-complex-9x16.mp4"
    );
    assert.equal(
      buildVideoDownloadFilename("", "16:9", "video/webm"),
      "sbn-bible-animated-scene-16x9.webm"
    );
  });
});
