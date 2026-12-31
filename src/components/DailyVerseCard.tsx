import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  BookOpenText,
  CalendarDays,
  Download,
  Globe2,
  Loader2,
  RefreshCw,
  SunMedium,
} from "lucide-react";
import type { Locale } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { getDailyVerseEntry, getDateSeedKey, type DailyVerseSeed } from "../data/daily-verses";
import { offlineDb } from "../lib/offline-db";
import { fetchBibleChapterOfflineAware } from "../lib/local-api";
import { getMalayalamFontPreset, readStoredMalayalamFontId } from "../lib/malayalam-font";

import wallpaperShepherdValley from "../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import wallpaperGalileeDawn from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import wallpaperJerusalemLight from "../assets/images/verse_wallpaper_jerusalem_light_1794923876350.jpg";
import wallpaperOliveSanctuary from "../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import wallpaperSeaGalilee from "../assets/images/place_sea_galilee_1794761050377.jpg";
import wallpaperSinaiDawn from "../assets/images/place_sinai_wilderness_1794761051278.jpg";

interface VerseWallpaper {
  id: string;
  src: string;
  labelEn: string;
  labelMl: string;
  altEn: string;
}

const VERSE_WALLPAPERS: VerseWallpaper[] = [
  {
    id: "shepherd-valley",
    src: wallpaperShepherdValley,
    labelEn: "Green Pastures",
    labelMl: "പച്ചപ്പുൽത്തകിടി",
    altEn: "Emerald Judean hillside pastures beside a clear stream at golden sunrise",
  },
  {
    id: "galilee-dawn",
    src: wallpaperGalileeDawn,
    labelEn: "Galilee Dawn",
    labelMl: "ഗലീല പ്രഭാതം",
    altEn: "Sea of Galilee bathed in warm sunrise mist and golden reflections",
  },
  {
    id: "jerusalem-light",
    src: wallpaperJerusalemLight,
    labelEn: "Jerusalem Stone",
    labelMl: "യെരൂശലേം കൽത്തൂണുകൾ",
    altEn: "Ancient Jerusalem limestone arches illuminated by slanted morning sunbeams",
  },
  {
    id: "olive-hills",
    src: wallpaperOliveSanctuary,
    labelEn: "Olive Hills",
    labelMl: "ഒലിവ് കുന്നുകൾ",
    altEn: "Ancient olive trees on Judean terraced hillsides overlooking misty valleys",
  },
  {
    id: "galilee-shores",
    src: wallpaperSeaGalilee,
    labelEn: "Galilee Shores",
    labelMl: "ഗലീല തീരം",
    altEn: "Tranquil morning mist drifting over the waters of the Sea of Galilee",
  },
  {
    id: "sinai-horizon",
    src: wallpaperSinaiDawn,
    labelEn: "Sinai Horizon",
    labelMl: "സീനായി ചക്രവാളം",
    altEn: "Golden light breaking across rugged granite peaks in the Sinai wilderness",
  },
];

interface Props {
  locale: Locale;
  entry: DailyVerseSeed;
  offset: number;
  onNextVerse: () => void;
  onResetToday: () => void;
  onReadInFullContext: (bookSlug: string, chapter: number, verse: number) => void;
  onStudyPassage?: (verseKey: string) => void;
}

