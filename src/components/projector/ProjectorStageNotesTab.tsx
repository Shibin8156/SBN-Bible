import { useState } from "react";
import { Eraser, ListPlus, MessageSquare, Play } from "lucide-react";
import type { Locale } from "../../types/bible";
import {
  WORSHIP_STAGE_TEMPLATES,
  splitLyricsToSlides,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../../lib/projector-sync";

interface ProjectorStageNotesTabProps {
  locale: Locale;
  currentStageNote: string;
  onSendStageWhisper: (note: string) => void;
  onProjectCustom: (patch: Partial<ProjectorState>) => void;
  onAddScheduleItem: (item: WorshipScheduleItem) => void;
}

const WHISPER_PRESETS_EN = [
  "Repeat Chorus 2x",
  "Slow down · Prayer",
  "2 mins remaining",
  "Stand by for Scripture",
];

const WHISPER_PRESETS_ML = [
  "പല്ലവി 2 തവണ ആവർത്തിക്കുക",
  "പ്രാർത്ഥനയ്ക്കായി മന്ദഗതിയിൽ",
  "2 മിനിറ്റ് കൂടി",
  "വേദവായനയ്ക്കായി ഒരുങ്ങുക",
];

export function ProjectorStageNotesTab({
  locale,
  currentStageNote,
  onSendStageWhisper,
  onProjectCustom,
  onAddScheduleItem,
}: ProjectorStageNotesTabProps) {
  const isMl = locale === "ml";
  const [whisperDraft, setWhisperDraft] = useState(currentStageNote);

  const [title, setTitle] = useState("Sunday Notices");
  const [primaryText, setPrimaryText] = useState(
    "Welcome to MCC Athinilam Worship Service\n\nFellowship Tea & Refreshments after Worship"
  );
  const [secondaryText, setSecondaryText] = useState("");

  function buildCustomItem(): WorshipScheduleItem | null {
    const slides = splitLyricsToSlides(primaryText);
    if (!title.trim() && slides.length === 0) return null;
    const cleanSlides = slides.length > 0 ? slides : [title.trim()];
    const cleanSec = secondaryText.trim() ? splitLyricsToSlides(secondaryText) : [];
    return {
      id: `custom-${Date.now()}`,
      kind: "custom",
      title: title.trim() || "Announcement",
      slides: cleanSlides,
      slidesSecondary: cleanSec,
    };
  }

  function handleProjectNow() {
    const item = buildCustomItem();
    if (!item || item.kind !== "custom") return;
    const hasSec = Boolean(item.slidesSecondary && item.slidesSecondary.length > 0);
    onProjectCustom({
      songId: null,
      contentKind: "custom",
      songTitle: item.title,
      songNativeTitle: item.title,
      songAuthor: "",
      songKey: "",
      slides: item.slides,
      slidesSecondary: item.slidesSecondary || [],
      slideIndex: 0,
      mode: "live",
      scriptMode: hasSec ? "both" : "primary",
      updatedAt: Date.now(),
    });
  }

  function handleQueueCustom() {
    const item = buildCustomItem();
    if (!item) return;
    onAddScheduleItem(item);
  }

  return (
    <div
      data-testid="projector-stage-notes-tab"
      className="flex-1 min-h-0 flex flex-col gap-4 overflow-y-auto pr-1"
    >
      {/* Private Booth Whisper -> Stage Monitor & Remote Only (Hidden from Audience) */}
      <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-br from-amber-500/[0.12] via-[#131116] to-violet-500/[0.06] p-4 space-y-2.5 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isMl ? "സ്റ്റേജ് വിസ്പർ (സ്റ്റേജിൽ മാത്രം)" : "Stage Whisper (Hidden from Audience)"}
            </span>
          </div>
          {currentStageNote.trim() && (
            <button
              type="button"
              onClick={() => {
                setWhisperDraft("");
                onSendStageWhisper("");
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
            >
              <Eraser className="h-3 w-3" aria-hidden="true" />
              <span>{isMl ? "മായ്ക്കുക" : "Clear"}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(isMl ? WHISPER_PRESETS_ML : WHISPER_PRESETS_EN).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setWhisperDraft(preset);
                onSendStageWhisper(preset);
              }}
              className="rounded-md border border-white/[0.1] bg-[#0a0a0d] px-2.5 py-1 text-[11px] text-zinc-200 hover:border-[#d4b47b]/60 hover:text-white cursor-pointer transition-colors"
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            data-testid="stage-whisper-input"
            value={whisperDraft}
            onChange={(e) => setWhisperDraft(e.target.value)}
            placeholder={
              isMl ? "ഗായകസംഘത്തിനോ പാസ്റ്റർക്കോ സന്ദേശം..." : "Private note for stage / speaker..."
            }
            aria-label="Private stage whisper message"
            className="flex-1 rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-3 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
          />
          <button
            type="button"
            data-testid="send-stage-whisper-btn"
            onClick={() => onSendStageWhisper(whisperDraft.trim())}
            className="rounded-lg bg-gradient-to-r from-amber-400 to-[#d4b47b] px-3.5 py-2 text-xs font-bold text-[#14100b] hover:from-amber-300 hover:to-[#e5c997] cursor-pointer whitespace-nowrap transition-all sbn-btn-sheen"
          >
            {isMl ? "അയയ്ക്കുക" : "Send to Stage"}
          </button>
        </div>
      </div>

      {/* 1-Click Church Liturgy Templates */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          {isMl ? "സഭാ പ്രാർത്ഥനകളും ക്രമങ്ങളും" : "Church Worship Templates (EN + ML)"}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {WORSHIP_STAGE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl border border-violet-400/20 bg-gradient-to-br from-[#161722] to-[#11131b] p-3 flex items-center justify-between gap-2 hover:border-violet-400/55 transition-colors"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {isMl ? tpl.labelMl : tpl.labelEn}
                </p>
                <p className="truncate text-[11px] text-violet-300/80">
                  {tpl.slides.length} slides · Bilingual
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onAddScheduleItem({
                      id: `tpl-${tpl.id}`,
                      kind: "custom",
                      title: tpl.title,
                      slides: tpl.slides,
                      slidesSecondary: tpl.slidesSecondary,
                    })
                  }
                  title="Add template to Schedule"
                  aria-label={`Add ${tpl.labelEn} to Schedule`}
                  className="rounded-md border border-violet-400/25 bg-violet-500/[0.08] p-1.5 text-violet-200 hover:border-violet-400/65 hover:bg-violet-500/[0.18] cursor-pointer transition-colors"
                >
                  <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-testid={`template-golive-${tpl.id}`}
                  onClick={() =>
                    onProjectCustom({
                      songId: null,
                      contentKind: "custom",
                      songTitle: tpl.title,
                      songNativeTitle: tpl.title,
                      songAuthor: "Church Liturgy",
                      songKey: "",
                      slides: tpl.slides,
                      slidesSecondary: tpl.slidesSecondary,
                      slideIndex: 0,
                      mode: "live",
                      scriptMode: "both",
                      updatedAt: Date.now(),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#d4b47b] to-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-[#14100b] hover:from-[#e5c997] hover:to-amber-300 cursor-pointer transition-colors"
                >
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  <span>{isMl ? "ലൈവ്" : "Go Live"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Custom Announcements / Sermon Notes Builder */}
      <div className="border-t border-white/[0.07] pt-3.5 space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          {isMl ? "പ്രത്യേക അറിയിപ്പ് / സന്ദേശ കുറിപ്പ്" : "Custom Announcement / Sermon Outline"}
        </p>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isMl ? "തലക്കെട്ട്..." : "Slide Title..."}
          aria-label="Custom note title"
          className="w-full rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-3 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <textarea
            rows={4}
            value={primaryText}
            onChange={(e) => setPrimaryText(e.target.value)}
            placeholder={
              isMl
                ? "പ്രധാന സ്ലൈഡുകൾ (ഒഴിഞ്ഞ വരി പുതിയ സ്ലൈഡ് തുടങ്ങും)"
                : "Primary slides (blank line creates next slide)..."
            }
            aria-label="Primary custom slides"
            className="w-full rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-3 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
          />
          <textarea
            rows={4}
            value={secondaryText}
            onChange={(e) => setSecondaryText(e.target.value)}
            placeholder={
              isMl
                ? "രണ്ടാം ഭാഷ / മലയാളം (optional)"
                : "Optional secondary language / Malayalam slides..."
            }
            aria-label="Secondary custom slides"
            className="w-full rounded-lg border border-white/[0.1] bg-[#0a0a0d] px-3 py-2 text-xs text-[#f5f2eb] placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleQueueCustom}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-[#d4b47b]/50 cursor-pointer transition-colors"
          >
            <ListPlus className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
            <span>{isMl ? "ക്രമം" : "Add to Queue"}</span>
          </button>
          <button
            type="button"
            onClick={handleProjectNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-4 py-2 text-xs font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer transition-colors"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>{isMl ? "പ്രൊജക്ട് ചെയ്യുക" : "Go Live Now"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
