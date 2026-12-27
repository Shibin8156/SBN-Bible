import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  ListMusic,
  ListPlus,
  Monitor,
  Play,
  Trash2,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongSummary } from "../../types/songs";
import {
  buildProjectorOutputPath,
  getOrCreateProjectorRoomId,
  isRestrictedPreviewEnvironment,
} from "../../lib/projector-sync";

interface Props {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  locale: Locale;
  slideCount: number;
  onLaunchConsoleAtSlide: (slideIndex: number) => void;
  selectedSongSummary: SongSummary | null;
  isSelectedInSetlist: boolean;
  onToggleCurrentInSetlist: () => void;
  worshipSetlist: SongSummary[];
  onSelectSetlistSong: (song: SongSummary) => void;
  onMoveSetlist: (songId: number, direction: "up" | "down") => void;
  onRemoveFromSetlist: (songId: number) => void;
  onProjectSetlist: () => void;
}

export function SongProjectPopover({
  open,
  onToggle,
  onClose,
  locale,
  slideCount,
  onLaunchConsoleAtSlide,
  selectedSongSummary,
  isSelectedInSetlist,
  onToggleCurrentInSetlist,
  worshipSetlist,
  onSelectSetlistSong,
  onMoveSetlist,
  onRemoveFromSetlist,
  onProjectSetlist,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const outputPath = buildProjectorOutputPath(getOrCreateProjectorRoomId(), "projector");
  const restrictedPreview = isRestrictedPreviewEnvironment();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="song-project-btn"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-2 rounded-full bg-[#1D4ED8] dark:bg-[#38BDF8] px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-[#071120] hover:opacity-92 cursor-pointer transition-opacity whitespace-nowrap shrink-0 shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#38BDF8]"
      >
        <Monitor className="h-4 w-4" aria-hidden="true" />
        <span>{isMl ? "പ്രൊജക്ട്" : "Project"}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={isMl ? "പ്രൊജക്ഷൻ ക്രമീകരണങ്ങൾ" : "Projection settings"}
            data-testid="song-project-popover"
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full mt-2.5 z-40 w-[min(92vw,340px)] max-h-[75vh] overflow-y-auto rounded-[20px] border border-[#1E3A5F]/15 dark:border-[#93C5FD]/18 bg-[#FAFBFD] dark:bg-[#0D1829] p-4 shadow-[0_24px_60px_-18px_rgba(7,17,32,0.38)] space-y-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
              <h3 className="text-sm font-bold text-[#0F213A] dark:text-[#F0F6FF]">
                {isMl ? "പ്രൊജക്ഷൻ" : "Projection"}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label={isMl ? "അടയ്ക്കുക" : "Close projection menu"}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Primary Projection Actions */}
            <div className="space-y-2">
              <button
                type="button"
                data-testid="launch-projector-console-btn"
                disabled={!selectedSongSummary || slideCount === 0}
                onClick={() => {
                  onClose();
                  onLaunchConsoleAtSlide(0);
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#071120] hover:opacity-92 disabled:opacity-40 cursor-pointer transition-opacity"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{isMl ? "പ്രൊജക്ടർ കൺസോൾ തുറക്കുക" : "Open Projector Console"}</span>
              </button>

              <a
                href={outputPath}
                target={restrictedPreview ? undefined : "_blank"}
                rel={restrictedPreview ? undefined : "noopener noreferrer"}
                onClick={(e) => {
                  if (restrictedPreview) {
                    e.preventDefault();
                    onClose();
                    onLaunchConsoleAtSlide(0);
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E3A5F]/15 dark:border-[#93C5FD]/18 bg-white dark:bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] dark:hover:border-[#38BDF8] transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>{isMl ? "പ്രൊജക്ടർ ഔട്ട്പുട്ട് വിൻഡോ" : "Open Output Window"}</span>
              </a>
            </div>

            {/* Start at Slide */}
            {slideCount > 0 && (
              <div className="space-y-2 pt-1 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                <p className="text-xs font-semibold text-[#445D7E] dark:text-[#9DB6D8]">
                  {isMl ? "സ്ലൈഡ് തിരഞ്ഞെടുത്ത് തുടങ്ങുക" : "Project from Slide"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: slideCount }, (_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunchConsoleAtSlide(idx);
                      }}
                      aria-label={
                        isMl
                          ? `ഭാഗം ${idx + 1} പ്രൊജക്ട് ചെയ്യുക`
                          : `Project slide ${idx + 1}`
                      }
                      className="h-8 min-w-[34px] rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.05] px-2 font-mono-tabular text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] cursor-pointer transition-colors"
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Service Setlist Queue */}
            <div className="space-y-2.5 pt-2 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                  <ListMusic className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span className="tabular-nums">
                    {isMl
                      ? `ആരാധന ക്രമം (${worshipSetlist.length})`
                      : `Setlist (${worshipSetlist.length})`}
                  </span>
                </div>

                {selectedSongSummary && (
                  <button
                    type="button"
                    onClick={onToggleCurrentInSetlist}
                    aria-pressed={isSelectedInSetlist}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                      isSelectedInSetlist
                        ? "bg-[#1D4ED8]/12 text-[#1D4ED8] dark:bg-[#38BDF8]/18 dark:text-[#38BDF8]"
                        : "border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                    }`}
                  >
                    {isSelectedInSetlist ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ListPlus className="h-3 w-3" aria-hidden="true" />
                    )}
                    <span>
                      {isSelectedInSetlist
                        ? isMl
                          ? "ചേർത്തു"
                          : "Added"
                        : isMl
                          ? "ചേർക്കുക"
                          : "Add Song"}
                    </span>
                  </button>
                )}
              </div>

              {worshipSetlist.length === 0 ? (
                <p className="text-xs text-[#5B7597] dark:text-[#7E99BC]">
                  {isMl
                    ? "ആരാധന ക്രമത്തിൽ ഗാനങ്ങളില്ല."
                    : "No songs queued yet."}
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="max-h-44 overflow-y-auto divide-y divide-[#1E3A5F]/8 dark:divide-[#93C5FD]/10 rounded-xl border border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-white dark:bg-[#09111E]">
                    {worshipSetlist.map((s, idx) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSetlistSong(s);
                            onClose();
                          }}
                          className="min-w-0 flex-1 flex items-center gap-2 text-left cursor-pointer"
                        >
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] shrink-0">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="truncate font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                            {s.nativeTitle || s.title}
                          </span>
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveSetlist(s.id, "up")}
                            aria-label={`Move ${s.title} up`}
                            className="p-1 rounded text-[#5B7597] hover:text-[#0F213A] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === worshipSetlist.length - 1}
                            onClick={() => onMoveSetlist(s.id, "down")}
                            aria-label={`Move ${s.title} down`}
                            className="p-1 rounded text-[#5B7597] hover:text-[#0F213A] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFromSetlist(s.id)}
                            aria-label={`Remove ${s.title} from setlist`}
                            className="p-1 rounded text-[#5B7597] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onProjectSetlist();
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#1D4ED8]/35 dark:border-[#38BDF8]/35 bg-[#1D4ED8]/[0.08] dark:bg-[#38BDF8]/[0.12] px-3 py-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] hover:bg-[#1D4ED8] hover:text-white dark:hover:bg-[#38BDF8] dark:hover:text-[#071120] cursor-pointer transition-colors"
                  >
                    <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isMl ? "ക്രമം പ്രൊജക്ട് ചെയ്യുക" : "Project Setlist"}</span>
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
