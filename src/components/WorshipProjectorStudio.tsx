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
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Locale } from "../types/bible";
import type { SongDetail, SongSummary } from "../types/songs";
import { PROJECTOR_BACKDROPS, ProjectorScreen } from "./ProjectorScreen";
import {
  CHURCH_NAME_DISPLAY,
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
import { useMalayalamFont } from "../hooks/useMalayalamFont";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../lib/malayalam-font";

interface WorshipProjectorStudioProps {
  locale: Locale;
  song: SongDetail;
  initialSlideIndex?: number;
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
  initialSlideIndex = 0,
  setlist,
  onSelectSetlistSong,
  onRemoveFromSetlist,
  onMoveSetlistSong,
  onAddCurrentToSetlist,
  onClose,
}: WorshipProjectorStudioProps) {
  const isMl = locale === "ml";
  const { fontId: malayalamFontId, setMalayalamFont } = useMalayalamFont();

  const [projectorState, setProjectorState] = useState<ProjectorState>(() => {
    const stored = readStoredProjectorState();
    const patch = buildProjectorSongPatch(song);
    const total = Math.max(song.slides.length, song.slidesSecondary.length);
    return {
      ...DEFAULT_PROJECTOR_STATE,
      ...stored,
      ...patch,
      slideIndex: clampSlideIndex(initialSlideIndex, total),
    };
  });

  const [singleFullscreenOpen, setSingleFullscreenOpen] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const fullscreenStageRef = useRef<HTMLDivElement | null>(null);
  const displayMenuRef = useRef<HTMLDivElement | null>(null);

  // Sync whenever song prop or requested initial slide index changes
  useEffect(() => {
    const total = Math.max(song.slides.length, song.slidesSecondary.length);
    setProjectorState((prev) => ({
      ...prev,
      ...buildProjectorSongPatch(song),
      slideIndex: clampSlideIndex(initialSlideIndex, total),
    }));
  }, [song, initialSlideIndex]);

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

  const activeBackdropInfo = useMemo(
    () => PROJECTOR_BACKDROPS.find((b) => b.id === projectorState.backdrop),
    [projectorState.backdrop]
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

  useEffect(() => {
    if (!displayMenuOpen) return;
    function handleOutsidePointerDown(e: PointerEvent) {
      if (
        displayMenuRef.current &&
        !displayMenuRef.current.contains(e.target as Node)
      ) {
        setDisplayMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
  }, [displayMenuOpen]);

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
        if (displayMenuOpen) {
          e.preventDefault();
          setDisplayMenuOpen(false);
        } else if (singleFullscreenOpen) {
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
    displayMenuOpen,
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
      className="fixed inset-0 z-50 h-dvh flex flex-col bg-[#0d121b] text-slate-100 overflow-hidden"
    >
      {/* Top Broadcast Header */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/90 bg-[#121925] px-4 py-2.5 sm:px-5">
        <div className="min-w-[200px] flex-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-400">
            <span>{CHURCH_NAME_DISPLAY}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400 truncate">
              {isMl ? "വർഷിപ്പ് പ്രൊജക്ടർ കൺസോൾ" : "Worship Projector Console"}
            </span>
          </div>
          <h2 className="truncate text-sm sm:text-base font-bold text-white">
            {primaryTitle}
            {song.key ? (
              <span className="ml-2 text-xs font-medium text-slate-400">· Key {song.key}</span>
            ) : null}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          {!isInSetlist && (
            <button
              type="button"
              onClick={onAddCurrentToSetlist}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-500/60 hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ListPlus className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>{isMl ? "+ സെറ്റ്‌ലിസ്റ്റ്" : "+ Setlist"}</span>
            </button>
          )}

          <a
            href="/?projector=1"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="open-projector-window-link"
            className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap shrink-0 transition-colors"
          >
            <Monitor className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
            <span>{isMl ? "പ്രൊജക്ടർ വിൻഡോ" : "Open Projector Output"}</span>
            <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleEnterFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isMl ? "ഫുൾസ്ക്രീൻ (F)" : "Fullscreen (F)"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={isMl ? "പ്രൊജക്ടർ കൺസോൾ അടയ്ക്കുക" : "Close projector console"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer shrink-0 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Clean Stage Modes & Typography Icon Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800/90 bg-[#101621] px-4 py-2 sm:px-5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            title={isMl ? "ലൈവ്" : "Live"}
            aria-label={isMl ? "ലൈവ്" : "Live"}
            aria-pressed={projectorState.mode === "live"}
            onClick={() => updateState((p) => ({ ...p, mode: "live" }))}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "live"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="projector-black-btn"
            title={isMl ? "കറുപ്പ് (B)" : "Black (B)"}
            aria-label={isMl ? "കറുപ്പ് (B)" : "Black (B)"}
            aria-pressed={projectorState.mode === "black"}
            onClick={() =>
              updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "black") }))
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "black"
                ? "bg-rose-600 text-white shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <MonitorOff className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="projector-clear-btn"
            title={isMl ? "വാക്കുകൾ മായ്ക്കുക (C)" : "Clear Text (C)"}
            aria-label={isMl ? "വാക്കുകൾ മായ്ക്കുക (C)" : "Clear Text (C)"}
            aria-pressed={projectorState.mode === "clear"}
            onClick={() =>
              updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "clear") }))
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "clear"
                ? "bg-amber-400 text-slate-950 shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="projector-logo-btn"
            title={isMl ? "ലോഗോ / സ്വാഗതം (L)" : "Logo Screen (L)"}
            aria-label={isMl ? "ലോഗോ / സ്വാഗതം (L)" : "Logo Screen (L)"}
            aria-pressed={projectorState.mode === "logo"}
            onClick={() =>
              updateState((p) => ({ ...p, mode: toggleProjectorMode(p.mode, "logo") }))
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 cursor-pointer transition-colors ${
              projectorState.mode === "logo"
                ? "bg-sky-600 text-white shadow-xs"
                : "border border-slate-700/80 bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div ref={displayMenuRef} className="relative flex items-center">
          <button
            type="button"
            data-testid="projector-display-options-btn"
            title={isMl ? "ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Display options"}
            aria-label={isMl ? "ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Display options"}
            aria-expanded={displayMenuOpen}
            aria-haspopup="true"
            onClick={() => setDisplayMenuOpen((open) => !open)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shrink-0 cursor-pointer transition-colors ${
              displayMenuOpen
                ? "border-sky-400/70 bg-sky-500/20 text-sky-200 shadow-xs"
                : "border-slate-700/80 bg-slate-900/80 text-slate-200 hover:border-slate-500 hover:text-white"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </button>

          {displayMenuOpen && (
            <div
              role="region"
              aria-label={isMl ? "പ്രൊജക്ടർ ഡിസ്പ്ലേ ക്രമീകരണങ്ങൾ" : "Projector display options"}
              data-testid="projector-display-options-panel"
              className="absolute left-0 md:left-auto md:right-0 top-full mt-2 z-30 w-[min(320px,calc(100vw-2rem))] rounded-xl border border-slate-700/90 bg-[#121925]/98 backdrop-blur-xl p-3.5 shadow-2xl space-y-3"
            >
              {hasDualScript && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                    {isMl ? "ലിപി" : "Script"}
                  </p>
                  <div className="inline-flex w-full items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
                    {(
                      [
                        {
                          id: "primary",
                          en: song.category === "malayalam" ? "Malayalam" : "Primary",
                          ml: "മലയാളം",
                        },
                        { id: "both", en: "Both", ml: "രണ്ടും" },
                        { id: "secondary", en: "Manglish", ml: "മംഗ്ലീഷ്" },
                      ] as { id: ProjectorScriptMode; en: string; ml: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateState((p) => ({ ...p, scriptMode: m.id }))}
                        className={`flex-1 rounded-md px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          projectorState.scriptMode === m.id
                            ? "bg-sky-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {isMl ? m.ml : m.en}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {isMl ? "അക്ഷര വലിപ്പം" : "Text Size"}
                </p>
                <div className="inline-flex w-full items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-0.5">
                  {(["sm", "md", "lg", "xl"] as ProjectorTextScale[]).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => updateState((p) => ({ ...p, textScale: sc }))}
                      className={`flex-1 rounded-md px-2 py-1.5 text-[11px] font-mono-tabular font-semibold uppercase whitespace-nowrap cursor-pointer transition-colors ${
                        projectorState.textScale === sc
                          ? "bg-amber-400 text-slate-950"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam Font"}
                </span>
                <select
                  data-testid="projector-ml-font-select"
                  aria-label={isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                  value={malayalamFontId}
                  onChange={(e) => setMalayalamFont(e.target.value as MalayalamFontId)}
                  className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-sky-400 focus:outline-none cursor-pointer"
                >
                  {MALAYALAM_FONT_PRESETS.map((preset) => (
                    <option
                      key={preset.id}
                      value={preset.id}
                      className="bg-[#121925] text-slate-100"
                    >
                      {isMl ? preset.labelMl : preset.labelEn}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3 py-2 text-xs font-semibold text-slate-200 cursor-pointer hover:border-slate-600">
                <span>{isMl ? "സ്ലൈഡ് നമ്പർ കാണിക്കുക" : "Show Slide #"}</span>
                <input
                  type="checkbox"
                  checked={projectorState.showSlideCounter}
                  onChange={(e) =>
                    updateState((p) => ({ ...p, showSlideCounter: e.target.checked }))
                  }
                  className="accent-sky-400 rounded cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5 pt-1 border-t border-slate-800/90">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  {isMl ? "ചർച്ച് വെൽക്കം തലക്കെട്ട് (Logo Screen)" : "Church Welcome Header (Logo Screen)"}
                </span>
                <input
                  type="text"
                  data-testid="projector-church-header-input"
                  value={projectorState.churchHeader}
                  onChange={(e) =>
                    updateState((p) => ({ ...p, churchHeader: e.target.value }))
                  }
                  placeholder={CHURCH_NAME_DISPLAY}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#0d121b] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      {/* Balanced Two-Column Workspace */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-3.5 p-3.5 sm:p-4 overflow-y-auto lg:overflow-hidden">
        {/* Left Column: Clickable Slide Cues + Bottom Transport */}
        <div className="lg:min-h-0 flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#121925] p-3.5">
          <div className="shrink-0 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold uppercase tracking-[0.12em] text-slate-300">
              {isMl
                ? `സ്ലൈഡുകൾ (${totalSlides})`
                : `Slide Cues (${totalSlides})`}
            </span>
          </div>

          <div className="max-h-[260px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 content-start">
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
                    className={`group text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-start gap-2 ${
                      active
                        ? "border-sky-400 bg-[#1a2940] shadow-[0_0_0_1px_rgba(56,189,248,0.35)]"
                        : "border-slate-800 bg-[#161f2e] hover:border-slate-600 hover:bg-[#1a2436]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-tabular text-xs font-bold ${
                          active ? "text-sky-300" : "text-slate-400"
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
                        <p className="whitespace-pre-line text-sm font-medium leading-snug text-slate-100 scripture-ml line-clamp-4">
                          {primary}
                        </p>
                      )}
                      {secondary && (
                        <p className="whitespace-pre-line text-xs leading-snug text-slate-400 line-clamp-3">
                          {secondary}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Transport Bar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
            <button
              type="button"
              data-testid="projector-prev-slide-btn"
              disabled={safeSlideIndex <= 0}
              onClick={() => handleStepSlide(-1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-35 whitespace-nowrap cursor-pointer transition-colors"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>{isMl ? "മുമ്പത്തെ" : "Previous"}</span>
            </button>

            <div className="flex items-center gap-3">
              <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-slate-300 tabular-nums">
                {String(safeSlideIndex + 1).padStart(2, "0")} /{" "}
                {String(totalSlides).padStart(2, "0")}
              </span>
              {nextSetlistSong && (
                <button
                  type="button"
                  onClick={() => onSelectSetlistSong(nextSetlistSong)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 whitespace-nowrap cursor-pointer transition-colors"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-35 whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>{isMl ? "അടുത്തത്" : "Next Slide"}</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Control Inspector: Live Monitor + Backdrop Grid + Setlist */}
        <aside className="min-h-0 flex flex-col gap-3 lg:overflow-y-auto pr-0.5">
          {/* 1. Live Output Monitor */}
          <div className="rounded-xl border border-slate-800 bg-[#121925] p-3 space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-sky-400">
                {isMl ? "തത്സമയ പ്രൊജക്ടർ പ്രദർശനം" : "Live Output Monitor"}
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold uppercase text-emerald-400">
                {projectorState.mode}
              </span>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-lg border border-slate-700/80 bg-black shadow-inner">
              <ProjectorScreen state={projectorState} embedded />
            </div>
          </div>

          {/* 2. Organized Projector Backgrounds Grid (6x2) */}
          <div className="rounded-xl border border-slate-800 bg-[#121925] p-3 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-sky-400">
                {isMl ? "പശ്ചാത്തലങ്ങൾ" : "Projector Backdrops"}
              </span>
              <span className="truncate text-[11px] font-medium text-slate-300">
                {isMl ? activeBackdropInfo?.labelMl : activeBackdropInfo?.labelEn}
              </span>
            </div>

            <div
              role="group"
              aria-label={isMl ? "പ്രൊജക്ടർ പശ്ചാത്തലം" : "Projector backdrop theme"}
              className="grid grid-cols-6 gap-1.5"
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
                    className={`relative aspect-video w-full overflow-hidden rounded-md border ${b.swatchClass} cursor-pointer transition-all ${
                      selected
                        ? "ring-2 ring-amber-400 scale-[1.03]"
                        : "opacity-80 hover:opacity-100 hover:border-slate-400"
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
          </div>

          {/* 3. Compact Worship Service Setlist Queue */}
          <div className="flex flex-col rounded-xl border border-slate-800 bg-[#121925] overflow-hidden shrink-0 lg:flex-1 lg:min-h-[120px]">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-3 py-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.12em] text-sky-400">
                {isMl ? `ആരാധന ക്രമം (${setlist.length})` : `Service Setlist (${setlist.length})`}
              </span>
              {!isInSetlist && (
                <button
                  type="button"
                  onClick={onAddCurrentToSetlist}
                  className="text-[11px] font-semibold text-amber-300 hover:underline cursor-pointer"
                >
                  {isMl ? "+ ഇപ്പോൾ ഉള്ളത് ചേർക്കുക" : "+ Add Current"}
                </button>
              )}
            </div>

            <div className="overflow-y-auto divide-y divide-slate-800/80">
              {setlist.length === 0 ? (
                <div className="px-3 py-3 text-xs text-slate-400">
                  {isMl
                    ? "ഗാനങ്ങൾ ക്രമീകരിക്കാൻ മുകളിലുള്ള + സെറ്റ്‌ലിസ്റ്റ് അമർത്തുക."
                    : "Click + Setlist to queue multiple worship songs in order."}
                </div>
              ) : (
                setlist.map((item, idx) => {
                  const isCurrent = item.id === song.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                        isCurrent ? "bg-[#1a2940]" : "hover:bg-slate-800/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectSetlistSong(item)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p
                          className={`truncate font-semibold ${
                            isCurrent ? "text-sky-300" : "text-slate-100"
                          }`}
                        >
                          {idx + 1}. {item.nativeTitle || item.title}
                        </p>
                        {item.nativeTitle && item.nativeTitle !== item.title && (
                          <p className="truncate text-[11px] text-slate-400">{item.title}</p>
                        )}
                      </button>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveSetlistSong(item.id, "up")}
                          aria-label="Move song up"
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === setlist.length - 1}
                          onClick={() => onMoveSetlistSong(item.id, "down")}
                          aria-label="Move song down"
                          className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFromSetlist(item.id)}
                          aria-label="Remove from setlist"
                          className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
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

          {/* Floating Stage Controls Bar */}
          <div className="opacity-85 hover:opacity-100 transition-opacity fixed top-4 right-4 z-50 flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-xs text-white backdrop-blur-md">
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
