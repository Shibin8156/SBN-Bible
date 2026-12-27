import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Play, Search, X } from "lucide-react";
import { CANON_66 } from "../../data/canon";
import type { CanonBook, Locale, VerseEntry } from "../../types/bible";
import {
  filterCanonBooks,
  loadRecentProjectorBooks,
  parseQuickBibleJump,
  recordRecentProjectorBook,
  type BookFilterCategory,
  type QuickBibleJumpTarget,
} from "../../lib/bible-quick-jump";

export type QuickPickerStep = "book" | "chapter" | "verse";

interface ProjectorQuickReferencePickerProps {
  locale: Locale;
  activeStep: QuickPickerStep;
  selectedBook: CanonBook;
  selectedChapter: number;
  verses: VerseEntry[];
  versesLoading: boolean;
  versesPerSlide: 1 | 2;
  activeSlideIndex: number;
  isViewingLiveChapter: boolean;
  onChangeStep: (step: QuickPickerStep) => void;
  onSelectBook: (slug: string) => void;
  onSelectChapter: (chapter: number) => void;
  onJumpToReference: (target: QuickBibleJumpTarget, projectNow: boolean) => void;
  onProjectVerse: (verseNumber: number) => void;
  onClose: () => void;
}

const BOOK_CATEGORIES: Array<{ id: BookFilterCategory; en: string; ml: string }> = [
  { id: "all", en: "All 66", ml: "എല്ലാം" },
  { id: "ot", en: "OT", ml: "പ.നി." },
  { id: "nt", en: "NT", ml: "പു.നി." },
  { id: "gospels", en: "Gospels", ml: "സുവി." },
  { id: "epistles", en: "Epistles", ml: "ലേഖ." },
];

