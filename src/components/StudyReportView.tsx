import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Locale, StudyResult } from "../types/bible";
import { UI_COPY } from "../data/i18n";
import { getSubtleEntrancePreset } from "../lib/entrance-motion";
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";

interface StudyReportViewProps {
  study: StudyResult;
  locale: Locale;
  isStreaming: boolean;
  saved: boolean;
  onSaveToLibrary: () => void;
}

const SECTION_NAV_ITEMS: Array<{ id: number; en: string; ml: string }> = [
  { id: 1, en: "1. Intro", ml: "1. ആമുഖം" },
  { id: 2, en: "2. Observe", ml: "2. നിരീക്ഷണം" },
  { id: 3, en: "3. Verse-by-Verse", ml: "3. വാക്യപഠനം" },
  { id: 4, en: "4. Heb/Grk", ml: "4. മൂലഭാഷ" },
  { id: 5, en: "5. History/Places", ml: "5. ചരിത്രം" },
  { id: 6, en: "6. Literary", ml: "6. സാഹിത്യം" },
  { id: 7, en: "7. Deeper Meaning", ml: "7. വ്യാഖ്യാനം" },
  { id: 8, en: "8. OT & NT", ml: "8. ഉടമ്പടി ബന്ധം" },
  { id: 9, en: "9. Christ", ml: "9. ക്രിസ്തു" },
  { id: 10, en: "10. Doctrine", ml: "10. ദൈവശാസ്ത്രം" },
  { id: 11, en: "11. Patterns", ml: "11. മാതൃകകൾ" },
  { id: 12, en: "12. Characters", ml: "12. വ്യക്തികൾ" },
  { id: 13, en: "13. Summary Table", ml: "13. ഏകീകൃത പട്ടിക" },
  { id: 14, en: "14. Visuals", ml: "14. ദൃശ്യപഠനം" },
  { id: 15, en: "15. Apply", ml: "15. പ്രയോഗം" },
  { id: 16, en: "16. Reflect", ml: "16. ആത്മപരിശോധന" },
  { id: 17, en: "17. Memory Verse", ml: "17. മനഃപാഠം" },
  { id: 18, en: "18. Summary", ml: "18. സംഗ്രഹം" },
  { id: 19, en: "19. Prayer", ml: "19. പ്രാർത്ഥന" },
  { id: 20, en: "20. Check", ml: "20. ചോദ്യോത്തരം" },
];

