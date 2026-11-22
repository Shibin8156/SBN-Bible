import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CanonBook, Locale, StudyResult } from "../types/bible";
import { CANON_66, TRANSLATIONS, findBookBySlugOrQuery } from "../data/canon";
import { UI_COPY } from "../data/i18n";
import { offlineDb } from "../lib/offline-db";
import { VoiceMicButton } from "./VoiceMicButton";
import {
  ArrowRight,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  Printer,
  RotateCcw,
  X,
} from "lucide-react";

interface Props {
  locale: Locale;
  initialRef?: string;
  initialTranslation?: string;
  onOpenBibleRef: (bookSlug: string, chapter: number) => void;
}

type PickerStep = "book" | "chapter" | "verse";
type TestamentFilter = "ALL" | "OT" | "NT";

const studyClientCache = new Map<string, StudyResult>();

function formatPassageDisplay(
  book: CanonBook,
  chapter: number,
  verse: number | "all",
  locale: Locale
): string {
  const bookName = locale === "ml" ? book.nameMl : book.nameEn;
  if (verse === "all") {
    return locale === "ml" ? `${bookName} ${chapter}` : `${bookName} Chapter ${chapter}`;
  }
  return `${bookName} ${chapter}:${verse}`;
}

function parsePassageKey(raw: string): {
  bookId: string;
  chapter: number;
  verse: number | "all";
  isSingleKey: boolean;
} {
  const trimmed = raw.trim();
  const singleMatch = /^([A-Z0-9]{3})\.(\d+)\.(\d+)$/i.exec(trimmed);
  if (singleMatch) {
    const book = CANON_66.find((b) => b.id === singleMatch[1].toUpperCase());
    if (book) {
      const ch = Math.max(1, Math.min(book.chapterCount, parseInt(singleMatch[2], 10) || 1));
      const v = Math.max(1, parseInt(singleMatch[3], 10) || 1);
      return { bookId: book.id, chapter: ch, verse: v, isSingleKey: true };
    }
  }
  return { bookId: "JHN", chapter: 4, verse: 14, isSingleKey: false };
}

function findBookSmart(query: string): CanonBook | undefined {
  const direct = findBookBySlugOrQuery(query);
  if (direct) return direct;
  const normalized = query
    .trim()
    .toLowerCase()
    .replace(/^(\d)\s+/, "$1-")
    .replace(/\s+/g, "-");
  if (!normalized) return undefined;
  return CANON_66.find(
    (b) =>
      b.slug.startsWith(normalized) ||
      b.nameEn.toLowerCase().replace(/\s+/g, "").startsWith(normalized.replace(/-/g, ""))
  );
}

function parseSmartPassageInput(raw: string): {
  book: CanonBook;
  chapter: number;
  verse: number | "all";
  isExact: boolean;
} | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes(",") || /\d\s*-\s*\d/.test(trimmed)) return null;

  const keyParsed = parsePassageKey(trimmed);
  if (keyParsed.isSingleKey) {
    const book = CANON_66.find((b) => b.id === keyParsed.bookId);
    if (book) {
      return {
        book,
        chapter: keyParsed.chapter,
        verse: keyParsed.verse,
        isExact: true,
      };
    }
  }

  const refMatch = /^(.+?)\s+(?:ch(?:apter)?\.?\s*)?(\d+)(?:[:.\s]+(\d+))?$/i.exec(trimmed);
  if (!refMatch) return null;

  const book = findBookSmart(refMatch[1]);
  if (!book) return null;

  const chNum = Math.max(1, Math.min(book.chapterCount, parseInt(refMatch[2], 10) || 1));
  const vNum = refMatch[3] ? Math.max(1, parseInt(refMatch[3], 10) || 1) : "all";
  return {
    book,
    chapter: chNum,
    verse: vNum,
    isExact: true,
  };
}

