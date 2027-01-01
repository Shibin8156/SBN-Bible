import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AArrowDown,
  AArrowUp,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Cast,
  ChevronLeft,
  ChevronRight,
  Eraser,
  EyeOff,
  Image as ImageIcon,
  Languages,
  ListMusic,
  Monitor,
  MonitorPlay,
  Moon,
  Music,
  Pause,
  Pin,
  Play,
  Radio,
  RotateCcw,
  Smartphone,
  Sun,
  Tv,
  Wifi,
} from "lucide-react";
import type { Locale, ThemeMode } from "../types/bible";
import {
  SBN_LIVE_THEME_CHANGE_EVENT,
  loadSbnLiveTheme,
  saveSbnLiveTheme,
  toggleSbnLiveTheme,
  type SbnLiveThemeMode,
} from "../lib/sbn-live-theme";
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
  type ShowcaseBackdropId,
  type ShowcaseBroadcastTheme,
  type ShowcaseOutputMode,
  type ShowcaseQueueFilter,
  type ShowcaseScriptMode,
  type ShowcaseSlide,
  type ShowcaseStageState,
  type ShowcaseTextScale,
} from "../lib/sbn-live-showcase";

import projectorHomeControlWallImg from "../assets/images/projector_home_control_wall_1798376735557.jpg";
import projectorHomeBroadcastDeskImg from "../assets/images/projector_home_broadcast_desk_1798376734864.jpg";
import projectorHomeStageHorizonImg from "../assets/images/projector_home_stage_horizon_1798376735523.jpg";
import sbnLiveSanctuaryStageImg from "../assets/images/sbn_live_sanctuary_stage_1798364058719.jpg";
import sbnLiveBoothConsoleImg from "../assets/images/sbn_live_booth_console_1798364059488.jpg";
import sbnLiveStageBeamsImg from "../assets/images/sbn_live_stage_beams_1798364058772.jpg";
import projectorCrossLightImg from "../assets/images/projector_cross_light_1796440009727.jpg";
import projectorNightSkyImg from "../assets/images/projector_night_sky_1796440009311.jpg";
import wallpaperGalileeDawnImg from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import homeWorshipStageImg from "../assets/images/home_worship_concert_stage_1798517116155.jpg";
import sbnBibleLogoImg from "../assets/sbn-ark-icon.webp";

interface SbnLiveShowcaseSectionProps {
  locale: Locale;
  appTheme?: ThemeMode;
  onOpenSbnLive: (tab?: "cues" | "songs" | "bible") => void;
}

const ARCHIVE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const BACKDROPS: Array<{
  id: ShowcaseBackdropId;
  labelEn: string;
  labelMl: string;
  src: string;
  scrimClass: string;
}> = [
  {
    id: "hall",
    labelEn: "Main Hall",
    labelMl: "പ്രധാന ഹാൾ",
    src: projectorHomeControlWallImg,
    scrimClass: "from-black/84 via-black/48 to-black/40",
  },
  {
    id: "beams",
    labelEn: "Stage Beams",
    labelMl: "സ്റ്റേജ് വെളിച്ചം",
    src: sbnLiveStageBeamsImg,
    scrimClass: "from-black/82 via-black/45 to-black/38",
  },
  {
    id: "horizon",
    labelEn: "Dawn Horizon",
    labelMl: "പുലർകാല ചക്രവാളം",
    src: projectorHomeStageHorizonImg,
    scrimClass: "from-black/80 via-black/38 to-black/32",
  },
  {
    id: "sanctuary",
    labelEn: "Sanctuary",
    labelMl: "ആരാധനാലയം",
    src: sbnLiveSanctuaryStageImg,
    scrimClass: "from-black/85 via-black/50 to-black/45",
  },
  {
    id: "cross",
    labelEn: "Cross Rays",
    labelMl: "ക്രൂശ് കിരണങ്ങൾ",
    src: projectorCrossLightImg,
    scrimClass: "from-black/84 via-black/48 to-black/38",
  },
  {
    id: "night",
    labelEn: "Starry Sky",
    labelMl: "നക്ഷത്രാകാശം",
    src: projectorNightSkyImg,
    scrimClass: "from-black/82 via-black/42 to-black/35",
  },
  {
    id: "galilee",
    labelEn: "Galilee Dawn",
    labelMl: "ഗലീല പുലരി",
    src: wallpaperGalileeDawnImg,
    scrimClass: "from-black/84 via-black/52 to-black/42",
  },
  {
    id: "booth",
    labelEn: "Live Booth",
    labelMl: "പ്രൊജക്ഷൻ ബൂത്ത്",
    src: sbnLiveBoothConsoleImg,
    scrimClass: "from-black/86 via-black/54 to-black/44",
  },
];