export function ProjectorQuickReferencePicker({
  locale,
  activeStep,
  selectedBook,
  selectedChapter,
  verses,
  versesLoading,
  versesPerSlide,
  activeSlideIndex,
  isViewingLiveChapter,
  onChangeStep,
  onSelectBook,
  onSelectChapter,
  onJumpToReference,
  onProjectVerse,
  onClose,
}: ProjectorQuickReferencePickerProps) {
  const isMl = locale === "ml";
  const [bookQuery, setBookQuery] = useState("");
  const [bookCategory, setBookCategory] = useState<BookFilterCategory>("all");
  const [numberJumpInput, setNumberJumpInput] = useState("");
  const [recentBooks, setRecentBooks] = useState<CanonBook[]>(() =>
    loadRecentProjectorBooks(CANON_66)
  );

  const bookInputRef = useRef<HTMLInputElement | null>(null);
  const numberInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-focus appropriate input when step changes
  useEffect(() => {
    setNumberJumpInput("");
    const timer = window.setTimeout(() => {
      if (activeStep === "book") {
        bookInputRef.current?.focus();
      } else {
        numberInputRef.current?.focus();
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [activeStep]);

  const parsedJump = useMemo(
    () => (bookQuery.trim().length >= 2 ? parseQuickBibleJump(bookQuery, CANON_66) : null),
    [bookQuery]
  );

  const filteredBooks = useMemo(
    () => filterCanonBooks(bookQuery, bookCategory, CANON_66),
    [bookQuery, bookCategory]
  );

  const chapterNumbers = useMemo(() => {
    const arr = Array.from({ length: selectedBook.chapterCount }, (_, i) => i + 1);
    const numFilter = numberJumpInput.trim();
    if (activeStep === "chapter" && /^\d+$/.test(numFilter)) {
      return arr.filter((n) => String(n).startsWith(numFilter));
    }
    return arr;
  }, [selectedBook.chapterCount, numberJumpInput, activeStep]);

  const verseNumbers = useMemo(() => {
    const arr = verses.map((v) => v.verse);
    const numFilter = numberJumpInput.trim();
    if (activeStep === "verse" && /^\d+$/.test(numFilter)) {
      return arr.filter((n) => String(n).startsWith(numFilter));
    }
    return arr;
  }, [verses, numberJumpInput, activeStep]);

  function handlePickBook(slug: string) {
    recordRecentProjectorBook(slug);
    setRecentBooks(loadRecentProjectorBooks(CANON_66));
    setBookQuery("");
    onSelectBook(slug);
    onChangeStep("chapter");
  }

  function handlePickChapter(ch: number) {
    onSelectChapter(ch);
    onChangeStep("verse");
  }

  function handleBookInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();

    if (parsedJump) {
      recordRecentProjectorBook(parsedJump.book.slug);
      setRecentBooks(loadRecentProjectorBooks(CANON_66));
      setBookQuery("");
      onJumpToReference(parsedJump, parsedJump.hasExplicitVerse);
      return;
    }

    if (filteredBooks.length > 0) {
      handlePickBook(filteredBooks[0].slug);
    }
  }

  function handleNumberInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();

    const parsed = parseInt(numberJumpInput.trim(), 10);
    if (activeStep === "chapter") {
      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= selectedBook.chapterCount) {
        handlePickChapter(parsed);
      } else if (chapterNumbers.length > 0) {
        handlePickChapter(chapterNumbers[0]);
      }
    } else if (activeStep === "verse") {
      const target =
        Number.isFinite(parsed) && verses.some((v) => v.verse === parsed)
          ? parsed
          : verseNumbers[0];
      if (target) {
        onProjectVerse(target);
        onClose();
      }
    }
  }

  const bookLabel = isMl ? selectedBook.nameMl : selectedBook.nameEn;

  return (
    <div
      data-testid="bible-quick-reference-picker"
      className="shrink-0 rounded-xl border border-[#d4b47b]/30 bg-[#0e0e12] p-2.5 sm:p-3 space-y-2"
    >
      {/* Top 3-Step Breadcrumb Bar + Quick Project / Close */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
        <div
          className="inline-flex flex-wrap items-center rounded-lg border border-white/[0.09] bg-[#09090b] p-0.5 gap-0.5"
          role="tablist"
          aria-label="Bible reference selection steps"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeStep === "book"}
            data-testid="quick-picker-tab-book"
            onClick={() => onChangeStep("book")}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
              activeStep === "book"
                ? "bg-[#d4b47b] text-[#14100b]"
                : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            1. {bookLabel}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeStep === "chapter"}
            data-testid="quick-picker-tab-chapter"
            onClick={() => onChangeStep("chapter")}
            className={`rounded-md px-2.5 py-1 text-xs font-mono-tabular font-semibold cursor-pointer transition-colors ${
              activeStep === "chapter"
                ? "bg-[#d4b47b] text-[#14100b]"
                : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            2. {isMl ? `അധ്യാ. ${selectedChapter}` : `Ch ${selectedChapter}`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeStep === "verse"}
            data-testid="quick-picker-tab-verse"
            onClick={() => onChangeStep("verse")}
            className={`rounded-md px-2.5 py-1 text-xs font-mono-tabular font-semibold cursor-pointer transition-colors ${
              activeStep === "verse"
                ? "bg-[#d4b47b] text-[#14100b]"
                : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
            }`}
          >
            3. {isMl ? "വാക്യം" : "Verse"}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="quick-picker-project-ch-btn"
            disabled={versesLoading || verses.length === 0}
            onClick={() => {
              onProjectVerse(verses[0]?.verse ?? 1);
              onClose();
            }}
            className="inline-flex items-center gap-1 rounded-md border border-[#d4b47b]/40 bg-[#d4b47b]/12 px-2.5 py-1 text-[11px] font-semibold text-[#f0dec0] hover:bg-[#d4b47b]/22 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Play className="h-3 w-3 fill-current text-[#d4b47b]" aria-hidden="true" />
            <span>
              {isMl ? `അധ്യാ. ${selectedChapter} ലൈവ്` : `Go Live Ch ${selectedChapter}`}
            </span>
          </button>

          <button
            type="button"
            data-testid="quick-picker-close-btn"
            onClick={onClose}
            aria-label="Close reference picker"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.08] bg-[#0a0a0d] text-zinc-400 hover:text-white hover:border-white/25 cursor-pointer transition-colors"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Step 1: Fast Book Grid + Shorthand Reference Filter */}
      {activeStep === "book" && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#d4b47b]"
                aria-hidden="true"
              />
              <input
                ref={bookInputRef}
                type="text"
                data-testid="quick-picker-book-input"
                value={bookQuery}
                onChange={(e) => setBookQuery(e.target.value)}
                onKeyDown={handleBookInputKeyDown}
                placeholder={
                  isMl
                    ? "പുസ്തകം അല്ലെങ്കിൽ റഫറൻസ് (jn 3 16, ps 23, യോഹ)..."
                    : "Type book or ref (jn 3 16, ps 23, 1co 13, യോഹ)..."
                }
                aria-label="Filter Bible books or type reference jump"
                className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#09090b] pl-8 pr-7 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
              />
              {bookQuery && (
                <button
                  type="button"
                  onClick={() => setBookQuery("")}
                  aria-label="Clear book filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#09090b] p-0.5 gap-0.5 overflow-x-auto max-w-full">
              {BOOK_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`quick-picker-cat-${cat.id}`}
                  onClick={() => setBookCategory(cat.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    bookCategory === cat.id
                      ? "bg-white/[0.12] text-[#f5f2eb] font-semibold"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {isMl ? cat.ml : cat.en}
                </button>
              ))}
            </div>
          </div>

          {/* 1-Click Direct Jump Banner when shorthand ref is typed */}
          {parsedJump && (
            <div
              data-testid="quick-picker-direct-jump-bar"
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#d4b47b]/45 bg-[#d4b47b]/12 px-3 py-2"
            >
              <div className="text-xs text-[#f5f2eb]">
                <span className="text-[11px] text-[#d4b47b] font-semibold mr-1.5">
                  {isMl ? "നേരിട്ട്:" : "Instant Jump:"}
                </span>
                <strong className="font-semibold">
                  {isMl ? parsedJump.book.nameMl : parsedJump.book.nameEn} {parsedJump.chapter}
                  {parsedJump.verse ? `:${parsedJump.verse}` : ""}
                </strong>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="quick-picker-jump-open-btn"
                  onClick={() => {
                    recordRecentProjectorBook(parsedJump.book.slug);
                    setBookQuery("");
                    onJumpToReference(parsedJump, false);
                  }}
                  className="rounded-md border border-white/[0.15] bg-[#0a0a0d] px-2.5 py-1 text-[11px] font-medium text-zinc-200 hover:text-white cursor-pointer"
                >
                  {isMl ? "തുറക്കുക" : "Open"}
                </button>
                <button
                  type="button"
                  data-testid="quick-picker-jump-live-btn"
                  onClick={() => {
                    recordRecentProjectorBook(parsedJump.book.slug);
                    setBookQuery("");
                    onJumpToReference(parsedJump, true);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer"
                >
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                </button>
              </div>
            </div>
          )}

          {/* Recent / Frequent Church Books */}
          {!bookQuery.trim() && bookCategory === "all" && recentBooks.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-2">
              <span className="shrink-0 text-[11px] font-medium text-zinc-500">
                {isMl ? "വേഗം:" : "Fast:"}
              </span>
              {recentBooks.map((b) => {
                const isActive = b.slug === selectedBook.slug;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    data-testid={`quick-picker-recent-${b.slug}`}
                    onClick={() => handlePickBook(b.slug)}
                    className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                      isActive
                        ? "border-[#d4b47b]/70 bg-[#d4b47b]/15 text-[#f2d7a4]"
                        : "border-white/[0.08] bg-[#0a0a0d] text-zinc-300 hover:border-[#d4b47b]/40 hover:text-white"
                    }`}
                  >
                    {isMl ? b.nameMl : b.nameEn}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact 66-Book Tap Grid */}
          <div
            data-testid="quick-picker-book-grid"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-[280px] sm:max-h-[250px] overflow-y-auto overscroll-contain pr-0.5"
          >
            {filteredBooks.length === 0 ? (
              <p className="col-span-full py-6 text-center text-xs text-zinc-400">
                {isMl
                  ? `"${bookQuery}" എന്ന പുസ്തകം കണ്ടെത്തിയില്ല.`
                  : `No book matched "${bookQuery}". Try e.g. jn, ps, rom, 1co.`}
              </p>
            ) : (
              filteredBooks.map((b) => {
                const canonicalNum = CANON_66.indexOf(b) + 1;
                const isSelected = b.slug === selectedBook.slug;
                return (
                  <button
                    key={b.slug}
                    type="button"
                    data-testid={`quick-picker-book-${b.slug}`}
                    onClick={() => handlePickBook(b.slug)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left cursor-pointer transition-colors min-h-[42px] ${
                      isSelected
                        ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f5f2eb]"
                        : "border-white/[0.07] bg-[#0a0a0d] text-zinc-200 hover:border-[#d4b47b]/45 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-1.5">
                      <span className="font-mono-tabular text-[10px] text-zinc-500 shrink-0 w-4">
                        {String(canonicalNum).padStart(2, "0")}
                      </span>
                      <span className="truncate text-xs font-semibold">
                        {isMl ? b.nameMl : b.nameEn}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[10px] text-zinc-500 shrink-0">
                      {b.chapterCount}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Step 2: Fast Chapter Number Grid */}
      {activeStep === "chapter" && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-zinc-300">
              <strong className="text-[#f5f2eb] font-semibold">{bookLabel}</strong>
              {" · "}
              <span className="font-mono-tabular text-zinc-400">
                {selectedBook.chapterCount} {isMl ? "അധ്യായങ്ങൾ" : "chapters"}
              </span>
            </span>
            <input
              ref={numberInputRef}
              type="text"
              inputMode="numeric"
              data-testid="quick-picker-chapter-input"
              value={numberJumpInput}
              onChange={(e) => setNumberJumpInput(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={handleNumberInputKeyDown}
              placeholder={isMl ? "അധ്യായം # + Enter" : "Type ch # & Enter"}
              aria-label="Filter or jump to chapter number"
              className="h-9 w-36 rounded-lg border border-white/[0.1] bg-[#09090b] px-2.5 text-xs font-mono-tabular text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
            />
          </div>

          <div
            data-testid="quick-picker-chapter-grid"
            className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-[260px] sm:max-h-[240px] overflow-y-auto overscroll-contain pr-0.5"
          >
            {chapterNumbers.map((ch) => {
              const isSelected = ch === selectedChapter;
              return (
                <button
                  key={ch}
                  type="button"
                  data-testid={`quick-picker-ch-${ch}`}
                  onClick={() => handlePickChapter(ch)}
                  className={`h-10 rounded-lg border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                    isSelected
                      ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b] font-bold"
                      : "border-white/[0.08] bg-[#0a0a0d] text-zinc-200 hover:border-[#d4b47b]/55 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  {ch}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3: Fast Verse Number Grid -> 1-Tap Go Live */}
      {activeStep === "verse" && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-zinc-300">
              <strong className="text-[#f5f2eb] font-semibold">
                {bookLabel} {selectedChapter}
              </strong>
              {" · "}
              <span className="text-zinc-400">
                {isMl
                  ? "ലൈവ് ചെയ്യാൻ വാക്യ നമ്പർ ടാപ്പ് ചെയ്യുക"
                  : "Tap verse # to go live instantly"}
              </span>
            </span>
            <input
              ref={numberInputRef}
              type="text"
              inputMode="numeric"
              data-testid="quick-picker-verse-input"
              value={numberJumpInput}
              onChange={(e) => setNumberJumpInput(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={handleNumberInputKeyDown}
              placeholder={isMl ? "വാക്യം # + Enter" : "Type v # & Enter"}
              aria-label="Filter or jump to verse number and go live"
              className="h-9 w-36 rounded-lg border border-white/[0.1] bg-[#09090b] px-2.5 text-xs font-mono-tabular text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
            />
          </div>

          {versesLoading ? (
            <div className="flex items-center justify-center py-8 text-xs text-zinc-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#d4b47b]" />
              <span>{isMl ? "വാക്യങ്ങൾ ലോഡ് ചെയ്യുന്നു..." : "Loading chapter verses..."}</span>
            </div>
          ) : (
            <div
              data-testid="quick-picker-verse-grid"
              className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-[260px] sm:max-h-[240px] overflow-y-auto overscroll-contain pr-0.5"
            >
              {verseNumbers.map((verseNum) => {
                const actualIdx = Math.max(
                  0,
                  verses.findIndex((v) => v.verse === verseNum)
                );
                const slideIdx = Math.floor(actualIdx / versesPerSlide);
                const isLive = isViewingLiveChapter && activeSlideIndex === slideIdx;
                return (
                  <button
                    key={verseNum}
                    type="button"
                    data-testid={`quick-picker-verse-${verseNum}`}
                    onClick={() => {
                      onProjectVerse(verseNum);
                      onClose();
                    }}
                    className={`h-10 rounded-lg border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                      isLive
                        ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b] font-bold"
                        : "border-white/[0.08] bg-[#0a0a0d] text-zinc-200 hover:border-[#d4b47b]/60 hover:bg-[#d4b47b]/15 hover:text-[#f2d7a4]"
                    }`}
                  >
                    {verseNum}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
