import { useEffect, useRef, useState } from "react";
import {
  Download,
  Film,
  ImagePlus,
  Loader2,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Locale } from "../types/bible";
import type { VisualGalleryPlate } from "../data/encyclopedia";
import { VISUAL_GALLERY } from "../data/encyclopedia";
import { VoiceMicButton } from "./VoiceMicButton";
import {
  buildVideoDownloadFilename,
  isSupportedVideoImageMime,
  MAX_IMAGE_UPLOAD_BYTES,
  normalizeVideoMimeType,
  parseDataUrlToBase64,
  validateVideoAnimationRequest,
  type VideoAspectRatio,
} from "../lib/video-animate";

interface Props {
  locale: Locale;
  externalPlate?: VisualGalleryPlate | null;
  onClearExternalPlate?: () => void;
}

interface MotionPreset {
  id: string;
  labelEn: string;
  labelMl: string;
  promptEn: string;
}

const MOTION_PRESETS: MotionPreset[] = [
  {
    id: "dawn-light",
    labelEn: "Golden Dawn Light",
    labelMl: "പ്രഭാത വെളിച്ചം",
    promptEn:
      "Warm golden sunrise light drifts slowly across weathered stone while gentle breezes stir nearby olive leaves.",
  },
  {
    id: "candle-scroll",
    labelEn: "Candlelight & Dust Motes",
    labelMl: "മെഴുകുതിരി പ്രകാശം",
    promptEn:
      "Soft oil lamp flames flicker warmly as fine dust motes float gently through quiet beams of light, subtle camera push-in.",
  },
  {
    id: "calm-waters",
    labelEn: "Rippling Waters",
    labelMl: "ശാന്തമായ തിരമാലകൾ",
    promptEn:
      "Gentle ripples shimmer across the calm surface of the water while morning mist drifts slowly past the distant shore.",
  },
  {
    id: "aerial-pan",
    labelEn: "Slow Architectural Pan",
    labelMl: "സാവധാന കാഴ്ച",
    promptEn:
      "Smooth, reverent cinematic camera glide around the ancient architecture under crisp Mediterranean skies.",
  },
];

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read uploaded image."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to load image file."));
    reader.readAsDataURL(file);
  });
}

async function assetUrlToDataUrl(url: string): Promise<{ dataUrl: string; mimeType: string }> {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error("Could not load selected gallery plate.");
  }
  const blob = await resp.blob();
  const mime = normalizeVideoMimeType(blob.type) || "image/jpeg";
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not encode gallery plate."));
    };
    reader.onerror = () => reject(new Error("Failed to encode gallery plate."));
    reader.readAsDataURL(blob);
  });
  return { dataUrl, mimeType: mime };
}