const OUTPUT_MODES: Array<{
  id: ShowcaseOutputMode;
  labelEn: string;
  labelMl: string;
  Icon: typeof Monitor;
}> = [
  { id: "audience", labelEn: "Audience 16:9", labelMl: "പ്രേക്ഷകർ", Icon: Monitor },
  { id: "stage", labelEn: "Stage Monitor", labelMl: "സ്റ്റേജ് മോണിറ്റർ", Icon: Tv },
  { id: "broadcast", labelEn: "Broadcast / OBS", labelMl: "ലൈവ് സ്ട്രീം", Icon: Cast },
  { id: "remote", labelEn: "Phone Remote", labelMl: "ഫോൺ റിമോട്ട്", Icon: Smartphone },
];

const SCRIPT_MODES: Array<{ id: ShowcaseScriptMode; label: string }> = [
  { id: "both", label: "ML + EN" },
  { id: "ml", label: "ML" },
  { id: "en", label: "EN" },
];

const BROADCAST_THEMES: Array<{
  id: ShowcaseBroadcastTheme;
  labelEn: string;
  labelMl: string;
}> = [
  { id: "lower-third", labelEn: "Lower Third", labelMl: "ലോവർ തേർഡ്" },
  { id: "chroma", labelEn: "Chroma Green", labelMl: "ക്രോമ ഗ്രീൻ" },
  { id: "glass", labelEn: "Minimal Dark", labelMl: "മിനിമൽ ഡാർക്ക്" },
];

const QUEUE_FILTERS: Array<{
  id: ShowcaseQueueFilter;
  labelEn: string;
  labelMl: string;
}> = [
  { id: "all", labelEn: "All", labelMl: "എല്ലാം" },
  { id: "scripture", labelEn: "Verses", labelMl: "വാക്യങ്ങൾ" },
  { id: "song", labelEn: "Lyrics", labelMl: "ഗാനങ്ങൾ" },
];

const TEXT_SCALE_CLASSES: Record<ShowcaseTextScale, { primary: string; secondary: string }> = {
  sm: {
    primary: "text-xs sm:text-base md:text-lg",
    secondary: "text-[10px] sm:text-[11px]",
  },
  md: {
    primary: "text-xs sm:text-lg md:text-[1.35rem]",
    secondary: "text-[10px] sm:text-xs",
  },
  lg: {
    primary: "text-sm sm:text-xl md:text-2xl",
    secondary: "text-[11px] sm:text-sm",
  },
};

