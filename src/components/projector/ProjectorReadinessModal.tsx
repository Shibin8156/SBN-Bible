import { AlertTriangle, CheckCircle2, Info, Sparkles, Wand2, X } from "lucide-react";
import type { Locale } from "../../types/bible";
import type { ReadinessIssue, ReadinessReport } from "../../lib/projector-studio";

interface ProjectorReadinessModalProps {
  open: boolean;
  locale: Locale;
  report: ReadinessReport;
  onApplyFix: (issue: ReadinessIssue) => void;
  onClose: () => void;
}

export function ProjectorReadinessModal({
  open,
  locale,
  report,
  onApplyFix,
  onClose,
}: ProjectorReadinessModalProps) {
  if (!open) return null;
  const isMl = locale === "ml";

  const scoreTone =
    report.score >= 90
      ? "text-emerald-400 border-emerald-500/40 bg-emerald-500/15"
      : report.score >= 70
        ? "text-amber-300 border-amber-400/45 bg-amber-400/15"
        : "text-rose-300 border-rose-500/45 bg-rose-500/15";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? "പ്രീ-സർവീസ് റെഡിനസ് ചെക്ക്" : "Pre-Service Readiness Check"}
      data-testid="projector-readiness-modal"
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-white/[0.12] bg-[#141418] shadow-2xl overflow-hidden flex flex-col max-h-[84vh]">
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111114] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div
              data-testid="readiness-score-badge"
              className={`inline-flex h-12 w-12 items-center justify-center rounded-xl border font-mono-tabular text-lg font-bold ${scoreTone}`}
            >
              {report.score}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {isMl ? "സർവീസ് റെഡിനസ് റിപ്പോർട്ട്" : "Pre-Service Readiness Check"}
              </h3>
              <p className="text-xs text-zinc-400">
                {isMl ? report.summaryMl : report.summaryEn}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "അടയ്ക്കുക" : "Close readiness check"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-2.5">
          {report.issues.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3 text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
              <div className="text-xs space-y-0.5">
                <p className="font-semibold">
                  {isMl ? "എല്ലാം സജ്ജമാണ് (100/100)" : "All Systems Checked (100 / 100)"}
                </p>
                <p className="text-emerald-200/80">
                  {isMl
                    ? "സ്ലൈഡുകൾ, ദൃശ്യതീവ്രത, ഔട്ട്പുട്ട് എല്ലാം വ്യക്തമാണ്."
                    : "Slides, legibility contrast, schedule queue, and live sync look great."}
                </p>
              </div>
            </div>
          ) : (
            report.issues.map((issue) => (
              <div
                key={issue.id}
                data-testid={`readiness-issue-${issue.id}`}
                className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  issue.severity === "warning"
                    ? "border-[#d4b47b]/35 bg-[#d4b47b]/[0.08]"
                    : "border-white/[0.08] bg-[#0e0e11]"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {issue.severity === "warning" ? (
                    <AlertTriangle
                      className="h-4 w-4 text-[#d4b47b] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="h-4 w-4 text-[#d4b47b] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-white">
                      {isMl ? issue.titleMl : issue.titleEn}
                    </p>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {isMl ? issue.detailMl : issue.detailEn}
                    </p>
                  </div>
                </div>

                {issue.fixType && (
                  <button
                    type="button"
                    data-testid={`readiness-fix-${issue.id}`}
                    onClick={() => onApplyFix(issue)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-[11px] font-bold text-[#09090b] hover:bg-[#e1c693] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {issue.fixType === "auto-split-slides"
                        ? isMl
                          ? "ഓട്ടോ-സ്പ്ലിറ്റ്"
                          : "Auto-Split"
                        : issue.fixType === "boost-readability"
                          ? isMl
                            ? "ബൂസ്റ്റ് ഓൺ"
                            : "Boost Contrast"
                          : issue.fixType === "return-to-live"
                            ? isMl
                              ? "ലൈവ് ആക്കുക"
                              : "Go Live"
                            : isMl
                              ? "ചേർക്കുക"
                              : "Fix Now"}
                    </span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <footer className="border-t border-white/[0.08] px-5 py-3 flex items-center justify-between text-[11px] text-zinc-400 bg-[#0e0e11]">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
            <span>
              {isMl
                ? "Ctrl+Z വഴി ഏത് മാറ്റവും പഴയപടിയാക്കാം."
                : "Tip: Press Ctrl+Z anytime to undo a clear or slide split."}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/[0.1] bg-white/[0.05] px-3 py-1 font-semibold text-zinc-200 hover:bg-white/[0.1] cursor-pointer"
          >
            {isMl ? "പൂർത്തിയാക്കുക" : "Done"}
          </button>
        </footer>
      </div>
    </div>
  );
}
