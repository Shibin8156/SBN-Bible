import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Bell, Maximize2, Minimize2, X } from "lucide-react";
import crossSanctuaryImg from "../assets/images/projector_cross_light_1796440009727.jpg";
import starryGalileeImg from "../assets/images/projector_night_sky_1796440009311.jpg";
import oliveSanctuaryImg from "../assets/images/verse_wallpaper_olive_sanctuary_1794923876521.jpg";
import galileeDawnImg from "../assets/images/verse_wallpaper_galilee_dawn_1794923876043.jpg";
import jerusalemLightImg from "../assets/images/verse_wallpaper_jerusalem_light_1794923876350.jpg";
import shepherdValleyImg from "../assets/images/verse_wallpaper_shepherd_valley_1794939190073.jpg";
import sinaiHorizonImg from "../assets/images/place_sinai_wilderness_1794761051278.jpg";
import sanctuaryPavilionImg from "../assets/images/hero_sanctuary_pavilion_1795017538054.jpg";
import {
  AuroraVisualizerCanvas,
  type AuroraVisualizerPreset,
} from "./projector/AuroraVisualizerCanvas";
import { ChordProLyricsBlock, MusicDirectorOutput } from "./projector/MusicDirectorOutput";
import { hasChordProMarkers, stripChordProChords } from "../lib/chordpro";
import { summarizeActivePlanSection } from "../lib/service-plan";
import { computeCapoShapeKey, transposeMusicalKey } from "../lib/songs-settings";
import {
  CHURCH_LOGO_URL,
  CHURCH_NAME_DISPLAY,
  CHURCH_SUBTITLE_DEFAULT,
  DEFAULT_PROJECTOR_STATE,
  PROJECTOR_PRESENCE_CHANNEL,
  PROJECTOR_ROOM_STORAGE_KEY,
  buildProjectorOutputPath,
  clampSlideIndex,
  formatCountdownRemaining,
  formatSpeakerTimer,
  getActiveAlertBannerText,
  getOrCreateProjectorRoomId,
  getProjectorFooterTitle,
  getSlideCountFromState,
  readStoredProjectorState,
  sanitizeProjectorRoomId,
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
  hideFullscreenControls?: boolean;
  viewMode?: "projector" | "stage" | "broadcast" | "md";
  roomIdOverride?: string;
  onMusicMetaUpdated?: (patch: {
    transposeSteps?: number;
    songCapo?: number;
    bpm?: number | null;
    bpmPulseEnabled?: boolean;
  }) => void;
}

export const PROJECTOR_BACKDROPS: {
  id: ProjectorBackdropId;
  labelEn: string;
  labelMl: string;
  swatchClass: string;
  image?: string;
  isVisualizer?: boolean;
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
    id: "visualizer-aurora",
    labelEn: "Aurora Worship",
    labelMl: "അറോറ പ്രകാശം",
    swatchClass: "bg-[linear-gradient(135deg,#050b14,#0f4c5c,#e5b567)] border-emerald-400/50",
    isVisualizer: true,
  },
  {
    id: "visualizer-liquid",
    labelEn: "Liquid Sanctuary",
    labelMl: "ലിക്വിഡ് പ്രകാശം",
    swatchClass: "bg-[linear-gradient(135deg,#060916,#1d4ed8,#0ea5e9)] border-sky-400/50",
    isVisualizer: true,
  },
  {
    id: "visualizer-nebula",
    labelEn: "Celestial Nebula",
    labelMl: "സെലസ്റ്റിയൽ നെബുല",
    swatchClass: "bg-[linear-gradient(135deg,#0b0714,#6d28d9,#e5b567)] border-violet-400/50",
    isVisualizer: true,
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

function computeTextDensityLevel(
  primaryText: string,
  secondaryText: string
): 0 | 1 | 2 {
  const pLen = primaryText.length;
  const sLen = secondaryText.length;
  const totalLen = pLen + sLen;
  const lineCount =
    (primaryText ? primaryText.split(/\r?\n/).length : 0) +
    (secondaryText ? secondaryText.split(/\r?\n/).length : 0);

  if (totalLen > 340 || lineCount >= 9) return 2;
  if (totalLen > 190 || lineCount >= 6) return 1;
  return 0;
}

function formatScriptureVerseNumbers(text: string): string {
  if (!text) return "";
  return text.replace(/(^|\n)\s*(\d{1,3})\.?\s+(?=\S)/g, "$1$2. ");
}

function extractSlideVerseNumbers(text: string): number[] {
  if (!text) return [];
  const nums: number[] = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*(\d{1,3})\.?\s+\S/);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > 0 && !nums.includes(n)) {
        nums.push(n);
      }
    }
  }
  return nums;
}

function formatScriptureSlideReference(
  songTitle: string,
  primaryText: string,
  secondaryText: string
): string {
  const title = songTitle.trim();
  const verseNums = extractSlideVerseNumbers(primaryText);
  const effectiveNums =
    verseNums.length > 0 ? verseNums : extractSlideVerseNumbers(secondaryText);
  if (!title || effectiveNums.length === 0) return title;

  const isContiguous = effectiveNums.every(
    (n, i) => i === 0 || n === effectiveNums[i - 1] + 1
  );
  const versePart =
    effectiveNums.length === 1
      ? String(effectiveNums[0])
      : isContiguous
        ? `${effectiveNums[0]}–${effectiveNums[effectiveNums.length - 1]}`
        : effectiveNums.join(", ");

  const colonIdx = title.indexOf(":");
  if (colonIdx > 0) {
    const bookAndChapter = title.slice(0, colonIdx).trim();
    if (/\d+$/.test(bookAndChapter)) {
      return `${bookAndChapter}:${versePart}`;
    }
    return title;
  }
  if (/\d+$/.test(title)) {
    return `${title}:${versePart}`;
  }
  return title;
}

