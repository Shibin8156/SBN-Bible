import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Globe,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Printer,
  Radio,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import type { CanonBook, Locale, ThemeMode, TranslationMeta } from "../../types/bible";
import { TRANSLATIONS } from "../../data/canon";
import type { BookCategoryTheme } from "../../lib/bible-themes";
import type { BibleChapterHeaderStyle } from "../../lib/reader-settings";
import { BibleVerseSearchPanel } from "../BibleVerseSearchPanel";

interface BibleReaderHeaderProps {
  locale: Locale;
  theme: ThemeMode;
  onToggleTheme: () => void;
  chromeHidden: boolean;
  currentBook: CanonBook;
  chapter: number;
  nativeBookDisplayName: string;
  bookTheme: BookCategoryTheme;
  chapterHeaderStyle: BibleChapterHeaderStyle;
  showChapterProgress: boolean;
  verseCount: number;
  hasPrevChapter: boolean;
  hasNextChapter: boolean;
  onNavigateAdjacent: (delta: -1 | 1) => void;
  onOpenBookPicker: () => void;
  showVerseSearch: boolean;
  verseSearchQuery: string;
  onVerseSearchQueryChange: (q: string) => void;
  onToggleVerseSearch: () => void;
  onOpenBibleRefFromSearch: (slug: string, ch: number, v?: number) => void;
  onOpenStudyMentor: (vKeys: string[], transId: string) => void;
  primaryId: string;
  primaryMeta: TranslationMeta;
  onSelectPrimaryId: (id: string) => void;
  compareId: string | null;
  onToggleCompare: () => void;
  onSelectCompareId: (id: string | null) => void;
  compareLabel: string;
  stopCompareLabel: string;
  showSettings: boolean;
  fontSize: number;
  hasCustomReaderColors: boolean;
  blueLightWarmth: number;
  onToggleSettings: () => void;
  onOpenVersionsSheet: () => void;
  distractionFree: boolean;
  onToggleDistractionFree: () => void;
  distractionFreeLabel: string;
  exitFullscreenLabel: string;
  showSideNotes: boolean;
  onToggleSideNotes: () => void;
  onJumpToStudyNotes: () => void;
  studyMentorLabel: string;
  oldTestamentLabel: string;
  newTestamentLabel: string;
  onLaunchSbnLive?: () => void;
}

