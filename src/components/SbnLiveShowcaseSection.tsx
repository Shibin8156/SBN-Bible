import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AArrowDown,
  AArrowUp,
  ArrowRight,
  BookOpen,
  Cast,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  History,
  Languages,
  Layers,
  Maximize2,
  Monitor,
  MonitorPlay,
  Music,
  Pause,
  Pin,
  Play,
  Radio,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Tv,
  Type,
  Wifi,
} from "lucide-react";
import type { Locale } from "../types/bible";
import {
  SHOWCASE_SLIDES,
  formatShowcaseCounter,
  resolveShowcaseLines,
  stepShowcaseSlide,
  stepShowcaseTextScale,
  toggleShowcasePin,
  toggleShowcaseStageState,
  type ShowcaseBackdropId,
  type ShowcaseBroadcastTheme,
  type ShowcaseOutputMode,
  type ShowcaseScriptMode,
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
import sbnBibleLogoImg from "../assets/images/sbn_bible_logo_1794760444933.jpg";

interface SbnLiveShowcaseSectionProps {
  locale: Locale;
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
  descEn: string;
  descMl: string;
  Icon: typeof Monitor;
}> = [
  {
    id: "audience",
    labelEn: "Audience",
    labelMl: "പ്രേക്ഷകർ",
    descEn: "16:9 Full Stage",
    descMl: "16:9 സ്ക്രീൻ",
    Icon: Monitor,
  },
  {
    id: "stage",
    labelEn: "Stage Monitor",
    labelMl: "സ്റ്റേജ് മോണിറ്റർ",
    descEn: "Speaker & Up Next",
    descMl: "അടുത്ത സ്ലൈഡ്",
    Icon: Tv,
  },
  {
    id: "broadcast",
    labelEn: "Broadcast / OBS",
    labelMl: "ലൈവ് സ്ട്രീം",
    descEn: "Lower-Third / Chroma",
    descMl: "ലോവർ തേർഡ്",
    Icon: Cast,
  },
  {
    id: "remote",
    labelEn: "Phone Remote",
    labelMl: "ഫോൺ റിമോട്ട്",
    descEn: "Walk-Around Control",
    descMl: "മൊബൈൽ നിയന്ത്രണം",
    Icon: Smartphone,
  },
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
  onOpenSbnLive,
}: SbnLiveShowcaseSectionProps) {
  const isMl = locale === "ml";
  const [outputMode, setOutputMode] = useState<ShowcaseOutputMode>("audience");
  const [slideIndex, setSlideIndex] = useState(0);
  const [backdropId, setBackdropId] = useState<ShowcaseBackdropId>("hall");
  const [stageState, setStageState] = useState<ShowcaseStageState>("live");
  const [scriptMode, setScriptMode] = useState<ShowcaseScriptMode>("both");
  const [textScale, setTextScale] = useState<ShowcaseTextScale>("md");
  const [broadcastTheme, setBroadcastTheme] = useState<ShowcaseBroadcastTheme>("lower-third");
  const [pinnedIds, setPinnedIds] = useState<string[]>(["john-3-16"]);
  const [autoPlay, setAutoPlay] = useState(false);

  const activeSlide = SHOWCASE_SLIDES[slideIndex] ?? SHOWCASE_SLIDES[0];
  const activeBackdrop = BACKDROPS.find((b) => b.id === backdropId) ?? BACKDROPS[0];
  const isCurrentPinned = pinnedIds.includes(activeSlide.id);
  const pinnedSlides = SHOWCASE_SLIDES.filter((slide) => pinnedIds.includes(slide.id));

  const displayRef = isMl ? activeSlide.referenceMl : activeSlide.referenceEn;
  const resolvedLines = resolveShowcaseLines(activeSlide, locale, scriptMode);
  const scaleClass = TEXT_SCALE_CLASSES[textScale];

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => {
        const next = stepShowcaseSlide(prev, 1);
        setBackdropId(SHOWCASE_SLIDES[next].defaultBackdrop);
        setStageState("live");
        return next;
      });
    }, 4500);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  function handleStepSlide(delta: number) {
    setAutoPlay(false);
    setStageState("live");
    setSlideIndex((prev) => {
      const next = stepShowcaseSlide(prev, delta);
      setBackdropId(SHOWCASE_SLIDES[next].defaultBackdrop);
      return next;
    });
  }

  function handleJumpToSlide(idx: number) {
    setAutoPlay(false);
    setStageState("live");
    setSlideIndex(idx);
    const slide = SHOWCASE_SLIDES[idx];
    if (slide) setBackdropId(slide.defaultBackdrop);
  }

  function handleSelectBackdrop(nextId: ShowcaseBackdropId) {
    setAutoPlay(false);
    setBackdropId(nextId);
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

  return (
    <section
      aria-label={isMl ? "SBN ലൈവ് പ്രൊജക്ഷൻ സ്റ്റുഡിയോ" : "SBN Live Studio"}
      className="mx-auto max-w-[1360px] scroll-mt-24 px-3 sm:px-5 lg:px-6 pb-5 sm:pb-8"
    >
      <motion.div
        data-testid="sbn-live-home-banner"
        onKeyDown={handleKeyDown}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.5, ease: ARCHIVE_EASE }}
        className="relative overflow-hidden rounded-[28px] border border-[#d4b47b]/30 bg-[#0b0907] text-[#f4efe6] shadow-[0_36px_80px_-28px_rgba(10,8,6,0.82)]"
      >
        {/* Layered Sanctuary Atmosphere: Architectural Photo + Grid + Volumetric Beams */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <img
            src={projectorHomeControlWallImg}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-24 explore-ken-burns"
          />
          <div className="sbn-stage-grid absolute inset-0 opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b0907]/92 via-[#0e0b08]/88 to-[#090705]/96" />
          <div
            className="sbn-beam-drift absolute -top-28 left-[14%] h-[135%] w-[44%]"
            style={{
              background:
                "radial-gradient(ellipse 58% 68% at 50% 8%, rgba(212,180,123,0.22) 0%, rgba(212,180,123,0.07) 45%, transparent 78%)",
            }}
          />
          <div
            className="sbn-spotlight-sweep absolute -top-24 right-[8%] h-[120%] w-[36%]"
            style={{
              background:
                "radial-gradient(ellipse 55% 65% at 50% 10%, rgba(235,198,130,0.14) 0%, rgba(212,180,123,0.04) 48%, transparent 76%)",
            }}
          />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4b47b]/65 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d4b47b]/30 to-transparent" />
        </div>

        <div className="relative z-10 p-5 sm:p-7 lg:p-9 space-y-6 lg:space-y-8">
          {/* BAND A — Centered Command Hero Header + Action Launch Dock */}
          <div className="flex flex-col items-center text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#d4b47b]">
              <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isMl ? "സഭാ പ്രൊജക്ഷൻ സ്റ്റുഡിയോ" : "SBN Live Projection Studio"}</span>
            </div>

            <h2
              className={`font-display font-bold tracking-[-0.025em] text-[#faf6ef] leading-[1.06] text-balance ${
                isMl ? "scripture-serif-ml text-3xl sm:text-4xl lg:text-5xl" : "text-3xl sm:text-4xl lg:text-[2.95rem]"
              }`}
            >
              {isMl
                ? "എല്ലാ സ്ക്രീനിലും തിരുവെഴുത്തും ആരാധനയും."
                : "Project Scripture & Worship on Every Screen."}
            </h2>

            <p className="text-sm sm:text-[15px] text-[#d4cbc0] leading-relaxed max-w-2xl">
              {isMl
                ? "പ്രേക്ഷകർ, സ്റ്റേജ് മോണിറ്റർ, OBS ലൈവ് സ്ട്രീം, ഫോൺ റിമോട്ട് എന്നിവ ഒരേ സമയം നിയന്ത്രിക്കാനുള്ള ആധുനിക മലയാളം-ഇംഗ്ലീഷ് പ്രൊജക്ഷൻ കൺസോൾ."
                : "Switch seamlessly between Audience Hall, Stage Monitor, OBS broadcast overlays, and Phone Remote with live bilingual lyrics, Core verse pinning, and instant safety controls."}
            </p>

            {/* Unboxed Tabular Spec Strip */}
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono-tabular text-[11px] text-[#c2b6a6]">
              <span className="whitespace-nowrap">
                {isMl ? "66 ബൈബിൾ പുസ്തകങ്ങൾ" : "66 Bible Books"}
              </span>
              <span aria-hidden="true" className="text-[#6d6255]">·</span>
              <span className="whitespace-nowrap">
                {isMl ? "4,936 ഗാനങ്ങൾ" : "4,936 Worship Songs"}
              </span>
              <span aria-hidden="true" className="text-[#6d6255]">·</span>
              <span className="whitespace-nowrap">
                {isMl ? "3 ഔട്ട്പുട്ട് സ്ക്രീനുകൾ" : "3 Synced Outputs"}
              </span>
              <span aria-hidden="true" className="text-[#6d6255]">·</span>
              <span className="whitespace-nowrap">
                {isMl ? "ഫോൺ റിമോട്ട്" : "Phone Remote"}
              </span>
            </div>

            {/* Action Launch Dock */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                data-testid="sbn-live-home-open-btn"
                onClick={() => onOpenSbnLive("cues")}
                className="sbn-btn-sheen inline-flex items-center gap-2.5 rounded-full bg-[#d4b47b] pl-5 pr-2 py-2 text-xs sm:text-sm font-bold text-[#14100b] shadow-[0_12px_32px_-10px_rgba(212,180,123,0.72)] hover:bg-[#e5c997] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4b47b]"
              >
                <span>{isMl ? "SBN ലൈവ് തുറക്കുക" : "Open SBN Live"}</span>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#14100b] text-[#d4b47b]">
                  <MonitorPlay className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </button>

              <button
                type="button"
                data-testid="sbn-live-home-bible-btn"
                onClick={() => onOpenSbnLive("bible")}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/14 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "ബൈബിൾ" : "Project Bible"}</span>
              </button>

              <button
                type="button"
                data-testid="sbn-live-home-songs-btn"
                onClick={() => onOpenSbnLive("songs")}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#f4efe6] hover:border-[#d4b47b]/75 hover:bg-[#d4b47b]/14 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Music className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "ഗാനങ്ങൾ" : "Project Songs"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMode("broadcast")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  outputMode === "broadcast"
                    ? "border-[#d4b47b] bg-[#d4b47b]/18 text-[#f2d7a4]"
                    : "border-white/15 bg-white/[0.04] text-[#e6dfd3] hover:border-[#d4b47b]/60"
                }`}
              >
                <Cast className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "OBS പ്രിവ്യൂ" : "OBS Preview"}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectMode("remote")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  outputMode === "remote"
                    ? "border-[#d4b47b] bg-[#d4b47b]/18 text-[#f2d7a4]"
                    : "border-white/15 bg-white/[0.04] text-[#e6dfd3] hover:border-[#d4b47b]/60"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? "റിമോട്ട്" : "Remote Demo"}</span>
              </button>
            </div>
          </div>

          {/* BAND B — Main Interactive Stage Console (8-Col Cinema Monitor + 4-Col Booth Rack) */}
          <div className="grid gap-4 lg:gap-5 lg:grid-cols-12 items-stretch min-w-0">
            {/* Left 8-Col Live Screen Viewport */}
            <div className="lg:col-span-8 min-w-0 w-full flex flex-col justify-between gap-3 rounded-2xl border border-[#d4b47b]/25 bg-[#090806]/96 p-3 sm:p-4 shadow-[0_28px_60px_-22px_rgba(0,0,0,0.88)]">
              {/* Top Console Bar: Mode Switch Tabs + Counter */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5 min-w-0">
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-1 w-full sm:w-auto min-w-0 max-w-full">
                  {OUTPUT_MODES.map(({ id, labelEn, labelMl, Icon }) => {
                    const active = outputMode === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSelectMode(id)}
                        className={`relative inline-flex items-center justify-center sm:justify-start gap-1.5 rounded-lg px-2.5 py-2 sm:py-1.5 text-[11px] font-semibold whitespace-nowrap min-w-0 cursor-pointer transition-colors ${
                          active ? "text-[#14100b]" : "text-zinc-400 hover:text-zinc-100 bg-white/[0.03] sm:bg-transparent"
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
                    {formatShowcaseCounter(slideIndex)}
                  </span>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span className="uppercase tracking-[0.14em] text-zinc-300">
                    {stageState === "live" ? "Live" : stageState}
                  </span>
                </div>
              </div>

              {/* 16:9 Live Preview Stage */}
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.12] bg-black">
                {/* Crossfading Stage Backdrop */}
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
                    initial={{ opacity: 0, scale: 1.04 }}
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
                    transition={{ duration: 0.35, ease: ARCHIVE_EASE }}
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

                {/* Framing Reticle Corners */}
                <div className="pointer-events-none absolute inset-3" aria-hidden="true">
                  <span className="absolute left-0 top-0 h-3.5 w-3.5 border-l border-t border-[#d4b47b]/45" />
                  <span className="absolute right-0 top-0 h-3.5 w-3.5 border-r border-t border-[#d4b47b]/45" />
                  <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-[#d4b47b]/45" />
                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-[#d4b47b]/45" />
                </div>

                {/* Auto-Play Progress Sweep Bar */}
                {autoPlay && stageState === "live" && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-white/10 overflow-hidden z-20">
                    <div
                      key={`prog-${slideIndex}`}
                      className="sbn-progress-fill h-full w-full bg-[#d4b47b]"
                    />
                  </div>
                )}

                {/* Live Stage Viewport Content by Output Mode */}
                <AnimatePresence initial={false}>
                  {stageState === "black" ? (
                    <motion.div
                      key="stage-black"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 flex items-center justify-center bg-black/95 text-xs font-mono-tabular uppercase tracking-[0.2em] text-zinc-500"
                    >
                      {isMl ? "ബ്ലാക്ക് സ്ക്രീൻ സജീവം" : "Black Screen Active"}
                    </motion.div>
                  ) : stageState === "logo" ? (
                    <motion.div
                      key="stage-logo"
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.3, ease: ARCHIVE_EASE }}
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
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex flex-col justify-between p-4 sm:p-7 lg:p-9"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px]">
                        <span className="font-mono-tabular text-[#d4b47b]/90 font-semibold tracking-wider uppercase">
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
                            <span>{isMl ? "കോർ" : "Core Subject"}</span>
                          </span>
                        )}
                      </div>

                      {stageState === "clear" ? (
                        <div className="text-center text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-zinc-400/75">
                          {isMl ? "വാക്കുകൾ മറച്ചു" : "Text Cleared · Backdrop Live"}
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
                      transition={{ duration: 0.28, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex flex-col justify-between bg-[#070709]/92 p-5 sm:p-7"
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.1] pb-2 text-[11px] font-mono-tabular">
                        <span className="text-[#d4b47b] font-semibold">
                          STAGE MONITOR · {displayRef}
                        </span>
                        <span className="text-emerald-300 font-semibold tabular-nums">
                          10:42 AM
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
                            : `Stage Whisper: ${activeSlide.whisperEn}`}
                        </p>
                      </div>

                      <div className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-[11px]">
                        <span className="font-mono-tabular uppercase tracking-[0.14em] text-zinc-400 mr-2">
                          {isMl ? "അടുത്തത്:" : "Up Next:"}
                        </span>
                        <span className="text-zinc-200 line-clamp-1">
                          {isMl ? activeSlide.upNextMl : activeSlide.upNextEn}
                        </span>
                      </div>
                    </motion.div>
                  ) : outputMode === "broadcast" ? (
                    <motion.div
                      key={`obs-${activeSlide.id}-${broadcastTheme}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.28 }}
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
                      transition={{ duration: 0.28, ease: ARCHIVE_EASE }}
                      className="absolute inset-0 flex items-center justify-center p-4"
                    >
                      <div className="w-[220px] sm:w-[250px] rounded-[24px] border border-[#d4b47b]/55 bg-[#0e0d0b]/96 p-3.5 shadow-[0_28px_56px_-10px_rgba(0,0,0,0.92)] space-y-2.5">
                        <div className="flex items-center justify-between text-[10px] font-mono-tabular text-zinc-400">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#d4b47b]">
                            <Wifi className="h-3 w-3" aria-hidden="true" />
                            SBN Remote
                          </span>
                          <span className="tabular-nums">{formatShowcaseCounter(slideIndex)}</span>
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
                        <div className="grid grid-cols-3 gap-1 text-[9px] font-semibold">
                          <button
                            type="button"
                            onClick={() => setStageState((s) => toggleShowcaseStageState(s, "black"))}
                            className="rounded-md border border-white/10 bg-black/60 py-1 text-zinc-300 hover:border-rose-400/50 cursor-pointer"
                          >
                            Black
                          </button>
                          <button
                            type="button"
                            onClick={() => setStageState((s) => toggleShowcaseStageState(s, "clear"))}
                            className="rounded-md border border-white/10 bg-black/60 py-1 text-zinc-300 hover:border-[#d4b47b]/50 cursor-pointer"
                          >
                            Clear
                          </button>
                          <button
                            type="button"
                            onClick={() => setStageState((s) => toggleShowcaseStageState(s, "logo"))}
                            className="rounded-md border border-white/10 bg-black/60 py-1 text-zinc-300 hover:border-[#d4b47b]/50 cursor-pointer"
                          >
                            Logo
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Interactive Transport, Language & Text Scale Controls Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                </div>

                {/* Live Script Switcher + Text Scale / Broadcast Theme */}
                <div className="flex flex-wrap items-center gap-1.5">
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
            </div>

            {/* Right 4-Col Interactive Booth Control Rack */}
            <div className="lg:col-span-4 min-w-0 flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.1] bg-[#100d0a]/94 p-4 sm:p-5">
              {/* 1. Safety & Live Cue Switches */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#d4b47b]">
                  <span className="inline-flex items-center gap-1.5 uppercase tracking-[0.14em]">
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    {isMl ? "സ്റ്റേജ് നിയന്ത്രണം" : "Booth Safety"}
                  </span>
                  <span className="font-mono-tabular text-zinc-400">
                    {activeBackdrop.labelEn}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={stageState === "black"}
                    onClick={() => setStageState((s) => toggleShowcaseStageState(s, "black"))}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      stageState === "black"
                        ? "border-rose-400/75 bg-rose-500/20 text-rose-200"
                        : "border-white/[0.1] bg-white/[0.03] text-zinc-200 hover:border-white/25"
                    }`}
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Black</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={stageState === "clear"}
                    onClick={() => setStageState((s) => toggleShowcaseStageState(s, "clear"))}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      stageState === "clear"
                        ? "border-[#d4b47b] bg-[#d4b47b]/20 text-[#f2d7a4]"
                        : "border-white/[0.1] bg-white/[0.03] text-zinc-200 hover:border-white/25"
                    }`}
                  >
                    <Type className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={stageState === "logo"}
                    onClick={() => setStageState((s) => toggleShowcaseStageState(s, "logo"))}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      stageState === "logo"
                        ? "border-[#d4b47b] bg-[#d4b47b]/20 text-[#f2d7a4]"
                        : "border-white/[0.1] bg-white/[0.03] text-zinc-200 hover:border-white/25"
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Logo</span>
                  </button>
                  <button
                    type="button"
                    data-testid="sbn-showcase-pin-btn"
                    aria-pressed={isCurrentPinned}
                    onClick={() => setPinnedIds((prev) => toggleShowcasePin(prev, activeSlide.id))}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      isCurrentPinned
                        ? "border-[#d4b47b] bg-[#d4b47b]/20 text-[#f2d7a4]"
                        : "border-white/[0.1] bg-white/[0.03] text-zinc-200 hover:border-[#d4b47b]/60"
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <span>{isCurrentPinned ? (isMl ? "പിൻ ചെയ്തു" : "Pinned") : isMl ? "പിൻ" : "Pin Core"}</span>
                  </button>
                </div>
              </div>

              {/* 2. Quick Slide Deck Selector + Core Pinned Return */}
              <div className="space-y-2 border-t border-white/[0.08] pt-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  {isMl ? "ഡെമോ സ്ലൈഡുകൾ" : "Quick Cues"}
                  {pinnedSlides.length > 0 && (
                    <span className="ml-2 text-[#d4b47b] font-mono-tabular">
                      ({pinnedSlides.length} core)
                    </span>
                  )}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SHOWCASE_SLIDES.map((slide, idx) => {
                    const active = idx === slideIndex;
                    const pinned = pinnedIds.includes(slide.id);
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => handleJumpToSlide(idx)}
                        className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium cursor-pointer transition-colors min-w-0 ${
                          active
                            ? "border-[#d4b47b]/80 bg-[#d4b47b]/16 text-[#faf6ef]"
                            : "border-white/[0.08] bg-white/[0.025] text-zinc-300 hover:border-[#d4b47b]/40"
                        }`}
                      >
                        <span className="truncate">
                          {isMl ? slide.referenceMl : slide.referenceEn}
                        </span>
                        {pinned && (
                          <Pin className="h-3 w-3 shrink-0 text-[#d4b47b]" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Scenic Backdrop Gallery (4×2 Thumbnail Grid) */}
              <div className="space-y-2 border-t border-white/[0.08] pt-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                  {isMl ? "പശ്ചാത്തല ദൃശ്യങ്ങൾ" : "Stage Backdrops"}
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {BACKDROPS.map((bp) => {
                    const active = backdropId === bp.id;
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        data-testid={`sbn-showcase-backdrop-${bp.id}`}
                        onClick={() => handleSelectBackdrop(bp.id)}
                        title={isMl ? bp.labelMl : bp.labelEn}
                        aria-label={isMl ? bp.labelMl : bp.labelEn}
                        className={`relative aspect-video overflow-hidden rounded-md border transition-all duration-200 cursor-pointer ${
                          active
                            ? "border-[#d4b47b] ring-1 ring-[#d4b47b]/60 scale-[1.03]"
                            : "border-white/15 opacity-72 hover:opacity-100 hover:border-white/40"
                        }`}
                      >
                        <img
                          src={bp.src}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Direct Studio Launch Footer */}
              <button
                type="button"
                onClick={() => onOpenSbnLive("cues")}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#d4b47b]/45 bg-[#d4b47b]/12 px-4 py-2.5 text-xs font-bold text-[#f2d7a4] hover:bg-[#d4b47b] hover:text-[#14100b] cursor-pointer transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isMl ? "പൂർണ്ണ പ്രൊജക്ടർ സ്റ്റുഡിയോ" : "Enter Full Projector Studio"}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive SVG Signal Flow Diagram Strip (Click any node to switch live preview!) */}
          <div className="rounded-2xl border border-white/[0.1] bg-[#0e0b08]/90 px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="shrink-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d4b47b]">
                  {isMl ? "തത്സമയ 3-സ്ക്രീൻ സിങ്ക്" : "Live Multi-Screen Flow"}
                </p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {isMl
                    ? "ഏത് സ്ക്രീനിലും ക്ലിക്ക് ചെയ്ത് പ്രിവ്യൂ കാണുക"
                    : "Click any output screen below to preview its live feed"}
                </p>
              </div>

              {/* Animated SVG Signal Hub Connector + Clickable Nodes */}
              <div className="flex-1 grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center sm:justify-end gap-2 sm:gap-2.5 min-w-0">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 110 24"
                  className="hidden lg:block h-6 w-20 shrink-0 text-[#d4b47b]/65"
                >
                  <line
                    x1="2"
                    y1="12"
                    x2="96"
                    y2="12"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="sbn-signal-flow"
                  />
                  <polygon points="94,7 106,12 94,17" fill="currentColor" />
                </svg>

                {OUTPUT_MODES.map(({ id, labelEn, labelMl, descEn, descMl, Icon }) => {
                  const active = outputMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`sbn-showcase-mode-${id}`}
                      onClick={() => handleSelectMode(id)}
                      className={`group/node inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all duration-200 cursor-pointer min-w-0 ${
                        active
                          ? "border-[#d4b47b]/85 bg-[#d4b47b]/16 text-[#faf6ef]"
                          : "border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:border-[#d4b47b]/50 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          active
                            ? "bg-[#d4b47b] text-[#14100b]"
                            : "bg-white/[0.07] text-[#d4b47b]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate leading-tight">
                          {isMl ? labelMl : labelEn}
                        </p>
                        <p className="hidden xl:block text-[10px] text-zinc-400 truncate">
                          {isMl ? descMl : descEn}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BAND C — Asymmetric Photo Feature Bento Grid */}
          <div className="grid gap-3.5 md:grid-cols-12 border-t border-white/[0.08] pt-6">
            {/* Wide Card 1: Sanctuary Control Wall */}
            <button
              type="button"
              onClick={() => onOpenSbnLive("cues")}
              className="explore-card-sheen group/card relative md:col-span-6 h-44 sm:h-48 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#14110e] text-left cursor-pointer transition-colors hover:border-[#d4b47b]/60"
            >
              <img
                src={projectorHomeControlWallImg}
                alt="Contemporary dark-timber sanctuary hall with widescreen golden stage projection"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-62 transition-transform duration-700 ease-out group-hover/card:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/48 to-black/18"
              />
              <div className="relative z-10 h-full flex flex-col justify-between p-5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4b47b]/30 bg-[#1a150f]/90 text-[#e5c997]">
                  <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#faf6ef]">
                      {isMl ? "ലൈവ് ആരാധന ബൂത്ത്" : "Built for Live Sanctuary Booths"}
                    </h3>
                    <p className="text-xs text-[#d4cbc0] mt-0.5">
                      {isMl
                        ? "അടിയന്തിര ബ്ലാക്ക്/ക്ലിയർ, ടൈമർ, അലർട്ട് ബാനറുകൾ, അൺഡൂ"
                        : "Instant Black/Clear safety, speaker timers, alerts, and 3-screen sync"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#d4b47b] transition-transform group-hover/card:translate-x-1" aria-hidden="true" />
                </div>
              </div>
            </button>

            {/* Card 2: Broadcast & OBS Desk */}
            <button
              type="button"
              onClick={() => handleSelectMode("broadcast")}
              className="explore-card-sheen group/card relative md:col-span-3 h-44 sm:h-48 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#14110e] text-left cursor-pointer transition-colors hover:border-[#d4b47b]/60"
            >
              <img
                src={projectorHomeBroadcastDeskImg}
                alt="Dual-monitor worship broadcast switcher console desk in warm studio lighting"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-64 transition-transform duration-700 ease-out group-hover/card:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/48 to-black/18"
              />
              <div className="relative z-10 h-full flex flex-col justify-between p-4 sm:p-5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4b47b]/30 bg-[#1a150f]/90 text-[#e5c997]">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#faf6ef]">
                      {isMl ? "OBS ലൈവ് സ്ട്രീം" : "OBS & Livestream Ready"}
                    </h3>
                    <p className="text-[11px] text-[#d4cbc0] mt-0.5">
                      {isMl ? "ലോവർ തേർഡ് & ക്രോമ ഗ്രീൻ" : "Lower-third & chroma key feeds"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#d4b47b] transition-transform group-hover/card:translate-x-1" aria-hidden="true" />
                </div>
              </div>
            </button>

            {/* Card 3: Core & Recent Verses */}
            <button
              type="button"
              onClick={() => onOpenSbnLive("bible")}
              className="explore-card-sheen group/card relative md:col-span-3 h-44 sm:h-48 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#14110e] text-left cursor-pointer transition-colors hover:border-[#d4b47b]/60"
            >
              <img
                src={projectorHomeStageHorizonImg}
                alt="Golden dawn horizon over calm dark layered hills"
                referrerPolicy="no-referrer"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-72 transition-transform duration-700 ease-out group-hover/card:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/44 to-black/18"
              />
              <div className="relative z-10 h-full flex flex-col justify-between p-4 sm:p-5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#d4b47b]/30 bg-[#1a150f]/90 text-[#e5c997]">
                  <History className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#faf6ef]">
                      {isMl ? "സമീപ വാക്യങ്ങൾ" : "Core & Recent Verses"}
                    </h3>
                    <p className="text-[11px] text-[#d4cbc0] mt-0.5">
                      {isMl ? "പ്രധാന വാക്യങ്ങൾ പിൻ ചെയ്യാം" : "Pin anchor verses for 1-tap return"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#d4b47b] transition-transform group-hover/card:translate-x-1" aria-hidden="true" />
                </div>
              </div>
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
