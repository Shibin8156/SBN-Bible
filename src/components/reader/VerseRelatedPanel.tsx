import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  GitBranch,
  GraduationCap,
  Loader2,
  Network,
  Sparkles,
  X,
} from "lucide-react";
import type { CanonBook, Locale } from "../../types/bible";
import { CANON_66 } from "../../data/canon";
import { CROSS_REFERENCES_DATA } from "../../data/cross-references";
import {
  fetchBibleChapterOfflineAware,
  fetchRelatedVersesOfflineAware,
  searchBibleOfflineAware,
} from "../../lib/local-api";
import {
  extractRelatedKeywords,
  getBidirectionalCuratedRefs,
} from "../../lib/verse-actions-helpers";
import {
  findSharedConcepts,
  popRelatedTrail,
  pushRelatedTrail,
  type DeepRelatedItem,
  type DeepRelatedResponse,
  type RelatedTrailNode,
} from "../../lib/verse-related-helpers";

interface VerseRelatedPanelProps {
  locale: Locale;
  book: CanonBook;
  chapter: number;
  selectedVerse: number;
  selectedVerseKey: string;
  selectedRefLabel: string;
  selectedTextEn: string;
  selectedTextMl: string;
  onJumpToVerse: (bookSlug: string, chapter: number, verse: number) => void;
  onOpenCrossRefs: (verseKey: string) => void;
  onOpenStudyMentor: () => void;
  onClose: () => void;
}

type RelatedFilter = "all" | "ot" | "nt" | "same-book" | "curated";

const RELATION_LABELS: Record<
  NonNullable<DeepRelatedItem["relationType"]>,
  { en: string; ml: string; className: string }
> = {
  parallel: {
    en: "Parallel",
    ml: "സമാന്തരം",
    className:
      "bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-[#38BDF8]/15 dark:text-[#7dd3fc]",
  },
  quotation: {
    en: "Quotation",
    ml: "ഉദ്ധരണി",
    className:
      "bg-[#9a4a31]/10 text-[#94422a] dark:bg-[#e08d72]/15 dark:text-[#f0b49e]",
  },
  thematic: {
    en: "Thematic",
    ml: "ആശയപരം",
    className:
      "bg-[#2e5a44]/10 text-[#26513c] dark:bg-[#7ec49f]/15 dark:text-[#98d8b7]",
  },
  word_link: {
    en: "Word Link",
    ml: "പദബന്ധം",
    className:
      "bg-[#5948ca]/12 text-[#43399d] dark:bg-[#b7b0ff]/18 dark:text-[#b7b0ff]",
  },
  prophecy_fulfillment: {
    en: "Prophecy",
    ml: "പ്രവചനം",
    className:
      "bg-[#7c3aed]/10 text-[#6d28d9] dark:bg-[#a78bfa]/15 dark:text-[#c4b5fd]",
  },
};