function SectionHeading({
  num,
  titleEn,
  titleMl,
  locale,
  accentClass = "text-[#8d672e] dark:text-[#dfb878]",
  badgeClass = "bg-[#5948ca] text-[#f6f7fc] dark:bg-[#b7b0ff] dark:text-[#19223c]",
  dividerClass = "border-[#5948ca]/20 dark:border-[#b7b0ff]/22",
}: {
  num: number;
  titleEn: string;
  titleMl: string;
  locale: Locale;
  accentClass?: string;
  badgeClass?: string;
  dividerClass?: string;
}) {
  return (
    <div className={`flex items-center gap-2.5 border-b pb-2.5 ${dividerClass}`}>
      <span
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono-tabular text-xs font-bold ${badgeClass}`}
      >
        {num}
      </span>
      <h3 className={`font-display text-xl sm:text-2xl font-bold ${accentClass}`}>
        {locale === "ml" ? titleMl : titleEn}
      </h3>
    </div>
  );
}

function SectionSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 animate-pulse py-1">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-5 rounded-lg bg-[#5948ca]/10 dark:bg-[#b7b0ff]/12"
          style={{ width: i === rows - 1 ? "72%" : "100%" }}
        />
      ))}
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="rounded-xl border border-[#19223c]/8 dark:border-white/10 bg-[#f6f7fc]/75 dark:bg-[#141c31]/70 p-3 space-y-1">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8d672e] dark:text-[#b7b0ff]">
        {label}
      </p>
      <p className="text-sm text-[#3d362f] dark:text-[#d9d1c5] leading-relaxed">{value}</p>
    </div>
  );
}

export function StudyReportView({
  study,
  locale,
  isStreaming,
  saved,
  onSaveToLibrary,
}: StudyReportViewProps) {
  const copy = UI_COPY[locale].study;
  const reducedMotion = useReducedMotion();

  // Interactive Section 20 Knowledge Check state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [revealAllQuiz, setRevealAllQuiz] = useState(false);

  useEffect(() => {
    setSelectedAnswers({});
    setRevealAllQuiz(false);
  }, [study.passageOrTopic, study.title]);

  const intro = study.introduction ?? {
    mainTheme: "",
    centralMessage: "",
    passagePurpose: "",
    keyVerse: "",
    briefSummary: "",
    bibleWideImportance: "",
    majorDivisions: [],
  };
  const obs = study.observation ?? {
    who: "",
    what: "",
    when: "",
    where: "",
    why: "",
    how: "",
    mainCharacters: "",
    importantEvents: "",
    repeatedWordsAndIdeas: "",
    contrastsAndComparisons: "",
    causeAndEffect: "",
    passageChanges: "",
    explicitVsNotSaid: "",
    keyWords: [],
    commandsPromisesWarnings: [],
  };
  const verseByVerse = Array.isArray(study.verseByVerse) ? study.verseByVerse : [];
  const origStudy = Array.isArray(study.originalLanguageStudy) ? study.originalLanguageStudy : [];
  const gramNotes = study.grammarAndTranslationNotes ?? {
    rootsAndForms: "",
    verbTensesAndGrammar: "",
    idiomsAndFigures: "",
    translationDifferences: "",
  };
  const hist = study.historicalCulturalBackground ?? {
    periodAndPolitics: "",
    authorAndAudience: "",
    religiousPractices: "",
    customsAndDailyLife: "",
    socialStructure: "",
    historicalEvents: "",
    unfamiliarPractices: "",
    originalAudienceUnderstanding: "",
    epistemicNote: "",
  };
  const places = Array.isArray(study.placesAndGeography) ? study.placesAndGeography : [];
  const lit = study.literaryContext ?? {
    precedingAndFollowing: "",
    chapterAndBookPurpose: "",
    fitsInChapterAndBook: "",
    literaryGenreAndStructure: "",
    literaryDevices: "",
    authorCentralArgument: "",
    originalAudienceUnderstanding: "",
  };
  const lens = study.fiveQuestionLens ?? {
    originalLanguageSays: "",
    originalAudienceUnderstood: "",
    oldTestamentConnection: "",
    revealsAboutJesus: "",
    howShouldThisChangeMe: "",
  };
  const interp = study.interpretation ?? {
    authorIntendedMeaning: "",
    spiritualAndTheologicalMeaning: "",
    teachesAboutGod: "",
    revealsAboutHumanitySinFaith: "",
    commonMisunderstandings: "",
    difficultExpressions: [],
    majorInterpretations: [],
  };
  const testConn = study.testamentConnections ?? {
    otBackground: "",
    ntFulfillmentOrDevelopment: "",
    propheciesAndFulfillments: "",
    covenantConnections: "",
    similarEventsPeopleTeachings: "",
    repeatedBibleThemes: "",
    quotationsAndAllusions: "",
  };
  const crossRefs = Array.isArray(study.crossReferences) ? study.crossReferences : [];
  const christ = study.christCentredStudy ?? {
    identityCharacterMission: "",
    directReferences: "",
    propheciesConcerningChrist: "",
    typesAndForeshadowings: "",
    gospelAndMinistryConnection: "",
  };
  const theology = Array.isArray(study.theologicalInsights) ? study.theologicalInsights : [];
  const patterns = Array.isArray(study.patternsAndSymbols) ? study.patternsAndSymbols : [];
  const characters = Array.isArray(study.characterStudies) ? study.characterStudies : [];
  const consolidated = Array.isArray(study.consolidatedTable) ? study.consolidatedTable : [];
  const visual = study.visualExploration ?? {
    geographicComparison: "",
    timelineSequence: "",
    relationshipOrFamilyFlow: "",
    culturalOrArchitecturalVisual: "",
    measurementsComparison: "",
    uncertainDetailsNote: "",
  };
  const prac = study.practicalApplication ?? {
    personal: "",
    familyAndChurch: "",
    whatToBelieve: "",
    whatToStopDoing: "",
    whatToStartDoing: "",
    whatToChange: "",
    attitudeToDevelop: "",
    relationshipWithGod: "",
    workAndSociety: "",
    warningToHeed: "",
    promiseToHold: "",
    examinationQuestions: [],
    practicalSteps: [],
    suggestedPrayer: "",
  };
  const reflections = Array.isArray(study.reflectionQuestions) ? study.reflectionQuestions : [];
  const med = study.meditationAndMemorization ?? {
    keyVerseRef: "",
    keyVerseText: "",
    malayalamExplanation: "",
    importance: "",
    keyWordsToRemember: "",
    meditationGuide: "",
    memorizationMethod: "",
    revisionSchedule: "",
  };
  const summary = study.finalSummary ?? {
    mainMessage: "",
    importantLessons: [],
    keyTheologicalTruths: "",
    originalLanguageDiscoveries: "",
    meaningfulCrossReferences: "",
    practicalActions: [],
    oneCentralTruth: "",
  };
  const quizItems = Array.isArray(study.knowledgeCheck) ? study.knowledgeCheck : [];
  const references = Array.isArray(study.references) ? study.references : [];

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = quizItems.reduce((acc, q, idx) => {
    return selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc;
  }, 0);

  function jumpToSection(num: number) {
    const el = document.getElementById(`study-sec-${num}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={`surface-panel rounded-[22px] sm:rounded-[26px] p-4 sm:p-7 space-y-6 shadow-sm ${
        study.studyLanguage === "ml" ? "scripture-ml" : ""
      }`}
    >
      {/* Report Header */}
      <header className="rounded-[22px] border border-[#5948ca]/18 dark:border-[#b7b0ff]/20 bg-gradient-to-r from-[#f6efe2] via-[#f6f7fc] to-[#eef4f0] dark:from-[#241e17] dark:via-[#141c31] dark:to-[#17211b] p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.18em] text-[#5948ca] dark:text-[#b7b0ff]">
              {study.passageOrTopic} · {study.translationUsed} · {study.studyLanguage.toUpperCase()} + ML
            </p>
            {isStreaming && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5948ca]/12 dark:bg-[#b7b0ff]/16 px-2.5 py-0.5 text-[11px] font-medium text-[#7c5d2f] dark:text-[#d8d5ff]">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                <span>
                  {locale === "ml"
                    ? "ബാക്കി ഭാഗങ്ങൾ തയ്യാറാകുന്നു..."
                    : "Streaming remaining sections..."}
                </span>
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#19223c] dark:text-[#eef2ff] text-balance">
            {study.title}
          </h2>
        </div>

        <div className="no-print flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
          <button
            type="button"
            onClick={onSaveToLibrary}
            disabled={saved || isStreaming}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#19223c]/15 dark:border-white/15 bg-[#f6f7fc] dark:bg-[#26221d] px-4 py-2 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors whitespace-nowrap"
          >
            {saved ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BookmarkPlus className="h-3.5 w-3.5" />
            )}
            <span>{saved ? copy.saved : copy.saveStudy}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#19223c] to-[#2e3a48] dark:from-[#d8d5ff] dark:to-[#b7b0ff] px-4 py-2 text-xs font-semibold text-[#eef2ff] dark:text-[#19223c] hover:opacity-92 cursor-pointer transition-opacity whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>{copy.exportPdf}</span>
          </button>
        </div>
      </header>

      {/* Jump-to-Section Quick Index (20 Sections) */}
      <select className="mentor-index no-print" aria-label={locale === "ml" ? "വിഭാഗം തിരഞ്ഞെടുക്കുക" : "Jump to section"}
        value="" onChange={event => jumpToSection(Number(event.target.value))}>
        <option disabled value="">{locale === "ml" ? "വിഭാഗം തിരഞ്ഞെടുക്കുക" : "Jump to section"}</option>
        {SECTION_NAV_ITEMS.map(item => <option key={item.id} value={item.id}>{locale === "ml" ? item.ml : item.en}</option>)}
      </select>
      <nav
        aria-label="Study sections index"
        className="no-print flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 border-b border-[#19223c]/10 dark:border-white/10"
      >
        {SECTION_NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => jumpToSection(item.id)}
            className="shrink-0 rounded-full border border-[#5948ca]/20 dark:border-[#b7b0ff]/20 bg-[#faf4e8]/70 dark:bg-[#241f18] px-2.5 py-1 text-[11px] font-medium text-[#6f5226] dark:text-[#dfd2bc] hover:border-[#5948ca] hover:bg-[#f2e7d2] dark:hover:bg-[#31291e] cursor-pointer transition-colors whitespace-nowrap"
          >
            {locale === "ml" ? item.ml : item.en}
          </button>
        ))}
      </nav>

      {/* 1. INTRODUCTION AND OVERVIEW */}
      <section id="study-sec-1" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={1}
          titleEn="Introduction and Overview"
          titleMl="1. ആമുഖവും സംഗ്രഹവും"
          locale={locale}
        />
        {isStreaming && !intro.mainTheme ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label={locale === "ml" ? "പ്രധാന വിഷയം" : "Main Theme"} value={intro.mainTheme} />
              <InfoBlock label={locale === "ml" ? "കേന്ദ്ര സന്ദേശം" : "Central Message"} value={intro.centralMessage} />
              <InfoBlock label={locale === "ml" ? "ഉദ്ദേശ്യം" : "Purpose of Passage"} value={intro.passagePurpose} />
            </div>
            {intro.keyVerse && (
              <div className="rounded-xl border border-[#5948ca]/25 dark:border-[#b7b0ff]/25 bg-[#faf4e8] dark:bg-[#262017] p-3.5 text-sm">
                <span className="font-semibold text-[#8a632b] dark:text-[#e2c287]">
                  {locale === "ml" ? "പ്രധാന വാക്യം: " : "Key Verse: "}
                </span>
                <span className="text-[#19223c] dark:text-[#eef2ff]">{intro.keyVerse}</span>
              </div>
            )}
            <div className="grid gap-3 md:grid-cols-2">
              <InfoBlock label={locale === "ml" ? "ഹ്രസ്വ സംഗ്രഹം" : "Brief Summary"} value={intro.briefSummary} />
              <InfoBlock
                label={locale === "ml" ? "ബൈബിളിലെ പ്രാധാന്യം" : "Importance in the Whole Bible"}
                value={intro.bibleWideImportance}
              />
            </div>
            {intro.majorDivisions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8d672e] dark:text-[#b7b0ff]">
                  {locale === "ml" ? "പ്രധാന വിഭാഗങ്ങൾ" : "Major Divisions"}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {intro.majorDivisions.map((d, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-[#5948ca]/16 dark:border-[#b7b0ff]/18 bg-[#faf4e8]/65 dark:bg-[#221d16] p-3 text-xs space-y-1"
                    >
                      <p className="font-mono-tabular font-semibold text-[#8d672e] dark:text-[#b7b0ff]">
                        {d.verseRange}
                      </p>
                      <p className="font-semibold text-sm text-[#19223c] dark:text-[#eef2ff]">
                        {d.divisionTitle}
                      </p>
                      <p className="text-[#56647e] dark:text-[#ccd4ec] leading-relaxed">{d.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. BIBLICAL OBSERVATION */}
      <section id="study-sec-2" className="scroll-mt-4 space-y-4">
        <SectionHeading
          num={2}
          titleEn="Biblical Observation"
          titleMl="2. ബൈബിൾ നിരീക്ഷണം"
          locale={locale}
        />
        {isStreaming && !obs.who ? (
          <SectionSkeleton rows={4} />
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-[#5948ca]/20 dark:border-[#b7b0ff]/22">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f4ecdd] dark:bg-[#292218] text-xs uppercase tracking-wider text-[#7d5a27] dark:text-[#dfb878]">
                  <tr>
                    <th className="p-3 w-28">{locale === "ml" ? "ചോദ്യം" : "Question"}</th>
                    <th className="p-3">{locale === "ml" ? "വിശദാംശങ്ങൾ" : "Details"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5948ca]/12 dark:divide-white/10">
                  {[
                    { q: "Who?", v: obs.who },
                    { q: "What?", v: obs.what },
                    { q: "When?", v: obs.when },
                    { q: "Where?", v: obs.where },
                    { q: "Why?", v: obs.why },
                    { q: "How?", v: obs.how },
                  ].map((row) => (
                    <tr key={row.q}>
                      <td className="p-3 font-semibold text-[#8d672e] dark:text-[#e2c287] align-top">
                        {row.q}
                      </td>
                      <td className="p-3 text-[#2f2923] dark:text-[#e6dfd4] leading-relaxed">
                        {row.v}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label="Main Characters & Roles" value={obs.mainCharacters} />
              <InfoBlock label="Important Events & Actions" value={obs.importantEvents} />
              <InfoBlock label="Repeated Words & Ideas" value={obs.repeatedWordsAndIdeas} />
              <InfoBlock label="Contrasts & Comparisons" value={obs.contrastsAndComparisons} />
              <InfoBlock label="Cause & Effect" value={obs.causeAndEffect} />
              <InfoBlock label="Shifts & Changes in Passage" value={obs.passageChanges} />
            </div>

            {obs.explicitVsNotSaid && (
              <InfoBlock
                label="What the Passage Explicitly Says vs. Does Not Say"
                value={obs.explicitVsNotSaid}
              />
            )}

            {obs.commandsPromisesWarnings.length > 0 && (
              <div className="rounded-xl border border-[#5948ca]/18 dark:border-[#b7b0ff]/18 bg-[#faf4e8]/60 dark:bg-[#231e17] p-3.5 space-y-1.5 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8d672e] dark:text-[#b7b0ff]">
                  Commands, Promises, Warnings &amp; Questions
                </p>
                <ul className="list-disc pl-5 space-y-1 text-[#3d362f] dark:text-[#d9d1c5]">
                  {obs.commandsPromisesWarnings.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. VERSE-BY-VERSE EXPLANATION (ENGLISH + MALAYALAM) */}
      <section id="study-sec-3" className="scroll-mt-4 space-y-4">
        <SectionHeading
          num={3}
          titleEn="Verse-by-Verse Explanation (English & Malayalam)"
          titleMl="3. വാക്യാധിഷ്ഠിത വിശദീകരണം (ഇംഗ്ലീഷ് & മലയാളം)"
          locale={locale}
          accentClass="text-[#244c6e] dark:text-[#86b3db]"
          badgeClass="bg-[#295173] text-[#f6f7fc] dark:bg-[#85b2d9] dark:text-[#12161c]"
          dividerClass="border-[#295173]/20 dark:border-[#85b2d9]/22"
        />
        {isStreaming && verseByVerse.length === 0 ? (
          <SectionSkeleton rows={4} />
        ) : (
          <div className="space-y-4">
            {verseByVerse.map((v, i) => (
              <div
                key={`${v.verseRef}-${i}`}
                className="rounded-2xl border border-[#295173]/18 dark:border-[#85b2d9]/20 bg-gradient-to-br from-[#f4f8fb] to-[#f6f7fc] dark:from-[#161f28] dark:to-[#1a1815] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#295173]/12 dark:border-white/10 pb-2">
                  <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#244c6e] dark:text-[#8ebae0]">
                    {v.verseRef}
                  </span>
                </div>
                {v.bibleText && (
                  <blockquote className="rounded-xl border-l-4 border-[#5948ca] dark:border-[#b7b0ff] bg-[#faf4e8]/90 dark:bg-[#252017] px-3.5 py-2.5 font-serif-en text-base italic text-[#19223c] dark:text-[#eef2ff]">
                    “{v.bibleText}”
                  </blockquote>
                )}
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-[#295173]/14 dark:border-white/10 bg-white/80 dark:bg-[#141a22] p-3 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#244c6e] dark:text-[#86b3db]">
                      Simple Meaning (English)
                    </p>
                    <p className="text-sm text-[#2d261f] dark:text-[#e6dfd4] leading-relaxed">
                      {v.simpleMeaningEn}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#2e5a44]/18 dark:border-[#7ec49f]/20 bg-[#eff7f3]/80 dark:bg-[#14211a] p-3 space-y-1 scripture-ml">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#23543d] dark:text-[#84cca4]">
                      Malayalam Explanation (മലയാളം വിശദീകരണം)
                    </p>
                    <p className="text-sm text-[#1f2922] dark:text-[#e1ebe4] leading-relaxed">
                      {v.malayalamExplanation}
                    </p>
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 text-xs sm:text-sm text-[#4a433b] dark:text-[#ccc4b8]">
                  <InfoBlock label="Context" value={v.context} />
                  <InfoBlock label="Detailed Interpretation" value={v.detailedInterpretation} />
                  <InfoBlock label="Important Words" value={v.importantWords} />
                  <InfoBlock label="Cross-References" value={v.crossReferences} />
                  <InfoBlock label="Practical Lesson" value={v.practicalLesson} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. ORIGINAL LANGUAGE STUDY – HEBREW AND GREEK */}
      <section id="study-sec-4" className="scroll-mt-4 space-y-4">
        <SectionHeading
          num={4}
          titleEn="Original Language Study – Hebrew and Greek"
          titleMl="4. മൂലഭാഷാ പഠനം – ഹീബ്രു & ഗ്രീക്ക്"
          locale={locale}
        />
        {isStreaming && origStudy.length === 0 && !gramNotes.rootsAndForms ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-4">
            {origStudy.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-[#5948ca]/20 dark:border-[#b7b0ff]/22">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#f4ecdd] dark:bg-[#292218] text-[11px] uppercase tracking-wider text-[#7d5a27] dark:text-[#dfb878]">
                    <tr>
                      <th className="p-3">Original Word</th>
                      <th className="p-3">Transliteration</th>
                      <th className="p-3">Strong&apos;s</th>
                      <th className="p-3">Basic Meaning</th>
                      <th className="p-3">Contextual Meaning</th>
                      <th className="p-3">Related Usage</th>
                      <th className="p-3">Significance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#5948ca]/12 dark:divide-white/10">
                    {origStudy.map((w, i) => (
                      <tr key={i}>
                        <td className="p-3 font-semibold text-[#19223c] dark:text-[#eef2ff]">
                          {w.originalWord}
                        </td>
                        <td className="p-3 italic text-[#56647e] dark:text-[#d0c8bc]">
                          {w.transliteration}
                        </td>
                        <td className="p-3 font-mono-tabular text-[#8d672e] dark:text-[#e2c287]">
                          {w.strongsId}
                        </td>
                        <td className="p-3 text-[#4a433b] dark:text-[#d0c8bc]">{w.basicMeaning}</td>
                        <td className="p-3 text-[#4a433b] dark:text-[#d0c8bc]">{w.contextualMeaning}</td>
                        <td className="p-3 text-[#56647e] dark:text-[#ccd4ec]">{w.relatedUsage}</td>
                        <td className="p-3 text-[#2f2923] dark:text-[#e8e1d6]">{w.significance}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoBlock label="Hebrew Roots & Greek Word Forms" value={gramNotes.rootsAndForms} />
              <InfoBlock label="Verb Tenses, Voice, Mood & Grammar" value={gramNotes.verbTensesAndGrammar} />
              <InfoBlock label="Idioms & Figures of Speech" value={gramNotes.idiomsAndFigures} />
              <InfoBlock
                label="English / Malayalam Translation Variations"
                value={gramNotes.translationDifferences}
              />
            </div>
          </div>
        )}
      </section>

      {/* 5. HISTORICAL AND CULTURAL BACKGROUND + PLACES & GEOGRAPHY */}
      <section
        id="study-sec-5"
        className="scroll-mt-4 rounded-2xl border border-[#9a4a31]/18 dark:border-[#e08d72]/20 bg-gradient-to-br from-[#faf2ef] to-[#f4e6e0] dark:from-[#271b18] dark:to-[#201714] p-4 sm:p-6 space-y-4"
      >
        <SectionHeading
          num={5}
          titleEn="Historical and Cultural Background & Places"
          titleMl="5. ചരിത്ര-സാംസ്കാരിക പശ്ചാത്തലവും സ്ഥലങ്ങളും"
          locale={locale}
          accentClass="text-[#94422a] dark:text-[#e3967c]"
          badgeClass="bg-[#9a4a31] text-[#f6f7fc] dark:bg-[#e08d72] dark:text-[#19223c]"
          dividerClass="border-[#9a4a31]/20 dark:border-[#e08d72]/22"
        />
        {isStreaming && !hist.periodAndPolitics ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label="Historical Period & Politics" value={hist.periodAndPolitics} />
              <InfoBlock label="Author & Original Audience" value={hist.authorAndAudience} />
              <InfoBlock label="Religious Practices & Beliefs" value={hist.religiousPractices} />
              <InfoBlock label="Customs & Daily Life" value={hist.customsAndDailyLife} />
              <InfoBlock label="Social Structure & Occupations" value={hist.socialStructure} />
              <InfoBlock label="Relevant Historical Events" value={hist.historicalEvents} />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <InfoBlock label="Unfamiliar Cultural Practices" value={hist.unfamiliarPractices} />
              <InfoBlock label="Original Audience Understanding" value={hist.originalAudienceUnderstanding} />
            </div>
            {places.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#94422a] dark:text-[#e3967c]">
                  Places and Geography
                </p>
                <div className="overflow-x-auto rounded-2xl border border-[#9a4a31]/20 dark:border-[#e08d72]/22 bg-white/80 dark:bg-[#191311]">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#f4e6e0] dark:bg-[#2d1e1a] text-[11px] uppercase tracking-wider text-[#94422a] dark:text-[#e3967c]">
                      <tr>
                        <th className="p-3">Biblical Name</th>
                        <th className="p-3">Ancient Name</th>
                        <th className="p-3">Modern Name</th>
                        <th className="p-3">Region / Country</th>
                        <th className="p-3">Historical Significance</th>
                        <th className="p-3">Role in Passage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#9a4a31]/12 dark:divide-white/10">
                      {places.map((p, i) => (
                        <tr key={i}>
                          <td className="p-3 font-semibold text-[#19223c] dark:text-[#eef2ff]">
                            {p.biblicalName}
                          </td>
                          <td className="p-3">{p.ancientName}</td>
                          <td className="p-3">{p.modernName}</td>
                          <td className="p-3">{p.presentCountryOrRegion}</td>
                          <td className="p-3">{p.historicalSignificance}</td>
                          <td className="p-3">{p.roleInPassage}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {hist.epistemicNote && (
              <p className="text-xs text-[#6b6257] dark:text-[#b8aba0]">
                Epistemic Note: {hist.epistemicNote}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 6. LITERARY CONTEXT AND BIBLICAL STRUCTURE */}
      <section
        id="study-sec-6"
        className="scroll-mt-4 rounded-2xl border border-[#295173]/18 dark:border-[#85b2d9]/20 bg-gradient-to-br from-[#f1f6fa] to-[#e5eef6] dark:from-[#16202a] dark:to-[#131b23] p-4 sm:p-6 space-y-3.5"
      >
        <SectionHeading
          num={6}
          titleEn="Literary Context and Biblical Structure"
          titleMl="6. സാഹിത്യ പശ്ചാത്തലവും ഘടനയും"
          locale={locale}
          accentClass="text-[#244c6e] dark:text-[#86b3db]"
          badgeClass="bg-[#295173] text-[#f6f7fc] dark:bg-[#85b2d9] dark:text-[#12161c]"
          dividerClass="border-[#295173]/20 dark:border-[#85b2d9]/22"
        />
        {isStreaming && !lit.chapterAndBookPurpose ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <InfoBlock label="Book Purpose & Structure" value={lit.chapterAndBookPurpose} />
            <InfoBlock label="Before & After Passage" value={lit.precedingAndFollowing} />
            <InfoBlock label="Fit in Chapter & Book" value={lit.fitsInChapterAndBook} />
            <InfoBlock label="Literary Genre" value={lit.literaryGenreAndStructure} />
            <InfoBlock label="Literary Devices" value={lit.literaryDevices} />
            <InfoBlock label="Author's Central Argument" value={lit.authorCentralArgument} />
            <InfoBlock label="Original Audience Understanding" value={lit.originalAudienceUnderstanding} />
          </div>
        )}
      </section>

      {/* 7. INTERPRETATION – DEEPER BIBLICAL MEANING (5 CORE QUESTIONS + DEPTH) */}
      <section id="study-sec-7" className="scroll-mt-4 space-y-4">
        <SectionHeading
          num={7}
          titleEn="Interpretation – Deeper Biblical Meaning"
          titleMl="7. ആഴമേറിയ ബൈബിൾ വ്യാഖ്യാനം"
          locale={locale}
          accentClass="text-[#3a4569] dark:text-[#9eb0e0]"
          badgeClass="bg-[#3f4b6e] text-[#f6f7fc] dark:bg-[#9eb0e0] dark:text-[#12151f]"
          dividerClass="border-[#3f4b6e]/20 dark:border-[#9eb0e0]/22"
        />
        {isStreaming && !lens.originalLanguageSays && !interp.authorIntendedMeaning ? (
          <SectionSkeleton rows={4} />
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#295173]/20 dark:border-[#85b2d9]/22 bg-gradient-to-br from-[#eef4f9] via-[#f6f3ec] to-[#f4ecdd] dark:from-[#16202b] dark:via-[#1c1b18] dark:to-[#241e17] p-4 sm:p-5 space-y-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#224869] dark:text-[#90bce2]">
                {copy.lensTitle}
              </p>
              <ol className="space-y-2.5 text-[#56647e] dark:text-[#d0c8bc]">
                {[
                  { label: "1. What does the original language say?", text: lens.originalLanguageSays },
                  { label: "2. What did the original audience understand?", text: lens.originalAudienceUnderstood },
                  { label: "3. How does this connect to the Old Testament?", text: lens.oldTestamentConnection },
                  { label: "4. What does this reveal about Jesus?", text: lens.revealsAboutJesus },
                  { label: "5. How should this change me?", text: lens.howShouldThisChangeMe },
                ].map((item, idx) => {
                  const badgeMotion = getSubtleEntrancePreset(reducedMotion, {
                    kind: "badge",
                    index: idx,
                  });
                  return (
                    <li key={item.label} className="flex items-start gap-3">
                      <motion.span
                        initial={badgeMotion.initial}
                        animate={badgeMotion.animate}
                        transition={badgeMotion.transition}
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#295173] dark:bg-[#85b2d9] font-mono-tabular text-[11px] font-bold text-[#f6f7fc] dark:text-[#12161c]"
                      >
                        {idx + 1}
                      </motion.span>
                      <div>
                        <strong className="text-[#19223c] dark:text-[#eef2ff]">{item.label}</strong>{" "}
                        {item.text}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <InfoBlock label="Author's Intended Meaning" value={interp.authorIntendedMeaning} />
              <InfoBlock label="Spiritual & Theological Meaning" value={interp.spiritualAndTheologicalMeaning} />
              <InfoBlock label="What This Teaches About God" value={interp.teachesAboutGod} />
              <InfoBlock
                label="What This Reveals About Humanity, Sin & Faith"
                value={interp.revealsAboutHumanitySinFaith}
              />
            </div>

            {interp.commonMisunderstandings && (
              <InfoBlock
                label="Common Misunderstandings & Misinterpretations"
                value={interp.commonMisunderstandings}
              />
            )}

            {interp.difficultExpressions.length > 0 && (
              <div className="rounded-xl border border-[#3f4b6e]/16 dark:border-[#9eb0e0]/18 bg-[#f3f4f9]/70 dark:bg-[#181c28] p-3.5 text-sm space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#3a4569] dark:text-[#9eb0e0]">
                  Difficult Questions Raised by the Passage
                </p>
                <ul className="list-disc pl-5 space-y-1 text-[#3d362f] dark:text-[#d9d1c5]">
                  {interp.difficultExpressions.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
            )}

            {interp.majorInterpretations.length > 0 && (
              <div className="grid gap-3 md:grid-cols-2">
                {interp.majorInterpretations.map((mi, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#3f4b6e]/16 dark:border-[#9eb0e0]/18 bg-gradient-to-br from-[#f3f4f9] to-[#e9ecf5] dark:from-[#191d29] dark:to-[#151822] p-4 space-y-1.5 text-sm"
                  >
                    <p className="text-xs font-semibold text-[#3a4569] dark:text-[#9eb0e0]">
                      {mi.epistemicStatus}
                    </p>
                    <h4 className="font-semibold text-[#19223c] dark:text-[#eef2ff]">
                      {mi.viewpointName}
                    </h4>
                    <p className="text-[#4a433b] dark:text-[#d0c8bc]">{mi.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 8. OLD AND NEW TESTAMENT CONNECTIONS */}
      <section id="study-sec-8" className="scroll-mt-4 space-y-4">
        <SectionHeading
          num={8}
          titleEn="Old and New Testament Connections"
          titleMl="8. പഴയ-പുതിയ നിയമ ബന്ധങ്ങൾ"
          locale={locale}
          accentClass="text-[#2f5237] dark:text-[#91c399]"
          badgeClass="bg-[#3a5a40] text-[#f6f7fc] dark:bg-[#8fbe96] dark:text-[#121914]"
          dividerClass="border-[#3a5a40]/20 dark:border-[#8fbe96]/22"
        />
        {isStreaming && !testConn.otBackground && crossRefs.length === 0 ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label="Old Testament Background" value={testConn.otBackground} />
              <InfoBlock label="NT Fulfillment / Development" value={testConn.ntFulfillmentOrDevelopment} />
              <InfoBlock label="Prophecies & Fulfillments" value={testConn.propheciesAndFulfillments} />
              <InfoBlock label="Covenant Connections" value={testConn.covenantConnections} />
              <InfoBlock label="Similar Events, People & Teachings" value={testConn.similarEventsPeopleTeachings} />
              <InfoBlock label="Repeated Biblical Themes" value={testConn.repeatedBibleThemes} />
              <InfoBlock label="Quotations & Allusions" value={testConn.quotationsAndAllusions} />
            </div>

            {crossRefs.length > 0 && (
              <ul className="grid gap-3 sm:grid-cols-2 text-sm text-[#56647e] dark:text-[#d0c8bc]">
                {crossRefs.map((xr, i) => {
                  const cardMotion = getSubtleEntrancePreset(reducedMotion, {
                    kind: "card",
                    index: i,
                  });
                  const badgeMotion = getSubtleEntrancePreset(reducedMotion, {
                    kind: "badge",
                    index: i,
                    baseDelay: 0.03,
                  });
                  return (
                    <motion.li
                      key={`${study.passageOrTopic}-xr-${i}`}
                      initial={cardMotion.initial}
                      animate={cardMotion.animate}
                      transition={cardMotion.transition}
                      className="rounded-2xl border border-[#3a5a40]/16 dark:border-[#8fbe96]/18 bg-[#f2f7f3]/80 dark:bg-[#162119]/75 p-4 space-y-1"
                    >
                      <motion.span
                        initial={badgeMotion.initial}
                        animate={badgeMotion.animate}
                        transition={badgeMotion.transition}
                        className="inline-block origin-left font-mono-tabular font-semibold text-[#2f5237] dark:text-[#91c399]"
                      >
                        {xr.reference}
                      </motion.span>
                      <span className="text-xs text-[#6b6257] dark:text-[#b0bed8]">
                        {" "}· {xr.category} · {xr.connectionStatus}
                      </span>
                      <p className="mt-1">{xr.explanation}</p>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* 9. JESUS CHRIST – CHRIST-CENTRED STUDY */}
      <section
        id="study-sec-9"
        className="scroll-mt-4 rounded-2xl border border-[#5948ca]/22 dark:border-[#b7b0ff]/25 bg-gradient-to-br from-[#faf5eb] via-[#f6edd9] to-[#f1e5ca] dark:from-[#261f15] dark:via-[#211b13] dark:to-[#1b1610] p-4 sm:p-6 space-y-3.5"
      >
        <SectionHeading
          num={9}
          titleEn="Jesus Christ – Christ-Centred Study"
          titleMl="9. യേശുക്രിസ്തു – ക്രിസ്തു കേന്ദ്രീകൃത പഠനം"
          locale={locale}
        />
        {isStreaming && !christ.identityCharacterMission ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <InfoBlock
              label="Identity, Character & Mission"
              value={christ.identityCharacterMission}
            />
            <InfoBlock label="Direct References to Jesus" value={christ.directReferences} />
            <InfoBlock label="Prophecies Concerning Christ" value={christ.propheciesConcerningChrist} />
            <InfoBlock label="Types & Foreshadowings" value={christ.typesAndForeshadowings} />
            <InfoBlock
              label="Gospel, Ministry, Death & Resurrection Connection"
              value={christ.gospelAndMinistryConnection}
            />
          </div>
        )}
      </section>

      {/* 10. THEOLOGICAL AND DOCTRINAL STUDY */}
      <section
        id="study-sec-10"
        className="scroll-mt-4 rounded-2xl border border-[#7a352e]/18 dark:border-[#dc8f86]/20 bg-gradient-to-br from-[#faf2f1] to-[#f4e5e3] dark:from-[#261817] dark:to-[#1e1413] p-4 sm:p-6 space-y-3.5"
      >
        <SectionHeading
          num={10}
          titleEn="Theological and Doctrinal Study"
          titleMl="10. ദൈവശാസ്ത്രവും ഉപദേശപഠനവും"
          locale={locale}
          accentClass="text-[#7a352e] dark:text-[#e0938b]"
          badgeClass="bg-[#7a352e] text-[#f6f7fc] dark:bg-[#dc8f86] dark:text-[#1c1211]"
          dividerClass="border-[#7a352e]/20 dark:border-[#dc8f86]/22"
        />
        {isStreaming && theology.length === 0 ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 text-sm">
            {theology.map((t, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#7a352e]/15 dark:border-white/10 bg-white/75 dark:bg-[#1b1211]/80 p-3.5 space-y-1.5"
              >
                <p className="font-semibold text-[#7a352e] dark:text-[#e0938b]">{t.doctrine}</p>
                <p className="text-[#3d362f] dark:text-[#dfd7cb]">{t.insight}</p>
                {t.scriptureSupport && (
                  <p className="text-xs text-[#6b6257] dark:text-[#b8aba0]">
                    <strong>Scripture:</strong> {t.scriptureSupport}
                  </p>
                )}
                {t.directTeachingVsInferred && (
                  <p className="text-xs text-[#6b6257] dark:text-[#b8aba0]">
                    <strong>Scope:</strong> {t.directTeachingVsInferred}
                  </p>
                )}
                {t.attributedHistoricalVoice && (
                  <p className="text-xs text-[#6b6257] dark:text-[#b0bed8]">
                    Historical tradition: {t.attributedHistoricalVoice}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 11. BIBLICAL PATTERNS, SYMBOLS AND CONNECTIONS */}
      <section id="study-sec-11" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={11}
          titleEn="Biblical Patterns, Symbols and Connections"
          titleMl="11. ബൈബിൾ മാതൃകകളും പ്രതീകങ്ങളും"
          locale={locale}
        />
        {isStreaming && patterns.length === 0 ? (
          <SectionSkeleton rows={2} />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 text-sm">
            {patterns.map((ps, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#5948ca]/16 dark:border-[#b7b0ff]/18 bg-[#faf4e8]/70 dark:bg-[#231e17] p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#19223c] dark:text-[#eef2ff]">
                    {ps.patternOrSymbol}
                  </span>
                  <span className="text-[11px] font-mono-tabular uppercase text-[#8d672e] dark:text-[#b7b0ff]">
                    {ps.category}
                  </span>
                </div>
                <p className="text-[#4a433b] dark:text-[#d0c8bc]">{ps.biblicalEvidence}</p>
                <p className="text-xs text-[#6b6257] dark:text-[#b8aba0]">
                  {ps.crossPassageSignificance}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 12. CHARACTER STUDY */}
      <section id="study-sec-12" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={12}
          titleEn="Character Study"
          titleMl="12. വ്യക്തികളുടെ പഠനം"
          locale={locale}
          accentClass="text-[#94422a] dark:text-[#e3967c]"
          badgeClass="bg-[#9a4a31] text-[#f6f7fc] dark:bg-[#e08d72] dark:text-[#19223c]"
          dividerClass="border-[#9a4a31]/20 dark:border-[#e08d72]/22"
        />
        {isStreaming && characters.length === 0 ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-3">
            {characters.map((cs, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[#9a4a31]/18 dark:border-[#e08d72]/20 bg-[#faf2ef]/75 dark:bg-[#231a17] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#9a4a31]/12 dark:border-white/10 pb-2">
                  <h4 className="font-display text-lg font-bold text-[#19223c] dark:text-[#eef2ff]">
                    {cs.nameAndMeaning}
                  </h4>
                  {cs.scriptureRefs && (
                    <span className="font-mono-tabular text-xs text-[#94422a] dark:text-[#e3967c]">
                      {cs.scriptureRefs}
                    </span>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <InfoBlock label="Family & Background" value={cs.familyAndBackground} />
                  <InfoBlock label="Historical Setting" value={cs.historicalSetting} />
                  <InfoBlock label="Role in Passage & Bible" value={cs.roleInPassageAndBible} />
                  <InfoBlock label="Qualities & Weaknesses" value={cs.qualitiesAndWeaknesses} />
                  <InfoBlock label="Faith, Decisions & Actions" value={cs.faithDecisionsActions} />
                  <InfoBlock label="Relationships" value={cs.relationshipWithGodAndOthers} />
                  <InfoBlock label="Important Life Events" value={cs.keyLifeEvents} />
                  <InfoBlock label="Lessons" value={cs.lessons} />
                </div>
                {cs.explicitVsTraditionalNote && (
                  <p className="text-xs text-[#6b6257] dark:text-[#b8aba0]">
                    Source Distinction: {cs.explicitVsTraditionalNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 13. IMPORTANT WORDS, THEMES AND CROSS-REFERENCES TABLE */}
      <section id="study-sec-13" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={13}
          titleEn="Important Words, Themes and Cross-References"
          titleMl="13. പ്രധാന പദങ്ങളും വിഷയങ്ങളും സമാന്തര വാക്യങ്ങളും"
          locale={locale}
        />
        {isStreaming && consolidated.length === 0 ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#5948ca]/20 dark:border-[#b7b0ff]/22">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#f4ecdd] dark:bg-[#292218] text-[11px] uppercase tracking-wider text-[#7d5a27] dark:text-[#dfb878]">
                <tr>
                  <th className="p-3">Word / Phrase</th>
                  <th className="p-3">Main Theme</th>
                  <th className="p-3">Related OT &amp; NT Refs</th>
                  <th className="p-3">Connection</th>
                  <th className="p-3">Significance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#5948ca]/12 dark:divide-white/10">
                {consolidated.map((row, i) => (
                  <tr key={i}>
                    <td className="p-3 font-semibold text-[#19223c] dark:text-[#eef2ff]">
                      {row.wordOrPhrase}
                    </td>
                    <td className="p-3">{row.mainTheme}</td>
                    <td className="p-3 font-mono-tabular text-[#8d672e] dark:text-[#e2c287]">
                      {row.relatedRefs}
                    </td>
                    <td className="p-3">{row.connectionExplanation}</td>
                    <td className="p-3">{row.significance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 14. HISTORICAL AND VISUAL EXPLORATION */}
      <section id="study-sec-14" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={14}
          titleEn="Historical and Visual Exploration"
          titleMl="14. ചരിത്ര-ദൃശ്യ പര്യവേക്ഷണം"
          locale={locale}
          accentClass="text-[#244c6e] dark:text-[#86b3db]"
          badgeClass="bg-[#295173] text-[#f6f7fc] dark:bg-[#85b2d9] dark:text-[#12161c]"
          dividerClass="border-[#295173]/20 dark:border-[#85b2d9]/22"
        />
        {isStreaming && !visual.geographicComparison && !visual.timelineSequence ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label="Geographic Comparison (Biblical vs Modern)" value={visual.geographicComparison} />
              <InfoBlock label="Timeline & Sequence of Events" value={visual.timelineSequence} />
              <InfoBlock label="Relationships & Family Flow" value={visual.relationshipOrFamilyFlow} />
              <InfoBlock label="Cultural & Architectural Visuals" value={visual.culturalOrArchitecturalVisual} />
              <InfoBlock label="Biblical Measurements Comparison" value={visual.measurementsComparison} />
            </div>
            {visual.uncertainDetailsNote && (
              <p className="text-xs text-[#6b6257] dark:text-[#b0bed8]">
                Historical Note: {visual.uncertainDetailsNote}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 15. PRACTICAL APPLICATION – PERSONAL AND DAILY LIFE */}
      <section
        id="study-sec-15"
        className="scroll-mt-4 rounded-2xl border border-[#2e5a44]/18 dark:border-[#7ec49f]/20 bg-gradient-to-br from-[#eff7f3] to-[#e2efe8] dark:from-[#15231c] dark:to-[#121c17] p-4 sm:p-6 space-y-4"
      >
        <SectionHeading
          num={15}
          titleEn="Practical Application – Personal and Daily Life"
          titleMl="15. പ്രായോഗിക ജീവിത പ്രയോഗം"
          locale={locale}
          accentClass="text-[#23543d] dark:text-[#84cca4]"
          badgeClass="bg-[#2e5a44] text-[#f6f7fc] dark:bg-[#7ec49f] dark:text-[#111c16]"
          dividerClass="border-[#2e5a44]/20 dark:border-[#7ec49f]/22"
        />
        {isStreaming && !prac.personal ? (
          <SectionSkeleton rows={4} />
        ) : (
          <div className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label="Personal Christian Life" value={prac.personal} />
              <InfoBlock label="Family & Church Life" value={prac.familyAndChurch} />
              <InfoBlock label="What to Believe" value={prac.whatToBelieve} />
              <InfoBlock label="What to Stop Doing" value={prac.whatToStopDoing} />
              <InfoBlock label="What to Start Doing" value={prac.whatToStartDoing} />
              <InfoBlock label="What to Change" value={prac.whatToChange} />
              <InfoBlock label="Attitude to Develop" value={prac.attitudeToDevelop} />
              <InfoBlock label="Relationship with God" value={prac.relationshipWithGod} />
              <InfoBlock label="Work, Decisions & Society" value={prac.workAndSociety} />
              <InfoBlock label="Warning to Heed" value={prac.warningToHeed} />
              <InfoBlock label="Promise to Hold Onto" value={prac.promiseToHold} />
            </div>
            {prac.practicalSteps.length > 0 && (
              <div className="rounded-xl border border-[#2e5a44]/16 dark:border-white/10 bg-white/75 dark:bg-[#131e18] p-3.5 text-sm space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#23543d] dark:text-[#84cca4]">
                  Actionable Steps This Week
                </p>
                <ul className="list-disc pl-5 space-y-1 text-[#243027] dark:text-[#dce6df]">
                  {prac.practicalSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 16. REFLECTION AND SELF-EXAMINATION */}
      <section id="study-sec-16" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={16}
          titleEn="Reflection and Self-Examination"
          titleMl="16. ധ്യാനവും ആത്മപരിശോധനയും"
          locale={locale}
        />
        {isStreaming && reflections.length === 0 ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {reflections.map((rq, i) => (
              <div
                key={i}
                className="rounded-xl border border-[#5948ca]/16 dark:border-[#b7b0ff]/18 bg-[#faf4e8]/70 dark:bg-[#231e17] p-3.5 space-y-1"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8d672e] dark:text-[#b7b0ff]">
                  {rq.focusArea}
                </p>
                <p className="text-sm text-[#2d261f] dark:text-[#e6dfd4]">{rq.question}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 17. MEMORY VERSE AND MEDITATION */}
      <section
        id="study-sec-17"
        className="scroll-mt-4 rounded-2xl border border-[#5948ca]/25 dark:border-[#b7b0ff]/25 bg-gradient-to-br from-[#f8f1e1] via-[#f5ebd6] to-[#eaeede] dark:from-[#231e16] dark:via-[#1c2128] dark:to-[#17201a] p-4 sm:p-6 space-y-3.5 text-sm"
      >
        <SectionHeading
          num={17}
          titleEn="Memory Verse and Meditation"
          titleMl="17. മനഃപാഠ വാക്യവും ധ്യാനവും"
          locale={locale}
        />
        {isStreaming && !med.keyVerseText ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-3">
            <blockquote className="rounded-xl border-l-4 border-[#5948ca] dark:border-[#b7b0ff] bg-white/80 dark:bg-[#1a1712] p-3.5 font-serif-en text-base italic text-[#19223c] dark:text-[#eef2ff]">
              “{med.keyVerseText}” — <span className="not-italic font-semibold">{med.keyVerseRef}</span>
            </blockquote>
            {med.malayalamExplanation && (
              <div className="rounded-xl border border-[#2e5a44]/18 dark:border-[#7ec49f]/20 bg-[#eff7f3]/80 dark:bg-[#14211a] p-3.5 space-y-1 scripture-ml">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#23543d] dark:text-[#84cca4]">
                  Malayalam Explanation (മലയാളം വിശദീകരണം)
                </p>
                <p className="text-sm text-[#1f2922] dark:text-[#e1ebe4]">{med.malayalamExplanation}</p>
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <InfoBlock label="Why This Verse Matters" value={med.importance} />
              <InfoBlock label="Key Words to Remember" value={med.keyWordsToRemember} />
              <InfoBlock label="Short Meditation Guide" value={med.meditationGuide} />
              <InfoBlock label="Memorization Method" value={med.memorizationMethod} />
              <InfoBlock label="Revision Schedule" value={med.revisionSchedule} />
            </div>
          </div>
        )}
      </section>

      {/* 18. FINAL SUMMARY */}
      <section id="study-sec-18" className="scroll-mt-4 space-y-3.5">
        <SectionHeading
          num={18}
          titleEn="Final Summary"
          titleMl="18. അന്തിമ സംഗ്രഹം"
          locale={locale}
        />
        {isStreaming && !summary.mainMessage ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-3.5">
            {summary.oneCentralTruth && (
              <div className="rounded-2xl border border-[#5948ca]/30 dark:border-[#b7b0ff]/30 bg-gradient-to-r from-[#f4e9d3] to-[#f8f3e8] dark:from-[#2b2217] dark:to-[#1f1b15] p-4 text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8a632b] dark:text-[#e2c287]">
                  One Central Truth to Carry Forward
                </p>
                <p className="font-display text-lg font-bold text-[#19223c] dark:text-[#f7f2e9]">
                  {summary.oneCentralTruth}
                </p>
              </div>
            )}
            <InfoBlock label="Main Message" value={summary.mainMessage} />
            <div className="grid gap-3 md:grid-cols-2">
              {summary.importantLessons.length > 0 && (
                <div className="rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc]/75 dark:bg-[#141c31]/70 p-3.5 text-sm space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8d672e] dark:text-[#b7b0ff]">
                    Important Lessons
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-[#3d362f] dark:text-[#d9d1c5]">
                    {summary.importantLessons.map((lesson, i) => (
                      <li key={i}>{lesson}</li>
                    ))}
                  </ul>
                </div>
              )}
              {summary.practicalActions.length > 0 && (
                <div className="rounded-xl border border-[#19223c]/10 dark:border-white/10 bg-[#f6f7fc]/75 dark:bg-[#141c31]/70 p-3.5 text-sm space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#23543d] dark:text-[#84cca4]">
                    Practical Actions
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-[#3d362f] dark:text-[#d9d1c5]">
                    {summary.practicalActions.map((act, i) => (
                      <li key={i}>{act}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <InfoBlock label="Key Theological Truths" value={summary.keyTheologicalTruths} />
              <InfoBlock
                label="Original-Language Discoveries"
                value={summary.originalLanguageDiscoveries}
              />
              <InfoBlock
                label="Meaningful Cross-References"
                value={summary.meaningfulCrossReferences}
              />
            </div>
          </div>
        )}
      </section>

      {/* 19. CLOSING PRAYER */}
      <section
        id="study-sec-19"
        className="scroll-mt-4 rounded-2xl border border-[#295173]/20 dark:border-[#85b2d9]/22 bg-gradient-to-br from-[#eef4f9] to-[#f6f7fc] dark:from-[#161f29] dark:to-[#1a1815] p-4 sm:p-6 space-y-3"
      >
        <SectionHeading
          num={19}
          titleEn="Closing Prayer"
          titleMl="19. സമാപന പ്രാർത്ഥന"
          locale={locale}
          accentClass="text-[#244c6e] dark:text-[#86b3db]"
          badgeClass="bg-[#295173] text-[#f6f7fc] dark:bg-[#85b2d9] dark:text-[#12161c]"
          dividerClass="border-[#295173]/20 dark:border-[#85b2d9]/22"
        />
        {isStreaming && !study.closingPrayer ? (
          <SectionSkeleton rows={2} />
        ) : (
          <p className="font-serif-en text-base italic leading-relaxed text-[#263354] dark:text-[#ebe4d8]">
            {study.closingPrayer || prac.suggestedPrayer}
          </p>
        )}
      </section>

      {/* 20. STUDY QUESTIONS & INTERACTIVE KNOWLEDGE CHECK */}
      <section id="study-sec-20" className="scroll-mt-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex-1 min-w-[240px]">
            <SectionHeading
              num={20}
              titleEn="Study Questions & Knowledge Check"
              titleMl="20. പഠന ചോദ്യങ്ങളും അറിവ് പരിശോധനയും"
              locale={locale}
              accentClass="text-[#3a4569] dark:text-[#9eb0e0]"
              badgeClass="bg-[#3f4b6e] text-[#f6f7fc] dark:bg-[#9eb0e0] dark:text-[#12151f]"
              dividerClass="border-[#3f4b6e]/20 dark:border-[#9eb0e0]/22"
            />
          </div>
          {quizItems.length > 0 && (
            <div className="no-print flex items-center gap-2 text-xs">
              {answeredCount > 0 && (
                <span className="rounded-full bg-[#3f4b6e]/12 dark:bg-[#9eb0e0]/15 px-3 py-1 font-mono-tabular font-semibold text-[#3a4569] dark:text-[#9eb0e0]">
                  Score: {correctCount}/{quizItems.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => setRevealAllQuiz((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-[#3f4b6e]/25 dark:border-[#9eb0e0]/25 px-3 py-1 font-semibold text-[#3a4569] dark:text-[#9eb0e0] hover:bg-[#3f4b6e]/10 cursor-pointer transition-colors"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{revealAllQuiz ? "Hide Answers" : "Reveal Answers"}</span>
              </button>
              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAnswers({});
                    setRevealAllQuiz(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-[#19223c]/15 dark:border-white/15 px-2.5 py-1 font-medium text-[#56647e] dark:text-[#ccd4ec] hover:text-[#19223c] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          )}
        </div>

        {isStreaming && quizItems.length === 0 ? (
          <SectionSkeleton rows={3} />
        ) : (
          <div className="space-y-3.5">
            {quizItems.map((q, qIdx) => {
              const picked = selectedAnswers[qIdx];
              const showFeedback = picked !== undefined || revealAllQuiz;
              return (
                <div
                  key={qIdx}
                  className="rounded-2xl border border-[#3f4b6e]/18 dark:border-[#9eb0e0]/20 bg-[#f3f4f9]/65 dark:bg-[#171b26] p-4 space-y-2.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3a4569] dark:text-[#9eb0e0]">
                      Q{qIdx + 1} · {q.category}
                    </span>
                  </div>
                  <p className="font-semibold text-[#19223c] dark:text-[#eef2ff]">{q.question}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = oIdx === q.correctIndex;
                      const isPicked = picked === oIdx;
                      let btnStyle =
                        "border-[#19223c]/12 dark:border-white/12 bg-white/85 dark:bg-[#121620] text-[#2d261f] dark:text-[#e6dfd4] hover:border-[#3f4b6e]";
                      if (showFeedback) {
                        if (isCorrect) {
                          btnStyle =
                            "border-emerald-600/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold";
                        } else if (isPicked) {
                          btnStyle =
                            "border-rose-500/50 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200";
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm cursor-pointer transition-colors ${btnStyle}`}
                        >
                          <span>
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </span>
                          {showFeedback && isCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          )}
                          {showFeedback && isPicked && !isCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {showFeedback && q.explanation && (
                    <p className="text-xs text-[#4a433b] dark:text-[#ccd4ec] border-t border-[#3f4b6e]/12 dark:border-white/10 pt-2">
                      <strong>Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Sources */}
      {references.length > 0 && (
        <footer className="border-t border-[#19223c]/10 dark:border-white/10 pt-4 text-xs text-[#6b6257] dark:text-[#b0bed8] space-y-1">
          <h4 className="font-semibold uppercase tracking-[0.16em]">{copy.sourcesTitle}</h4>
          <ul className="space-y-0.5">
            {references.map((r, i) => (
              <li key={i}>
                {r.title} · {r.authorOrOrg} · {r.reliabilityTier}
              </li>
            ))}
          </ul>
        </footer>
      )}
    </motion.article>
  );
}
