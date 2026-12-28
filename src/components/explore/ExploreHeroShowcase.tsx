import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  GitBranch,
  Image as ImageIcon,
  Languages,
  Landmark,
  Layers,
  LayoutGrid,
  MapPin,
  Search,
  Shuffle,
  Users,
} from "lucide-react";
import type { ExploreSection, Locale } from "../../types/bible";
import {
  EXPLORE_MODULE_META,
  formatExploreModuleCount,
  getAdjacentExploreSection,
  type ExploreArchiveCounts,
} from "../../lib/explore-hub";

import archiveHeroImg from "../../assets/images/explore_archive_hero_1798279225107.jpg";
import constellationScrollsImg from "../../assets/images/explore_constellation_scrolls_1798279224916.jpg";
import geographyCompassImg from "../../assets/images/explore_geography_compass_1798279227633.jpg";
import timelineAstrolabeImg from "../../assets/images/explore_timeline_astrolabe_1798279225736.jpg";
import covenantScrollImg from "../../assets/images/pattern_covenant_scroll_1794939188746.jpg";
import kingDavidHarpImg from "../../assets/images/char_king_david_harp_1794761048316.jpg";
import romanEpistleImg from "../../assets/images/explore_roman_epistle_1795367767822.jpg";
import passoverTableImg from "../../assets/images/topic_passover_table_1794939188635.jpg";
import secondTempleImg from "../../assets/images/reconstruction_second_temple_1794744526292.jpg";
import qumranCavesImg from "../../assets/images/gallery_dead_sea_qumran_1794945019031.jpg";
import synagogueBimahImg from "../../assets/images/explore_synagogue_bimah_1795367767739.jpg";

interface ExploreHeroShowcaseProps {
  locale: Locale;
  title: string;
  sectionTabs: Array<{ id: ExploreSection; label: string }>;
  activeSection: ExploreSection;
  onChangeSection: (section: ExploreSection) => void;
  onJumpToWorkspace: () => void;
  onSurpriseBook: () => void;
  counts: ExploreArchiveCounts;
}

const SECTION_ICONS: Record<ExploreSection, typeof BookOpen> = {
  books: BookOpen,
  patterns: Layers,
  characters: Users,
  places: MapPin,
  languages: Languages,
  crossrefs: GitBranch,
  timeline: Clock,
  topics: Landmark,
  visuals: ImageIcon,
  quizzes: Award,
  search: Search,
};

const SECTION_IMAGES: Record<ExploreSection, string> = {
  books: archiveHeroImg,
  patterns: covenantScrollImg,
  languages: constellationScrollsImg,
  places: geographyCompassImg,
  timeline: timelineAstrolabeImg,
  characters: kingDavidHarpImg,
  crossrefs: romanEpistleImg,
  topics: passoverTableImg,
  visuals: secondTempleImg,
  quizzes: synagogueBimahImg,
  search: qumranCavesImg,
};

