import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { CanonBook, Locale, StudyResult } from "../types/bible";
import { CANON_66, TRANSLATIONS, findBookBySlugOrQuery } from "../data/canon";
import { UI_COPY } from "../data/i18n";
import { offlineDb } from "../lib/offline-db";
import { fetchBibleChapterOfflineAware } from "../lib/local-api";
import { CURATED_CHAPTERS } from "../data/scripture-corpus";
import { createPersistentAiCache } from "../lib/ai-study-cache";
import { consumeNdjsonOrJson } from "../lib/ndjson-stream";
import { VoiceMicButton } from "./VoiceMicButton";
import { StudyReportView } from "./StudyReportView";
import {
  CURATED_STUDY_PATHWAYS,
  STUDY_MODE_LIST,
  STUDY_MODE_THEMES,
  type CuratedStudyPathway,
  type StudyEntryMode,
} from "../lib/study-themes";
import {
  formatPassageApiQuery,
  formatPassageDisplay,
  formatVerseSelectionLabel,
  isVerseInSelection,
  normalizeVerseRange,
  parsePassageRefOrRange,
  type VerseSelection,
} from "../lib/passage-selection";
import {
  buildPickerCacheKey,
  getEstimatedVerseCountFallback,
} from "../lib/verse-navigation";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Loader2,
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

const studyClientCache = createPersistentAiCache<StudyResult>("study-mentor-v2", { maxEntries: 40 });

