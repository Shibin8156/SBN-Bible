export type VideoAspectRatio = "16:9" | "9:16";

export const VIDEO_ASPECT_RATIOS: readonly VideoAspectRatio[] = ["16:9", "9:16"] as const;

export const SUPPORTED_VIDEO_IMAGE_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type SupportedVideoImageMime = (typeof SUPPORTED_VIDEO_IMAGE_MIMES)[number];

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export interface VideoAnimationValidationInput {
  imageBase64?: unknown;
  mimeType?: unknown;
  prompt?: unknown;
  aspectRatio?: unknown;
}

export type VideoAnimationValidationResult =
  | {
      ok: true;
      imageBase64: string;
      mimeType: SupportedVideoImageMime;
      prompt: string;
      aspectRatio: VideoAspectRatio;
    }
  | {
      ok: false;
      error: string;
    };

export function normalizeVideoMimeType(raw?: string): string {
  if (!raw || typeof raw !== "string") return "";
  const base = raw.split(";")[0].trim().toLowerCase();
  if (base === "image/jpg") return "image/jpeg";
  return base;
}

export function isSupportedVideoImageMime(mime: string): mime is SupportedVideoImageMime {
  return (SUPPORTED_VIDEO_IMAGE_MIMES as readonly string[]).includes(mime);
}

export function isValidVideoAspectRatio(ratio: unknown): ratio is VideoAspectRatio {
  return ratio === "16:9" || ratio === "9:16";
}

export function estimateBase64ByteSize(base64: string): number {
  const cleaned = base64.replace(/\s+/g, "");
  if (!cleaned) return 0;
  let padding = 0;
  if (cleaned.endsWith("==")) padding = 2;
  else if (cleaned.endsWith("=")) padding = 1;
  return Math.max(0, Math.floor((cleaned.length * 3) / 4) - padding);
}

export function parseDataUrlToBase64(
  dataUrl: string
): { mimeType: string; base64: string } | null {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:([^;,]+)(?:;[^,]*)?;base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const mimeType = normalizeVideoMimeType(match[1]);
  const base64 = match[2].replace(/\s+/g, "");
  if (!mimeType || !base64) return null;
  return { mimeType, base64 };
}

export function validateVideoAnimationRequest(
  input: VideoAnimationValidationInput
): VideoAnimationValidationResult {
  const rawImage = typeof input.imageBase64 === "string" ? input.imageBase64.trim() : "";
  if (!rawImage) {
    return {
      ok: false,
      error: "Please upload or select a starting image to animate.",
    };
  }

  let base64 = rawImage;
  let mimeType = normalizeVideoMimeType(
    typeof input.mimeType === "string" ? input.mimeType : ""
  );

  if (rawImage.startsWith("data:")) {
    const parsed = parseDataUrlToBase64(rawImage);
    if (!parsed) {
      return {
        ok: false,
        error: "Invalid image data encoding. Please upload a PNG, JPEG, or WebP photo.",
      };
    }
    base64 = parsed.base64;
    if (!mimeType) {
      mimeType = parsed.mimeType;
    }
  } else {
    base64 = rawImage.replace(/\s+/g, "");
  }

  if (!mimeType) {
    mimeType = "image/png";
  }

  if (!isSupportedVideoImageMime(mimeType)) {
    return {
      ok: false,
      error: `Unsupported image format (${mimeType}). Please use PNG, JPEG, or WebP.`,
    };
  }

  const byteSize = estimateBase64ByteSize(base64);
  if (byteSize < 16) {
    return {
      ok: false,
      error: "The uploaded image appears empty or corrupted.",
    };
  }
  if (byteSize > MAX_IMAGE_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "Image exceeds the 10 MB upload limit. Please choose a smaller image.",
    };
  }

  const aspectRatio = input.aspectRatio === undefined ? "16:9" : input.aspectRatio;
  if (!isValidVideoAspectRatio(aspectRatio)) {
    return {
      ok: false,
      error: "Aspect ratio must be either 16:9 (landscape) or 9:16 (portrait).",
    };
  }

  const rawPrompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  const prompt =
    rawPrompt ||
    "Gentle cinematic motion: subtle golden light shift, soft atmospheric depth, and slow natural movement.";

  if (prompt.length > 800) {
    return {
      ok: false,
      error: "Motion prompt is too long (maximum 800 characters).",
    };
  }

  return {
    ok: true,
    imageBase64: base64,
    mimeType,
    prompt,
    aspectRatio,
  };
}

export function buildVideoDownloadFilename(
  title?: string,
  aspectRatio: VideoAspectRatio = "16:9",
  mimeType = "video/mp4"
): string {
  const slug = (title || "sbn-bible-animated-scene")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const ratioSlug = aspectRatio === "9:16" ? "9x16" : "16x9";
  const ext = mimeType.toLowerCase().includes("webm") ? "webm" : "mp4";
  return `${slug || "sbn-scene"}-${ratioSlug}.${ext}`;
}
