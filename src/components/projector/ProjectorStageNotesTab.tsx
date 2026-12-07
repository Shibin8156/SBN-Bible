import { useState } from "react";
import { ListPlus, Play } from "lucide-react";
import type { Locale } from "../../types/bible";
import {
  WORSHIP_STAGE_TEMPLATES,
  splitLyricsToSlides,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../../lib/projector-sync";

interface ProjectorStageNotesTabProps {
  locale: Locale;
  onProjectCustom: (patch: Partial<ProjectorState>) => void;
  onAddScheduleItem: (item: WorshipScheduleItem) => void;
}

export function ProjectorStageNotesTab({
  locale,
  onProjectCustom,
  onAddScheduleItem,
}: ProjectorStageNotesTabProps) {
  const isMl = locale === "ml";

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
      className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto pr-1"
    >
      {/* 1-Click Church Liturgy Templates */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-400">
          {isMl ? "സഭാ പ്രാർത്ഥനകളും ക്രമങ്ങളും" : "Church Worship Templates (EN + ML)"}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {WORSHIP_STAGE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl border border-slate-800 bg-[#0d121b] p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">
                  {isMl ? tpl.labelMl : tpl.labelEn}
                </p>
                <p className="truncate text-[11px] text-slate-400">
                  {tpl.slides.length} slides · Bilingual
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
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
                  className="rounded-lg border border-slate-700 p-1.5 text-sky-300 hover:border-sky-400 cursor-pointer"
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
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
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
      <div className="rounded-xl border border-slate-800 bg-[#0d121b] p-3 space-y-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-400">
          {isMl ? "പ്രത്യേക അറിയിപ്പ് / സന്ദേശ കുറിപ്പ്" : "Custom Announcement / Sermon Outline"}
        </p>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isMl ? "തലക്കെട്ട്..." : "Slide Title..."}
          aria-label="Custom note title"
          className="w-full rounded-lg border border-slate-700 bg-[#121925] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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
            className="w-full rounded-lg border border-slate-700 bg-[#121925] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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
            className="w-full rounded-lg border border-slate-700 bg-[#121925] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleQueueCustom}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400 cursor-pointer"
          >
            <ListPlus className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>{isMl ? "+ ഷെഡ്യൂൾ" : "+ Schedule"}</span>
          </button>
          <button
            type="button"
            onClick={handleProjectNow}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>{isMl ? "പ്രൊജക്ട് ചെയ്യുക" : "Go Live Now"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