export function StudyMentorView({
  locale,
  initialRef = "JHN.4.14",
  initialTranslation = "en-web",
}: Props) {
  const copy = UI_COPY[locale].study;

  const initialParsed = useMemo(() => parsePassageKey(initialRef), [initialRef]);
  const initialBook = useMemo(
    () => CANON_66.find((b) => b.id === initialParsed.bookId) || CANON_66[42],
    [initialParsed.bookId]
  );

  const [entryType, setEntryType] = useState("passage");
  const [queryOrRef, setQueryOrRef] = useState(() =>
    initialParsed.isSingleKey
      ? formatPassageDisplay(initialBook, initialParsed.chapter, initialParsed.verse, locale)
      : initialRef
  );
  const [selectedBookId, setSelectedBookId] = useState(initialParsed.bookId);
  const [selectedChapter, setSelectedChapter] = useState(initialParsed.chapter);
  const [selectedVerse, setSelectedVerse] = useState<number | "all">(initialParsed.verse);
  const [chapterVerseCount, setChapterVerseCount] = useState<number>(54);

  // 3-in-1 Expandable Grid state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<PickerStep>("book");
  const [testamentFilter, setTestamentFilter] = useState<TestamentFilter>("ALL");
  const smartBarWrapperRef = useRef<HTMLDivElement | null>(null);

  const [translationId, setTranslationId] = useState(initialTranslation);
  const [studyLanguage, setStudyLanguage] = useState<Locale>(locale);
  const [depth, setDepth] = useState<"comprehensive" | "concise">("comprehensive");

  const [loading, setLoading] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [study, setStudy] = useState<StudyResult | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!loading) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [loading]);

  const selectedBook = useMemo(
    () => CANON_66.find((b) => b.id === selectedBookId) || CANON_66[42], // defaults to John
    [selectedBookId]
  );

  useEffect(() => {
    if (!initialRef) return;
    const parsed = parsePassageKey(initialRef);
    if (parsed.isSingleKey) {
      const book = CANON_66.find((b) => b.id === parsed.bookId) || CANON_66[42];
      setSelectedBookId(parsed.bookId);
      setSelectedChapter(parsed.chapter);
      setSelectedVerse(parsed.verse);
      setQueryOrRef(formatPassageDisplay(book, parsed.chapter, parsed.verse, locale));
    } else {
      setQueryOrRef(initialRef);
    }
    setPickerOpen(false);
  }, [initialRef, locale]);

  // Close expandable 3-in-1 grid on click outside or Escape
  useEffect(() => {
    if (!pickerOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (smartBarWrapperRef.current && !smartBarWrapperRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setPickerOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [pickerOpen]);

  const filteredBooks = useMemo(() => {
    if (testamentFilter === "ALL") return CANON_66;
    return CANON_66.filter((b) => b.testament === testamentFilter);
  }, [testamentFilter]);

  // Keep verse selector populated with exact verse count for the chosen Book + Chapter
  useEffect(() => {
    if (entryType !== "passage") return;
    let cancelled = false;
    const fallbackCount =
      selectedBook.id === "PSA" && selectedChapter === 119
        ? 176
        : Math.max(50, typeof selectedVerse === "number" ? selectedVerse : 50);

    async function loadChapterVerseCount() {
      try {
        const cached = await offlineDb.cachedChapters.get(
          `en-web:${selectedBook.id}:${selectedChapter}`
        );
        if (!cancelled && cached?.verses?.length) {
          setChapterVerseCount(cached.verses.length);
          return;
        }
        const resp = await fetch(
          `/api/bible/chapter?book=${encodeURIComponent(selectedBook.slug)}&chapter=${selectedChapter}&versions=en-web`
        );
        if (!resp.ok || cancelled) {
          if (!cancelled) setChapterVerseCount(fallbackCount);
          return;
        }
        const data = (await resp.json()) as {
          translations?: Record<string, { verses?: { verse: number }[] }>;
        };
        const count = data.translations?.["en-web"]?.verses?.length;
        if (!cancelled) {
          setChapterVerseCount(count && count > 0 ? count : fallbackCount);
        }
      } catch {
        if (!cancelled) setChapterVerseCount(fallbackCount);
      }
    }

    void loadChapterVerseCount();
    return () => {
      cancelled = true;
    };
  }, [entryType, selectedBook.id, selectedBook.slug, selectedChapter, selectedVerse]);

  function applyPassageSelection(
    bookId: string,
    chapter: number,
    verse: number | "all"
  ) {
    const book = CANON_66.find((b) => b.id === bookId) || CANON_66[42];
    const safeChapter = Math.max(1, Math.min(book.chapterCount, chapter));
    setSelectedBookId(book.id);
    setSelectedChapter(safeChapter);
    setSelectedVerse(verse);
    setQueryOrRef(formatPassageDisplay(book, safeChapter, verse, locale));
  }

  function handleVoiceTranscript(nextValue: string) {
    setQueryOrRef(nextValue);
    if (entryType !== "passage") return;
    const smart = parseSmartPassageInput(nextValue);
    if (smart) {
      applyPassageSelection(smart.book.id, smart.chapter, smart.verse);
    }
  }

  function openGridAtStep(step: PickerStep) {
    if (entryType !== "passage") return;
    if (pickerOpen && pickerStep === step) {
      setPickerOpen(false);
      return;
    }
    setPickerStep(step);
    setPickerOpen(true);
  }

  function applyQuickPreset(presetKey: string) {
    setEntryType("passage");
    const parsed = parsePassageKey(presetKey);
    if (parsed.isSingleKey) {
      applyPassageSelection(parsed.bookId, parsed.chapter, parsed.verse);
    } else {
      setQueryOrRef(presetKey);
    }
    setPickerOpen(false);
  }

  function resolveSubmitQuery(): string {
    const trimmed = queryOrRef.trim();
    if (!trimmed) return "";
    if (entryType !== "passage") return trimmed;

    const smart = parseSmartPassageInput(trimmed);
    if (smart) {
      return smart.verse === "all"
        ? `${smart.book.nameEn} Chapter ${smart.chapter}`
        : `${smart.book.id}.${smart.chapter}.${smart.verse}`;
    }
    return trimmed;
  }

  async function runStudyGeneration() {
    const apiQuery = resolveSubmitQuery();
    if (!apiQuery) return;
    setError(null);
    setSaved(false);
    setPickerOpen(false);

    const clientKey = `${entryType}|${apiQuery.toLowerCase()}|${translationId}|${studyLanguage}|${depth}`;
    const cached = studyClientCache.get(clientKey);
    if (cached) {
      setStudy(cached);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 75000);

    try {
      const resp = await fetch("/api/study/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          entryType,
          queryOrRef: apiQuery,
          translationId,
          studyLanguage,
          depth,
        }),
      });

      const rawText = await resp.text();
      let data: { study?: StudyResult; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { study?: StudyResult; error?: string };
        } catch {
          data = {};
        }
      }

      if (!resp.ok || !data.study) {
        throw new Error(
          data.error ||
            (resp.status >= 500
              ? locale === "ml"
                ? "എ.ഐ. സെർവർ താൽക്കാലികമായി തിരക്കിലാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക."
                : "The AI study mentor is temporarily busy. Please tap Retry."
              : "Unable to generate study.")
        );
      }
      studyClientCache.set(clientKey, data.study);
      setStudy(data.study);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          locale === "ml"
            ? "പഠനം തയ്യാറാക്കാൻ കൂടുതൽ സമയം എടുത്തു. ദയവായി വീണ്ടും ശ്രമിക്കുക."
            : "The study request timed out. Please tap Retry."
        );
      } else {
        setError(err instanceof Error ? err.message : "Study generation failed. Please retry.");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    await runStudyGeneration();
  }

  async function handleSaveToLibrary() {
    if (!study) return;
    await offlineDb.savedStudies.add({
      title: study.title,
      passageOrTopic: study.passageOrTopic,
      study,
      createdAt: Date.now(),
    });
    setSaved(true);
  }

  const effectiveVerseCount = Math.max(
    chapterVerseCount,
    typeof selectedVerse === "number" ? selectedVerse : 1
  );

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Study Request Studio — Clean & Simple */}
      <section className="no-print relative overflow-hidden rounded-[24px] sm:rounded-[28px] bg-[#1c1916] text-[#f4efe6] border border-white/10 p-4 sm:p-7 space-y-5 shadow-[0_20px_48px_-22px_rgba(27,24,21,0.36)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f4efe6] tracking-tight text-balance">
              {copy.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#c7bfb4] leading-relaxed max-w-2xl">
              {copy.subtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 self-start rounded-full border border-white/12 bg-white/[0.06] p-1 text-xs shrink-0">
            {(
              [
                { id: "comprehensive", label: locale === "ml" ? "വിശദമായത്" : "Detailed" },
                { id: "concise", label: locale === "ml" ? "ലളിതം" : "Quick" },
              ] as const
            ).map((opt) => {
              const active = depth === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDepth(opt.id)}
                  className={`relative rounded-full px-3.5 py-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    active ? "text-[#1b1815]" : "text-[#d6cec2] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="studyDepthIndicator"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-[#f3efe8] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          {/* Step 1: Study Mode Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                { id: "passage", en: "Passage", ml: "വാക്യം / അധ്യായം" },
                { id: "character", en: "Character", ml: "വ്യക്തി" },
                { id: "place", en: "Place", ml: "സ്ഥലം" },
                { id: "topic", en: "Topic", ml: "വിഷയം" },
                { id: "question", en: "Question", ml: "ചോദ്യം" },
              ] as const
            ).map((tab) => {
              const active = entryType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setEntryType(tab.id);
                    if (tab.id === "passage") {
                      const smart = parseSmartPassageInput(queryOrRef);
                      if (smart) {
                        setSelectedBookId(smart.book.id);
                        setSelectedChapter(smart.chapter);
                        setSelectedVerse(smart.verse);
                        setQueryOrRef(
                          formatPassageDisplay(smart.book, smart.chapter, smart.verse, locale)
                        );
                      } else {
                        applyPassageSelection(selectedBookId, selectedChapter, selectedVerse);
                      }
                    } else {
                      setPickerOpen(false);
                      if (parseSmartPassageInput(queryOrRef)) {
                        setQueryOrRef("");
                      }
                    }
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? "bg-[#c7a46b] text-[#1b1815]"
                      : "border border-white/12 bg-white/[0.05] text-[#d6cec2] hover:bg-white/[0.1] hover:text-white"
                  }`}
                >
                  {locale === "ml" ? tab.ml : tab.en}
                </button>
              );
            })}
          </div>

          {/* Step 2: Unified 3-in-1 Passage Bar (No Text Search) OR Topic/Question Input */}
          <div ref={smartBarWrapperRef} className="space-y-2.5">
            {entryType === "passage" ? (
              <div className="grid grid-cols-12 items-stretch rounded-2xl border border-white/14 bg-white/[0.06] p-1.5 gap-1">
                <button
                  type="button"
                  onClick={() => openGridAtStep("book")}
                  aria-expanded={pickerOpen && pickerStep === "book"}
                  className={`col-span-12 sm:col-span-5 min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left cursor-pointer transition-colors ${
                    pickerOpen && pickerStep === "book"
                      ? "bg-[#c7a46b] text-[#1b1815]"
                      : "bg-[#12100e]/60 text-[#f4efe6] hover:bg-white/[0.08]"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[11px] font-medium ${
                        pickerOpen && pickerStep === "book"
                          ? "text-[#1b1815]/75"
                          : "text-[#a99f92]"
                      }`}
                    >
                      {locale === "ml" ? "പുസ്തകം" : "Book"}
                    </span>
                    <span className="block text-sm font-semibold truncate">
                      {locale === "ml" ? selectedBook.nameMl : selectedBook.nameEn}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      pickerOpen && pickerStep === "book" ? "rotate-180" : "opacity-65"
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openGridAtStep("chapter")}
                  aria-expanded={pickerOpen && pickerStep === "chapter"}
                  className={`col-span-6 sm:col-span-3 min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left cursor-pointer transition-colors ${
                    pickerOpen && pickerStep === "chapter"
                      ? "bg-[#c7a46b] text-[#1b1815]"
                      : "bg-[#12100e]/60 text-[#f4efe6] hover:bg-white/[0.08]"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[11px] font-medium ${
                        pickerOpen && pickerStep === "chapter"
                          ? "text-[#1b1815]/75"
                          : "text-[#a99f92]"
                      }`}
                    >
                      {locale === "ml" ? "അധ്യായം" : "Chapter"}
                    </span>
                    <span className="block font-mono-tabular text-sm font-semibold truncate">
                      {selectedChapter}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      pickerOpen && pickerStep === "chapter" ? "rotate-180" : "opacity-65"
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openGridAtStep("verse")}
                  aria-expanded={pickerOpen && pickerStep === "verse"}
                  className={`col-span-6 sm:col-span-4 min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left cursor-pointer transition-colors ${
                    pickerOpen && pickerStep === "verse"
                      ? "bg-[#c7a46b] text-[#1b1815]"
                      : "bg-[#12100e]/60 text-[#f4efe6] hover:bg-white/[0.08]"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[11px] font-medium ${
                        pickerOpen && pickerStep === "verse"
                          ? "text-[#1b1815]/75"
                          : "text-[#a99f92]"
                      }`}
                    >
                      {locale === "ml" ? "വാക്യം" : "Verse"}
                    </span>
                    <span className="block font-mono-tabular text-sm font-semibold truncate">
                      {selectedVerse === "all"
                        ? locale === "ml"
                          ? "മുഴുവൻ"
                          : "Whole Ch."
                        : selectedVerse}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                      pickerOpen && pickerStep === "verse" ? "rotate-180" : "opacity-65"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-white/14 bg-white/[0.06] px-3.5 py-1.5 focus-within:border-[#c7a46b] transition-colors">
                <input
                  type="text"
                  value={queryOrRef}
                  onChange={(e) => setQueryOrRef(e.target.value)}
                  placeholder={
                    entryType === "character"
                      ? "e.g. David, Samaritan Woman, Paul..."
                      : entryType === "place"
                        ? "e.g. Jerusalem, Capernaum, Sinai..."
                        : entryType === "topic"
                          ? "e.g. Grace, Covenant, Faith..."
                          : "Ask any question about the Bible..."
                  }
                  aria-label="Study query"
                  className="w-full min-w-0 bg-transparent py-2 text-sm text-[#f4efe6] placeholder:text-[#a99f92] focus:outline-none"
                  required
                />
                {queryOrRef && (
                  <button
                    type="button"
                    onClick={() => setQueryOrRef("")}
                    aria-label={locale === "ml" ? "മായ്ക്കുക" : "Clear input"}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#a99f92] hover:bg-white/[0.08] hover:text-white cursor-pointer shrink-0 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* Expandable Auto-Advancing 3-Step Grid Drawer */}
            <AnimatePresence initial={false}>
              {entryType === "passage" && pickerOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-2xl border border-white/12 bg-[#24201b] p-3 sm:p-4 space-y-3"
                >
                  {/* Drawer Header: Clickable Step Progress + Testament Filter */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                    <div className="flex flex-wrap items-center gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setPickerStep("book")}
                        className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                          pickerStep === "book"
                            ? "bg-[#c7a46b]/20 text-[#d4b47b]"
                            : "text-[#c7bfb4] hover:text-white"
                        }`}
                      >
                        1. {locale === "ml" ? selectedBook.nameMl : selectedBook.nameEn}
                      </button>
                      <ChevronRight className="h-3.5 w-3.5 text-[#7f766a]" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setPickerStep("chapter")}
                        className={`rounded-lg px-2.5 py-1.5 font-semibold font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                          pickerStep === "chapter"
                            ? "bg-[#c7a46b]/20 text-[#d4b47b]"
                            : "text-[#c7bfb4] hover:text-white"
                        }`}
                      >
                        2. {locale === "ml" ? `അധ്യായം ${selectedChapter}` : `Chapter ${selectedChapter}`}
                      </button>
                      <ChevronRight className="h-3.5 w-3.5 text-[#7f766a]" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => setPickerStep("verse")}
                        className={`rounded-lg px-2.5 py-1.5 font-semibold font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                          pickerStep === "verse"
                            ? "bg-[#c7a46b]/20 text-[#d4b47b]"
                            : "text-[#c7bfb4] hover:text-white"
                        }`}
                      >
                        3.{" "}
                        {selectedVerse === "all"
                          ? locale === "ml"
                            ? "മുഴുവൻ"
                            : "Whole Ch."
                          : locale === "ml"
                            ? `വാ. ${selectedVerse}`
                            : `Verse ${selectedVerse}`}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      {pickerStep === "book" && (
                        <div className="flex items-center rounded-lg bg-[#161310] p-0.5 text-[11px] font-semibold">
                          {(
                            [
                              { id: "ALL", en: "All 66", ml: "66" },
                              { id: "OT", en: "OT 39", ml: "പഴയ" },
                              { id: "NT", en: "NT 27", ml: "പുതിയ" },
                            ] as const
                          ).map((tf) => (
                            <button
                              key={tf.id}
                              type="button"
                              onClick={() => setTestamentFilter(tf.id)}
                              className={`rounded-md px-2.5 py-1 cursor-pointer transition-colors whitespace-nowrap ${
                                testamentFilter === tf.id
                                  ? "bg-[#f3efe8] text-[#1b1815]"
                                  : "text-[#b5aba0] hover:text-white"
                              }`}
                            >
                              {locale === "ml" ? tf.ml : tf.en}
                            </button>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setPickerOpen(false)}
                        aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close passage grid"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#a99f92] hover:bg-white/[0.08] hover:text-white cursor-pointer transition-colors"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Step 1: 66-Book Grid */}
                  {pickerStep === "book" && (
                    <div className="space-y-2">
                      {filteredBooks.length === 0 ? (
                        <p className="py-5 text-center text-xs text-[#a99f92]">
                          {locale === "ml"
                            ? "ഈ പേരിൽ പുസ്തകം കണ്ടെത്തിയില്ല. മുഴുവൻ റഫറൻസും ടൈപ്പ് ചെയ്ത് തുടരാം."
                            : "No matching book found. You can still submit your typed query directly."}
                        </p>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-60 overflow-y-auto pr-1">
                          {filteredBooks.map((book) => {
                            const isSelected = book.id === selectedBook.id;
                            const bookIndex = CANON_66.findIndex((b) => b.id === book.id) + 1;
                            return (
                              <button
                                key={book.id}
                                type="button"
                                onClick={() => {
                                  applyPassageSelection(book.id, 1, 1);
                                  setPickerStep("chapter");
                                }}
                                className={`min-h-[42px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                                  isSelected
                                    ? "border-[#c7a46b] bg-[#c7a46b]/18 text-[#f4efe6]"
                                    : "border-white/8 bg-[#181512] text-[#d6cec2] hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                                }`}
                              >
                                <span className="truncate">
                                  {locale === "ml" ? book.nameMl : book.nameEn}
                                </span>
                                <span className="font-mono-tabular text-[11px] text-[#8e8477] shrink-0">
                                  {String(bookIndex).padStart(2, "0")}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Step 2: Chapters Grid */}
                  {pickerStep === "chapter" && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-[#b5aba0]">
                        <span>
                          {locale === "ml"
                            ? `${selectedBook.nameMl} · അധ്യായം തിരഞ്ഞെടുക്കുക`
                            : `Select chapter in ${selectedBook.nameEn} (${selectedBook.chapterCount})`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerStep("book")}
                          className="text-[#c7a46b] hover:underline cursor-pointer font-medium"
                        >
                          ← {locale === "ml" ? "പുസ്തകങ്ങൾ" : "Change book"}
                        </button>
                      </div>
                      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1">
                        {Array.from({ length: selectedBook.chapterCount }, (_, idx) => idx + 1).map(
                          (ch) => {
                            const isSelected = ch === selectedChapter;
                            return (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => {
                                  applyPassageSelection(
                                    selectedBook.id,
                                    ch,
                                    selectedVerse === "all" ? "all" : 1
                                  );
                                  setPickerStep("verse");
                                }}
                                className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                                  isSelected
                                    ? "border-[#c7a46b] bg-[#c7a46b] text-[#1b1815]"
                                    : "border-white/10 bg-[#181512] text-[#e7dfd3] hover:border-[#c7a46b]/60 hover:bg-white/[0.07]"
                                }`}
                              >
                                {ch}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* Step 3: Verses Grid */}
                  {pickerStep === "verse" && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#b5aba0]">
                        <span>
                          {locale === "ml"
                            ? `${selectedBook.nameMl} ${selectedChapter} · വാക്യം തിരഞ്ഞെടുക്കുക`
                            : `Select verse in ${selectedBook.nameEn} ${selectedChapter}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerStep("chapter")}
                          className="text-[#c7a46b] hover:underline cursor-pointer font-medium shrink-0"
                        >
                          ← {locale === "ml" ? "അധ്യായം" : "Change chapter"}
                        </button>
                      </div>

                      <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1">
                        <button
                          type="button"
                          onClick={() => {
                            applyPassageSelection(selectedBook.id, selectedChapter, "all");
                            setPickerOpen(false);
                          }}
                          className={`col-span-5 sm:col-span-4 md:col-span-3 min-h-[42px] rounded-xl border px-3 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                            selectedVerse === "all"
                              ? "border-[#c7a46b] bg-[#c7a46b] text-[#1b1815]"
                              : "border-white/14 bg-white/[0.06] text-[#f4efe6] hover:border-[#c7a46b]/60"
                          }`}
                        >
                          {locale === "ml" ? "മുഴുവൻ അധ്യായവും" : "Whole Chapter"}
                        </button>
                        {Array.from({ length: effectiveVerseCount }, (_, idx) => idx + 1).map(
                          (v) => {
                            const isSelected = selectedVerse === v;
                            return (
                              <button
                                key={v}
                                type="button"
                                onClick={() => {
                                  applyPassageSelection(selectedBook.id, selectedChapter, v);
                                  setPickerOpen(false);
                                }}
                                className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                                  isSelected
                                    ? "border-[#c7a46b] bg-[#c7a46b] text-[#1b1815]"
                                    : "border-white/10 bg-[#181512] text-[#e7dfd3] hover:border-[#c7a46b]/60 hover:bg-white/[0.07]"
                                }`}
                              >
                                {v}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Step 3: Compact Translation, Language, Voice Mic & Generate */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Scripture translation"
                value={translationId}
                onChange={(e) => setTranslationId(e.target.value)}
                className="min-h-[40px] rounded-xl border border-white/14 bg-white/[0.06] px-3 py-2 text-xs font-medium text-[#e7dfd3] focus:border-[#c7a46b] focus:outline-none [&>option]:bg-[#1c1916] [&>option]:text-[#f4efe6] [&>optgroup]:bg-[#1c1916] [&>optgroup]:text-[#a99f92]"
              >
                <optgroup label="English Editions">
                  {TRANSLATIONS.filter((t) => t.languageCode === "en").map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Malayalam Editions (മലയാളം)">
                  {TRANSLATIONS.filter((t) => t.languageCode === "ml").map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.nativeName}
                    </option>
                  ))}
                </optgroup>
              </select>

              <select
                aria-label="Study output language"
                value={studyLanguage}
                onChange={(e) => setStudyLanguage(e.target.value as Locale)}
                className="min-h-[40px] rounded-xl border border-white/14 bg-white/[0.06] px-3 py-2 text-xs font-medium text-[#e7dfd3] focus:border-[#c7a46b] focus:outline-none [&>option]:bg-[#1c1916] [&>option]:text-[#f4efe6]"
              >
                <option value="en">English</option>
                <option value="ml">മലയാളം (Malayalam)</option>
              </select>

              <VoiceMicButton
                locale={studyLanguage}
                compact
                onTranscript={(text) => {
                  setError(null);
                  handleVoiceTranscript(text);
                }}
                onError={(msg) => setError(msg)}
                className="min-h-[40px] shrink-0 py-2 !border-white/14 !bg-white/[0.06] !text-[#f4efe6] hover:!border-[#c7a46b]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full bg-[#f3efe8] pl-5 pr-2.5 py-2 text-xs sm:text-sm font-semibold text-[#1b1815] shadow-md hover:opacity-92 disabled:opacity-60 cursor-pointer whitespace-nowrap transition-opacity"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {locale === "ml"
                      ? `തയ്യാറാക്കുന്നു${elapsedSec > 0 ? ` (${elapsedSec}s)` : ""}`
                      : `Generating${elapsedSec > 0 ? ` (${elapsedSec}s)` : "..."}`}
                  </span>
                </>
              ) : (
                <>
                  <span>{copy.generateBtn}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#1b1815] text-[#f3efe8]">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Simple Human-Readable Quick Examples */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#a99f92] pt-1 border-t border-white/8">
          <span>{locale === "ml" ? "ഉദാഹരണങ്ങൾ:" : "Try:"}</span>
          {[
            { key: "JHN.4.14", label: locale === "ml" ? "യോഹന്നാൻ 4:14" : "John 4:14" },
            { key: "PSA.23.1", label: locale === "ml" ? "സങ്കീ. 23:1" : "Psalm 23:1" },
            { key: "GEN.1.1", label: locale === "ml" ? "ഉല്പത്തി 1:1" : "Genesis 1:1" },
            { key: "1CO.13.4", label: locale === "ml" ? "1 കൊരി. 13:4" : "1 Cor 13:4" },
          ].map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyQuickPreset(preset.key)}
              className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 font-medium text-[#d4b47b] hover:bg-white/[0.1] hover:border-[#c7a46b] cursor-pointer transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm text-rose-200">
            <span className="flex-1 min-w-[200px] leading-relaxed">{error}</span>
            {queryOrRef.trim() && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void runStudyGeneration()}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/35 bg-rose-200/15 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-200/25 cursor-pointer shrink-0 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry"}</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Complete Rendered Study Output — Travertine Editorial Folio */}
      {study && (
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className={`surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-10 space-y-6 sm:space-y-8 shadow-sm ${
            study.studyLanguage === "ml" ? "scripture-ml" : ""
          }`}
        >
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1b1815]/10 dark:border-white/10 pb-5 sm:pb-6">
            <div className="space-y-1.5">
              <p className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
                {study.passageOrTopic} · {study.translationUsed} · {study.studyLanguage.toUpperCase()}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1b1815] dark:text-[#f4efe6] text-balance">
                {study.title}
              </h2>
            </div>

            <div className="no-print flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
              <button
                type="button"
                onClick={handleSaveToLibrary}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1b1815]/15 dark:border-white/15 bg-[#faf7f2] dark:bg-[#26221d] px-4 py-2 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors whitespace-nowrap"
              >
                {saved ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
                <span>{saved ? copy.saved : copy.saveStudy}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1b1815] dark:bg-[#f3efe8] px-4 py-2 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] hover:opacity-90 cursor-pointer transition-opacity whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{copy.exportPdf}</span>
              </button>
            </div>
          </header>

          {/* 5-Question Interpretive Lens */}
          <section className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-5 sm:p-6 space-y-3 text-sm">
            <h3 className="font-display text-xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {copy.lensTitle}
            </h3>
            <ol className="space-y-2 list-decimal pl-5 text-[#574f46] dark:text-[#c7bfb4]">
              <li>
                <strong className="text-[#1b1815] dark:text-[#f4efe6]">Original Language:</strong>{" "}
                {study.fiveQuestionLens.originalLanguageSays}
              </li>
              <li>
                <strong className="text-[#1b1815] dark:text-[#f4efe6]">Original Audience:</strong>{" "}
                {study.fiveQuestionLens.originalAudienceUnderstood}
              </li>
              <li>
                <strong className="text-[#1b1815] dark:text-[#f4efe6]">Old Testament Connection:</strong>{" "}
                {study.fiveQuestionLens.oldTestamentConnection}
              </li>
              <li>
                <strong className="text-[#1b1815] dark:text-[#f4efe6]">Reveals About Jesus:</strong>{" "}
                {study.fiveQuestionLens.revealsAboutJesus}
              </li>
              <li>
                <strong className="text-[#1b1815] dark:text-[#f4efe6]">Personal Transformation:</strong>{" "}
                {study.fiveQuestionLens.howShouldThisChangeMe}
              </li>
            </ol>
          </section>

          {/* A. Observation */}
          <section className="space-y-4">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionA}
            </h3>
            <dl className="grid gap-3 sm:grid-cols-2 text-sm text-[#574f46] dark:text-[#c7bfb4]">
              <div><dt className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">Who</dt><dd>{study.observation.who}</dd></div>
              <div><dt className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">What</dt><dd>{study.observation.what}</dd></div>
              <div><dt className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">When</dt><dd>{study.observation.when}</dd></div>
              <div><dt className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">Where</dt><dd>{study.observation.where}</dd></div>
              <div><dt className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">Why</dt><dd>{study.observation.why}</dd></div>
              <div><dt className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">How</dt><dd>{study.observation.how}</dd></div>
            </dl>

            {study.observation.keyWords.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-[#1b1815]/10 dark:border-white/10">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#eae3d7]/85 dark:bg-[#26221d] text-xs uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    <tr>
                      <th className="p-3">Term</th>
                      <th className="p-3">Original</th>
                      <th className="p-3">Lexical vs. Contextual</th>
                      <th className="p-3">Lexicon</th>
                    </tr>
                  </thead>
                  <tbody>
                    {study.observation.keyWords.map((kw, i) => (
                      <tr key={i} className="border-t border-[#1b1815]/10 dark:border-white/8">
                        <td className="p-3 font-semibold text-[#1b1815] dark:text-[#f4efe6]">{kw.term}</td>
                        <td className="p-3 text-[#574f46] dark:text-[#c7bfb4]">{kw.originalScript} ({kw.transliteration})</td>
                        <td className="p-3 text-[#574f46] dark:text-[#c7bfb4]">{kw.lexicalVsContextual}</td>
                        <td className="p-3 text-xs text-[#6b6257] dark:text-[#a99f92]">{kw.sourceLexicon}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* B. Historical & Cultural Background */}
          <section className="space-y-3 text-sm text-[#574f46] dark:text-[#c7bfb4]">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionB}
            </h3>
            <p>{study.historicalCulturalBackground.periodAndPolitics}</p>
            <p>{study.historicalCulturalBackground.customsAndDailyLife}</p>
            <p>
              <strong className="text-[#1b1815] dark:text-[#f4efe6]">Original Audience Understanding:</strong>{" "}
              {study.historicalCulturalBackground.originalAudienceUnderstanding}
            </p>
            <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
              Epistemic Note: {study.historicalCulturalBackground.epistemicNote}
            </p>
          </section>

          {/* C. Literary Context */}
          <section className="space-y-3 text-sm text-[#574f46] dark:text-[#c7bfb4]">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionC}
            </h3>
            <p>{study.literaryContext.precedingAndFollowing}</p>
            <p>{study.literaryContext.chapterAndBookPurpose}</p>
            <p>
              <strong className="text-[#1b1815] dark:text-[#f4efe6]">Genre &amp; Structure:</strong>{" "}
              {study.literaryContext.literaryGenreAndStructure}
            </p>
          </section>

          {/* D. Interpretation */}
          <section className="space-y-4 text-sm text-[#574f46] dark:text-[#c7bfb4]">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionD}
            </h3>
            <p>{study.interpretation.authorIntendedMeaning}</p>
            <div className="grid gap-4 md:grid-cols-2">
              {study.interpretation.majorInterpretations.map((interp, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-4 space-y-1.5"
                >
                  <p className="text-xs text-[#9a743b] dark:text-[#d4b47b] font-semibold">{interp.epistemicStatus}</p>
                  <h4 className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">{interp.viewpointName}</h4>
                  <p>{interp.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* E. Cross-References */}
          <section className="space-y-3 text-sm text-[#574f46] dark:text-[#c7bfb4]">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionE}
            </h3>
            <ul className="space-y-2.5">
              {study.crossReferences.map((xr, i) => (
                <li key={i} className="border-b border-[#1b1815]/10 dark:border-white/8 pb-2.5">
                  <span className="font-mono-tabular font-semibold text-[#9a743b] dark:text-[#d4b47b]">{xr.reference}</span>
                  <span className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                    {" "}· {xr.category} · {xr.connectionStatus}
                  </span>
                  <p className="mt-1">{xr.explanation}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* F. Theological Insights */}
          <section className="space-y-3 text-sm text-[#574f46] dark:text-[#c7bfb4]">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionF}
            </h3>
            {study.theologicalInsights.map((t, i) => (
              <div key={i} className="space-y-0.5">
                <p>
                  <strong className="text-[#1b1815] dark:text-[#f4efe6]">{t.doctrine}:</strong> {t.insight}
                </p>
                {t.attributedHistoricalVoice && (
                  <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
                    Historical tradition: {t.attributedHistoricalVoice}
                  </p>
                )}
              </div>
            ))}
          </section>

          {/* G. Practical Application */}
          <section className="space-y-3 text-sm text-[#574f46] dark:text-[#c7bfb4]">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b] border-b border-[#1b1815]/10 dark:border-white/10 pb-2">
              {copy.sectionG}
            </h3>
            <p><strong className="text-[#1b1815] dark:text-[#f4efe6]">Personal:</strong> {study.practicalApplication.personal}</p>
            <p><strong className="text-[#1b1815] dark:text-[#f4efe6]">Family &amp; Church:</strong> {study.practicalApplication.familyAndChurch}</p>
            <ul className="list-disc pl-5 space-y-1">
              {study.practicalApplication.practicalSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <p className="italic text-[#1b1815] dark:text-[#f4efe6] pt-1">
              <strong className="not-italic">Prayer:</strong>{" "}
              {study.practicalApplication.suggestedPrayer}
            </p>
          </section>

          {/* H. Meditation & Memorization */}
          <section className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/75 dark:bg-[#26221d]/80 p-5 sm:p-6 space-y-2 text-sm">
            <h3 className="font-display text-2xl font-bold text-[#9a743b] dark:text-[#d4b47b]">
              {copy.sectionH}
            </h3>
            <p className="font-serif-en text-base italic text-[#1b1815] dark:text-[#f4efe6]">
              “{study.meditationAndMemorization.keyVerseText}” — {study.meditationAndMemorization.keyVerseRef}
            </p>
            <p className="text-[#6b6257] dark:text-[#a99f92]">
              {study.meditationAndMemorization.memorizationMethod} · {study.meditationAndMemorization.revisionSchedule}
            </p>
          </section>

          {/* Sources */}
          <footer className="border-t border-[#1b1815]/10 dark:border-white/10 pt-4 text-xs text-[#6b6257] dark:text-[#a99f92] space-y-1">
            <h4 className="font-semibold uppercase tracking-[0.16em]">{copy.sourcesTitle}</h4>
            <ul className="space-y-0.5">
              {study.references.map((r, i) => (
                <li key={i}>
                  {r.title} · {r.authorOrOrg} · {r.reliabilityTier}
                </li>
              ))}
            </ul>
          </footer>
        </motion.article>
      )}
    </div>
  );
}
