import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Search,
  Settings,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongDetail } from "../../types/songs";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../../lib/malayalam-font";
import type { SongsCategoryFilter, SongsCollectionTab } from "../../lib/songs-nav";

export type ScriptMode = "both" | "primary" | "secondary";

interface Props {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  locale: Locale;
  selectedSong: SongDetail | null;
  slideCount: number;
  hasDualScript: boolean;
  scriptMode: ScriptMode;
  onChangeScriptMode: (mode: ScriptMode) => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  malayalamFontId: MalayalamFontId;
  onChangeMalayalamFont: (id: MalayalamFontId) => void;
  isSelectedSaved: boolean;
  onToggleSaveCurrent: () => void;
  copied: boolean;
  onCopyLyrics: () => void;
  onOpenSearch: () => void;
  collectionTabs: SongsCollectionTab[];
  activeCategory: SongsCategoryFilter;
  savedOnly: boolean;
  onSelectCategory: (cat: SongsCategoryFilter) => void;
  onToggleSavedOnly: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function SongsSettingsDrawer({
  open,
  onOpen,
  onClose,
  locale,
  selectedSong,
  slideCount,
  hasDualScript,
  scriptMode,
  onChangeScriptMode,
  fontSize,
  onChangeFontSize,
  malayalamFontId,
  onChangeMalayalamFont,
  isSelectedSaved,
  onToggleSaveCurrent,
  copied,
  onCopyLyrics,
  onOpenSearch,
  collectionTabs,
  activeCategory,
  savedOnly,
  onSelectCategory,
  onToggleSavedOnly,
  hasActiveFilters,
  onResetFilters,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <>
      {/* Single Settings Button on the right side of the screen */}
      <button
        type="button"
        data-testid="songs-settings-btn"
        onClick={onOpen}
        aria-expanded={open}
        aria-label={isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}
        className="fixed right-3 bottom-[76px] md:bottom-auto md:top-[76px] md:right-6 z-30 inline-flex h-11 w-11 md:h-10 md:w-auto items-center justify-center gap-2 rounded-full border border-[#1E3A5F]/15 dark:border-[#93C5FD]/18 bg-[#FFFFFF]/92 dark:bg-[#13233B]/92 md:px-3.5 text-[#0F213A] dark:text-[#F0F6FF] shadow-[0_10px_28px_-10px_rgba(15,33,58,0.28)] backdrop-blur-xl hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#38BDF8]"
      >
        <Settings className="h-4 w-4 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
        <span className="hidden md:inline text-xs font-semibold whitespace-nowrap">
          {isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}
        </span>
      </button>

      {/* Slide-over Settings Drawer */}
      <AnimatePresence>
        {open && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={isMl ? "ഗാന ക്രമീകരണങ്ങൾ" : "Song settings"}
            data-testid="songs-settings-drawer"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              onClick={onClose}
              className="fixed inset-0 bg-[#071120]/45 backdrop-blur-xs"
            />

            <motion.aside
              initial={prefersReducedMotion ? { opacity: 1 } : { x: "100%" }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#FAFBFD] dark:bg-[#0D1829] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#FAFBFD]/95 dark:bg-[#0D1829]/95 backdrop-blur-md px-5 py-4">
                <h2 className="text-base font-bold text-[#0F213A] dark:text-[#F0F6FF]">
                  {isMl ? "ക്രമീകരണങ്ങൾ" : "Settings"}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isMl ? "അടയ്ക്കുക" : "Close settings"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 space-y-6 p-5">
                {/* Lyrics Reading Appearance */}
                <section className="space-y-4">
                  <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                    {isMl ? "വരികളുടെ കാഴ്ച" : "Reading Display"}
                  </h3>

                  {/* Script Mode */}
                  {hasDualScript && (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                        {isMl ? "ലിപി" : "Script"}
                      </p>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                        {(
                          [
                            { id: "primary", en: "Native", ml: "ലിപി" },
                            { id: "both", en: "Both", ml: "രണ്ടും" },
                            { id: "secondary", en: "Manglish", ml: "മംഗ്ലീഷ്" },
                          ] as const
                        ).map((opt) => {
                          const active = scriptMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onChangeScriptMode(opt.id)}
                              className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120] shadow-xs"
                                  : "text-[#445D7E] dark:text-[#9DB6D8] hover:text-[#0F213A] dark:hover:text-white"
                              }`}
                            >
                              {isMl ? opt.ml : opt.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Font Size */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="songs-font-size-range"
                        className="text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]"
                      >
                        {isMl ? "അക്ഷര വലിപ്പം" : "Text Size"}
                      </label>
                      <span className="font-mono-tabular text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] tabular-nums">
                        {fontSize}px
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onChangeFontSize(Math.max(16, fontSize - 2))}
                        aria-label="Decrease lyrics font size"
                        className="inline-flex h-8 w-10 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.05] text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
                      >
                        A-
                      </button>
                      <input
                        id="songs-font-size-range"
                        type="range"
                        min={16}
                        max={36}
                        step={1}
                        value={fontSize}
                        onChange={(e) => onChangeFontSize(Number(e.target.value))}
                        className="flex-1 accent-[#1D4ED8] dark:accent-[#38BDF8] cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => onChangeFontSize(Math.min(36, fontSize + 2))}
                        aria-label="Increase lyrics font size"
                        className="inline-flex h-8 w-10 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.05] text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
                      >
                        A+
                      </button>
                    </div>
                  </div>

                  {/* Malayalam Font */}
                  <div className="space-y-2">
                    <label
                      htmlFor="songs-ml-font-select"
                      className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]"
                    >
                      {isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam Font"}
                    </label>
                    <select
                      id="songs-ml-font-select"
                      data-testid="songs-ml-font-select"
                      value={malayalamFontId}
                      onChange={(e) => onChangeMalayalamFont(e.target.value as MalayalamFontId)}
                      className="w-full rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-[#13233B] px-3 py-2 text-sm font-medium text-[#0F213A] dark:text-[#F0F6FF] focus:border-[#1D4ED8] dark:focus:border-[#38BDF8] focus:outline-none cursor-pointer"
                    >
                      {MALAYALAM_FONT_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {isMl ? preset.labelMl : preset.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </section>

                {/* Song Actions */}
                {selectedSong && (
                  <section className="space-y-3 pt-4 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                      {isMl ? "ഗാനം" : "Song Actions"}
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={onToggleSaveCurrent}
                        aria-pressed={isSelectedSaved}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                          isSelectedSaved
                            ? "border-[#1D4ED8]/40 bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/16 dark:text-[#38BDF8]"
                            : "border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${isSelectedSaved ? "fill-current" : ""}`}
                          aria-hidden="true"
                        />
                        <span>
                          {isSelectedSaved
                            ? isMl
                              ? "സൂക്ഷിച്ചു"
                              : "Saved"
                            : isMl
                              ? "സൂക്ഷിക്കുക"
                              : "Save"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={onCopyLyrics}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                      >
                        {copied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copied ? (isMl ? "പകർത്തി" : "Copied") : isMl ? "പകർത്തുക" : "Copy"}
                        </span>
                      </button>
                    </div>
                  </section>
                )}

                {/* Browse & Collections */}
                <section className="space-y-3 pt-4 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                      {isMl ? "വിഭാഗങ്ങൾ" : "Collections"}
                    </h3>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>{isMl ? "പുനഃക്രമീകരിക്കുക" : "Reset"}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {collectionTabs.map((tab) => {
                      const active = !savedOnly && activeCategory === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            onSelectCategory(tab.id);
                            onClose();
                            onOpenSearch();
                          }}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            active
                              ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120]"
                              : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        onToggleSavedOnly();
                        onClose();
                        onOpenSearch();
                      }}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                        savedOnly
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120]"
                          : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                      }`}
                    >
                      {isMl ? "സൂക്ഷിച്ചവ" : "Saved"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSearch();
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                  >
                    <Search className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>{isMl ? "ഗാനങ്ങൾ തിരയുക" : "Search All Songs"}</span>
                  </button>
                </section>

                {/* Song Details (kept off the main lyrics screen) */}
                {selectedSong && (
                  <section className="space-y-3 pt-4 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                      {isMl ? "ഗാന വിവരങ്ങൾ" : "Song Details"}
                    </h3>
                    <dl className="space-y-2 text-xs">
                      {selectedSong.nativeTitle && selectedSong.nativeTitle !== selectedSong.title && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "ഇംഗ്ലീഷ് പേര്" : "Title"}
                          </dt>
                          <dd className="text-right font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                            {selectedSong.title}
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                          {isMl ? "വിഭാഗം" : "Category"}
                        </dt>
                        <dd className="text-right font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                          {isMl ? selectedSong.categoryLabelMl : selectedSong.categoryLabelEn}
                        </dd>
                      </div>
                      {selectedSong.key && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "കീ" : "Key"}
                          </dt>
                          <dd className="text-right font-mono-tabular font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                            {selectedSong.key}
                          </dd>
                        </div>
                      )}
                      {selectedSong.author && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "രചയിതാവ്" : "Author"}
                          </dt>
                          <dd className="text-right font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                            {selectedSong.author}
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                          {isMl ? "ഭാഗങ്ങൾ" : "Slides"}
                        </dt>
                        <dd className="text-right font-mono-tabular font-medium text-[#0F213A] dark:text-[#F0F6FF] tabular-nums">
                          {slideCount}
                        </dd>
                      </div>
                    </dl>

                    {selectedSong.youtubeUrl && (
                      <a
                        href={selectedSong.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline pt-1"
                      >
                        <span>{isMl ? "YouTube-ൽ കേൾക്കുക" : "Listen on YouTube"}</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}

                    {selectedSong.notes && (
                      <p className="text-xs leading-relaxed text-[#445D7E] dark:text-[#9DB6D8] pt-1">
                        {selectedSong.notes}
                      </p>
                    )}
                  </section>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
