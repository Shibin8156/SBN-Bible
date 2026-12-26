import { useState } from "react";
import { LifeBuoy, Wrench, X } from "lucide-react";
import type { Locale } from "../../types/bible";
import type { ProjectorState } from "../../lib/projector-sync";
import {
  diagnoseProjectorSymptom,
  type EmergencyDiagnosis,
  type EmergencySymptomId,
} from "../../lib/projector-studio";

interface ProjectorEmergencyModalProps {
  open: boolean;
  locale: Locale;
  state: ProjectorState;
  onApplyDiagnosis: (diag: EmergencyDiagnosis) => void;
  onClose: () => void;
}

const SYMPTOMS: EmergencySymptomId[] = [
  "blank-screen",
  "remote-locked",
  "text-small-or-dense",
  "low-contrast",
  "wrong-text-position",
];

export function ProjectorEmergencyModal({
  open,
  locale,
  state,
  onApplyDiagnosis,
  onClose,
}: ProjectorEmergencyModalProps) {
  const [selected, setSelected] = useState<EmergencySymptomId>("blank-screen");

  if (!open) return null;
  const isMl = locale === "ml";
  const activeDiag = diagnoseProjectorSymptom(selected, state);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? "ബൂത്ത് സഹായം (F9)" : "Live Booth Emergency Helper (F9)"}
      data-testid="projector-emergency-modal"
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-xl rounded-2xl border border-white/[0.12] bg-[#141418] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <header className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111114] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-300">
              <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-white">
                {isMl ? "തത്സമയ പരിഹാരം (F9)" : "Booth Quick Troubleshooter (F9)"}
              </h3>
              <p className="text-xs text-zinc-400">
                {isMl
                  ? "എന്ത് പ്രശ്നമാണെന്ന് തിരഞ്ഞെടുക്കുക — ഒരു ക്ലിക്കിൽ പരിഹരിക്കാം."
                  : "Pick what you see on screen for live cause detection and 1-click fix."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "അടയ്ക്കുക" : "Close emergency helper"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 gap-1.5">
            {SYMPTOMS.map((id) => {
              const item = diagnoseProjectorSymptom(id, state);
              const active = selected === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`emergency-symptom-${id}`}
                  onClick={() => setSelected(id)}
                  className={`text-left rounded-xl border px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? "border-[#d4b47b]/60 bg-[#d4b47b]/14 text-white"
                      : "border-white/[0.08] bg-[#0e0e11] text-zinc-300 hover:border-white/[0.18]"
                  }`}
                >
                  {isMl ? item.questionMl : item.questionEn}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#d4b47b]/35 bg-[#d4b47b]/[0.08] p-4 space-y-3">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                {isMl ? "കണ്ടെത്തിയ കാരണം" : "Live Diagnosis"}
              </p>
              <p className="text-xs text-zinc-100 leading-relaxed">
                {isMl ? activeDiag.causeMl : activeDiag.causeEn}
              </p>
            </div>
            <button
              type="button"
              data-testid="emergency-apply-fix-btn"
              onClick={() => {
                onApplyDiagnosis(activeDiag);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-3.5 py-2 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isMl ? activeDiag.fixLabelMl : activeDiag.fixLabelEn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
