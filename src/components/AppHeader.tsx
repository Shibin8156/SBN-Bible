import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Locale, NavTab } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import {
  BIBLE_DESKTOP_TABS,
  BIBLE_MOBILE_SECONDARY_TABS,
  getHeaderPillarMode,
  getSongsDesktopNavItems,
  type SongsHeaderActiveTab,
  type SongsNavCounts,
  type SongsNavSection,
} from "../lib/songs-nav";
import sbnBibleLogoUrl from "../assets/sbn-ark-icon.png";
import sbnSongsLogoUrl from "../assets/sbn-songs-icon.png";
import {
  BookOpen,
  Bookmark,
  Box,
  Compass,
  Globe,
  GraduationCap,
  Home,
  LayoutGrid,
  Music,
  Radio,
  Scale,
  Search,
  X,
} from "lucide-react";

interface Props {
  locale: Locale;
  activeTab: NavTab;
  songsSection: SongsNavSection;
  songsHeaderActiveTab?: SongsHeaderActiveTab;
  songsCounts: SongsNavCounts;
  onNavigate: (tab: NavTab) => void;
  onSelectSongsSection: (section: SongsNavSection) => void;
  onOpenSongsHome: () => void;
  onOpenSongsSearch: () => void;
  onOpenSbnLive: () => void;
  chromeHidden?: boolean;
}

