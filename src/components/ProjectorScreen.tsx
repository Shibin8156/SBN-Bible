import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import oliveSanctuaryImg from "../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import galileeDawnImg from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import sbnCrestImg from "../assets/images/sbn_bible_logo_1794760444933.jpg";
import {
  DEFAULT_PROJECTOR_STATE,
  clampSlideIndex,
  getSlideCountFromState,
  readStoredProjectorState,
  subscribeProjectorState,
  type ProjectorBackdropId,
  type ProjectorState,
  type ProjectorTextScale,
} from "../lib/projector-sync";

interface ProjectorScreenProps {
  state?: ProjectorState;
  standalone?: boolean;
  embedded?: boolean;
}

export const PROJECTOR_BACKDROPS: {
  id: ProjectorBackdropId;
  labelEn: string;
  labelMl: string;
  swatchClass: string;
}[] = [
  {
    id: "obsidian",
    labelEn: "Obsidian Dark",
    labelMl: "കറുപ്പ് (Obsidian)",
    swatchClass: "bg-[#090909] border-white/25",
  },
  {
    id: "espresso",
    labelEn: "Sanctuary Espresso",
    labelMl: "സങ്കേത ബ്രൗൺ",
    swatchClass: "bg-[#1a130d] border-[#c7a46b]/45",
  },
  {
    id: "sanctuary-blue",
    labelEn: "Midnight Blue",
    labelMl: "നീല (Midnight)",
    swatchClass: "bg-[#0b1b2e] border-[#85b2d9]/45",
  },
  {
    id: "olive-sanctuary",
    labelEn: "Olive Sanctuary",
    labelMl: "ഒലിവ് സങ്കേതം",
    swatchClass: "bg-[#262319] border-[#c7a46b]/45",
  },
  {
    id: "galilee-dawn",
    labelEn: "Galilee Dawn",
    labelMl: "ഗലീല പ്രഭാതം",
    swatchClass: "bg-[#132433] border-[#9ec5eb]/45",
  },
  {
    id: "light-paper",
    labelEn: "Daylight Hall",
    labelMl: "പകൽ വെളിച്ചം",
    swatchClass: "bg-[#faf6ee] border-[#1b1815]/30",
  },
];

function getPrimaryTextClasses(
  scale: ProjectorTextScale,
  embedded: boolean,
  dualActive: boolean
): string {
  if (embedded) {
    switch (scale) {
      case "sm":
        return "text-[11px] sm:text-xs leading-snug";
      case "md":
        return "text-xs sm:text-sm leading-snug";
      case "xl":
        return "text-sm sm:text-lg leading-tight";
      case "lg":
      default:
        return "text-xs sm:text-base leading-snug";
    }
  }

  if (dualActive) {
    switch (scale) {
      case "sm":
        return "text-[clamp(1.2rem,2.4vw,2rem)] leading-snug";
      case "md":
        return "text-[clamp(1.35rem,2.8vw,2.35rem)] leading-snug";
      case "xl":
        return "text-[clamp(1.75rem,3.8vw,3.15rem)] leading-tight";
      case "lg":
      default:
        return "text-[clamp(1.5rem,3.3vw,2.75rem)] leading-snug";
    }
  }

  switch (scale) {
    case "sm":
      return "text-[clamp(1.5rem,3vw,2.4rem)] leading-snug";
    case "md":
      return "text-[clamp(1.75rem,3.5vw,2.9rem)] leading-snug";
    case "xl":
      return "text-[clamp(2.25rem,4.8vw,4rem)] leading-tight";
    case "lg":
    default:
      return "text-[clamp(2rem,4vw,3.35rem)] leading-snug";
  }
}

function getSecondaryTextClasses(scale: ProjectorTextScale, embedded: boolean): string {
  if (embedded) {
    switch (scale) {
      case "sm":
        return "text-[9px] sm:text-[11px] leading-snug";
      case "md":
        return "text-[10px] sm:text-xs leading-snug";
      case "xl":
        return "text-xs sm:text-sm leading-snug";
      case "lg":
      default:
        return "text-[11px] sm:text-xs leading-snug";
    }
  }

  switch (scale) {
    case "sm":
      return "text-[clamp(0.95rem,1.6vw,1.35rem)] leading-snug";
    case "md":
      return "text-[clamp(1.05rem,1.9vw,1.55rem)] leading-snug";
    case "xl":
      return "text-[clamp(1.25rem,2.6vw,2.15rem)] leading-snug";
    case "lg":
    default:
      return "text-[clamp(1.15rem,2.2vw,1.8rem)] leading-snug";
  }
}