export function StudyMentorView({
  locale,
  initialRef = "JHN.4.14",
  initialTranslation = "ml-irvmal",
}: Props) {
  const copy = UI_COPY[locale].study;

  const initialParsed = useMemo(() => parsePassageRefOrRange(initialRef, CANON_66), [initialRef]);
  const defaultBook = useMemo(() => CANON_66.find((b) => b.id === "JHN") || CANON_66[42], []);
  const initialBook = initialParsed?.book ?? defaultBook;
  const initialChapter = initialParsed?.chapter ?? 4;
  const initialSelection: VerseSelection = initialParsed?.selection ?? {
    mode: "single",
    verse: 14,
  };

  const [entryType, setEntryType] = useState<StudyEntryMode>("passage");
  const [queryOrRef, setQueryOrRef] = useState(() =>
    initialParsed
      ? formatPassageDisplay(initialBook, initialChapter, initialSelection, locale)
      : initialRef
  );
  const [selectedBookId, setSelectedBookId] = useState(initialBook.id);
  const [selectedChapter, setSelectedChapter] = useState(initialChapter);
  const [verseSelection, setVerseSelection] = useState<VerseSelection>(initialSelection);
  const [chapterVerseCount, setChapterVerseCount] = useState<number>(54);
  const [chapterVersesLoading, setChapterVersesLoading] = useState<boolean>(false);

  // 3-in-1 Expandable Grid state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerStep, setPickerStep] = useState<PickerStep>("book");
  const [testamentFilter, setTestamentFilter] = useState<TestamentFilter>("ALL");
  const [versePickerMode, setVersePickerMode] = useState<"single" | "range">(() =>
    initialSelection.mode === "range" ? "range" : "single"
  );
  const [rangeStartDraft, setRangeStartDraft] = useState<number | null>(null);
  const [rangeFromInput, setRangeFromInput] = useState<string>(() =>
    initialSelection.mode === "range"
      ? String(initialSelection.start)
      : initialSelection.mode === "single"
        ? String(initialSelection.verse)
        : "1"
  );
  const [rangeToInput, setRangeToInput] = useState<string>(() =>
    initialSelection.mode === "range" ? String(initialSelection.end) : "10"
  );
  const smartBarWrapperRef = useRef<HTMLDivElement | null>(null);
  const pickerStepScrollRef = useRef<HTMLDivElement | null>(null);

  const [translationId, setTranslationId] = useState(initialTranslation);
  const [studyLanguage, setStudyLanguage] = useState<Locale>(locale);
  const [depth, setDepth] = useState<"comprehensive" | "concise">("comprehensive");

  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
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
    const parsed = parsePassageRefOrRange(initialRef, CANON_66);
    if (parsed) {
      setSelectedBookId(parsed.book.id);
      setSelectedChapter(parsed.chapter);
      setVerseSelection(parsed.selection);
      setQueryOrRef(formatPassageDisplay(parsed.book, parsed.chapter, parsed.selection, locale));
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

  // Reset picker grid scroll to top when switching steps so no downward scroll is needed
  useEffect(() => {
    if (!pickerOpen) return;
    pickerStepScrollRef.current?.scrollTo({ top: 0 });
  }, [pickerOpen, pickerStep, selectedBook.id, selectedChapter]);

  // Keep verse selector populated with exact verse count for the chosen Book + Chapter
  useEffect(() => {
    if (entryType !== "passage") return;
    let cancelled = false;
    const cacheKey = buildPickerCacheKey("en-web", selectedBook.id, selectedChapter);
    const fallbackCount = getEstimatedVerseCountFallback(selectedBook.id, selectedChapter);

    async function loadChapterVerseCount() {
      setChapterVersesLoading(true);
      try {
        const cached = await offlineDb.cachedChapters.get(cacheKey);
        if (!cancelled && cached?.verses?.length) {
          setChapterVerseCount(cached.verses.length);
          setChapterVersesLoading(false);
          return;
        }
        const curated = CURATED_CHAPTERS[cacheKey];
        if (!cancelled && curated?.length) {
          setChapterVerseCount(curated.length);
          setChapterVersesLoading(false);
          return;
        }
        const data = await fetchBibleChapterOfflineAware(
          selectedBook.slug,
          selectedChapter,
          ["en-web"]
        );
        if (cancelled) return;
        const verses = data.translations?.["en-web"]?.verses;
        const count = verses?.length;
        if (!cancelled) {
          setChapterVerseCount(count && count > 0 ? count : fallbackCount);
          setChapterVersesLoading(false);
        }
      } catch {
        if (!cancelled) {
          setChapterVerseCount(fallbackCount);
          setChapterVersesLoading(false);
        }
      }
    }

    void loadChapterVerseCount();
    return () => {
      cancelled = true;
    };
  }, [entryType, selectedBook.id, selectedBook.slug, selectedChapter]);

  function applyPassageSelection(
    bookId: string,
    chapter: number,
    selection: VerseSelection
  ) {
    const book = CANON_66.find((b) => b.id === bookId) || CANON_66[42];
    const safeChapter = Math.max(1, Math.min(book.chapterCount, chapter));
    setSelectedBookId(book.id);
    setSelectedChapter(safeChapter);
    setVerseSelection(selection);
    setQueryOrRef(formatPassageDisplay(book, safeChapter, selection, locale));
    if (selection.mode === "range") {
      setRangeFromInput(String(selection.start));
      setRangeToInput(String(selection.end));
    } else if (selection.mode === "single") {
      setRangeFromInput(String(selection.verse));
      setRangeToInput(String(selection.verse));
    }
  }

  function handleVoiceTranscript(nextValue: string) {
    setQueryOrRef(nextValue);
    if (entryType !== "passage") return;
    const smart = parsePassageRefOrRange(nextValue, CANON_66);
    if (smart) {
      applyPassageSelection(smart.book.id, smart.chapter, smart.selection);
    }
  }

  function openGridAtStep(step: PickerStep) {
    if (entryType !== "passage") return;
    if (pickerOpen && pickerStep === step) {
      setPickerOpen(false);
      return;
    }
    if (step === "verse") {
      setRangeStartDraft(null);
      if (verseSelection.mode === "range") {
        setVersePickerMode("range");
        setRangeFromInput(String(verseSelection.start));
        setRangeToInput(String(verseSelection.end));
      } else {
        setVersePickerMode("single");
        const baseVerse = verseSelection.mode === "single" ? verseSelection.verse : 1;
        setRangeFromInput(String(baseVerse));
        setRangeToInput(String(Math.min(Math.max(chapterVerseCount, baseVerse), baseVerse + 5)));
      }
    }
    setPickerStep(step);
    setPickerOpen(true);
  }

  function applyQuickPreset(presetKey: string) {
    setEntryType("passage");
    const parsed = parsePassageRefOrRange(presetKey, CANON_66);
    if (parsed) {
      applyPassageSelection(parsed.book.id, parsed.chapter, parsed.selection);
    } else {
      setQueryOrRef(presetKey);
    }
    setPickerOpen(false);
  }

  function resolveSubmitQuery(mode: StudyEntryMode = entryType, raw: string = queryOrRef): string {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (mode !== "passage") return trimmed;

    const smart = parsePassageRefOrRange(trimmed, CANON_66);
    if (smart) {
      return formatPassageApiQuery(smart.book, smart.chapter, smart.selection);
    }
    return trimmed;
  }

  async function runStudyGeneration(overrides?: {
    entryType?: StudyEntryMode;
    queryOrRef?: string;
  }) {
    const activeMode = overrides?.entryType ?? entryType;
    const rawInput = overrides?.queryOrRef ?? queryOrRef;
    const apiQuery = resolveSubmitQuery(activeMode, rawInput);
    if (!apiQuery) return;
    setError(null);
    setSaved(false);
    setPickerOpen(false);

    const clientKey = `${activeMode}|${apiQuery.toLowerCase()}|${translationId}|${studyLanguage}|${depth}`;
    const cached = studyClientCache.get(clientKey);
    if (cached) {
      setIsStreaming(false);
      setStudy(cached);
      return;
    }

    setLoading(true);
    setIsStreaming(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 95000);

    try {
      // Forward already-cached verses from IndexedDB (single keys, verse ranges, or whole chapter)
      let verifiedVerses: string[] = [];
      if (activeMode === "passage") {
        const keyList = apiQuery
          .split(",")
          .map((s) => s.trim().toUpperCase())
          .filter((s) => /^[A-Z0-9]{3}\.\d+\.\d+$/.test(s));
        const parsedRef =
          keyList.length === 0
            ? parsePassageRefOrRange(apiQuery, CANON_66) ??
              parsePassageRefOrRange(rawInput, CANON_66)
            : null;
        if (keyList.length > 0 || parsedRef) {
          try {
            const bId = parsedRef ? parsedRef.book.id : keyList[0].split(".")[0];
            const chNum = parsedRef
              ? parsedRef.chapter
              : parseInt(keyList[0].split(".")[1], 10);
            const cachedCh = await offlineDb.cachedChapters.get(`${translationId}:${bId}:${chNum}`);
            if (cachedCh?.verses?.length) {
              verifiedVerses = cachedCh.verses
                .filter((v) =>
                  parsedRef
                    ? isVerseInSelection(v.verse, parsedRef.selection)
                    : keyList.includes(v.verseKey)
                )
                .slice(0, 40)
                .map((v) => `${v.verseKey}: ${v.text}`);
            }
          } catch {
            // Optional optimization only
          }
        }
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error(
          locale === "ml"
            ? "പുതിയ AI പഠനം തയ്യാറാക്കാൻ ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്. സംരക്ഷിച്ച പഠനങ്ങൾ ലൈബ്രറിയിൽ ഓഫ്‌ലൈനിൽ ലഭ്യമാണ്."
            : "Generating a new AI study requires an internet connection. Your saved studies are available offline in Library."
        );
      }

      const resp = await fetch("/api/study/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          entryType: activeMode,
          queryOrRef: apiQuery,
          translationId,
          studyLanguage,
          depth,
          stream: true,
          verifiedVerses,
        }),
      });

      if (!resp.ok) {
        const errData = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errData.error ||
            (resp.status >= 500
              ? locale === "ml"
                ? "എ.ഐ. സെർവർ താൽക്കാലികമായി തിരക്കിലാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക."
                : "The AI study mentor is temporarily busy. Please tap Retry."
              : "Unable to generate study.")
        );
      }

      let finalStudy: StudyResult | null = null;
      let streamError: string | null = null;

      await consumeNdjsonOrJson<{
        type: "patch" | "complete" | "error";
        study?: StudyResult;
        error?: string;
      }>(
        resp,
        (ev) => {
          if (ev.type === "error") {
            streamError = ev.error || "Unable to generate study.";
            return;
          }
          if (ev.type === "patch" && ev.study) {
            setStudy(ev.study);
            setLoading(false);
          } else if (ev.type === "complete" && ev.study) {
            finalStudy = ev.study;
            setIsStreaming(false);
            setStudy(ev.study);
            setLoading(false);
          }
        },
        (json) => {
          const data = json as { study?: StudyResult; error?: string };
          if (data.error) {
            streamError = data.error;
          } else if (data.study) {
            finalStudy = data.study;
            setIsStreaming(false);
            setStudy(data.study);
          }
        }
      );

      if (streamError) {
        throw new Error(streamError);
      }
      if (!finalStudy) {
        throw new Error(
          locale === "ml"
            ? "എ.ഐ. സെർവർ താൽക്കാലികമായി തിരക്കിലാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക."
            : "Unable to generate study."
        );
      }

      studyClientCache.set(clientKey, finalStudy);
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
      setIsStreaming(false);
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
    verseSelection.mode === "single"
      ? verseSelection.verse
      : verseSelection.mode === "range"
        ? verseSelection.end
        : 1
  );

  function handleApplyManualRange() {
    const startParsed = parseInt(rangeFromInput, 10);
    const endParsed = parseInt(rangeToInput, 10);
    if (!Number.isFinite(startParsed)) return;
    const nextSel = normalizeVerseRange(
      startParsed,
      Number.isFinite(endParsed) ? endParsed : startParsed,
      effectiveVerseCount
    );
    applyPassageSelection(selectedBook.id, selectedChapter, nextSel);
    setRangeStartDraft(null);
    setPickerOpen(false);
  }

  function launchPathway(pathway: CuratedStudyPathway) {
    setEntryType(pathway.entryType);
    if (pathway.entryType === "passage") {
      const parsed = parsePassageRefOrRange(pathway.queryOrRef, CANON_66);
      if (parsed) {
        applyPassageSelection(parsed.book.id, parsed.chapter, parsed.selection);
        void runStudyGeneration({
          entryType: "passage",
          queryOrRef: formatPassageDisplay(parsed.book, parsed.chapter, parsed.selection, locale),
        });
        return;
      }
    }
    setQueryOrRef(pathway.queryOrRef);
    setPickerOpen(false);
    void runStudyGeneration({
      entryType: pathway.entryType,
      queryOrRef: pathway.queryOrRef,
    });
  }

  const activeModeTheme = STUDY_MODE_THEMES[entryType];

  return (
    <div className="mx-auto max-w-[1360px] px-3 sm:px-5 lg:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Study Request Studio — Jewel-Toned Archival Atelier */}
      <section className="no-print relative overflow-hidden rounded-[22px] sm:rounded-[26px] bg-gradient-to-br from-[#1f1a16] via-[#1c232d] to-[#18211c] text-[#f4efe6] border border-[#d4b47b]/22 p-4 sm:p-6 space-y-3.5 shadow-[0_20px_46px_-20px_rgba(20,24,30,0.5)]">
        {/* Ambient Mode Illumination Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{ backgroundImage: activeModeTheme.ambientGlow }}
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/12 pb-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d4b47b]">
              {locale === "ml"
                ? "ആഴമേറിയ ബൈബിൾ ഗവേഷണ വേദി"
                : "Inductive Study Studio · EN & ML"}
            </p>
            <h1 className="font-display text-xl sm:text-3xl font-bold text-[#f7f2e9] tracking-tight text-balance">
              {copy.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#cfc7ba] leading-relaxed max-w-2xl">
              {copy.subtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-0.5 self-start rounded-full border border-white/15 bg-[#111419]/65 p-0.5 text-xs shrink-0">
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
                  className={`relative rounded-full px-3 py-1 font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    active ? "text-[#1b1815]" : "text-[#d6cec2] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="studyDepthIndicator"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#f3efe8] to-[#e4d9c5] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleGenerate} className="relative z-10 space-y-3">
          {/* Step 1: Jewel-Toned Study Mode Tabs */}
          <div className="flex flex-wrap sm:inline-flex items-center gap-1 rounded-2xl sm:rounded-full border border-white/12 bg-[#111419]/55 p-1 w-full sm:w-auto max-w-full">
            {STUDY_MODE_LIST.map((tab) => {
              const active = entryType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setEntryType(tab.id);
                    if (tab.id === "passage") {
                      const smart = parsePassageRefOrRange(queryOrRef, CANON_66);
                      if (smart) {
                        setSelectedBookId(smart.book.id);
                        setSelectedChapter(smart.chapter);
                        setVerseSelection(smart.selection);
                        setQueryOrRef(
                          formatPassageDisplay(smart.book, smart.chapter, smart.selection, locale)
                        );
                      } else {
                        applyPassageSelection(selectedBookId, selectedChapter, verseSelection);
                      }
                    } else {
                      setPickerOpen(false);
                      if (parsePassageRefOrRange(queryOrRef, CANON_66)) {
                        setQueryOrRef("");
                      }
                    }
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    active
                      ? tab.activeTabClass
                      : "text-[#d9d2c5] hover:bg-white/[0.1] hover:text-white"
                  }`}
                >
                  {locale === "ml" ? tab.labelMl : tab.labelEn}
                </button>
              );
            })}
          </div>

          {/* Step 2: Unified 3-in-1 Passage Bar (No Text Search) OR Topic/Question Input */}
          <div ref={smartBarWrapperRef} className="space-y-2.5">
            {entryType === "passage" ? (
              <div className="grid grid-cols-12 items-stretch rounded-2xl border border-[#d4b47b]/25 bg-[#101419]/65 p-1.5 gap-1.5">
                <button
                  type="button"
                  onClick={() => openGridAtStep("book")}
                  aria-expanded={pickerOpen && pickerStep === "book"}
                  className={`col-span-12 sm:col-span-5 min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left cursor-pointer transition-all ${
                    pickerOpen && pickerStep === "book"
                      ? "bg-gradient-to-r from-[#e2c287] to-[#c7a46b] text-[#1b1815] shadow-sm"
                      : "bg-[#1a1f27]/85 text-[#f4efe6] hover:bg-[#242b35]"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[11px] font-medium ${
                        pickerOpen && pickerStep === "book"
                          ? "text-[#1b1815]/75"
                          : "text-[#c7a46b]"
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
                  className={`col-span-6 sm:col-span-3 min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left cursor-pointer transition-all ${
                    pickerOpen && pickerStep === "chapter"
                      ? "bg-gradient-to-r from-[#e2c287] to-[#c7a46b] text-[#1b1815] shadow-sm"
                      : "bg-[#1a1f27]/85 text-[#f4efe6] hover:bg-[#242b35]"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[11px] font-medium ${
                        pickerOpen && pickerStep === "chapter"
                          ? "text-[#1b1815]/75"
                          : "text-[#85b2d9]"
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
                  className={`col-span-6 sm:col-span-4 min-h-[48px] flex items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left cursor-pointer transition-all ${
                    pickerOpen && pickerStep === "verse"
                      ? "bg-gradient-to-r from-[#e2c287] to-[#c7a46b] text-[#1b1815] shadow-sm"
                      : "bg-[#1a1f27]/85 text-[#f4efe6] hover:bg-[#242b35]"
                  }`}
                >
                  <div className="min-w-0">
                    <span
                      className={`block text-[11px] font-medium ${
                        pickerOpen && pickerStep === "verse"
                          ? "text-[#1b1815]/75"
                          : "text-[#8fbe96]"
                      }`}
                    >
                      {locale === "ml"
                        ? verseSelection.mode === "range"
                          ? "വാക്യങ്ങൾ"
                          : "വാക്യം"
                        : verseSelection.mode === "range"
                          ? "Verses"
                          : "Verse"}
                    </span>
                    <span className="block font-mono-tabular text-sm font-semibold truncate">
                      {formatVerseSelectionLabel(verseSelection, locale)}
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
                        {verseSelection.mode === "all"
                          ? locale === "ml"
                            ? "മുഴുവൻ"
                            : "Whole Ch."
                          : locale === "ml"
                            ? `വാ. ${formatVerseSelectionLabel(verseSelection, locale)}`
                            : `Verse ${formatVerseSelectionLabel(verseSelection, locale)}`}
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
                        <div
                          ref={pickerStepScrollRef}
                          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 max-h-60 overflow-y-auto pr-1"
                        >
                          {filteredBooks.map((book) => {
                            const isSelected = book.id === selectedBook.id;
                            const bookIndex = CANON_66.findIndex((b) => b.id === book.id) + 1;
                            return (
                              <button
                                key={book.id}
                                type="button"
                                onClick={() => {
                                  applyPassageSelection(book.id, 1, { mode: "single", verse: 1 });
                                  setRangeStartDraft(null);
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
                      <div
                        ref={pickerStepScrollRef}
                        className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1"
                      >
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
                                    verseSelection.mode === "all"
                                      ? { mode: "all" }
                                      : { mode: "single", verse: 1 }
                                  );
                                  setRangeStartDraft(null);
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

                  {/* Step 3: Verses Grid (Single Verse, Verse Range 10–20, or Whole Chapter) */}
                  {pickerStep === "verse" && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#b5aba0]">
                        <span>
                          {locale === "ml"
                            ? `${selectedBook.nameMl} ${selectedChapter} · വാക്യമോ ശ്രേണിയോ തിരഞ്ഞെടുക്കുക`
                            : `Select verse or range in ${selectedBook.nameEn} ${selectedChapter}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPickerStep("chapter")}
                          className="text-[#c7a46b] hover:underline cursor-pointer font-medium shrink-0"
                        >
                          ← {locale === "ml" ? "അധ്യായം" : "Change chapter"}
                        </button>
                      </div>

                      {/* Mode Selector: Single Verse | Verse Range | Whole Chapter */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-xl bg-[#161310] p-1 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => {
                              setVersePickerMode("single");
                              setRangeStartDraft(null);
                            }}
                            className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                              versePickerMode === "single"
                                ? "bg-[#f3efe8] text-[#1b1815]"
                                : "text-[#c7bfb4] hover:text-white"
                            }`}
                          >
                            {locale === "ml" ? "ഒരു വാക്യം" : "Single Verse"}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVersePickerMode("range");
                              setRangeStartDraft(null);
                              if (verseSelection.mode === "single") {
                                setRangeFromInput(String(verseSelection.verse));
                                setRangeToInput(
                                  String(Math.min(effectiveVerseCount, verseSelection.verse + 5))
                                );
                              }
                            }}
                            className={`rounded-lg px-3 py-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                              versePickerMode === "range"
                                ? "bg-[#c7a46b] text-[#1b1815]"
                                : "text-[#c7bfb4] hover:text-white"
                            }`}
                          >
                            {locale === "ml" ? "വാക്യ ശ്രേണി (10–20)" : "Verse Range (10–20)"}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            applyPassageSelection(selectedBook.id, selectedChapter, { mode: "all" });
                            setRangeStartDraft(null);
                            setPickerOpen(false);
                          }}
                          className={`rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                            verseSelection.mode === "all"
                              ? "border-[#c7a46b] bg-[#c7a46b] text-[#1b1815]"
                              : "border-white/14 bg-white/[0.06] text-[#f4efe6] hover:border-[#c7a46b]/60"
                          }`}
                        >
                          {locale === "ml" ? "മുഴുവൻ അധ്യായവും" : "Whole Chapter"}
                        </button>
                      </div>

                      {/* Range Helper Bar: Two-tap status + Direct From / To inputs */}
                      {versePickerMode === "range" && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#c7a46b]/30 bg-[#181512] px-3 py-2">
                          <span className="text-xs font-medium text-[#e6c98e]">
                            {rangeStartDraft !== null
                              ? locale === "ml"
                                ? `തുടക്കം: വാ. ${rangeStartDraft} — അവസാന വാക്യം ടാപ്പ് ചെയ്യുക`
                                : `Start: v.${rangeStartDraft} — tap ending verse`
                              : locale === "ml"
                                ? "തുടക്കവും അവസാനവും ടാപ്പ് ചെയ്യുക അല്ലെങ്കിൽ താഴെ നൽകുക"
                                : "Tap start verse, then end verse (or enter below)"}
                          </span>

                          <div className="flex items-center gap-1.5">
                            <label className="inline-flex items-center gap-1 text-[11px] text-[#b5aba0]">
                              <span>{locale === "ml" ? "മുതൽ" : "From"}</span>
                              <input
                                type="number"
                                min={1}
                                max={effectiveVerseCount}
                                value={rangeFromInput}
                                onChange={(e) => setRangeFromInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleApplyManualRange();
                                  }
                                }}
                                aria-label="From verse"
                                className="w-14 rounded-lg border border-white/15 bg-[#24201b] px-2 py-1 font-mono-tabular text-xs text-[#f4efe6] focus:border-[#c7a46b] focus:outline-none"
                              />
                            </label>
                            <span className="text-[#8e8477]">–</span>
                            <label className="inline-flex items-center gap-1 text-[11px] text-[#b5aba0]">
                              <span>{locale === "ml" ? "വരെ" : "To"}</span>
                              <input
                                type="number"
                                min={1}
                                max={effectiveVerseCount}
                                value={rangeToInput}
                                onChange={(e) => setRangeToInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    handleApplyManualRange();
                                  }
                                }}
                                aria-label="To verse"
                                className="w-14 rounded-lg border border-white/15 bg-[#24201b] px-2 py-1 font-mono-tabular text-xs text-[#f4efe6] focus:border-[#c7a46b] focus:outline-none"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={handleApplyManualRange}
                              className="rounded-lg bg-[#c7a46b] px-2.5 py-1 text-xs font-semibold text-[#1b1815] hover:brightness-105 cursor-pointer transition-all whitespace-nowrap"
                            >
                              {locale === "ml" ? "സജ്ജമാക്കുക" : "Apply Range"}
                            </button>
                          </div>
                        </div>
                      )}

                      {chapterVersesLoading ? (
                        <div className="flex items-center gap-2 py-5 text-xs text-[#b5aba0]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#c7a46b]" />
                          <span>
                            {locale === "ml"
                              ? `${selectedBook.nameMl} ${selectedChapter}-ലെ വാക്യങ്ങൾ തയ്യാറാക്കുന്നു...`
                              : `Loading verses for ${selectedBook.nameEn} ${selectedChapter}...`}
                          </span>
                        </div>
                      ) : (
                        <div
                          ref={pickerStepScrollRef}
                          className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1"
                        >
                          {Array.from({ length: effectiveVerseCount }, (_, idx) => idx + 1).map(
                            (v) => {
                            const isEndpoint =
                              rangeStartDraft !== null
                                ? v === rangeStartDraft
                                : verseSelection.mode === "single"
                                  ? v === verseSelection.verse
                                  : verseSelection.mode === "range"
                                    ? v === verseSelection.start || v === verseSelection.end
                                    : false;
                            const isInBetween =
                              rangeStartDraft === null &&
                              verseSelection.mode === "range" &&
                              v > verseSelection.start &&
                              v < verseSelection.end;

                            return (
                              <button
                                key={v}
                                type="button"
                                onClick={() => {
                                  if (versePickerMode === "single") {
                                    applyPassageSelection(selectedBook.id, selectedChapter, {
                                      mode: "single",
                                      verse: v,
                                    });
                                    setRangeStartDraft(null);
                                    setPickerOpen(false);
                                    return;
                                  }
                                  if (rangeStartDraft === null) {
                                    setRangeStartDraft(v);
                                    setRangeFromInput(String(v));
                                    return;
                                  }
                                  const nextSel = normalizeVerseRange(
                                    rangeStartDraft,
                                    v,
                                    effectiveVerseCount
                                  );
                                  applyPassageSelection(selectedBook.id, selectedChapter, nextSel);
                                  setRangeStartDraft(null);
                                  setPickerOpen(false);
                                }}
                                className={`min-h-[42px] rounded-xl border font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                                  isEndpoint
                                    ? "border-[#c7a46b] bg-[#c7a46b] text-[#1b1815]"
                                    : isInBetween
                                      ? "border-[#c7a46b]/55 bg-[#c7a46b]/25 text-[#f7e7c4]"
                                      : "border-white/10 bg-[#181512] text-[#e7dfd3] hover:border-[#c7a46b]/60 hover:bg-white/[0.07]"
                                }`}
                              >
                                {v}
                              </button>
                            );
                          }
                        )}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Step 3: Compact Translation, Language, Voice Mic & Generate */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5 min-w-0">
            <div className="flex w-full sm:w-auto min-w-0 flex-wrap sm:flex-nowrap items-center gap-1.5 rounded-2xl sm:rounded-full border border-white/12 bg-white/[0.04] p-1.5 sm:p-1 max-w-full">
              <select
                aria-label="Scripture translation"
                value={translationId}
                onChange={(e) => setTranslationId(e.target.value)}
                className="h-9 sm:h-8 w-full sm:w-auto sm:max-w-[260px] min-w-0 truncate rounded-full bg-white/[0.06] hover:bg-white/[0.1] px-3 text-xs font-medium text-[#e7dfd3] focus:outline-none [&>option]:bg-[#1c1916] [&>option]:text-[#f4efe6] [&>optgroup]:bg-[#1c1916] [&>optgroup]:text-[#a99f92] cursor-pointer"
              >
                <optgroup label="English Editions">
                  {TRANSLATIONS.filter((t) => t.languageCode === "en" && !t.requiresLicenseOrImport).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.fullName}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Malayalam Editions (മലയാളം)">
                  {TRANSLATIONS.filter((t) => t.languageCode === "ml" && !t.requiresLicenseOrImport).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.nativeName}
                    </option>
                  ))}
                </optgroup>
              </select>

              <div className="flex w-full sm:w-auto min-w-0 flex-1 items-center gap-1.5">
                <select
                  aria-label="Study output language"
                  value={studyLanguage}
                  onChange={(e) => setStudyLanguage(e.target.value as Locale)}
                  className="h-9 sm:h-8 min-w-0 flex-1 sm:flex-none rounded-full bg-white/[0.06] hover:bg-white/[0.1] px-3 text-xs font-medium text-[#e7dfd3] focus:outline-none [&>option]:bg-[#1c1916] [&>option]:text-[#f4efe6] cursor-pointer"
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
                  className="h-9 sm:h-8 shrink-0 !py-1 !rounded-full !border-white/10 !bg-white/[0.06] !text-[#f4efe6] hover:!border-[#c7a46b]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#e5c78f] via-[#c7a46b] to-[#b58c4c] pl-4 pr-2 py-1.5 text-xs sm:text-sm font-semibold text-[#1b1815] shadow-[0_10px_24px_-10px_rgba(212,180,123,0.5)] hover:brightness-105 disabled:opacity-60 cursor-pointer whitespace-nowrap transition-all"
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
        <div className="relative z-10 flex flex-wrap items-center gap-1.5 text-xs text-[#b8afa2] pt-2 border-t border-white/10">
          <span className="mr-0.5">{locale === "ml" ? "ഉദാഹരണങ്ങൾ:" : "Quick Passages:"}</span>
          {[
            {
              key: "JHN.4.14",
              label: locale === "ml" ? "യോഹന്നാൻ 4:14" : "John 4:14",
              chipClass:
                "border-[#d4b47b]/30 bg-[#d4b47b]/12 text-[#e6c98e] hover:bg-[#d4b47b]/22 hover:border-[#d4b47b]",
            },
            {
              key: "PSA.23.1",
              label: locale === "ml" ? "സങ്കീ. 23:1" : "Psalm 23:1",
              chipClass:
                "border-[#8fbe96]/30 bg-[#8fbe96]/12 text-[#a7d4ae] hover:bg-[#8fbe96]/22 hover:border-[#8fbe96]",
            },
            {
              key: "GEN.1.1",
              label: locale === "ml" ? "ഉല്പത്തി 1:1" : "Genesis 1:1",
              chipClass:
                "border-[#85b2d9]/30 bg-[#85b2d9]/12 text-[#a6ccf0] hover:bg-[#85b2d9]/22 hover:border-[#85b2d9]",
            },
            {
              key: "1CO.13.4",
              label: locale === "ml" ? "1 കൊരി. 13:4" : "1 Cor 13:4",
              chipClass:
                "border-[#e08d72]/30 bg-[#e08d72]/12 text-[#f0aa93] hover:bg-[#e08d72]/22 hover:border-[#e08d72]",
            },
          ].map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => applyQuickPreset(preset.key)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${preset.chipClass}`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="relative z-10 rounded-2xl border border-rose-400/35 bg-rose-500/15 p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-rose-200">
            <span className="flex-1 min-w-[200px] leading-relaxed">{error}</span>
            {queryOrRef.trim() && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void runStudyGeneration()}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/35 bg-rose-200/15 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-200/25 cursor-pointer shrink-0 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry"}</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Curated Study Pathways Showcase (shown before a study is generated) */}
      {!study && !loading && (
        <section className="space-y-4">
          {/* Colorful 4-Stage Method Spectrum */}
          <div className="surface-panel rounded-[20px] p-3 sm:p-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                titleEn: "Observe & Lexicon",
                titleMl: "നിരീക്ഷണവും മൂലഭാഷയും",
                descEn: "Hebrew/Greek roots & grammar",
                descMl: "ഹീബ്രു-ഗ്രീക്ക് മൂലപദങ്ങൾ",
                badgeBg: "bg-[#9a743b] dark:bg-[#d4b47b] text-[#faf7f2] dark:text-[#1b1815]",
                cardBg: "bg-[#faf4e8]/75 dark:bg-[#262018]/65 border-[#9a743b]/15 dark:border-[#d4b47b]/20",
              },
              {
                step: "02",
                titleEn: "Historical Context",
                titleMl: "ചരിത്ര പശ്ചാത്തലം",
                descEn: "First-century customs & culture",
                descMl: "ഒന്നാം നൂറ്റാണ്ടിലെ ജീവിതരീതി",
                badgeBg: "bg-[#9a4a31] dark:bg-[#e08d72] text-[#faf7f2] dark:text-[#1b1815]",
                cardBg: "bg-[#faf2ef]/75 dark:bg-[#271b18]/65 border-[#9a4a31]/15 dark:border-[#e08d72]/20",
              },
              {
                step: "03",
                titleEn: "Theology & Echoes",
                titleMl: "ദൈവശാസ്ത്രവും ബന്ധങ്ങളും",
                descEn: "Cross-testament scriptural links",
                descMl: "പഴയ-പുതിയ നിയമ ബന്ധങ്ങൾ",
                badgeBg: "bg-[#295173] dark:bg-[#85b2d9] text-[#faf7f2] dark:text-[#12161c]",
                cardBg: "bg-[#f1f6fa]/75 dark:bg-[#16202a]/65 border-[#295173]/15 dark:border-[#85b2d9]/20",
              },
              {
                step: "04",
                titleEn: "Life Application",
                titleMl: "ജീവിത പ്രയോഗം",
                descEn: "Prayer, habits & memory verse",
                descMl: "പ്രാർത്ഥനയും ധ്യാനവും",
                badgeBg: "bg-[#2e5a44] dark:bg-[#7ec49f] text-[#faf7f2] dark:text-[#111c16]",
                cardBg: "bg-[#eff7f3]/75 dark:bg-[#15231c]/65 border-[#2e5a44]/15 dark:border-[#7ec49f]/20",
              },
            ].map((stage) => (
              <div
                key={stage.step}
                className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${stage.cardBg}`}
              >
                <span
                  className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono-tabular text-[11px] font-bold ${stage.badgeBg}`}
                >
                  {stage.step}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                    {locale === "ml" ? stage.titleMl : stage.titleEn}
                  </p>
                  <p className="text-[11px] text-[#574f46] dark:text-[#c7bfb4] leading-snug mt-0.5">
                    {locale === "ml" ? stage.descMl : stage.descEn}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
                  {locale === "ml" ? "പഠനം ആരംഭിക്കാനുള്ള മാർഗ്ഗങ്ങൾ" : "Curated Study Pathways"}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml"
                    ? "ഒരു പാഠ്യപദ്ധതി തിരഞ്ഞെടുത്ത് പഠനം തുടങ്ങുക"
                    : "Choose a Guided Study to Begin"}
                </h2>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {CURATED_STUDY_PATHWAYS.map((pathway) => (
                <button
                  key={pathway.id}
                  type="button"
                  onClick={() => launchPathway(pathway)}
                  className={`group rounded-[18px] border p-3.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col justify-between gap-2.5 ${pathway.cardClass}`}
                >
                  <div className="space-y-1">
                    <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${pathway.accentTextClass}`}>
                      {locale === "ml" ? pathway.categoryMl : pathway.categoryEn}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#1b1815] dark:text-[#f4efe6] leading-snug">
                      {locale === "ml" ? pathway.titleMl : pathway.titleEn}
                    </h3>
                    <p className="text-xs text-[#574f46] dark:text-[#c7bfb4] leading-snug">
                      {locale === "ml" ? pathway.subtitleMl : pathway.subtitleEn}
                    </p>
                  </div>
                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${pathway.accentTextClass}`}>
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{locale === "ml" ? "പഠനം ആരംഭിക്കുക →" : "Launch Study →"}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Complete Rendered 20-Section Study Output */}
      {study && (
        <StudyReportView
          study={study}
          locale={locale}
          isStreaming={isStreaming}
          saved={saved}
          onSaveToLibrary={handleSaveToLibrary}
        />
      )}
    </div>
  );
}