export function AppHeader({
  locale,
  activeTab,
  songsSection,
  songsHeaderActiveTab = "home",
  songsCounts,
  onNavigate,
  onSelectSongsSection,
  onOpenSongsHome,
  onOpenSongsSearch,
  onOpenSbnLive,
  chromeHidden = false,
}: Props) {
  const copy = UI_COPY[locale];
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const pillarMode = getHeaderPillarMode(activeTab);
  const isBibleMode = pillarMode === "bible";
  const isSongsMode = pillarMode === "songs";

  const bibleTabLabels: Record<NavTab, string> = {
    home: copy.nav.home,
    bible: copy.nav.bible,
    study: copy.nav.study,
    songs: copy.nav.songs,
    explore: copy.nav.explore,
    atlas: copy.nav.atlas,
    measurements: locale === "ml" ? "അളവുകൾ" : "Measures",
    sanctuary3d: "3D",
    library: copy.nav.library,
  };

  const desktopBibleLinks = BIBLE_DESKTOP_TABS.map((id) => ({
    id,
    label: bibleTabLabels[id],
  }));

  const desktopSongsLinks = getSongsDesktopNavItems(locale, songsCounts);

  const mobileBiblePrimaryLinks: Array<{ id: NavTab; label: string; Icon: typeof Home }> = [
    { id: "home", label: copy.nav.home, Icon: Home },
    { id: "bible", label: copy.nav.bible, Icon: BookOpen },
    { id: "study", label: copy.nav.study, Icon: GraduationCap },
    { id: "explore", label: copy.nav.explore, Icon: Compass },
  ];

  const mobileBibleSecondaryLinks: Array<{
    id: NavTab;
    label: string;
    subtitle: string;
    Icon: typeof Home;
  }> = [
    {
      id: "atlas",
      label: copy.nav.atlas,
      subtitle: locale === "ml" ? "ബൈബിൾ ഭൂപടങ്ങൾ" : "Biblical Maps",
      Icon: Globe,
    },
    {
      id: "measurements",
      label: locale === "ml" ? "അളവുകൾ" : "Measures",
      subtitle: locale === "ml" ? "മുഴം · താലന്ത് · നാണയം" : "Units & Converter",
      Icon: Scale,
    },
    {
      id: "sanctuary3d",
      label: locale === "ml" ? "3D സ്റ്റുഡിയോ" : "3D Sanctuary",
      subtitle: locale === "ml" ? "വിശുദ്ധ മന്ദിരം" : "Sacred Architecture",
      Icon: Box,
    },
    {
      id: "library",
      label: copy.nav.library,
      subtitle: locale === "ml" ? "കുറിപ്പുകളും പഠനങ്ങളും" : "Saved Offline",
      Icon: Bookmark,
    },
  ];

  const mobileSongsLinks: Array<{
    id: SongsNavSection | "home" | "search";
    label: string;
    Icon: typeof Music;
  }> = [
    { id: "home", label: locale === "ml" ? "ഹോം" : "HOME", Icon: Home },
    { id: "all", label: locale === "ml" ? "എല്ലാം" : "All", Icon: Music },
    { id: "search", label: locale === "ml" ? "തിരയുക" : "Search", Icon: Search },
    { id: "malayalam", label: locale === "ml" ? "മലയാളം" : "Malayalam", Icon: BookOpen },
    { id: "saved", label: locale === "ml" ? "സൂക്ഷിച്ചവ" : "Saved", Icon: Bookmark },
  ];

  const isSecondaryActive = BIBLE_MOBILE_SECONDARY_TABS.includes(activeTab);

  function handleBibleBrandClick() {
    setMobileMoreOpen(false);
    onNavigate("home");
  }

  function handleSongsBrandClick() {
    setMobileMoreOpen(false);
    onOpenSongsHome();
  }

  function handleMobileNav(tab: NavTab) {
    setMobileMoreOpen(false);
    onNavigate(tab);
  }

  return (
    <>
      <header
        className={`no-print sticky top-0 z-40 pt-[env(safe-area-inset-top)] border-b backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          chromeHidden ? "max-md:-translate-y-full max-md:pointer-events-none" : "translate-y-0"
        } ${
          isSongsMode
            ? "border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#F2F6FC]/86 dark:bg-[#09111E]/88"
            : activeTab === "bible"
              ? "border-black/10 dark:border-white/12 bg-white/94 dark:bg-black/94"
              : "border-[#1b1815]/8 dark:border-white/10 bg-[#f3efe8]/88 dark:bg-[#12100e]/88"
        }`}
      >
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1440px] items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 lg:gap-4 px-2.5 sm:px-5 lg:px-6 min-w-0">
          {/* Zone 1 (Top Left): SBN BIBLE Primary Brand Tab */}
          <button
            type="button"
            data-testid="sbn-bible-brand-tab"
            onClick={handleBibleBrandClick}
            aria-current={isBibleMode ? "page" : undefined}
            className={`lg:justify-self-start inline-flex h-9 sm:h-10 min-w-0 items-center gap-1.5 sm:gap-2 rounded-full border pl-1.5 pr-2.5 sm:pl-1.5 sm:pr-3.5 whitespace-nowrap shrink cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a743b] ${
              isBibleMode
                ? "border-[#9a743b]/45 bg-[#eae3d7]/90 dark:border-[#d4b47b]/45 dark:bg-[#24201b] text-[#1b1815] dark:text-[#f4efe6] shadow-xs"
                : "border-[#1b1815]/14 dark:border-white/15 bg-[#faf7f2]/85 dark:bg-white/8 text-[#574f46] dark:text-[#c7bfb4] hover:border-[#9a743b]/55 dark:hover:border-[#d4b47b]/55 hover:text-[#1b1815] dark:hover:text-white"
            }`}
          >
            <span className="inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-b from-[#047fbe] to-[#0b233d] shadow-xs ring-1 ring-black/10 dark:ring-white/15">
              <img
                src={sbnBibleLogoUrl}
                alt="SBN Ark emblem"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="font-display text-[11px] sm:text-xs font-bold leading-none tracking-[0.05em] sm:tracking-[0.07em] uppercase truncate">
              {copy.brand}
            </span>
          </button>

          {/* Zone 2 (Top Center): Elevated Floating Glass Pill Navigation Island */}
          <nav
            aria-label={isSongsMode ? "Songs navigation" : "Primary navigation"}
            className={`hidden md:flex lg:justify-self-center h-9 sm:h-10 items-center gap-0.5 rounded-full border p-1 ring-1 backdrop-blur-2xl backdrop-saturate-150 transition-shadow duration-300 ${
              isSongsMode
                ? "border-[#60A5FA]/30 bg-[#0D2140]/92 dark:bg-[#102546]/92 ring-white/15 shadow-[0_12px_28px_-10px_rgba(29,78,216,0.34),0_4px_10px_-4px_rgba(13,33,64,0.24),inset_0_1px_0_rgba(191,219,254,0.2)]"
                : "border-white/15 bg-[#1c1916]/90 dark:bg-[#24201b]/90 ring-white/10 shadow-[0_12px_28px_-10px_rgba(27,24,21,0.42),0_4px_10px_-4px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.16)]"
            }`}
          >
            {isBibleMode
              ? desktopBibleLinks.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={`bible-${item.id}`}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className={`relative inline-flex h-7 sm:h-8 items-center justify-center px-2.5 lg:px-3 text-xs font-semibold leading-none rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7a46b] ${
                        isActive
                          ? "text-[#1b1815]"
                          : "text-[#e7dfd3]/85 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="bibleNavPill"
                          transition={{ type: "spring", stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-full bg-[#f3efe8] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })
              : desktopSongsLinks.map((item) => {
                  if (item.id === "home") {
                    const isHomeActive = songsHeaderActiveTab === "home";
                    return (
                      <button
                        key="songs-home"
                        type="button"
                        data-testid="songs-nav-home-btn"
                        aria-current={isHomeActive ? "page" : undefined}
                        onClick={onOpenSongsHome}
                        className={`relative inline-flex h-7 sm:h-8 items-center justify-center px-2.5 lg:px-3 text-xs font-semibold leading-none rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA] ${
                          isHomeActive
                            ? "text-[#0F213A]"
                            : "text-[#CFE0F5]/88 hover:text-white"
                        }`}
                      >
                        {isHomeActive && (
                          <motion.span
                            layoutId="songsNavPill"
                            transition={{ type: "spring", stiffness: 460, damping: 36 }}
                            className="absolute inset-0 rounded-full bg-[#F2F6FC] shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  }
                  if (item.id === "search") {
                    const isSearchActive = songsHeaderActiveTab === "search";
                    return (
                      <button
                        key="songs-search"
                        type="button"
                        data-testid="songs-nav-search-btn"
                        aria-current={isSearchActive ? "page" : undefined}
                        onClick={onOpenSongsSearch}
                        aria-label={locale === "ml" ? "ഗാനങ്ങൾ തിരയുക" : "Search songs"}
                        className={`inline-flex h-7 sm:h-8 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-semibold leading-none whitespace-nowrap shrink-0 cursor-pointer transition-colors shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
                          isSearchActive
                            ? "bg-[#38BDF8] border-white/70 text-[#071120] ring-2 ring-[#38BDF8]/40"
                            : "bg-[#1D4ED8] border-[#60A5FA]/45 text-white hover:bg-[#38BDF8] hover:text-[#071120]"
                        }`}
                      >
                        <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    );
                  }

                  const sectionId: SongsNavSection = item.id;
                  const isActive = songsHeaderActiveTab === sectionId;
                  return (
                    <button
                      key={`songs-${sectionId}`}
                      type="button"
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => onSelectSongsSection(sectionId)}
                      className={`relative inline-flex h-7 sm:h-8 items-center justify-center px-2.5 lg:px-3 text-xs font-semibold leading-none rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA] ${
                        isActive
                          ? "text-[#0F213A]"
                          : "text-[#CFE0F5]/88 hover:text-white"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="songsNavPill"
                          transition={{ type: "spring", stiffness: 460, damping: 36 }}
                          className="absolute inset-0 rounded-full bg-[#F2F6FC] shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
          </nav>

          {/* Zone 3 (Top Right): SBN SONGS Brand Tab + SBN Live Projection Launcher */}
          <div className="lg:justify-self-end flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="sbn-songs-brand-tab"
              onClick={handleSongsBrandClick}
              aria-current={isSongsMode ? "page" : undefined}
              className={`inline-flex h-9 sm:h-10 items-center gap-1.5 sm:gap-2 rounded-full border pl-1.5 pr-2.5 sm:pl-1.5 sm:pr-3.5 whitespace-nowrap shrink-0 cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#38BDF8] ${
                isSongsMode
                  ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120] shadow-sm"
                  : "border-[#1b1815]/14 dark:border-white/15 bg-[#faf7f2]/85 dark:bg-white/8 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8]"
              }`}
            >
              <span
                className={`inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-xs ring-1 ${
                  isSongsMode
                    ? "ring-white/40 dark:ring-[#071120]/20"
                    : "ring-black/10 dark:ring-white/15"
                }`}
              >
                <img
                  src={sbnSongsLogoUrl}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-display text-[11px] sm:text-xs font-bold leading-none tracking-[0.05em] sm:tracking-[0.07em] uppercase">
                <span className="hidden min-[380px]:inline">SBN </span>SONGS
              </span>
            </button>

            <button
              type="button"
              data-testid="sbn-live-header-btn"
              onClick={() => {
                setMobileMoreOpen(false);
                onOpenSbnLive();
              }}
              aria-label={locale === "ml" ? "SBN ലൈവ് പ്രൊജക്ടർ തുറക്കുക" : "Open SBN Live Projector"}
              title={locale === "ml" ? "SBN ലൈവ് (ബൈബിൾ & ഗാനങ്ങൾ)" : "SBN Live — Bible & Song Projection"}
              className="inline-flex h-9 sm:h-10 items-center gap-1.5 sm:gap-2 rounded-full border border-[#c7a46b]/45 bg-[#1b1815] dark:bg-[#f3efe8] pl-1.5 pr-2.5 sm:pl-1.5 sm:pr-3.5 text-[#f4efe6] dark:text-[#1b1815] shadow-xs hover:border-[#d4b47b] hover:opacity-92 whitespace-nowrap shrink-0 cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7a46b]"
            >
              <span className="inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full bg-[#d4b47b]/18 dark:bg-[#9a743b]/15 text-[#d4b47b] dark:text-[#9a743b] ring-1 ring-[#d4b47b]/30 dark:ring-[#9a743b]/25">
                <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </span>
              <span className="font-display text-[11px] sm:text-xs font-bold leading-none tracking-[0.05em] sm:tracking-[0.07em] uppercase hidden sm:inline">
                SBN Live
              </span>
              <span className="font-display text-[11px] font-bold leading-none tracking-[0.05em] uppercase sm:hidden">
                Live
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile "Tools & Studio" Slide-Up Sheet for SBN BIBLE */}
      <AnimatePresence>
        {isBibleMode && mobileMoreOpen && (
          <div className="no-print fixed inset-0 z-30 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileMoreOpen(false)}
              className="absolute inset-0 bg-[#12100e]/45 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-[calc(64px+env(safe-area-inset-bottom))] inset-x-2.5 rounded-t-[26px] rounded-b-[20px] border border-[#1b1815]/12 dark:border-white/14 bg-[#faf7f2]/96 dark:bg-[#1c1916]/96 backdrop-blur-2xl px-4 pt-2.5 pb-4 shadow-2xl space-y-3"
            >
              <div
                aria-hidden="true"
                className="mx-auto h-1 w-10 rounded-full bg-[#1b1815]/18 dark:bg-white/20"
              />
              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
                  {locale === "ml" ? "കൂടുതൽ ഉപകരണങ്ങൾ" : "Study Studio & Tools"}
                </p>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen(false)}
                  aria-label="Close studio menu"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#1b1815]/12 dark:border-white/12 text-[#574f46] dark:text-[#c7bfb4] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {mobileBibleSecondaryLinks.map(({ id, label, subtitle, Icon }) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleMobileNav(id)}
                      className={`flex items-start gap-3 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[#9a743b] dark:border-[#d4b47b] bg-[#1b1815] dark:bg-[#f3efe8] text-[#f3efe8] dark:text-[#1b1815]"
                          : "border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/75 dark:bg-[#26221d]/80 text-[#1b1815] dark:text-[#f4efe6]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          active
                            ? "bg-[#9a743b] text-white"
                            : "bg-[#faf7f2] dark:bg-white/10 text-[#9a743b] dark:text-[#d4b47b]"
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug truncate">{label}</p>
                        <p
                          className={`text-[10px] leading-snug truncate ${
                            active
                              ? "text-[#e5ded3] dark:text-[#574f46]"
                              : "text-[#6b6257] dark:text-[#a99f92]"
                          }`}
                        >
                          {subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compact 5-Slot Mobile Bottom Navigation — Context-Aware for Bible or Songs */}
      <nav
        aria-label={isSongsMode ? "Mobile songs navigation" : "Mobile navigation"}
        className={`no-print fixed bottom-0 inset-x-0 z-40 flex md:hidden min-h-[calc(58px+env(safe-area-inset-bottom))] pt-1 pb-[env(safe-area-inset-bottom)] border-t backdrop-blur-2xl backdrop-saturate-150 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          chromeHidden ? "translate-y-full pointer-events-none" : "translate-y-0"
        } ${
          isSongsMode
            ? "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#F2F6FC]/94 dark:bg-[#0A1322]/94"
            : activeTab === "bible"
              ? "border-black/10 dark:border-white/12 bg-white/95 dark:bg-black/95"
              : "border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/92 dark:bg-[#161310]/92"
        }`}
      >
        {isBibleMode ? (
          <>
            {mobileBiblePrimaryLinks.map(({ id, label, Icon }) => {
              const isActive = activeTab === id && !mobileMoreOpen;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleMobileNav(id)}
                  className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors px-1 ${
                    isActive
                      ? "text-[#9a743b] dark:text-[#d4b47b] font-semibold"
                      : "text-[#6b6257] dark:text-[#a99f92]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mobileBibleNavIndicator"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute top-0 inset-x-3 h-[2px] bg-[#9a743b] dark:bg-[#d4b47b]"
                    />
                  )}
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span className="truncate max-w-[68px]">{label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileMoreOpen((o) => !o)}
              aria-expanded={mobileMoreOpen}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors px-1 ${
                isSecondaryActive || mobileMoreOpen
                  ? "text-[#9a743b] dark:text-[#d4b47b] font-semibold"
                  : "text-[#6b6257] dark:text-[#a99f92]"
              }`}
            >
              {(isSecondaryActive || mobileMoreOpen) && (
                <motion.span
                  layoutId="mobileBibleNavIndicator"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  className="absolute top-0 inset-x-3 h-[2px] bg-[#9a743b] dark:bg-[#d4b47b]"
                />
              )}
              <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
              <span className="truncate max-w-[68px]">
                {locale === "ml" ? "കൂടുതൽ" : "Tools"}
              </span>
            </button>
          </>
        ) : (
          mobileSongsLinks.map(({ id, label, Icon }) => {
            if (id === "home") {
              const isHomeActive = songsHeaderActiveTab === "home";
              return (
                <button
                  key="mobile-song-home"
                  type="button"
                  data-testid="mobile-songs-nav-home-btn"
                  aria-current={isHomeActive ? "page" : undefined}
                  onClick={onOpenSongsHome}
                  className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] cursor-pointer transition-colors px-1 min-w-0 ${
                    isHomeActive
                      ? "text-[#1D4ED8] dark:text-[#38BDF8] font-semibold"
                      : "text-[#445D7E] dark:text-[#9DB6D8] font-medium"
                  }`}
                >
                  {isHomeActive && (
                    <motion.span
                      layoutId="mobileSongsNavIndicator"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute top-0 inset-x-3 h-[2px] bg-[#1D4ED8] dark:bg-[#38BDF8]"
                    />
                  )}
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span className="truncate max-w-[68px]">{label}</span>
                </button>
              );
            }
            if (id === "search") {
              const isSearchActive = songsHeaderActiveTab === "search";
              return (
                <button
                  key="mobile-song-search"
                  type="button"
                  data-testid="mobile-songs-nav-search-btn"
                  aria-current={isSearchActive ? "page" : undefined}
                  onClick={onOpenSongsSearch}
                  className="relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold cursor-pointer transition-colors px-1 min-w-0 text-[#1D4ED8] dark:text-[#38BDF8]"
                >
                  {isSearchActive && (
                    <motion.span
                      layoutId="mobileSongsNavIndicator"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute top-0 inset-x-3 h-[2px] bg-[#1D4ED8] dark:bg-[#38BDF8]"
                    />
                  )}
                  <span
                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full shadow-sm transition-transform ${
                      isSearchActive
                        ? "bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#071120] ring-2 ring-[#1D4ED8]/30 dark:ring-[#38BDF8]/40 scale-105"
                        : "bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#071120]"
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate max-w-[68px] leading-none">{label}</span>
                </button>
              );
            }
            const isActive = songsHeaderActiveTab === id;
            return (
              <button
                key={`mobile-song-${id}`}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectSongsSection(id)}
                className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer transition-colors px-1 min-w-0 ${
                  isActive
                    ? "text-[#1D4ED8] dark:text-[#38BDF8] font-semibold"
                    : "text-[#445D7E] dark:text-[#9DB6D8]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mobileSongsNavIndicator"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute top-0 inset-x-3 h-[2px] bg-[#1D4ED8] dark:bg-[#38BDF8]"
                  />
                )}
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="truncate max-w-[68px]">{label}</span>
              </button>
            );
          })
        )}
      </nav>
    </>
  );
}
