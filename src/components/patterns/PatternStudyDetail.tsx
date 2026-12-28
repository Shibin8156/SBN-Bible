import { useEffect, useMemo, useState } from "react";
import type { Locale } from "../../types/bible";
import type { EvidenceClass, PatternStudy } from "../../types/patterns";
import { EVIDENCE_CLASS_META, PATTERN_CATEGORIES } from "../../data/patterns-categories";
import { getPatternStudyById } from "../../data/patterns-data";
import { offlineDb } from "../../lib/offline-db";
import { getLocalizedPatternStudy } from "../../lib/patterns-i18n";
import { localizeBibleReference, translateTestamentScope } from "../../lib/explore-i18n";
import { PatternVisuals } from "./PatternVisuals";
import { PatternArcDiagram } from "./PatternArcDiagram";
import {
  ArrowLeft,
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Compass,
  Globe,
  Languages,
  Loader2,
  Scale,
  Sparkles,
} from "lucide-react";

interface PatternStudyDetailProps {
  study: PatternStudy;
  locale: Locale;
  isStreaming?: boolean;
  onBack: () => void;
  onOpenBibleRef: (bookSlug: string, chapter: number, verse?: number) => void;
  onSelectRelatedStudy: (study: PatternStudy) => void;
}

function EvidenceLabel({
  evidenceClass,
  locale,
}: {
  evidenceClass: EvidenceClass | string;
  locale: Locale;
}) {
  const meta =
    EVIDENCE_CLASS_META[evidenceClass as EvidenceClass] ||
    EVIDENCE_CLASS_META["Recurring Biblical Pattern"];

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.textColorClass}`}>
      <span
        className="h-2 w-2 rounded-full shrink-0"
        style={{ backgroundColor: meta.dotColor }}
        aria-hidden="true"
      />
      <span>{locale === "ml" ? meta.shortMl : meta.shortEn}</span>
    </span>
  );
}

const SECTION_LINKS = [
  { id: "sec-intro", en: "1. Introduction", ml: "1. ആമുഖം" },
  { id: "sec-refs", en: "2. Bible References", ml: "2. വാക്യങ്ങൾ" },
  { id: "sec-events", en: "3. Event Studies", ml: "3. സംഭവ പഠനങ്ങൾ" },
  { id: "sec-table", en: "4. Comparison Table", ml: "4. താരതമ്യ പട്ടിക" },
  { id: "sec-lang", en: "5. Original Languages", ml: "5. മൂലഭാഷാ പഠനം" },
  { id: "sec-history", en: "6. Historical Context", ml: "6. ചരിത്ര പശ്ചാത്തലം" },
  { id: "sec-theology", en: "7. Theology", ml: "7. ദൈവശാസ്ത്രം" },
  { id: "sec-5q", en: "8. Five Questions", ml: "8. 5 ചോദ്യങ്ങൾ" },
  { id: "sec-views", en: "9. Interpretations", ml: "9. വ്യാഖ്യാനങ്ങൾ" },
  { id: "sec-apply", en: "10. Application", ml: "10. പ്രായോഗികത" },
  { id: "sec-summary", en: "11. Summary", ml: "11. സംഗ്രഹം" },
];

export function PatternStudyDetail({
  study,
  locale,
  isStreaming = false,
  onBack,
  onOpenBibleRef,
  onSelectRelatedStudy,
}: PatternStudyDetailProps) {
  const [isSavedOffline, setIsSavedOffline] = useState(false);

  const categoryMeta = PATTERN_CATEGORIES.find((c) => c.id === study.categoryId);
  const localized = useMemo(() => getLocalizedPatternStudy(study, locale), [study, locale]);
  const isMl = locale === "ml";

  useEffect(() => {
    let active = true;
    offlineDb.savedPatterns
      .where("slug")
      .equals(study.slug)
      .first()
      .then((found) => {
        if (active) setIsSavedOffline(Boolean(found));
      });
    return () => {
      active = false;
    };
  }, [study.slug]);

  async function toggleSaveOffline() {
    const existing = await offlineDb.savedPatterns.where("slug").equals(study.slug).first();
    if (existing?.id !== undefined) {
      await offlineDb.savedPatterns.delete(existing.id);
      setIsSavedOffline(false);
    } else {
      await offlineDb.savedPatterns.add({
        slug: study.slug,
        title: locale === "ml" ? study.introduction.titleMl : study.introduction.titleEn,
        categoryId: study.categoryId,
        queryPrompt: study.introduction.centralQuestionEn,
        patternStudy: study,
        createdAt: Date.now(),
      });
      setIsSavedOffline(true);
    }
  }

  function jumpToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const relatedStudies = study.relatedStudyIds
    .map((id) => getPatternStudyById(id))
    .filter((item): item is PatternStudy => Boolean(item && item.id !== study.id));

  return (
    <article className="space-y-6 sm:space-y-8">
      {/* Top Action & Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2] dark:bg-[#1c1916] px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>
            {locale === "ml"
              ? "മാതൃകകളും ബന്ധങ്ങളും പേജിലേക്ക് മടങ്ങുക"
              : "Back to Patterns & Connections"}
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <button
            type="button"
            onClick={toggleSaveOffline}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 sm:px-4 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              isSavedOffline
                ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2] dark:bg-[#1c1916] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]"
            }`}
          >
            {isSavedOffline ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <BookmarkPlus className="h-3.5 w-3.5" />
            )}
            <span>
              {isSavedOffline
                ? locale === "ml"
                  ? "ഓഫ്‌ലൈനായി സേവ് ചെയ്തു"
                  : "Saved Offline"
                : locale === "ml"
                ? "ഓഫ്‌ലൈനായി സേവ് ചെയ്യുക"
                : "Save Study Offline"}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenBibleRef(
                study.introduction.mainPassageBookSlug,
                study.introduction.mainPassageChapter,
                study.introduction.mainPassageVerse
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1b1815] dark:bg-[#f3efe8] hover:opacity-90 px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] cursor-pointer transition-opacity whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{localized.introduction.mainPassageRef} →</span>
          </button>
        </div>
      </div>

      {/* Section Jump Strip */}
      <nav
        aria-label={locale === "ml" ? "പഠന വിഭാഗങ്ങൾ" : "Study sections"}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1.5 border-b border-[#1b1815]/10 dark:border-white/10"
      >
        {SECTION_LINKS.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => jumpToSection(sec.id)}
            className="rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#6b6257] dark:text-[#a99f92] hover:text-[#1b1815] dark:hover:text-[#f4efe6] hover:bg-[#eae3d7]/75 dark:hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {locale === "ml" ? sec.ml : sec.en}
          </button>
        ))}
      </nav>

      {/* 1. TOPIC INTRODUCTION */}
      <section id="sec-intro" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-8 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1b1815]/10 dark:border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            {categoryMeta && (
              <span className="text-[#9a743b] dark:text-[#d4b47b]">
                {categoryMeta.code}. {locale === "ml" ? categoryMeta.titleMl : categoryMeta.titleEn}
              </span>
            )}
            <span className="text-[#6b6257]">·</span>
            <span className="font-mono-tabular text-[#574f46] dark:text-[#c7bfb4]">
              {translateTestamentScope(localized.testamentScope, locale)}
            </span>
            {study.isAiGenerated && (
              <>
                <span className="text-[#6b6257]">·</span>
                <span className="inline-flex items-center gap-1 text-[#9a743b] dark:text-[#d4b47b]">
                  {isStreaming ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  <span>
                    {isStreaming
                      ? isMl
                        ? "ബാക്കി വിവരങ്ങൾ ചേർക്കുന്നു..."
                        : "Completing deeper sections..."
                      : isMl
                      ? "എ.ഐ. ഗവേഷണ സംഗ്രഹം"
                      : "AI Research Synthesis"}
                  </span>
                </span>
              </>
            )}
          </div>
          <EvidenceLabel evidenceClass={study.primaryEvidenceClass} locale={locale} />
        </div>

        <div className="space-y-2.5">
          <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#1b1815] dark:text-[#f4efe6] leading-tight text-balance">
            {isMl ? localized.introduction.titleMl : localized.introduction.titleEn}
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#9a743b] dark:text-[#d4b47b]">
            {isMl
              ? localized.introduction.centralQuestionMl
              : localized.introduction.centralQuestionEn}
          </p>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
          {isMl ? localized.introduction.shortIntroMl : localized.introduction.shortIntroEn}
        </p>

        <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/70 dark:bg-[#26221d]/75 p-4 sm:p-5 space-y-1.5">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl
              ? "ഈ പഠനം തിരുവെഴുത്തിൽ എന്തിനാണ് പ്രാധാന്യമുള്ളത്"
              : "Why This Pattern Matters Across Scripture"}
          </h2>
          <p className="text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
            {localized.introduction.whyImportant}
          </p>
        </div>
      </section>

      {/* VISUAL & INTERACTIVE LEARNING DECK */}
      <PatternVisuals
        visualData={localized.visualData}
        locale={locale}
        onOpenBibleRef={onOpenBibleRef}
      />

      {/* INTERACTIVE CANON ARC CONNECTIONS */}
      <PatternArcDiagram
        study={localized}
        locale={locale}
        onOpenBibleRef={onOpenBibleRef}
      />

      {/* 2. ALL RELEVANT BIBLE REFERENCES */}
      <section id="sec-refs" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "വിഭാഗം 02" : "Section 02"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {isMl
              ? "ബന്ധപ്പെട്ട തിരുവെഴുത്തു ഭാഗങ്ങൾ"
              : "All Relevant Bible References"}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {localized.bibleReferences.map((ref, idx) => (
            <div
              key={`${ref.referenceLabel}-${idx}`}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 sm:p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                    {translateTestamentScope(ref.testament, locale)} · {ref.chronologicalStage}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenBibleRef(ref.bookSlug, ref.chapter, ref.verseStart)}
                    className="font-mono-tabular text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:text-[#9a743b] dark:hover:text-[#d4b47b] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {ref.referenceLabel} →
                  </button>
                </div>

                {isMl && ref.malayalamText ? (
                  <blockquote className="text-sm leading-relaxed text-[#1b1815] dark:text-[#f4efe6]">
                    “{ref.malayalamText}”
                  </blockquote>
                ) : (
                  <>
                    <blockquote className="text-sm font-serif-en leading-relaxed text-[#1b1815] dark:text-[#f4efe6]">
                      “{ref.englishText}”
                    </blockquote>
                    {ref.malayalamText && (
                      <p className="text-xs sm:text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4] border-t border-[#1b1815]/10 dark:border-white/10 pt-2">
                        “{ref.malayalamText}”
                      </p>
                    )}
                  </>
                )}
              </div>

              <p className="text-xs text-[#6b6257] dark:text-[#a99f92] leading-relaxed border-t border-[#1b1815]/10 dark:border-white/10 pt-2.5">
                {isMl ? ref.explanationMl : ref.explanationEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. INDIVIDUAL EVENT STUDIES */}
      <section id="sec-events" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "വിഭാഗം 03" : "Section 03"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {isMl
              ? "ഓരോ സംഭവത്തിന്റെയും വിശദമായ പഠനം"
              : "Individual Event Studies in Immediate Context"}
          </h2>
        </div>

        <div className="space-y-4">
          {localized.individualEventStudies.map((ev, idx) => (
            <div
              key={`${ev.reference}-${idx}`}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#1b1815]/10 dark:border-white/10 pb-3">
                <h3 className="font-display text-lg font-bold text-[#1b1815] dark:text-[#f4efe6]">
                  {idx + 1}. {isMl ? ev.titleMl : ev.titleEn}
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenBibleRef(ev.bookSlug, ev.chapter, ev.verse)}
                  className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                >
                  {ev.reference} →
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs sm:text-sm">
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    {isMl ? "സംഭവിച്ചത്" : "What Happened"}
                  </span>
                  <p className="text-[#574f46] dark:text-[#c7bfb4] mt-0.5">{ev.whatHappened}</p>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    {isMl ? "പങ്കെടുത്തവർ" : "Who Was Involved"}
                  </span>
                  <p className="text-[#574f46] dark:text-[#c7bfb4] mt-0.5">{ev.whoInvolved}</p>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    {isMl ? "കാലവും സ്ഥലവും" : "When & Where"}
                  </span>
                  <p className="text-[#574f46] dark:text-[#c7bfb4] mt-0.5">{ev.whenAndWhere}</p>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    {isMl ? "ചരിത്ര സാഹചര്യം" : "Historical Situation"}
                  </span>
                  <p className="text-[#574f46] dark:text-[#c7bfb4] mt-0.5">{ev.historicalSituation}</p>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    {isMl ? "എന്തുകൊണ്ട് സംഭവിച്ചു" : "Why It Happened"}
                  </span>
                  <p className="text-[#574f46] dark:text-[#c7bfb4] mt-0.5">{ev.whyItHappened}</p>
                </div>
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                    {isMl ? "ഫലവും അനന്തരഫലവും" : "Outcome & Aftermath"}
                  </span>
                  <p className="text-[#574f46] dark:text-[#c7bfb4] mt-0.5">{ev.aftermath}</p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 border-t border-[#1b1815]/10 dark:border-white/10 pt-3 text-xs sm:text-sm">
                <div>
                  <span className="font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                    {isMl ? "ആദ്യ ശ്രോതാക്കൾ മനസ്സിലാക്കിയത്: " : "Original Audience Understanding: "}
                  </span>
                  <span className="text-[#574f46] dark:text-[#c7bfb4]">
                    {ev.originalAudienceUnderstood}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#3a5a40] dark:text-[#a3c9a8]">
                    {isMl ? "നേരിട്ടുള്ള പശ്ചാത്തല പാഠം: " : "Immediate Context Teaching: "}
                  </span>
                  <span className="text-[#574f46] dark:text-[#c7bfb4]">
                    {ev.immediateContextTeaching}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. CONNECTIONS COMPARISON TABLE */}
      <section id="sec-table" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "വിഭാഗം 04" : "Section 04"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {isMl
              ? "സാമ്യങ്ങളും വ്യത്യാസങ്ങളും — താരതമ്യ പട്ടിക"
              : "Connections, Shared Patterns & Crucial Differences"}
          </h2>
          <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4]">
            {isMl
              ? "ഓരോ സംഭവവും മറ്റ് വേദഭാഗങ്ങളോട് എങ്ങനെ ബന്ധപ്പെട്ടിരിക്കുന്നു എന്നും അവ തമ്മിലുള്ള പ്രധാന വ്യത്യാസങ്ങളും."
              : "Comparing shared motifs alongside real historical and theological differences across Scripture."}
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#1b1815]/10 dark:border-white/10">
          <table className="w-full min-w-[820px] text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#eae3d7]/90 dark:bg-[#26221d] border-b border-[#1b1815]/10 dark:border-white/10 text-[11px] uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
                <th className="py-3 px-4 font-semibold">{isMl ? "സംഭവം / വേദഭാഗം" : "Event / Passage"}</th>
                <th className="py-3 px-4 font-semibold">{isMl ? "പൊതുവായ മാതൃക" : "Shared Pattern"}</th>
                <th className="py-3 px-4 font-semibold">{isMl ? "പ്രധാന വ്യത്യാസങ്ങൾ" : "Important Differences"}</th>
                <th className="py-3 px-4 font-semibold">{isMl ? "വിശാല വിവരണ പങ്കാളിത്തം" : "Broader Narrative Role"}</th>
                <th className="py-3 px-4 font-semibold">{isMl ? "തെളിവ് വിഭാഗം" : "Evidence Class"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b1815]/10 dark:divide-white/8 bg-[#faf7f2]/80 dark:bg-[#1c1916]/60">
              {localized.passageConnections.map((row, idx) => (
                <tr key={idx} className="align-top">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                      {row.eventOrOccurrence}
                    </p>
                    <p className="font-mono-tabular text-[11px] text-[#9a743b] dark:text-[#d4b47b] mt-0.5">
                      {row.reference} · {translateTestamentScope(row.testament, locale)}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-[#574f46] dark:text-[#c7bfb4]">
                    {row.sharedThemeOrPattern}
                  </td>
                  <td className="py-3.5 px-4 text-[#574f46] dark:text-[#c7bfb4]">
                    {row.importantDifferences}
                  </td>
                  <td className="py-3.5 px-4 text-[#574f46] dark:text-[#c7bfb4]">
                    <p>{row.connectionToCentralTopic}</p>
                    <p className="text-xs text-[#6b6257] dark:text-[#a99f92] mt-1">
                      {row.broaderNarrativeSignificance}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <EvidenceLabel evidenceClass={row.evidenceClass} locale={locale} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. ORIGINAL LANGUAGE STUDY */}
      <section id="sec-lang" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Languages className="h-5 w-5 text-[#9a743b] dark:text-[#d4b47b]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
              {isMl ? "വിഭാഗം 05" : "Section 05"}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {isMl
                ? "മൂലഭാഷാ പഠനം (എബ്രായ, അരമായ & ഗ്രീക്ക്)"
                : "Original Language Study (Hebrew, Aramaic & Greek)"}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {localized.originalLanguageStudy.map((lex, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 sm:p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#1b1815]/10 dark:border-white/10 pb-2.5">
                <div>
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                    {lex.language} · {lex.strongsId}
                  </span>
                  <p className="text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6] mt-0.5">
                    {lex.originalWord}
                  </p>
                  <p className="text-xs font-medium text-[#574f46] dark:text-[#c7bfb4]">
                    {lex.transliteration}{" "}
                    <span className="text-[#6b6257] dark:text-[#a99f92]">
                      /{lex.pronunciation}/
                    </span>
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#1b1815] dark:text-[#f4efe6]">
                <strong>{isMl ? "അർത്ഥം:" : "Meaning:"}</strong> {lex.meaning}
              </p>
              <p className="text-xs text-[#574f46] dark:text-[#c7bfb4]">
                <strong>{isMl ? "പശ്ചാത്തല ഉപയോഗം:" : "Contextual Usage:"}</strong> {lex.usageInPassage}
              </p>
              <p className="text-xs text-[#574f46] dark:text-[#c7bfb4]">
                <strong>{isMl ? "മറ്റ് പ്രയോഗങ്ങൾ:" : "Other Occurrences:"}</strong> {lex.otherOccurrences}
              </p>
              <p className="text-[11px] text-[#6b6257] dark:text-[#a99f92]">
                {isMl ? "ഉറവിടം:" : "Source:"} {lex.lexicalSource}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. HISTORICAL & CULTURAL BACKGROUND */}
      <section id="sec-history" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Globe className="h-5 w-5 text-[#9a743b] dark:text-[#d4b47b]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
              {isMl ? "വിഭാഗം 06" : "Section 06"}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {isMl
                ? "ചരിത്രപരവും സാംസ്കാരികവുമായ പശ്ചാത്തലം"
                : "Historical, Cultural & Archaeological Background"}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: isMl ? "ചരിത്ര കാലഘട്ടം" : "Historical Period", value: localized.historicalCulturalBackground.historicalPeriod },
            { label: isMl ? "സാംസ്കാരിക ആചാരങ്ങൾ" : "Cultural Customs", value: localized.historicalCulturalBackground.culturalCustoms },
            { label: isMl ? "മതപരമായ ആചരണങ്ങൾ" : "Religious Practices", value: localized.historicalCulturalBackground.religiousPractices },
            { label: isMl ? "രാഷ്ട്രീയ സാഹചര്യം" : "Political Situation", value: localized.historicalCulturalBackground.politicalSituation },
            { label: isMl ? "ഭൂമിശാസ്ത്രം & ഭൂപ്രകൃതി" : "Geography & Terrain", value: localized.historicalCulturalBackground.geography },
            { label: isMl ? "ആദ്യ ശ്രോതാക്കൾ" : "Original Audience", value: localized.historicalCulturalBackground.originalAudience },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 space-y-1.5"
            >
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b6257] dark:text-[#a99f92]">
                {item.label}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2]/85 dark:bg-[#1c1916] p-4 sm:p-5 space-y-1">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "പുരാവസ്തു & ചരിത്ര സാക്ഷ്യ കുറിപ്പ്" : "Archaeological & Historical Witness Note"}
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
            {localized.historicalCulturalBackground.archaeologicalEvidence}
          </p>
        </div>
      </section>

      {/* 7. THEOLOGICAL SIGNIFICANCE */}
      <section id="sec-theology" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "വിഭാഗം 07" : "Section 07"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {isMl ? "ദൈവശാസ്ത്രപരമായ പ്രാധാന്യം" : "Theological Significance"}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            { label: isMl ? "ദൈവത്തിന്റെ സ്വഭാവം" : "God's Character", value: localized.theologicalSignificance.godsCharacter },
            { label: isMl ? "ദൈവത്തിന്റെ വാഗ്ദാനങ്ങൾ" : "God's Promises", value: localized.theologicalSignificance.godsPromises },
            { label: isMl ? "മനുഷ്യസ്വഭാവം" : "Human Nature", value: localized.theologicalSignificance.humanNature },
            { label: isMl ? "പാപവും അനുസരണവും" : "Sin & Obedience", value: localized.theologicalSignificance.sinAndObedience },
            { label: isMl ? "വിശ്വാസവും രക്ഷയും" : "Faith & Salvation", value: localized.theologicalSignificance.faithAndSalvation },
            { label: isMl ? "യേശുക്രിസ്തു" : "Jesus Christ", value: localized.theologicalSignificance.jesusChrist },
            { label: isMl ? "പരിശുദ്ധാത്മാവ്" : "The Holy Spirit", value: localized.theologicalSignificance.holySpirit },
            { label: isMl ? "ദൈവത്തിന്റെ രക്ഷാകര പദ്ധതി" : "God's Redemptive Plan", value: localized.theologicalSignificance.redemptivePlan },
            { label: isMl ? "പഴയ & പുതിയ നിയമ ബന്ധം" : "OT & NT Connection", value: localized.theologicalSignificance.oldAndNewTestaments },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 space-y-1.5"
            >
              <h3 className="text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                {item.label}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. IMPORTANT BIBLICAL CONNECTIONS (5 CORE QUESTIONS) */}
      <section id="sec-5q" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-[#9a743b] dark:text-[#d4b47b]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
              {isMl ? "വിഭാഗം 08" : "Section 08"}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {isMl
                ? "അഞ്ച് അടിസ്ഥാന വേദപഠന ചോദ്യങ്ങൾ"
                : "Important Biblical Connections (5 Core Questions)"}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {[
            {
              q: isMl ? "1. മൂലഭാഷയിൽ ഇതിന്റെ അർത്ഥമെന്താണ്?" : "1. What does this mean in the original language?",
              a: localized.importantConnections.originalLanguageSays,
            },
            {
              q: isMl ? "2. ആദ്യ ശ്രോതാക്കൾ ഇത് എങ്ങനെ മനസ്സിലാക്കി?" : "2. How did the original audience understand this?",
              a: localized.importantConnections.originalAudienceUnderstood,
            },
            {
              q: isMl ? "3. ഇത് പഴയനിയമത്തോട് എങ്ങനെ ബന്ധപ്പെട്ടിരിക്കുന്നു?" : "3. How does this connect with the Old Testament?",
              a: localized.importantConnections.connectsToOldTestament,
            },
            {
              q: isMl ? "4. യേശുക്രിസ്തുവിനെക്കുറിച്ച് ഇത് എന്താണ് വെളിപ്പെടുത്തുന്നത്?" : "4. What does this reveal about Jesus Christ?",
              a: localized.importantConnections.revealsAboutJesus,
            },
            {
              q: isMl ? "5. ഇന്ന് ഞാൻ ജീവിക്കുന്ന രീതി ഇത് എങ്ങനെ മാറ്റണം?" : "5. How should this change the way I live today?",
              a: localized.importantConnections.howShouldThisChangeMe,
            },
          ].map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 space-y-1.5"
            >
              <h3 className="text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                {item.q}
              </h3>
              <p className="text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 9. DIFFERENT INTERPRETATIONS */}
      <section id="sec-views" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Scale className="h-5 w-5 text-[#9a743b] dark:text-[#d4b47b]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
              {isMl ? "വിഭാഗം 09" : "Section 09"}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
              {isMl
                ? "വ്യത്യസ്ത ക്രിസ്തീയ വ്യാഖ്യാനങ്ങൾ"
                : "Different Christian Interpretations & Interpretive Care"}
            </h2>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {localized.differentInterpretations.map((view, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 sm:p-5 space-y-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {view.viewpointName}
                </h3>
                <EvidenceLabel evidenceClass={view.evidenceClass} locale={locale} />
              </div>
              <p className="text-[11px] font-medium text-[#6b6257] dark:text-[#a99f92]">
                {view.traditionOrSchool}
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
                {view.biblicalReasoning}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. PRACTICAL APPLICATION */}
      <section id="sec-apply" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "വിഭാഗം 10" : "Section 10"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {isMl
              ? "പ്രായോഗിക ജീവിത പാഠങ്ങളും ധ്യാനവും"
              : "Practical Application, Reflection & Prayer"}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
              {isMl ? "വ്യക്തിഗത ആത്മീയ പാഠങ്ങൾ" : "Personal Spiritual Lessons"}
            </h3>
            <p className="text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
              {localized.practicalApplication.personalSpiritualLessons}
            </p>
          </div>
          <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/65 dark:bg-[#26221d]/70 p-4 space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
              {isMl ? "ഇന്നത്തെ വിശ്വാസവും ക്രിസ്തീയ ജീവിതവും" : "Faith & Christian Living Today"}
            </h3>
            <p className="text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
              {localized.practicalApplication.faithAndChristianLiving}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3 text-xs sm:text-sm">
          <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1b1815] dark:text-[#f4efe6]">
              {isMl ? "പ്രായോഗിക നിർദ്ദേശങ്ങൾ" : "Practical Applications"}
            </h3>
            <ul className="space-y-1.5 list-disc pl-4 text-[#574f46] dark:text-[#c7bfb4]">
              {localized.practicalApplication.practicalApplications.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9a743b] dark:text-[#d4b47b]">
              {isMl ? "ധ്യാന ചോദ്യങ്ങൾ" : "Reflection Questions"}
            </h3>
            <ul className="space-y-1.5 list-disc pl-4 text-[#574f46] dark:text-[#c7bfb4]">
              {localized.practicalApplication.reflectionQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3a5a40] dark:text-[#a3c9a8]">
              {isMl ? "പ്രാർത്ഥനാ വിഷയങ്ങൾ" : "Prayer Points"}
            </h3>
            <ul className="space-y-1.5 list-disc pl-4 text-[#574f46] dark:text-[#c7bfb4]">
              {localized.practicalApplication.prayerPoints.map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-[#eae3d7]/75 dark:bg-[#26221d]/80 p-5 space-y-1.5">
          <p className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "ധ്യാനത്തിനുള്ള പ്രധാന വാക്യം" : "Key Verse for Meditation"} · {localized.practicalApplication.keyVerseForMeditationRef}
          </p>
          <p className={`${isMl ? "" : "font-serif-en"} text-base sm:text-lg text-[#1b1815] dark:text-[#f4efe6] leading-relaxed`}>
            “{localized.practicalApplication.keyVerseForMeditationText}”
          </p>
        </div>
      </section>

      {/* 11. SUMMARY & RELATED DISCOVERIES */}
      <section id="sec-summary" className="surface-panel rounded-[26px] sm:rounded-[28px] p-4 sm:p-7 space-y-5 shadow-sm">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9a743b] dark:text-[#d4b47b]">
            {isMl ? "വിഭാഗം 11" : "Section 11"}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1b1815] dark:text-[#f4efe6]">
            {isMl
              ? "സംഗ്രഹവും തിരുവെഴുത്തു പ്രമാണ നിരീക്ഷണവും"
              : "Summary & Biblical Integrity Distinction"}
          </h2>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-[#1b1815] dark:text-[#f4efe6] font-medium">
          {localized.summary.mainDiscovery}
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-600/25 bg-emerald-500/6 p-4 space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              {isMl ? "തിരുവെഴുത്ത് വ്യക്തമായി പഠിപ്പിക്കുന്നത്" : "What Scripture Clearly Teaches"}
            </h3>
            <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
              {localized.summary.clearlyTaughtByScripture}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-600/25 bg-amber-500/6 p-4 space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9a743b] dark:text-[#d4b47b]">
              {isMl ? "വ്യാഖ്യാനപരമോ ചർച്ചയ്ക്ക് വിഷയമോ ആയത്" : "Interpretive or Open to Debate"}
            </h3>
            <p className="text-xs sm:text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
              {localized.summary.interpretiveOrUncertain}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 text-xs sm:text-sm border-t border-[#1b1815]/10 dark:border-white/10 pt-4">
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
              {isMl ? "ഏറ്റവും പ്രധാന ബന്ധങ്ങൾ" : "Most Important Connections"}
            </h3>
            <ul className="space-y-1 list-disc pl-4 text-[#574f46] dark:text-[#c7bfb4]">
              {localized.summary.mostImportantConnections.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a99f92]">
              {isMl ? "പ്രധാന ആധാര വാക്യങ്ങൾ" : "Key Anchor References"}
            </h3>
            <p className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b]">
              {localized.summary.keyReferences.join(" · ")}
            </p>
          </div>
        </div>
      </section>

      {/* Related Studies Footer */}
      {relatedStudies.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6b6257] dark:text-[#a99f92]">
            {isMl ? "ബന്ധപ്പെട്ട മറ്റ് പഠനങ്ങൾ" : "Related Biblical Patterns & Connections"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedStudies.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectRelatedStudy(rel)}
                className="surface-panel rounded-[24px] p-5 text-left hover:border-[#9a743b] dark:hover:border-[#d4b47b] cursor-pointer transition-colors space-y-1.5"
              >
                <p className="font-mono-tabular text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                  {translateTestamentScope(rel.testamentScope, locale)} · {localizeBibleReference(rel.introduction.mainPassageRef, locale)}
                </p>
                <h3 className="font-display text-base font-bold text-[#1b1815] dark:text-[#f4efe6]">
                  {isMl ? rel.introduction.titleMl : rel.introduction.titleEn}
                </h3>
                <p className="text-xs text-[#6b6257] dark:text-[#a99f92] line-clamp-2">
                  {isMl
                    ? rel.introduction.shortIntroMl
                    : rel.introduction.shortIntroEn}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
