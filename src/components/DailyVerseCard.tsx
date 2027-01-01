import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpenText, Download, Image as Landscape, Languages, Loader2, RefreshCw, Sunrise, NotebookPen } from "lucide-react";
import type { Locale, VerseEntry } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { getDailyVerseEntry, getDateSeedKey, type DailyVerseSeed } from "../data/daily-verses";
import { offlineDb } from "../lib/offline-db";
import { fetchBibleChapterOfflineAware } from "../lib/local-api";
import { getMalayalamFontPreset, readStoredMalayalamFontId } from "../lib/malayalam-font";

import twilight from "../assets/images/ark-twilight.webp";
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
    id: "twilight",
    src: twilight,
    labelEn: "Twilight",
    labelMl: "സന്ധ്യ",
    altEn: "Cross above a lake at sunset",
  },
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
  onStudyPassage: (verseKey: string) => void;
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
  const [verseLocale, setVerseLocale] = useState<Locale>(locale);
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
  }, [offset]);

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
  const activeWallpaper = VERSE_WALLPAPERS[wallpaperIdx] ?? VERSE_WALLPAPERS[0];

  function handleWallpaperPointerMove(e: React.MouseEvent<HTMLDivElement>) {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: -nx * 5, y: -ny * 4 });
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
      grad.addColorStop(0, "rgba(27, 24, 21, 0.34)");
      grad.addColorStop(0.5, "rgba(27, 24, 21, 0.24)");
      grad.addColorStop(1, "rgba(27, 24, 21, 0.65)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "#95edff";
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

      ctx.fillStyle = "#95edff";
      ctx.font = "600 24px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillText(`— ${referenceLabel}`, width / 2, startY + 26);

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "700 17px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("SBN BIBLE", 64, height - 42);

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

  const ml = locale === "ml";
  const [showScenes, setShowScenes] = useState(false);
  const reducedMotion = useReducedMotion();
  const language = verseLocale === "ml" ? "Read verse in English" : "വാക്യം മലയാളത്തിൽ വായിക്കുക";
  const verseTitle = offset === 0 ? (ml ? copy.verseOfDay : "Verse of the day") : ml ? "തിരഞ്ഞെടുത്ത വാക്യം" : "Featured verse";
  const save = ml ? "ചിത്രം സേവ് ചെയ്യുക" : "Save verse image";
  const scenes = ml ? "ചിത്രം മാറ്റുക" : "Choose backdrop";
  const another = ml ? "മറ്റൊരു വാക്യം" : "Another verse";
  return (
    <article className="ark-verse" onMouseMove={handleWallpaperPointerMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })} aria-label={verseTitle}>
      <div className="ark-sky" style={{transform: "translate3d(" + parallax.x + "px," + parallax.y + "px,0)"}}>
        <img key={activeWallpaper.id} src={activeWallpaper.src} alt="" fetchPriority="high" decoding="async"/>
        <div className="ark-lights" aria-hidden="true">
          {Array.from({length: 24}, (_, i) => <i key={i} style={{
            left: (42 + (i * 37) % 57) + "%", top: ((i * 23) % 97) + "%",
            animationDelay: -i * 0.7 + "s", animationDuration: 5 + (i % 6) + "s",
          }}/>)}
        </div>
      </div>
      <div className="ark-wrap ark-verse-content">
        <div className="ark-eyebrow">
          <Sunrise size={19}/>
          {verseTitle}
          {offset === 0 ? <time>{formattedDate}</time> : <button onClick={onResetToday}>{ml ? "ഇന്ന്" : "Today"}</button>}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={entry.verseKey + verseLocale}
            initial={{opacity:0, y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-6}} transition={{duration:reducedMotion ? 0 : 0.2}}>
            <blockquote lang={verseLocale} className={mainText.length > 135 ? "long-verse" : ""}>{mainText}</blockquote>
            <p className="ark-reference">{referenceLabel}<span>{verseLocale === "ml" ? "ML-WP" : "WEB"}</span></p>
          </motion.div>
        </AnimatePresence>
        <div className="ark-verse-buttons">
          <button onClick={() => onReadInFullContext(entry.bookSlug, entry.chapter, entry.verse)}>
            <BookOpenText/>{ml ? "അധ്യായം" : copy.openChapter}
          </button>
          <button onClick={() => onStudyPassage(entry.verseKey)}><NotebookPen/>{ml ? "പഠിക്കുക" : copy.studyPassage}</button>
          <button title={another} aria-label={another} onClick={onNextVerse} disabled={loading}>
            {loading ? <Loader2 className="animate-spin"/> : <RefreshCw/>}
          </button>
        </div>
        <div className="ark-customize">
          <button title={language} aria-label={language} onClick={() => setVerseLocale(verseLocale === "ml" ? "en" : "ml")}><Languages/></button>
          <button title={scenes} aria-expanded={showScenes} aria-label={scenes} onClick={() => setShowScenes(!showScenes)}><Landscape/></button>
          <button title={save} aria-label={save} onClick={handleSaveWallpaperCard} disabled={exporting}>
            {exporting ? <Loader2 className="animate-spin"/> : <Download/>}
          </button>
          {showScenes && <div className="ark-scenes" role="group" aria-label={scenes}>
            {VERSE_WALLPAPERS.map((wp, idx) =>
              <button key={wp.id} title={ml ? wp.labelMl : wp.labelEn} aria-pressed={idx === wallpaperIdx}
                onClick={() => {setWallpaperIdx(idx); setShowScenes(false);}}>
                <img src={wp.src} alt={ml ? wp.labelMl : wp.labelEn} loading="lazy" decoding="async"/>
              </button>
            )}
          </div>}
        </div>
      </div>
    </article>
  );
}

export { getDailyVerseEntry };
