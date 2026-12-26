import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ChevronDown, Clock, Search, X } from "lucide-react";
import type { CanonBook, Locale } from "../../types/bible";
import { CANON_66 } from "../../data/canon";
import {
  getChapterNumbersForBook,
  parseQuickJumpTarget,
  type ReaderPickerStep,
} from "../../lib/verse-navigation";
import {
  shouldUseNativeBookNames,
  type RecentPassageEntry,
} from "../../lib/reader-helpers";

interface Props {
  open: boolean;
  initialStep: ReaderPickerStep;
  locale: Locale;
  primaryTranslationId: string;
  currentBook: CanonBook;
  currentChapter: number;
  selectedVerse?: number;
  pickerBook: CanonBook;
  pickerChapter: number;
  pickerVerseNumbers: number[];
  pickerVersesLoading: boolean;
  pickerVersesEstimated: boolean;
  recents: RecentPassageEntry[];
  onClose: () => void;
  onSelectStep: (step: ReaderPickerStep) => void;
  onExpandBook: (book: CanonBook) => void;
  onSelectChapter: (book: CanonBook, chapter: number) => void;
  onSelectVerse: (book: CanonBook, chapter: number, verse: number) => void;
  onSelectRecent: (recent: RecentPassageEntry) => void;
}

export function ReaderBooksDrawer({
  open,
  initialStep,
  locale,
  primaryTranslationId,
  currentBook,
  currentChapter,
  selectedVerse,
  pickerBook,
  pickerChapter,
  pickerVerseNumbers,
  pickerVersesLoading,
  pickerVersesEstimated,
  recents,
  onClose,
  onSelectStep,
  onExpandBook,
  onSelectChapter,
  onSelectVerse,
  onSelectRecent,
}: Props) {
  const [filter, setFilter] = useState<"ALL" | "OT" | "NT">("ALL");
  const [query, setQuery] = useState("");
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const expandedRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const useNativeMl = shouldUseNativeBookNames(locale, primaryTranslationId);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    if (initialStep === "chapter" || initialStep === "book") {
      setExpandedSlug(currentBook.slug);
    }
  }, [open, initialStep, currentBook.slug]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open && expandedSlug && initialStep !== "verse") {
      const timer = window.setTimeout(() => {
        expandedRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [open, expandedSlug, initialStep]);

  const filteredBooks = useMemo(() => {
    const clean = query.trim().toLowerCase();
    return CANON_66.filter((book) => {
      if (filter !== "ALL" && book.testament !== filter) return false;
      if (!clean) return true;
      return (
        book.nameEn.toLowerCase().includes(clean) ||
        book.nameMl.includes(query.trim()) ||
        book.id.toLowerCase().includes(clean) ||
        book.slug.includes(clean)
      );
    });
  }, [filter, query]);

  const quickJumpTarget = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return null;
    return parseQuickJumpTarget(trimmed, CANON_66);
  }, [query]);

  const isVerseStep = initialStep === "verse";
  const pickerBookTitle = useNativeMl ? pickerBook.nameMl : pickerBook.nameEn;

  function handleBookRowClick(book: CanonBook) {
    if (expandedSlug === book.slug) {
      setExpandedSlug(null);
      return;
    }
    setExpandedSlug(book.slug);
    onExpandBook(book);
  }

  function handleQuerySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!quickJumpTarget) return;
    if (quickJumpTarget.verse !== undefined) {
      onSelectVerse(quickJumpTarget.book, quickJumpTarget.chapter, quickJumpTarget.verse);
    } else {
      onSelectChapter(quickJumpTarget.book, quickJumpTarget.chapter);
    }
  }

  return (
    <AnimatePresence>
      {open && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
            className="no-print fixed inset-0 z-50 flex flex-col md:items-center md:justify-center md:bg-[#12100e]/40 md:backdrop-blur-xs md:p-6"
          >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={isVerseStep ? "Select verse" : "Select Bible book"}
            data-testid="reader-books-drawer"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-1 md:flex-none w-full md:max-w-2xl md:max-h-[82vh] flex-col overflow-hidden md:rounded-2xl md:border md:border-[#1b1815]/12 md:dark:border-white/14 md:shadow-2xl bg-[#faf7f2] dark:bg-[#12100e] text-[#1b1815] dark:text-[#f4efe6]"
          >
          {/* Top Header */}
          <div className="shrink-0 border-b border-[#1b1815]/10 dark:border-white/10 bg-[#f6f2ea]/95 dark:bg-[#161310]/95 backdrop-blur-xl px-3 sm:px-6">
            <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isVerseStep) {
                      onSelectStep("book");
                    } else {
                      onClose();
                    }
                  }}
                  aria-label={isVerseStep ? "Back to books" : "Close books picker"}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-[#1b1815]/8 dark:hover:bg-white/10 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <h2 className="font-display text-lg font-bold tracking-tight truncate">
                  {isVerseStep
                    ? locale === "ml"
                      ? "വാക്യം തിരഞ്ഞെടുക്കുക"
                      : "Select Verse"
                    : locale === "ml"
                      ? "പുസ്തകങ്ങൾ"
                      : "Books"}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#1b1815]/12 dark:border-white/12 text-[#574f46] dark:text-[#c7bfb4] hover:text-[#1b1815] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isVerseStep && (
              <div className="mx-auto max-w-3xl pb-3 space-y-2.5">
                <form onSubmit={handleQuerySubmit} className="relative flex items-center">
                  <Search
                    className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6b6257] dark:text-[#a99f92]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                      locale === "ml"
                        ? "പുസ്തകം തിരയുക (ഉദാ: യോഹന്നാൻ 3:16)"
                        : "Search book or jump (e.g. John 3:16)"
                    }
                    className="w-full rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-[#1c1916] pl-10 pr-24 py-2 text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#7c7266] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
                  />
                  {quickJumpTarget && (
                    <button
                      type="submit"
                      className="absolute right-1.5 rounded-full bg-[#9a743b] dark:bg-[#d4b47b] px-3 py-1 text-xs font-semibold text-white dark:text-[#141210] cursor-pointer"
                    >
                      {locale === "ml" ? "തുറക്കുക" : "Go"}
                    </button>
                  )}
                </form>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: "ALL", label: locale === "ml" ? "എല്ലാം (66)" : "All (66)" },
                      { id: "OT", label: locale === "ml" ? "പഴയ നിയമം" : "Old Testament" },
                      { id: "NT", label: locale === "ml" ? "പുതിയ നിയമം" : "New Testament" },
                    ] as const
                  ).map((item) => {
                    const active = filter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFilter(item.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#f4efe6] dark:text-[#141210]"
                            : "bg-[#ebe4d8] dark:bg-[#24201b] text-[#574f46] dark:text-[#c7bfb4] hover:bg-[#e1d7c6] dark:hover:bg-[#2f2923]"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {isVerseStep ? (
              <div className="mx-auto max-w-3xl px-4 sm:px-6 py-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl sm:text-3xl font-bold tracking-tight leading-snug">
                      {pickerBookTitle} {pickerChapter}
                    </h3>
                    <p className="text-xs text-[#6b6257] dark:text-[#a99f92] mt-0.5">
                      {pickerVersesLoading
                        ? locale === "ml"
                          ? "വാക്യങ്ങൾ ലോഡ് ചെയ്യുന്നു..."
                          : "Loading verses..."
                        : pickerVersesEstimated
                          ? locale === "ml"
                            ? `${pickerVerseNumbers.length} വാക്യങ്ങൾ (ഏകദേശ എണ്ണം)`
                            : `${pickerVerseNumbers.length} verses (estimated)`
                          : locale === "ml"
                            ? `${pickerVerseNumbers.length} വാക്യങ്ങൾ`
                            : `${pickerVerseNumbers.length} verses`}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectVerse(pickerBook, pickerChapter, 1)}
                    className="self-start sm:self-auto rounded-full border border-[#9a743b]/40 dark:border-[#d4b47b]/40 bg-[#f5ecdc] dark:bg-[#261f16] px-4 py-2 text-xs font-semibold text-[#6e4c1d] dark:text-[#ecd2a4] hover:bg-[#9a743b] hover:text-white dark:hover:bg-[#d4b47b] dark:hover:text-[#141210] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {locale === "ml" ? "അധ്യായം വായിക്കുക" : "Read Chapter"}
                  </button>
                </div>

                <div
                  data-testid="reader-verse-grid"
                  className="grid grid-cols-5 sm:grid-cols-7 gap-2"
                >
                  {pickerVerseNumbers.map((vNum) => {
                    const isActive =
                      pickerBook.id === currentBook.id &&
                      pickerChapter === currentChapter &&
                      selectedVerse === vNum;
                    return (
                      <button
                        key={vNum}
                        type="button"
                        onClick={() => onSelectVerse(pickerBook, pickerChapter, vNum)}
                        className={`flex h-12 items-center justify-center rounded-xl border text-base font-semibold font-mono-tabular tabular-nums cursor-pointer transition-all ${
                          isActive
                            ? "border-[#9a743b] bg-[#9a743b] text-white dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#141210] shadow-xs"
                            : "border-[#1b1815]/10 dark:border-white/10 bg-white dark:bg-[#1c1916] hover:border-[#9a743b] dark:hover:border-[#d4b47b] hover:bg-[#f5ecdc] dark:hover:bg-[#28221b]"
                        }`}
                      >
                        {vNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-3xl divide-y divide-[#1b1815]/8 dark:divide-white/8 px-2 sm:px-4 pb-6">
                {filteredBooks.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#6b6257] dark:text-[#a99f92]">
                    {locale === "ml" ? "പുസ്തകങ്ങളൊന്നും കണ്ടെത്തിയില്ല." : "No matching books found."}
                  </p>
                ) : (
                  filteredBooks.map((book) => {
                    const isExpanded = expandedSlug === book.slug;
                    const isCurrentBook = book.id === currentBook.id;
                    const primaryName = useNativeMl ? book.nameMl : book.nameEn;
                    const secondaryName = useNativeMl ? book.nameEn : book.nameMl;
                    const chapters = isExpanded ? getChapterNumbersForBook(book) : [];

                    return (
                      <div
                        key={book.id}
                        ref={isExpanded ? expandedRef : undefined}
                        className="py-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleBookRowClick(book)}
                          aria-expanded={isExpanded}
                          data-testid={`reader-book-row-${book.slug}`}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3.5 text-left cursor-pointer transition-colors ${
                            isExpanded || isCurrentBook
                              ? "bg-[#f3eadc]/90 dark:bg-[#221d17]"
                              : "hover:bg-[#1b1815]/[0.04] dark:hover:bg-white/[0.04]"
                          }`}
                        >
                          <div className="min-w-0 flex items-baseline gap-2.5">
                            <span
                              className={`text-[17px] leading-snug ${
                                isExpanded || isCurrentBook
                                  ? "font-bold text-[#1b1815] dark:text-[#f4efe6]"
                                  : "font-medium text-[#2c2722] dark:text-[#e7dfd3]"
                              }`}
                            >
                              {primaryName}
                            </span>
                            <span className="text-xs text-[#7a7064] dark:text-[#9c9286] truncate">
                              {secondaryName}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-mono-tabular text-[#8a7f72] dark:text-[#998e80]">
                              {book.chapterCount}
                            </span>
                            <ChevronDown
                              className={`h-4 w-4 text-[#6b6257] dark:text-[#a99f92] transition-transform ${
                                isExpanded ? "rotate-180 text-[#9a743b] dark:text-[#d4b47b]" : ""
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                              className="overflow-hidden"
                            >
                              <div
                                data-testid={`reader-chapter-grid-${book.slug}`}
                                className="grid grid-cols-5 sm:grid-cols-8 gap-2 px-3 pt-2 pb-4"
                              >
                                {chapters.map((ch) => {
                                  const isActive = isCurrentBook && ch === currentChapter;
                                  return (
                                    <button
                                      key={ch}
                                      type="button"
                                      onClick={() => onSelectChapter(book, ch)}
                                      className={`flex h-12 items-center justify-center rounded-xl text-base font-semibold font-mono-tabular tabular-nums cursor-pointer transition-colors ${
                                        isActive
                                          ? "bg-[#9a743b] text-white dark:bg-[#d4b47b] dark:text-[#141210] shadow-xs"
                                          : "bg-[#ece5d9] dark:bg-[#231f1a] text-[#1b1815] dark:text-[#f4efe6] hover:bg-[#9a743b]/18 dark:hover:bg-[#d4b47b]/22"
                                      }`}
                                    >
                                      {ch}
                                    </button>
                                  );
                                })}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Pinned Recents Horizontal Strip */}
          {!isVerseStep && recents.length > 0 && (
            <div className="shrink-0 border-t border-[#1b1815]/10 dark:border-white/10 bg-[#f6f2ea]/98 dark:bg-[#171411]/98 px-3 sm:px-6 pt-3 pb-[calc(env(safe-area-inset-bottom)+14px)]">
              <div className="mx-auto max-w-3xl space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                  <Clock className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                  <span>{locale === "ml" ? "സമീപകാലത്ത് വായിച്ചവ" : "Recents"}</span>
                </div>
                <div
                  data-testid="reader-recents-strip"
                  className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {recents.map((item) => {
                    const label = useNativeMl ? item.labelMl : item.labelEn;
                    return (
                      <button
                        key={`${item.bookId}:${item.chapter}:${item.translationId}`}
                        type="button"
                        onClick={() => onSelectRecent(item)}
                        className="flex shrink-0 flex-col items-start rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-white dark:bg-[#221e19] px-3.5 py-2.5 text-left hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors min-w-[146px]"
                      >
                        <span className="text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6] whitespace-nowrap">
                          {label} {item.chapter}:{item.verse}
                        </span>
                        <span className="text-[11px] font-medium uppercase tracking-wide text-[#7c7266] dark:text-[#a99f92]">
                          {item.translationCode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
