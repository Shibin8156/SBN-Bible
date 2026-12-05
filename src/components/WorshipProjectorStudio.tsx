import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Eraser,
  ExternalLink,
  ListPlus,
  Maximize2,
  Minimize2,
  Monitor,
  MonitorOff,
  Play,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Locale } from "../types/bible";
import type { SongDetail, SongSummary } from "../types/songs";
import { PROJECTOR_BACKDROPS, ProjectorScreen } from "./ProjectorScreen";
import {
  DEFAULT_PROJECTOR_STATE,
  buildProjectorSongPatch,
  clampSlideIndex,
  getNextSetlistSong,
  getSlideCountFromState,
  publishProjectorState,
  readStoredProjectorState,
  stepProjectorSlide,
  toggleProjectorMode,
  type ProjectorBackdropId,
  type ProjectorScriptMode,
  type ProjectorState,
  type ProjectorTextScale,
} from "../lib/projector-sync";

interface WorshipProjectorStudioProps {
  locale: Locale;
  song: SongDetail;
  setlist: SongSummary[];
  onSelectSetlistSong: (summary: SongSummary) => Promise<void> | void;
  onRemoveFromSetlist: (songId: number) => void;
  onMoveSetlistSong: (songId: number, direction: "up" | "down") => void;
  onAddCurrentToSetlist: () => void;
  onClose: () => void;
}