function cleanQuoteText(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (/^[“"‘']/.test(trimmed) || /[”"’']$/.test(trimmed)) return trimmed;
  return `“${trimmed}”`;
}

export function VerseRelatedPanel({
  locale,
  book,
  chapter,
  selectedVerse,
  selectedVerseKey,
  selectedRefLabel,
  selectedTextEn,
  selectedTextMl,
  onJumpToVerse,
  onOpenCrossRefs,
  onOpenStudyMentor,
  onClose,
}: VerseRelatedPanelProps) {
  const initialNode: RelatedTrailNode = useMemo(
    () => ({
      bookSlug: book.slug,
      bookId: book.id,
      chapter,
      verse: selectedVerse,
      verseKey: selectedVerseKey,
      refLabelEn: `${book.nameEn} ${chapter}:${selectedVerse}`,
      refLabelMl: `${book.nameMl} ${chapter}:${selectedVerse}`,
    }),
    [book.id, book.nameEn, book.nameMl, book.slug, chapter, selectedVerse, selectedVerseKey]
  );

  const [trail, setTrail] = useState<RelatedTrailNode[]>([initialNode]);
  const [filter, setFilter] = useState<RelatedFilter>("all");
  const [payload, setPayload] = useState<DeepRelatedResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Reset breadcrumb trail when user selects a different verse in the main reader
  useEffect(() => {
    setTrail([initialNode]);
    setFilter("all");
    setExpandedIds({});
  }, [initialNode]);

  const activeNode = trail[trail.length - 1] || initialNode;
  const isChained = trail.length > 1;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    async function loadDeepRelated() {
      // 1. Primary path: server-side 298K TSK/OpenBible CC-BY + reverse index + curated + echoes
      const deep = await fetchRelatedVersesOfflineAware(
        activeNode.bookSlug,
        activeNode.chapter,
        activeNode.verse,
        28
      );
      if (cancelled) return;
      if (deep) {
        setPayload(deep);
        setLoading(false);
        return;
      }

      // 2. Offline graceful fallback: curated bidirectional + offline keyword echoes
      const fallbackItems: DeepRelatedItem[] = [];
      const seen = new Set<string>([activeNode.verseKey]);
      const curated = getBidirectionalCuratedRefs(activeNode.verseKey, CROSS_REFERENCES_DATA);

      await Promise.all(
        curated.map(async (ref) => {
          if (seen.has(ref.targetVerseKey)) return;
          seen.add(ref.targetVerseKey);
          let en = "";
          let ml = "";
          try {
            const res = await fetchBibleChapterOfflineAware(
              ref.targetBookSlug,
              ref.targetChapter,
              ["en-web", "ml-irvmal"]
            );
            en =
              res.translations?.["en-web"]?.verses
                ?.find((v) => v.verse === ref.targetVerse)
                ?.text?.trim() || "";
            ml =
              res.translations?.["ml-irvmal"]?.verses
                ?.find((v) => v.verse === ref.targetVerse)
                ?.text?.trim() || "";
          } catch {
            // Leave snippet empty offline
          }
          const targetBook = CANON_66.find((b) => b.id === ref.targetBookId);
          fallbackItems.push({
            id: `curated:${ref.id}`,
            source: "curated",
            direction: ref.direction,
            confidence: ref.connectionStatus === "established" ? "core" : "strong",
            votes: 999,
            targetVerseKey: ref.targetVerseKey,
            targetBookId: ref.targetBookId,
            targetBookSlug: ref.targetBookSlug,
            targetTestament: targetBook?.testament || "NT",
            targetChapter: ref.targetChapter,
            targetVerse: ref.targetVerse,
            endChapter: ref.targetChapter,
            endVerse: ref.targetVerse,
            isRange: false,
            refLabelEn: ref.targetRefLabelEn,
            refLabelMl: ref.targetRefLabelMl,
            textEn: en,
            textMl: ml,
            relationType: ref.relationType,
            explanationEn: ref.explanationEn,
            explanationMl: ref.explanationMl,
            sharedConcepts: findSharedConcepts(selectedTextEn, en, 3),
          });
        })
      );

      const keywords = extractRelatedKeywords(
        activeNode.verseKey === selectedVerseKey ? selectedTextEn || selectedTextMl : "",
        3
      );
      for (const kw of keywords) {
        try {
          const res = await searchBibleOfflineAware({ query: kw, scope: "all", limit: 8 });
          for (const hit of res.items) {
            if (seen.has(hit.verseKey)) continue;
            seen.add(hit.verseKey);
            fallbackItems.push({
              id: `echo:${hit.verseKey}`,
              source: "echo",
              direction: "thematic",
              confidence: "supporting",
              votes: 1,
              targetVerseKey: hit.verseKey,
              targetBookId: hit.bookId,
              targetBookSlug: hit.bookSlug,
              targetTestament: hit.testament,
              targetChapter: hit.chapter,
              targetVerse: hit.verse,
              endChapter: hit.chapter,
              endVerse: hit.verse,
              isRange: false,
              refLabelEn: hit.referenceEn,
              refLabelMl: hit.referenceMl,
              textEn: hit.textEn,
              textMl: hit.textMl,
              sharedConcepts: findSharedConcepts(selectedTextEn, hit.textEn, 3),
            });
          }
        } catch {
          // Ignore offline search error
        }
      }

      if (cancelled) return;
      setPayload({
        sourceVerseKey: activeNode.verseKey,
        sourceBookId: activeNode.bookId,
        sourceBookSlug: activeNode.bookSlug,
        sourceChapter: activeNode.chapter,
        sourceVerse: activeNode.verse,
        sourceRefLabelEn: activeNode.refLabelEn,
        sourceRefLabelMl: activeNode.refLabelMl,
        sourceTextEn: selectedTextEn,
        sourceTextMl: selectedTextMl,
        counts: {
          total: fallbackItems.length,
          curated: fallbackItems.filter((i) => i.source === "curated").length,
          tsk: 0,
          echo: fallbackItems.filter((i) => i.source === "echo").length,
          ot: fallbackItems.filter((i) => i.targetTestament === "OT").length,
          nt: fallbackItems.filter((i) => i.targetTestament === "NT").length,
          sameBook: fallbackItems.filter((i) => i.targetBookId === activeNode.bookId).length,
          otherBooks: fallbackItems.filter((i) => i.targetBookId !== activeNode.bookId).length,
        },
        topThemes: keywords,
        attribution: "Offline Curated & Scripture Index",
        items: fallbackItems,
      });
      setLoading(false);
    }

    void loadDeepRelated();
    return () => {
      cancelled = true;
    };
  }, [
    activeNode.bookId,
    activeNode.bookSlug,
    activeNode.chapter,
    activeNode.refLabelEn,
    activeNode.refLabelMl,
    activeNode.verse,
    activeNode.verseKey,
    selectedTextEn,
    selectedTextMl,
    selectedVerseKey,
  ]);

  const allItems = payload?.items || [];
  const counts = payload?.counts;
  const maxTskVotes = useMemo(() => {
    let max = 1;
    for (const item of allItems) {
      if (item.source === "tsk" && item.votes > max) max = item.votes;
    }
    return max;
  }, [allItems]);

  const filteredItems = useMemo(() => {
    if (filter === "ot") return allItems.filter((i) => i.targetTestament === "OT");
    if (filter === "nt") return allItems.filter((i) => i.targetTestament === "NT");
    if (filter === "same-book") {
      return allItems.filter((i) => i.targetBookId === activeNode.bookId);
    }
    if (filter === "curated") return allItems.filter((i) => i.source === "curated");
    return allItems;
  }, [activeNode.bookId, allItems, filter]);

  const hasOutgoingCurated = CROSS_REFERENCES_DATA.some(
    (x) => x.fromVerseKey === activeNode.verseKey
  );

  function handleTraceVerse(item: DeepRelatedItem) {
    const nextNode: RelatedTrailNode = {
      bookSlug: item.targetBookSlug,
      bookId: item.targetBookId,
      chapter: item.targetChapter,
      verse: item.targetVerse,
      verseKey: item.targetVerseKey,
      refLabelEn: item.refLabelEn,
      refLabelMl: item.refLabelMl,
    };
    setTrail((prev) => pushRelatedTrail(prev, nextNode));
    setFilter("all");
    setExpandedIds({});
  }

  function handleCopyOne(id: string, refLabel: string, text: string) {
    navigator.clipboard.writeText(text ? `${refLabel}\n${text}` : refLabel);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  }

  function handleCopyAll() {
    const activeRef = locale === "ml" ? activeNode.refLabelMl : activeNode.refLabelEn;
    const header =
      locale === "ml"
        ? `${activeRef} — ബന്ധപ്പെട്ട വാക്യങ്ങൾ (${filteredItems.length})`
        : `${activeRef} — Related Verses (${filteredItems.length})`;
    const body = filteredItems
      .slice(0, 15)
      .map((item) => {
        const ref = locale === "ml" ? item.refLabelMl : item.refLabelEn;
        const txt = locale === "ml" ? item.textMl || item.textEn : item.textEn || item.textMl;
        return `• ${ref}: ${txt}`;
      })
      .join("\n\n");
    navigator.clipboard.writeText(`${header}\n\n${body}`);
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1800);
  }

  return (
    <div
      data-testid="verse-related-panel"
      className="rounded-lg border border-black/8 dark:border-white/10 bg-[#faf8f4] dark:bg-[#191816] p-2 space-y-1.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          {isChained ? (
            <button
              type="button"
              data-testid="related-back-btn"
              onClick={() => {
                setTrail((prev) => popRelatedTrail(prev));
                setFilter("all");
              }}
              aria-label={locale === "ml" ? "തിരികെ പോകുക" : "Back to previous verse"}
              className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-black/[0.06] dark:bg-white/[0.1] text-[#19223c] dark:text-[#eef2ff] hover:bg-[#19223c] hover:text-white cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-3 w-3" />
            </button>
          ) : (
            <GitBranch className="h-3 w-3 shrink-0 text-[#2e5a44] dark:text-[#88cca8]" />
          )}
          <span className="text-[11px] font-semibold text-[#19223c] dark:text-[#eef2ff] truncate">
            {locale === "ml" ? "ആഴത്തിലുള്ള ക്രോസ്-റഫറൻസ്" : "Deep Related Verses"}
          </span>
          {counts && counts.total > 0 && (
            <span className="text-[10px] font-semibold text-[#26513c] dark:text-[#88cca8] tabular-nums">
              · {counts.total}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {filteredItems.length > 0 && (
            <button
              type="button"
              onClick={handleCopyAll}
              title={locale === "ml" ? "ബന്ധപ്പെട്ട വാക്യങ്ങൾ പകർത്തുക" : "Copy related study list"}
              className="inline-flex h-6 items-center gap-1 rounded-md border border-black/10 dark:border-white/12 bg-white/80 dark:bg-white/[0.06] px-1.5 text-[10px] font-medium text-[#19223c] dark:text-[#eef2ff] hover:border-[#2e5a44]/45 cursor-pointer"
            >
              {copiedAll ? (
                <Check className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-2.5 w-2.5" />
              )}
              <span className="hidden sm:inline">
                {copiedAll ? (locale === "ml" ? "പകർത്തി" : "Copied") : locale === "ml" ? "പകർത്തുക" : "Copy List"}
              </span>
            </button>
          )}
          {hasOutgoingCurated && (
            <button
              type="button"
              onClick={() => onOpenCrossRefs(activeNode.verseKey)}
              className="inline-flex h-6 items-center gap-0.5 rounded-md border border-[#2e5a44]/25 dark:border-[#7ec49f]/25 bg-[#2e5a44]/[0.07] dark:bg-[#7ec49f]/[0.12] px-1.5 text-[10px] font-medium text-[#26513c] dark:text-[#88cca8] hover:border-[#2e5a44] cursor-pointer"
            >
              <span>{locale === "ml" ? "മാട്രിക്സ്" : "Matrix"}</span>
              <ArrowRight className="h-2.5 w-2.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === "ml" ? "ബന്ധപ്പെട്ട വാക്യങ്ങൾ അടയ്ക്കുക" : "Close related verses"}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] hover:text-[#19223c] dark:hover:text-white cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Exploration Breadcrumb Chain (when tracing into related verses) */}
      {isChained && (
        <div
          data-testid="related-trail-bar"
          className="flex flex-wrap items-center gap-1 rounded-lg bg-[#2e5a44]/[0.07] dark:bg-[#7ec49f]/[0.1] px-2 py-1 text-[11px]"
        >
          <Network className="h-3 w-3 shrink-0 text-[#26513c] dark:text-[#88cca8]" />
          {trail.map((node, idx) => {
            const isLast = idx === trail.length - 1;
            const label = locale === "ml" ? node.refLabelMl : node.refLabelEn;
            return (
              <span key={`${node.verseKey}-${idx}`} className="inline-flex items-center gap-1">
                {idx > 0 && <ChevronRight className="h-3 w-3 opacity-45" />}
                <button
                  type="button"
                  onClick={() => setTrail((prev) => prev.slice(0, idx + 1))}
                  className={`cursor-pointer truncate max-w-[130px] ${
                    isLast
                      ? "font-bold text-[#26513c] dark:text-[#98d8b7]"
                      : "text-neutral-600 dark:text-neutral-300 hover:underline"
                  }`}
                >
                  {label}
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* Testament / Scope Filter Tabs + Theme Hint */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="inline-flex flex-wrap items-center rounded-lg bg-black/[0.05] dark:bg-white/[0.07] p-0.5 gap-0.5">
          {(
            [
              {
                id: "all",
                labelEn: `All${counts ? ` (${counts.total})` : ""}`,
                labelMl: `എല്ലാം${counts ? ` (${counts.total})` : ""}`,
              },
              ...(counts && counts.ot > 0
                ? [{ id: "ot", labelEn: `OT (${counts.ot})`, labelMl: `പഴയ നിയമം (${counts.ot})` }]
                : []),
              ...(counts && counts.nt > 0
                ? [{ id: "nt", labelEn: `NT (${counts.nt})`, labelMl: `പുതിയ നിയമം (${counts.nt})` }]
                : []),
              ...(counts && counts.sameBook > 0
                ? [
                    {
                      id: "same-book",
                      labelEn: `Book (${counts.sameBook})`,
                      labelMl: `ഈ പുസ്തകം (${counts.sameBook})`,
                    },
                  ]
                : []),
              ...(counts && counts.curated > 0
                ? [
                    {
                      id: "curated",
                      labelEn: `Notes (${counts.curated})`,
                      labelMl: `കുറിപ്പ് (${counts.curated})`,
                    },
                  ]
                : []),
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as RelatedFilter)}
                className={`rounded-sm px-1.5 py-0.5 text-[10px] font-medium cursor-pointer transition-colors whitespace-nowrap tabular-nums ${
                  active
                    ? "bg-white dark:bg-[#2a2723] text-[#19223c] dark:text-[#eef2ff] shadow-2xs"
                    : "text-neutral-600 dark:text-neutral-400 hover:text-[#19223c] dark:hover:text-white"
                }`}
              >
                {locale === "ml" ? tab.labelMl : tab.labelEn}
              </button>
            );
          })}
        </div>

        {payload?.topThemes && payload.topThemes.length > 0 && (
          <span className="hidden sm:inline-flex items-center gap-1 text-[9.5px] text-neutral-500 dark:text-neutral-400">
            <Sparkles className="h-2.5 w-2.5 text-[#5948ca] dark:text-[#b7b0ff]" />
            <span>{payload.topThemes.slice(0, 3).join(" · ")}</span>
          </span>
        )}
      </div>

      {/* Results List */}
      <div className="max-h-[28vh] overflow-y-auto space-y-1 pr-0.5">
        {loading && (
          <div className="flex items-center justify-center gap-2 py-6 text-xs text-neutral-500 dark:text-neutral-400">
            <Loader2 className="h-4 w-4 animate-spin text-[#2e5a44] dark:text-[#88cca8]" />
            <span>
              {locale === "ml"
                ? "ആഴത്തിലുള്ള ക്രോസ്-റഫറൻസുകൾ ശേഖരിക്കുന്നു..."
                : "Searching verified cross-references across all 66 books..."}
            </span>
          </div>
        )}

        {!loading &&
          filteredItems.map((item) => {
            const refLabel = locale === "ml" ? item.refLabelMl : item.refLabelEn;
            const text =
              locale === "ml" ? item.textMl || item.textEn : item.textEn || item.textMl;
            const relBadge = item.relationType ? RELATION_LABELS[item.relationType] : null;
            const explanation =
              locale === "ml" ? item.explanationMl : item.explanationEn;
            const isExpanded = Boolean(expandedIds[item.id]);
            const votePct =
              item.source === "tsk"
                ? Math.max(12, Math.min(100, Math.round((item.votes / maxTskVotes) * 100)))
                : 100;

            return (
              <div
                key={item.id}
                data-testid={
                  item.source === "curated"
                    ? `related-curated-${item.targetVerseKey}`
                    : `related-echo-${item.targetVerseKey}`
                }
                className={`rounded-lg border p-2 space-y-1 transition-colors ${
                  item.source === "curated"
                    ? "border-[#2e5a44]/25 dark:border-[#7ec49f]/25 bg-white/95 dark:bg-[#090e1d]/95"
                    : "border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#090e1d]/80 hover:border-[#5948ca]/45"
                }`}
              >
                {/* Row Header */}
                <div className="flex items-start justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToVerse(item.targetBookSlug, item.targetChapter, item.targetVerse)
                      }
                      className="text-[11px] font-bold text-[#19223c] dark:text-[#eef2ff] hover:text-[#5948ca] dark:hover:text-[#b7b0ff] transition-colors cursor-pointer text-left"
                    >
                      {refLabel}
                    </button>

                    <span className="rounded-sm bg-black/[0.045] dark:bg-white/[0.07] px-1 py-0.5 text-[9.5px] font-semibold text-neutral-500 dark:text-neutral-400">
                      {item.targetTestament}
                    </span>

                    {relBadge ? (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${relBadge.className}`}
                      >
                        {locale === "ml" ? relBadge.ml : relBadge.en}
                      </span>
                    ) : item.source === "tsk" ? (
                      <span
                        title={
                          locale === "ml"
                            ? `${item.votes} പണ്ഡിത/വായനക്കാരുടെ ശുപാർശകൾ`
                            : `${item.votes} OpenBible / TSK consensus votes`
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums ${
                          item.confidence === "core"
                            ? "bg-[#5948ca]/15 text-[#43399d] dark:bg-[#b7b0ff]/20 dark:text-[#b7b0ff]"
                            : item.confidence === "strong"
                              ? "bg-[#2e5a44]/12 text-[#26513c] dark:bg-[#7ec49f]/15 dark:text-[#98d8b7]"
                              : "bg-black/[0.045] text-neutral-600 dark:bg-white/[0.08] dark:text-neutral-300"
                        }`}
                      >
                        <span>
                          {item.confidence === "core"
                            ? locale === "ml"
                              ? "പ്രധാനം"
                              : "Core"
                            : item.confidence === "strong"
                              ? locale === "ml"
                                ? "ശക്തം"
                                : "Strong"
                              : locale === "ml"
                                ? "ബന്ധം"
                                : "Linked"}
                        </span>
                        <span className="opacity-70">{item.votes}</span>
                      </span>
                    ) : (
                      <span className="rounded-md bg-black/[0.04] dark:bg-white/[0.07] px-1.5 py-0.5 text-[9.5px] font-medium text-neutral-500 dark:text-neutral-400">
                        {locale === "ml" ? "പദസാമ്യം" : "Echo"}
                      </span>
                    )}

                    {item.direction === "incoming" && item.source === "tsk" && (
                      <span className="text-[9.5px] text-neutral-400 dark:text-neutral-500">
                        {locale === "ml" ? "· ഇവിടെ ഉദ്ധരിച്ചു" : "· links here"}
                      </span>
                    )}
                  </div>

                  {/* Row Actions: Trace (chain dive), Copy, Open */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid={`related-trace-${item.targetVerseKey}`}
                      onClick={() => handleTraceVerse(item)}
                      title={
                        locale === "ml"
                          ? "ഈ വാക്യവുമായി ബന്ധപ്പെട്ട മറ്റുള്ളവ കാണുക"
                          : "Trace this verse's related web"
                      }
                      aria-label={`Trace related verses for ${refLabel}`}
                      className="inline-flex h-6 items-center gap-0.5 rounded-md border border-black/8 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.05] px-1.5 text-[10px] font-medium text-[#26513c] dark:text-[#88cca8] hover:border-[#2e5a44]/50 cursor-pointer transition-colors"
                    >
                      <Network className="h-2.5 w-2.5" />
                      <span className="hidden sm:inline">
                        {locale === "ml" ? "തുടരുക" : "Trace"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyOne(item.id, refLabel, text)}
                      aria-label={`Copy ${refLabel}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 dark:text-neutral-400 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onJumpToVerse(item.targetBookSlug, item.targetChapter, item.targetVerse)
                      }
                      className="inline-flex h-6 items-center gap-0.5 rounded-md bg-black/[0.055] dark:bg-white/[0.09] px-1.5 text-[10px] font-semibold text-[#19223c] dark:text-[#eef2ff] hover:bg-[#19223c] hover:text-white dark:hover:bg-[#eef2ff] dark:hover:text-[#19223c] cursor-pointer transition-colors"
                    >
                      <span>{locale === "ml" ? "തുറക്കുക" : "Open"}</span>
                      <ArrowRight className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>

                {/* Strength Consensus Hairline Bar (TSK verified) */}
                {item.source === "tsk" && (
                  <div className="h-[2px] w-full rounded-full bg-black/[0.05] dark:bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.confidence === "core"
                          ? "bg-[#5948ca] dark:bg-[#b7b0ff]"
                          : "bg-[#2e5a44]/70 dark:bg-[#7ec49f]/70"
                      }`}
                      style={{ width: `${votePct}%` }}
                    />
                  </div>
                )}

                {/* Verse Snippet (click to expand full passage range) */}
                {text && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className={`block w-full text-left text-[11.5px] leading-snug text-[#2a2520] dark:text-[#e9e3d8] cursor-pointer ${
                      isExpanded ? "" : "line-clamp-2"
                    } ${locale === "ml" ? "font-ml" : "font-serif"}`}
                  >
                    {cleanQuoteText(text)}
                  </button>
                )}

                {/* Explanation (curated) or Shared Concept Tags */}
                {explanation ? (
                  <p className="text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">
                    {explanation}
                  </p>
                ) : item.sharedConcepts.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                      {locale === "ml" ? "പൊതുവായ ആശയം:" : "Shared:"}
                    </span>
                    {item.sharedConcepts.map((concept) => (
                      <span
                        key={concept}
                        className="rounded-sm bg-[#5948ca]/[0.08] dark:bg-[#b7b0ff]/[0.12] px-1.5 py-0.2 text-[10px] font-medium text-[#43399d] dark:text-[#b7b0ff]"
                      >
                        {concept}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}

        {!loading && filteredItems.length === 0 && (
          <div className="rounded-xl border border-dashed border-black/12 dark:border-white/15 py-4 px-3 text-center space-y-2">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {locale === "ml"
                ? `${activeNode.refLabelMl}-ന് ഈ ഫിൽട്ടറിൽ ബന്ധപ്പെട്ട വാക്യങ്ങൾ കണ്ടില്ല.`
                : `No related verses in this filter for ${activeNode.refLabelEn}.`}
            </p>
            <button
              type="button"
              onClick={onOpenStudyMentor}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#19223c] dark:bg-[#eef2ff] px-3 py-1.5 text-[11px] font-semibold text-[#f6f7fc] dark:text-[#19223c] cursor-pointer"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>
                {locale === "ml"
                  ? "Study Mentor-ൽ ബന്ധങ്ങൾ ചോദിക്കുക"
                  : "Analyze Connections in Study Mentor"}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Subtle Attribution & Deep Study Footer */}
      {payload && (
        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-black/6 dark:border-white/8 text-[10px] text-neutral-400 dark:text-neutral-500">
          <span className="truncate">{payload.attribution}</span>
          <button
            type="button"
            onClick={onOpenStudyMentor}
            className="inline-flex items-center gap-1 font-semibold text-[#43399d] dark:text-[#b7b0ff] hover:underline cursor-pointer shrink-0"
          >
            <GraduationCap className="h-3 w-3" />
            <span>
              {locale === "ml" ? "Mentor-ൽ ആഴത്തിൽ പഠിക്കാം" : "Deep Study in Mentor →"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