function getPrimaryTextClasses(
  scale: ProjectorTextScale,
  embedded: boolean,
  dualActive: boolean,
  isLowerThird: boolean,
  density: 0 | 1 | 2 = 0
): string {
  if (embedded) {
    if (isLowerThird) {
      return density === 2
        ? "text-[6.5px] sm:text-[7.5px] leading-[1.2]"
        : "text-[7px] sm:text-[8.5px] leading-[1.24]";
    }
    if (dualActive) {
      switch (scale) {
        case "sm":
          return "text-[8px] sm:text-[9.5px] leading-[1.28]";
        case "md":
          return "text-[9px] sm:text-[10.5px] leading-[1.28]";
        case "xl":
          return "text-[10.5px] sm:text-[12.5px] leading-[1.24]";
        case "lg":
        default:
          return "text-[9.5px] sm:text-[11px] leading-[1.26]";
      }
    }
    if (density === 2) return "text-[8px] sm:text-[9.5px] leading-[1.26]";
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

  if (isLowerThird) {
    if (density === 2) return "text-[clamp(0.9rem,1.5vw,1.2rem)] leading-[1.38]";
    if (density === 1) return "text-[clamp(1rem,1.85vw,1.45rem)] leading-[1.4]";
    switch (scale) {
      case "sm":
        return "text-[clamp(1rem,1.9vw,1.5rem)] leading-[1.48]";
      case "md":
        return "text-[clamp(1.15rem,2.2vw,1.75rem)] leading-[1.45]";
      case "xl":
        return "text-[clamp(1.45rem,2.9vw,2.35rem)] leading-[1.38]";
      case "lg":
      default:
        return "text-[clamp(1.25rem,2.5vw,2rem)] leading-[1.42]";
    }
  }

  if (dualActive) {
    if (density === 2) return "text-[clamp(1rem,1.95vw,1.65rem)] leading-[1.42]";
    if (density === 1) return "text-[clamp(1.15rem,2.35vw,1.95rem)] leading-[1.46]";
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

  if (density === 2) return "text-[clamp(1.15rem,2.3vw,1.95rem)] leading-[1.44]";
  if (density === 1) return "text-[clamp(1.4rem,2.85vw,2.4rem)] leading-[1.5]";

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

function getSecondaryTextClasses(
  scale: ProjectorTextScale,
  embedded: boolean,
  isLowerThird: boolean,
  density: 0 | 1 | 2 = 0
): string {
  if (embedded) {
    return isLowerThird
      ? "text-[7px] sm:text-[8px] leading-[1.24]"
      : scale === "sm"
        ? "text-[7.5px] sm:text-[8.5px] leading-[1.26]"
        : scale === "md"
          ? "text-[8px] sm:text-[9.5px] leading-[1.26]"
          : scale === "xl"
            ? "text-[9.5px] sm:text-[11px] leading-[1.24]"
            : "text-[8.5px] sm:text-[10px] leading-[1.26]";
  }

  if (isLowerThird) {
    return density === 2
      ? "text-[clamp(0.8rem,1.35vw,1.08rem)] leading-[1.34]"
      : "text-[clamp(0.9rem,1.6vw,1.28rem)] leading-[1.42]";
  }

  if (density === 2) return "text-[clamp(0.85rem,1.4vw,1.18rem)] leading-[1.4]";
  if (density === 1) return "text-[clamp(0.95rem,1.65vw,1.35rem)] leading-[1.44]";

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
  hideFullscreenControls = false,
  viewMode,
  roomIdOverride,
  onMusicMetaUpdated,
}: ProjectorScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const viewParam =
    viewMode ??
    (standalone && typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("view")
      : null);
  const isStageView = viewParam === "stage";
  const isBroadcastView = viewParam === "broadcast";
  const isMusicDirectorView = viewParam === "md";
  const [activeRoomId, setActiveRoomId] = useState<string>(() =>
    roomIdOverride || (standalone ? getOrCreateProjectorRoomId() : "default-room")
  );
  const [liveState, setLiveState] = useState<ProjectorState>(() =>
    standalone ? readStoredProjectorState(getOrCreateProjectorRoomId()) : state ?? DEFAULT_PROJECTOR_STATE
  );
  const [sseConnected, setSseConnected] = useState(false);
  const [roomDraft, setRoomDraft] = useState("");
  const [roomError, setRoomError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [hintDimmed, setHintDimmed] = useState(false);
  const [failedBackdropUrl, setFailedBackdropUrl] = useState<string | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!standalone) return;
    setLiveState(readStoredProjectorState(activeRoomId));
    return subscribeProjectorState(
      (next) => {
        setLiveState(next);
      },
      activeRoomId,
      setSseConnected
    );
  }, [standalone, activeRoomId]);

  useEffect(() => {
    if (!standalone || isFullscreen || hintDismissed) return;
    const timer = window.setTimeout(() => setHintDimmed(true), 12000);
    return () => window.clearTimeout(timer);
  }, [standalone, isFullscreen, hintDismissed]);

  // Room-scoped BroadcastChannel presence responder when external output tab (/?projector=1) is open
  useEffect(() => {
    if (!standalone || typeof BroadcastChannel === "undefined") return;
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel(PROJECTOR_PRESENCE_CHANNEL);
      const sendPong = () => {
        bc?.postMessage({
          type: "pong",
          room: activeRoomId,
          view: viewParam || "projector",
          timestamp: Date.now(),
        });
      };
      bc.onmessage = (event) => {
        if (event.data?.type === "ping") {
          const pingRoom =
            typeof event.data?.room === "string"
              ? event.data.room.trim().toLowerCase()
              : null;
          if (!pingRoom || pingRoom === activeRoomId.trim().toLowerCase()) {
            sendPong();
          }
        }
      };
      sendPong();
      const hb = window.setInterval(sendPong, 3500);
      return () => {
        window.clearInterval(hb);
        bc?.close();
      };
    } catch {
      return;
    }
  }, [standalone, activeRoomId, viewParam]);

  useEffect(() => {
    if (!standalone) return;
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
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

  // Ensure OBS / vMix Alpha Key & Chroma Key have true transparent / pure-green document background
  useEffect(() => {
    if (!standalone || typeof document === "undefined") return;
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    const prevBodyBg = document.body.style.backgroundColor;
    if (isBroadcastView) {
      const theme = active.broadcastTheme || "lower-third-dark";
      const bg =
        theme === "transparent-key"
          ? "transparent"
          : theme === "chroma-green"
            ? "#00b140"
            : "#070b11";
      document.documentElement.style.backgroundColor = bg;
      document.body.style.backgroundColor = bg;
    } else if (isStageView || isMusicDirectorView) {
      document.documentElement.style.backgroundColor = "#070b11";
      document.body.style.backgroundColor = "#070b11";
    } else {
      document.documentElement.style.backgroundColor = "#000000";
      document.body.style.backgroundColor = "#000000";
    }
    return () => {
      document.documentElement.style.backgroundColor = prevHtmlBg;
      document.body.style.backgroundColor = prevBodyBg;
    };
  }, [standalone, isBroadcastView, isStageView, isMusicDirectorView, active.broadcastTheme]);

  // Tick smoothly whenever a countdown/speaker/alert timer is active or Stage/MD clock is shown
  useEffect(() => {
    if (
      !active.countdownEndsAt &&
      !active.speakerTimerEndsAt &&
      !active.alertExpiresAt &&
      !isStageView &&
      !isMusicDirectorView
    )
      return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, active.countdownEndsAt || active.speakerTimerEndsAt || active.alertExpiresAt ? 500 : 1000);
    return () => window.clearInterval(id);
  }, [active.countdownEndsAt, active.speakerTimerEndsAt, active.alertExpiresAt, isStageView, isMusicDirectorView]);

  const totalSlides = getSlideCountFromState(active);
  const safeIndex = clampSlideIndex(active.slideIndex, totalSlides);
  const rawPrimary = active.slides[safeIndex]?.trim() || "";
  const rawSecondary = active.slidesSecondary[safeIndex]?.trim() || "";

  const isScripture = active.contentKind === "scripture";
  const primaryText = isScripture
    ? formatScriptureVerseNumbers(rawPrimary)
    : stripChordProChords(stripProjectorStanzaNumbers(rawPrimary));
  const secondaryText = isScripture
    ? formatScriptureVerseNumbers(rawSecondary)
    : stripChordProChords(stripProjectorStanzaNumbers(rawSecondary));
  const slideHasPrimary = primaryText.length > 0;
  const slideHasSecondary = secondaryText.length > 0;

  // Never render a blank slide when secondary script is missing on the active slide
  const showPrimary =
    active.scriptMode === "both" ||
    active.scriptMode === "primary" ||
    !slideHasSecondary;
  const showSecondary =
    slideHasSecondary &&
    (active.scriptMode === "both" ||
      active.scriptMode === "secondary" ||
      !slideHasPrimary);
  const textDensity = computeTextDensityLevel(
    showPrimary ? primaryText : "",
    showSecondary ? secondaryText : ""
  );

  const isLightPaper = active.backdrop === "light-paper";
  const matchedBackdrop = PROJECTOR_BACKDROPS.find((b) => b.id === active.backdrop);
  const layoutPosition = active.layoutPosition || "center";
  const isLowerThird = layoutPosition === "lower-third";
  const isUpper = layoutPosition === "upper";
  const countdownText = formatCountdownRemaining(active.countdownEndsAt, nowMs);
  const speakerTimer = formatSpeakerTimer(active.speakerTimerEndsAt, nowMs);
  const activeAlertText = getActiveAlertBannerText(active, nowMs);

  const baseTransitionSpeed =
    active.transitionSpeed === "fast"
      ? 0.12
      : active.transitionSpeed === "slow"
        ? 0.36
        : 0.2;
  const transitionDuration =
    embedded || prefersReducedMotion || active.transitionMode === "instant"
      ? 0
      : baseTransitionSpeed;

  const fontClass =
    active.fontFamily === "serif"
      ? "font-[family-name:var(--font-serif-en)]"
      : active.fontFamily === "condensed"
        ? "font-[family-name:var(--font-archive-sans)] tracking-[-0.015em]"
        : "font-[family-name:var(--font-sans-ml)]";

  const alignClass =
    active.textAlign === "left"
      ? "text-left"
      : active.textAlign === "right"
        ? "text-right"
        : "text-center";

  const leadingClass =
    active.lineSpacing === "compact"
      ? "!leading-[1.24]"
      : active.lineSpacing === "relaxed"
        ? "!leading-[1.72]"
        : "";

  const shadowClass = isLightPaper
    ? active.textShadowStrength === "strong"
      ? "drop-shadow-[0_1px_4px_rgba(255,255,255,0.85)]"
      : "drop-shadow-none"
    : active.textShadowStrength === "none"
      ? "drop-shadow-none"
      : active.textShadowStrength === "strong"
        ? "drop-shadow-[0_4px_18px_rgba(0,0,0,0.92)]"
        : "drop-shadow-[0_2px_10px_rgba(0,0,0,0.48)]";

  const uppercaseClass = active.uppercaseLyrics ? "uppercase tracking-[0.04em]" : "";

  const marginPaddingClass = standalone
    ? active.safeMargin === "wide"
      ? "h-dvh px-12 py-7 sm:px-24 sm:py-10"
      : active.safeMargin === "tight"
        ? "h-dvh px-4 py-3 sm:px-7 sm:py-4"
        : "h-dvh px-8 py-5 sm:px-14 sm:py-7"
    : embedded
      ? active.safeMargin === "wide"
        ? "h-full px-5 py-2.5"
        : active.safeMargin === "tight"
          ? "h-full px-2 py-1"
          : "h-full px-3.5 py-2"
      : active.safeMargin === "wide"
        ? "h-full px-12 py-7 sm:px-20 sm:py-9"
        : active.safeMargin === "tight"
          ? "h-full px-4 py-3 sm:px-7 sm:py-4"
          : "h-full px-8 py-5 sm:px-14 sm:py-7";

  const effectiveDimOpacity = active.textReadabilityBoost
    ? Math.max(0.82, (active.backdropDim ?? 66) / 100)
    : (active.backdropDim ?? 66) / 100;

  let backgroundClass = "bg-[#080808] text-[#faf7f2]";
  let accentTextClass = "text-[#e5c384]";
  let subtleTextClass = "text-white/65";
  let scrimBaseColor = "rgba(0,0,0,1)";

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
    scrimBaseColor = "rgba(7,16,26,1)";
  } else if (matchedBackdrop?.image) {
    backgroundClass = "bg-[#110f0b] text-[#faf7f2]";
    accentTextClass = "text-[#edd097]";
    subtleTextClass = "text-[#f2e8d5]/75";
  }

  function handleToggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
  }

  function handleCanvasDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!standalone) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, input, a, form")) return;
    handleToggleFullscreen();
  }

  function handleJoinRoomSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = sanitizeProjectorRoomId(roomDraft.toUpperCase());
    if (!clean) {
      setRoomError("Enter the 4-character Room Code from your Console (e.g. K7M4).");
      return;
    }
    setRoomError(null);
    setRoomDraft("");
    try {
      window.localStorage.setItem(PROJECTOR_ROOM_STORAGE_KEY, clean);
      window.history.replaceState(
        null,
        "",
        buildProjectorOutputPath(
          clean,
          isMusicDirectorView
            ? "md"
            : isStageView
              ? "stage"
              : isBroadcastView
                ? "broadcast"
                : "projector"
        )
      );
    } catch {
      // Continue switching room in-memory
    }
    setActiveRoomId(clean);
  }

  // Broadcast Stream Overlay Mode (?view=broadcast for OBS / vMix / Livestream Lower Third & Chroma Key)
  if (isBroadcastView) {
    const broadcastTheme = active.broadcastTheme || "lower-third-dark";
    const broadcastStyle = active.broadcastStyle || "glass";
    const isChromaGreen = broadcastTheme === "chroma-green";
    const isTransparentKey = broadcastTheme === "transparent-key";
    const hideBroadcastText = active.mode !== "live" || totalSlides === 0;

    const cardSurfaceCls = isChromaGreen
      ? "bg-black/82 border border-white/15"
      : isTransparentKey
        ? "bg-black/72 border border-white/15 shadow-2xl backdrop-blur-md"
        : "bg-[#0b111b]/94 border border-white/14 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-md";

    const broadcastContainerStyleCls =
      broadcastStyle === "strip"
        ? `w-full max-w-none rounded-none border-x-0 border-b-0 px-6 py-3.5 sm:px-12 sm:py-4 text-left ${cardSurfaceCls}`
        : broadcastStyle === "side-fade"
          ? `w-full max-w-4xl mr-auto rounded-2xl border-l-4 border-l-[#e5b567] px-6 py-4 sm:px-8 sm:py-5 text-left ${
              isChromaGreen
                ? "bg-black/85"
                : "bg-gradient-to-r from-[#090d16]/96 via-[#0b111b]/88 to-transparent border-y border-r border-white/10 backdrop-blur-md"
            }`
          : `w-full max-w-6xl mx-auto rounded-2xl px-6 py-4 sm:px-9 sm:py-5 text-center ${cardSurfaceCls}`;

    return (
      <div
        data-testid="projector-broadcast-screen"
        data-broadcast-theme={broadcastTheme}
        data-broadcast-style={broadcastStyle}
        onDoubleClick={handleCanvasDoubleClick}
        className={`relative ${hideFullscreenControls ? "h-full" : "h-dvh"} w-full flex flex-col justify-end ${
          broadcastStyle === "strip" ? "p-0" : "p-5 sm:p-10"
        } overflow-hidden select-none ${
          isChromaGreen
            ? "bg-[#00b140]"
            : isTransparentKey
              ? "bg-transparent"
              : "bg-[#070b11]"
        }`}
      >
        {!hideBroadcastText ? (
          <motion.div
            key={`broadcast-${broadcastStyle}-${active.contentKind}-${active.songId ?? "x"}-${active.songTitle}-${safeIndex}`}
            initial={transitionDuration === 0 ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: transitionDuration, ease: [0.16, 1, 0.3, 1] }}
            className={broadcastContainerStyleCls}
          >
            {isScripture && (
              <p className="mb-1 text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#edd097]">
                {active.songTitle}
                {active.songAuthor ? ` · ${active.songAuthor}` : ""}
              </p>
            )}
            {showPrimary && primaryText && (
              <p className="whitespace-pre-line font-semibold text-white text-[clamp(1.25rem,2.5vw,2.15rem)] leading-[1.42] drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] font-[family-name:var(--font-sans-ml)]">
                {primaryText}
              </p>
            )}
            {showSecondary && secondaryText && (
              <p className="mt-1.5 whitespace-pre-line font-medium text-[#edd097] text-[clamp(0.95rem,1.65vw,1.35rem)] leading-[1.4]">
                {secondaryText}
              </p>
            )}
          </motion.div>
        ) : (
          !isChromaGreen &&
          !isTransparentKey &&
          active.mode === "live" && (
            <div className="w-full max-w-2xl mx-auto rounded-2xl border border-white/12 bg-[#0b111b]/90 px-6 py-4 text-center mb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#d4b47b]">
                {CHURCH_NAME_DISPLAY} · Broadcast Overlay
              </p>
              <p className="mt-1 text-sm text-zinc-300">
                Ready for live slides · Room {activeRoomId} · {!standalone || sseConnected ? "Synced" : "Syncing"}
              </p>
            </div>
          )
        )}

        {/* Subtle Broadcast Indicator (hover-only so clean on stream) */}
        {!hideFullscreenControls && (
          <div className="opacity-0 hover:opacity-100 focus-within:opacity-100 transition-opacity absolute top-3 right-3 z-30 flex items-center gap-2 rounded-lg border border-white/20 bg-black/80 px-2.5 py-1 text-[11px] text-slate-200">
            <span className="font-mono-tabular">
              Broadcast · {activeRoomId} · {!standalone || sseConnected ? "Synced" : "Syncing"}
            </span>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="rounded bg-white/15 px-2 py-0.5 font-semibold text-white hover:bg-white/25 cursor-pointer"
            >
              {isFullscreen ? "Exit" : "Fullscreen"}
            </button>
          </div>
        )}
      </div>
    );
  }

  // Dedicated Music Director Output (?view=md for Band Leader / Worship Musicians)
  if (isMusicDirectorView) {
    const nextIdx = safeIndex + 1;
    const rawNextPrimary = nextIdx < totalSlides ? active.slides[nextIdx]?.trim() || "" : "";
    const nextPrimaryText = isScripture
      ? formatScriptureVerseNumbers(rawNextPrimary)
      : stripChordProChords(stripProjectorStanzaNumbers(rawNextPrimary));
    const liveClockStr = new Date(nowMs).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: !active.stageClock24h,
    });

    return (
      <MusicDirectorOutput
        active={active}
        activeRoomId={activeRoomId}
        standalone={standalone}
        sseConnected={sseConnected}
        hideFullscreenControls={hideFullscreenControls}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onDoubleClickCanvas={handleCanvasDoubleClick}
        safeIndex={safeIndex}
        totalSlides={totalSlides}
        primaryText={primaryText}
        secondaryText={secondaryText}
        nextPrimaryText={nextPrimaryText}
        liveClockStr={liveClockStr}
        fontClass={fontClass}
        uppercaseClass={uppercaseClass}
        prefersReducedMotion={prefersReducedMotion}
        onMusicMetaUpdated={onMusicMetaUpdated}
      />
    );
  }

  // Stage / Confidence Monitor Mode (for Worship Leader, Choir, or Pastor on Stage)
  if (isStageView) {
    const nextIdx = safeIndex + 1;
    const rawNextPrimary = nextIdx < totalSlides ? active.slides[nextIdx]?.trim() || "" : "";
    const nextPrimaryText = isScripture
      ? formatScriptureVerseNumbers(rawNextPrimary)
      : stripChordProChords(stripProjectorStanzaNumbers(rawNextPrimary));
    const liveClockStr = new Date(nowMs).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: !active.stageClock24h,
    });
    const showNextPanel = active.stageShowNextSlide !== false;
    const showNotesPanel = active.stageShowNotes !== false;
    const stageLayout = active.stageLayout || "classic";
    const planSummary = summarizeActivePlanSection(active.serviceQueue || [], active.activeScheduleId);
    const transposeSteps = active.transposeSteps || 0;
    const effectiveKey = active.songKey?.trim()
      ? transposeMusicalKey(active.songKey.trim(), transposeSteps)
      : "";
    const capo = active.songCapo || 0;
    const capoShape = effectiveKey && capo > 0 ? computeCapoShapeKey(effectiveKey, capo) : "";
    const showStageChords = active.stageShowChords !== false && !isScripture && hasChordProMarkers(rawPrimary);
    const beatPulseSec =
      active.bpm && active.bpm > 0 && active.bpmPulseEnabled !== false && !prefersReducedMotion
        ? Math.max(0.28, 60 / active.bpm)
        : null;

    return (
      <div
        data-testid="projector-stage-monitor"
        data-stage-layout={stageLayout}
        onDoubleClick={handleCanvasDoubleClick}
        className={`${hideFullscreenControls ? "h-full" : "h-dvh"} w-full bg-[#070b11] text-slate-100 flex flex-col justify-between p-4 sm:p-6 gap-3.5 overflow-hidden select-none`}
      >
        {/* Top Confidence Bar */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0d1420] px-4 py-3">
          <div className="min-w-0 flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-sky-400">
              {CHURCH_NAME_DISPLAY} · Stage Monitor
            </span>
            <span
              className={`rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                active.mode === "live"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : active.mode === "black"
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    : active.mode === "clear"
                      ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                      : "bg-sky-500/20 text-sky-300 border border-sky-500/40"
              }`}
            >
              Audience: {active.mode}
            </span>

            {planSummary?.sectionLabel && (
              <span
                data-testid="stage-plan-section-badge"
                className="rounded-md border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200"
              >
                {planSummary.sectionLabel}
              </span>
            )}

            {totalSlides > 0 && (
              <span className="truncate text-sm font-semibold text-white">
                {getProjectorFooterTitle(active)}
                <span className="ml-2 font-mono-tabular text-amber-300">
                  ({String(safeIndex + 1).padStart(2, "0")}/{String(totalSlides).padStart(2, "0")})
                </span>
              </span>
            )}

            {(effectiveKey || active.bpm) && (
              <span
                data-testid="stage-music-badge"
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/35 bg-amber-400/12 px-2 py-0.5 font-mono-tabular text-[11px] font-bold text-[#f3cb74]"
              >
                {effectiveKey && (
                  <span>
                    Key {effectiveKey}
                    {capoShape ? ` (Capo ${capo}: ${capoShape})` : capo > 0 ? ` (Capo ${capo})` : ""}
                  </span>
                )}
                {effectiveKey && active.bpm ? <span className="opacity-45">·</span> : null}
                {active.bpm ? (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    {active.bpm} BPM
                    {beatPulseSec && (
                      <span
                        aria-hidden="true"
                        style={{ animation: `pulse ${beatPulseSec.toFixed(3)}s ease-in-out infinite` }}
                        className="h-2 w-2 rounded-full bg-emerald-400"
                      />
                    )}
                  </span>
                ) : null}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {speakerTimer && (
              <span
                data-testid="stage-speaker-timer"
                className={`rounded-lg border px-3 py-1 font-mono-tabular text-base font-bold ${
                  speakerTimer.overtime
                    ? "border-rose-400/60 bg-rose-500/25 text-rose-200 animate-pulse"
                    : "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                }`}
              >
                {active.speakerTimerLabel ? `${active.speakerTimerLabel}: ` : ""}
                {speakerTimer.display}
              </span>
            )}
            {countdownText && (
              <span className="rounded-lg border border-amber-400/40 bg-amber-400/15 px-3 py-1 font-mono-tabular text-base font-bold text-amber-300">
                ⏱ {countdownText}
              </span>
            )}
            {active.stageShowClock !== false && (
              <span
                data-testid="stage-live-clock"
                className="font-mono-tabular text-lg sm:text-2xl font-bold text-white tabular-nums"
              >
                {liveClockStr}
              </span>
            )}
            {!hideFullscreenControls && (
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                {isFullscreen ? "Exit" : "Fullscreen (F)"}
              </button>
            )}
          </div>
        </header>

        {/* Stage Body by Template Layout (classic | focus | compact) */}
        {stageLayout === "compact" ? (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-3.5 overflow-hidden">
            <section className="md:col-span-7 min-h-0 flex flex-col rounded-2xl border border-slate-800/90 bg-[#0b111b] px-5 py-4 text-center overflow-y-auto">
              <div className="m-auto w-full space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  Current Slide
                </p>
                {totalSlides === 0 ? (
                  <p className="text-lg text-slate-400">
                    Waiting for Console ({!standalone || sseConnected ? `Room ${activeRoomId} Synced` : "Connecting..."})
                  </p>
                ) : showStageChords ? (
                  <ChordProLyricsBlock
                    text={rawPrimary}
                    transposeSteps={transposeSteps}
                    size="compact"
                    fontClass={fontClass}
                    uppercaseClass={uppercaseClass}
                  />
                ) : (
                  <div className="space-y-2">
                    {primaryText && (
                      <p className={`whitespace-pre-line font-semibold text-white ${fontClass} ${uppercaseClass} text-[clamp(1.2rem,2.3vw,2.1rem)] leading-[1.38]`}>
                        {primaryText}
                      </p>
                    )}
                    {secondaryText && (
                      <p className="whitespace-pre-line font-medium text-amber-300/90 text-[clamp(0.9rem,1.5vw,1.3rem)] leading-[1.38] font-[family-name:var(--font-sans-ml)]">
                        {secondaryText}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            <div className="md:col-span-5 min-h-0 flex flex-col gap-3">
              {showNextPanel && (
                <div className="flex-1 rounded-2xl border border-slate-800 bg-[#0d1420] px-4 py-3.5 overflow-y-auto">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1.5">
                    Up Next {nextIdx < totalSlides ? `(Slide ${nextIdx + 1})` : ""}
                  </p>
                  <p className="whitespace-pre-line text-sm sm:text-base font-medium text-slate-200 font-[family-name:var(--font-sans-ml)]">
                    {nextPrimaryText || "End of current item — prepare next schedule item."}
                  </p>
                </div>
              )}
              {showNotesPanel && (
                <div
                  data-testid="stage-whisper-card"
                  className={`rounded-2xl border px-4 py-3.5 flex flex-col justify-between ${
                    active.stageNote?.trim()
                      ? "border-amber-400/55 bg-amber-400/12"
                      : "border-slate-800 bg-[#0d1420]"
                  }`}
                >
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">
                      {active.stageNote?.trim() ? "Booth Whisper (Stage Only)" : "Stage Notice"}
                    </p>
                    <p className="text-sm font-semibold text-white">
                      {active.stageNote?.trim() || activeAlertText || "No private booth cue right now."}
                    </p>
                  </div>
                  <p className="text-[11px] font-mono-tabular text-slate-400 pt-2">
                    Room: {activeRoomId} · {!standalone || sseConnected ? "Live Synced" : "Syncing..."}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            <section className="flex-1 min-h-0 flex flex-col rounded-2xl border border-slate-800/90 bg-[#0b111b] px-6 py-4 text-center overflow-y-auto">
              <div className="m-auto w-full max-w-5xl space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  Current Slide
                </p>
                {totalSlides === 0 ? (
                  <p className="text-xl sm:text-2xl text-slate-400">
                    Waiting for Console ({!standalone || sseConnected ? `Room ${activeRoomId} Synced` : "Connecting..."})
                  </p>
                ) : showStageChords ? (
                  <ChordProLyricsBlock
                    text={rawPrimary}
                    transposeSteps={transposeSteps}
                    size="stage"
                    fontClass={fontClass}
                    uppercaseClass={uppercaseClass}
                  />
                ) : (
                  <div className="space-y-2.5">
                    {primaryText && (
                      <p
                        className={`whitespace-pre-line font-semibold text-white ${fontClass} ${uppercaseClass} ${
                          stageLayout === "focus"
                            ? "text-[clamp(1.85rem,4.1vw,3.75rem)] leading-[1.34]"
                            : secondaryText
                              ? "text-[clamp(1.3rem,2.6vw,2.4rem)] leading-[1.35]"
                              : "text-[clamp(1.6rem,3.6vw,3.3rem)] leading-[1.4]"
                        }`}
                      >
                        {primaryText}
                      </p>
                    )}
                    {secondaryText && (
                      <p className="whitespace-pre-line font-medium text-amber-300/90 text-[clamp(0.95rem,1.8vw,1.5rem)] leading-[1.38] font-[family-name:var(--font-sans-ml)]">
                        {secondaryText}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Bottom Split: Next Slide Preview + Private Booth Whisper / Alert */}
            {(showNextPanel || showNotesPanel) && (
              <footer
                className={`shrink-0 grid grid-cols-1 gap-3 ${
                  showNextPanel && showNotesPanel ? "md:grid-cols-3" : "md:grid-cols-1"
                }`}
              >
                {showNextPanel && (
                  <div
                    className={`${
                      showNotesPanel ? "md:col-span-2" : ""
                    } rounded-2xl border border-slate-800 bg-[#0d1420] px-5 ${
                      stageLayout === "focus" ? "py-2.5" : "py-3.5"
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">
                      Up Next {nextIdx < totalSlides ? `(Slide ${nextIdx + 1})` : ""}
                    </p>
                    <p className="whitespace-pre-line text-sm sm:text-lg font-medium text-slate-200 line-clamp-2 font-[family-name:var(--font-sans-ml)]">
                      {nextPrimaryText || "End of current item — prepare next schedule item."}
                    </p>
                  </div>
                )}

                {showNotesPanel && (
                  <div
                    data-testid="stage-whisper-card"
                    className={`rounded-2xl border px-4 ${
                      stageLayout === "focus" ? "py-2.5" : "py-3.5"
                    } flex flex-col justify-between ${
                      active.stageNote?.trim()
                        ? "border-amber-400/55 bg-amber-400/12"
                        : "border-slate-800 bg-[#0d1420]"
                    }`}
                  >
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">
                        {active.stageNote?.trim() ? "Booth Whisper (Stage Only)" : "Stage Notice"}
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-white">
                        {active.stageNote?.trim() ||
                          activeAlertText ||
                          "No private booth cue right now."}
                      </p>
                    </div>
                    <p className="text-[11px] font-mono-tabular text-slate-400 pt-1.5">
                      Room: {activeRoomId} · {!standalone || sseConnected ? "Live Synced" : "Syncing..."}
                    </p>
                  </div>
                )}
              </footer>
            )}
          </>
        )}
      </div>
    );
  }

  // Blackout Mode: completely blank black canvas
  if (active.mode === "black") {
    return (
      <div
        data-testid={standalone ? "projector-standalone-screen" : "projector-monitor-screen"}
        data-projector-mode="black"
        onDoubleClick={handleCanvasDoubleClick}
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

  const backdropImage =
    matchedBackdrop?.image && matchedBackdrop.image !== failedBackdropUrl
      ? matchedBackdrop.image
      : null;
  const isVisualizerBackdrop =
    active.backdrop === "visualizer-aurora" ||
    active.backdrop === "visualizer-liquid" ||
    active.backdrop === "visualizer-nebula";
  const slideKey = `${active.mode}-${active.contentKind}-${active.songId ?? "x"}-${active.songTitle}-${safeIndex}`;

  return (
    <div
      data-testid={standalone ? "projector-standalone-screen" : "projector-monitor-screen"}
      data-projector-mode={active.mode}
      onDoubleClick={handleCanvasDoubleClick}
      className={`group relative w-full flex flex-col justify-between overflow-hidden select-none ${marginPaddingClass} ${backgroundClass}`}
    >
      {/* Optional Generative Worship Visualizer */}
      {isVisualizerBackdrop && (
        <>
          <AuroraVisualizerCanvas
            preset={active.backdrop as AuroraVisualizerPreset}
            bpm={active.bpm}
            paused={active.backdropMotion === false || embedded}
          />
          <div
            aria-hidden="true"
            style={{
              backgroundColor: "rgba(4, 7, 14, 1)",
              opacity: Math.max(0.24, Math.min(0.72, effectiveDimOpacity * 0.65)),
            }}
            className="pointer-events-none absolute inset-0"
          />
        </>
      )}

      {/* Optional Scenic Backdrop + Configurable Contrast Scrim & Depth Blur */}
      {backdropImage && (
        <>
          <img
            src={backdropImage}
            alt=""
            aria-hidden="true"
            onError={() => setFailedBackdropUrl(backdropImage)}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-300 ${
              active.backdropMotion !== false && !prefersReducedMotion && !embedded
                ? "explore-ken-burns"
                : ""
            } ${active.backdropBlur ? "blur-[4px] scale-[1.03]" : ""}`}
          />
          <div
            aria-hidden="true"
            style={{
              backgroundColor: scrimBaseColor,
              opacity: effectiveDimOpacity,
            }}
            className={`pointer-events-none absolute inset-0 transition-opacity ${
              active.textReadabilityBoost || active.backdropBlur ? "backdrop-blur-[2px]" : ""
            }`}
          />
        </>
      )}

      {/* Living Sanctuary Ambient Motion Light (when backdrop motion enabled & not light-paper) */}
      {active.backdropMotion !== false && !isLightPaper && !prefersReducedMotion && !embedded && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30 bg-[radial-gradient(ellipse_at_50%_18%,rgba(237,208,151,0.18),transparent_62%)]"
        />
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
        {logoFailed ? (
          <span
            data-testid="projector-church-logo"
            className={`font-display font-bold tracking-wide ${
              embedded ? "text-[10px]" : "text-sm sm:text-base"
            } ${accentTextClass}`}
          >
            {CHURCH_NAME_DISPLAY}
          </span>
        ) : (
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
              onError={() => setLogoFailed(true)}
              className={`${
                embedded ? "h-6 sm:h-7 w-auto" : "h-12 sm:h-14 lg:h-16 w-auto"
              } rounded-lg object-contain`}
            />
          </div>
        )}
      </div>

      {/* Main Content Area by Mode (non-blocking transition so preview never hangs) */}
      <motion.div
        key={slideKey}
        initial={transitionDuration === 0 ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: transitionDuration, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex-1 min-h-0 flex flex-col overflow-y-auto py-1.5 sm:py-2"
      >
          {active.mode === "clear" ? (
            countdownText ? (
              <div className="m-auto text-center space-y-1.5 px-4">
                {active.countdownLabel.trim() && (
                  <p
                    className={`uppercase tracking-[0.2em] font-semibold ${accentTextClass} ${
                      embedded ? "text-[8px]" : "text-xs sm:text-sm"
                    }`}
                  >
                    {active.countdownLabel}
                  </p>
                )}
                <p
                  data-testid="projector-countdown-display"
                  className={`font-mono-tabular tabular-nums font-bold ${
                    embedded ? "text-lg sm:text-xl" : "text-5xl sm:text-7xl"
                  }`}
                >
                  {countdownText}
                </p>
              </div>
            ) : (
              <div className="flex-1" />
            )
          ) : active.mode === "logo" ? (
            /* Mode: Church Welcome / Logo Screen */
            <div
              className={`m-auto flex flex-col items-center justify-center text-center ${
                embedded ? "gap-0.5 px-2" : "gap-2.5 px-4"
              }`}
            >
              {!embedded && <div className="h-px w-16 bg-current opacity-25" aria-hidden="true" />}
              <p
                className={`font-display font-bold tracking-wide text-balance leading-tight ${
                  embedded ? "text-xs sm:text-sm" : "text-3xl sm:text-5xl lg:text-6xl"
                }`}
              >
                {active.churchHeader?.trim() || CHURCH_NAME_DISPLAY}
              </p>
              <p
                className={`uppercase tracking-[0.22em] font-semibold ${accentTextClass} ${
                  embedded ? "text-[7px] sm:text-[8px]" : "text-xs sm:text-sm"
                }`}
              >
                &ldquo;{active.churchSubtitle?.trim() || CHURCH_SUBTITLE_DEFAULT}&rdquo;
              </p>
              {countdownText && (
                <div className={embedded ? "mt-0.5 pt-1 border-t border-current/15" : "mt-3 pt-3 border-t border-current/15"}>
                  {active.countdownLabel.trim() && (
                    <p
                      className={`uppercase tracking-[0.18em] ${subtleTextClass} ${
                        embedded ? "text-[6px] sm:text-[7px]" : "text-xs"
                      }`}
                    >
                      {active.countdownLabel}
                    </p>
                  )}
                  <p
                    data-testid="projector-countdown-display"
                    className={`font-mono-tabular tabular-nums font-bold leading-none ${accentTextClass} ${
                      embedded ? "text-xs sm:text-sm mt-0.5" : "text-3xl sm:text-5xl mt-1"
                    }`}
                  >
                    {countdownText}
                  </p>
                </div>
              )}
            </div>
          ) : totalSlides === 0 ? (
            <div className="m-auto text-center space-y-3 max-w-xl px-4">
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
              {standalone && !isFullscreen && (
                <div className="pt-2 space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/45 px-3 py-1 text-xs">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        sseConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-mono-tabular text-slate-200">
                      Room: {activeRoomId}
                    </span>
                    <span className="text-slate-400">
                      · {sseConnected ? "Ready for Slides" : "Connecting..."}
                    </span>
                  </div>
                  <form
                    onSubmit={handleJoinRoomSubmit}
                    className="flex items-center justify-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={roomDraft}
                      onChange={(e) => setRoomDraft(e.target.value.toUpperCase())}
                      placeholder="Enter Room Code"
                      aria-label="Join projector room code"
                      maxLength={32}
                      className="w-44 rounded-lg border border-white/20 bg-black/50 px-3 py-1.5 text-center font-mono-tabular text-xs uppercase text-white placeholder:text-slate-400 focus:border-amber-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-white/15 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 cursor-pointer"
                    >
                      Join
                    </button>
                  </form>
                  {roomError && <p className="text-xs text-rose-400">{roomError}</p>}
                </div>
              )}
            </div>
          ) : active.qrImageDataUrl ? (
            <div
              data-testid="projector-qr-slide-card"
              className={`m-auto flex flex-col items-center justify-center text-center ${
                embedded ? "gap-1.5" : "gap-5 sm:gap-6"
              }`}
            >
              <div
                className={`rounded-2xl bg-white shadow-[0_24px_70px_rgba(0,0,0,0.65)] ${
                  embedded ? "p-1.5" : "p-4 sm:p-6"
                }`}
              >
                <img
                  src={active.qrImageDataUrl}
                  alt={active.qrLabel || "QR Code"}
                  data-testid="projector-qr-slide-img"
                  className={
                    embedded
                      ? "h-[72px] w-[72px] object-contain"
                      : "h-[clamp(14rem,42vh,26rem)] w-[clamp(14rem,42vh,26rem)] object-contain"
                  }
                />
              </div>
              <div className={embedded ? "space-y-0 px-2" : "space-y-1.5 max-w-3xl px-4"}>
                <p
                  className={`font-display font-bold ${shadowClass} ${
                    embedded
                      ? "text-[10px] leading-tight tracking-normal text-white/95"
                      : "text-[clamp(1.6rem,3.4vw,3rem)] leading-tight tracking-tight"
                  }`}
                >
                  {active.qrLabel || active.songTitle || "Scan QR Code"}
                </p>
                {active.songAuthor && !embedded && (
                  <p className={`text-sm sm:text-lg font-mono-tabular ${subtleTextClass} truncate`}>
                    {active.songAuthor}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div
              className={`w-full max-w-5xl mx-auto px-2 ${alignClass} ${
                isLowerThird
                  ? `mt-auto ${embedded ? "mb-0.5 rounded-lg" : "mb-1 sm:mb-2 rounded-2xl"} border backdrop-blur-md shadow-xl ${
                      isLightPaper
                        ? "border-[#1b1815]/15 bg-[#faf6ee]/92"
                        : "border-white/15 bg-black/62"
                    } ${embedded ? "px-2 py-1" : "px-6 py-4 sm:px-8 sm:py-5"}`
                  : isUpper
                    ? "mb-auto mt-1 sm:mt-4"
                    : "m-auto"
              } ${embedded ? "space-y-0.5" : "space-y-3 sm:space-y-4"}`}
            >
              {isScripture && (
                <p
                  className={`inline-block font-display font-semibold tracking-[0.06em] [font-variant-numeric:tabular-nums] border-b border-current/25 ${shadowClass} ${accentTextClass} ${
                    embedded
                      ? "text-[11px] pb-0.5 mb-0.5"
                      : "text-sm sm:text-lg pb-1.5 mb-1"
                  }`}
                >
                  {formatScriptureSlideReference(active.songTitle, primaryText, secondaryText)}
                </p>
              )}
              {showPrimary && primaryText && (
                <p
                  className={`whitespace-pre-line font-semibold tracking-[0.02em] [word-spacing:0.08em] ${fontClass} ${leadingClass} ${shadowClass} ${uppercaseClass} ${getPrimaryTextClasses(
                    active.textScale,
                    embedded,
                    Boolean(showSecondary && secondaryText),
                    isLowerThird,
                    textDensity
                  )}`}
                >
                  {primaryText}
                </p>
              )}
              {showSecondary && secondaryText && (
                <p
                  className={`whitespace-pre-line font-medium tracking-[0.03em] [word-spacing:0.06em] ${leadingClass} ${shadowClass} ${uppercaseClass} ${accentTextClass} ${getSecondaryTextClasses(
                    active.textScale,
                    embedded,
                    isLowerThird,
                    textDensity
                  )}`}
                >
                  {secondaryText}
                </p>
              )}
            </div>
          )}
      </motion.div>

      {/* Non-Destructive Quick Live Overlay (e.g. Choir cue, Pastor point, Call to Prayer) */}
      {active.quickTextOverlay?.trim() && (
        <div
          data-testid="projector-quick-text-overlay"
          className={`relative z-20 shrink-0 mt-1 mb-1.5 mx-auto max-w-4xl rounded-xl border px-4 py-2 text-center shadow-xl backdrop-blur-md ${
            isLightPaper
              ? "border-[#1b1815]/25 bg-white/95 text-[#1b1815]"
              : "border-[#e5b567]/60 bg-[#070b14]/95 text-[#faf6ef]"
          } ${embedded ? "text-[8px] px-2 py-0.5 leading-tight" : "text-sm sm:text-base font-semibold"}`}
        >
          <p className="whitespace-pre-line">{active.quickTextOverlay.trim()}</p>
        </div>
      )}

      {/* Optional Non-Intrusive Sanctuary Notice / Nursery Alert Strip */}
      {activeAlertText && (
        <div
          data-testid="projector-alert-banner"
          className={`relative z-20 shrink-0 mb-1.5 mx-auto max-w-5xl flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-center shadow-lg ${
            isLightPaper
              ? "border-[#1D4ED8]/35 bg-[#1D4ED8] text-white"
              : "border-amber-300/45 bg-amber-400 text-slate-950"
          } ${embedded ? "text-[8px] px-2 py-0.5" : "text-xs sm:text-sm font-bold"}`}
        >
          <Bell className={embedded ? "h-2.5 w-2.5 shrink-0" : "h-4 w-4 shrink-0"} aria-hidden="true" />
          <span className="truncate">{activeAlertText}</span>
        </div>
      )}

      {/* Persistent Bottom Bar: Song Title / Counter + Church Attribution (Configurable via footerStyle) */}
      {active.footerStyle !== "hidden" && (
        <div
          className={`relative z-10 shrink-0 flex items-center justify-between gap-3 pt-1.5 ${
            active.footerStyle === "minimal"
              ? ""
              : `border-t ${isLightPaper ? "border-[#1b1815]/12" : "border-white/12"}`
          } ${subtleTextClass} ${embedded ? "text-[9px] sm:text-[10px]" : "text-xs sm:text-sm"}`}
        >
          <div className="min-w-0 flex items-center gap-2 truncate">
            {active.mode === "live" && active.showSlideCounter && totalSlides > 0 && (
              <>
                {active.footerStyle !== "minimal" && (
                  <span className="truncate font-medium">
                    {active.contentKind === "scripture"
                      ? active.songAuthor?.trim() || getProjectorFooterTitle(active)
                      : getProjectorFooterTitle(active)}
                  </span>
                )}
                <span className="font-mono-tabular tabular-nums shrink-0 font-semibold opacity-80">
                  ({String(safeIndex + 1).padStart(2, "0")}/{String(totalSlides).padStart(2, "0")})
                </span>
              </>
            )}
          </div>

          {active.footerStyle !== "minimal" && (
            <span
              data-testid="projector-church-name-footer"
              className={`shrink-0 font-display font-semibold tracking-wide ${
                isLightPaper ? "text-[#1b1815]/85" : accentTextClass
              }`}
            >
              {CHURCH_NAME_DISPLAY}
            </span>
          )}
        </div>
      )}

      {/* Standalone Pre-Fullscreen Helper & Hover Fullscreen Control */}
      {standalone && !isFullscreen && !hintDismissed ? (
        <div
          data-testid="projector-standalone-hint"
          className={`absolute top-4 right-4 z-30 flex items-center gap-2 rounded-xl border border-white/20 bg-slate-950/88 px-3 py-2 text-xs text-slate-100 shadow-2xl backdrop-blur-md transition-opacity duration-300 ${
            hintDimmed ? "opacity-35 group-hover:opacity-100 focus-within:opacity-100" : "opacity-95"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold pr-1.5 border-r border-white/15 font-mono-tabular ${
              sseConnected ? "text-emerald-400" : "text-amber-300"
            }`}
            title={sseConnected ? `Connected to Room ${activeRoomId}` : `Connecting to Room ${activeRoomId}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                sseConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-300"
              }`}
              aria-hidden="true"
            />
            <span>{activeRoomId}</span>
          </span>
          <span className="hidden sm:inline text-slate-300">
            Drag to Screen 2 · Double-click or press
          </span>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label="Enter fullscreen"
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-300 cursor-pointer transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fullscreen (F)</span>
          </button>
          <button
            type="button"
            onClick={() => setHintDismissed(true)}
            aria-label="Hide fullscreen tip"
            className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : standalone ? (
        <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity absolute top-4 right-4 z-30 flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/75 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
          <span className="font-mono-tabular text-[11px] text-white/75 pr-1 border-r border-white/15">
            {activeRoomId}
          </span>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isFullscreen ? "Exit Fullscreen" : "Fullscreen (F)"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
