import { useEffect, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import crossSanctuaryImg from "../assets/images/projector_cross_light_1796440009727.jpg";
import starryGalileeImg from "../assets/images/projector_night_sky_1796440009311.jpg";
import oliveSanctuaryImg from "../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import galileeDawnImg from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import jerusalemLightImg from "../assets/images/verse_wallpaper_jerusalem_light_1794923876350.jpg";
import shepherdValleyImg from "../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import sinaiHorizonImg from "../assets/images/place_sinai_wilderness_1794761051278.jpg";
import sanctuaryPavilionImg from "../assets/images/hero_sanctuary_pavilion_1795017538054.jpg";
import {
  CHURCH_LOGO_URL,
  CHURCH_NAME_DISPLAY,
  DEFAULT_PROJECTOR_STATE,
  clampSlideIndex,
  getProjectorFooterTitle,
  getSlideCountFromState,
  readStoredProjectorState,
  stripProjectorStanzaNumbers,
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
  image?: string;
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
    id: "light-paper",
    labelEn: "Daylight Hall",
    labelMl: "പകൽ വെളിച്ചം",
    swatchClass: "bg-[#faf6ee] border-[#1b1815]/30",
  },
  {
    id: "cross-sanctuary",
    labelEn: "Sanctuary Cross Rays",
    labelMl: "ക്രൂശും പ്രകാശവും",
    swatchClass: "bg-[#1c140d] border-[#d4b47b]/45",
    image: crossSanctuaryImg,
  },
  {
    id: "starry-galilee",
    labelEn: "Starry Night Sky",
    labelMl: "നക്ഷത്ര ആകാശം",
    swatchClass: "bg-[#0a1626] border-[#9ec5eb]/45",
    image: starryGalileeImg,
  },
  {
    id: "olive-sanctuary",
    labelEn: "Olive Sanctuary",
    labelMl: "ഒലിവ് സങ്കേതം",
    swatchClass: "bg-[#262319] border-[#c7a46b]/45",
    image: oliveSanctuaryImg,
  },
  {
    id: "galilee-dawn",
    labelEn: "Galilee Dawn",
    labelMl: "ഗലീല പ്രഭാതം",
    swatchClass: "bg-[#132433] border-[#9ec5eb]/45",
    image: galileeDawnImg,
  },
  {
    id: "jerusalem-light",
    labelEn: "Jerusalem Morning",
    labelMl: "യെരൂശലേം പ്രഭാതം",
    swatchClass: "bg-[#241b12] border-[#e2c287]/45",
    image: jerusalemLightImg,
  },
  {
    id: "shepherd-valley",
    labelEn: "Green Pastures",
    labelMl: "പച്ചപ്പുൽമേട്",
    swatchClass: "bg-[#152417] border-[#9ed4a3]/45",
    image: shepherdValleyImg,
  },
  {
    id: "sinai-horizon",
    labelEn: "Sinai Sunrise",
    labelMl: "സീനായ് ഉദയം",
    swatchClass: "bg-[#2b1a10] border-[#e5b384]/45",
    image: sinaiHorizonImg,
  },
  {
    id: "sanctuary-pavilion",
    labelEn: "Golden Sanctuary",
    labelMl: "സുവർണ്ണ സങ്കേതം",
    swatchClass: "bg-[#241d15] border-[#d4b47b]/45",
    image: sanctuaryPavilionImg,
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
        return "text-[9px] sm:text-[11px] leading-[1.35]";
      case "md":
        return "text-[10px] sm:text-xs leading-[1.35]";
      case "xl":
        return "text-xs sm:text-[15px] leading-[1.3]";
      case "lg":
      default:
        return "text-[11px] sm:text-[13px] leading-[1.34]";
    }
  }

  if (dualActive) {
    switch (scale) {
      case "sm":
        return "text-[clamp(1.15rem,2.3vw,1.9rem)] leading-[1.54]";
      case "md":
        return "text-[clamp(1.3rem,2.7vw,2.25rem)] leading-[1.52]";
      case "xl":
        return "text-[clamp(1.65rem,3.6vw,3rem)] leading-[1.42]";
      case "lg":
      default:
        return "text-[clamp(1.45rem,3.1vw,2.6rem)] leading-[1.5]";
    }
  }

  switch (scale) {
    case "sm":
      return "text-[clamp(1.45rem,2.9vw,2.35rem)] leading-[1.6]";
    case "md":
      return "text-[clamp(1.7rem,3.4vw,2.85rem)] leading-[1.58]";
    case "xl":
      return "text-[clamp(2.2rem,4.6vw,3.85rem)] leading-[1.48]";
    case "lg":
    default:
      return "text-[clamp(1.9rem,3.8vw,3.2rem)] leading-[1.55]";
  }
}

