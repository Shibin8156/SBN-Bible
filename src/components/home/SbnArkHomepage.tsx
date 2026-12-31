import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  Headphones,
  Languages,
  Monitor,
  Music2,
  Radio,
  SlidersHorizontal,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { ArkMode } from "../../lib/ark-nav";
import type { SongsNavCounts } from "../../lib/songs-nav";
import {
  computeScrollChoreography,
  type SanctuaryFocus,
} from "../../lib/ark-scene-config";
import { ArkSanctuaryCanvas } from "./ArkSanctuaryCanvas";
import biblePortalImg from "../../assets/images/ark_portal_bible_1798565445556.jpg";
import songsPortalImg from "../../assets/images/ark_portal_songs_1798565444726.jpg";
import livePortalImg from "../../assets/images/ark_portal_live_1798565445339.jpg";

interface Props {
  locale: Locale;
  songsCounts: SongsNavCounts;
  onSelectArkMode: (mode: ArkMode) => void;
  onResumeBible?: () => void;
  onOpenSbnLive: (tab?: "cues" | "songs" | "bible") => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const VIEWPORT_ONCE = { once: true, amount: 0.14 } as const;

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  onClick: () => void;
  testId: string;
  ariaLabel: string;
  reducedMotion?: boolean;
}

function EditorialTiltCard({
  children,
  className = "",
  onClick,
  testId,
  ariaLabel,
  reducedMotion = false,
}: TiltCardProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);

  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [6, -6]), {
    stiffness: 240,
    damping: 26,
    mass: 0.65,
  });
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-7, 7]), {
    stiffness: 240,
    damping: 26,
    mass: 0.65,
  });

  // Specular amber border highlight following pointer position
  const specularBorder = useMotionTemplate`radial-gradient(360px circle at ${spotX}% ${spotY}%, rgba(229,181,103,0.72), rgba(229,181,103,0.12) 45%, transparent 72%)`;
  const innerSheen = useMotionTemplate`radial-gradient(420px circle at ${spotX}% ${spotY}%, rgba(229,181,103,0.18), transparent 62%)`;

  function handleMouseMove(e: ReactMouseEvent<HTMLButtonElement>) {
    if (reducedMotion) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawX.set(px - 0.5);
    rawY.set(py - 0.5);
    spotX.set(px * 100);
    spotY.set(py * 100);
  }

  function handleMouseLeave() {
    rawX.set(0);
    rawY.set(0);
    spotX.set(50);
    spotY.set(50);
  }

  return (
    <div style={{ perspective: 1200 }} className={className}>
      <motion.button
        ref={ref}
        type="button"
        data-testid={testId}
        aria-label={ariaLabel}
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX: reducedMotion ? 0 : rotateX,
          rotateY: reducedMotion ? 0 : rotateY,
          transformStyle: "preserve-3d",
        }}
        whileTap={{ scale: 0.988 }}
        className="group relative flex h-full w-full flex-col overflow-hidden rounded-[24px] p-px text-left text-[#F5F2EB] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B567]"
      >
        {/* Base subtle hairline border */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[24px] bg-white/[0.09]"
        />
        {/* Dynamic specular amber border highlight on hover */}
        <motion.span
          aria-hidden="true"
          style={{ background: specularBorder }}
          className="pointer-events-none absolute inset-0 rounded-[24px] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Inner charcoal-glass surface */}
        <div className="relative z-10 flex h-full w-full flex-col overflow-hidden rounded-[23px] bg-[#0B111E]">
          {children}
          <motion.span
            aria-hidden="true"
            style={{ background: innerSheen }}
            className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        </div>
      </motion.button>
    </div>
  );
}

type ShowcaseTab = "bible" | "songs" | "live";

