import { useMemo, useRef, useState } from "react";
import { Activity, ListMusic, Minus, Music2, Plus, Radio } from "lucide-react";
import {
  CHURCH_NAME_DISPLAY,
  getProjectorFooterTitle,
  sendRemoteProjectorCommand,
  stripProjectorStanzaNumbers,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../../lib/projector-sync";
import {
  hasChordProMarkers,
  parseChordProSlide,
  recordTapTempo,
  stripChordProChords,
  type TapTempoState,
} from "../../lib/chordpro";
import { computeCapoShapeKey, transposeMusicalKey } from "../../lib/songs-settings";
import { summarizeActivePlanSection } from "../../lib/service-plan";

interface ChordProLyricsBlockProps {
  text: string;
  transposeSteps?: number;
  size?: "stage" | "md" | "compact";
  fontClass?: string;
  uppercaseClass?: string;
}

export function ChordProLyricsBlock({
  text,
  transposeSteps = 0,
  size = "stage",
  fontClass = "font-[family-name:var(--font-sans-ml)]",
  uppercaseClass = "",
}: ChordProLyricsBlockProps) {
  const cleaned = stripProjectorStanzaNumbers(text);
  const parsedLines = useMemo(
    () => parseChordProSlide(cleaned, transposeSteps),
    [cleaned, transposeSteps]
  );

  const lyricSizeClass =
    size === "md"
      ? "text-[clamp(1.2rem,2.3vw,2.1rem)] leading-[1.45]"
      : size === "compact"
        ? "text-sm sm:text-base leading-[1.45]"
        : "text-[clamp(1.45rem,2.9vw,2.75rem)] leading-[1.42]";

  const chordSizeClass =
    size === "md"
      ? "text-xs sm:text-sm"
      : size === "compact"
        ? "text-[11px]"
        : "text-xs sm:text-base";

  return (
    <div className={`space-y-2.5 ${fontClass} ${uppercaseClass}`} data-testid="chordpro-lyrics-block">
      {parsedLines.map((line, lineIdx) => {
        if (!line.hasChords) {
          return (
            <p
              key={lineIdx}
              className={`font-semibold text-white whitespace-pre-wrap ${lyricSizeClass}`}
            >
              {line.plainText || "\u00A0"}
            </p>
          );
        }

        return (
          <div
            key={lineIdx}
            className="flex flex-wrap items-end justify-center gap-x-0.5 leading-none"
          >
            {line.segments.map((seg, segIdx) => (
              <span
                key={segIdx}
                className="inline-flex flex-col items-start justify-end"
              >
                <span
                  className={`font-mono-tabular font-bold tracking-tight text-[#f4cb77] mb-1 ${chordSizeClass} ${
                    seg.chord ? "px-1 rounded bg-amber-400/12 border border-amber-400/25" : "opacity-0 select-none"
                  }`}
                >
                  {seg.chord || "·"}
                </span>
                <span className={`font-semibold text-white whitespace-pre ${lyricSizeClass}`}>
                  {seg.lyric || (seg.chord ? "\u00A0" : "")}
                </span>
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

interface MusicDirectorOutputProps {
  active: ProjectorState;
  activeRoomId: string;
  standalone: boolean;
  sseConnected: boolean;
  hideFullscreenControls?: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onDoubleClickCanvas?: (e: React.MouseEvent<HTMLDivElement>) => void;
  safeIndex: number;
  totalSlides: number;
  primaryText: string;
  secondaryText: string;
  nextPrimaryText: string;
  liveClockStr: string;
  fontClass: string;
  uppercaseClass: string;
  prefersReducedMotion: boolean | null;
  onMusicMetaUpdated?: (patch: {
    transposeSteps?: number;
    songCapo?: number;
    bpm?: number | null;
    bpmPulseEnabled?: boolean;
  }) => void;
}

function getScheduleTitle(item: WorshipScheduleItem): string {
  if (item.kind === "song") return item.song.nativeTitle || item.song.title;
  if (item.kind === "scripture") return item.reference;
  return item.title;
}

export function MusicDirectorOutput({
  active,
  activeRoomId,
  standalone,
  sseConnected,
  hideFullscreenControls = false,
  isFullscreen = false,
  onToggleFullscreen,
  onDoubleClickCanvas,
  safeIndex,
  totalSlides,
  primaryText,
  secondaryText,
  nextPrimaryText,
  liveClockStr,
  fontClass,
  uppercaseClass,
  prefersReducedMotion,
  onMusicMetaUpdated,
}: MusicDirectorOutputProps) {
  const [tapState, setTapState] = useState<TapTempoState>({ taps: [], bpm: active.bpm });
  const [metaBusy, setMetaBusy] = useState(false);
  const lastDispatchedBpmRef = useRef<number | null>(active.bpm);

  const transposeSteps = active.transposeSteps || 0;
  const baseKey = active.songKey?.trim() || "";
  const effectiveKey = baseKey ? transposeMusicalKey(baseKey, transposeSteps) : "";
  const capo = active.songCapo || 0;
  const capoShape = effectiveKey && capo > 0 ? computeCapoShapeKey(effectiveKey, capo) : "";
  const bpm = active.bpm ?? tapState.bpm;
  const planSummary = useMemo(
    () => summarizeActivePlanSection(active.serviceQueue || [], active.activeScheduleId),
    [active.serviceQueue, active.activeScheduleId]
  );

  const rawPrimary = active.slides[safeIndex]?.trim() || "";
  const rawHasChords = hasChordProMarkers(rawPrimary);
  const nextClean = stripChordProChords(nextPrimaryText);

  async function pushMusicMeta(patch: {
    transposeSteps?: number;
    songCapo?: number;
    bpm?: number | null;
    bpmPulseEnabled?: boolean;
  }) {
    onMusicMetaUpdated?.(patch);
    setMetaBusy(true);
    try {
      await sendRemoteProjectorCommand(activeRoomId, {
        type: "set-music-meta",
        ...patch,
      });
    } finally {
      setMetaBusy(false);
    }
  }

  function handleTapTempo() {
    const nextTap = recordTapTempo(tapState, Date.now());
    setTapState(nextTap);
    if (nextTap.bpm !== null && nextTap.bpm !== lastDispatchedBpmRef.current) {
      lastDispatchedBpmRef.current = nextTap.bpm;
      void pushMusicMeta({ bpm: nextTap.bpm, bpmPulseEnabled: true });
    }
  }

  const pulseDurationSec = bpm && bpm > 0 ? Math.max(0.28, 60 / bpm) : null;

  return (
    <div
      data-testid="projector-md-screen"
      onDoubleClick={onDoubleClickCanvas}
      className={`${hideFullscreenControls ? "h-full" : "h-dvh"} w-full bg-[#060911] text-slate-100 flex flex-col justify-between p-4 sm:p-6 gap-3.5 overflow-hidden select-none`}
    >
      {/* Top Music Director Telemetry & Live Key/BPM Controls */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-[#0c121e] px-4 py-3">
        <div className="min-w-0 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#e5b567]">
            <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{CHURCH_NAME_DISPLAY} · Music Director</span>
          </span>

          {planSummary?.sectionLabel && (
            <span className="rounded-md border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-200">
              {planSummary.sectionLabel}
            </span>
          )}

          {totalSlides > 0 && (
            <span className="truncate text-sm font-semibold text-white">
              {getProjectorFooterTitle(active)}
              <span className="ml-2 font-mono-tabular text-amber-300">
                ({String(safeIndex + 1).padStart(2, "0")}/{String(totalSlides).padStart(2, "0")})
              </span>
            </span>
          )}
        </div>

        {/* Key / Transpose / Capo / Tap Beat Bar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 rounded-xl border border-white/12 bg-[#080c15] px-2 py-1 text-xs">
            <span className="text-[10px] uppercase tracking-[0.14em] text-zinc-400 mr-1">Key</span>
            <button
              type="button"
              disabled={metaBusy}
              data-testid="md-transpose-down-btn"
              onClick={() =>
                void pushMusicMeta({ transposeSteps: Math.max(-11, transposeSteps - 1) })
              }
              aria-label="Transpose key down"
              className="rounded p-1 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Minus className="h-3 w-3" aria-hidden="true" />
            </button>
            <span
              data-testid="md-effective-key"
              className="min-w-[3.2rem] text-center font-mono-tabular font-bold text-[#f3cb74]"
            >
              {effectiveKey || (transposeSteps === 0 ? "—" : `${transposeSteps > 0 ? "+" : ""}${transposeSteps}`)}
              {capoShape ? ` (C${capo}:${capoShape})` : capo > 0 ? ` (C${capo})` : ""}
            </span>
            <button
              type="button"
              disabled={metaBusy}
              data-testid="md-transpose-up-btn"
              onClick={() =>
                void pushMusicMeta({ transposeSteps: Math.min(11, transposeSteps + 1) })
              }
              aria-label="Transpose key up"
              className="rounded p-1 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-[#080c15] px-2.5 py-1 text-xs">
            <button
              type="button"
              data-testid="md-tap-bpm-btn"
              onClick={handleTapTempo}
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
            >
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tap Beat</span>
            </button>
            <span className="font-mono-tabular font-bold text-white min-w-[3.6rem] text-right">
              {bpm ? `${bpm} BPM` : "— BPM"}
            </span>
            {pulseDurationSec && active.bpmPulseEnabled !== false && !prefersReducedMotion && (
              <span
                aria-hidden="true"
                style={{
                  animation: `pulse ${pulseDurationSec.toFixed(3)}s ease-in-out infinite`,
                }}
                className="h-2.5 w-2.5 rounded-full bg-emerald-400"
              />
            )}
          </div>

          <span className="font-mono-tabular text-base sm:text-lg font-bold text-white tabular-nums px-1">
            {liveClockStr}
          </span>

          {!hideFullscreenControls && onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              {isFullscreen ? "Exit" : "Fullscreen (F)"}
            </button>
          )}
        </div>
      </header>

      {/* Center Split: Main ChordPro Sheet + Service Plan Flow */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-3.5 overflow-hidden">
        <section className="min-h-0 flex flex-col rounded-2xl border border-slate-800 bg-[#0b111b] px-6 py-5 text-center overflow-y-auto">
          <div className="m-auto w-full max-w-4xl space-y-4">
            <div className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
              <span>Current Chord &amp; Lyric Cue</span>
              <span className="text-zinc-500">·</span>
              <span className="text-zinc-400">Hall: {active.mode.toUpperCase()}</span>
            </div>

            {totalSlides === 0 ? (
              <p className="text-lg text-slate-400">
                Waiting for Console ({!standalone || sseConnected ? `Room ${activeRoomId} Synced` : "Connecting..."})
              </p>
            ) : rawHasChords ? (
              <ChordProLyricsBlock
                text={rawPrimary}
                transposeSteps={transposeSteps}
                size="md"
                fontClass={fontClass}
                uppercaseClass={uppercaseClass}
              />
            ) : (
              <div className="space-y-3">
                {primaryText && (
                  <p
                    className={`whitespace-pre-line font-semibold text-white ${fontClass} ${uppercaseClass} text-[clamp(1.3rem,2.6vw,2.35rem)] leading-[1.4]`}
                  >
                    {primaryText}
                  </p>
                )}
                {secondaryText && (
                  <p className="whitespace-pre-line font-medium text-amber-300/90 text-[clamp(0.95rem,1.6vw,1.35rem)] leading-[1.4] font-[family-name:var(--font-sans-ml)]">
                    {secondaryText}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right Band Rail: Service Flow + Up Next + Booth Cue */}
        <aside className="min-h-0 flex flex-col gap-3 overflow-hidden">
          <div className="rounded-2xl border border-slate-800 bg-[#0c121e] p-3.5 shrink-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300 mb-1">
              Up Next Slide
            </p>
            <p className="whitespace-pre-line text-sm font-medium text-slate-200 line-clamp-3 font-[family-name:var(--font-sans-ml)]">
              {nextClean || "End of current item — watch Band Director cue."}
            </p>
          </div>

          <div className="flex-1 min-h-0 flex flex-col rounded-2xl border border-slate-800 bg-[#0c121e] overflow-hidden">
            <div className="shrink-0 flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-sky-300">
                <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Service Run Sheet</span>
              </span>
              {planSummary && planSummary.totalMinutes > 0 && (
                <span className="font-mono-tabular text-[11px] text-zinc-400">
                  {planSummary.totalMinutes}m
                </span>
              )}
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.06]">
              {(active.serviceQueue || []).length === 0 ? (
                <p className="p-4 text-xs text-slate-400">
                  No service items queued yet.
                </p>
              ) : (
                (active.serviceQueue || []).map((item, idx) => {
                  const isCurrent = item.id === active.activeScheduleId;
                  return (
                    <div
                      key={item.id}
                      className={`px-3.5 py-2.5 text-xs ${
                        isCurrent ? "bg-emerald-500/15 border-l-2 border-emerald-400" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-white">
                          <span className="font-mono-tabular text-zinc-500 mr-1.5">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          {getScheduleTitle(item)}
                        </span>
                        {item.kind === "song" && item.song.key && (
                          <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold text-[#f3cb74]">
                            {item.song.key}
                          </span>
                        )}
                      </div>
                      {item.sectionLabel && (
                        <p className="text-[10px] uppercase tracking-[0.12em] text-sky-300/90 mt-0.5">
                          {item.sectionLabel}
                          {item.plannedMinutes ? ` · ${item.plannedMinutes}m` : ""}
                        </p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div
            className={`shrink-0 rounded-2xl border px-3.5 py-3 ${
              active.stageNote?.trim()
                ? "border-amber-400/55 bg-amber-400/12"
                : "border-slate-800 bg-[#0c121e]"
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                Stage / MD Whisper
              </p>
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[10px] text-zinc-400">
                <Radio className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                {activeRoomId}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-white">
              {active.stageNote?.trim() || "No stage whisper cue right now."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
