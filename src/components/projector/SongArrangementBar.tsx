import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, Shuffle, X } from "lucide-react";
import {
  appendArrangementBlock,
  applySongArrangement,
  buildSongArrangementSections,
  getDefaultArrangementOrder,
  moveArrangementBlock,
  removeArrangementBlockAt,
  type RebuiltArrangementSlides,
} from "../../lib/song-arrangement";

interface SongArrangementBarProps {
  open: boolean;
  isMl: boolean;
  slides: string[];
  slidesSecondary: string[];
  onApplyOrder: (rebuilt: RebuiltArrangementSlides) => void;
  onClose: () => void;
}

export function SongArrangementBar({
  open,
  isMl,
  slides,
  slidesSecondary,
  onApplyOrder,
  onClose,
}: SongArrangementBarProps) {
  const sections = useMemo(
    () => buildSongArrangementSections(slides, slidesSecondary),
    [slides, slidesSecondary]
  );
  const defaultOrder = useMemo(() => getDefaultArrangementOrder(sections), [sections]);
  const [order, setOrder] = useState<string[]>(defaultOrder);

  useEffect(() => {
    setOrder(defaultOrder);
  }, [defaultOrder]);

  if (!open || sections.length === 0) return null;

  const byId = new Map(sections.map((s) => [s.id, s]));
  const isModified =
    order.length !== defaultOrder.length ||
    order.some((id, idx) => id !== defaultOrder[idx]);
  const chorusBlock = sections.find((s) => s.kind === "chorus");

  return (
    <div
      data-testid="song-arrangement-bar"
      className="shrink-0 rounded-xl border border-sky-400/30 bg-[#0b111b] px-3 py-2.5 space-y-2 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-sky-200">
          <Shuffle className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
          <span>{isMl ? "ഗാന ക്രമീകരണം" : "Live Song Arrangement"}</span>
          <span className="font-mono-tabular text-[11px] text-zinc-400">
            · {order.length} blocks
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {chorusBlock && (
            <button
              type="button"
              data-testid="arrangement-repeat-chorus-btn"
              onClick={() => setOrder((prev) => appendArrangementBlock(prev, chorusBlock.id))}
              className="rounded-md border border-[#d4b47b]/40 bg-[#d4b47b]/12 px-2 py-1 text-[11px] font-semibold text-[#f0dec0] hover:bg-[#d4b47b]/22 cursor-pointer whitespace-nowrap"
            >
              + Chorus
            </button>
          )}
          <button
            type="button"
            disabled={!isModified}
            onClick={() => setOrder(defaultOrder)}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-zinc-300 hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            data-testid="arrangement-apply-btn"
            disabled={!isModified}
            onClick={() => {
              const rebuilt = applySongArrangement(sections, order, slides, slidesSecondary);
              onApplyOrder(rebuilt);
            }}
            className="inline-flex items-center gap-1 rounded-md bg-sky-400 px-2.5 py-1 text-[11px] font-bold text-[#06121d] hover:bg-sky-300 disabled:opacity-35 cursor-pointer whitespace-nowrap"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>Apply Order</span>
          </button>
          <button
            type="button"
            aria-label="Close song arrangement bar"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Ordered sequence row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {order.map((id, idx) => {
          const sec = byId.get(id);
          if (!sec) return null;
          const tone =
            sec.kind === "chorus"
              ? "border-[#d4b47b]/45 bg-[#d4b47b]/14 text-[#f5dfb3]"
              : sec.kind === "bridge"
                ? "border-emerald-400/45 bg-emerald-500/14 text-emerald-100"
                : "border-white/14 bg-[#121826] text-zinc-100";
          return (
            <div
              key={`${id}-${idx}`}
              data-testid={`arrangement-slot-${idx}`}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[11px] font-semibold ${tone}`}
            >
              <button
                type="button"
                aria-label={`Move ${sec.shortLabel} left`}
                disabled={idx === 0}
                onClick={() => setOrder((prev) => moveArrangementBlock(prev, idx, -1))}
                className="p-0.5 text-zinc-400 hover:text-white disabled:opacity-25 cursor-pointer"
              >
                <ArrowLeft className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
              <span className="font-mono-tabular whitespace-nowrap px-0.5">{sec.shortLabel}</span>
              <button
                type="button"
                aria-label={`Move ${sec.shortLabel} right`}
                disabled={idx === order.length - 1}
                onClick={() => setOrder((prev) => moveArrangementBlock(prev, idx, 1))}
                className="p-0.5 text-zinc-400 hover:text-white disabled:opacity-25 cursor-pointer"
              >
                <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
              {order.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove ${sec.shortLabel} from arrangement`}
                  onClick={() => setOrder((prev) => removeArrangementBlockAt(prev, idx))}
                  className="p-0.5 text-zinc-400 hover:text-rose-300 cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Add-section palette */}
      <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-white/[0.06]">
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 mr-1">
          Append:
        </span>
        {sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            data-testid={`arrangement-append-${sec.shortLabel}`}
            onClick={() => setOrder((prev) => appendArrangementBlock(prev, sec.id))}
            className="rounded border border-white/10 bg-[#080c12] px-2 py-0.5 text-[10px] font-mono-tabular font-semibold text-zinc-300 hover:border-sky-400/50 hover:text-white cursor-pointer whitespace-nowrap"
          >
            + {sec.shortLabel}
          </button>
        ))}
      </div>
    </div>
  );
}