export function SbnArkHomepage({
  locale,
  songsCounts,
  onSelectArkMode,
  onResumeBible,
  onOpenSbnLive,
}: Props) {
  const isMl = locale === "ml";
  const [sceneFocus, setSceneFocus] = useState<SanctuaryFocus>("overview");
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseTab>("bible");
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const veilRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", sync);
      return () => mq.removeEventListener("change", sync);
    }
    mq.addListener(sync);
    return () => mq.removeListener(sync);
  }, []);

  // Zero-React-state scroll listener feeding Three.js camera drift + background veil opacity
  useEffect(() => {
    const updateScroll = () => {
      const root = rootRef.current;
      if (!root) return;
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      scrollProgressRef.current = p;
      if (veilRef.current) {
        const choreo = computeScrollChoreography(p, prefersReducedMotion);
        veilRef.current.style.opacity = String(choreo.veilOpacity.toFixed(3));
      }
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, [prefersReducedMotion]);

  const showcaseItems: Array<{
    id: ShowcaseTab;
    index: string;
    label: string;
    kicker: string;
    title: string;
    desc: string;
    points: Array<{ label: string; detail: string; Icon: typeof BookOpenText }>;
    primaryLabel: string;
    secondaryLabel?: string;
    image: string;
    imageAlt: string;
    onPrimary: () => void;
    onSecondary?: () => void;
  }> = [
    {
      id: "bible",
      index: "01",
      label: isMl ? "SBN ബൈബിൾ" : "SBN Bible",
      kicker: isMl ? "01 · SBN ബൈബിൾ · 66 പുസ്തകങ്ങൾ" : "01 · SBN Bible · 66 Books",
      title: isMl
        ? "വക്ര 66-പുസ്തക ഷെൽഫും സമാന്തര വായനയും."
        : "Curved 66-book shelf, parallel reader & lock-screen audio.",
      desc: isMl
        ? "മലയാളവും ഇംഗ്ലീഷും ഉൾപ്പെടെ 13 വിവർത്തനങ്ങൾ ഒരേ സ്ക്രീനിൽ വായിക്കാനും ഓഫ്‌ലൈനായി തുടരാനും."
        : "Browse every canonical book on the signature left-right curved shelf, read 13 English & Malayalam translations side by side, and play continuous narration.",
      points: [
        {
          label: isMl ? "സമാന്തര വിവർത്തനങ്ങൾ" : "13 Aligned Translations",
          detail: isMl ? "IRVMAL, WEB, KJV എന്നിവയടക്കം" : "English & Malayalam side by side",
          Icon: Languages,
        },
        {
          label: isMl ? "തുടർച്ചയായ ഓഡിയോ" : "Lock-Screen Chapter Audio",
          detail: isMl ? "മീഡിയ നിയന്ത്രണത്തോടെ" : "Continuous background playback",
          Icon: Headphones,
        },
      ],
      primaryLabel: isMl ? "SBN ബൈബിൾ തുറക്കുക" : "Open SBN Bible",
      secondaryLabel: isMl ? "SBN ലൈവ്" : "Launch SBN Live",
      image: biblePortalImg,
      imageAlt: "Open Bible resting on a dark walnut and brass lectern in warm sanctuary light",
      onPrimary: () => onSelectArkMode("bible"),
      onSecondary: () => onOpenSbnLive("bible"),
    },
    {
      id: "songs",
      index: "02",
      label: isMl ? "SBN ഗാനങ്ങൾ" : "SBN Songs",
      kicker: isMl ? "02 · SBN ഗാനങ്ങൾ · 4,936 ഗീതങ്ങൾ" : "02 · SBN Songs · 4,936 Songs",
      title: isMl
        ? "4,936 ആരാധന ഗാനങ്ങൾ, സ്കെയിൽ മാറ്റം, മംഗ്ലീഷ് തിരച്ചിൽ."
        : "4,936 bilingual worship songs engineered for stage speed.",
      desc: isMl
        ? "മലയാളം, സൺഡേ സ്കൂൾ, ഇംഗ്ലീഷ് ഗാനങ്ങൾ നിമിഷനേരത്തിൽ തിരഞ്ഞു കീ മാറ്റി വായിക്കാം."
        : "Search Malayalam hymns, Sunday School choruses, and English classics with live key transpose, guitar capo shapes, and hands-free auto-scroll.",
      points: [
        {
          label: isMl ? "വേഗത്തിലുള്ള തിരച്ചിൽ" : "Instant Manglish Search",
          detail: isMl ? `${songsCounts.savedCount} സൂക്ഷിച്ച ഗാനങ്ങൾ` : `${songsCounts.savedCount} saved favorites ready offline`,
          Icon: Music2,
        },
        {
          label: isMl ? "ലൈവ് കീ & കാപ്പോ" : "Key Transpose & Capo",
          detail: isMl ? "-6 മുതൽ +6 സെമിടോൺ വരെ" : "Real-time chord & key shifting",
          Icon: SlidersHorizontal,
        },
      ],
      primaryLabel: isMl ? "SBN ഗാനങ്ങൾ തുറക്കുക" : "Open SBN Songs",
      secondaryLabel: isMl ? "SBN ലൈവ്" : "Launch SBN Live",
      image: songsPortalImg,
      imageAlt: "Minimalist worship stage with warm amber spotlights and acoustic timber walls",
      onPrimary: () => onSelectArkMode("songs"),
      onSecondary: () => onOpenSbnLive("songs"),
    },
    {
      id: "live",
      index: "03",
      label: isMl ? "SBN ലൈവ്" : "SBN Live",
      kicker: isMl ? "03 · SBN ലൈവ് · 4 ഫീഡുകൾ" : "03 · SBN Live · 4 Synced Feeds",
      title: isMl
        ? "ഓഡിയൻസ്, സ്റ്റേജ്, OBS, ഫോൺ റിമോട്ട് എന്നിവ ഒറ്റ കൺസോളിൽ."
        : "Synchronized church projection across four live displays.",
      desc: isMl
        ? "ബൈബിൾ വാക്യങ്ങളും ഗാനവരികളും തത്സമയം പ്രേക്ഷക സ്ക്രീനിലേക്കും സ്ട്രീമിലേക്കും നൽകാം."
        : "Operate Audience 16:9, Stage Monitor, Broadcast/OBS overlays, and Phone Remote with Black, Clear, and Logo safety controls.",
      points: [
        {
          label: isMl ? "4 ലൈവ് സ്ക്രീനുകൾ" : "Four Output Feeds",
          detail: isMl ? "ഓഡിയൻസ്, സ്റ്റേജ്, OBS, റിമോട്ട്" : "Audience, Stage, OBS & Remote",
          Icon: Monitor,
        },
        {
          label: isMl ? "വേഗത്തിലുള്ള സേവന ക്യൂ" : "Unified Cue Queue",
          detail: isMl ? "വാക്യവും പാട്ടും ഒരിടത്ത്" : "Reorder, pin, and send live",
          Icon: Radio,
        },
      ],
      primaryLabel: isMl ? "SBN ലൈവ് തുറക്കുക" : "Open SBN Live",
      secondaryLabel: isMl ? "സ്റ്റുഡിയോ തുറക്കുക" : "Open Full Studio",
      image: livePortalImg,
      imageAlt: "Dark broadcast control booth overlooking a glowing timber sanctuary auditorium",
      onPrimary: () => onSelectArkMode("live"),
      onSecondary: () => onOpenSbnLive("cues"),
    },
  ];

  const currentShowcase =
    showcaseItems.find((item) => item.id === activeShowcase) || showcaseItems[0];

  return (
    <div
      ref={rootRef}
      data-testid="ark-mode-ark-panel"
      className="relative isolate min-h-screen overflow-x-clip bg-[#070B14] text-[#F5F2EB]"
    >
      {/* PERSISTENT FULL-BLEED 3D THREE.JS BACKDROP (zero React re-renders on scroll) */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="pointer-events-auto h-full w-full">
          <ArkSanctuaryCanvas
            focus={sceneFocus}
            scrollProgressRef={scrollProgressRef}
            reducedMotion={prefersReducedMotion}
          />
        </div>
        {/* Subtle radial ambient lighting pools (warm amber sanctuary crest + deep sapphire depth) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 52% 46% at 72% 28%, rgba(229,181,103,0.09) 0%, transparent 65%), radial-gradient(ellipse 56% 52% at 14% 78%, rgba(45,86,168,0.12) 0%, transparent 68%)",
          }}
        />
        {/* Calibrated dark veil increasing smoothly on scroll so editorial sections stay ultra-legible */}
        <div
          ref={veilRef}
          aria-hidden="true"
          style={{ opacity: 0.08 }}
          className="pointer-events-none absolute inset-0 bg-[#070B14]"
        />
      </div>

      {/* FOREGROUND EDITORIAL FILM LAYERS */}
      <div className="relative z-10 pointer-events-none">
        {/* CHAPTER 01 — FULL-VIEWPORT HERO MONUMENT */}
        <section
          aria-label={isMl ? "SBN ആർക്ക് 3D ഹീറോ" : "SBN Ark Interactive 3D Sanctuary"}
          className="relative flex min-h-[calc(100svh-52px)] md:min-h-[calc(100svh-58px)] w-full flex-col justify-between overflow-hidden"
        >
          {/* Strong directional left-to-right dark scrim behind left hero copy (desktop & mobile) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070B14]/98 via-[#070B14]/78 via-[46%] to-transparent max-lg:bg-gradient-to-b max-lg:from-[#070B14]/96 max-lg:via-[#070B14]/70 max-lg:to-[#070B14]/92"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#070B14] via-[#070B14]/70 to-transparent"
          />

          <div className="relative mx-auto flex w-full flex-1 max-w-[1440px] flex-col justify-between px-4 sm:px-6 lg:px-10 pt-10 pb-8 sm:pt-14 md:pt-20 md:pb-12">
            {/* Upper-Left Monumental Editorial Copy */}
            <div className="max-w-[36rem] space-y-5 md:space-y-6 pointer-events-auto">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, ease: EASE_OUT }}
                className="flex items-center gap-2 text-xs font-medium tracking-[0.2em] uppercase text-[#E5B567]"
              >
                <span>{isMl ? "SBN ആർക്ക്" : "SBN Ark"}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="text-[#CBD5E1]">
                  {isMl ? "വചനം · ആരാധന · ലൈവ്" : "Scripture · Worship · Live"}
                </span>
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.58, delay: 0.06, ease: EASE_OUT }}
                className={`font-editorial-serif font-medium tracking-[-0.028em] text-[#F5F2EB] leading-[1.02] text-balance ${
                  isMl
                    ? "scripture-serif-ml text-3xl sm:text-5xl lg:text-[3.75rem]"
                    : "text-[2.65rem] sm:text-[3.65rem] lg:text-[4.65rem]"
                }`}
              >
                {isMl ? (
                  "വചനവും ആരാധനയും ലൈവ് പ്രകാശവും ഒരുമിക്കുന്നു."
                ) : (
                  <>
                    Where Scripture, Worship &amp;{" "}
                    <em className="italic font-normal text-[#F0CE8C]">
                      Live Light Meet.
                    </em>
                  </>
                )}
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.14, ease: EASE_OUT }}
                className="max-w-lg text-sm sm:text-base text-[#B6C0D2] leading-relaxed"
              >
                {isMl
                  ? "66 ബൈബിൾ പുസ്തകങ്ങൾ, 13 വിവർത്തനങ്ങൾ, 4,936 മലയാളം-ഇംഗ്ലീഷ് ഗാനങ്ങൾ, 4-സ്ക്രീൻ സഭാ ലൈവ് പ്രൊജക്ഷൻ — ഒരൊറ്റ അനുഭവത്തിൽ."
                  : "66 Bible books across 13 versions, 4,936 English & Malayalam worship songs, and 4 synced live projection feeds inside one serene sanctuary."}
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.22, ease: EASE_OUT }}
                className="flex flex-wrap items-center gap-2.5 pt-1"
              >
                <button
                  type="button"
                  data-testid="ark-hero-bible-btn"
                  onClick={() => onSelectArkMode("bible")}
                  className="sbn-btn-sheen inline-flex h-11 items-center gap-2.5 rounded-xl bg-[#E5B567] px-5 text-sm font-bold text-[#070B14] shadow-[0_14px_34px_-10px_rgba(229,181,103,0.48)] hover:bg-[#EFC379] active:scale-[0.985] whitespace-nowrap cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B567]"
                >
                  <BookOpenText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isMl ? "SBN ബൈബിൾ തുറക്കുക" : "Open SBN Bible"}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="ark-hero-songs-btn"
                  onClick={() => onSelectArkMode("songs")}
                  className="ark-charcoal-glass inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#F5F2EB] hover:border-[#E5B567]/60 hover:bg-[#131E34]/85 whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Music2 className="h-4 w-4 text-[#E5B567] shrink-0" aria-hidden="true" />
                  <span>{isMl ? "SBN ഗാനങ്ങൾ" : "SBN Songs"}</span>
                </button>

                <button
                  type="button"
                  data-testid="ark-hero-live-btn"
                  onClick={() => onSelectArkMode("live")}
                  className="ark-charcoal-glass inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#CBD5E1] hover:border-[#E5B567]/55 hover:text-[#F5F2EB] whitespace-nowrap cursor-pointer transition-colors"
                >
                  <Radio className="h-4 w-4 text-[#E5B567] shrink-0" aria-hidden="true" />
                  <span>{isMl ? "SBN ലൈവ്" : "SBN Live"}</span>
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CHAPTER 02 — THREE WORLDS, ONE SANCTUARY (3D TILT PORTAL GALLERY) */}
        <section
          id="ark-portals"
          aria-label={isMl ? "SBN ആർക്ക് വിഭാഗങ്ങൾ" : "Explore SBN Ark"}
          className="relative mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 pt-20 pb-12 sm:pt-28 sm:pb-16 pointer-events-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12"
          >
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#E5B567]">
                {isMl ? "അദ്ധ്യായം 02 · മൂന്ന് ലോകങ്ങൾ" : "Chapter 02 · Three Worlds"}
              </p>
              <h2 className="font-editorial-serif text-3xl sm:text-5xl lg:text-[3.25rem] font-medium tracking-[-0.025em] text-[#F5F2EB] leading-[1.06] text-balance">
                {isMl ? (
                  "വായന, ആരാധന, ലൈവ് പ്രൊജക്ഷൻ എന്നിവയിലേക്ക് കടക്കുക."
                ) : (
                  <>
                    Enter Bible, Songs, or{" "}
                    <em className="italic font-normal text-[#F0CE8C]">
                      Live Projection.
                    </em>
                  </>
                )}
              </h2>
            </div>

            {onResumeBible && (
              <button
                type="button"
                onClick={onResumeBible}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E5B567] hover:text-[#F0C982] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <span>{isMl ? "നേരിട്ട് വായന തുടരുക" : "Jump straight to Reader"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </motion.div>

          <div className="grid gap-5 lg:grid-cols-12 items-stretch">
            {/* Portal 01: SBN Bible */}
            <EditorialTiltCard
              testId="ark-portal-bible-card"
              ariaLabel={isMl ? "SBN ബൈബിൾ തുറക്കുക" : "Open SBN Bible"}
              onClick={() => onSelectArkMode("bible")}
              reducedMotion={prefersReducedMotion}
              className="lg:col-span-6 min-h-[380px] sm:min-h-[440px]"
            >
              <img
                src={biblePortalImg}
                alt="Open Bible illuminated by warm amber light on a dark walnut lectern"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B14]/96 via-[#070B14]/52 to-[#070B14]/18"
              />
              <div className="relative z-10 mt-auto p-6 sm:p-8 space-y-3">
                <div className="flex items-center gap-2 text-xs text-[#E5B567]">
                  <span className="font-mono-tabular">01</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isMl ? "66 പുസ്തകങ്ങൾ · 13 വിവർത്തനങ്ങൾ" : "66 Books · 13 Versions"}
                  </span>
                </div>
                <h3 className="font-editorial-serif text-3xl sm:text-[2.1rem] font-medium tracking-[-0.02em] text-[#F5F2EB] leading-tight">
                  {isMl ? "SBN ബൈബിൾ" : "SBN Bible"}
                </h3>
                <p className="max-w-md text-sm text-[#CBD5E1] leading-relaxed">
                  {isMl
                    ? "66 പുസ്തകങ്ങളുടെ വക്ര ഷെൽഫ്, സമാന്തര വായന, ദൈനംദിന വചന കാർഡ്, തുടർച്ചയായ ഓഡിയോ."
                    : "Home to the curved 66-book shelf, English & Malayalam parallel reader, Daily Verse cinema card, and lock-screen audio."}
                </p>
                <span className="inline-flex items-center gap-1.5 pt-1 text-sm font-semibold text-[#E5B567]">
                  <span>{isMl ? "വക്ര ഷെൽഫ് തുറക്കുക" : "Enter 66-Book Shelf"}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </EditorialTiltCard>

            {/* Portal 02: SBN Songs */}
            <EditorialTiltCard
              testId="ark-portal-songs-card"
              ariaLabel={isMl ? "SBN ഗാനങ്ങൾ തുറക്കുക" : "Open SBN Songs"}
              onClick={() => onSelectArkMode("songs")}
              reducedMotion={prefersReducedMotion}
              className="lg:col-span-3 min-h-[340px] sm:min-h-[440px]"
            >
              <img
                src={songsPortalImg}
                alt="Sanctuary worship stage illuminated by warm amber beams"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B14]/96 via-[#070B14]/52 to-[#070B14]/14"
              />
              <div className="relative z-10 mt-auto p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-[#E5B567]">
                  <span className="font-mono-tabular">02</span>
                  <span aria-hidden="true">·</span>
                  <span>{isMl ? "4,936 ഗാനങ്ങൾ" : "4,936 Songs"}</span>
                </div>
                <h3 className="font-editorial-serif text-[1.85rem] font-medium tracking-[-0.02em] text-[#F5F2EB] leading-tight">
                  {isMl ? "SBN ഗാനങ്ങൾ" : "SBN Songs"}
                </h3>
                <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                  {isMl
                    ? "മലയാളം, സൺഡേ സ്കൂൾ, ഇംഗ്ലീഷ് ഗാനങ്ങളും കീ മാറ്റവും."
                    : "Bilingual lyrics, Manglish search, live transpose & capo."}
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-[#E5B567]">
                  <span>{isMl ? "ഗാനങ്ങൾ തുറക്കുക" : "Browse Songbook"}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </EditorialTiltCard>

            {/* Portal 03: SBN Live */}
            <EditorialTiltCard
              testId="ark-portal-live-card"
              ariaLabel={isMl ? "SBN ലൈവ് തുറക്കുക" : "Open SBN Live"}
              onClick={() => onSelectArkMode("live")}
              reducedMotion={prefersReducedMotion}
              className="lg:col-span-3 min-h-[340px] sm:min-h-[440px]"
            >
              <img
                src={livePortalImg}
                alt="Darkened broadcast booth overlooking a glowing timber sanctuary auditorium"
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070B14]/96 via-[#070B14]/52 to-[#070B14]/16"
              />
              <div className="relative z-10 mt-auto p-6 space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-[#E5B567]">
                  <span className="font-mono-tabular">03</span>
                  <span aria-hidden="true">·</span>
                  <span>{isMl ? "4 ലൈവ് ഫീഡുകൾ" : "4 Synced Feeds"}</span>
                </div>
                <h3 className="font-editorial-serif text-[1.85rem] font-medium tracking-[-0.02em] text-[#F5F2EB] leading-tight">
                  {isMl ? "SBN ലൈവ്" : "SBN Live"}
                </h3>
                <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                  {isMl
                    ? "സഭാ പ്രൊജക്ഷൻ, സ്റ്റേജ്, OBS, ഫോൺ റിമോട്ട് നിയന്ത്രണം."
                    : "Audience 16:9, Stage Monitor, OBS overlay & live queue."}
                </p>
                <span className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-[#E5B567]">
                  <span>{isMl ? "കൺസോൾ തുറക്കുക" : "Open Live Console"}</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </EditorialTiltCard>
          </div>
        </section>

        {/* CHAPTER 03 — INTERACTIVE STAGE DECK */}
        <section
          aria-label={isMl ? "ആർക്ക് അനുഭവത്തിന്റെ ആഴം" : "Interactive Platform Showcase"}
          className="relative mx-auto max-w-[1380px] px-4 sm:px-6 lg:px-10 pt-10 pb-20 sm:pt-14 sm:pb-24 pointer-events-auto"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#E5B567]">
                {isMl ? "അദ്ധ്യായം 03 · പ്രവർത്തനരീതി" : "Chapter 03 · In Practice"}
              </p>
              <h2 className="font-editorial-serif text-3xl sm:text-4xl font-medium tracking-[-0.024em] text-[#F5F2EB]">
                {isMl ? (
                  "സേവനത്തിന്റെ ഓരോ നിമിഷത്തിനും"
                ) : (
                  <>
                    Built for Every Moment of{" "}
                    <em className="italic font-normal text-[#F0CE8C]">
                      Study &amp; Worship
                    </em>
                  </>
                )}
              </h2>
            </div>

            <div
              role="tablist"
              aria-label={isMl ? "ആർക്ക് വിഭാഗങ്ങൾ" : "Showcase pillars"}
              className="ark-charcoal-glass inline-flex items-center gap-1 rounded-xl p-1"
            >
              {showcaseItems.map((item) => {
                const active = activeShowcase === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveShowcase(item.id);
                      setSceneFocus(item.id);
                    }}
                    className={`relative h-9 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "text-[#070B14]"
                        : "text-[#B6C0D2] hover:text-[#F5F2EB]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="ark-showcase-active-pill"
                        transition={{ duration: 0.26, ease: EASE_OUT }}
                        className="absolute inset-0 rounded-lg bg-[#E5B567]"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="ark-charcoal-glass rounded-[26px] p-6 sm:p-9">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentShowcase.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                className="grid gap-7 lg:grid-cols-12 items-center"
              >
                <div className="lg:col-span-6 space-y-5">
                  <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#E5B567]">
                    {currentShowcase.kicker}
                  </p>
                  <h3 className="font-editorial-serif text-2xl sm:text-[2.25rem] font-medium tracking-[-0.022em] text-[#F5F2EB] leading-[1.12] text-balance">
                    {currentShowcase.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#B6C0D2] leading-relaxed">
                    {currentShowcase.desc}
                  </p>

                  <div className="grid gap-4 sm:grid-cols-2 pt-1">
                    {currentShowcase.points.map(({ label, detail, Icon }) => (
                      <div
                        key={label}
                        className="flex items-start gap-3 border-t border-white/[0.1] pt-3.5"
                      >
                        <Icon
                          className="h-4 w-4 text-[#E5B567] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F5F2EB]">
                            {label}
                          </p>
                          <p className="text-xs text-[#9BA7BE]">{detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={currentShowcase.onPrimary}
                      className="sbn-btn-sheen inline-flex h-11 items-center gap-2 rounded-xl bg-[#E5B567] px-5 text-sm font-bold text-[#070B14] hover:bg-[#EFC379] cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <span>{currentShowcase.primaryLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {currentShowcase.onSecondary && currentShowcase.secondaryLabel && (
                      <button
                        type="button"
                        onClick={currentShowcase.onSecondary}
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/[0.16] bg-white/[0.04] px-4 text-sm font-semibold text-[#F5F2EB] hover:border-[#E5B567]/60 hover:bg-white/[0.09] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Radio className="h-4 w-4 text-[#E5B567] shrink-0" aria-hidden="true" />
                        <span>{currentShowcase.secondaryLabel}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/[0.1] bg-[#070B14]">
                    <img
                      src={currentShowcase.image}
                      alt={currentShowcase.imageAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>

      </div>
    </div>
  );
}
