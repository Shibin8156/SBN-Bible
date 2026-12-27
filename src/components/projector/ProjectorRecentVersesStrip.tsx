import { useState } from "react";
import {
  BookOpen,
  ChevronDown,
  History,
  ListPlus,
  Loader2,
  Pin,
  PinOff,
  Play,
  Trash2,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { RecentProjectorVerse } from "../../lib/recent-projector-verses";

export interface LiveScripturePinCandidate {
  id: string;
  referenceEn: string;
  referenceMl: string;
  isPinned: boolean;
}

interface ProjectorRecentVersesStripProps {
  locale: Locale;
  items: RecentProjectorVerse[];
  activeVerseId?: string | null;
  livePinCandidate?: LiveScripturePinCandidate | null;
  loadingVerseId?: string | null;
  variant?: "live-cues" | "navigator" | "quick-find";
  onProjectVerse: (entry: RecentProjectorVerse) => void;
  onOpenChapter?: (entry: RecentProjectorVerse) => void;
  onQueueVerse?: (entry: RecentProjectorVerse) => void;
  onTogglePin: (id: string) => void;
  onPinLiveVerse?: () => void;
  onRemove: (id: string) => void;
  onClearUnpinned: () => void;
}

export function ProjectorRecentVersesStrip({
  locale,
  items,
  activeVerseId,
  livePinCandidate,
  loadingVerseId,
  variant = "live-cues",
  onProjectVerse,
  onOpenChapter,
  onQueueVerse,
  onTogglePin,
  onPinLiveVerse,
  onRemove,
  onClearUnpinned,
}: ProjectorRecentVersesStripProps) {
  const isMl = locale === "ml";
  const [expanded, setExpanded] = useState(false);
  const [filterMode, setFilterMode] = useState<"all" | "core">("all");

  const pinnedCount = items.filter((v) => v.pinned).length;
  const unpinnedCount = items.length - pinnedCount;

  if (items.length === 0 && !livePinCandidate) {
    return null;
  }

  const visibleChips = items.slice(0, variant === "quick-find" ? 6 : 8);
  const drawerItems = filterMode === "core" ? items.filter((v) => v.pinned) : items;

  const testPrefix = variant === "live-cues" ? "live-cues" : variant === "quick-find" ? "quick-find" : "bible-nav";

  return (
    <div
      data-testid={`${testPrefix}-recent-verses`}
      className="shrink-0 space-y-2"
    >
      {/* Compact Horizontal Rail */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-1 text-[11px]">
        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 mr-0.5 whitespace-nowrap">
          <History className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
          <span>{isMl ? "സമീപവും പ്രധാനവും" : "Core & Recent"}</span>
        </span>

        {livePinCandidate && onPinLiveVerse && (
          <button
            type="button"
            data-testid={`${testPrefix}-pin-live-btn`}
            onClick={onPinLiveVerse}
            title={
              livePinCandidate.isPinned
                ? isMl
                  ? "കോർ വിഷയത്തിൽ നിന്ന് മാറ്റുക"
                  : "Unpin live verse from Core Subject"
                : isMl
                  ? "നിലവിലെ വാക്യം കോർ വിഷയമായി പിൻ ചെയ്യുക"
                  : "Pin current live verse as Core Subject anchor"
            }
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              livePinCandidate.isPinned
                ? "border-[#d4b47b] bg-[#d4b47b]/18 text-[#f2d7a4] hover:bg-[#d4b47b]/28"
                : "border-white/[0.12] bg-[#0a0a0d] text-zinc-200 hover:border-[#d4b47b]/60 hover:text-[#f2d7a4]"
            }`}
          >
            <Pin className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
            <span>
              {livePinCandidate.isPinned
                ? isMl
                  ? "കോർ ★"
                  : "Core Pinned"
                : isMl
                  ? "കോർ പിൻ"
                  : "Pin Core"}
            </span>
          </button>
        )}

        {visibleChips.map((entry) => {
          const isActive = activeVerseId === entry.id;
          const isLoading = loadingVerseId === entry.id;
          const label = isMl ? entry.referenceMl : entry.referenceEn;
          const preview = (isMl ? entry.snippetMl || entry.snippetEn : entry.snippetEn || entry.snippetMl) || "";

          return (
            <button
              key={entry.id}
              type="button"
              disabled={Boolean(isLoading)}
              data-testid={`${testPrefix}-recent-chip-${entry.id}`}
              onClick={() => onProjectVerse(entry)}
              title={preview ? `${label} — ${preview}` : label}
              className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] whitespace-nowrap cursor-pointer transition-colors ${
                isActive
                  ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b] font-bold"
                  : entry.pinned
                    ? "border-[#d4b47b]/45 bg-[#d4b47b]/12 text-[#f2d7a4] font-semibold hover:bg-[#d4b47b]/22"
                    : "border-white/[0.09] bg-[#0a0a0d] text-zinc-200 font-medium hover:border-[#d4b47b]/50 hover:text-white"
              }`}
            >
              {isLoading ? (
                <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
              ) : entry.pinned ? (
                <Pin
                  className={`h-2.5 w-2.5 ${isActive ? "text-[#14100b]" : "text-[#d4b47b]"}`}
                  aria-hidden="true"
                />
              ) : null}
              <span className="scripture-ml">{label}</span>
            </button>
          );
        })}

        {items.length > 0 && (
          <button
            type="button"
            data-testid={`${testPrefix}-recent-manage-btn`}
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
              expanded
                ? "border-[#d4b47b]/60 bg-[#d4b47b]/14 text-[#f2d7a4]"
                : "border-white/[0.09] bg-[#0a0a0d] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <span className="font-mono-tabular">
              {items.length > visibleChips.length
                ? `+${items.length - visibleChips.length}`
                : isMl
                  ? `എല്ലാം (${items.length})`
                  : `All (${items.length})`}
            </span>
            <ChevronDown
              className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {/* Expandable Core & Recent Manager */}
      {expanded && items.length > 0 && (
        <div
          data-testid={`${testPrefix}-recent-drawer`}
          className="rounded-xl border border-white/[0.09] bg-[#0d0d11] p-2.5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-2">
            <div className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#09090c] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`rounded-md px-2 py-0.5 font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  filterMode === "all"
                    ? "bg-white/[0.12] text-[#f5f2eb] font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {isMl ? `എല്ലാം (${items.length})` : `All (${items.length})`}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("core")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  filterMode === "core"
                    ? "bg-[#d4b47b]/20 text-[#f2d7a4] font-semibold"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Pin className="h-2.5 w-2.5 text-[#d4b47b]" aria-hidden="true" />
                <span>{isMl ? `കോർ (${pinnedCount})` : `Core Subject (${pinnedCount})`}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {unpinnedCount > 0 && (
                <button
                  type="button"
                  data-testid={`${testPrefix}-recent-clear-btn`}
                  onClick={onClearUnpinned}
                  className="inline-flex items-center gap-1 rounded-md border border-white/[0.09] bg-[#09090c] px-2 py-0.5 text-[11px] font-medium text-zinc-400 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>{isMl ? "സമീപം മായ്ക്കുക" : "Clear Recent"}</span>
                </button>
              )}
              <button
                type="button"
                aria-label={isMl ? "അടയ്ക്കുക" : "Close recent verses panel"}
                onClick={() => setExpanded(false)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-zinc-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {drawerItems.length === 0 ? (
            <p className="py-4 text-center text-[11px] text-zinc-400">
              {isMl
                ? "പ്രസംഗത്തിലെ പ്രധാന വാക്യങ്ങൾ മുകളിൽ നിലനിർത്താൻ 'Pin' ക്ലിക്ക് ചെയ്യുക."
                : "Pin anchor verses with the Pin button to keep Core Subject verses at the top."}
            </p>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-white/[0.06] pr-0.5">
              {drawerItems.map((entry) => {
                const isActive = activeVerseId === entry.id;
                const primaryRef = isMl ? entry.referenceMl : entry.referenceEn;
                const secondaryRef = isMl ? entry.referenceEn : entry.referenceMl;
                const snippet =
                  (isMl ? entry.snippetMl || entry.snippetEn : entry.snippetEn || entry.snippetMl) || "";

                return (
                  <div
                    key={entry.id}
                    data-testid={`${testPrefix}-recent-row-${entry.id}`}
                    className={`flex items-center justify-between gap-2 py-2 px-1.5 rounded-lg transition-colors ${
                      isActive ? "bg-[#d4b47b]/12" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onProjectVerse(entry)}
                      className="min-w-0 flex-1 text-left cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center gap-1.5 text-xs">
                        {entry.pinned && (
                          <Pin className="h-3 w-3 shrink-0 text-[#d4b47b]" aria-hidden="true" />
                        )}
                        <span className="font-semibold text-[#f5f2eb] scripture-ml truncate">
                          {primaryRef}
                        </span>
                        <span className="text-[11px] text-zinc-500 truncate hidden sm:inline scripture-ml">
                          {secondaryRef}
                        </span>
                      </div>
                      {snippet && (
                        <p className="text-[11px] text-zinc-400 line-clamp-1 scripture-ml">
                          {snippet}
                        </p>
                      )}
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid={`${testPrefix}-recent-pin-toggle-${entry.id}`}
                        onClick={() => onTogglePin(entry.id)}
                        title={
                          entry.pinned
                            ? isMl
                              ? "കോർ പിൻ മാറ്റുക"
                              : "Unpin Core Subject verse"
                            : isMl
                              ? "കോർ വിഷയമായി പിൻ ചെയ്യുക"
                              : "Pin as Core Subject verse"
                        }
                        aria-label={
                          entry.pinned ? `Unpin ${primaryRef}` : `Pin ${primaryRef} as Core Subject`
                        }
                        className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                          entry.pinned
                            ? "border-[#d4b47b]/60 bg-[#d4b47b]/15 text-[#f2d7a4] hover:bg-[#d4b47b]/25"
                            : "border-white/[0.09] bg-[#09090c] text-zinc-300 hover:border-[#d4b47b]/50 hover:text-[#f2d7a4]"
                        }`}
                      >
                        {entry.pinned ? (
                          <PinOff className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Pin className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">
                          {entry.pinned ? (isMl ? "മാറ്റുക" : "Pinned") : isMl ? "പിൻ" : "Core"}
                        </span>
                      </button>

                      {onOpenChapter && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenChapter(entry);
                            setExpanded(false);
                          }}
                          title={isMl ? "അധ്യായം തുറക്കുക" : "Open full chapter in Bible tab"}
                          aria-label={`Open chapter for ${primaryRef}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.09] bg-[#09090c] text-zinc-300 hover:border-white/25 hover:text-white cursor-pointer transition-colors"
                        >
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}

                      {onQueueVerse && (
                        <button
                          type="button"
                          onClick={() => onQueueVerse(entry)}
                          title={isMl ? "ക്രമത്തിൽ ചേർക്കുക" : "Add verse to Worship Schedule"}
                          aria-label={`Add ${primaryRef} to Schedule`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.09] bg-[#09090c] text-zinc-300 hover:border-[#d4b47b]/50 hover:text-[#f2d7a4] cursor-pointer transition-colors"
                        >
                          <ListPlus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onProjectVerse(entry)}
                        aria-label={`Project ${primaryRef}`}
                        className="inline-flex h-7 items-center gap-1 rounded-md bg-[#d4b47b] px-2 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                        <span>{isMl ? "ലൈവ്" : "Live"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemove(entry.id)}
                        title={isMl ? "നീക്കം ചെയ്യുക" : "Remove from history"}
                        aria-label={`Remove ${primaryRef}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-white/[0.06] hover:text-rose-300 cursor-pointer transition-colors"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
