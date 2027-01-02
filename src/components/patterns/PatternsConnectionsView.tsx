import { useEffect, useMemo, useState } from "react";
import type { Locale } from "../../types/bible";
import type {
  EvidenceClass,
  PatternCategoryId,
  PatternStudy,
} from "../../types/patterns";
import {
  AI_RESEARCH_SUGGESTIONS,
  EVIDENCE_CLASS_META,
  PATTERN_CATEGORIES,
  RECOMMENDED_READING_PATHS,
} from "../../data/patterns-categories";
import {
  ALL_PATTERN_STUDIES,
  getPatternStudyById,
  searchPatternStudies,
} from "../../data/patterns-data";
import { offlineDb, type SavedPatternRecord } from "../../lib/offline-db";
import { createPersistentAiCache } from "../../lib/ai-study-cache";
import { consumeNdjsonOrJson } from "../../lib/ndjson-stream";
import { EXPLORE_FEATURE_PLATES } from "../../lib/explore-visuals";
import {
  localizeBibleReference,
  translateClassification,
  translatePatternDuration,
  translateTestamentScope,
} from "../../lib/explore-i18n";
import { ResilientPlateImage } from "../ExploreVisualModels";
import { PatternStudyDetail } from "./PatternStudyDetail";
import {
  ArrowRight,
  BookmarkCheck,
  Compass,
  Loader2,
  RotateCcw,
  Route,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
} from "lucide-react";

interface PatternsConnectionsViewProps {
  locale: Locale;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
}

type ShowcaseMode = "featured" | "popular" | "recent" | "all";

const patternClientCache = createPersistentAiCache<PatternStudy>("patterns-ai", { maxEntries: 36 });

