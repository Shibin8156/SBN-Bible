import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  BookOpen,
  Eye,
  Lightbulb,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import type { Locale } from "../types/bible";
import type { MeasurementEntry } from "../types/measurements";
import {
  getSuggestedQuestionsForUnit,
  type MeasureAiExplainResponse,
} from "../lib/measures-ai";
import { createPersistentAiCache } from "../lib/ai-study-cache";

const measureAiClientCache = createPersistentAiCache<MeasureAiExplainResponse>("measures-ai", {
  maxEntries: 60,
});

interface Props {
  locale: Locale;
  unit: MeasurementEntry;
  qty: number;
  convertedSummary: string;
}

export function MeasureAiAssistant({
  locale,
  unit,
  qty,
  convertedSummary,
}: Props) {
  const [questionInput, setQuestionInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<MeasureAiExplainResponse | null>(null);
  const [lastRequestedQuestion, setLastRequestedQuestion] = useState<string | null>(null);

  const suggestedQuestions = getSuggestedQuestionsForUnit(
    unit,
    convertedSummary,
    qty,
    locale
  );

  // Clear previous unit explanation cleanly when changing units or language
  useEffect(() => {
    setExplanation(null);
    setErrorMsg(null);
    setActiveQuestion(null);
    setQuestionInput("");
  }, [unit.id, locale]);

  async function askMeasureAi(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || loading) return;

    const cacheKey = `${unit.id}|${qty}|${locale}|${trimmed.toLowerCase()}`;
    const cached = measureAiClientCache.get(cacheKey);
    if (cached) {
      setErrorMsg(null);
      setActiveQuestion(trimmed);
      setLastRequestedQuestion(trimmed);
      setExplanation(cached);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setActiveQuestion(trimmed);
    setLastRequestedQuestion(trimmed);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 30000);

    try {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        throw new Error(
          locale === "ml"
            ? "AI വിശദീകരണത്തിന് ഇന്റർനെറ്റ് കണക്ഷൻ ആവശ്യമാണ്."
            : "AI explanation requires an internet connection. The unit converter works offline."
        );
      }
      const res = await fetch("/api/measures/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          unitId: unit.id,
          unitName: locale === "ml" ? unit.nameMl : unit.nameEn,
          unitCategory: unit.category,
          qty,
          convertedSummary,
          question: trimmed,
          locale,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        explanation?: MeasureAiExplainResponse;
        error?: string;
      };
      if (!res.ok || !data.explanation) {
        throw new Error(
          data.error ||
            (locale === "ml"
              ? "AI വിശദീകരണം ലഭ്യമാക്കാൻ കഴിഞ്ഞില്ല."
              : "Could not load the AI explanation right now.")
        );
      }
      measureAiClientCache.set(cacheKey, data.explanation);
      setExplanation(data.explanation);
    } catch (err) {
      setErrorMsg(
        err instanceof DOMException && err.name === "AbortError"
          ? locale === "ml"
            ? "വിശദീകരണം ലഭിക്കാൻ കൂടുതൽ സമയം എടുത്തു. വീണ്ടും ശ്രമിക്കുക."
            : "Request timed out. Please tap Retry."
          : err instanceof Error
            ? err.message
            : locale === "ml"
              ? "ഒരു തകരാർ സംഭവിച്ചു."
              : "Something went wrong."
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  return (
    <div
      data-testid="measure-ai-assistant"
      className="surface-panel rounded-2xl p-5 sm:p-6 space-y-4 border-[#9a743b]/25 dark:border-[#d4b47b]/25"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {locale === "ml"
                ? "AI നിത്യജീവിത സഹായി"
                : "AI Everyday Picture Guide"}
            </span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1b1815] dark:text-[#f4efe6]">
            {locale === "ml"
              ? `${unit.nameMl} മനസ്സിലാക്കാൻ AI-യോട് ചോദിക്കൂ`
              : `Ask AI to Help You Picture “${unit.nameEn}”`}
          </h3>
          <p className="text-xs text-[#6b6257] dark:text-[#a99f92]">
            {locale === "ml"
              ? "ലളിതമായ ചോദ്യങ്ങളിൽ ഒന്ന് തിരഞ്ഞെടുക്കൂ അല്ലെങ്കിൽ സ്വന്തമായി ചോദിക്കൂ."
              : "Tap a question below or ask anything in plain everyday language."}
          </p>
        </div>

        <span className="font-mono-tabular text-xs font-medium text-[#7c5d2f] dark:text-[#d4b47b] rounded-lg border border-[#9a743b]/25 bg-[#9a743b]/8 px-2.5 py-1">
          {qty} × {locale === "ml" ? unit.nameMl : unit.nameEn} ≈ {convertedSummary}
        </span>
      </div>

      {/* One-Click Contextual Prompts */}
      <div className="flex flex-wrap gap-2">
        {suggestedQuestions.map((q) => {
          const isCurrent = activeQuestion === q && (loading || Boolean(explanation));
          return (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => askMeasureAi(q)}
              className={`text-left rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors disabled:opacity-60 ${
                isCurrent
                  ? "border-[#9a743b] bg-[#9a743b]/14 text-[#7c5d2f] dark:border-[#d4b47b] dark:bg-[#d4b47b]/16 dark:text-[#f4efe6]"
                  : "border-[#1b1815]/12 dark:border-white/12 bg-white/80 dark:bg-[#161310]/80 text-[#3a332b] dark:text-[#d6cec2] hover:border-[#9a743b]/70"
              }`}
            >
              {q}
            </button>
          );
        })}
      </div>

      {/* Custom Question Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askMeasureAi(questionInput);
        }}
        className="flex items-stretch gap-2"
      >
        <input
          type="text"
          value={questionInput}
          onChange={(e) => setQuestionInput(e.target.value)}
          disabled={loading}
          placeholder={
            locale === "ml"
              ? "ഉദാ: ഇന്നത്തെ പണം വച്ച് 300 ദീനാർ എത്ര രൂപയാകും?"
              : `Ask anything about ${unit.nameEn} (e.g. compare it to my kitchen or home)...`
          }
          className="flex-1 min-w-0 rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-[#161310] px-3.5 py-2.5 text-xs sm:text-sm text-[#1b1815] dark:text-[#f4efe6] placeholder:text-[#8e8477] focus:border-[#9a743b] dark:focus:border-[#d4b47b] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !questionInput.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#9a743b] dark:bg-[#d4b47b] px-4 py-2.5 text-xs font-semibold text-white dark:text-[#1b1815] hover:brightness-110 disabled:opacity-50 cursor-pointer transition-all shrink-0"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{locale === "ml" ? "ചോദിക്കുക" : "Explain"}</span>
        </button>
      </form>

      {/* Loading Shimmer State */}
      {loading && (
        <div
          aria-busy="true"
          className="rounded-xl border border-[#9a743b]/20 bg-[#f3efe8]/75 dark:bg-[#161310]/80 p-4 space-y-2.5 animate-pulse"
        >
          <div className="h-3.5 w-40 rounded bg-[#9a743b]/20" />
          <div className="h-3 w-full rounded bg-[#1b1815]/10 dark:bg-white/10" />
          <div className="h-3 w-5/6 rounded bg-[#1b1815]/10 dark:bg-white/10" />
          <div className="grid sm:grid-cols-3 gap-2 pt-2">
            <div className="h-12 rounded-lg bg-[#1b1815]/8 dark:bg-white/8" />
            <div className="h-12 rounded-lg bg-[#1b1815]/8 dark:bg-white/8" />
            <div className="h-12 rounded-lg bg-[#1b1815]/8 dark:bg-white/8" />
          </div>
        </div>
      )}

      {/* Honest Error Notice with Retry */}
      {errorMsg && !loading && (
        <div
          role="alert"
          className="rounded-xl border border-amber-700/30 bg-amber-900/10 dark:bg-amber-400/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#6f4413] dark:text-[#f2d0a2]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{errorMsg}</p>
          </div>
          {lastRequestedQuestion && (
            <button
              type="button"
              onClick={() => askMeasureAi(lastRequestedQuestion)}
              className="inline-flex items-center gap-1 rounded-lg border border-current px-2.5 py-1 font-semibold hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{locale === "ml" ? "വീണ്ടും ശ്രമിക്കുക" : "Retry"}</span>
            </button>
          )}
        </div>
      )}

      {/* Structured Plain-Language Visual Explanation */}
      <AnimatePresence mode="wait">
        {explanation && !loading && (
          <motion.div
            key={`${unit.id}-${activeQuestion}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4 rounded-xl border border-[#9a743b]/25 dark:border-[#d4b47b]/25 bg-[#faf7f2] dark:bg-[#161310] p-4 sm:p-5"
          >
            {/* Main Clear Answer */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9a743b] dark:text-[#d4b47b]">
                {locale === "ml" ? "ലളിതമായ ഉത്തരം" : "Plain Answer"}
              </p>
              <p className="text-sm text-[#1b1815] dark:text-[#f4efe6] leading-relaxed">
                {explanation.simpleAnswer}
              </p>
            </div>

            {/* Vivid Mental Picture */}
            {explanation.visualPicture && (
              <div className="rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-[#f3efe8]/80 dark:bg-white/[0.03] p-3.5 flex items-start gap-2.5">
                <Eye className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7c5d2f] dark:text-[#d4b47b]">
                    {locale === "ml" ? "മനസ്സിൽ കാണൂ" : "Picture This"}
                  </p>
                  <p className="text-xs sm:text-sm text-[#3a332b] dark:text-[#e4dcd0] leading-relaxed">
                    {explanation.visualPicture}
                  </p>
                </div>
              </div>
            )}

            {/* 3 Concrete Real-Life Analogies */}
            {explanation.realLifeAnalogies.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b6257] dark:text-[#a99f92]">
                  {locale === "ml" ? "നിത്യജീവിത താരതമ്യങ്ങൾ" : "Everyday Comparisons"}
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {explanation.realLifeAnalogies.map((analogy, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-[#1b1815]/10 dark:border-white/10 bg-white dark:bg-[#1c1916] px-3 py-2.5 text-xs text-[#3a332b] dark:text-[#d6cec2] leading-snug"
                    >
                      {analogy}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bible Connection + Quick Tip */}
            <div className="grid gap-3 sm:grid-cols-2 border-t border-[#1b1815]/8 dark:border-white/8 pt-3 text-xs">
              {explanation.bibleMeaningNote && (
                <div className="flex items-start gap-2 text-[#3a332b] dark:text-[#d6cec2]">
                  <BookOpen className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{explanation.bibleMeaningNote}</p>
                </div>
              )}
              {explanation.quickQuizTip && (
                <div className="flex items-start gap-2 text-[#6b6257] dark:text-[#b7ada0]">
                  <Lightbulb className="h-4 w-4 text-[#9a743b] dark:text-[#d4b47b] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{explanation.quickQuizTip}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