export function BibleReaderHeader({
  locale,
  theme,
  onToggleTheme,
  chromeHidden,
  currentBook,
  chapter,
  nativeBookDisplayName,
  bookTheme,
  chapterHeaderStyle,
  showChapterProgress,
  verseCount,
  hasPrevChapter,
  hasNextChapter,
  onNavigateAdjacent,
  onOpenBookPicker,
  showVerseSearch,
  verseSearchQuery,
  onVerseSearchQueryChange,
  onToggleVerseSearch,
  onOpenBibleRefFromSearch,
  onOpenStudyMentor,
  primaryId,
  primaryMeta,
  onSelectPrimaryId,
  compareId,
  onToggleCompare,
  onSelectCompareId,
  compareLabel,
  stopCompareLabel,
  showSettings,
  fontSize,
  hasCustomReaderColors,
  blueLightWarmth,
  onToggleSettings,
  onOpenVersionsSheet,
  distractionFree,
  onToggleDistractionFree,
  distractionFreeLabel,
  exitFullscreenLabel,
  showSideNotes,
  onToggleSideNotes,
  onJumpToStudyNotes,
  studyMentorLabel,
  oldTestamentLabel,
  newTestamentLabel,
  onLaunchSbnLive,
}: BibleReaderHeaderProps) {
  const isRich = chapterHeaderStyle === "rich";
  const progressPct = Math.max(
    4,
    Math.round((chapter / Math.max(1, currentBook.chapterCount)) * 100)
  );
  const testamentLabel =
    currentBook.testament === "OT" ? oldTestamentLabel : newTestamentLabel;
  const categoryLabel = locale === "ml" ? bookTheme.labelMl : bookTheme.labelEn;

  return (
    <header
      data-testid="reader-top-toolbar"
      data-header-variant={chapterHeaderStyle}
      className={`no-print sticky top-[calc(3.25rem+env(safe-area-inset-top))] md:top-[58px] z-30 border-b backdrop-blur-2xl backdrop-saturate-150 shadow-[0_6px_18px_-12px_rgba(0,0,0,0.14)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isRich
          ? `${bookTheme.headerBgClass} ${bookTheme.headerBorderClass}`
          : "border-black/10 dark:border-white/12 bg-white/95 dark:bg-black/95"
      } ${
        chromeHidden
          ? "max-md:-translate-y-[calc(100%+3.25rem+env(safe-area-inset-top))] max-md:pointer-events-none"
          : "translate-y-0"
      }`}
    >
      {isRich && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{ backgroundImage: bookTheme.ambientGlow }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-[1440px] px-3 sm:px-5 lg:px-6 pt-1.5 pb-1.5">
        {/* Main Unified Row: Chapter Identity + Reader Action Controls */}
        <div className="flex items-center justify-between gap-2">
          {/* Left: Merged Chapter Folio Title, Picker, Nav Arrows & Inline Metadata */}
          <div className="flex flex-col min-w-0">
            {isRich && (
              <p
                className={`hidden sm:block text-[9.5px] font-semibold uppercase tracking-[0.14em] leading-none mb-1 truncate ${bookTheme.eyebrowTextClass}`}
              >
                {testamentLabel} · {categoryLabel}
              </p>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <button
                type="button"
                data-testid="reader-header-book-btn"
                onClick={onOpenBookPicker}
                aria-label={
                  locale === "ml"
                    ? "പുസ്തകവും അധ്യായവും തിരഞ്ഞെടുക്കുക"
                    : "Select Bible book and chapter"
                }
                className="group inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-full border border-[#9a743b]/28 dark:border-[#d4b47b]/25 bg-[#faf7f2]/88 dark:bg-[#1b1712]/88 px-2.5 sm:px-3 text-xs sm:text-[14px] font-bold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors min-w-0 shadow-[0_1px_2px_rgba(27,24,21,0.04)]"
              >
                <BookOpen
                  className="h-3.5 w-3.5 shrink-0 text-[#9a743b] dark:text-[#d4b47b]"
                  aria-hidden="true"
                />
                <h1 className="font-display truncate max-w-[128px] sm:max-w-[200px] tabular-nums leading-tight">
                  {nativeBookDisplayName} {chapter}
                </h1>
                <ChevronDown
                  className="h-3 w-3 shrink-0 opacity-65 transition-transform group-hover:translate-y-[1px]"
                  aria-hidden="true"
                />
              </button>

              <div className="hidden sm:flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  disabled={!hasPrevChapter}
                  onClick={() => onNavigateAdjacent(-1)}
                  aria-label="Previous chapter"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4c3718] dark:text-[#ebd8b5] disabled:opacity-30 hover:bg-[#1b1815]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!hasNextChapter}
                  onClick={() => onNavigateAdjacent(1)}
                  aria-label="Next chapter"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4c3718] dark:text-[#ebd8b5] disabled:opacity-30 hover:bg-[#1b1815]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Clean Unboxed Chapter & Verse Count (Desktop inline) */}
              <span className="hidden xl:inline-flex items-center text-[11px] font-medium text-[#574f46] dark:text-[#c7bfb4] font-mono-tabular tabular-nums whitespace-nowrap">
                {locale === "ml"
                  ? `അധ്യായം ${chapter}/${currentBook.chapterCount}`
                  : `Ch ${chapter} of ${currentBook.chapterCount}`}
                {verseCount > 0 &&
                  ` · ${verseCount} ${locale === "ml" ? "വാക്യങ്ങൾ" : "verses"}`}
              </span>
            </div>
          </div>

          {/* Right: Search, Compare, Settings, Version, Study & Mentor */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="bible-reader-search-btn"
              onClick={onToggleVerseSearch}
              aria-expanded={showVerseSearch}
              aria-label={locale === "ml" ? "വാക്യം തിരയുക" : "Search Bible verses"}
              className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                showVerseSearch
                  ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#12100e]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              <Search className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={compareId ? stopCompareLabel : compareLabel}
              onClick={onToggleCompare}
              className={`inline-flex h-8 w-8 sm:h-9 sm:w-auto items-center justify-center gap-1 rounded-full sm:px-2.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 ${
                compareId
                  ? "bg-[#1e3d59] text-white dark:bg-[#85b2d9] dark:text-[#101820]"
                  : "text-[#473f36] dark:text-[#d0c8bd] hover:bg-[#1b1815]/8 dark:hover:bg-white/10"
              }`}
            >
              <Columns2 className="h-[16px] w-[16px] sm:h-[17px] sm:w-[17px]" aria-hidden="true" />
              <span className="hidden lg:inline">
                {compareId ? stopCompareLabel : compareLabel}
              </span>
            </button>

            {/* Unified Bronze-Medallion Settings Button */}
            <button
              type="button"
              data-testid="reader-display-settings-btn"
              onClick={onToggleSettings}
              aria-expanded={showSettings}
              aria-label={locale === "ml" ? "വായനാ ക്രമീകരണങ്ങൾ" : "Reader Settings"}
              title={
                locale === "ml"
                  ? `ബൈബിൾ ക്രമീകരണങ്ങൾ · ${fontSize}px`
                  : `Reader Settings · ${fontSize}px`
              }
              className={`group inline-flex h-8 w-8 sm:h-9 sm:w-9 md:w-auto items-center justify-center md:justify-start md:gap-2 rounded-full border p-0.5 sm:p-1 md:pr-3 text-xs font-semibold cursor-pointer transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a743b] ${
                showSettings
                  ? "border-[#1b1815] bg-[#1b1815] text-[#faf7f2] shadow-sm dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#12100e]"
                  : hasCustomReaderColors || blueLightWarmth > 0
                    ? "border-[#9a743b]/45 bg-[#f7efe0] text-[#3a2a14] shadow-[0_1px_2px_rgba(27,24,21,0.06)] hover:border-[#9a743b] dark:border-[#d4b47b]/45 dark:bg-[#241c13] dark:text-[#f2dfc0] dark:hover:border-[#d4b47b]"
                    : "border-[#9a743b]/26 bg-[#faf6ee] text-[#2b241c] shadow-[0_1px_2px_rgba(27,24,21,0.04)] hover:border-[#9a743b]/65 hover:bg-[#f4ecdd] dark:border-[#d4b47b]/24 dark:bg-[#1a1612] dark:text-[#efe7da] dark:hover:border-[#d4b47b]/55 dark:hover:bg-[#251f18]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex h-[24px] w-[24px] sm:h-[26px] sm:w-[26px] shrink-0 items-center justify-center rounded-full transition-colors duration-200 ${
                  showSettings
                    ? "bg-white/16 text-[#f0d8a8] dark:bg-[#12100e]/16 dark:text-[#12100e]"
                    : hasCustomReaderColors || blueLightWarmth > 0
                      ? "bg-[#9a743b] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#12100e]"
                      : "bg-[#ede0c9] text-[#6d4c1c] group-hover:bg-[#e5d2b0] dark:bg-[#2d2318] dark:text-[#e3c284] dark:group-hover:bg-[#3a2d1f]"
                }`}
              >
                <Settings
                  className={`h-[13px] w-[13px] sm:h-[14px] sm:w-[14px] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    showSettings ? "rotate-45" : "group-hover:rotate-45"
                  }`}
                />
              </span>
              <span className="hidden md:inline tracking-[-0.01em]">
                {locale === "ml" ? "ക്രമീകരണം" : "Settings"}
              </span>
            </button>

            {/* Mobile Compact Version Pill */}
            <button
              type="button"
              data-testid="reader-version-pill-btn"
              onClick={onOpenVersionsSheet}
              aria-label={locale === "ml" ? "ബൈബിൾ പതിപ്പ് മാറ്റുക" : "Change Bible version"}
              className="md:hidden inline-flex h-8 items-center gap-1 rounded-full border border-[#295173]/28 dark:border-[#85b2d9]/28 bg-[#eaf0f6]/95 dark:bg-[#131d27]/95 px-2 text-[11px] font-bold text-[#18354f] dark:text-[#d9ebfb] hover:border-[#1e3d59] dark:hover:border-[#85b2d9] cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="h-3 w-3 text-[#224869] dark:text-[#8ebae0]" aria-hidden="true" />
              <span>{primaryMeta.code}</span>
            </button>

            {/* Desktop Inline Version & Compare Selects */}
            <div className="hidden md:inline-flex items-center gap-1.5 shrink-0">
              <div className="relative inline-flex items-center">
                <Globe
                  className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#224869] dark:text-[#8ebae0]"
                  aria-hidden="true"
                />
                <select
                  data-testid="reader-desktop-version-select"
                  title={primaryMeta.fullName}
                  value={primaryId}
                  onChange={(e) => onSelectPrimaryId(e.target.value)}
                  aria-label={
                    locale === "ml" ? "ബൈബിൾ പതിപ്പ് തിരഞ്ഞെടുക്കുക" : "Select primary Bible version"
                  }
                  className="h-9 appearance-none rounded-full border border-[#295173]/28 dark:border-[#85b2d9]/28 bg-[#eaf0f6]/95 dark:bg-[#131d27]/95 pl-8 pr-6 text-xs font-bold text-[#18354f] dark:text-[#d9ebfb] hover:border-[#1e3d59] dark:hover:border-[#85b2d9] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#295173]/30"
                >
                  <optgroup label={locale === "ml" ? "മലയാളം" : "Malayalam"}>
                    {TRANSLATIONS.filter((t) => t.languageCode === "ml").map((t) => (
                      <option key={t.id} value={t.id} title={t.fullName}>
                        {t.code}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={locale === "ml" ? "ഇംഗ്ലീഷ്" : "English"}>
                    {TRANSLATIONS.filter((t) => t.languageCode === "en").map((t) => (
                      <option key={t.id} value={t.id} title={t.fullName}>
                        {t.code}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 h-3 w-3 text-[#224869] dark:text-[#8ebae0] opacity-75"
                  aria-hidden="true"
                />
              </div>

              {compareId && (
                <div className="relative inline-flex items-center">
                  <select
                    data-testid="reader-desktop-compare-select"
                    value={compareId}
                    onChange={(e) => onSelectCompareId(e.target.value || null)}
                    aria-label={
                      locale === "ml"
                        ? "താരതമ്യ പതിപ്പ് തിരഞ്ഞെടുക്കുക"
                        : "Select compare Bible version"
                    }
                    className="h-9 max-w-[140px] appearance-none rounded-full border border-[#1e3d59]/30 dark:border-[#85b2d9]/30 bg-white dark:bg-[#1b2632] pl-3 pr-6 text-xs font-semibold text-[#18354f] dark:text-[#d9ebfb] hover:border-[#1e3d59] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1e3d59]/30"
                  >
                    <optgroup label={locale === "ml" ? "മലയാളം" : "Malayalam"}>
                      {TRANSLATIONS.filter((t) => t.languageCode === "ml" && t.id !== primaryId).map(
                        (t) => (
                          <option key={t.id} value={t.id}>
                            {t.code}
                          </option>
                        )
                      )}
                    </optgroup>
                    <optgroup label={locale === "ml" ? "ഇംഗ്ലീഷ്" : "English"}>
                      {TRANSLATIONS.filter((t) => t.languageCode === "en" && t.id !== primaryId).map(
                        (t) => (
                          <option key={t.id} value={t.id}>
                            {t.code}
                          </option>
                        )
                      )}
                    </optgroup>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 h-3 w-3 text-[#224869] dark:text-[#8ebae0] opacity-75"
                    aria-hidden="true"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark mode"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 cursor-pointer transition-colors shrink-0"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-[#d4b47b]" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print chapter"
              className="hidden xl:inline-flex h-9 w-9 items-center justify-center rounded-full text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10 cursor-pointer transition-colors shrink-0"
            >
              <Printer className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleDistractionFree}
              aria-pressed={distractionFree}
              aria-label={distractionFree ? exitFullscreenLabel : distractionFreeLabel}
              className={`hidden md:inline-flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition-colors shrink-0 ${
                distractionFree
                  ? "bg-[#1b1815]/10 text-[#1b1815] dark:bg-white/14 dark:text-[#f4efe6]"
                  : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10"
              }`}
            >
              {distractionFree ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleSideNotes}
              aria-pressed={showSideNotes}
              aria-label={locale === "ml" ? "പഠന വശങ്ങൾ" : "Study Sides"}
              className={`hidden lg:inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                showSideNotes
                  ? "bg-[#2e5a44] text-[#faf7f2] shadow-xs dark:bg-[#7ec49f] dark:text-[#111915]"
                  : "text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#1b1815]/6 dark:hover:bg-white/10"
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{locale === "ml" ? "പഠന വശങ്ങൾ" : "Study Sides"}</span>
            </button>

            {showSideNotes && verseCount > 0 && (
              <button
                type="button"
                onClick={onJumpToStudyNotes}
                className={`${
                  distractionFree && !compareId ? "xl:hidden" : ""
                } hidden sm:inline-flex h-9 items-center gap-1 rounded-full border border-[#2e5a44]/30 dark:border-[#7ec49f]/35 bg-[#faf7f2]/85 dark:bg-[#191f1b]/85 px-2.5 text-[11px] font-semibold text-[#26513c] dark:text-[#88cca8] hover:border-[#2e5a44] cursor-pointer whitespace-nowrap shrink-0`}
              >
                <Layers className="h-3 w-3" aria-hidden="true" />
                <span>{locale === "ml" ? "കുറിപ്പുകൾ ↓" : "Notes ↓"}</span>
              </button>
            )}

            {onLaunchSbnLive && (
              <button
                type="button"
                data-testid="reader-sbn-live-btn"
                onClick={onLaunchSbnLive}
                title={locale === "ml" ? "SBN ലൈവ് പ്രൊജക്ഷൻ തുറക്കുക" : "Launch SBN Live Projection"}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border border-[#1D4ED8]/30 dark:border-[#60A5FA]/35 bg-[#0A1224] dark:bg-[#172554] px-3 text-[11px] font-semibold text-white hover:bg-[#1D4ED8] dark:hover:bg-[#1D4ED8] cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Radio className="h-3.5 w-3.5 text-[#93C5FD]" aria-hidden="true" />
                <span>{locale === "ml" ? "SBN ലൈവ്" : "SBN Live"}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="reader-header-mentor-btn"
              onClick={() => onOpenStudyMentor([`${currentBook.id}.${chapter}.1`], primaryId)}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#e5c78f] via-[#c7a46b] to-[#b58c4c] pl-3 pr-1.5 text-[11px] font-semibold text-[#1b1815] shadow-[0_6px_16px_-10px_rgba(154,116,59,0.5)] hover:brightness-105 cursor-pointer transition-all whitespace-nowrap shrink-0"
            >
              <span>{studyMentorLabel}</span>
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8]">
                <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>

        {/* Compact Mobile Sub-Strip: Chapter Info, Notes Jump & Study in Mentor */}
        <div className="sm:hidden mt-1 pt-1 border-t border-black/6 dark:border-white/8 flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-medium text-[#574f46] dark:text-[#c7bfb4] font-mono-tabular tabular-nums truncate">
            {locale === "ml"
              ? `അധ്യായം ${chapter}/${currentBook.chapterCount}`
              : `Ch ${chapter}/${currentBook.chapterCount}`}
            {verseCount > 0 && ` · ${verseCount} ${locale === "ml" ? "വാക്യം" : "v"}`}
          </span>

          <div className="flex items-center gap-3 shrink-0">
            {onLaunchSbnLive && (
              <button
                type="button"
                data-testid="mobile-reader-sbn-live-btn"
                onClick={onLaunchSbnLive}
                className="inline-flex items-center gap-1 rounded-full bg-[#0A1224] dark:bg-[#1D4ED8] px-2.5 py-0.5 text-[10.5px] font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Radio className="h-2.5 w-2.5 text-[#93C5FD]" aria-hidden="true" />
                <span>{locale === "ml" ? "SBN ലൈവ്" : "SBN Live"}</span>
              </button>
            )}
            {showSideNotes && verseCount > 0 && (
              <button
                type="button"
                onClick={onJumpToStudyNotes}
                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#26513c] dark:text-[#88cca8] cursor-pointer whitespace-nowrap"
              >
                <Layers className="h-2.5 w-2.5" aria-hidden="true" />
                <span>{locale === "ml" ? "കുറിപ്പുകൾ ↓" : "Notes ↓"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenStudyMentor([`${currentBook.id}.${chapter}.1`], primaryId)}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#7d5721] dark:text-[#e5c78f] cursor-pointer whitespace-nowrap"
            >
              <span>{studyMentorLabel}</span>
              <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Full-Bible + Manglish Verse Search Drawer */}
      <AnimatePresence>
        {showVerseSearch && (
          <motion.div
            data-testid="bible-reader-search-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 overflow-hidden border-t border-black/10 dark:border-white/12 bg-white/98 dark:bg-[#0a0a0a]/98 px-3 sm:px-5 lg:px-6"
          >
            <div className="mx-auto max-w-[1280px] py-3.5">
              <BibleVerseSearchPanel
                locale={locale}
                query={verseSearchQuery}
                onQueryChange={onVerseSearchQueryChange}
                onOpenBibleRef={onOpenBibleRefFromSearch}
                onOpenStudyMentor={(vKey) => onOpenStudyMentor([vKey], primaryId)}
                compact
                autoFocus
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Flush Chapter Reading Depth Track */}
      {showChapterProgress && (
        <div className="relative z-10 h-[3px] w-full overflow-hidden bg-[#1b1815]/8 dark:bg-white/10">
          <div
            className={`h-full transition-all duration-300 ${bookTheme.progressBarClass}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </header>
  );
}
