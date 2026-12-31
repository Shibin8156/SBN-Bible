import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Music,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongSummary } from "../../types/songs";
import type { SongsCategoryFilter, SongsCollectionTab } from "../../lib/songs-nav";
import { findHighlightedParts, hasMalayalamChars } from "../../lib/bible-search";

const LETTERS = ["ALL", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), "#"];

interface Props {
  open: boolean;
  locale: Locale;
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  onSubmitSearch: (val: string) => void;
  debouncedQuery: string;
  activeCategory: SongsCategoryFilter;
  onSelectCategory: (cat: SongsCategoryFilter) => void;
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
  savedCount: number;
  collectionTabs: SongsCollectionTab[];
  activeLetter: string;
  onSelectLetter: (letter: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  listLoading: boolean;
  listError: string | null;
  items: SongSummary[];
  totalMatches: number;
  page: number;
  totalPages: number;
  onChangePage: (page: number) => void;
  selectedSongId: number | null;
  savedIds: number[];
  onToggleSaveSong: (id: number) => void;
  onSelectSong: (song: SongSummary) => void;
  onClose: () => void;
}

export function SongsSearchModal({
  open,
  locale,
  searchInput,
  onSearchInputChange,
  onSubmitSearch,
  debouncedQuery,
  activeCategory,
  onSelectCategory,
  savedOnly,
  onToggleSavedOnly,
  savedCount,
  collectionTabs,
  activeLetter,
  onSelectLetter,
  hasActiveFilters,
  onResetFilters,
  listLoading,
  listError,
  items,
  totalMatches,
  page,
  totalPages,
  onChangePage,
  selectedSongId,
  savedIds,
  onToggleSaveSong,
  onSelectSong,
  onClose,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] bottom-[calc(58px+env(safe-area-inset-bottom))] md:bottom-0 z-30 flex items-stretch sm:items-start justify-center p-0 sm:p-5 sm:pt-6"
          role="dialog"
          aria-modal="true"
          aria-label={isMl ? "ഗാനങ്ങൾ തിരയുക" : "Search songs"}
          data-testid="songs-search-modal"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.14 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#071120]/50 backdrop-blur-xs"
          />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.99 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="song-finder relative z-10 flex h-full w-full max-w-none flex-col overflow-hidden rounded-none border-0 bg-[#FAFBFD] dark:bg-[#0D1829] shadow-[0_28px_70px_-20px_rgba(7,17,32,0.45)] sm:h-auto sm:max-h-[calc(100vh-112px)] sm:max-w-3xl sm:rounded-[22px] sm:border sm:border-[#1E3A5F]/15 dark:sm:border-[#93C5FD]/18"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-2.5 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 px-4 py-3.5">
              <Search
                className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-[#38BDF8]"
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                type="text"
                value={searchInput}
                onChange={(e) => onSearchInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onSubmitSearch(searchInput.trim());
                  }
                }}
                data-testid="songs-search-modal-input"
                aria-label={
                  isMl
                    ? "ഗാനത്തിന്റെ പേര്, വരികൾ, അല്ലെങ്കിൽ രചയിതാവിനെ തിരയുക"
                    : "Search song title, Malayalam, Manglish, or lyrics"
                }
                placeholder={
                  isMl
                    ? "പേര്, വരികൾ, അല്ലെങ്കിൽ Manglish തിരയുക..."
                    : "Search song title, Malayalam, Manglish, or lyrics..."
                }
                className="w-full bg-transparent text-sm sm:text-[15px] text-[#0F213A] dark:text-[#F0F6FF] placeholder:text-[#5B7597] dark:placeholder:text-[#7E99BC] focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => onSearchInputChange("")}
                  aria-label={isMl ? "തിരയൽ മായ്ക്കുക" : "Clear search"}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={isMl ? "തിരയൽ അടയ്ക്കുക" : "Close search"}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 px-2.5 text-xs font-medium text-[#445D7E] dark:text-[#9DB6D8] hover:text-[#0F213A] dark:hover:text-white cursor-pointer transition-colors"
              >
                <span className="sm:hidden">{isMl ? "അടയ്ക്കുക" : "Close"}</span>
                <span className="hidden sm:inline">{isMl ? "അടയ്ക്കുക" : "Esc"}</span>
              </button>
            </div>

            {/* Category Tabs & Saved Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#F1F5FB] dark:bg-[#111F35] px-4 py-2">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {collectionTabs.map((tab) => {
                  const active = !savedOnly && activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => onSelectCategory(tab.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                          : "text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/8 hover:text-[#0F213A] dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={onToggleSavedOnly}
                  aria-pressed={savedOnly}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    savedOnly
                      ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                      : "text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/8 hover:text-[#0F213A] dark:hover:text-white"
                  }`}
                >
                  <Bookmark
                    className={`h-3 w-3 ${savedOnly ? "fill-current" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">
                    {isMl ? `സൂക്ഷിച്ചവ (${savedCount})` : `Saved (${savedCount})`}
                  </span>
                </button>
              </div>

              <span className="font-mono-tabular text-[11px] text-[#5B7597] dark:text-[#7E99BC] tabular-nums shrink-0">
                {listLoading
                  ? isMl
                    ? "തിരയുന്നു..."
                    : "Searching..."
                  : `${totalMatches.toLocaleString()} ${isMl ? "ഗാനങ്ങൾ" : "songs"}`}
              </span>
            </div>

            {/* Compact A–Z Rail */}
            <div className="flex items-center justify-between gap-2 border-b border-[#1E3A5F]/8 dark:border-[#93C5FD]/10 px-4 py-1.5 bg-[#F6F9FD] dark:bg-[#0F1C31]">
              <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar">
                {LETTERS.map((l) => {
                  const active = activeLetter === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => onSelectLetter(l)}
                      className={`h-6 min-w-[21px] px-1 rounded text-[11px] font-mono-tabular font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        active
                          ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                          : "text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10"
                      }`}
                    >
                      {l === "ALL" ? "A–Z" : l}
                    </button>
                  );
                })}
              </div>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8]/10 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>{isMl ? "മായ്ക്കുക" : "Reset"}</span>
                </button>
              )}
            </div>

            {/* Results List */}
            <div
              className="flex-1 overflow-y-auto divide-y divide-[#1E3A5F]/8 dark:divide-[#93C5FD]/10"
              data-testid="songs-search-results"
            >
              {listError ? (
                <div className="p-8 text-center text-sm text-rose-700 dark:text-rose-300">
                  {listError}
                </div>
              ) : listLoading ? (
                <div className="flex items-center justify-center gap-2 py-14 text-xs text-[#445D7E] dark:text-[#9DB6D8]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8] dark:text-[#38BDF8]" />
                  <span>{isMl ? "ഗാനങ്ങൾ ലഭ്യമാക്കുന്നു..." : "Loading songs..."}</span>
                </div>
              ) : items.length === 0 ? (
                <div className="p-10 text-center space-y-2.5">
                  <Music
                    className="h-6 w-6 mx-auto text-[#1D4ED8]/60 dark:text-[#38BDF8]/65"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                    {savedOnly
                      ? isMl
                        ? "സൂക്ഷിച്ച ഗാനങ്ങളൊന്നുമില്ല"
                        : "No saved songs yet"
                      : isMl
                        ? "പൊരുത്തപ്പെടുന്ന ഗാനങ്ങൾ കണ്ടെത്തിയില്ല"
                        : "No matching songs found"}
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A5F]/15 dark:border-[#93C5FD]/16 px-3 py-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "എല്ലാം കാണിക്കുക" : "Show All Songs"}</span>
                    </button>
                  )}
                </div>
              ) : (
                items.map((item, idx) => {
                  const isSelected = selectedSongId === item.id;
                  const isSaved = savedIds.includes(item.id);
                  const displayNum =
                    activeCategory === "all"
                      ? (item.catalogNumber ?? item.songNumber ?? (page - 1) * 40 + idx + 1)
                      : (item.songNumber ?? (page - 1) * 40 + idx + 1);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-4 py-2.5 transition-colors ${
                        isSelected
                          ? "bg-[#1D4ED8]/[0.08] dark:bg-[#38BDF8]/[0.14]"
                          : "hover:bg-[#EDF3FB]/80 dark:hover:bg-white/[0.04]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSong(item)}
                        className="min-w-0 flex-1 text-left cursor-pointer space-y-0.5 py-0.5"
                      >
                        <p
                          className={`text-sm font-semibold truncate ${
                            isSelected
                              ? "text-[#1D4ED8] dark:text-[#7DD3FC]"
                              : "text-[#0F213A] dark:text-[#F0F6FF]"
                          }`}
                        >
                          <span className="font-mono-tabular tabular-nums text-[#1D4ED8] dark:text-[#38BDF8] mr-1.5">
                            {displayNum}.
                          </span>
                          {item.nativeTitle || item.title}
                        </p>
                        {item.nativeTitle && item.nativeTitle !== item.title && (
                          <p className="text-xs text-[#5B7597] dark:text-[#7E99BC] truncate">
                            {item.title}
                          </p>
                        )}
                        {item.matchedLine && debouncedQuery && (
                          <p className="text-[11px] text-[#1E3A5F] dark:text-[#BAE6FD] truncate scripture-ml">
                            {findHighlightedParts(
                              item.matchedLine,
                              debouncedQuery,
                              hasMalayalamChars(item.matchedLine) ? "ml" : "en"
                            ).map((seg, segIdx) =>
                              seg.highlight ? (
                                <mark
                                  key={segIdx}
                                  className="rounded bg-[#1D4ED8]/15 dark:bg-[#38BDF8]/25 px-0.5 text-[#0F213A] dark:text-[#F0F9FF] font-semibold"
                                >
                                  {seg.text}
                                </mark>
                              ) : (
                                <span key={segIdx}>{seg.text}</span>
                              )
                            )}
                          </p>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSaveSong(item.id)}
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? isMl
                              ? `${item.title} ബുക്ക്മാർക്ക് നീക്കം ചെയ്യുക`
                              : `Remove ${item.title} from saved`
                            : isMl
                              ? `${item.title} സൂക്ഷിക്കുക`
                              : `Save ${item.title}`
                        }
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg cursor-pointer transition-colors ${
                          isSaved
                            ? "text-[#1D4ED8] dark:text-[#38BDF8]"
                            : "text-[#6D85A5] dark:text-[#7E99BC] hover:text-[#0F213A] dark:hover:text-white"
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#F1F5FB] dark:bg-[#111F35] px-4 py-2">
                <button
                  type="button"
                  disabled={page <= 1 || listLoading}
                  onClick={() => onChangePage(Math.max(1, page - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-white dark:bg-white/6 px-3 py-1 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isMl ? "മുമ്പത്തെ" : "Prev"}</span>
                </button>
                <span className="font-mono-tabular text-xs text-[#445D7E] dark:text-[#9DB6D8] tabular-nums">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || listLoading}
                  onClick={() => onChangePage(Math.min(totalPages, page + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-white dark:bg-white/6 px-3 py-1 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] disabled:opacity-40 cursor-pointer"
                >
                  <span>{isMl ? "അടുത്തത്" : "Next"}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
