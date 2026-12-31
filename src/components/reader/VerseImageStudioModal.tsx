import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlignCenter,
  AlignLeft,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Share2,
  X,
} from "lucide-react";
import type { CanonBook, Locale } from "../../types/bible";
import { TRANSLATIONS } from "../../data/canon";
import { fetchBibleChapterOfflineAware } from "../../lib/local-api";
import { getMalayalamFontPreset, readStoredMalayalamFontId } from "../../lib/malayalam-font";
import {
  getShareCanvasDimensions,
  wrapCanvasText,
  type ShareAspectRatio,
} from "../../lib/verse-actions-helpers";

import wallpaperShepherdValley from "../../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import wallpaperGalileeDawn from "../../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import wallpaperJerusalemLight from "../../assets/images/verse_wallpaper_jerusalem_light_1794923876350.jpg";
import wallpaperOliveSanctuary from "../../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import wallpaperSeaGalilee from "../../assets/images/place_sea_galilee_1794761050377.jpg";
import wallpaperSinaiDawn from "../../assets/images/place_sinai_wilderness_1794761051278.jpg";

interface BackdropPreset {
  id: string;
  labelEn: string;
  labelMl: string;
  kind: "photo" | "solid";
  src?: string;
  bgColor?: string;
  bgAccent?: string;
  textColor: string;
  refColor: string;
  mutedColor: string;
  defaultDim: number;
}

const BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: "olive-hills",
    labelEn: "Olive Hills",
    labelMl: "ഒലിവ് കുന്നുകൾ",
    kind: "photo",
    src: wallpaperOliveSanctuary,
    textColor: "#ffffff",
    refColor: "#f2d98d",
    mutedColor: "rgba(255,255,255,0.78)",
    defaultDim: 0.48,
  },
  {
    id: "galilee-dawn",
    labelEn: "Galilee Dawn",
    labelMl: "ഗലീല പ്രഭാതം",
    kind: "photo",
    src: wallpaperGalileeDawn,
    textColor: "#ffffff",
    refColor: "#f2d98d",
    mutedColor: "rgba(255,255,255,0.78)",
    defaultDim: 0.45,
  },
  {
    id: "shepherd-valley",
    labelEn: "Pastures",
    labelMl: "പച്ചപ്പുല്ല്",
    kind: "photo",
    src: wallpaperShepherdValley,
    textColor: "#ffffff",
    refColor: "#f2d98d",
    mutedColor: "rgba(255,255,255,0.78)",
    defaultDim: 0.46,
  },
  {
    id: "jerusalem-light",
    labelEn: "Jerusalem",
    labelMl: "യെരൂശലേം",
    kind: "photo",
    src: wallpaperJerusalemLight,
    textColor: "#ffffff",
    refColor: "#f2d98d",
    mutedColor: "rgba(255,255,255,0.78)",
    defaultDim: 0.5,
  },
  {
    id: "galilee-shores",
    labelEn: "Sea Shores",
    labelMl: "ഗലീല തീരം",
    kind: "photo",
    src: wallpaperSeaGalilee,
    textColor: "#ffffff",
    refColor: "#f2d98d",
    mutedColor: "rgba(255,255,255,0.78)",
    defaultDim: 0.46,
  },
  {
    id: "sinai-horizon",
    labelEn: "Sinai",
    labelMl: "സീനായി",
    kind: "photo",
    src: wallpaperSinaiDawn,
    textColor: "#ffffff",
    refColor: "#f2d98d",
    mutedColor: "rgba(255,255,255,0.78)",
    defaultDim: 0.48,
  },
  {
    id: "warm-parchment",
    labelEn: "Parchment",
    labelMl: "തുകൽച്ചുരുൾ",
    kind: "solid",
    bgColor: "#f4efe6",
    bgAccent: "#e7dcc8",
    textColor: "#1b1815",
    refColor: "#855e25",
    mutedColor: "rgba(27,24,21,0.58)",
    defaultDim: 0,
  },
  {
    id: "midnight-ink",
    labelEn: "Obsidian",
    labelMl: "കറുപ്പ്",
    kind: "solid",
    bgColor: "#0e0e0f",
    bgAccent: "#1f1c18",
    textColor: "#f6f2ea",
    refColor: "#d4b47b",
    mutedColor: "rgba(246,242,234,0.62)",
    defaultDim: 0,
  },
  {
    id: "deep-emerald",
    labelEn: "Cedar",
    labelMl: "മരതകം",
    kind: "solid",
    bgColor: "#173026",
    bgAccent: "#224638",
    textColor: "#f5f1e8",
    refColor: "#e6c989",
    mutedColor: "rgba(245,241,232,0.68)",
    defaultDim: 0,
  },
  {
    id: "royal-slate",
    labelEn: "Midnight Blue",
    labelMl: "രാത്രി നീല",
    kind: "solid",
    bgColor: "#121f33",
    bgAccent: "#1f3554",
    textColor: "#f4f7fb",
    refColor: "#93c5fd",
    mutedColor: "rgba(244,247,251,0.66)",
    defaultDim: 0,
  },
];