export function DailyVerseCard({
  locale,
  entry,
  offset,
  onNextVerse,
  onResetToday,
  onReadInFullContext,
  onStudyPassage,
}: Props) {
  const copy = UI_COPY[locale].home;
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [liveTextEn, setLiveTextEn] = useState<string>(entry.fallbackEn);
  const [liveTextMl, setLiveTextMl] = useState<string>(entry.fallbackMl);
  const [wallpaperIdx, setWallpaperIdx] = useState<number>(0);
  const [loadedWallpaperIndices, setLoadedWallpaperIndices] = useState<number[]>([0]);
  const [verseLocale, setVerseLocale] = useState<Locale>("ml");
  const prevLocaleRef = useRef<Locale>(locale);
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    if (prevLocaleRef.current !== locale) {
      prevLocaleRef.current = locale;
      setVerseLocale(locale);
    }
  }, [locale]);

  useEffect(() => {
    const nextIdx = Math.abs(offset) % VERSE_WALLPAPERS.length;
    setWallpaperIdx(nextIdx);
    setLoadedWallpaperIndices((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]));
  }, [offset]);

  useEffect(() => {
    setLoadedWallpaperIndices((prev) =>
      prev.includes(wallpaperIdx) ? prev : [...prev, wallpaperIdx]
    );
  }, [wallpaperIdx]);

  useEffect(() => {
    let cancelled = false;
    setLiveTextEn(entry.fallbackEn);
    setLiveTextMl(entry.fallbackMl);

    async function fetchDailyVerseText() {
      setLoading(true);
      try {
        const [cachedEn, cachedMl] = await Promise.all([
          offlineDb.cachedChapters.get(`en-web:${entry.bookId}:${entry.chapter}`),
          offlineDb.cachedChapters.get(`ml-wp:${entry.bookId}:${entry.chapter}`),
        ]);

        if (!cancelled) {
          const vEn = cachedEn?.verses.find((v) => v.verse === entry.verse);
          const vMl = cachedMl?.verses.find((v) => v.verse === entry.verse);
          if (vEn?.text) setLiveTextEn(vEn.text);
          if (vMl?.text) setLiveTextMl(vMl.text);
        }

        const data = await fetchBibleChapterOfflineAware(
          entry.bookSlug,
          entry.chapter,
          ["en-web", "ml-wp"]
        );
        if (cancelled || !data.translations) return;

        const enList = data.translations["en-web"]?.verses || [];
        const mlList = data.translations["ml-wp"]?.verses || [];

        const fetchedEn = enList.find((v) => v.verse === entry.verse);
        const fetchedMl = mlList.find((v) => v.verse === entry.verse);

        if (fetchedEn?.text) setLiveTextEn(fetchedEn.text);
        if (fetchedMl?.text) setLiveTextMl(fetchedMl.text);

        if (enList.length > 0) {
          await offlineDb.cachedChapters.put({
            id: `en-web:${entry.bookId}:${entry.chapter}`,
            translationId: "en-web",
            bookId: entry.bookId,
            chapter: entry.chapter,
            verses: enList,
            cachedAt: Date.now(),
          });
        }
        if (mlList.length > 0) {
          await offlineDb.cachedChapters.put({
            id: `ml-wp:${entry.bookId}:${entry.chapter}`,
            translationId: "ml-wp",
            bookId: entry.bookId,
            chapter: entry.chapter,
            verses: mlList,
            cachedAt: Date.now(),
          });
        }
      } catch {
        // Offline or network error: verified fallback / IndexedDB text remains cleanly displayed
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchDailyVerseText();
    return () => {
      cancelled = true;
    };
  }, [entry]);

  const formattedDate = new Intl.DateTimeFormat(locale === "ml" ? "ml-IN" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  const mainText = verseLocale === "ml" ? liveTextMl : liveTextEn;
  const referenceLabel = verseLocale === "ml" ? entry.refMl : entry.refEn;
  const themeLabel = locale === "ml" ? entry.themeMl : entry.themeEn;
  const activeWallpaper = VERSE_WALLPAPERS[wallpaperIdx] ?? VERSE_WALLPAPERS[0];

  function handleWallpaperPointerMove(e: React.MouseEvent<HTMLDivElement>) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: -nx * 7, y: -ny * 5 });
  }

  async function handleSaveWallpaperCard() {
    if (exporting) return;
    setExporting(true);
    try {
      const width = 1200;
      const height = 675;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const img = new Image();
      img.src = activeWallpaper.src;
      await img.decode();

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

      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, "rgba(6, 12, 26, 0.44)");
      grad.addColorStop(0.5, "rgba(6, 12, 26, 0.34)");
      grad.addColorStop(1, "rgba(6, 12, 26, 0.72)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#93C5FD";
      ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        (offset === 0 ? copy.verseOfDay : "FEATURED SCRIPTURE").toUpperCase(),
        64,
        68
      );

      ctx.fillStyle = "rgba(255,255,255,0.86)";
      ctx.font = "500 18px 'IBM Plex Mono', monospace";
      ctx.textAlign = "right";
      ctx.fillText(formattedDate, width - 64, 68);

      const isMl = verseLocale === "ml";
      const quoteStr = `“${mainText}”`;
      const fontSize = quoteStr.length > 150 ? 32 : quoteStr.length > 100 ? 36 : 42;
      const mlPreset = getMalayalamFontPreset(readStoredMalayalamFontId());
      ctx.font = isMl
        ? `600 ${fontSize}px ${mlPreset.canvasFamily}`
        : `500 ${fontSize}px 'Source Serif 4', Georgia, serif`;
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 3;

      const maxLineW = width - 190;
      const words = quoteStr.split(/\s+/);
      const lines: string[] = [];
      let line = "";
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxLineW && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);

      const lineHeight = Math.round(fontSize * 1.44);
      const blockHeight = lines.length * lineHeight;
      let startY = height / 2 - blockHeight / 2 + fontSize * 0.4;
      for (const l of lines) {
        ctx.fillText(l, width / 2, startY);
        startY += lineHeight;
      }

      ctx.fillStyle = "#E4B65E";
      ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`— ${referenceLabel}`, width / 2, startY + 26);

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "700 17px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("SBN Ark", 64, height - 42);

      ctx.font = "500 15px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(
        verseLocale === "ml" ? activeWallpaper.labelMl : activeWallpaper.labelEn,
        width - 64,
        height - 42
      );

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sbn-verse-${entry.verseKey.toLowerCase()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <article
      aria-label={locale === "ml" ? "ഇന്നത്തെ തിരുവചനം" : "Featured Verse"}
      data-date-seed={getDateSeedKey()}
      className="overflow-hidden rounded-[28px] border border-slate-900/[0.08] dark:border-white/[0.12] bg-white dark:bg-[#0D1528] shadow-[0_24px_60px_-24px_rgba(10,18,36,0.22)] dark:shadow-[0_28px_64px_-20px_rgba(0,0,0,0.72)]"
    >
      {/* Full-Bleed Atmospheric 3D Parallax Cinema Verse Stage */}
      <div
        onMouseMove={handleWallpaperPointerMove}
        onMouseLeave={() => setParallax({ x: 0, y: 0 })}
        className="relative min-h-[260px] sm:min-h-[300px] flex flex-col justify-between p-5 sm:p-8 lg:p-10 overflow-hidden bg-[#070D1B]"
      >
        {VERSE_WALLPAPERS.map((wp, idx) =>
          idx === wallpaperIdx || loadedWallpaperIndices.includes(idx) ? (
            <img
              key={wp.id}
              src={wp.src}
              alt={wp.altEn}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              style={
                idx === wallpaperIdx
                  ? {
                      transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.06)`,
                    }
                  : undefined
              }
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-out ${
                idx === wallpaperIdx ? "opacity-100" : "opacity-0 scale-100"
              }`}
            />
          ) : null
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060C1A]/85 via-[#060C1A]/38 to-[#060C1A]/62"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
            <SunMedium className="h-4 w-4 text-[#FCD34D]" aria-hidden="true" />
            <span>
              {offset === 0
                ? copy.verseOfDay
                : locale === "ml"
                  ? "തിരഞ്ഞെടുത്ത വാക്യം"
                  : "Featured Scripture"}
            </span>
            <span aria-hidden="true" className="text-white/50">·</span>
            <span className="text-white/95 font-medium">{themeLabel}</span>
          </div>

          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-xs font-medium text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]">
            <CalendarDays className="h-3.5 w-3.5 text-[#93C5FD]" aria-hidden="true" />
            <span>{formattedDate}</span>
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${entry.verseKey}-${verseLocale}`}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.985 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto py-5 sm:py-6 max-w-3xl mx-auto text-center space-y-3"
          >
            <blockquote
              className={`text-2xl sm:text-3xl md:text-[34px] font-medium leading-relaxed text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.65)] text-balance ${
                verseLocale === "ml" ? "scripture-serif-ml" : "font-serif-en"
              }`}
            >
              “{mainText}”
            </blockquote>

            <p className="text-sm sm:text-base font-semibold tracking-wide text-[#E4B65E] drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
              — {referenceLabel}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Quiet bottom caption showing active wallpaper scene */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-white/75">
          <span>
            {locale === "ml" ? activeWallpaper.labelMl : activeWallpaper.labelEn}
          </span>
          <span className="font-mono-tabular uppercase tracking-wider">
            {entry.verseKey} · {verseLocale === "ml" ? "ML-WP" : "EN · WEB"}
          </span>
        </div>
      </div>

      {/* Clean Modern Porcelain / Obsidian Control Strip */}
      <div className="px-4 py-3.5 sm:px-6 sm:py-4 bg-white dark:bg-[#0D1528] border-t border-slate-900/[0.06] dark:border-white/[0.08]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Wallpaper Swatches */}
            <div
              role="group"
              aria-label={locale === "ml" ? "പശ്ചാത്തല ചിത്രങ്ങൾ" : "Backdrop wallpaper gallery"}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 dark:border-white/10 bg-[#F4F7FC] dark:bg-white/[0.04] p-1 max-w-full overflow-x-auto no-scrollbar"
            >
              {VERSE_WALLPAPERS.map((wp, idx) => {
                const isSelected = idx === wallpaperIdx;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => setWallpaperIdx(idx)}
                    title={locale === "ml" ? wp.labelMl : wp.labelEn}
                    aria-label={locale === "ml" ? wp.labelMl : wp.labelEn}
                    className={`relative h-6 w-9 shrink-0 overflow-hidden rounded-lg transition-all cursor-pointer ${
                      isSelected
                        ? "ring-2 ring-[#1D4ED8] dark:ring-[#60A5FA] scale-105 shadow-xs"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={wp.src} alt="" className="h-full w-full object-cover" />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setVerseLocale((l) => (l === "en" ? "ml" : "en"))}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 bg-[#F4F7FC] dark:bg-white/[0.05] px-3 text-xs font-semibold text-[#0A1224] dark:text-[#F1F5FB] hover:border-[#1D4ED8]/50 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Globe2 className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>{verseLocale === "en" ? "മലയാളം" : "English"}</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => void handleSaveWallpaperCard()}
                disabled={exporting}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 bg-[#F4F7FC] dark:bg-white/[0.05] px-3 text-xs font-semibold text-[#0A1224] dark:text-[#F1F5FB] hover:border-[#1D4ED8]/50 cursor-pointer transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                )}
                <span>{locale === "ml" ? "സേവ്" : "Save Card"}</span>
              </motion.button>

              {offset !== 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={onResetToday}
                  className="inline-flex h-8 items-center rounded-xl border border-slate-200/80 dark:border-white/12 bg-[#F4F7FC] dark:bg-white/[0.05] px-3 text-xs font-semibold text-[#0A1224] dark:text-[#F1F5FB] hover:border-[#1D4ED8]/50 cursor-pointer transition-colors whitespace-nowrap"
                >
                  {locale === "ml" ? "ഇന്ന്" : "Today"}
                </motion.button>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={onNextVerse}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/80 dark:border-white/12 bg-[#F4F7FC] dark:bg-white/[0.05] px-3 text-xs font-semibold text-[#0A1224] dark:text-[#F1F5FB] hover:border-[#1D4ED8]/50 cursor-pointer transition-colors whitespace-nowrap"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
                )}
                <span>{locale === "ml" ? "മറ്റൊന്ന്" : "Another"}</span>
              </motion.button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onStudyPassage && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onStudyPassage(entry.verseKey)}
                className="inline-flex h-9 items-center rounded-xl border border-slate-200/90 dark:border-white/14 bg-white dark:bg-white/[0.06] px-3.5 text-xs font-semibold text-[#0A1224] dark:text-white hover:border-[#1D4ED8]/60 cursor-pointer transition-colors whitespace-nowrap"
              >
                {copy.studyPassage}
              </motion.button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onReadInFullContext(entry.bookSlug, entry.chapter, entry.verse)}
              className="sbn-btn-sheen inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white shadow-[0_6px_18px_-4px_rgba(29,78,216,0.48)] hover:bg-[#1E40AF] cursor-pointer transition-all whitespace-nowrap"
            >
              <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.openChapter}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      </div>
    </article>
  );
}

export { getDailyVerseEntry };
