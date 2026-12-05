import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Locale, NavTab, ThemeMode } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { PWAInstallButton } from "./PWAInstallButton";
import {
  BookOpen,
  Bookmark,
  Box,
  Compass,
  Globe,
  GraduationCap,
  Home,
  LayoutGrid,
  Moon,
  Music,
  Scale,
  Sun,
  X,
} from "lucide-react";

interface Props {
  locale: Locale;
  theme: ThemeMode;
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onToggleLocale: () => void;
  onToggleTheme: () => void;
}

const SECONDARY_MOBILE_TABS: NavTab[] = ["songs", "atlas", "measurements", "sanctuary3d", "library"];

export function AppHeader({
  locale,
  theme,
  activeTab,
  onNavigate,
  onToggleLocale,
  onToggleTheme,
}: Props) {
  const copy = UI_COPY[locale];
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const desktopLinks: Array<{ id: NavTab; label: string }> = [
    { id: "home", label: copy.nav.home },
    { id: "bible", label: copy.nav.bible },
    { id: "study", label: copy.nav.study },
    { id: "songs", label: copy.nav.songs },
    { id: "explore", label: copy.nav.explore },
    { id: "atlas", label: copy.nav.atlas },
    { id: "measurements", label: locale === "ml" ? "അളവുകൾ" : "Measures" },
    { id: "sanctuary3d", label: "3D" },
    { id: "library", label: copy.nav.library },
  ];

  const mobilePrimaryLinks: Array<{ id: NavTab; label: string; Icon: typeof Home }> = [
    { id: "home", label: copy.nav.home, Icon: Home },
    { id: "bible", label: copy.nav.bible, Icon: BookOpen },
    { id: "study", label: copy.nav.study, Icon: GraduationCap },
    { id: "explore", label: copy.nav.explore, Icon: Compass },
  ];

  const mobileSecondaryLinks: Array<{
    id: NavTab;
    label: string;
    subtitle: string;
    Icon: typeof Home;
  }> = [
    {
      id: "songs",
      label: copy.nav.songs,
      subtitle: locale === "ml" ? "4,936 ക്രിസ്തീയ ഗാനങ്ങൾ" : "4,936 Worship Lyrics",
      Icon: Music,
    },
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

  const isSecondaryActive = SECONDARY_MOBILE_TABS.includes(activeTab);

  function handleMobileNav(tab: NavTab) {
    setMobileMoreOpen(false);
    onNavigate(tab);
  }

  return (
    <>
      <header className="no-print sticky top-0 z-40 border-b border-[#1b1815]/8 dark:border-white/10 bg-[#f3efe8]/85 dark:bg-[#12100e]/85 backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 lg:gap-4 px-3 sm:px-5 lg:px-6">
          {/* Zone 1: Single-line Architectural Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleMobileNav("home")}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9a743b]"
          >
            <img
              src="/src/assets/images/sbn_bible_logo_1794760444933.jpg"
              alt="SBN BIBLE emblem"
              referrerPolicy="no-referrer"
              className="h-7 w-7 rounded-full border border-[#1b1815]/15 dark:border-white/15 object-cover shadow-sm"
            />
            <span className="font-display text-sm sm:text-base font-bold tracking-[0.1em] uppercase text-[#1b1815] dark:text-[#f4efe6]">
              {copy.brand}
            </span>
          </button>

          {/* Zone 2: Floating Smoked-Glass Navigation Island (Desktop / Tablet) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 rounded-full border border-[#1b1815]/12 dark:border-white/12 bg-[#1c1916]/90 dark:bg-[#24201b]/92 p-1 shadow-[0_10px_24px_-14px_rgba(27,24,21,0.45)] backdrop-blur-xl"
          >
            {desktopLinks.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7a46b] ${
                    isActive
                      ? "text-[#1b1815]"
                      : "text-[#e7dfd3]/85 hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="topNavPill"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-[#f3efe8] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Install, Theme & Language Controls */}
          <div className="flex items-center gap-1 shrink-0">
            <PWAInstallButton locale={locale} />

            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === "dark" ? "Travertine Light" : "Obsidian Espresso"}
              aria-label={theme === "dark" ? "Switch to Travertine Light" : "Switch to Obsidian Espresso"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#1b1815]/14 dark:border-white/15 bg-[#faf7f2]/85 dark:bg-white/8 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#c7a46b] whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a743b]"
            >
              {theme === "dark" ? (
                <Sun className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#1b1815]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLocale}
              title={locale === "en" ? "മലയാളം (Malayalam)" : "English"}
              aria-label={locale === "en" ? "Switch to Malayalam" : "Switch to English"}
              className="inline-flex h-8 w-8 items-center justify-center text-xs font-semibold rounded-full border border-[#1b1815]/14 dark:border-white/15 bg-[#faf7f2]/85 dark:bg-white/8 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#c7a46b] whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a743b]"
            >
              {locale === "en" ? "മ" : "E"}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile "Tools & Studio" Slide-Up Sheet for Atlas, Measures, 3D & Library */}
      <AnimatePresence>
        {mobileMoreOpen && (
          <div className="no-print fixed inset-0 z-40 md:hidden">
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
              className="absolute bottom-[68px] inset-x-3 rounded-[26px] border border-[#1b1815]/12 dark:border-white/14 bg-[#faf7f2]/96 dark:bg-[#1c1916]/96 backdrop-blur-2xl p-4 shadow-2xl space-y-3"
            >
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
                {mobileSecondaryLinks.map(({ id, label, subtitle, Icon }) => {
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

      {/* Compact 5-Slot Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 inset-x-0 z-40 flex md:hidden h-[60px] pb-[env(safe-area-inset-bottom)] border-t border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/92 dark:bg-[#161310]/92 backdrop-blur-2xl backdrop-saturate-150"
      >
        {mobilePrimaryLinks.map(({ id, label, Icon }) => {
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
                  layoutId="mobileNavIndicator"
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
              layoutId="mobileNavIndicator"
              transition={{ type: "spring", stiffness: 460, damping: 36 }}
              className="absolute top-0 inset-x-3 h-[2px] bg-[#9a743b] dark:bg-[#d4b47b]"
            />
          )}
          <LayoutGrid className="h-[18px] w-[18px]" aria-hidden="true" />
          <span className="truncate max-w-[68px]">
            {locale === "ml" ? "കൂടുതൽ" : "Tools"}
          </span>
        </button>
      </nav>
    </>
  );
}