type TextLangMode = "current" | "bilingual" | "ml" | "en";
type FontScale = "sm" | "md" | "lg";

interface VerseImageStudioModalProps {
  open: boolean;
  locale: Locale;
  book: CanonBook;
  chapter: number;
  selectedVerses: number[];
  selectedRefLabel: string;
  primaryId: string;
  primaryText: string;
  onClose: () => void;
}

export function VerseImageStudioModal({
  open,
  locale,
  book,
  chapter,
  selectedVerses,
  selectedRefLabel,
  primaryId,
  primaryText,
  onClose,
}: VerseImageStudioModalProps) {
  const [aspect, setAspect] = useState<ShareAspectRatio>("square");
  const [backdropId, setBackdropId] = useState<string>("olive-hills");
  const [langMode, setLangMode] = useState<TextLangMode>("current");
  const [textAlign, setTextAlign] = useState<"center" | "left">("center");
  const [fontScale, setFontScale] = useState<FontScale>("md");
  const [dimOpacity, setDimOpacity] = useState<number>(0.48);
  const [showVersionCode, setShowVersionCode] = useState(true);
  const [showBrand, setShowBrand] = useState(true);
  const [enText, setEnText] = useState("");
  const [mlText, setMlText] = useState("");
  const [rendering, setRendering] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<"downloaded" | "copied" | "shared" | null>(null);
  const [imgCache, setImgCache] = useState<Record<string, HTMLImageElement>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const primaryMeta = useMemo(
    () => TRANSLATIONS.find((t) => t.id === primaryId),
    [primaryId]
  );
  const backdrop = useMemo(
    () => BACKDROP_PRESETS.find((b) => b.id === backdropId) || BACKDROP_PRESETS[0],
    [backdropId]
  );
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const sortedVersesKey = useMemo(
    () => [...selectedVerses].sort((a, b) => a - b).join(","),
    [selectedVerses]
  );

  // Fetch complementary EN/ML text so Bilingual / EN / ML modes always work
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const sorted = sortedVersesKey
      .split(",")
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (sorted.length === 0) return;

    if (primaryId.startsWith("ml-")) {
      setMlText(primaryText);
    } else {
      setEnText(primaryText);
    }

    async function loadPair() {
      try {
        const res = await fetchBibleChapterOfflineAware(book.slug, chapter, [
          "en-web",
          "ml-irvmal",
        ]);
        if (cancelled) return;
        const enJoined = sorted
          .map((vNum) => res.translations?.["en-web"]?.verses?.find((v) => v.verse === vNum)?.text?.trim() || "")
          .filter(Boolean)
          .join(" ");
        const mlJoined = sorted
          .map((vNum) => res.translations?.["ml-irvmal"]?.verses?.find((v) => v.verse === vNum)?.text?.trim() || "")
          .filter(Boolean)
          .join(" ");
        if (!primaryId.startsWith("en-") || !primaryText) setEnText(enJoined);
        if (!primaryId.startsWith("ml-") || !primaryText) setMlText(mlJoined);
      } catch {
        // Keep primary text only
      }
    }

    void loadPair();
    return () => {
      cancelled = true;
    };
  }, [open, book.slug, chapter, primaryId, primaryText, sortedVersesKey]);

  // Decode selected photo backdrop once
  useEffect(() => {
    if (!open || backdrop.kind !== "photo" || !backdrop.src) return;
    if (imgCache[backdrop.id]) return;
    let cancelled = false;
    const img = new Image();
    img.src = backdrop.src;
    img
      .decode()
      .then(() => {
        if (!cancelled) {
          setImgCache((prev) => ({ ...prev, [backdrop.id]: img }));
        }
      })
      .catch(() => {
        // Fallback gracefully to solid fill
      });
    return () => {
      cancelled = true;
    };
  }, [open, backdrop, imgCache]);

  const refLabelEn = useMemo(() => {
    const sorted = [...selectedVerses].sort((a, b) => a - b);
    if (sorted.length === 0) return "";
    if (sorted.length === 1) return `${book.nameEn} ${chapter}:${sorted[0]}`;
    return `${book.nameEn} ${chapter}:${sorted[0]}–${sorted[sorted.length - 1]}`;
  }, [book.nameEn, chapter, selectedVerses]);

  const refLabelMl = useMemo(() => {
    const sorted = [...selectedVerses].sort((a, b) => a - b);
    if (sorted.length === 0) return "";
    if (sorted.length === 1) return `${book.nameMl} ${chapter}:${sorted[0]}`;
    return `${book.nameMl} ${chapter}:${sorted[0]}–${sorted[sorted.length - 1]}`;
  }, [book.nameMl, chapter, selectedVerses]);

  const displayConfig = useMemo(() => {
    const primaryIsMl = primaryId.startsWith("ml-");
    if (langMode === "bilingual") {
      return {
        primaryLine: mlText || primaryText,
        primaryIsMl: true,
        secondaryLine: enText || "",
        refText: `${refLabelMl} · ${refLabelEn}`,
        versionText: showVersionCode
          ? `${primaryIsMl ? primaryMeta?.code || "IRVMAL" : "IRVMAL"} / ${!primaryIsMl ? primaryMeta?.code || "WEB" : "WEB"}`
          : "",
      };
    }
    if (langMode === "ml") {
      return {
        primaryLine: mlText || primaryText,
        primaryIsMl: true,
        secondaryLine: "",
        refText: refLabelMl,
        versionText: showVersionCode
          ? primaryIsMl
            ? primaryMeta?.code || "IRVMAL"
            : "IRVMAL"
          : "",
      };
    }
    if (langMode === "en") {
      return {
        primaryLine: enText || primaryText,
        primaryIsMl: false,
        secondaryLine: "",
        refText: refLabelEn,
        versionText: showVersionCode
          ? !primaryIsMl
            ? primaryMeta?.code || "WEB"
            : "WEB"
          : "",
      };
    }
    return {
      primaryLine: primaryText,
      primaryIsMl,
      secondaryLine: "",
      refText: selectedRefLabel,
      versionText: showVersionCode ? primaryMeta?.code || "" : "",
    };
  }, [
    enText,
    langMode,
    mlText,
    primaryId,
    primaryMeta?.code,
    primaryText,
    refLabelEn,
    refLabelMl,
    selectedRefLabel,
    showVersionCode,
  ]);

  // Paint crisp live preview directly onto <canvas>
  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = getShareCanvasDimensions(aspect);
    canvas.width = width;
    canvas.height = height;

    // 1. Background fill or cover photo
    if (backdrop.kind === "photo" && imgCache[backdrop.id]) {
      const img = imgCache[backdrop.id];
      const imgRatio = img.width / img.height;
      const cardRatio = width / height;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (imgRatio > cardRatio) {
        sw = img.height * cardRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / cardRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);

      // Soft cinematic scrim for crystal-clear legibility
      const topAlpha = Math.max(0.18, dimOpacity * 0.72);
      const midAlpha = Math.max(0.16, dimOpacity * 0.85);
      const botAlpha = Math.min(0.88, dimOpacity + 0.22);
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, `rgba(14, 12, 10, ${topAlpha})`);
      grad.addColorStop(0.5, `rgba(14, 12, 10, ${midAlpha})`);
      grad.addColorStop(1, `rgba(14, 12, 10, ${botAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, backdrop.bgColor || "#1b1815");
      grad.addColorStop(1, backdrop.bgAccent || backdrop.bgColor || "#111111");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Delicate editorial inner frame on solid presets
      const inset = Math.round(Math.min(width, height) * 0.055);
      ctx.strokeStyle = backdrop.id === "warm-parchment" ? "rgba(27,24,21,0.12)" : "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    }

    const padX = Math.round(width * 0.1);
    const maxLineWidth = width - padX * 2;
    const anchorX = textAlign === "center" ? width / 2 : padX;
    ctx.textAlign = textAlign;

    // 2. Decorative opening quote mark
    if (backdrop.kind === "solid") {
      ctx.fillStyle = backdrop.refColor;
      ctx.globalAlpha = 0.28;
      ctx.font = `700 ${Math.round(Math.min(width, height) * 0.12)}px 'Source Serif 4', Georgia, serif`;
      ctx.fillText("“", anchorX, aspect === "story" ? height * 0.24 : height * 0.22);
      ctx.globalAlpha = 1;
    }

    // 3. Measure & wrap primary quote
    const scaleFactor = fontScale === "sm" ? 0.86 : fontScale === "lg" ? 1.14 : 1;
    const quoteText = `“${displayConfig.primaryLine.trim()}”`;
    const baseSize =
      aspect === "wide"
        ? quoteText.length > 220
          ? 34
          : quoteText.length > 130
            ? 42
            : 50
        : quoteText.length > 260
          ? 34
          : quoteText.length > 170
            ? 40
            : quoteText.length > 100
              ? 48
              : 56;
    const primaryFontSize = Math.round(baseSize * scaleFactor * (displayConfig.secondaryLine ? 0.88 : 1));
    const mlPreset = getMalayalamFontPreset(readStoredMalayalamFontId());

    ctx.font = displayConfig.primaryIsMl
      ? `600 ${primaryFontSize}px ${mlPreset.canvasFamily}`
      : `500 ${primaryFontSize}px 'Source Serif 4', Georgia, serif`;

    const primaryLines = wrapCanvasText((t) => ctx.measureText(t).width, quoteText, maxLineWidth);
    const primaryLineHeight = Math.round(primaryFontSize * 1.46);

    // 4. Optional bilingual secondary quote
    const secondaryFontSize = Math.max(24, Math.round(primaryFontSize * 0.66));
    const secondaryLines = displayConfig.secondaryLine
      ? (() => {
          ctx.font = `400 ${secondaryFontSize}px 'Source Serif 4', Georgia, serif`;
          return wrapCanvasText(
            (t) => ctx.measureText(t).width,
            displayConfig.secondaryLine.trim(),
            maxLineWidth
          );
        })()
      : [];
    const secondaryLineHeight = Math.round(secondaryFontSize * 1.48);
    const preDividerGap = secondaryLines.length > 0 ? Math.round(primaryFontSize * 0.48) : 0;
    const postDividerGap = secondaryLines.length > 0 ? Math.round(secondaryFontSize * 1.55) : 0;
    const gapBetweenBlocks = preDividerGap + postDividerGap;
    const refGap = Math.round(primaryFontSize * 1.05);
    const totalBlockHeight =
      primaryLines.length * primaryLineHeight +
      gapBetweenBlocks +
      secondaryLines.length * secondaryLineHeight +
      refGap +
      36;

    let cursorY = Math.max(height * 0.16, (height - totalBlockHeight) / 2 + primaryFontSize * 0.72);

    // Draw subtle shadow on photo backgrounds only
    if (backdrop.kind === "photo") {
      ctx.shadowColor = "rgba(0,0,0,0.62)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;
    } else {
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    }

    // Draw primary lines
    ctx.fillStyle = backdrop.textColor;
    ctx.font = displayConfig.primaryIsMl
      ? `600 ${primaryFontSize}px ${mlPreset.canvasFamily}`
      : `500 ${primaryFontSize}px 'Source Serif 4', Georgia, serif`;
    for (const line of primaryLines) {
      ctx.fillText(line, anchorX, cursorY);
      cursorY += primaryLineHeight;
    }

    // Draw secondary English line for Bilingual mode with clean divider clearance
    if (secondaryLines.length > 0) {
      const dividerY = cursorY - Math.round(primaryLineHeight * 0.38) + preDividerGap;
      ctx.fillStyle = backdrop.refColor;
      ctx.globalAlpha = 0.65;
      const divW = 76;
      const divX = textAlign === "center" ? width / 2 - divW / 2 : padX;
      ctx.fillRect(divX, dividerY, divW, 2);
      ctx.globalAlpha = 1;
      cursorY = dividerY + postDividerGap;

      ctx.fillStyle =
        backdrop.kind === "photo" ? "rgba(255,255,255,0.9)" : backdrop.mutedColor;
      ctx.font = `400 ${secondaryFontSize}px 'Source Serif 4', Georgia, serif`;
      for (const line of secondaryLines) {
        ctx.fillText(line, anchorX, cursorY);
        cursorY += secondaryLineHeight;
      }
    }

    // Draw reference line
    cursorY += Math.round(refGap * 0.38);
    const refFontSize = aspect === "wide" ? 28 : 30;
    ctx.fillStyle = backdrop.refColor;
    ctx.font = `600 ${refFontSize}px 'Plus Jakarta Sans', system-ui, sans-serif`;
    const refText = displayConfig.versionText
      ? `— ${displayConfig.refText}  ·  ${displayConfig.versionText}`
      : `— ${displayConfig.refText}`;
    ctx.fillText(refText, anchorX, cursorY);

    // 5. Footer watermark
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    if (showBrand) {
      const footerY = height - Math.round(Math.min(width, height) * 0.085);
      ctx.fillStyle = backdrop.mutedColor;
      ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = textAlign === "center" ? "center" : "left";
      ctx.fillText("SBN BIBLE", textAlign === "center" ? width / 2 : padX, footerY);
    }
  }, [open, aspect, backdrop, dimOpacity, displayConfig, fontScale, imgCache, showBrand, textAlign]);

  async function canvasToBlob(): Promise<Blob | null> {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
  }

  function flashFeedback(kind: "downloaded" | "copied" | "shared") {
    setActionFeedback(kind);
    window.setTimeout(() => setActionFeedback(null), 2000);
  }

  async function handleDownload() {
    if (rendering) return;
    setRendering(true);
    try {
      const blob = await canvasToBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sbn-${book.slug}-${chapter}-${selectedVerses[0] || 1}-${aspect}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      flashFeedback("downloaded");
    } finally {
      setRendering(false);
    }
  }

  async function handleCopyImage() {
    if (rendering) return;
    setRendering(true);
    try {
      const blob = await canvasToBlob();
      if (!blob) return;
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        flashFeedback("copied");
      } else {
        await handleDownload();
      }
    } catch {
      await handleDownload();
    } finally {
      setRendering(false);
    }
  }

  async function handleNativeShare() {
    if (rendering) return;
    setRendering(true);
    try {
      const blob = await canvasToBlob();
      if (!blob) return;
      const file = new File(
        [blob],
        `sbn-${book.slug}-${chapter}-${selectedVerses[0] || 1}.png`,
        { type: "image/png" }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: displayConfig.refText,
          text: `${displayConfig.primaryLine}\n— ${displayConfig.refText}`,
        });
        flashFeedback("shared");
      } else {
        await handleDownload();
      }
    } catch {
      // User cancelled share sheet or unsupported
    } finally {
      setRendering(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-2 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            data-testid="verse-image-studio-modal"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-[420px] md:max-w-[740px] max-h-[calc(100dvh-16px)] sm:max-h-[90dvh] flex-col overflow-hidden rounded-[20px] border border-black/10 dark:border-white/14 bg-white dark:bg-[#090e1d] shadow-2xl"
          >
            {/* Compact Header */}
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-black/8 dark:border-white/10 bg-white/95 dark:bg-[#090e1d]/95 px-3 sm:px-4 py-2 sm:py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-[#5948ca]/12 dark:bg-[#b7b0ff]/16 text-[#5948ca] dark:text-[#b7b0ff]">
                  <ImageIcon className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <h2 className="text-xs sm:text-[13px] font-bold text-[#19223c] dark:text-[#eef2ff] whitespace-nowrap">
                    {locale === "ml" ? "വാക്യ ചിത്രം" : "Share Verse Image"}
                  </h2>
                  <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 truncate tabular-nums">
                    · {selectedRefLabel}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close image studio"}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#19223c] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Single-Glance Studio Body */}
            <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-[1fr_296px] gap-2.5 md:gap-3.5 p-2.5 sm:p-3.5">
              {/* Live Canvas Preview Stage */}
              <div className="shrink-0 flex items-center justify-center rounded-xl border border-black/8 dark:border-white/10 bg-[#f4f1ec] dark:bg-[#080808] p-2 sm:p-3 min-h-0">
                <canvas
                  ref={canvasRef}
                  data-testid="verse-image-preview-canvas"
                  className={`rounded-lg shadow-md bg-[#19223c] object-contain shrink-0 ${
                    aspect === "story"
                      ? "h-[240px] md:h-[368px] w-auto max-w-full aspect-[9/16]"
                      : aspect === "wide"
                        ? "w-full max-w-[340px] md:max-w-full h-auto aspect-[16/9]"
                        : "w-[236px] md:w-[352px] max-w-full h-auto aspect-square"
                  }`}
                />
              </div>

              {/* Compact Controls Column */}
              <div className="flex flex-col justify-between gap-2.5 min-w-0">
                <div className="space-y-2">
                  {/* Format / Aspect Ratio (compact single-line buttons) */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      {locale === "ml" ? "വലിപ്പം" : "Format"}
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: "square", label: "1:1", subEn: "Post", subMl: "പോസ്റ്റ്" },
                          { id: "story", label: "9:16", subEn: "Story", subMl: "സ്റ്റോറി" },
                          { id: "wide", label: "16:9", subEn: "Slide", subMl: "സ്ലൈഡ്" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAspect(opt.id)}
                          className={`inline-flex h-8 items-center justify-center gap-1 rounded-lg border px-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                            aspect === opt.id
                              ? "border-[#19223c] bg-[#19223c] text-[#f6f7fc] dark:border-[#eef2ff] dark:bg-[#eef2ff] dark:text-[#19223c]"
                              : "border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca]/50"
                          }`}
                        >
                          <span className="text-[11px] font-bold tabular-nums">{opt.label}</span>
                          <span className="text-[10px] opacity-70">
                            {locale === "ml" ? opt.subMl : opt.subEn}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Language Mode */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      {locale === "ml" ? "ഭാഷ" : "Scripture Text"}
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: "current", labelEn: "Active", labelMl: "നിലവിലെ" },
                          { id: "bilingual", labelEn: "ML + EN", labelMl: "രണ്ടും" },
                          { id: "ml", labelEn: "ML", labelMl: "മലയാളം" },
                          { id: "en", labelEn: "EN", labelMl: "ഇംഗ്ലീഷ്" },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setLangMode(mode.id)}
                          className={`h-7 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                            langMode === mode.id
                              ? "border-[#5948ca]/50 dark:border-[#b7b0ff]/50 bg-[#5948ca]/12 dark:bg-[#b7b0ff]/16 text-[#43399d] dark:text-[#b7b0ff]"
                              : "border-black/10 dark:border-white/12 text-neutral-600 dark:text-neutral-300"
                          }`}
                        >
                          {locale === "ml" ? mode.labelMl : mode.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Backdrop Themes: horizontal scroll strip on mobile, compact 5x2 grid on md+ */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      {locale === "ml" ? "പശ്ചാത്തലം" : "Backdrop"}
                    </span>
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5 md:grid md:grid-cols-5 md:overflow-visible md:pb-0">
                      {BACKDROP_PRESETS.map((preset) => {
                        const active = preset.id === backdropId;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setBackdropId(preset.id);
                              setDimOpacity(preset.defaultDim);
                            }}
                            title={locale === "ml" ? preset.labelMl : preset.labelEn}
                            aria-label={locale === "ml" ? preset.labelMl : preset.labelEn}
                            className={`relative h-9 w-9 shrink-0 md:h-9 md:w-auto overflow-hidden rounded-lg border cursor-pointer transition-transform active:scale-95 ${
                              active
                                ? "border-[#5948ca] dark:border-[#b7b0ff] ring-2 ring-[#5948ca]/35"
                                : "border-black/12 dark:border-white/15"
                            }`}
                            style={
                              preset.kind === "solid"
                                ? { backgroundColor: preset.bgColor }
                                : undefined
                            }
                          >
                            {preset.kind === "photo" && preset.src && (
                              <img
                                src={preset.src}
                                alt={preset.labelEn}
                                className="h-full w-full object-cover"
                              />
                            )}
                            {preset.kind === "solid" && (
                              <span
                                className="flex h-full w-full items-center justify-center text-[11px] font-serif font-bold"
                                style={{ color: preset.textColor }}
                              >
                                Aa
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Alignment + Text Size */}
                  <div className="grid grid-cols-[1fr_1.35fr] gap-2">
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        {locale === "ml" ? "വിന്യാസം" : "Align"}
                      </span>
                      <div className="grid grid-cols-2 gap-1">
                        <button
                          type="button"
                          onClick={() => setTextAlign("center")}
                          aria-label="Align center"
                          className={`inline-flex h-7 items-center justify-center rounded-lg border cursor-pointer ${
                            textAlign === "center"
                              ? "border-[#19223c] bg-[#19223c] text-white dark:border-white dark:bg-white dark:text-[#19223c]"
                              : "border-black/10 dark:border-white/12 text-neutral-600 dark:text-neutral-300"
                          }`}
                        >
                          <AlignCenter className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTextAlign("left")}
                          aria-label="Align left"
                          className={`inline-flex h-7 items-center justify-center rounded-lg border cursor-pointer ${
                            textAlign === "left"
                              ? "border-[#19223c] bg-[#19223c] text-white dark:border-white dark:bg-white dark:text-[#19223c]"
                              : "border-black/10 dark:border-white/12 text-neutral-600 dark:text-neutral-300"
                          }`}
                        >
                          <AlignLeft className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                        {locale === "ml" ? "വലിപ്പം" : "Text Size"}
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(["sm", "md", "lg"] as const).map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setFontScale(sz)}
                            className={`h-7 rounded-lg border text-[10.5px] font-semibold uppercase cursor-pointer ${
                              fontScale === sz
                                ? "border-[#19223c] bg-[#19223c] text-white dark:border-white dark:bg-white dark:text-[#19223c]"
                                : "border-black/10 dark:border-white/12 text-neutral-600 dark:text-neutral-300"
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Backdrop Shade (inline compact row) */}
                  {backdrop.kind === "photo" && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 shrink-0">
                        {locale === "ml" ? "ഇരുട്ട്" : "Shade"}
                      </span>
                      <input
                        type="range"
                        min={0.15}
                        max={0.8}
                        step={0.05}
                        value={dimOpacity}
                        onChange={(e) => setDimOpacity(Number(e.target.value))}
                        aria-label={locale === "ml" ? "പശ്ചാത്തല ഇരുട്ട്" : "Backdrop Shade"}
                        className="flex-1 h-1.5 accent-[#5948ca] cursor-pointer"
                      />
                      <span className="text-[10px] font-semibold tabular-nums text-neutral-500 dark:text-neutral-400 w-7 text-right">
                        {Math.round(dimOpacity * 100)}%
                      </span>
                    </div>
                  )}

                  {/* Metadata Toggles */}
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      type="button"
                      aria-pressed={showVersionCode}
                      onClick={() => setShowVersionCode((v) => !v)}
                      className={`h-7 rounded-lg border px-2 text-[10.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        showVersionCode
                          ? "border-[#5948ca]/40 dark:border-[#b7b0ff]/40 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/15 text-[#43399d] dark:text-[#b7b0ff]"
                          : "border-black/10 dark:border-white/12 text-neutral-500 dark:text-neutral-400"
                      }`}
                    >
                      {locale === "ml" ? "പതിപ്പ് പേര്" : "Version Tag"}
                    </button>
                    <button
                      type="button"
                      aria-pressed={showBrand}
                      onClick={() => setShowBrand((v) => !v)}
                      className={`h-7 rounded-lg border px-2 text-[10.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        showBrand
                          ? "border-[#5948ca]/40 dark:border-[#b7b0ff]/40 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/15 text-[#43399d] dark:text-[#b7b0ff]"
                          : "border-black/10 dark:border-white/12 text-neutral-500 dark:text-neutral-400"
                      }`}
                    >
                      {locale === "ml" ? "SBN മുദ്ര" : "SBN BIBLE Mark"}
                    </button>
                  </div>
                </div>

                {/* Desktop Inline Export Actions */}
                <div className="hidden md:flex flex-col gap-1.5 pt-1 border-t border-black/8 dark:border-white/10">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-testid="verse-image-download-btn"
                      disabled={rendering}
                      onClick={handleDownload}
                      className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#19223c] dark:bg-[#eef2ff] px-3 text-xs font-semibold text-[#f6f7fc] dark:text-[#19223c] hover:opacity-92 cursor-pointer transition-opacity disabled:opacity-60"
                    >
                      {rendering ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : actionFeedback === "downloaded" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {actionFeedback === "downloaded"
                          ? locale === "ml"
                            ? "സേവ് ചെയ്തു"
                            : "Saved PNG"
                          : locale === "ml"
                            ? "ഡൗൺലോഡ്"
                            : "Download"}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="verse-image-copy-btn"
                      disabled={rendering}
                      onClick={handleCopyImage}
                      className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-black/12 dark:border-white/14 bg-black/[0.03] dark:bg-white/[0.06] px-3 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer transition-colors"
                    >
                      {actionFeedback === "copied" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {actionFeedback === "copied"
                          ? locale === "ml"
                            ? "പകർത്തി"
                            : "Copied!"
                          : locale === "ml"
                            ? "കോപ്പി"
                            : "Copy Image"}
                      </span>
                    </button>
                  </div>

                  {canNativeShare && (
                    <button
                      type="button"
                      data-testid="verse-image-share-btn"
                      disabled={rendering}
                      onClick={handleNativeShare}
                      className="w-full inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-[#5948ca]/35 dark:border-[#b7b0ff]/35 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/14 px-3 text-[11px] font-semibold text-[#43399d] dark:text-[#b7b0ff] hover:border-[#5948ca] cursor-pointer transition-colors"
                    >
                      {actionFeedback === "shared" ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {actionFeedback === "shared"
                          ? locale === "ml"
                            ? "പങ്കിട്ടു"
                            : "Shared!"
                          : locale === "ml"
                            ? "പങ്കിടുക"
                            : "Share via Apps"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Pinned Action Footer (always visible without scrolling) */}
            <div className="shrink-0 flex md:hidden items-center gap-1.5 border-t border-black/8 dark:border-white/10 bg-white/95 dark:bg-[#090e1d]/95 px-2.5 py-2">
              <button
                type="button"
                disabled={rendering}
                onClick={handleDownload}
                className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#19223c] dark:bg-[#eef2ff] px-3 text-xs font-semibold text-[#f6f7fc] dark:text-[#19223c] cursor-pointer disabled:opacity-60"
              >
                {rendering ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : actionFeedback === "downloaded" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400 dark:text-emerald-600" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>
                  {actionFeedback === "downloaded"
                    ? locale === "ml"
                      ? "സേവ് ചെയ്തു"
                      : "Saved"
                    : locale === "ml"
                      ? "ഡൗൺലോഡ്"
                      : "Download"}
                </span>
              </button>

              <button
                type="button"
                disabled={rendering}
                onClick={handleCopyImage}
                className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-black/12 dark:border-white/14 bg-black/[0.03] dark:bg-white/[0.06] px-3 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] cursor-pointer"
              >
                {actionFeedback === "copied" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>
                  {actionFeedback === "copied"
                    ? locale === "ml"
                      ? "പകർത്തി"
                      : "Copied"
                    : locale === "ml"
                      ? "കോപ്പി"
                      : "Copy"}
                </span>
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  disabled={rendering}
                  onClick={handleNativeShare}
                  aria-label={locale === "ml" ? "പങ്കിടുക" : "Share image"}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#5948ca]/35 dark:border-[#b7b0ff]/35 bg-[#5948ca]/10 dark:bg-[#b7b0ff]/14 text-[#43399d] dark:text-[#b7b0ff] cursor-pointer"
                >
                  {actionFeedback === "shared" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