export function PhotoAnimateStudio({
  locale,
  externalPlate,
  onClearExternalPlate,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const studioRef = useRef<HTMLElement | null>(null);

  const [sourceTitle, setSourceTitle] = useState<string>("");
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageBase64, setImageBase64] = useState<string>("");
  const [imageMimeType, setImageMimeType] = useState<string>("image/jpeg");
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>("16:9");
  const [prompt, setPrompt] = useState<string>(MOTION_PRESETS[0].promptEn);

  const [loadingAsset, setLoadingAsset] = useState<boolean>(false);
  const [generating, setGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoMimeType, setVideoMimeType] = useState<string>("video/mp4");
  const [generatedRatio, setGeneratedRatio] = useState<VideoAspectRatio>("16:9");

  // Load curated gallery plate when triggered from Gallery card or Lightbox
  useEffect(() => {
    if (!externalPlate) return;
    let cancelled = false;
    setLoadingAsset(true);
    setError(null);
    setVideoSrc(null);

    assetUrlToDataUrl(externalPlate.imageUrl)
      .then(({ dataUrl, mimeType }) => {
        if (cancelled) return;
        const parsed = parseDataUrlToBase64(dataUrl);
        if (!parsed) {
          throw new Error("Could not decode gallery plate.");
        }
        setImagePreviewUrl(dataUrl);
        setImageBase64(parsed.base64);
        setImageMimeType(parsed.mimeType || mimeType);
        setSourceTitle(locale === "ml" ? externalPlate.titleMl : externalPlate.titleEn);
        studioRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load gallery plate.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingAsset(false);
      });

    return () => {
      cancelled = true;
    };
  }, [externalPlate, locale]);

  async function handleFileSelect(file: File | null | undefined) {
    if (!file) return;
    setError(null);
    setVideoSrc(null);
    onClearExternalPlate?.();

    const normalized = normalizeVideoMimeType(file.type);
    if (!isSupportedVideoImageMime(normalized)) {
      setError(
        locale === "ml"
          ? "ദയവായി PNG, JPEG, അല്ലെങ്കിൽ WebP ചിത്രം തിരഞ്ഞെടുക്കുക."
          : "Unsupported image format. Please choose a PNG, JPEG, or WebP photo."
      );
      return;
    }

    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      setError(
        locale === "ml"
          ? "ചിത്രത്തിന്റെ വലിപ്പം 10 MB-ൽ കൂടരുത്."
          : "Selected image exceeds the 10 MB limit. Please choose a smaller image."
      );
      return;
    }

    try {
      const dataUrl = await fileToDataUrl(file);
      const parsed = parseDataUrlToBase64(dataUrl);
      if (!parsed) {
        throw new Error("Could not read image encoding.");
      }
      setImagePreviewUrl(dataUrl);
      setImageBase64(parsed.base64);
      setImageMimeType(parsed.mimeType);
      setSourceTitle(file.name.replace(/\.[^.]+$/, ""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not process selected photo.");
    }
  }

  async function loadSamplePlate(plate: VisualGalleryPlate) {
    setError(null);
    setVideoSrc(null);
    setLoadingAsset(true);
    try {
      const { dataUrl, mimeType } = await assetUrlToDataUrl(plate.imageUrl);
      const parsed = parseDataUrlToBase64(dataUrl);
      if (!parsed) throw new Error("Failed to decode sample plate.");
      setImagePreviewUrl(dataUrl);
      setImageBase64(parsed.base64);
      setImageMimeType(parsed.mimeType || mimeType);
      setSourceTitle(locale === "ml" ? plate.titleMl : plate.titleEn);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load sample plate.");
    } finally {
      setLoadingAsset(false);
    }
  }

  function clearSelectedImage() {
    setImagePreviewUrl("");
    setImageBase64("");
    setSourceTitle("");
    setVideoSrc(null);
    setError(null);
    onClearExternalPlate?.();
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleGenerateVideo() {
    const check = validateVideoAnimationRequest({
      imageBase64,
      mimeType: imageMimeType,
      prompt,
      aspectRatio,
    });

    if (!check.ok) {
      setError(check.error);
      return;
    }

    setGenerating(true);
    setError(null);
    setVideoSrc(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 310000);

    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error("Video animation requires an internet connection.");
      }
      const resp = await fetch("/api/video/animate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: check.imageBase64,
          mimeType: check.mimeType,
          prompt: check.prompt,
          aspectRatio: check.aspectRatio,
        }),
      });

      const data = (await resp.json()) as {
        videoDataUrl?: string;
        videoUri?: string;
        mimeType?: string;
        aspectRatio?: VideoAspectRatio;
        error?: string;
      };

      if (!resp.ok) {
        throw new Error(data.error || "Video generation failed.");
      }

      const nextSrc = data.videoDataUrl || data.videoUri;
      if (!nextSrc) {
        throw new Error("No video output returned by the server.");
      }

      setVideoSrc(nextSrc);
      setVideoMimeType(data.mimeType || "video/mp4");
      setGeneratedRatio(data.aspectRatio || aspectRatio);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          locale === "ml"
            ? "വീഡിയോ നിർമ്മാണം സമയപരിധി കഴിഞ്ഞു. വീണ്ടും ശ്രമിക്കുക."
            : "Video generation timed out. Please try again."
        );
      } else {
        setError(err instanceof Error ? err.message : "Failed to animate photo.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setGenerating(false);
    }
  }

  const downloadFilename = buildVideoDownloadFilename(
    sourceTitle,
    generatedRatio,
    videoMimeType
  );

  return (
    <section
      ref={studioRef}
      data-testid="video-studio"
      className="surface-panel rounded-[28px] p-5 sm:p-7 space-y-6 shadow-sm border border-[#1b1815]/12 dark:border-white/12"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1b1815]/10 dark:border-white/10 pb-4">
        <div className="space-y-1 max-w-2xl">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {locale === "ml"
                ? "ചിത്രങ്ങളിൽ നിന്ന് വീഡിയോ നിർമ്മിക്കുക · Gemini Omni Flash"
                : "Image-to-Video Animation Studio · Gemini Omni Flash"}
            </span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6] text-balance">
            {locale === "ml"
              ? "ചരിത്ര ചിത്രങ്ങൾക്ക് ചലനാത്മക ജീവൻ നൽകുക"
              : "Animate Any Photo Into Motion"}
          </h2>
          <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
            {locale === "ml"
              ? "നിങ്ങളുടെ ഉപകരണത്തിൽ നിന്നുള്ള ചിത്രമോ താഴെയുള്ള ഗാലറി ചിത്രമോ തിരഞ്ഞെടുത്ത് 16:9 ലാൻഡ്സ്കേപ്പ് അല്ലെങ്കിൽ 9:16 പോർട്രെയ്റ്റ് വീഡിയോയാക്കി മാറ്റുക."
              : "Upload a photo from your device or choose any historical plate below, set landscape (16:9) or portrait (9:16) framing, and animate it with gentle cinematic motion."}
          </p>
        </div>

        {/* Aspect Ratio Toggle */}
        <div className="space-y-1.5">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml" ? "വീഡിയോ അനുപാതം" : "Aspect Ratio"}
          </span>
          <div
            role="group"
            aria-label={locale === "ml" ? "വീഡിയോ അനുപാതം" : "Video aspect ratio"}
            className="inline-flex items-center gap-1 rounded-2xl border border-[#1b1815]/12 dark:border-white/12 bg-[#eae3d7]/75 dark:bg-[#12100e]/80 p-1"
          >
            <button
              type="button"
              data-testid="aspect-ratio-16-9"
              aria-pressed={aspectRatio === "16:9"}
              onClick={() => setAspectRatio("16:9")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                aspectRatio === "16:9"
                  ? "bg-[#1b1815] dark:bg-[#d4b47b] text-[#f4efe6] dark:text-[#12100e] shadow-sm"
                  : "text-[#574f46] dark:text-[#c7bfb4] hover:text-[#1b1815] dark:hover:text-white"
              }`}
            >
              <RectangleHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>16:9 {locale === "ml" ? "ലാൻഡ്സ്കേപ്പ്" : "Landscape"}</span>
            </button>
            <button
              type="button"
              data-testid="aspect-ratio-9-16"
              aria-pressed={aspectRatio === "9:16"}
              onClick={() => setAspectRatio("9:16")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                aspectRatio === "9:16"
                  ? "bg-[#1b1815] dark:bg-[#d4b47b] text-[#f4efe6] dark:text-[#12100e] shadow-sm"
                  : "text-[#574f46] dark:text-[#c7bfb4] hover:text-[#1b1815] dark:hover:text-white"
              }`}
            >
              <RectangleVertical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>9:16 {locale === "ml" ? "പോർട്രെയ്റ്റ്" : "Portrait"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Photo Upload & Preview */}
        <div className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="video-studio-file"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-[#574f46] dark:text-[#d6cec2]"
            >
              {locale === "ml" ? "1. പ്രാരംഭ ചിത്രം" : "1. Starting Photo"}
            </label>
            {imagePreviewUrl && (
              <button
                type="button"
                onClick={clearSelectedImage}
                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "നീക്കം ചെയ്യുക" : "Clear"}</span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            id="video-studio-file"
            data-testid="video-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileSelect(e.target.files?.[0])}
            className="sr-only"
          />

          {imagePreviewUrl ? (
            <div className="rounded-2xl border border-[#1b1815]/14 dark:border-white/14 bg-[#12100e] overflow-hidden space-y-0">
              <div
                className={`relative mx-auto overflow-hidden flex items-center justify-center bg-[#12100e] ${
                  aspectRatio === "9:16" ? "aspect-[9/16] max-h-[300px]" : "aspect-video w-full"
                }`}
              >
                <img
                  src={imagePreviewUrl}
                  alt={sourceTitle || "Selected starting frame"}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#1c1916] text-xs text-[#e5ded3] border-t border-white/10">
                <span className="truncate font-medium">
                  {sourceTitle || "Uploaded photo"} ({imageMimeType})
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 font-semibold text-[#d4b47b] hover:underline cursor-pointer"
                >
                  {locale === "ml" ? "മാറ്റുക" : "Replace"}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#9a743b]/45 dark:border-[#d4b47b]/40 bg-[#faf7f2]/75 dark:bg-[#1c1916]/65 p-5 text-center space-y-3">
              <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#eae3d7] dark:bg-white/10 text-[#9a743b] dark:text-[#d4b47b]">
                {loadingAsset ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml"
                    ? "ഒരു ചിത്രം അപ്‌ലോഡ് ചെയ്യുക (PNG / JPG / WebP)"
                    : "Upload a Photo (PNG, JPEG, or WebP)"}
                </p>
                <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                  {locale === "ml"
                    ? "പരമാവധി 10 MB · അല്ലെങ്കിൽ താഴെ നിന്ന് മാതൃക തിരഞ്ഞെടുക്കുക"
                    : "Up to 10 MB · or pick a biblical plate below to preload"}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1b1815] dark:bg-[#f3efe8] px-4 py-2 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] hover:opacity-90 cursor-pointer transition-opacity"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "ചിത്രം തിരഞ്ഞെടുക്കുക" : "Choose Photo"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Quick-Pick Curated Plate Strip */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
              {locale === "ml" ? "ദ്രുത മാതൃകാ ചിത്രങ്ങൾ:" : "Quick-Load Historical Plates:"}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {VISUAL_GALLERY.slice(0, 4).map((plate) => (
                <button
                  key={plate.id}
                  type="button"
                  disabled={loadingAsset || generating}
                  onClick={() => void loadSamplePlate(plate)}
                  title={locale === "ml" ? plate.titleMl : plate.titleEn}
                  aria-label={`Load ${plate.titleEn}`}
                  className="group relative h-14 overflow-hidden rounded-xl border border-[#1b1815]/14 dark:border-white/14 cursor-pointer hover:border-[#9a743b] dark:hover:border-[#d4b47b] transition-colors disabled:opacity-60"
                >
                  <img
                    src={plate.imageUrl}
                    alt={plate.titleEn}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Motion Prompt, Generate CTA & Video Output Player */}
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="video-studio-prompt"
                className="text-xs font-semibold uppercase tracking-[0.14em] text-[#574f46] dark:text-[#d6cec2]"
              >
                {locale === "ml" ? "2. ചലന നിർദ്ദേശം" : "2. Motion Direction Prompt"}
              </label>
              <VoiceMicButton
                locale={locale}
                compact
                onTranscript={(text) => setPrompt(text)}
                onError={(msg) => setError(msg)}
              />
            </div>

            <textarea
              id="video-studio-prompt"
              data-testid="video-prompt-input"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                locale === "ml"
                  ? "ചിത്രത്തിൽ എന്ത് ചലനമാണ് വേണ്ടതെന്ന് വിവരിക്കുക..."
                  : "Describe how the scene should gently move (camera glide, wind, flickering candlelight, rippling water)..."
              }
              className="w-full rounded-2xl border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2] dark:bg-[#1c1916] px-4 py-3 text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#6b6257] dark:placeholder:text-[#a99f92] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none focus:ring-2 focus:ring-[#9a743b]/15"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {MOTION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPrompt(preset.promptEn)}
                  className="rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2]/85 dark:bg-white/5 px-2.5 py-1 text-[11px] font-medium text-[#574f46] dark:text-[#d6cec2] hover:border-[#9a743b] dark:hover:border-[#d4b47b] hover:text-[#1b1815] dark:hover:text-white cursor-pointer transition-colors"
                >
                  {locale === "ml" ? preset.labelMl : preset.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              data-testid="generate-video-btn"
              disabled={generating || loadingAsset}
              onClick={() => void handleGenerateVideo()}
              className="inline-flex items-center gap-2 rounded-full bg-[#9a743b] dark:bg-[#d4b47b] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-[#12100e] shadow-sm hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {generating
                  ? locale === "ml"
                    ? "വീഡിയോ നിർമ്മിക്കുന്നു..."
                    : "Animating Photo..."
                  : locale === "ml"
                    ? `വീഡിയോ നിർമ്മിക്കുക (${aspectRatio})`
                    : `Animate to Video (${aspectRatio})`}
              </span>
            </button>

            <span className="font-mono-tabular text-[11px] text-[#6b6257] dark:text-[#a99f92]">
              gemini-omni-1.2-flash · {aspectRatio}
            </span>
          </div>

          {generating && (
            <div className="rounded-2xl border border-[#9a743b]/30 bg-[#9a743b]/8 dark:bg-[#d4b47b]/10 p-4 flex items-center gap-3 text-xs sm:text-sm text-[#574f46] dark:text-[#e5ded3]">
              <Loader2 className="h-5 w-5 animate-spin text-[#9a743b] dark:text-[#d4b47b] shrink-0" />
              <div>
                <p className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml"
                    ? "വീഡിയോ തയ്യാറാക്കുന്നു — ദയവായി കാത്തിരിക്കുക"
                    : "Rendering video clip — this typically takes 30 to 90 seconds"}
                </p>
                <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                  {locale === "ml"
                    ? "തിരഞ്ഞെടുത്ത അനുപാതം: " + aspectRatio
                    : `Framing: ${aspectRatio} (${aspectRatio === "9:16" ? "Portrait" : "Landscape"})`}
                </p>
              </div>
            </div>
          )}

          {error && (
            <div
              data-testid="video-error-banner"
              role="alert"
              className="rounded-2xl border border-rose-300 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/35 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-rose-800 dark:text-rose-200"
            >
              <span className="flex-1 min-w-[200px] leading-relaxed">{error}</span>
              {imageBase64 && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerateVideo()}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/50 bg-rose-600/12 hover:bg-rose-600/20 px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry"}</span>
                </button>
              )}
            </div>
          )}

          {videoSrc && (
            <div
              data-testid="generated-video-output"
              className="rounded-2xl border border-[#1b1815]/14 dark:border-white/14 bg-[#12100e] overflow-hidden shadow-lg"
            >
              <div
                className={`mx-auto bg-black flex items-center justify-center ${
                  generatedRatio === "9:16" ? "aspect-[9/16] max-h-[440px]" : "aspect-video w-full"
                }`}
              >
                <video
                  src={videoSrc}
                  controls
                  playsInline
                  loop
                  autoPlay
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#1c1916] text-xs text-[#f4efe6] border-t border-white/10">
                <span className="font-mono-tabular text-[#d4b47b]">
                  {generatedRatio} · {videoMimeType}
                </span>
                <a
                  href={videoSrc}
                  download={downloadFilename}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f3efe8] px-3.5 py-1.5 text-xs font-semibold text-[#1b1815] hover:opacity-90 transition-opacity"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "വീഡിയോ ഡൗൺലോഡ്" : "Download Video"}</span>
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