export function ExploreHeroShowcase({
  locale,
  title,
  sectionTabs,
  activeSection,
  onChangeSection,
  onJumpToWorkspace,
  onSurpriseBook,
  counts,
}: ExploreHeroShowcaseProps) {
  const isMl = locale === "ml";
  const reducedMotion = useReducedMotion();
  const [hubExpanded, setHubExpanded] = useState(true);
  const tabBarRef = useRef<HTMLDivElement | null>(null);

  const labelFor = (id: ExploreSection) =>
    sectionTabs.find((t) => t.id === id)?.label || id;

  const handleSelectModule = (id: ExploreSection) => {
    onChangeSection(id);
    window.setTimeout(() => {
      onJumpToWorkspace();
    }, 80);
  };

  const leadModule = EXPLORE_MODULE_META[0];
  const bentoModules = EXPLORE_MODULE_META.filter((m) => m.featuredTier === "bento");
  const compactModules = EXPLORE_MODULE_META.filter((m) => m.featuredTier === "compact");

  const archiveMetrics = [
    {
      id: "books" as const,
      icon: BookOpen,
      value: counts.books,
      label: isMl ? "പുസ്തകങ്ങൾ" : "Books",
    },
    {
      id: "patterns" as const,
      icon: Layers,
      value: counts.patterns,
      label: isMl ? "പഠനങ്ങൾ" : "Patterns",
    },
    {
      id: "characters" as const,
      icon: Users,
      value: counts.characters,
      label: isMl ? "വ്യക്തികൾ" : "Characters",
    },
    {
      id: "places" as const,
      icon: MapPin,
      value: counts.places,
      label: isMl ? "സ്ഥലങ്ങൾ" : "Places",
    },
    {
      id: "languages" as const,
      icon: Languages,
      value: counts.languages,
      label: isMl ? "മൂലപദങ്ങൾ" : "Root Words",
    },
    {
      id: "visuals" as const,
      icon: ImageIcon,
      value: counts.visuals,
      label: isMl ? "ചിത്രങ്ങൾ" : "Plates",
    },
  ];

  const scrollTabsBy = (delta: number) => {
    tabBarRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Dramatic Museum Research Atrium Hero */}
      <motion.section
        aria-label={isMl ? "ഗവേഷണ ശേഖരം" : "Explore archive showcase"}
        initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-[26px] sm:rounded-[30px] border border-[#1b1815]/12 dark:border-white/12 bg-[#161310] shadow-[0_24px_60px_-24px_rgba(27,24,21,0.42)]"
      >
        {/* Animated Background Plate */}
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={archiveHeroImg}
            alt="Sunlit travertine biblical research atrium with armillary sphere and scroll jars"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            className={`h-full w-full object-cover object-center opacity-88 ${
              reducedMotion ? "" : "explore-ken-burns"
            }`}
          />
          {/* Rich directional scrim for crisp WCAG AA contrast */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0e0c09]/92 via-[#15120e]/76 to-[#15120e]/38"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0e0c09]/88 via-transparent to-[#0e0c09]/22"
          />
        </div>

        {/* Animated Celestial Armillary SVG Graphics (Zero text clutter) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 360"
          fill="none"
          className={`pointer-events-none hidden md:block absolute -right-12 -top-12 h-[340px] w-[340px] text-[#e4c68e]/30 ${
            reducedMotion ? "" : "explore-orbit-slow"
          }`}
        >
          <circle cx="180" cy="180" r="158" stroke="currentColor" strokeWidth="0.9" strokeDasharray="3 6" />
          <circle cx="180" cy="180" r="124" stroke="currentColor" strokeWidth="0.8" />
          <ellipse cx="180" cy="180" rx="158" ry="62" stroke="currentColor" strokeWidth="0.75" transform="rotate(-24 180 180)" />
          <ellipse cx="180" cy="180" rx="158" ry="62" stroke="currentColor" strokeWidth="0.75" transform="rotate(34 180 180)" />
          <circle cx="180" cy="22" r="4" fill="#e4c68e" fillOpacity="0.65" />
          <circle cx="304" cy="180" r="3.2" fill="#e4c68e" fillOpacity="0.55" />
          <circle cx="180" cy="304" r="2.8" fill="#e4c68e" fillOpacity="0.45" />
        </svg>

        {/* Bottom Brass Accent Hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#d4b47b]/80 to-transparent"
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 p-5 sm:p-7 lg:px-9 lg:py-7">
          <div className="max-w-2xl space-y-2.5">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e4c68e]">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isMl
                  ? "വേദപുസ്തക ഗവേഷണ ആർക്കൈവ്"
                  : "Biblical Research Archives"}
              </span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#faf7f2] leading-[1.08] tracking-tight text-balance drop-shadow-xs">
              {title}
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-[#e6dfd4]/92 max-w-xl">
              {isMl
                ? "കൈയെഴുത്തുപ്രതികൾ, ചരിത്രസ്ഥലങ്ങൾ, ഹീബ്രു-ഗ്രീക്ക് മൂലപദങ്ങൾ, ഉടമ്പടി മാതൃകകൾ, സംവേദനാത്മക ചിത്രശേഖരം എന്നിവ ഒരൊറ്റ ഗവേഷണ ഇടത്തിൽ."
                : "Walk through manuscripts, sacred geography, Hebrew and Greek word roots, cross-testament patterns, timelines, and visual plates."}
            </p>
          </div>

          {/* Primary Action Buttons with Icons */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-testid="explore-cta-books"
              onClick={() => handleSelectModule("books")}
              className="group inline-flex items-center gap-2 rounded-full bg-[#f3efe8] text-[#1b1815] px-5 py-2.5 text-xs sm:text-sm font-semibold shadow-sm hover:bg-[#ffffff] active:scale-[0.98] cursor-pointer transition-all whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-4 w-4 text-[#9a743b]" aria-hidden="true" />
              <span>{isMl ? "66 പുസ്തകങ്ങൾ" : "Browse 66 Books"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="explore-cta-search"
              onClick={() => handleSelectModule("search")}
              className="inline-flex items-center gap-2 rounded-full border border-[#f3efe8]/30 bg-[#1b1815]/60 backdrop-blur-md text-[#faf7f2] px-4 py-2.5 text-xs sm:text-sm font-semibold hover:border-[#e4c68e] hover:bg-[#1b1815]/82 active:scale-[0.98] cursor-pointer transition-all whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4 text-[#e4c68e]" aria-hidden="true" />
              <span>{isMl ? "ആർക്കൈവ് തിരയുക" : "Search Archive"}</span>
            </button>

            <button
              type="button"
              data-testid="explore-cta-random"
              onClick={onSurpriseBook}
              className="inline-flex items-center gap-2 rounded-full border border-[#f3efe8]/25 bg-[#1b1815]/52 backdrop-blur-md text-[#faf7f2] px-4 py-2.5 text-xs sm:text-sm font-semibold hover:border-[#e4c68e] hover:bg-[#1b1815]/76 active:scale-[0.98] cursor-pointer transition-all whitespace-nowrap shrink-0"
            >
              <Shuffle className="h-4 w-4 text-[#e4c68e]" aria-hidden="true" />
              <span>{isMl ? "അടുത്തത് കണ്ടെത്തുക" : "Surprise Book"}</span>
            </button>

            <button
              type="button"
              data-testid="explore-cta-quiz"
              onClick={() => handleSelectModule("quizzes")}
              className="inline-flex items-center gap-2 rounded-full border border-[#f3efe8]/25 bg-[#1b1815]/52 backdrop-blur-md text-[#faf7f2] px-4 py-2.5 text-xs sm:text-sm font-semibold hover:border-[#e4c68e] hover:bg-[#1b1815]/76 active:scale-[0.98] cursor-pointer transition-all whitespace-nowrap shrink-0"
            >
              <Award className="h-4 w-4 text-[#e4c68e]" aria-hidden="true" />
              <span>{isMl ? "ക്വിസ് ആരംഭിക്കുക" : "Take Quiz"}</span>
            </button>

            <button
              type="button"
              data-testid="explore-hub-toggle"
              aria-expanded={hubExpanded}
              onClick={() => setHubExpanded((prev) => !prev)}
              className="sm:ml-auto inline-flex items-center gap-1.5 rounded-full border border-[#f3efe8]/22 bg-[#1b1815]/48 backdrop-blur-md text-[#e6dfd4] px-3.5 py-2 text-xs font-semibold hover:text-white hover:border-[#e4c68e]/65 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {hubExpanded
                  ? isMl
                    ? "ഗാലറി മറയ്ക്കുക"
                    : "Hide Visual Hub"
                  : isMl
                    ? "ഗാലറി കാണിക്കുക"
                    : "Show Visual Hub"}
              </span>
              {hubExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Real Live Archive Counts Ribbon (Unboxed hairline grid, tabular figures) */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 pt-3.5 border-t border-[#f3efe8]/15">
            {archiveMetrics.map((metric) => {
              const Icon = metric.icon;
              const isCurrent = activeSection === metric.id;
              return (
                <button
                  key={metric.id}
                  type="button"
                  onClick={() => handleSelectModule(metric.id)}
                  className={`group flex flex-col items-start gap-0.5 text-left rounded-xl px-2 py-1.5 -mx-2 transition-colors cursor-pointer ${
                    isCurrent
                      ? "bg-[#f3efe8]/14"
                      : "hover:bg-[#f3efe8]/9"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[#e4c68e]">
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-mono-tabular tabular-nums text-lg sm:text-xl font-bold text-[#faf7f2] leading-none">
                      {metric.value}
                    </span>
                  </div>
                  <span className="text-[11px] font-medium text-[#d6cec2] group-hover:text-white transition-colors truncate w-full">
                    {metric.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* 2. Collapsible Animated Visual Module Bento Launcher */}
      <AnimatePresence initial={false}>
        {hubExpanded && (
          <motion.section
            key="explore-visual-hub"
            aria-label={isMl ? "പഠന വിഭാഗങ്ങൾ" : "Explore archive modules"}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="space-y-3 pt-0.5">
              {/* Top Featured Bento Row: 1 Tall Lead Plate + 4 Visual Sub-Cards */}
              <div className="grid gap-3 lg:grid-cols-12 items-stretch">
                {/* Lead Card: 66 Books */}
                {(() => {
                  const LeadIcon = SECTION_ICONS[leadModule.id];
                  const isActive = activeSection === leadModule.id;
                  return (
                    <motion.button
                      type="button"
                      data-testid={`explore-card-${leadModule.id}`}
                      whileHover={reducedMotion ? undefined : { y: -3 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => handleSelectModule(leadModule.id)}
                      className={`explore-card-sheen group relative lg:col-span-5 min-h-[212px] lg:min-h-[248px] overflow-hidden rounded-[24px] text-left cursor-pointer border transition-all ${
                        isActive
                          ? "border-[#9a743b] dark:border-[#e4c68e] ring-2 ring-[#9a743b]/30 dark:ring-[#e4c68e]/30 shadow-md"
                          : "border-[#1b1815]/12 dark:border-white/12 hover:border-[#9a743b]/70 dark:hover:border-[#d4b47b]/70 shadow-sm"
                      }`}
                    >
                      <img
                        src={constellationScrollsImg}
                        alt="Open Hebrew and Greek manuscripts with brass dividers and lapis inkwell"
                        referrerPolicy="no-referrer"
                        loading="eager"
                        decoding="async"
                        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#0d0b09]/95 via-[#0d0b09]/48 to-[#0d0b09]/42"
                      />
                      <div className="relative z-10 flex h-full flex-col justify-between p-5 text-[#faf7f2]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0d0b09]/62 border border-[#f3efe8]/24 backdrop-blur-md text-[#e4c68e] shadow-xs transition-transform duration-300 group-hover:scale-105">
                            <LeadIcon className="h-5 w-5" aria-hidden="true" />
                          </span>
                          <span className="inline-flex items-center rounded-full bg-[#0d0b09]/62 border border-[#f3efe8]/18 backdrop-blur-md px-2.5 py-1 font-mono-tabular text-[11px] font-semibold tracking-[0.1em] uppercase text-[#f4dfaf]">
                            {leadModule.index} · {formatExploreModuleCount(leadModule.id, counts, locale)}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-end justify-between gap-3">
                            <h2 className="font-display text-2xl sm:text-[1.6rem] font-bold leading-tight text-balance">
                              {labelFor(leadModule.id)}
                            </h2>
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3efe8] text-[#1b1815] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#e6dfd4]/92 max-w-sm leading-snug">
                            {isMl ? leadModule.subtitleMl : leadModule.subtitleEn}
                          </p>
                        </div>
                      </div>
                    </motion.button>
                  );
                })()}

                {/* 2x2 Visual Plates Grid: Patterns, Languages, Places, Timeline */}
                <div className="lg:col-span-7 grid gap-3 sm:grid-cols-2">
                  {bentoModules.map((mod) => {
                    const Icon = SECTION_ICONS[mod.id];
                    const isActive = activeSection === mod.id;
                    return (
                      <motion.button
                        key={mod.id}
                        type="button"
                        data-testid={`explore-card-${mod.id}`}
                        whileHover={reducedMotion ? undefined : { y: -3 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        onClick={() => handleSelectModule(mod.id)}
                        className={`explore-card-sheen group relative min-h-[118px] overflow-hidden rounded-[22px] text-left cursor-pointer border transition-all ${
                          isActive
                            ? "border-[#9a743b] dark:border-[#e4c68e] ring-2 ring-[#9a743b]/30 dark:ring-[#e4c68e]/30 shadow-md"
                            : "border-[#1b1815]/12 dark:border-white/12 hover:border-[#9a743b]/70 dark:hover:border-[#d4b47b]/70 shadow-sm"
                        }`}
                      >
                        <img
                          src={SECTION_IMAGES[mod.id]}
                          alt={labelFor(mod.id)}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#0d0b09]/92 via-[#0d0b09]/52 to-[#0d0b09]/40"
                        />
                        <div className="relative z-10 flex h-full flex-col justify-between gap-2.5 p-4 text-[#faf7f2]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0d0b09]/62 border border-[#f3efe8]/22 backdrop-blur-md text-[#e4c68e]">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="inline-flex items-center rounded-full bg-[#0d0b09]/62 border border-[#f3efe8]/16 backdrop-blur-md px-2 py-0.5 font-mono-tabular text-[11px] font-semibold tracking-wider text-[#f4dfaf]">
                              {formatExploreModuleCount(mod.id, counts, locale)}
                            </span>
                          </div>
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-display text-base font-bold leading-snug truncate">
                                {labelFor(mod.id)}
                              </h3>
                              <ArrowUpRight
                                className="h-4 w-4 shrink-0 text-[#e4c68e] opacity-85 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                                aria-hidden="true"
                              />
                            </div>
                            <p className="text-[11px] text-[#e6dfd4]/88 line-clamp-1">
                              {isMl ? mod.subtitleMl : mod.subtitleEn}
                            </p>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Visual Strip: Characters, Cross-Refs, Topics, Visuals, Quizzes, Search */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {compactModules.map((mod) => {
                  const Icon = SECTION_ICONS[mod.id];
                  const isActive = activeSection === mod.id;
                  return (
                    <motion.button
                      key={mod.id}
                      type="button"
                      data-testid={`explore-card-${mod.id}`}
                      whileHover={reducedMotion ? undefined : { y: -2 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      onClick={() => handleSelectModule(mod.id)}
                      className={`group flex flex-col justify-between gap-2.5 rounded-[18px] p-3 text-left border cursor-pointer transition-all ${
                        isActive
                          ? "bg-[#1b1815] text-[#f3efe8] border-[#9a743b] dark:bg-[#f3efe8] dark:text-[#1b1815] dark:border-[#d4b47b] shadow-sm"
                          : "surface-panel text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-xl transition-colors ${
                            isActive
                              ? "bg-[#9a743b]/25 text-[#e4c68e] dark:bg-[#9a743b]/15 dark:text-[#9a743b]"
                              : "bg-[#eae3d7] dark:bg-[#26221d] text-[#9a743b] dark:text-[#d4b47b] group-hover:bg-[#9a743b] group-hover:text-[#faf7f2] dark:group-hover:bg-[#d4b47b] dark:group-hover:text-[#12100e]"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <ArrowUpRight
                          className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isActive
                              ? "text-[#e4c68e] dark:text-[#9a743b]"
                              : "text-[#6b6257] dark:text-[#a99f92]"
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-display text-xs sm:text-sm font-bold leading-snug truncate">
                          {labelFor(mod.id)}
                        </p>
                        <p
                          className={`font-mono-tabular text-[11px] truncate ${
                            isActive
                              ? "text-[#e4c68e] dark:text-[#7a5422]"
                              : "text-[#6b6257] dark:text-[#a99f92]"
                          }`}
                        >
                          {formatExploreModuleCount(mod.id, counts, locale)}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* 3. Upgraded Icon-Equipped Navigation Dock (Responsive Grid on Mobile, Arrowed Dock on Desktop) */}
      <div className="flex items-center gap-1.5 rounded-2xl md:rounded-full border border-[#1b1815]/10 dark:border-white/12 bg-[#1c1916] dark:bg-[#26221d]/95 p-1.5 shadow-[0_14px_30px_-14px_rgba(27,24,21,0.4)]">
        <button
          type="button"
          data-testid="explore-prev-section-btn"
          aria-label={isMl ? "മുമ്പത്തെ വിഭാഗം" : "Previous section"}
          onClick={() => {
            onChangeSection(getAdjacentExploreSection(activeSection, -1));
            scrollTabsBy(-160);
          }}
          className="hidden md:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#d6cec2] hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          ref={tabBarRef}
          role="tablist"
          aria-label={isMl ? "ഗവേഷണ വിഭാഗങ്ങൾ" : "Explore sections"}
          className="grid grid-cols-3 sm:grid-cols-4 md:flex md:flex-1 md:flex-nowrap items-center md:justify-start gap-1 md:gap-1 w-full md:overflow-x-auto no-scrollbar"
        >
          {sectionTabs.map((tab) => {
            const isActive = activeSection === tab.id;
            const Icon = SECTION_ICONS[tab.id];
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                data-testid={`explore-tab-${tab.id}`}
                onClick={() => onChangeSection(tab.id)}
                className={`relative inline-flex items-center justify-center md:justify-start gap-1 sm:gap-1.5 rounded-xl md:rounded-full px-2 sm:px-3 py-2 md:py-1.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap min-w-0 md:shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? "text-[#1b1815]"
                    : "text-[#d6cec2] hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="exploreSubTabIndicator"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-xl md:rounded-full bg-[#f3efe8] shadow-xs"
                  />
                )}
                <Icon
                  className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                    isActive ? "text-[#9a743b]" : "text-[#d4b47b]"
                  }`}
                  aria-hidden="true"
                />
                <span className="relative z-10 truncate md:overflow-visible">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="explore-next-section-btn"
          aria-label={isMl ? "അടുത്ത വിഭാഗം" : "Next section"}
          onClick={() => {
            onChangeSection(getAdjacentExploreSection(activeSection, 1));
            scrollTabsBy(160);
          }}
          className="hidden md:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#d6cec2] hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