export function PatternsConnectionsView({
  locale,
  onOpenBibleRef,
}: PatternsConnectionsViewProps) {
  const [selectedStudy, setSelectedStudy] = useState<PatternStudy | null>(null);
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<PatternCategoryId | "ALL">("ALL");
  const [expandedCatId, setExpandedCatId] = useState<PatternCategoryId | null>("numbers");
  const [searchQuery, setSearchQuery] = useState("");
  const [testamentFilter, setTestamentFilter] = useState<"ALL" | "OT & NT" | "OT" | "NT">("ALL");
  const [evidenceFilter, setEvidenceFilter] = useState<EvidenceClass | "ALL">("ALL");
  const [showcaseMode, setShowcaseMode] = useState<ShowcaseMode>("featured");

  // AI Biblical Research state
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiCategoryId, setAiCategoryId] = useState<PatternCategoryId>("hidden_connections");
  const [aiLang, setAiLang] = useState<Locale>(locale);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStreaming, setAiStreaming] = useState(false);
  const [aiElapsedSec, setAiElapsedSec] = useState(0);
  const [aiError, setAiError] = useState<string | null>(null);
  const [savedRecords, setSavedRecords] = useState<SavedPatternRecord[]>([]);

  useEffect(() => {
    setAiLang(locale);
  }, [locale]);

  useEffect(() => {
    loadSavedPatterns();
  }, []);

  useEffect(() => {
    if (!aiLoading) {
      setAiElapsedSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setAiElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [aiLoading]);

  async function loadSavedPatterns() {
    try {
      const rows = await offlineDb.savedPatterns.orderBy("createdAt").reverse().toArray();
      setSavedRecords(rows);
    } catch {
      // Ignore IndexedDB unavailability
    }
  }

  async function removeSavedPattern(id?: number) {
    if (id === undefined) return;
    await offlineDb.savedPatterns.delete(id);
    await loadSavedPatterns();
  }

  async function runAiResearch(
    questionText: string,
    categoryId: PatternCategoryId = aiCategoryId,
    forceFresh = false
  ) {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    setAiQuestion(trimmed);
    setAiCategoryId(categoryId);
    setAiError(null);

    const cacheKey = `${trimmed.toLowerCase()}|${categoryId}|${aiLang}`;

    if (!forceFresh) {
      const matchingSaved = savedRecords.find(
        (rec) =>
          (rec.queryPrompt || "").trim().toLowerCase() === trimmed.toLowerCase() &&
          (rec.patternStudy.studyLanguage || "en") === aiLang
      );
      if (matchingSaved) {
        setAiStreaming(false);
        setSelectedStudy(matchingSaved.patternStudy);
        return;
      }
      const cachedPattern = patternClientCache.get(cacheKey);
      if (cachedPattern) {
        setAiStreaming(false);
        setSelectedStudy(cachedPattern);
        return;
      }
    }

    setAiLoading(true);
    setAiStreaming(false);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 50000);

    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error(
          locale === "ml"
            ? "പുതിയ AI പഠനം തയ്യാറാക്കാൻ ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്. സംരക്ഷിച്ച പഠനങ്ങൾ ഓഫ്‌ലൈനിൽ ലഭ്യമാണ്."
            : "Generating new AI pattern research requires internet. Saved studies remain available offline."
        );
      }
      const res = await fetch("/api/patterns/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          question: trimmed,
          categoryId,
          studyLanguage: aiLang,
          stream: true,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          errData.error ||
            (res.status >= 500
              ? locale === "ml"
                ? "എ.ഐ. സെർവർ താൽക്കാലികമായി തിരക്കിലാണ്. ദയവായി വീണ്ടും ശ്രമിക്കുക."
                : "The AI research service encountered a temporary error. Please tap Retry."
              : locale === "ml"
                ? "വേദപുസ്തക പഠനം തയ്യാറാക്കാനായില്ല."
                : "Failed to generate Biblical Pattern research.")
        );
      }

      let finalStudy: PatternStudy | null = null;
      let streamError: string | null = null;

      await consumeNdjsonOrJson<{
        type: "patch" | "complete" | "error";
        patternStudy?: PatternStudy;
        error?: string;
      }>(
        res,
        (ev) => {
          if (ev.type === "error") {
            streamError = ev.error || "Failed to generate Biblical Pattern research.";
            return;
          }
          if (ev.type === "patch" && ev.patternStudy) {
            setAiStreaming(true);
            setAiLoading(false);
            setSelectedStudy(ev.patternStudy);
          } else if (ev.type === "complete" && ev.patternStudy) {
            finalStudy = ev.patternStudy;
            setAiStreaming(false);
            setAiLoading(false);
            setSelectedStudy(ev.patternStudy);
          }
        },
        (json) => {
          const data = json as { patternStudy?: PatternStudy; error?: string };
          if (data.error) {
            streamError = data.error;
          } else if (data.patternStudy) {
            finalStudy = data.patternStudy;
            setAiStreaming(false);
            setSelectedStudy(data.patternStudy);
          }
        }
      );

      if (streamError) {
        throw new Error(streamError);
      }
      if (!finalStudy) {
        throw new Error(
          locale === "ml"
            ? "വേദപുസ്തക പഠനം തയ്യാറാക്കാനായില്ല."
            : "Failed to generate Biblical Pattern research."
        );
      }

      const study: PatternStudy = finalStudy;
      patternClientCache.set(cacheKey, study);
      try {
        await offlineDb.savedPatterns.add({
          slug: study.slug,
          title: aiLang === "ml" ? study.introduction.titleMl : study.introduction.titleEn,
          categoryId: study.categoryId,
          queryPrompt: trimmed,
          patternStudy: study,
          createdAt: Date.now(),
        });
        await loadSavedPatterns();
      } catch {
        // Still open the generated study even if IndexedDB write fails
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setAiError(
          locale === "ml"
            ? "ഗവേഷണത്തിന് കൂടുതൽ സമയം എടുത്തു. ദയവായി വീണ്ടും ശ്രമിക്കുക."
            : "The AI research request timed out. Please tap Retry to try again."
        );
      } else {
        setAiError(
          err instanceof Error ? err.message : "Could not complete AI research. Please retry."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setAiStreaming(false);
      setAiLoading(false);
    }
  }

  const filteredStudies = useMemo(() => {
    let list = searchPatternStudies(ALL_PATTERN_STUDIES, searchQuery);

    if (activeCategoryFilter !== "ALL") {
      list = list.filter((s) => s.categoryId === activeCategoryFilter);
    }
    if (testamentFilter !== "ALL") {
      list = list.filter((s) => s.testamentScope === testamentFilter);
    }
    if (evidenceFilter !== "ALL") {
      list = list.filter((s) => s.primaryEvidenceClass === evidenceFilter);
    }

    const hasExplicitFilters =
      Boolean(searchQuery.trim()) ||
      activeCategoryFilter !== "ALL" ||
      testamentFilter !== "ALL" ||
      evidenceFilter !== "ALL";

    if (!hasExplicitFilters) {
      if (showcaseMode === "featured") {
        const feat = list.filter((s) => s.featured);
        if (feat.length > 0) return feat;
      } else if (showcaseMode === "popular") {
        const pop = list.filter((s) => s.popular);
        if (pop.length > 0) return pop;
      } else if (showcaseMode === "recent") {
        const rec = list.filter((s) => s.recentlyAdded);
        if (rec.length > 0) return rec;
      }
    }

    return list;
  }, [searchQuery, activeCategoryFilter, testamentFilter, evidenceFilter, showcaseMode]);

  function openRandomDiscovery() {
    const pool = ALL_PATTERN_STUDIES;
    const next = pool[Math.floor(Math.random() * pool.length)];
    if (next) setSelectedStudy(next);
  }

  if (selectedStudy) {
    return (
      <PatternStudyDetail
        study={selectedStudy}
        locale={locale}
        isStreaming={aiStreaming}
        onBack={() => {
          setSelectedStudy(null);
          setAiStreaming(false);
          loadSavedPatterns();
        }}
        onOpenBibleRef={onOpenBibleRef}
        onSelectRelatedStudy={(st) => setSelectedStudy(st)}
      />
    );
  }

  return (
    <div className="space-y-9">
      {/* 1. GUIDING HEADER & BIBLICAL INTEGRITY STANDARD */}
      <section className="surface-panel rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="grid gap-5 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center gap-5">
            <div className="space-y-2 max-w-prose">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5948ca] dark:text-[#b7b0ff]">
                {locale === "ml"
                  ? "വേദപുസ്തക ഗവേഷണവും കണ്ടെത്തൽ കേന്ദ്രവും"
                  : "Biblical Research & Discovery Centre · Categories A–J"}
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#19223c] dark:text-[#eef2ff] tracking-tight text-balance">
                {locale === "ml"
                  ? "വേദപുസ്തക മാതൃകകളും ആഴമേറിയ ബന്ധങ്ങളും"
                  : "Biblical Patterns & Connections"}
              </h2>
              <p className="text-sm sm:text-base text-[#52607a] dark:text-[#b9c4dc] leading-relaxed">
                {locale === "ml"
                  ? "മാതൃകകൾ കണ്ടെത്തുക. ബന്ധങ്ങൾ മനസ്സിലാക്കുക. ഉല്പത്തി മുതൽ വെളിപ്പാട് വരെയുള്ള തിരുവെഴുത്തിന്റെ മഹത്തായ കഥ പര്യവേക്ഷണം ചെയ്യുക."
                  : "Discover the patterns. Understand the connections. Explore the deeper story of Scripture—comparing shared motifs, original languages, historical contexts, and crucial differences from Genesis to Revelation."}
              </p>
            </div>

            <div>
              <button
                type="button"
                onClick={openRandomDiscovery}
                className="inline-flex items-center gap-2 rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] px-4 py-2.5 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors whitespace-nowrap"
              >
                <Shuffle className="h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" />
                <span>{locale === "ml" ? "ക്രമരഹിത കണ്ടെത്തൽ" : "Random Biblical Discovery"}</span>
              </button>
            </div>
          </div>

          <figure className="lg:col-span-5 relative overflow-hidden rounded-xl border border-[#19223c]/10 dark:border-white/10 min-h-[190px] sm:min-h-[220px]">
            <ResilientPlateImage
              src={EXPLORE_FEATURE_PLATES.patterns.imageUrl}
              alt={EXPLORE_FEATURE_PLATES.patterns.altEn}
              fallbackTitle={translateClassification(EXPLORE_FEATURE_PLATES.patterns.classification, locale)}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090e1d]/88 via-[#090e1d]/30 to-transparent" />
            <figcaption className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4 space-y-0.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#b7b0ff]">
                {translateClassification(EXPLORE_FEATURE_PLATES.patterns.classification, locale)}
              </p>
              <p className="text-xs text-[#eef2ff]/95 leading-snug">
                {locale === "ml"
                  ? EXPLORE_FEATURE_PLATES.patterns.captionMl
                  : EXPLORE_FEATURE_PLATES.patterns.captionEn}
              </p>
            </figcaption>
          </figure>
        </div>

        {/* 5-Level Evidence Classification Legend */}
        <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-4 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#596680] dark:text-[#b0bed8]">
            {locale === "ml"
              ? "തെളിവുകളുടെയും ബന്ധങ്ങളുടെയും വർഗ്ഗീകരണം"
              : "Evidence Classification Scale"}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {(Object.keys(EVIDENCE_CLASS_META) as EvidenceClass[]).map((evKey) => {
              const meta = EVIDENCE_CLASS_META[evKey];
              return (
                <div
                  key={evKey}
                  title={locale === "ml" ? meta.descriptionMl : meta.descriptionEn}
                  className="inline-flex items-center gap-2 text-xs"
                >
                  <span
                    className="h-2 w-2 rounded-sm shrink-0"
                    style={{ backgroundColor: meta.dotColor }}
                    aria-hidden="true"
                  />
                  <span className={`font-semibold ${meta.textColorClass}`}>
                    {locale === "ml" ? meta.shortMl : meta.shortEn}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2. AI-ASSISTED BIBLICAL RESEARCH STUDIO — Midnight Sapphire Panel */}
      <section className="rounded-2xl bg-[#0d1428] dark:bg-[#101931] text-[#eef2ff] border border-[#5948ca]/25 dark:border-white/12 p-5 sm:p-7 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <Sparkles className="h-5 w-5 text-[#b7b0ff] shrink-0 mt-0.5 sm:mt-0" />
            <div className="min-w-0">
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#eef2ff]">
                {locale === "ml"
                  ? "എ.ഐ. വേദപുസ്തക ബന്ധ ഗവേഷണ സഹായി"
                  : "AI-Powered Biblical Pattern Research"}
              </h3>
              <p className="text-xs text-[#b9c4dc] leading-relaxed">
                {locale === "ml"
                  ? "സംഖ്യകൾ, പ്രതീകങ്ങൾ, പ്രവചനങ്ങൾ, വ്യക്തികൾ എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ — 11 ഭാഗങ്ങളുള്ള പഠനം തയ്യാറാക്കാം."
                  : "Ask any question about biblical numbers, symbols, typology, prophecy, or echoes to generate a structured 11-section study."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              aria-label={locale === "ml" ? "ഗവേഷണ വിഭാഗം" : "Research category"}
              value={aiCategoryId}
              onChange={(e) => setAiCategoryId(e.target.value as PatternCategoryId)}
              className="flex-1 sm:flex-none min-w-0 max-w-full truncate rounded-xl border border-white/16 bg-white/[0.07] px-3.5 py-2 text-xs font-medium text-[#eef2ff] focus:border-[#b7b0ff] focus:outline-none [&>option]:bg-[#0d1428] [&>option]:text-[#eef2ff]"
            >
              {PATTERN_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}. {locale === "ml" ? c.titleMl : c.titleEn}
                </option>
              ))}
            </select>

            <select
              aria-label={locale === "ml" ? "ഗവേഷണ ഭാഷ" : "Research language"}
              value={aiLang}
              onChange={(e) => setAiLang(e.target.value as Locale)}
              className="shrink-0 rounded-xl border border-white/16 bg-white/[0.07] px-3.5 py-2 text-xs font-medium text-[#eef2ff] focus:border-[#b7b0ff] focus:outline-none [&>option]:bg-[#0d1428] [&>option]:text-[#eef2ff]"
            >
              <option value="en">English</option>
              <option value="ml">മലയാളം</option>
            </select>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAiResearch(aiQuestion, aiCategoryId);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder={
              locale === "ml"
                ? "ഉദാ: മോശെയും യേശുവും തമ്മിലുള്ള പ്രധാന ബന്ധങ്ങൾ എന്തെല്ലാം?"
                : "Ask: Why does 40 repeat? Connect Passover & Last Supper, or compare Moses & Jesus..."
            }
            className="flex-1 min-w-0 rounded-xl border border-white/16 bg-white/[0.07] px-4 py-2.5 text-sm text-[#eef2ff] placeholder:text-[#94a3b8] focus:border-[#b7b0ff] focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading || !aiQuestion.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#eef2ff] hover:opacity-92 disabled:opacity-55 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#141c31] cursor-pointer disabled:cursor-not-allowed transition-opacity whitespace-nowrap shrink-0"
          >
            {aiLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {locale === "ml"
                    ? `ഗവേഷണം നടക്കുന്നു${aiElapsedSec > 0 ? ` (${aiElapsedSec}s)` : "..."}`
                    : `Researching${aiElapsedSec > 0 ? ` (${aiElapsedSec}s)` : "..."}`}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[#5948ca]" />
                <span>{locale === "ml" ? "പഠനം തയ്യാറാക്കുക" : "Investigate Pattern"}</span>
              </>
            )}
          </button>
        </form>

        {aiError && (
          <div className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm text-rose-200">
            <span className="flex-1 min-w-[200px] leading-relaxed">{aiError}</span>
            {aiQuestion.trim() && (
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => runAiResearch(aiQuestion, aiCategoryId, true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200/35 bg-rose-200/15 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-200/25 cursor-pointer shrink-0 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry Research"}</span>
              </button>
            )}
          </div>
        )}

        {/* Clickable AI Suggestion Prompts */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#94a3b8] mr-1">
            {locale === "ml" ? "ഉദാഹരണങ്ങൾ:" : "Try Asking:"}
          </span>
          {AI_RESEARCH_SUGGESTIONS.map((s) => (
            <button
              key={s.en}
              type="button"
              disabled={aiLoading}
              onClick={() => runAiResearch(locale === "ml" ? s.ml : s.en, s.categoryId as PatternCategoryId)}
              className="rounded-lg border border-white/14 bg-white/[0.06] px-3 py-1.5 text-xs text-[#d8def4] hover:border-[#b7b0ff] hover:text-white cursor-pointer transition-colors text-left"
            >
              {locale === "ml" ? s.ml : s.en}
            </button>
          ))}
        </div>
      </section>

      {/* 3. SAVED OFFLINE & AI STUDIES SHELF */}
      {savedRecords.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#596680] dark:text-[#b0bed8]">
            <BookmarkCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>
              {locale === "ml"
                ? `സേവ് ചെയ്ത പഠനങ്ങൾ (${savedRecords.length})`
                : `Saved Offline & AI Studies (${savedRecords.length})`}
            </span>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {savedRecords.map((rec) => (
              <div
                key={rec.id ?? rec.slug}
                className="surface-panel rounded-2xl p-4 flex items-start justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setSelectedStudy(rec.patternStudy)}
                  className="text-left flex-1 min-w-0 space-y-1 cursor-pointer group"
                >
                  <p className="font-mono-tabular tabular-nums text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff]">
                    {translateTestamentScope(rec.patternStudy.testamentScope, locale)} ·{" "}
                    {localizeBibleReference(rec.patternStudy.introduction.mainPassageRef, locale)}
                  </p>
                  <h4 className="font-display text-sm font-bold text-[#19223c] dark:text-[#eef2ff] group-hover:text-[#5948ca] dark:group-hover:text-[#b7b0ff] truncate">
                    {locale === "ml"
                      ? getPatternStudyById(rec.slug)?.introduction.titleMl ||
                        rec.patternStudy.introduction.titleMl ||
                        rec.title
                      : rec.title}
                  </h4>
                  <p className="text-[11px] text-[#596680] dark:text-[#b0bed8] line-clamp-1">
                    {locale === "ml"
                      ? getPatternStudyById(rec.slug)?.introduction.centralQuestionMl ||
                        rec.patternStudy.introduction.centralQuestionMl ||
                        EVIDENCE_CLASS_META[rec.patternStudy.primaryEvidenceClass]?.shortMl ||
                        rec.queryPrompt
                      : rec.queryPrompt || rec.patternStudy.primaryEvidenceClass}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => removeSavedPattern(rec.id)}
                  title={locale === "ml" ? "സേവ് ചെയ്ത പഠനം നീക്കം ചെയ്യുക" : "Remove saved study"}
                  className="rounded-lg p-1.5 text-[#596680] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. DISCOVERY BROWSER: SEARCH, TESTAMENT/EVIDENCE FILTERS & SHOWCASE */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 rounded-xl border border-[#19223c]/10 dark:border-white/12 bg-[#eef1fa] dark:bg-[#101931] p-1 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "featured", en: "Featured Discoveries", ml: "പ്രത്യേക പഠനങ്ങൾ" },
                { id: "popular", en: "Popular Connections", ml: "ജനപ്രിയ ബന്ധങ്ങൾ" },
                { id: "recent", en: "Recently Added", ml: "പുതിയവ" },
                { id: "all", en: `All Curated (${ALL_PATTERN_STUDIES.length})`, ml: `എല്ലാം (${ALL_PATTERN_STUDIES.length})` },
              ] as const
            ).map((tab) => {
              const active = showcaseMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShowcaseMode(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#19223c] dark:bg-[#eef2ff] text-[#eef2ff] dark:text-[#141c31] shadow-xs"
                      : "text-[#52607a] dark:text-[#b9c4dc] hover:text-[#19223c] dark:hover:text-white"
                  }`}
                >
                  {locale === "ml" ? tab.ml : tab.en}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <div className="relative w-full sm:w-56 md:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#596680] dark:text-[#94a3b8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  locale === "ml"
                    ? "സംഖ്യ, പ്രതീകം, വ്യക്തി, സ്ഥലം..."
                    : "Search 40, water, Moses, Eden..."
                }
                className="w-full rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] pl-9 pr-4 py-2 text-xs text-[#19223c] dark:text-[#eef2ff] placeholder:text-[#596680] dark:placeholder:text-[#94a3b8] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <select
                aria-label={locale === "ml" ? "നിയമം അനുസരിച്ച് തിരഞ്ഞെടുക്കുക" : "Filter by Testament"}
                value={testamentFilter}
                onChange={(e) => setTestamentFilter(e.target.value as "ALL" | "OT & NT" | "OT" | "NT")}
                className="w-full sm:w-auto min-w-0 truncate rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] px-3 sm:px-3.5 py-2 text-xs font-medium text-[#19223c] dark:text-[#eef2ff] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
              >
                <option value="ALL">{locale === "ml" ? "എല്ലാ നിയമങ്ങളും" : "All Testaments"}</option>
                <option value="OT & NT">{locale === "ml" ? "പഴയ & പുതിയ നിയമം" : "OT & NT"}</option>
                <option value="OT">{locale === "ml" ? "പഴയനിയമം മാത്രം" : "Old Testament Only"}</option>
                <option value="NT">{locale === "ml" ? "പുതിയനിയമം മാത്രം" : "New Testament Only"}</option>
              </select>

              <select
                aria-label={locale === "ml" ? "തെളിവ് വിഭാഗം അനുസരിച്ച് തിരഞ്ഞെടുക്കുക" : "Filter by Evidence Class"}
                value={evidenceFilter}
                onChange={(e) => setEvidenceFilter(e.target.value as EvidenceClass | "ALL")}
                className="w-full sm:w-auto min-w-0 truncate rounded-xl border border-[#19223c]/14 dark:border-white/14 bg-[#f6f7fc] dark:bg-[#101931] px-3 sm:px-3.5 py-2 text-xs font-medium text-[#19223c] dark:text-[#eef2ff] focus:border-[#5948ca] dark:focus:border-[#b7b0ff] focus:outline-none"
              >
                <option value="ALL">{locale === "ml" ? "എല്ലാ തെളിവ് തലങ്ങളും" : "All Evidence Levels"}</option>
                {(Object.keys(EVIDENCE_CLASS_META) as EvidenceClass[]).map((ev) => (
                  <option key={ev} value={ev}>
                    {locale === "ml" ? EVIDENCE_CLASS_META[ev].shortMl : ev}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Study Grid */}
        {filteredStudies.length === 0 ? (
          <div className="surface-panel rounded-2xl p-6 text-center space-y-3">
            <p className="text-sm text-[#52607a] dark:text-[#b9c4dc]">
              {locale === "ml"
                ? "ഈ തിരച്ചിലിൽ നിലവിലുള്ള പഠനങ്ങൾ കണ്ടെത്താനായില്ല. മുകളിൽ എ.ഐ. ഗവേഷണം ഉപയോഗിക്കാം."
                : "No curated study matched those exact filters. You can investigate this topic live with AI Research above."}
            </p>
            {searchQuery.trim() && (
              <button
                type="button"
                onClick={() => runAiResearch(searchQuery.trim(), "hidden_connections")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#19223c] dark:bg-[#eef2ff] px-5 py-2 text-xs font-semibold text-[#eef2ff] dark:text-[#141c31] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {locale === "ml"
                    ? `“${searchQuery.trim()}” എ.ഐ. ഉപയോഗിച്ച് പഠിക്കുക`
                    : `Research “${searchQuery.trim()}” with AI`}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredStudies.map((study) => {
              const cat = PATTERN_CATEGORIES.find((c) => c.id === study.categoryId);
              const evMeta = EVIDENCE_CLASS_META[study.primaryEvidenceClass];
              return (
                <button
                  key={study.id}
                  type="button"
                  onClick={() => setSelectedStudy(study)}
                  className="surface-panel rounded-2xl p-5 text-left flex flex-col justify-between gap-4 hover:border-[#5948ca]/55 dark:hover:border-[#b7b0ff]/55 cursor-pointer transition-colors group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-[#5948ca] dark:text-[#b7b0ff] truncate">
                        {cat ? `${cat.code}. ${locale === "ml" ? cat.titleMl : cat.titleEn}` : study.categoryId}
                      </span>
                      <span className="font-mono-tabular tabular-nums text-[#596680] dark:text-[#b0bed8] shrink-0">
                        {translateTestamentScope(study.testamentScope, locale)}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-[#19223c] dark:text-[#eef2ff] group-hover:text-[#5948ca] dark:group-hover:text-[#b7b0ff] transition-colors">
                      {locale === "ml" ? study.introduction.titleMl : study.introduction.titleEn}
                    </h3>

                    <p className="text-xs font-medium text-[#3a4763] dark:text-[#d8def4] line-clamp-2">
                      {locale === "ml"
                        ? study.introduction.centralQuestionMl
                        : study.introduction.centralQuestionEn}
                    </p>

                    <p className="text-xs text-[#596680] dark:text-[#b0bed8] line-clamp-3 leading-relaxed">
                      {locale === "ml"
                        ? study.introduction.shortIntroMl
                        : study.introduction.shortIntroEn}
                    </p>
                  </div>

                  <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-3 flex items-center justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-medium ${evMeta.textColorClass}`}>
                      <span
                        className="h-2 w-2 rounded-sm shrink-0"
                        style={{ backgroundColor: evMeta.dotColor }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{locale === "ml" ? evMeta.shortMl : evMeta.shortEn}</span>
                    </span>
                    <span className="font-semibold text-[#19223c] dark:text-[#eef2ff] group-hover:text-[#5948ca] dark:group-hover:text-[#b7b0ff] inline-flex items-center gap-1 shrink-0">
                      <span>{locale === "ml" ? "തുറക്കുക" : "Study"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. BROWSE BY ALL 10 STUDY CATEGORIES (A–J) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[#5948ca] dark:text-[#b7b0ff]" />
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#19223c] dark:text-[#eef2ff]">
              {locale === "ml"
                ? "10 പ്രധാന പഠന വിഭാഗങ്ങൾ (A–J)"
                : "Browse by Study Category (A–J)"}
            </h3>
          </div>
          {activeCategoryFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setActiveCategoryFilter("ALL")}
              className="text-xs font-semibold text-[#5948ca] dark:text-[#b7b0ff] hover:underline cursor-pointer"
            >
              {locale === "ml" ? "എല്ലാ വിഭാഗങ്ങളും കാണിക്കുക" : "Show All Categories"}
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {PATTERN_CATEGORIES.map((cat) => {
            const isExpanded = expandedCatId === cat.id;
            const isFiltered = activeCategoryFilter === cat.id;
            return (
              <div
                key={cat.id}
                className={`surface-panel rounded-2xl p-5 space-y-3.5 transition-colors ${
                  isFiltered ? "border-[#5948ca] dark:border-[#b7b0ff]" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedCatId(isExpanded ? null : cat.id);
                      setActiveCategoryFilter(isFiltered ? "ALL" : cat.id);
                    }}
                    className="text-left space-y-1 flex-1 cursor-pointer"
                  >
                    <p
                      className="text-[11px] font-bold uppercase tracking-[0.16em]"
                      style={{ color: cat.accentColor }}
                    >
                      {locale === "ml" ? `വിഭാഗം ${cat.code}` : `Category ${cat.code}`} · {locale === "ml" ? cat.subtitleMl : cat.subtitleEn}
                    </p>
                    <h4 className="font-display text-lg font-bold text-[#19223c] dark:text-[#eef2ff]">
                      {locale === "ml" ? cat.titleMl : cat.titleEn}
                    </h4>
                    <p className="text-xs text-[#596680] dark:text-[#b0bed8] leading-relaxed">
                      {locale === "ml" ? cat.descriptionMl : cat.descriptionEn}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedCatId(isExpanded ? null : cat.id)}
                    className="rounded-lg border border-[#19223c]/14 dark:border-white/14 px-3 py-1.5 text-[11px] font-semibold text-[#52607a] dark:text-[#b9c4dc] hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isExpanded
                      ? locale === "ml"
                        ? "വിഷയങ്ങൾ മറയ്ക്കുക"
                        : "Hide Topics"
                      : locale === "ml"
                      ? `${cat.sampleTopics.length} വിഷയങ്ങൾ`
                      : `${cat.sampleTopics.length} Topics`}
                  </button>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#19223c]/10 dark:border-white/10 pt-3 grid gap-2 sm:grid-cols-2">
                    {cat.sampleTopics.map((topic) => {
                      const curated = topic.studyId ? getPatternStudyById(topic.studyId) : undefined;
                      return (
                        <button
                          key={topic.titleEn}
                          type="button"
                          onClick={() => {
                            if (curated) {
                              setSelectedStudy(curated);
                            } else {
                              runAiResearch(topic.researchPrompt, cat.id);
                            }
                          }}
                          className="rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc] dark:bg-[#101931] px-3.5 py-2 text-left text-xs hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors flex items-center justify-between gap-2"
                        >
                          <span className="font-medium text-[#19223c] dark:text-[#eef2ff] line-clamp-1">
                            {locale === "ml" ? topic.titleMl : topic.titleEn}
                          </span>
                          <span className="text-[10px] font-semibold shrink-0 text-[#5948ca] dark:text-[#b7b0ff]">
                            {curated
                              ? locale === "ml"
                                ? "പഠനം →"
                                : "Study →"
                              : locale === "ml"
                              ? "ഗവേഷണം ✦"
                              : "Research ✦"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. RECOMMENDED READING PATHS */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Route className="h-5 w-5 text-[#5948ca] dark:text-[#b7b0ff]" />
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#19223c] dark:text-[#eef2ff]">
            {locale === "ml"
              ? "നിർദ്ദേശിക്കപ്പെട്ട വായനാ പാതകൾ"
              : "Recommended Biblical Discovery Paths"}
          </h3>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {RECOMMENDED_READING_PATHS.map((path) => (
            <div
              key={path.id}
              className="surface-panel rounded-2xl p-5 sm:p-6 space-y-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="font-display text-lg font-bold text-[#19223c] dark:text-[#eef2ff]">
                  {locale === "ml" ? path.titleMl : path.titleEn}
                </h4>
                <span className="font-mono-tabular tabular-nums text-[11px] font-semibold text-[#5948ca] dark:text-[#b7b0ff] shrink-0">
                  {translatePatternDuration(path.durationLabel, locale)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#52607a] dark:text-[#b9c4dc]">
                {locale === "ml" ? path.descriptionMl : path.descriptionEn}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {path.studyIds.map((stId, idx) => {
                  const st = getPatternStudyById(stId);
                  if (!st) return null;
                  return (
                    <button
                      key={stId}
                      type="button"
                      onClick={() => setSelectedStudy(st)}
                      className="rounded-lg border border-[#19223c]/12 dark:border-white/12 bg-[#f6f7fc] dark:bg-[#101931] px-3 py-1.5 text-left text-xs font-medium text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] hover:text-[#5948ca] dark:hover:border-[#b7b0ff] dark:hover:text-[#b7b0ff] cursor-pointer transition-colors"
                    >
                      {idx + 1}. {locale === "ml" ? st.introduction.titleMl : st.introduction.titleEn}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