function getSecondaryTextClasses(scale: ProjectorTextScale, embedded: boolean): string {
  if (embedded) {
    switch (scale) {
      case "sm":
        return "text-[8px] sm:text-[9px] leading-[1.32]";
      case "md":
        return "text-[9px] sm:text-[10px] leading-[1.32]";
      case "xl":
        return "text-[10px] sm:text-xs leading-[1.3]";
      case "lg":
      default:
        return "text-[9px] sm:text-[11px] leading-[1.32]";
    }
  }

  switch (scale) {
    case "sm":
      return "text-[clamp(0.9rem,1.55vw,1.3rem)] leading-[1.5]";
    case "md":
      return "text-[clamp(1rem,1.85vw,1.5rem)] leading-[1.48]";
    case "xl":
      return "text-[clamp(1.2rem,2.5vw,2.05rem)] leading-[1.42]";
    case "lg":
    default:
      return "text-[clamp(1.1rem,2.1vw,1.72rem)] leading-[1.46]";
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
  const primaryText = stripProjectorStanzaNumbers(active.slides[safeIndex]?.trim() || "");
  const secondaryText = stripProjectorStanzaNumbers(active.slidesSecondary[safeIndex]?.trim() || "");
  const hasSecondary = active.slidesSecondary.some((line) => line.trim().length > 0);

  const showPrimary =
    active.scriptMode === "both" || active.scriptMode === "primary" || !hasSecondary;
  const showSecondary =
    hasSecondary && (active.scriptMode === "both" || active.scriptMode === "secondary");

  const isLightPaper = active.backdrop === "light-paper";
  const matchedBackdrop = PROJECTOR_BACKDROPS.find((b) => b.id === active.backdrop);

  let backgroundClass = "bg-[#080808] text-[#faf7f2]";
  let accentTextClass = "text-[#e5c384]";
  let subtleTextClass = "text-white/65";
  let scrimClass = "bg-black/68";

  if (active.backdrop === "espresso") {
    backgroundClass =
      "bg-[radial-gradient(circle_at_50%_20%,#261b12_0%,#120d08_65%,#080604_100%)] text-[#faf7f2]";
    accentTextClass = "text-[#e5c384]";
    subtleTextClass = "text-[#e7dccb]/70";
  } else if (active.backdrop === "sanctuary-blue") {
    backgroundClass =
      "bg-[radial-gradient(circle_at_50%_18%,#122842_0%,#091524_65%,#050b14_100%)] text-[#f5f9fd]";
    accentTextClass = "text-[#9ec5eb]";
    subtleTextClass = "text-[#cfe0f0]/70";
  } else if (active.backdrop === "light-paper") {
    backgroundClass = "bg-[#faf6ee] text-[#1b1815]";
    accentTextClass = "text-[#7d5721]";
    subtleTextClass = "text-[#574f46]/85";
  } else if (active.backdrop === "starry-galilee" || active.backdrop === "galilee-dawn") {
    backgroundClass = "bg-[#0a131d] text-[#f7fafd]";
    accentTextClass = "text-[#b6d7f5]";
    subtleTextClass = "text-[#dce9f5]/75";
    scrimClass = "bg-[#07101a]/64 backdrop-blur-[1px]";
  } else if (matchedBackdrop?.image) {
    backgroundClass = "bg-[#110f0b] text-[#faf7f2]";
    accentTextClass = "text-[#edd097]";
    subtleTextClass = "text-[#f2e8d5]/75";
    scrimClass = "bg-black/66 backdrop-blur-[1px]";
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

  const backdropImage = matchedBackdrop?.image || null;

  return (
    <div
      data-testid={standalone ? "projector-standalone-screen" : "projector-monitor-screen"}
      data-projector-mode={active.mode}
      className={`group relative w-full flex flex-col justify-between overflow-hidden select-none ${
        standalone
          ? "h-dvh px-8 py-5 sm:px-14 sm:py-7"
          : embedded
            ? "h-full px-3.5 py-2"
            : "h-full px-8 py-5 sm:px-14 sm:py-7"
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

      {/* Top-Center Persistent Church Logo */}
      <div className="relative z-10 shrink-0 flex justify-center">
        <div
          className={`inline-flex items-center justify-center rounded-xl bg-[#faf7f2]/95 shadow-md ${
            isLightPaper
              ? "border border-[#1b1815]/12"
              : "border border-white/25"
          } ${embedded ? "p-0.5 rounded-md" : "p-1"}`}
        >
          <img
            src={CHURCH_LOGO_URL}
            alt={CHURCH_NAME_DISPLAY}
            data-testid="projector-church-logo"
            className={`${
              embedded ? "h-6 sm:h-7 w-auto" : "h-12 sm:h-14 lg:h-16 w-auto"
            } rounded-lg object-contain`}
          />
        </div>
      </div>

      {/* Main Content Area by Mode */}
      {active.mode === "clear" ? (
        <div className="relative z-10 flex-1" />
      ) : active.mode === "logo" ? (
        /* Mode: Church Welcome / Logo Screen */
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center gap-2.5 px-4">
          <div className="h-px w-16 bg-current opacity-25" aria-hidden="true" />
          <p
            className={`font-display font-bold tracking-wide text-balance ${
              embedded ? "text-base sm:text-xl" : "text-3xl sm:text-5xl lg:text-6xl"
            }`}
          >
            {active.churchHeader?.trim() || CHURCH_NAME_DISPLAY}
          </p>
          <p
            className={`uppercase tracking-[0.22em] font-semibold ${accentTextClass} ${
              embedded ? "text-[9px]" : "text-xs sm:text-sm"
            }`}
          >
            &ldquo;We proclaim Christ crucified&rdquo;
          </p>
        </div>
      ) : (
        /* Mode: Live Lyrics Output */
        <div className="relative z-10 flex-1 min-h-0 flex overflow-y-auto py-1.5 sm:py-2">
          {totalSlides === 0 ? (
            <div className="m-auto text-center space-y-2 max-w-2xl px-4">
              <p
                className={`font-display font-bold ${
                  embedded ? "text-sm sm:text-base" : "text-2xl sm:text-4xl"
                }`}
              >
                {active.churchHeader?.trim() || CHURCH_NAME_DISPLAY}
              </p>
              <p className={`${subtleTextClass} ${embedded ? "text-[10px]" : "text-sm sm:text-base"}`}>
                Select any song in the Songs &amp; Projector Console to display lyrics live here.
              </p>
            </div>
          ) : (
            <div
              className={`w-full max-w-5xl m-auto text-center px-2 ${
                embedded ? "space-y-1.5" : "space-y-3 sm:space-y-4"
              }`}
            >
              {showPrimary && primaryText && (
                <p
                  className={`whitespace-pre-line font-semibold tracking-[0.02em] [word-spacing:0.08em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] font-[family-name:var(--font-sans-ml)] ${getPrimaryTextClasses(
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
                  className={`whitespace-pre-line font-medium tracking-[0.03em] [word-spacing:0.06em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.4)] ${accentTextClass} ${getSecondaryTextClasses(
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
      )}

      {/* Persistent Bottom Bar: Song Title / Counter + Always-Visible "MCC Athinilam" Bottom-Right */}
      <div
        className={`relative z-10 shrink-0 flex items-center justify-between gap-3 pt-1.5 border-t ${
          isLightPaper ? "border-[#1b1815]/12" : "border-white/12"
        } ${subtleTextClass} ${embedded ? "text-[9px] sm:text-[10px]" : "text-xs sm:text-sm"}`}
      >
        <div className="min-w-0 flex items-center gap-2 truncate">
          {active.mode === "live" && active.showSlideCounter && totalSlides > 0 && (
            <>
              <span className="truncate font-medium">
                {getProjectorFooterTitle(active)}
              </span>
              <span className="font-mono-tabular tabular-nums shrink-0 font-semibold opacity-80">
                ({String(safeIndex + 1).padStart(2, "0")}/{String(totalSlides).padStart(2, "0")})
              </span>
            </>
          )}
        </div>

        <span
          data-testid="projector-church-name-footer"
          className={`shrink-0 font-display font-semibold tracking-wide ${
            isLightPaper ? "text-[#1b1815]/85" : accentTextClass
          }`}
        >
          {CHURCH_NAME_DISPLAY}
        </span>
      </div>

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