export function WorshipProjectorStudio({
  locale,
  song,
  setlist,
  onSelectSetlistSong,
  onRemoveFromSetlist,
  onMoveSetlistSong,
  onAddCurrentToSetlist,
  onClose,
}: WorshipProjectorStudioProps) {
  const isMl = locale === "ml";

  const [projectorState, setProjectorState] = useState<ProjectorState>(() => {
    const stored = readStoredProjectorState();
    return {
      ...DEFAULT_PROJECTOR_STATE,
      ...stored,
      ...buildProjectorSongPatch(song),
    };
  });

  const [singleFullscreenOpen, setSingleFullscreenOpen] = useState(false);
  const fullscreenStageRef = useRef<HTMLDivElement | null>(null);

  // Sync whenever song prop changes (e.g., user picked another song from Setlist)
  useEffect(() => {
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorSongPatch(song),
    }));
  }, [song]);

  // Broadcast live projector state to /?projector=1 window & localStorage
  useEffect(() => {
    publishProjectorState(projectorState);
  }, [projectorState]);

  const totalSlides = getSlideCountFromState(projectorState);
  const safeSlideIndex = clampSlideIndex(projectorState.slideIndex, totalSlides);
  const hasDualScript = useMemo(
    () => song.slidesSecondary.some((line) => line.trim().length > 0),
    [song.slidesSecondary]
  );

  const isInSetlist = useMemo(
    () => setlist.some((item) => item.id === song.id),
    [setlist, song.id]
  );

  const nextSetlistSong = useMemo(
    () => getNextSetlistSong(setlist, song.id),
    [setlist, song.id]
  );

  const updateState = useCallback(
    (updater: (prev: ProjectorState) => ProjectorState) => {
      setProjectorState((prev) => ({
        ...updater(prev),
        updatedAt: Date.now(),
      }));
    },
    []
  );

  const handleGoToSlide = useCallback(
    (index: number) => {
      updateState((prev) => ({
        ...prev,
        slideIndex: clampSlideIndex(index, getSlideCountFromState(prev)),
        mode: "live",
      }));
    },
    [updateState]
  );

  const handleStepSlide = useCallback(
    (delta: number) => {
      setProjectorState((prev) => stepProjectorSlide(prev, delta));
    },
    []
  );

  const handleEnterFullscreen = useCallback(() => {
    setSingleFullscreenOpen(true);
    window.setTimeout(() => {
      const el = fullscreenStageRef.current;
      if (el && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          // CSS fixed-viewport stage remains active as seamless fallback
        });
      }
    }, 20);
  }, []);

  const handleExitFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    setSingleFullscreenOpen(false);
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setSingleFullscreenOpen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Worship Operator Keyboard Shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        handleStepSlide(1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        handleStepSlide(-1);
      } else if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          mode: toggleProjectorMode(prev.mode, "black"),
        }));
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          mode: toggleProjectorMode(prev.mode, "clear"),
        }));
      } else if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        updateState((prev) => ({
          ...prev,
          mode: toggleProjectorMode(prev.mode, "logo"),
        }));
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        if (singleFullscreenOpen) {
          handleExitFullscreen();
        } else {
          handleEnterFullscreen();
        }
      } else if (e.key === "Escape") {
        if (singleFullscreenOpen) {
          e.preventDefault();
          handleExitFullscreen();
        } else {
          onClose();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleStepSlide,
    updateState,
    singleFullscreenOpen,
    handleEnterFullscreen,
    handleExitFullscreen,
    onClose,
  ]);

  const primaryTitle =
    song.nativeTitle && song.nativeTitle !== song.title
      ? `${song.nativeTitle} · ${song.title}`
      : song.title;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMl ? "ചർച്ച് പ്രൊജക്ടർ കൺസോൾ" : "Church Worship Projector Console"}
      className="fixed inset-0 z-50 h-dvh flex flex-col bg-[#14110f] text-[#f4efe6] overflow-hidden"
    >
      {/* Top Operator Bar */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#1a1612] px-4 py-2.5 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e2c287]">
            {isMl ? "സഭാ ആരാധന പ്രൊജക്ടർ കൺസോൾ" : "Church Worship Projector Console"}
          </p>
          <h2 className="truncate text-sm sm:text-base font-bold text-[#faf7f2]">
            {primaryTitle}
            {song.key ? (
              <span className="ml-2 text-xs font-medium text-[#b7ac9e]">· Key {song.key}</span>
            ) : null}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isInSetlist && (
            <button
              type="button"
              onClick={onAddCurrentToSetlist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold text-[#f4efe6] hover:bg-white/14 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ListPlus className="h-3.5 w-3.5 text-[#e2c287]" aria-hidden="true" />
              <span>{isMl ? "സെറ്റ്‌ലിസ്റ്റിലേക്ക് ചേർക്കുക" : "+ Setlist"}</span>
            </button>
          )}

          <a
            href="/?projector=1"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-projector-window-link"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4b47b]/45 bg-[#292014] px-3 py-1.5 text-xs font-semibold text-[#f2d9a8] hover:bg-[#362a1a] whitespace-nowrap shrink-0"
          >
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "പ്രൊജക്ടർ വിൻഡോ" : "Open Projector Output"}</span>
            <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleEnterFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-xs font-semibold text-[#12100e] hover:brightness-105 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "ഫുൾസ്ക്രീൻ (F)" : "Fullscreen (F)"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "പ്രൊജക്ടർ കൺസോൾ അടയ്ക്കുക" : "Close projector console"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/8 text-[#f4efe6] hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Stage Controls & Theme Strip */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#171310] px-4 py-2 sm:px-6 text-xs">
        {/* Display Modes */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => updateState((p) => ({ ...p, mode: "live" }))}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "live"
                ? "bg-emerald-600 text-white"
                : "border border-white/15 bg-white/6 text-[#e7dfd3] hover:bg-white/12"
            }`}
          >
            <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
            <span>{isMl ? "ലൈവ്" : "Live"}</span>
          </button>

          <button
            type="button"
            data-testid="projector-black-btn"
            onClick={() =>
              updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "black") }))
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "black"
                ? "bg-rose-600 text-white"
                : "border border-white/15 bg-white/6 text-[#e7dfd3] hover:bg-white/12"
            }`}
          >
            <MonitorOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "കറുപ്പ് (B)" : "Black (B)"}</span>
          </button>

          <button
            type="button"
            data-testid="projector-clear-btn"
            onClick={() =>
              updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "clear") }))
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "clear"
                ? "bg-amber-500 text-[#12100e]"
                : "border border-white/15 bg-white/6 text-[#e7dfd3] hover:bg-white/12"
            }`}
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "വാക്കുകൾ മായ്ക്കുക (C)" : "Clear Text (C)"}</span>
          </button>

          <button
            type="button"
            data-testid="projector-logo-btn"
            onClick={() =>
              updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "logo") }))
            }
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "logo"
                ? "bg-[#295173] text-white"
                : "border border-white/15 bg-white/6 text-[#e7dfd3] hover:bg-white/12"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "ലോഗോ / സ്വാഗതം (L)" : "Logo (L)"}</span>
          </button>
        </div>

        {/* Script, Font Scale, Counter, Backdrops */}
        <div className="flex flex-wrap items-center gap-2">
          {hasDualScript && (
            <div className="inline-flex items-center rounded-lg border border-white/12 bg-white/5 p-0.5">
              {(
                [
                  { id: "both", en: "Both", ml: "രണ്ടും" },
                  { id: "primary", en: "Native", ml: "ലിപി" },
                  { id: "secondary", en: "Manglish", ml: "മംഗ്ലീഷ്" },
                ] as { id: ProjectorScriptMode; en: string; ml: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateState((p) => ({ ...p, scriptMode: m.id }))}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    projectorState.scriptMode === m.id
                      ? "bg-[#d4b47b] text-[#12100e]"
                      : "text-[#cfc7bc] hover:text-white"
                  }`}
                >
                  {isMl ? m.ml : m.en}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex items-center rounded-lg border border-white/12 bg-white/5 p-0.5">
            {(["sm", "md", "lg", "xl"] as ProjectorTextScale[]).map((sc) => (
              <button
                key={sc}
                type="button"
                onClick={() => updateState((p) => ({ ...p, textScale: sc }))}
                className={`rounded-md px-2 py-1 text-[11px] font-mono-tabular font-semibold uppercase whitespace-nowrap shrink-0 cursor-pointer ${
                  projectorState.textScale === sc
                    ? "bg-[#d4b47b] text-[#12100e]"
                    : "text-[#cfc7bc] hover:text-white"
                }`}
              >
                {sc}
              </button>
            ))}
          </div>

          {/* Theme Backdrops */}
          <div
            role="group"
            aria-label={isMl ? "പ്രൊജക്ടർ പശ്ചാത്തലം" : "Projector backdrop theme"}
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/12 bg-white/5 px-1.5 py-1"
          >
            {PROJECTOR_BACKDROPS.map((b) => {
              const selected = projectorState.backdrop === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  title={isMl ? b.labelMl : b.labelEn}
                  aria-label={isMl ? b.labelMl : b.labelEn}
                  aria-pressed={selected}
                  onClick={() =>
                    updateState((p) => ({ ...p, backdrop: b.id as ProjectorBackdropId }))
                  }
                  className={`relative h-6 w-8 overflow-hidden rounded-md border ${b.swatchClass} cursor-pointer transition-transform ${
                    selected ? "ring-2 ring-[#e2c287] scale-105" : "opacity-80 hover:opacity-100"
                  }`}
                >
                  {b.image && (
                    <img
                      src={b.image}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#cfc7bc] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={projectorState.showSlideCounter}
              onChange={(e) =>
                updateState((p) => ({ ...p, showSlideCounter: e.target.checked }))
              }
              className="accent-[#d4b47b] rounded cursor-pointer"
            />
            <span>{isMl ? "സ്ലൈഡ് നമ്പർ" : "Slide #"}</span>
          </label>
        </div>
      </div>

      {/* Main Split Workspace: Clickable Slide Grid (Left) + Live 16:9 Output & Setlist (Right) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-4 p-4 sm:p-5 overflow-y-auto lg:overflow-hidden">
        {/* Left: Slide Cues Grid + Transport Footer */}
        <div className="min-h-0 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-xs text-[#b7ac9e]">
            <span className="font-semibold uppercase tracking-[0.12em]">
              {isMl
                ? `സ്ലൈഡുകൾ തിരഞ്ഞെടുക്കുക (${totalSlides})`
                : `Click Slide to Project (${totalSlides})`}
            </span>
            <span className="hidden sm:inline font-mono-tabular text-[11px] text-[#9b9083]">
              Keys: ←/→ Slides · B Black · C Clear · L Logo · F Fullscreen
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {Array.from({ length: totalSlides }, (_, idx) => {
                const active = idx === safeSlideIndex && projectorState.mode === "live";
                const primary = projectorState.slides[idx]?.trim() || "";
                const secondary = projectorState.slidesSecondary[idx]?.trim() || "";

                return (
                  <button
                    key={idx}
                    type="button"
                    data-testid={`projector-slide-card-${idx}`}
                    onClick={() => handleGoToSlide(idx)}
                    className={`group text-left rounded-xl border p-3.5 transition-colors cursor-pointer flex flex-col justify-start gap-2 ${
                      active
                        ? "border-[#e2c287] bg-[#2a2117] ring-1 ring-[#e2c287]/60"
                        : "border-white/10 bg-[#1b1714] hover:border-white/25 hover:bg-[#221d18]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-tabular text-xs font-bold ${
                          active ? "text-[#f2d9a8]" : "text-[#9c9184]"
                        }`}
                      >
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {active && (
                        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                          LIVE
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {primary && (
                        <p className="whitespace-pre-line text-sm font-semibold leading-snug text-[#f4efe6] scripture-serif-ml line-clamp-4">
                          {primary}
                        </p>
                      )}
                      {secondary && (
                        <p className="whitespace-pre-line text-xs leading-snug text-[#c8beae] line-clamp-3">
                          {secondary}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transport Controls */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1a1612] px-3.5 py-2.5">
            <button
              type="button"
              data-testid="projector-prev-slide-btn"
              disabled={safeSlideIndex <= 0}
              onClick={() => handleStepSlide(-1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-4 py-2 text-xs sm:text-sm font-semibold text-[#f4efe6] hover:bg-white/14 disabled:opacity-35 whitespace-nowrap cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isMl ? "മുമ്പത്തെ" : "Previous"}</span>
            </button>

            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#d9d0c3] tabular-nums">
                {String(safeSlideIndex + 1).padStart(2, "0")} /{" "}
                {String(totalSlides).padStart(2, "0")}
              </span>
              {nextSetlistSong && (
                <button
                  type="button"
                  onClick={() => onSelectSetlistSong(nextSetlistSong)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#d4b47b]/40 bg-[#2a2117] px-3 py-1.5 text-xs font-semibold text-[#f2d9a8] hover:bg-[#382b1d] whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {isMl ? "അടുത്ത ഗാനം:" : "Next Song:"}{" "}
                    {nextSetlistSong.nativeTitle || nextSetlistSong.title}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              data-testid="projector-next-slide-btn"
              disabled={safeSlideIndex >= totalSlides - 1}
              onClick={() => handleStepSlide(1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-4 py-2 text-xs sm:text-sm font-semibold text-[#12100e] hover:brightness-105 disabled:opacity-35 whitespace-nowrap cursor-pointer"
            >
              <span>{isMl ? "അടുത്തത്" : "Next Slide"}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Rail: Live 16:9 Projector Monitor + Church Header + Service Setlist */}
        <aside className="min-h-0 flex flex-col gap-3 lg:overflow-y-auto">
          <div className="rounded-xl border border-white/12 bg-[#1a1612] p-3 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-[#d4b47b]">
                {isMl ? "പ്രൊജക്ടർ തത്സമയ പ്രദർശനം" : "Live Output Monitor"}
              </span>
              <span className="font-mono-tabular text-[11px] uppercase text-[#b7ac9e]">
                {projectorState.mode}
              </span>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-lg border border-white/15 bg-black shadow-inner">
              <ProjectorScreen state={projectorState} embedded />
            </div>

            <div className="pt-1">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#b7ac9e]">
                  {isMl ? "ചർച്ച് വെൽക്കം തലക്കെട്ട് (Logo Screen)" : "Church Welcome Header (Logo Screen)"}
                </span>
                <input
                  type="text"
                  value={projectorState.churchHeader}
                  onChange={(e) =>
                    updateState((p) => ({ ...p, churchHeader: e.target.value }))
                  }
                  placeholder="Grace Fellowship Church"
                  className="w-full rounded-lg border border-white/14 bg-[#110e0c] px-2.5 py-1.5 text-xs text-[#f4efe6] placeholder:text-[#786e62] focus:border-[#d4b47b] focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Worship Service Setlist Queue */}
          <div className="flex-1 min-h-[180px] flex flex-col rounded-xl border border-white/12 bg-[#1a1612] overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3.5 py-2.5 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-[#d4b47b]">
                {isMl ? `ആരാധന ക്രമം (${setlist.length})` : `Service Setlist (${setlist.length})`}
              </span>
              {!isInSetlist && (
                <button
                  type="button"
                  onClick={onAddCurrentToSetlist}
                  className="text-[11px] font-semibold text-[#f2d9a8] hover:underline cursor-pointer"
                >
                  {isMl ? "+ ഇപ്പോൾ ഉള്ളത് ചേർക്കുക" : "+ Add Current"}
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/8">
              {setlist.length === 0 ? (
                <div className="p-4 text-xs text-[#9c9184] space-y-1">
                  <p className="font-semibold text-[#e6ddd0]">
                    {isMl ? "സെറ്റ്‌ലിസ്റ്റ് ശൂന്യമാണ്" : "No songs in setlist yet"}
                  </p>
                  <p>
                    {isMl
                      ? "ആരാധനയ്ക്കിടെ വേഗത്തിൽ മാറാൻ ഗാനങ്ങൾ സെറ്റ്‌ലിസ്റ്റിലേക്ക് ചേർക്കുക."
                      : "Add songs from the catalog or click + Setlist above to cue multiple songs in order."}
                  </p>
                </div>
              ) : (
                setlist.map((item, idx) => {
                  const isCurrent = item.id === song.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                        isCurrent ? "bg-[#2a2117]" : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSetlistSong(item)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p
                          className={`truncate font-semibold ${
                            isCurrent ? "text-[#f2d9a8]" : "text-[#f4efe6]"
                          }`}
                        >
                          {idx + 1}. {item.nativeTitle || item.title}
                        </p>
                        {item.nativeTitle && item.nativeTitle !== item.title && (
                          <p className="truncate text-[11px] text-[#a99e90]">{item.title}</p>
                        )}
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveSetlistSong(item.id, "up")}
                          aria-label="Move song up"
                          className="p-1 text-[#b7ac9e] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === setlist.length - 1}
                          onClick={() => onMoveSetlistSong(item.id, "down")}
                          aria-label="Move song down"
                          className="p-1 text-[#b7ac9e] hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFromSetlist(item.id)}
                          aria-label="Remove from setlist"
                          className="p-1 text-[#b7ac9e] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Single-Screen Fullscreen Presentation Stage (works both via Fullscreen API & CSS viewport overlay) */}
      {singleFullscreenOpen && (
        <div
          ref={fullscreenStageRef}
          className="fixed inset-0 z-[70] h-dvh w-screen bg-black overflow-hidden"
        >
          <ProjectorScreen state={projectorState} />

          {/* Floating Stage Controls Bar (subtle hover/focus on desktop, always tappable at bottom corner) */}
          <div className="opacity-85 hover:opacity-100 transition-opacity fixed bottom-4 right-4 z-50 flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/75 px-2.5 py-1.5 text-xs text-white backdrop-blur-md">
            <button
              type="button"
              disabled={safeSlideIndex <= 0}
              onClick={() => handleStepSlide(-1)}
              className="rounded-lg px-2 py-1 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono-tabular tabular-nums px-1 text-[11px]">
              {safeSlideIndex + 1}/{totalSlides}
            </span>
            <button
              type="button"
              disabled={safeSlideIndex >= totalSlides - 1}
              onClick={() => handleStepSlide(1)}
              className="rounded-lg px-2 py-1 hover:bg-white/15 disabled:opacity-35 cursor-pointer"
              aria-label="Next slide"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "black") }))
              }
              className={`rounded-lg px-2 py-1 font-semibold cursor-pointer ${
                projectorState.mode === "black" ? "bg-rose-600" : "hover:bg-white/15"
              }`}
            >
              B
            </button>
            <button
              type="button"
              onClick={handleExitFullscreen}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25 cursor-pointer"
            >
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Esc</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