export function SbnLiveShowcaseSection({
  locale,
  appTheme = "dark",
  onOpenSbnLive,
}: SbnLiveShowcaseSectionProps) {
  const isMl = locale === "ml";
  const [sbnTheme, setSbnTheme] = useState<SbnLiveThemeMode>(() => loadSbnLiveTheme(appTheme));
  const isLight = sbnTheme === "light";

  useEffect(() => {
    const onThemeSync = (event: Event) => {
      const next = (event as CustomEvent<SbnLiveThemeMode>).detail;
      if (next === "light" || next === "dark") {
        setSbnTheme(next);
      }
    };
    window.addEventListener(SBN_LIVE_THEME_CHANGE_EVENT, onThemeSync);
    return () => window.removeEventListener(SBN_LIVE_THEME_CHANGE_EVENT, onThemeSync);
  }, []);

  function handleToggleSbnTheme() {
    const next = toggleSbnLiveTheme(sbnTheme);
    setSbnTheme(next);
    saveSbnLiveTheme(next);
  }
  const [queue, setQueue] = useState<ShowcaseSlide[]>(() => SHOWCASE_SLIDES);
  const [queueFilter, setQueueFilter] = useState<ShowcaseQueueFilter>("all");
  const [activeSlideId, setActiveSlideId] = useState<string>(SHOWCASE_SLIDES[0].id);
  const [outputMode, setOutputMode] = useState<ShowcaseOutputMode>("audience");
  const [backdropId, setBackdropId] = useState<ShowcaseBackdropId>(
    SHOWCASE_SLIDES[0].defaultBackdrop
  );
  const [stageState, setStageState] = useState<ShowcaseStageState>("live");
  const [scriptMode, setScriptMode] = useState<ShowcaseScriptMode>("both");
  const [textScale, setTextScale] = useState<ShowcaseTextScale>("md");
  const [broadcastTheme, setBroadcastTheme] = useState<ShowcaseBroadcastTheme>("lower-third");
  const [pinnedIds, setPinnedIds] = useState<string[]>(["john-3-16"]);
  const [autoPlay, setAutoPlay] = useState(false);

  const slideIndex = Math.max(
    0,
    queue.findIndex((item) => item.id === activeSlideId)
  );
  const activeSlide = queue[slideIndex] ?? queue[0];
  const nextQueuedSlide = getNextQueueSlide(queue, slideIndex);
  const activeBackdrop = BACKDROPS.find((b) => b.id === backdropId) ?? BACKDROPS[0];
  const isCurrentPinned = pinnedIds.includes(activeSlide.id);

  const visibleQueue = useMemo(
    () => filterShowcaseSlides(queue, queueFilter),
    [queue, queueFilter]
  );

  const displayRef = isMl ? activeSlide.referenceMl : activeSlide.referenceEn;
  const resolvedLines = resolveShowcaseLines(activeSlide, locale, scriptMode);
  const scaleClass = TEXT_SCALE_CLASSES[textScale];

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setQueue((currentQueue) => {
        setActiveSlideId((currId) => {
          const idx = Math.max(
            0,
            currentQueue.findIndex((item) => item.id === currId)
          );
          const nextIdx = stepShowcaseSlide(idx, 1, currentQueue.length);
          const nextItem = currentQueue[nextIdx] ?? currentQueue[0];
          setBackdropId(nextItem.defaultBackdrop);
          setStageState("live");
          return nextItem.id;
        });
        return currentQueue;
      });
    }, 4500);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  function handleSelectSlide(slide: ShowcaseSlide) {
    setAutoPlay(false);
    setStageState("live");
    setActiveSlideId(slide.id);
    setBackdropId(slide.defaultBackdrop);
  }

  function handleStepSlide(delta: number) {
    setAutoPlay(false);
    setStageState("live");
    const nextIdx = stepShowcaseSlide(slideIndex, delta, queue.length);
    const nextItem = queue[nextIdx] ?? queue[0];
    setActiveSlideId(nextItem.id);
    setBackdropId(nextItem.defaultBackdrop);
  }

  function handleMoveQueueItem(id: string, direction: "up" | "down") {
    setQueue((prev) => moveShowcaseQueueItem(prev, id, direction));
  }

  function handleSelectMode(nextMode: ShowcaseOutputMode) {
    setOutputMode(nextMode);
    setAutoPlay(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      handleStepSlide(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      handleStepSlide(-1);
    }
  }

  const safetyButtons: Array<{
    target: Exclude<ShowcaseStageState, "live">;
    labelEn: string;
    labelMl: string;
    Icon: typeof EyeOff;
  }> = [
    { target: "black", labelEn: "Black", labelMl: "ബ്ലാക്ക്", Icon: EyeOff },
    { target: "clear", labelEn: "Clear", labelMl: "ക്ലിയർ", Icon: Eraser },
    { target: "logo", labelEn: "Logo", labelMl: "ലോഗോ", Icon: ImageIcon },
  ];

  return (
    <section
      aria-label={isMl ? "SBN ലൈവ് പ്രൊജക്ഷൻ സ്റ്റുഡിയോ" : "SBN Live Projection Console"}
      className="mx-auto max-w-[1380px] scroll-mt-24 px-3 sm:px-5 lg:px-6 pb-4 sm:pb-6"
    >
      <motion.div
        data-testid="sbn-live-home-banner"
        onKeyDown={handleKeyDown}
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.44, ease: ARCHIVE_EASE }}
        className={`relative overflow-hidden rounded-[28px] border shadow-[0_34px_80px_-28px_rgba(6,12,26,0.85)] ${
          isLight
            ? "sbn-live-light border-slate-300/80 bg-[#F8FAFC] text-slate-900"
            : "border-[#3B82F6]/30 bg-[#060C1A] text-[#F1F5FB]"
        }`}
      >
        {/* Layered Sanctuary Atmosphere */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src={homeWorshipStageImg}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover object-center explore-ken-burns ${
              isLight ? "opacity-10" : "opacity-28"
            }`}
          />
          <div className="sbn-stage-grid absolute inset-0 opacity-45" />
          <div
            className={`absolute inset-0 bg-gradient-to-b ${
              isLight
                ? "from-[#F8FAFC]/95 via-[#F1F5F9]/92 to-[#E8EFF7]/96"
                : "from-[#060C1A]/92 via-[#081228]/88 to-[#050A16]/96"
            }`}
          />
          <div
            className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
              isLight ? "via-[#1D4ED8]/45" : "via-[#60A5FA]/70"
            } to-transparent`}
          />
        </div>

        <div className="relative z-10 p-4 sm:p-5 lg:p-6 space-y-4">
          {/* Header Row: Title + Quick Studio Launch Switcher */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d4b47b]">
                <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isMl ? "SBN ലൈവ് കൺസോൾ" : "SBN Live Projection Console"}</span>
              </div>
              <h1
                className={`font-display font-bold tracking-[-0.025em] text-[#faf6ef] leading-[1.1] text-balance ${
                  isMl ? "scripture-serif-ml text-xl sm:text-3xl" : "text-xl sm:text-[1.75rem]"
                }`}
              >
                {isMl
                  ? "എല്ലാ സ്ക്രീനിലും തിരുവെഴുത്തും ആരാധനയും നിയന്ത്രിക്കൂ."
                  : "Control Live Projection, Monitors & Service Queue."}
              </h1>
              <p className="text-xs text-[#cbd5e1] leading-relaxed">
                {isMl
                  ? "പ്രേക്ഷകർ, സ്റ്റേജ് മോണിറ്റർ, OBS ഫീഡ് എന്നിവ നേരിട്ട് പ്രിവ്യൂ ചെയ്ത് പൂർണ്ണ സ്റ്റുഡിയോയിലേക്ക് വേഗം മാറുക."
                  : "Preview Audience, Stage, OBS, and Phone Remote feeds, operate Black/Clear/Logo controls, cue verses or worship lyrics, and jump straight into the full Studio."}
              </p>
            </div>

            {/* Quick Switching Into Full Studio */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="sbn-live-home-open-btn"
                onClick={() => onOpenSbnLive("cues")}
                className="sbn-btn-sheen inline-flex h-10 items-center gap-2 rounded-xl bg-[#d4b47b] px-4 text-xs sm:text-sm font-bold text-[#14100b] shadow-[0_12px_28px_-10px_rgba(212,180,123,0.7)] hover:bg-[#e5c997] whitespace-nowrap shrink-0 cursor-pointer transition-all hover:-translate-y-0.5"
              >
                <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                <span>{isMl ? "സ്റ്റുഡിയോ തുറക്കുക" : "Open Studio"}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="sbn-live-home-bible-btn"
                onClick={() => onOpenSbnLive("bible")}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/18 bg-white/[0.06] px-3.5 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/70 hover:bg-[#d4b47b]/14 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "ബൈബിൾ" : "Bible Studio"}</span>
              </button>
              <button
                type="button"
                data-testid="sbn-live-home-songs-btn"
                onClick={() => onOpenSbnLive("songs")}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/18 bg-white/[0.06] px-3.5 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/70 hover:bg-[#d4b47b]/14 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Music className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "ഗാനങ്ങൾ" : "Song Studio"}</span>
              </button>
              <button
                type="button"
                data-testid="sbn-live-showcase-theme-btn"
                onClick={handleToggleSbnTheme}
                aria-label={isLight ? "Switch SBN Live to Dark Color Mode" : "Switch SBN Live to Light Color Mode"}
                title={isLight ? "Switch SBN Live to Dark Mode" : "Switch SBN Live to Light Mode"}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/18 bg-white/[0.06] px-3 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/70 hover:bg-[#d4b47b]/14 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {isLight ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <span>{isMl ? "ഡാർക്ക്" : "Dark"}</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <span>{isMl ? "ലൈറ്റ്" : "Light"}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Main 2-Column Interactive Studio Console: Active Monitor + Live Verse/Lyric Queue */}
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(310px,0.95fr)] items-stretch">
            {/* LEFT COLUMN: Active Screen / Monitor Preview + Projection Controls */}
            <div className="min-w-0 flex flex-col justify-between gap-3.5 rounded-2xl border border-[#3B82F6]/24 bg-[#070E1F]/95 p-3 sm:p-4 shadow-[0_24px_56px_-22px_rgba(0,0,0,0.88)]">
              {/* Output Screen Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                <div
                  role="tablist"
                  aria-label={isMl ? "ഔട്ട്പുട്ട് സ്ക്രീനുകൾ" : "Active screen preview"}
                  className="grid grid-cols-2 sm:flex sm:items-center gap-1 w-full sm:w-auto"
                >
                  {OUTPUT_MODES.map(({ id, labelEn, labelMl, Icon }) => {
                    const active = outputMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleSelectMode(id)}
                        className={`relative inline-flex h-8 items-center justify-center sm:justify-start gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          active
                            ? "text-[#14100b]"
                            : "text-zinc-400 hover:text-zinc-100 bg-white/[0.03] sm:bg-transparent"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="sbn-showcase-mode-pill"
                            transition={{ type: "spring", stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[#d4b47b]"
                          />
                        )}
                        <Icon className="relative z-10 h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="relative z-10 truncate">{isMl ? labelMl : labelEn}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-zinc-400">
                  <span className="text-[#d4b47b] font-semibold tabular-nums">
                    {formatShowcaseCounter(slideIndex, queue.length)}
                  </span>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span
                    className={`uppercase tracking-[0.12em] font-semibold ${
                      stageState === "black"
                        ? "text-rose-300"
                        : stageState === "clear"
                          ? "text-amber-200"
                          : stageState === "logo"
                            ? "text-sky-300"
                            : "text-emerald-300"
                    }`}
                  >
                    {stageState === "live" ? "On Air" : stageState}
                  </span>
                </div>
              </div>

              {/* 16:9 Live Preview Monitor */}
              <div
                data-testid="sbn-live-monitor-preview"
                className="sbn-live-keep-dark relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.12] bg-black"
              >
                <AnimatePresence initial={false}>
                  <motion.img
                    key={
                      outputMode === "broadcast" && broadcastTheme === "chroma"
                        ? "chroma-bg"
                        : outputMode === "broadcast"
                          ? "broadcast-cam"
                          : outputMode === "remote"
                            ? "remote-booth"
                            : activeBackdrop.id
                    }
                    src={
                      outputMode === "broadcast"
                        ? projectorHomeControlWallImg
                        : outputMode === "remote"
                          ? projectorHomeBroadcastDeskImg
                          : activeBackdrop.src
                    }
                    alt={activeBackdrop.labelEn}
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{
                      opacity:
                        outputMode === "broadcast" && broadcastTheme === "chroma"
                          ? 0
                          : stageState === "black"
                            ? 0.06
                            : outputMode === "stage"
                              ? 0.14
                              : 0.85,
                      scale: 1,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.32, ease: ARCHIVE_EASE }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </AnimatePresence>

                {outputMode === "broadcast" && broadcastTheme === "chroma" ? (
                  <div aria-hidden="true" className="absolute inset-0 bg-[#00b140]" />
                ) : (
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 bg-gradient-to-t ${activeBackdrop.scrimClass}`}
                  />
                )}

                {autoPlay && stageState === "live" && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-white/10 overflow-hidden z-20">
                    <div
                      key={`prog-${activeSlide.id}`}
                      className="sbn-progress-fill h-full w-full bg-[#d4b47b]"
                    />
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {stageState === "black" ? (
                    <motion.div
                      key="stage-black"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 flex items-center justify-center bg-black/95 text-xs font-mono-tabular uppercase tracking-[0.2em] text-zinc-400"
                    >
                      {isMl ? "ബ്ലാക്ക് സ്ക്രീൻ സജീവം" : "Black Screen Active"}
                    </motion.div>
                  ) : stageState === "logo" ? (
                    <motion.div
                      key="stage-logo"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.28, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
                    >
                      <div className="h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-2xl border border-[#d4b47b]/55 bg-[#120f0c] shadow-2xl">
                        <img
                          src={sbnBibleLogoImg}
                          alt="SBN Live Church Logo"
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-display text-sm sm:text-base font-bold text-[#faf6ef] tracking-wide">
                          MCC Athinilam
                        </p>
                        <p className="text-[11px] text-[#d4b47b]">
                          {isMl ? "ആരാധനയിലേക്ക് സ്വാഗതം" : "Welcome to Worship"}
                        </p>
                      </div>
                    </motion.div>
                  ) : outputMode === "audience" ? (
                    <motion.div
                      key={`aud-${activeSlide.id}-${stageState}-${scriptMode}-${textScale}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.26, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex flex-col justify-between p-4 sm:p-7"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
                        <span className="font-mono-tabular text-[#d4b47b] font-semibold tracking-wider uppercase">
                          {activeSlide.kind === "scripture"
                            ? isMl
                              ? "വചനം"
                              : "Scripture"
                            : isMl
                              ? "ഗാനം"
                              : "Worship"}
                        </span>
                        {isCurrentPinned && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#f2d7a4]">
                            <Pin className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
                            <span>{isMl ? "കോർ" : "Pinned Anchor"}</span>
                          </span>
                        )}
                      </div>

                      {stageState === "clear" ? (
                        <div className="text-center text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-zinc-300/80">
                          {isMl ? "വാക്കുകൾ മറച്ചു · പശ്ചാത്തലം സജീവം" : "Text Cleared · Backdrop Live"}
                        </div>
                      ) : (
                        <div className="space-y-1.5 sm:space-y-2.5 text-center max-w-2xl mx-auto">
                          <p className="font-serif-en text-[10px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#e6c98e]">
                            {displayRef}
                          </p>
                          <p
                            className={`scripture-ml whitespace-pre-line font-semibold text-[#faf6ef] leading-snug sm:leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.88)] ${scaleClass.primary}`}
                          >
                            {activeSlide.verseNum ? `${activeSlide.verseNum} ` : ""}
                            {resolvedLines.primary}
                          </p>
                          {resolvedLines.secondary && (
                            <p
                              className={`text-[#dfd6c7]/90 line-clamp-2 leading-snug sm:leading-relaxed ${scaleClass.secondary}`}
                            >
                              {resolvedLines.secondary}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[9px] sm:text-[11px] text-[#e0d7c9]/80">
                        <span className="font-mono-tabular">{activeSlide.versionLabel}</span>
                        <span className="font-medium text-[#d4b47b]">MCC Athinilam</span>
                      </div>
                    </motion.div>
                  ) : outputMode === "stage" ? (
                    <motion.div
                      key={`stage-${activeSlide.id}-${scriptMode}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.24, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex flex-col justify-between bg-[#070709]/92 p-5 sm:p-7"
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.1] pb-2 text-[11px] font-mono-tabular">
                        <span className="text-[#d4b47b] font-semibold">
                          Stage Monitor · {displayRef}
                        </span>
                        <span className="text-emerald-300 font-semibold tabular-nums">
                          {formatShowcaseCounter(slideIndex, queue.length)}
                        </span>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <p className="scripture-ml text-xs sm:text-xl font-bold text-white leading-snug line-clamp-3">
                          {activeSlide.verseNum ? `${activeSlide.verseNum} ` : ""}
                          {resolvedLines.primary}
                        </p>
                        {resolvedLines.secondary && (
                          <p className="hidden sm:block text-xs text-zinc-300/85 truncate py-0.5 leading-normal">
                            {resolvedLines.secondary}
                          </p>
                        )}
                        <p className="text-[10px] sm:text-xs text-amber-200/90 font-medium line-clamp-1">
                          {isMl
                            ? `സൂചന: ${activeSlide.whisperMl}`
                            : `Stage Cue: ${activeSlide.whisperEn}`}
                        </p>
                      </div>

                      <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono-tabular uppercase tracking-[0.14em] text-zinc-400 mr-2">
                            {isMl ? "അടുത്തത്:" : "Up Next:"}
                          </span>
                          <span className="text-zinc-200 truncate">
                            {nextQueuedSlide
                              ? isMl
                                ? nextQueuedSlide.referenceMl
                                : nextQueuedSlide.referenceEn
                              : isMl
                                ? activeSlide.upNextMl
                                : activeSlide.upNextEn}
                          </span>
                        </div>
                        {nextQueuedSlide && (
                          <button
                            type="button"
                            onClick={() => handleSelectSlide(nextQueuedSlide)}
                            className="text-[10px] font-semibold text-[#d4b47b] hover:underline whitespace-nowrap cursor-pointer"
                          >
                            {isMl ? "നൽകുക" : "Cue"}
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ) : outputMode === "broadcast" ? (
                    <motion.div
                      key={`obs-${activeSlide.id}-${broadcastTheme}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24 }}
                      className="absolute inset-0 flex flex-col justify-end p-4 sm:p-6"
                    >
                      <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md bg-black/78 border border-white/15 px-2.5 py-1 text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-[#f4efe6]">
                        <Cast className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
                        <span>
                          {broadcastTheme === "chroma"
                            ? "Chroma Key Feed"
                            : isMl
                              ? "OBS ലോവർ തേർഡ്"
                              : "OBS Broadcast Feed"}
                        </span>
                      </div>

                      {stageState !== "clear" && (
                        <div
                          className={`rounded-xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xl ${
                            broadcastTheme === "chroma"
                              ? "border border-white/20 bg-black/88"
                              : broadcastTheme === "glass"
                                ? "border border-[#d4b47b]/30 bg-[#0d0b09]/76"
                                : "border border-[#d4b47b]/45 bg-[#0d0b09]/94"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#d4b47b]">
                            <span>{displayRef}</span>
                            <span className="font-mono-tabular text-zinc-400">
                              {activeSlide.versionLabel}
                            </span>
                          </div>
                          <p className="mt-1 scripture-ml text-xs sm:text-base font-semibold text-[#faf6ef] line-clamp-2">
                            {activeSlide.verseNum ? `${activeSlide.verseNum} ` : ""}
                            {resolvedLines.primary}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`remote-${activeSlide.id}`}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.24, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex items-center justify-center p-4"
                    >
                      <div className="w-[225px] sm:w-[255px] rounded-[24px] border border-[#d4b47b]/55 bg-[#0e0d0b]/96 p-3.5 shadow-[0_28px_56px_-10px_rgba(0,0,0,0.92)] space-y-2.5">
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-zinc-400">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#d4b47b]">
                            <Wifi className="h-3 w-3" aria-hidden="true" />
                            SBN Remote
                          </span>
                          <span className="tabular-nums">
                            {formatShowcaseCounter(slideIndex, queue.length)}
                          </span>
                        </div>
                        <div className="rounded-lg border border-white/[0.08] bg-[#161411] p-2.5 space-y-1">
                          <p className="text-[10px] font-semibold text-[#e6c98e]">{displayRef}</p>
                          <p className="scripture-ml text-[11px] text-[#faf6ef] line-clamp-2 leading-snug">
                            {resolvedLines.primary}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() => handleStepSlide(-1)}
                            className="rounded-lg border border-white/15 bg-white/[0.06] py-1.5 text-zinc-100 hover:border-[#d4b47b]/60 cursor-pointer"
                          >
                            ← {isMl ? "മുമ്പത്തെ" : "Prev"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStepSlide(1)}
                            className="rounded-lg bg-[#d4b47b] py-1.5 text-[#14100b] hover:bg-[#e5c997] cursor-pointer"
                          >
                            {isMl ? "അടുത്തത്" : "Next"} →
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Projection Controls Deck: Safety Overrides + Transport + Script/Scale */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                {/* Left: Live Safety Controls */}
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Projection safety controls">
                  <button
                    type="button"
                    data-testid="sbn-live-safety-live"
                    aria-pressed={stageState === "live"}
                    onClick={() => setStageState("live")}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                      stageState === "live"
                        ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-200"
                        : "border-white/[0.12] bg-white/[0.04] text-zinc-300 hover:text-white"
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>{isMl ? "ലൈവ്" : "Live"}</span>
                  </button>
                  {safetyButtons.map(({ target, labelEn, labelMl, Icon }) => {
                    const active = stageState === target;
                    return (
                      <button
                        key={target}
                        type="button"
                        data-testid={`sbn-live-safety-${target}`}
                        aria-pressed={active}
                        onClick={() => setStageState((s) => toggleShowcaseStageState(s, target))}
                        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                          active
                            ? target === "black"
                              ? "border-rose-400/80 bg-rose-500/25 text-rose-100"
                              : "border-[#d4b47b] bg-[#d4b47b]/25 text-[#f7e2b5]"
                            : "border-white/[0.12] bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        <Icon className="h-3 w-3" aria-hidden="true" />
                        <span>{isMl ? labelMl : labelEn}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Right: Transport + Language + Scale */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="sbn-showcase-prev-btn"
                    aria-label="Previous preview slide"
                    onClick={() => handleStepSlide(-1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:border-[#d4b47b]/60 hover:text-white cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-testid="sbn-showcase-next-btn"
                    aria-label="Next preview slide"
                    onClick={() => handleStepSlide(1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-white/[0.04] text-zinc-200 hover:border-[#d4b47b]/60 hover:text-white cursor-pointer transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    data-testid="sbn-showcase-autoplay-btn"
                    aria-pressed={autoPlay}
                    onClick={() => setAutoPlay((v) => !v)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      autoPlay
                        ? "border-[#d4b47b] bg-[#d4b47b]/18 text-[#f2d7a4]"
                        : "border-white/[0.12] bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {autoPlay ? (
                      <Pause className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                    )}
                    <span>{autoPlay ? (isMl ? "നിർത്തുക" : "Pause") : isMl ? "ഓട്ടോ" : "Auto"}</span>
                  </button>

                  {outputMode === "broadcast" ? (
                    <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-white/[0.03] p-0.5 text-[10px]">
                      {BROADCAST_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setBroadcastTheme(theme.id)}
                          className={`rounded-md px-2 py-1 font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                            broadcastTheme === theme.id
                              ? "bg-[#d4b47b] text-[#14100b]"
                              : "text-zinc-400 hover:text-zinc-100"
                          }`}
                        >
                          {isMl ? theme.labelMl : theme.labelEn}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div
                        className="inline-flex items-center rounded-lg border border-white/[0.1] bg-white/[0.03] p-0.5 text-[10px]"
                        aria-label="Preview script language"
                      >
                        <Languages className="h-3 w-3 text-[#d4b47b] mx-1.5 shrink-0" aria-hidden="true" />
                        {SCRIPT_MODES.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`sbn-showcase-script-${item.id}`}
                            onClick={() => setScriptMode(item.id)}
                            className={`rounded-md px-2 py-1 font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                              scriptMode === item.id
                                ? "bg-[#d4b47b] text-[#14100b]"
                                : "text-zinc-400 hover:text-zinc-100"
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="inline-flex items-center rounded-lg border border-white/[0.1] bg-white/[0.03] p-0.5">
                        <button
                          type="button"
                          data-testid="sbn-showcase-scale-down"
                          aria-label="Decrease preview text size"
                          disabled={textScale === "sm"}
                          onClick={() => setTextScale((s) => stepShowcaseTextScale(s, -1))}
                          className="inline-flex h-6 w-7 items-center justify-center rounded-md text-zinc-300 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                        >
                          <AArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          data-testid="sbn-showcase-scale-up"
                          aria-label="Increase preview text size"
                          disabled={textScale === "lg"}
                          onClick={() => setTextScale((s) => stepShowcaseTextScale(s, 1))}
                          className="inline-flex h-6 w-7 items-center justify-center rounded-md text-zinc-300 hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                        >
                          <AArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Compact Backdrop Selector Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-white/[0.07]">
                <span className="text-[10px] font-mono-tabular uppercase tracking-[0.14em] text-zinc-400 shrink-0 mr-1">
                  {isMl ? "പശ്ചാത്തലം" : "Backdrop"}
                </span>
                {BACKDROPS.slice(0, 6).map((bp) => {
                  const selected = backdropId === bp.id;
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        setBackdropId(bp.id);
                        if (outputMode === "broadcast" && broadcastTheme === "chroma") {
                          setBroadcastTheme("lower-third");
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        selected
                          ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f5dfb0]"
                          : "border-white/[0.09] bg-white/[0.03] text-zinc-400 hover:text-white"
                      }`}
                    >
                      <span
                        className="sbn-live-keep-dark h-3 w-4 rounded-xs overflow-hidden shrink-0 bg-zinc-800"
                        aria-hidden="true"
                      >
                        <img
                          src={bp.src}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </span>
                      <span>{isMl ? bp.labelMl : bp.labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT COLUMN: Live Verse & Lyric Queue */}
            <aside
              data-testid="sbn-live-queue-panel"
              aria-label={isMl ? "തത്സമയ ക്യൂ" : "Live verse and lyric queue"}
              className="flex flex-col rounded-2xl border border-white/[0.1] bg-[#081021]/95 p-3.5 sm:p-4 shadow-[0_24px_56px_-22px_rgba(0,0,0,0.8)]"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2 min-w-0">
                  <ListMusic className="h-4 w-4 text-[#d4b47b] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-sm font-bold text-[#faf6ef] truncate">
                    {isMl ? "വാക്യ / ഗാന ക്യൂ" : "Live Verse & Lyric Queue"}
                  </h2>
                </div>
                <span className="font-mono-tabular text-[11px] text-zinc-400 tabular-nums">
                  {visibleQueue.length} / {queue.length}
                </span>
              </div>

              {/* Queue Filter Controls */}
              <div
                role="tablist"
                aria-label={isMl ? "ക്യൂ ഫിൽറ്റർ" : "Filter live queue"}
                className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.04] p-1"
              >
                {QUEUE_FILTERS.map((f) => {
                  const active = queueFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setQueueFilter(f.id)}
                      className={`h-7 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                        active
                          ? "bg-[#1D4ED8] text-white"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {isMl ? f.labelMl : f.labelEn}
                    </button>
                  );
                })}
              </div>

              {/* Interactive Queue Rows */}
              <div className="mt-3 flex-1 space-y-2 max-h-[360px] lg:max-h-[395px] overflow-y-auto pr-0.5">
                {visibleQueue.map((item) => {
                  const isLiveItem = item.id === activeSlide.id;
                  const isNextItem = nextQueuedSlide?.id === item.id;
                  const isPinned = pinnedIds.includes(item.id);
                  const queueIdx = queue.findIndex((q) => q.id === item.id);
                  const previewText = isMl ? item.primaryMl : item.primaryEn;

                  return (
                    <div
                      key={item.id}
                      data-testid={`sbn-live-queue-item-${item.id}`}
                      className={`group flex items-start gap-2 rounded-xl border p-2.5 transition-colors ${
                        isLiveItem
                          ? "border-[#d4b47b]/65 bg-[#d4b47b]/12"
                          : isNextItem
                            ? "border-[#3B82F6]/40 bg-[#1D4ED8]/10"
                            : "border-white/[0.08] bg-white/[0.02] hover:border-white/[0.2]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectSlide(item)}
                        className="flex-1 min-w-0 text-left cursor-pointer space-y-1 focus-visible:outline-2 focus-visible:outline-[#d4b47b] rounded-md"
                      >
                        <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular">
                          <span className="text-zinc-400 tabular-nums">
                            {String(queueIdx + 1).padStart(2, "0")}
                          </span>
                          <span aria-hidden="true" className="text-zinc-600">·</span>
                          <span className="text-[#d4b47b] font-semibold">
                            {item.kind === "scripture"
                              ? isMl
                                ? "വാക്യം"
                                : "Verse"
                              : isMl
                                ? "ഗാനം"
                                : "Lyric"}
                          </span>
                          {isLiveItem && (
                            <>
                              <span aria-hidden="true" className="text-zinc-600">·</span>
                              <span className="text-emerald-300 font-semibold">
                                {isMl ? "സജീവം" : "Live"}
                              </span>
                            </>
                          )}
                          {!isLiveItem && isNextItem && (
                            <>
                              <span aria-hidden="true" className="text-zinc-600">·</span>
                              <span className="text-sky-300 font-semibold">
                                {isMl ? "അടുത്തത്" : "Next"}
                              </span>
                            </>
                          )}
                        </div>
                        <p className="text-xs font-bold text-[#faf6ef] truncate">
                          {isMl ? item.referenceMl : item.referenceEn}
                        </p>
                        <p className="scripture-ml text-[11px] text-zinc-300/85 line-clamp-1">
                          {previewText.replace(/\n/g, " ")}
                        </p>
                      </button>

                      {/* Queue Row Actions: Pin + Move Up / Down */}
                      <div className="flex flex-col items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          aria-pressed={isPinned}
                          aria-label={`${isPinned ? "Unpin" : "Pin"} ${item.referenceEn}`}
                          onClick={() => setPinnedIds((prev) => toggleShowcasePin(prev, item.id))}
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-md cursor-pointer transition-colors ${
                            isPinned
                              ? "text-[#d4b47b] bg-[#d4b47b]/18"
                              : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]"
                          }`}
                        >
                          <Pin className="h-3 w-3" aria-hidden="true" />
                        </button>
                        {queueFilter === "all" && (
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={queueIdx <= 0}
                              aria-label={`Move ${item.referenceEn} up`}
                              onClick={() => handleMoveQueueItem(item.id, "up")}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.1] disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowUp className="h-2.5 w-2.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={queueIdx >= queue.length - 1}
                              aria-label={`Move ${item.referenceEn} down`}
                              onClick={() => handleMoveQueueItem(item.id, "down")}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.1] disabled:opacity-25 cursor-pointer"
                            >
                              <ArrowDown className="h-2.5 w-2.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Studio Switch Action inside Queue */}
              <div className="mt-3 pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                <span className="text-[11px] text-zinc-400 truncate">
                  {nextQueuedSlide
                    ? isMl
                      ? `അടുത്തത്: ${nextQueuedSlide.referenceMl}`
                      : `Next: ${nextQueuedSlide.referenceEn}`
                    : isMl
                      ? "ക്യൂ പൂർണ്ണം"
                      : "End of queue"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenSbnLive(activeSlide.kind === "song" ? "songs" : "bible")
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/[0.09] px-2.5 text-[11px] font-semibold text-[#f4efe6] hover:bg-[#d4b47b] hover:text-[#14100b] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{isMl ? "സ്റ്റുഡിയോയിൽ തുറക്കുക" : "Open in Studio"}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </aside>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