export function ProjectorScreen({
  state,
  standalone = false,
  embedded = false,
}: ProjectorScreenProps) {
  const [liveState, setLiveState] = useState<ProjectorState>(() =>
    standalone ? readStoredProjectorState() : state ?? DEFAULT_PROJECTOR_STATE
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!standalone) return;
    setLiveState(readStoredProjectorState());
    return subscribeProjectorState((next) => {
      setLiveState(next);
    });
  }, [standalone]);

  useEffect(() => {
    if (!standalone) return;
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        } else {
          document.documentElement.requestFullscreen?.().catch(() => {});
        }
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [standalone]);

  const active = standalone ? liveState : state ?? liveState;
  const totalSlides = getSlideCountFromState(active);
  const safeIndex = clampSlideIndex(active.slideIndex, totalSlides);
  const primaryText = active.slides[safeIndex]?.trim() || "";
  const secondaryText = active.slidesSecondary[safeIndex]?.trim() || "";
  const hasSecondary = active.slidesSecondary.some((line) => line.trim().length > 0);

  const showPrimary =
    active.scriptMode === "both" || active.scriptMode === "primary" || !hasSecondary;
  const showSecondary =
    hasSecondary && (active.scriptMode === "both" || active.scriptMode === "secondary");

  const isLightPaper = active.backdrop === "light-paper";

  let backgroundClass = "bg-[#080808] text-[#faf7f2]";
  let accentTextClass = "text-[#e5c384]";
  let subtleTextClass = "text-white/55";
  let backdropImage: string | null = null;
  let scrimClass = "bg-black/68";

  if (active.backdrop === "espresso") {
    backgroundClass =
      "bg-[radial-gradient(circle_at_50%_20%,#261b12_0%,#120d08_65%,#080604_100%)] text-[#faf7f2]";
    accentTextClass = "text-[#e5c384]";
    subtleTextClass = "text-[#e7dccb]/60";
  } else if (active.backdrop === "sanctuary-blue") {
    backgroundClass =
      "bg-[radial-gradient(circle_at_50%_18%,#122842_0%,#091524_65%,#050b14_100%)] text-[#f5f9fd]";
    accentTextClass = "text-[#9ec5eb]";
    subtleTextClass = "text-[#cfe0f0]/60";
  } else if (active.backdrop === "olive-sanctuary") {
    backgroundClass = "bg-[#110f0b] text-[#faf7f2]";
    accentTextClass = "text-[#edd097]";
    subtleTextClass = "text-[#f2e8d5]/70";
    backdropImage = oliveSanctuaryImg;
    scrimClass = "bg-black/68 backdrop-blur-[1px]";
  } else if (active.backdrop === "galilee-dawn") {
    backgroundClass = "bg-[#0a131d] text-[#f7fafd]";
    accentTextClass = "text-[#b6d7f5]";
    subtleTextClass = "text-[#dce9f5]/70";
    backdropImage = galileeDawnImg;
    scrimClass = "bg-[#07101a]/68 backdrop-blur-[1px]";
  } else if (active.backdrop === "light-paper") {
    backgroundClass = "bg-[#faf6ee] text-[#1b1815]";
    accentTextClass = "text-[#7d5721]";
    subtleTextClass = "text-[#574f46]/80";
  }

  function handleToggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  // Blackout Mode: completely blank black canvas
  if (active.mode === "black") {
    return (
      <div
        data-testid={standalone ? "projector-standalone-screen" : "projector-monitor-screen"}
        data-projector-mode="black"
        className={`relative w-full overflow-hidden bg-black ${
          standalone ? "h-dvh" : "h-full"
        }`}
      >
        {standalone && (
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="opacity-0 hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{isFullscreen ? "Exit Fullscreen" : "Fullscreen (F)"}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid={standalone ? "projector-standalone-screen" : "projector-monitor-screen"}
      data-projector-mode={active.mode}
      className={`group relative w-full flex flex-col justify-between overflow-hidden select-none ${
        standalone ? "h-dvh px-8 py-6 sm:px-14 sm:py-9" : embedded ? "h-full px-4 py-3" : "h-full px-8 py-6 sm:px-14 sm:py-9"
      } ${backgroundClass}`}
    >
      {/* Optional Scenic Backdrop + High-Contrast Scrim */}
      {backdropImage && (
        <>
          <img
            src={backdropImage}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${scrimClass}`} />
        </>
      )}

      {/* Subtle Edge Framing */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isLightPaper
            ? "shadow-[inset_0_0_90px_rgba(125,87,33,0.08)]"
            : "shadow-[inset_0_0_120px_rgba(0,0,0,0.45)]"
        }`}
      />

      {/* Mode: Clear Background only */}
      {active.mode === "clear" ? (
        <div className="relative z-10 flex-1" />
      ) : active.mode === "logo" ? (
        /* Mode: Church Welcome / Logo Screen */
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center gap-3 px-4">
          <img
            src={sbnCrestImg}
            alt=""
            className={`${
              embedded ? "h-10 w-10" : "h-20 w-20 sm:h-24 sm:w-24"
            } rounded-full object-cover border ${
              isLightPaper ? "border-[#9a743b]/40" : "border-[#d4b47b]/45"
            } shadow-lg`}
          />
          <div className="h-px w-16 bg-current opacity-25" aria-hidden="true" />
          <p
            className={`font-display font-bold tracking-wide text-balance ${
              embedded ? "text-base sm:text-xl" : "text-3xl sm:text-5xl lg:text-6xl"
            }`}
          >
            {active.churchHeader?.trim() || "SBN BIBLE · Church Worship"}
          </p>
          <p
            className={`uppercase tracking-[0.22em] font-semibold ${accentTextClass} ${
              embedded ? "text-[10px]" : "text-xs sm:text-sm"
            }`}
          >
            Worship Lyrics Projection
          </p>
        </div>
      ) : (
        /* Mode: Live Lyrics Output */
        <>
          <div className="relative z-10 flex-1 min-h-0 flex overflow-y-auto py-3">
            {totalSlides === 0 ? (
              <div className="m-auto text-center space-y-2 max-w-2xl px-4">
                <p
                  className={`font-display font-bold ${
                    embedded ? "text-sm sm:text-base" : "text-2xl sm:text-4xl"
                  }`}
                >
                  {active.churchHeader?.trim() || "SBN Worship Projector"}
                </p>
                <p className={`${subtleTextClass} ${embedded ? "text-[11px]" : "text-sm sm:text-base"}`}>
                  Select any song in the Songs &amp; Projector Console to display lyrics live here.
                </p>
              </div>
            ) : (
              <div className="w-full max-w-5xl m-auto text-center space-y-3 sm:space-y-4 px-2">
                {showPrimary && primaryText && (
                  <p
                    className={`whitespace-pre-line font-semibold tracking-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] scripture-serif-ml ${getPrimaryTextClasses(
                      active.textScale,
                      embedded,
                      Boolean(showSecondary && secondaryText)
                    )}`}
                  >
                    {primaryText}
                  </p>
                )}
                {showSecondary && secondaryText && (
                  <p
                    className={`whitespace-pre-line font-medium tracking-normal drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)] ${accentTextClass} ${getSecondaryTextClasses(
                      active.textScale,
                      embedded
                    )}`}
                  >
                    {secondaryText}
                  </p>
                )}
              </div>
            )}
          </div>

          {active.showSlideCounter && totalSlides > 0 && (
            <div
              className={`relative z-10 shrink-0 flex items-center justify-between gap-4 pt-2 border-t ${
                isLightPaper ? "border-[#1b1815]/10" : "border-white/10"
              } ${subtleTextClass} ${
                embedded ? "text-[10px]" : "text-xs sm:text-sm"
              }`}
            >
              <span className="truncate font-medium">
                {active.songNativeTitle && active.songNativeTitle !== active.songTitle
                  ? `${active.songNativeTitle} · ${active.songTitle}`
                  : active.songTitle}
              </span>
              <span className="font-mono-tabular tabular-nums shrink-0 font-semibold">
                {String(safeIndex + 1).padStart(2, "0")} / {String(totalSlides).padStart(2, "0")}
              </span>
            </div>
          )}
        </>
      )}

      {/* Standalone Fullscreen Control (only visible on hover/focus so projector remains clean) */}
      {standalone && (
        <button
          type="button"
          onClick={handleToggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm cursor-pointer"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isFullscreen ? "Exit Fullscreen" : "Fullscreen (F)"}</span>
        </button>
      )}
    </div>
  );
}
