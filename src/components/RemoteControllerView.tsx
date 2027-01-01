import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Eraser,
  FileText,
  ListMusic,
  Loader2,
  Lock,
  Minus,
  MonitorOff,
  Moon,
  Music,
  Music2,
  Play,
  Plus,
  Radio,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  SBN_LIVE_THEME_CHANGE_EVENT,
  loadSbnLiveTheme,
  saveSbnLiveTheme,
  toggleSbnLiveTheme,
  type SbnLiveThemeMode,
} from "../lib/sbn-live-theme";
import {
  CHURCH_NAME_DISPLAY,
  clampSlideIndex,
  formatCountdownRemaining,
  formatSpeakerTimer,
  getNextScheduleItem,
  getOrCreateProjectorRoomId,
  getProjectorFooterTitle,
  getSlideCountFromState,
  readStoredProjectorState,
  sanitizeProjectorRoomId,
  sendRemoteProjectorCommand,
  stripProjectorStanzaNumbers,
  subscribeProjectorState,
  type ProjectorRemoteCommand,
  type ProjectorState,
  type WorshipScheduleItem,
} from "../lib/projector-sync";
import { fetchSongDetailOfflineAware } from "../lib/local-api";
import {
  hasChordProMarkers,
  recordTapTempo,
  stripChordProChords,
  type TapTempoState,
} from "../lib/chordpro";
import { computeCapoShapeKey, transposeMusicalKey } from "../lib/songs-settings";
import { ChordProLyricsBlock } from "./projector/MusicDirectorOutput";

interface RemoteControllerViewProps {
  initialRoomId?: string;
  embeddedPreview?: boolean;
}

type RemoteTab = "live" | "queue";
type QueueFilter = "all" | "song" | "scripture";

function getQueueItemTitle(item: WorshipScheduleItem): string {
  if (item.kind === "song") {
    return item.song.nativeTitle || item.song.title;
  }
  if (item.kind === "scripture") {
    return item.reference;
  }
  return item.title;
}

function getQueueItemSubtitle(item: WorshipScheduleItem): string {
  if (item.kind === "song") {
    if (item.song.nativeTitle && item.song.nativeTitle !== item.song.title) {
      return `${item.song.title} · ${item.song.slideCount} slides`;
    }
    return `Song · ${item.song.slideCount} slides`;
  }
  if (item.kind === "scripture") {
    return `Bible · ${item.versionLabel || "WEB"} · ${item.slides.length} slides`;
  }
  return `Note · ${item.slides.length} slides`;
}

function isQueueItemActive(item: WorshipScheduleItem, state: ProjectorState): boolean {
  if (state.activeScheduleId) {
    return state.activeScheduleId === item.id;
  }
  if (item.kind === "song" && state.contentKind === "song") {
    return state.songId === item.song.id;
  }
  if (item.kind === "scripture" && state.contentKind === "scripture") {
    return state.songTitle === item.reference;
  }
  if (item.kind === "custom" && state.contentKind === "custom") {
    return state.songTitle === item.title;
  }
  return false;
}

export function RemoteControllerView({
  initialRoomId,
  embeddedPreview = false,
}: RemoteControllerViewProps = {}) {
  const [roomId, setRoomId] = useState<string>(
    () => sanitizeProjectorRoomId(initialRoomId) || getOrCreateProjectorRoomId()
  );
  const [roomInput, setRoomInput] = useState("");
  const [liveState, setLiveState] = useState<ProjectorState>(() =>
    readStoredProjectorState(
      sanitizeProjectorRoomId(initialRoomId) || getOrCreateProjectorRoomId()
    )
  );
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [projectingItemId, setProjectingItemId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [remoteTab, setRemoteTab] = useState<RemoteTab>("live");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");
  const [showBandChords, setShowBandChords] = useState(true);
  const [tapState, setTapState] = useState<TapTempoState>({ taps: [], bpm: null });
  const [remoteTheme, setRemoteTheme] = useState<SbnLiveThemeMode>(() => loadSbnLiveTheme("dark"));
  const isLight = remoteTheme === "light";

  useEffect(() => {
    const onThemeSync = (event: Event) => {
      const next = (event as CustomEvent<SbnLiveThemeMode>).detail;
      if (next === "light" || next === "dark") {
        setRemoteTheme(next);
      }
    };
    window.addEventListener(SBN_LIVE_THEME_CHANGE_EVENT, onThemeSync);
    return () => window.removeEventListener(SBN_LIVE_THEME_CHANGE_EVENT, onThemeSync);
  }, []);

  function handleToggleRemoteTheme() {
    const next = toggleSbnLiveTheme(remoteTheme);
    setRemoteTheme(next);
    saveSbnLiveTheme(next);
  }

  useEffect(() => {
    setLiveState(readStoredProjectorState(roomId));
    return subscribeProjectorState(
      (next) => {
        setLiveState(next);
        setStatusError(null);
      },
      roomId,
      setConnected,
      "remote"
    );
  }, [roomId]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const totalSlides = getSlideCountFromState(liveState);
  const safeIndex = clampSlideIndex(liveState.slideIndex, totalSlides);
  const isScripture = liveState.contentKind === "scripture";
  const rawCurrent =
    liveState.slides[safeIndex]?.trim() || liveState.slidesSecondary[safeIndex]?.trim() || "";
  const currentHasChords = !isScripture && hasChordProMarkers(rawCurrent);
  const currentText = isScripture
    ? rawCurrent
    : stripChordProChords(stripProjectorStanzaNumbers(rawCurrent));
  const rawNext =
    safeIndex + 1 < totalSlides
      ? liveState.slides[safeIndex + 1]?.trim() || liveState.slidesSecondary[safeIndex + 1]?.trim() || ""
      : "";
  const nextText = rawNext
    ? isScripture
      ? rawNext
      : stripChordProChords(stripProjectorStanzaNumbers(rawNext))
    : "";
  const speakerTimer = formatSpeakerTimer(liveState.speakerTimerEndsAt, nowMs);
  const countdownText = formatCountdownRemaining(liveState.countdownEndsAt, nowMs);
  const isLocked = liveState.remoteControlEnabled === false;
  const transposeSteps = liveState.transposeSteps || 0;
  const baseKey = liveState.songKey?.trim() || "";
  const effectiveKey = baseKey ? transposeMusicalKey(baseKey, transposeSteps) : "";
  const capo = liveState.songCapo || 0;
  const capoShape = effectiveKey && capo > 0 ? computeCapoShapeKey(effectiveKey, capo) : "";
  const displayBpm = liveState.bpm ?? tapState.bpm;

  const serviceQueue = liveState.serviceQueue || [];
  const songCount = useMemo(
    () => serviceQueue.filter((item) => item.kind === "song").length,
    [serviceQueue]
  );
  const verseCount = useMemo(
    () => serviceQueue.filter((item) => item.kind === "scripture").length,
    [serviceQueue]
  );
  const filteredQueue = useMemo(() => {
    if (queueFilter === "all") return serviceQueue;
    return serviceQueue.filter((item) => item.kind === queueFilter);
  }, [serviceQueue, queueFilter]);
  const nextQueueItem = useMemo(
    () => getNextScheduleItem(serviceQueue, liveState.activeScheduleId),
    [serviceQueue, liveState.activeScheduleId]
  );

  async function dispatchCommand(command: ProjectorRemoteCommand): Promise<boolean> {
    setSending(true);
    setStatusError(null);
    const res = await sendRemoteProjectorCommand(roomId, command);
    setSending(false);
    if (!res.ok) {
      setStatusError(res.error || "Unable to reach booth.");
      return false;
    }
    if (res.state) {
      setLiveState(res.state);
    }
    return true;
  }

  async function handleProjectQueueItem(item: WorshipScheduleItem) {
    if (isLocked || sending) return;
    setProjectingItemId(item.id);
    setStatusError(null);
    let ok = await dispatchCommand({ type: "project-schedule-item", itemId: item.id });
    // If offline/local fallback could not resolve catalog song lyrics on server, fetch offline cache
    if (!ok && item.kind === "song" && item.song.id > 0 && !item.slides?.length) {
      try {
        const detail = await fetchSongDetailOfflineAware(item.song.id);
        ok = await dispatchCommand({
          type: "project-schedule-item",
          itemId: item.id,
          songDetail: detail,
        });
      } catch {
        // Keep statusError from dispatchCommand
      }
    }
    setProjectingItemId(null);
    if (ok) {
      setRemoteTab("live");
    }
  }

  function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    const clean = sanitizeProjectorRoomId(roomInput.toUpperCase());
    if (!clean) {
      setStatusError("Enter a valid 4-character Room Code.");
      return;
    }
    setStatusError(null);
    setRoomInput("");
    setRoomId(clean);
    try {
      window.history.replaceState(null, "", `/?remote=1&room=${encodeURIComponent(clean)}`);
    } catch {
      // Ignore URL update restriction
    }
  }

  return (
    <div
      data-testid="projector-remote-view"
      className={`sbn-live-remote ${embeddedPreview ? "min-h-full" : "min-h-dvh"} w-full bg-[#070b11] text-slate-100 ${
        isLight ? "sbn-live-light" : ""
      }`}
    >
      <div
        className={`sbn-live-remote-shell ${embeddedPreview ? "min-h-full" : "min-h-dvh"} flex flex-col justify-between p-4 sm:p-6 gap-3.5 max-w-xl mx-auto`}
      >
        {/* Header + Room Status + Live / Service Queue Tab Bar */}
        <header className="rounded-2xl border border-slate-800 bg-[#0d1420] p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-400">
                {CHURCH_NAME_DISPLAY} · Booth Remote
              </p>
              <h1 className="truncate text-base font-bold text-white mt-0.5">
                {getProjectorFooterTitle(liveState) || "Ready for Slides"}
              </h1>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="remote-theme-toggle-btn"
                onClick={handleToggleRemoteTheme}
                aria-label={isLight ? "Switch remote to dark mode" : "Switch remote to light mode"}
                title={isLight ? "Dark Mode" : "Light Mode"}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full border cursor-pointer transition-colors ${
                  isLight
                    ? "border-slate-300 bg-slate-100 text-slate-700 hover:border-sky-500/60 hover:bg-slate-200"
                    : "border-slate-700 bg-slate-800/70 text-slate-200 hover:border-sky-400/50"
                }`}
              >
                {isLight ? (
                  <Moon className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                )}
              </button>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  connected
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-amber-400/40 bg-amber-400/15 text-amber-200"
                }`}
              >
                <Radio className="h-3 w-3" aria-hidden="true" />
                <span>{connected ? roomId : "Connecting"}</span>
              </span>
            </div>
          </div>

          {(speakerTimer || countdownText || liveState.stageNote?.trim()) && (
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/80 text-xs">
              {speakerTimer && (
                <span
                  className={`rounded-md px-2 py-0.5 font-mono-tabular font-bold ${
                    speakerTimer.overtime
                      ? "bg-rose-500/25 text-rose-200 border border-rose-400/40"
                      : "bg-emerald-500/15 text-emerald-200 border border-emerald-400/35"
                  }`}
                >
                  {liveState.speakerTimerLabel || "Timer"}: {speakerTimer.display}
                </span>
              )}
              {countdownText && (
                <span className="rounded-md bg-amber-400/15 border border-amber-400/35 px-2 py-0.5 font-mono-tabular font-bold text-amber-200">
                  ⏱ {countdownText}
                </span>
              )}
              {liveState.stageNote?.trim() && (
                <span className="w-full rounded-lg border border-amber-400/40 bg-amber-400/12 px-2.5 py-1.5 text-xs font-medium text-amber-100">
                  Stage Note: {liveState.stageNote}
                </span>
              )}
            </div>
          )}

          {/* Switch between Live Slide Controls and Full Service Queue */}
          <div
            role="tablist"
            aria-label="Phone remote sections"
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-800 bg-[#080d16] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={remoteTab === "live"}
              data-testid="remote-tab-live"
              onClick={() => setRemoteTab("live")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold cursor-pointer transition-colors ${
                remoteTab === "live"
                  ? "bg-sky-500 text-white shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Live Control</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={remoteTab === "queue"}
              data-testid="remote-tab-queue"
              onClick={() => setRemoteTab("queue")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-bold cursor-pointer transition-colors ${
                remoteTab === "queue"
                  ? "bg-[#d4b47b] text-[#14100b] shadow-sm"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Service Queue ({serviceQueue.length})</span>
            </button>
          </div>
        </header>

        {/* Main Content: Live Slide Controls OR Full Service Queue */}
        <main className="flex-1 flex flex-col gap-3 min-h-0">
          {isLocked && (
            <div
              data-testid="remote-locked-banner"
              className="flex items-center gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
            >
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Booth operator has locked remote slide changes. Ask booth to unlock.</span>
            </div>
          )}

          {statusError && (
            <div className="rounded-xl border border-amber-400/45 bg-amber-400/15 px-3.5 py-2 text-xs font-medium text-amber-100">
              {statusError}
            </div>
          )}

          {remoteTab === "live" ? (
            <>
              {/* Band & Music Controls Bar when presenting songs */}
              {!isScripture && (
                <section
                  data-testid="remote-music-bar"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-400/25 bg-[#0d1420] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-1.5">
                    <Music2 className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <button
                      type="button"
                      disabled={isLocked || sending}
                      onClick={() =>
                        void dispatchCommand({
                          type: "set-music-meta",
                          transposeSteps: Math.max(-11, transposeSteps - 1),
                        })
                      }
                      aria-label="Transpose key down"
                      className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-200 hover:border-[#d4b47b] disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-mono-tabular font-bold text-[#f3cb74] min-w-[2.6rem] text-center">
                      {effectiveKey || `${transposeSteps >= 0 ? "+" : ""}${transposeSteps}`}
                      {capoShape ? ` C${capo}:${capoShape}` : ""}
                    </span>
                    <button
                      type="button"
                      disabled={isLocked || sending}
                      onClick={() =>
                        void dispatchCommand({
                          type: "set-music-meta",
                          transposeSteps: Math.min(11, transposeSteps + 1),
                        })
                      }
                      aria-label="Transpose key up"
                      className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-200 hover:border-[#d4b47b] disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isLocked}
                      data-testid="remote-tap-bpm-btn"
                      onClick={() => {
                        const nextTap = recordTapTempo(tapState, Date.now());
                        setTapState(nextTap);
                        if (nextTap.bpm !== null) {
                          void dispatchCommand({
                            type: "set-music-meta",
                            bpm: nextTap.bpm,
                            bpmPulseEnabled: true,
                          });
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2 py-1 font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40 cursor-pointer"
                    >
                      <Activity className="h-3 w-3" aria-hidden="true" />
                      <span>{displayBpm ? `${displayBpm} BPM` : "Tap BPM"}</span>
                    </button>
                    {currentHasChords && (
                      <button
                        type="button"
                        onClick={() => setShowBandChords((v) => !v)}
                        className={`rounded-lg border px-2 py-1 font-semibold cursor-pointer ${
                          showBandChords
                            ? "border-[#d4b47b] bg-[#d4b47b]/20 text-[#f3cb74]"
                            : "border-slate-700 bg-slate-900 text-slate-400"
                        }`}
                      >
                        Chords
                      </button>
                    )}
                  </div>
                </section>
              )}

              <section className="rounded-2xl border border-sky-500/35 bg-[#101929] p-4 space-y-2 shadow-lg">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]">
                  <span className="text-emerald-400">
                    Current · {liveState.mode.toUpperCase()}
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    {totalSlides > 0 ? `${safeIndex + 1} / ${totalSlides}` : "0 / 0"}
                  </span>
                </div>
                {currentHasChords && showBandChords ? (
                  <div className="min-h-[5.5rem] flex items-center justify-center text-center">
                    <ChordProLyricsBlock
                      text={rawCurrent}
                      transposeSteps={transposeSteps}
                      size="compact"
                    />
                  </div>
                ) : (
                  <p
                    data-testid="remote-current-slide"
                    className="whitespace-pre-line text-lg sm:text-xl font-semibold leading-relaxed text-white font-[family-name:var(--font-sans-ml)] min-h-[5.5rem]"
                  >
                    {currentText || "Waiting for the booth to launch a song or scripture."}
                  </p>
                )}
              </section>

              <section className="rounded-2xl border border-slate-800 bg-[#0d1420] p-3.5 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                  Up Next
                </p>
                <p className="whitespace-pre-line text-sm text-slate-300 line-clamp-3 font-[family-name:var(--font-sans-ml)]">
                  {nextText || "Final slide of current item."}
                </p>
              </section>

              {/* Quick Slide Jump Pills */}
              {totalSlides > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: totalSlides }, (_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLocked || sending}
                      onClick={() => void dispatchCommand({ type: "goto", slideIndex: idx })}
                      className={`h-9 min-w-[38px] rounded-lg border px-2 font-mono-tabular text-xs font-bold cursor-pointer transition-colors disabled:opacity-40 ${
                        idx === safeIndex
                          ? "border-sky-400 bg-sky-500 text-white"
                          : "border-slate-800 bg-[#0d1420] text-slate-300 hover:border-slate-600"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </button>
                  ))}
                </div>
              )}

              {/* Quick Service Queue Jump Bar */}
              {serviceQueue.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="remote-open-queue-btn"
                    onClick={() => setRemoteTab("queue")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4b47b]/35 bg-[#d4b47b]/10 px-3 py-2 text-xs font-semibold text-[#f3dfb6] hover:border-[#d4b47b]/70 cursor-pointer shrink-0"
                  >
                    <ListMusic className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <span>All Queue ({serviceQueue.length})</span>
                  </button>
                  {nextQueueItem && (
                    <button
                      type="button"
                      data-testid="remote-next-queue-item-btn"
                      disabled={isLocked || sending}
                      onClick={() => void handleProjectQueueItem(nextQueueItem)}
                      className="min-w-0 flex-1 inline-flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-[#0d1420] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400/60 disabled:opacity-40 cursor-pointer"
                    >
                      <span className="truncate">
                        Next: {getQueueItemTitle(nextQueueItem)}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <section
              data-testid="remote-service-queue-panel"
              className="flex-1 flex flex-col gap-3 min-h-0"
            >
              {serviceQueue.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: `All (${serviceQueue.length})` },
                      { id: "song", label: `Songs (${songCount})` },
                      { id: "scripture", label: `Verses (${verseCount})` },
                    ] as const
                  ).map(({ id, label }) => {
                    const active = queueFilter === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`remote-queue-filter-${id}`}
                        onClick={() => setQueueFilter(id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          active
                            ? "border-[#d4b47b]/75 bg-[#d4b47b]/20 text-[#f5dfb8]"
                            : "border-slate-800 bg-[#0d1420] text-slate-400 hover:text-white"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}

              {serviceQueue.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-[#0d1420] p-6 text-center space-y-2.5">
                  <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-300">
                    <ListMusic className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="text-sm font-semibold text-white">Service Queue is Empty</p>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
                    Add worship songs or Bible passages to the Service Queue in the booth console and they will appear here automatically.
                  </p>
                </div>
              ) : filteredQueue.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-[#0d1420] p-6 text-center text-xs text-slate-400">
                  No {queueFilter === "song" ? "worship songs" : "Bible verses"} in the Service Queue.
                </div>
              ) : (
                <div className="space-y-2 overflow-y-auto max-h-[54vh] pr-0.5">
                  {filteredQueue.map((item, idx) => {
                    const active = isQueueItemActive(item, liveState);
                    const loadingThis = projectingItemId === item.id;
                    const KindIcon =
                      item.kind === "scripture"
                        ? BookOpen
                        : item.kind === "custom"
                          ? FileText
                          : Music;
                    const iconCls =
                      item.kind === "scripture"
                        ? "border-[#d4b47b]/40 bg-[#d4b47b]/15 text-[#f0d8a8]"
                        : item.kind === "custom"
                          ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                          : "border-sky-400/40 bg-sky-500/15 text-sky-300";

                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`remote-queue-item-${item.id}`}
                        disabled={isLocked || sending}
                        onClick={() => void handleProjectQueueItem(item)}
                        className={`w-full flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left cursor-pointer transition-colors disabled:opacity-50 ${
                          active
                            ? "border-emerald-400/60 bg-gradient-to-r from-emerald-500/15 via-[#101929] to-[#0d1420]"
                            : "border-slate-800 bg-[#0d1420] hover:border-slate-600"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span
                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border shrink-0 ${iconCls}`}
                          >
                            {loadingThis ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <KindIcon className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            {item.sectionLabel && (
                              <span className="inline-block rounded bg-sky-500/18 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-0.5">
                                {item.sectionLabel}
                              </span>
                            )}
                            <p className="truncate text-sm font-bold text-white font-[family-name:var(--font-sans-ml)]">
                              <span className="font-mono-tabular text-slate-500 mr-1.5 text-xs">
                                {String(idx + 1).padStart(2, "0")}
                              </span>
                              {getQueueItemTitle(item)}
                            </p>
                            <p className="truncate text-xs text-slate-400 mt-0.5">
                              {getQueueItemSubtitle(item)}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center gap-1.5">
                          {active ? (
                            <span className="rounded-md border border-emerald-400/45 bg-emerald-500/20 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              LIVE
                            </span>
                          ) : (
                            <span className="rounded-lg bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#14100b]">
                              Project
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </main>

        {/* Footer Controls */}
        <footer className="space-y-3">
          {remoteTab === "live" ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  data-testid="remote-prev-btn"
                  disabled={isLocked || sending || totalSlides === 0 || safeIndex <= 0}
                  onClick={() => void dispatchCommand({ type: "step", delta: -1 })}
                  className="inline-flex h-16 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-[#121a28] text-base font-bold text-slate-100 hover:border-slate-500 disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  data-testid="remote-next-btn"
                  disabled={isLocked || sending || totalSlides === 0 || safeIndex >= totalSlides - 1}
                  onClick={() => void dispatchCommand({ type: "step", delta: 1 })}
                  className="inline-flex h-16 items-center justify-center gap-2 rounded-2xl bg-amber-400 text-base font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-35 cursor-pointer shadow-lg"
                >
                  <span>Next Slide</span>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 text-xs">
                {(
                  [
                    { mode: "live", label: "Live", Icon: Play },
                    { mode: "clear", label: "Clear", Icon: Eraser },
                    { mode: "black", label: "Black", Icon: MonitorOff },
                    { mode: "logo", label: "Logo", Icon: Sparkles },
                  ] as const
                ).map(({ mode, label, Icon }) => {
                  const active = liveState.mode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      disabled={isLocked || sending}
                      onClick={() => void dispatchCommand({ type: "mode", mode })}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border font-semibold cursor-pointer transition-colors disabled:opacity-40 ${
                        active
                          ? "border-sky-400 bg-sky-500/25 text-white"
                          : "border-slate-800 bg-[#0d1420] text-slate-300 hover:border-slate-600"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setRemoteTab("live")}
              className="w-full inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#121a28] text-xs font-bold text-slate-200 hover:border-sky-400/60 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Slide Controls</span>
            </button>
          )}

          <form onSubmit={handleJoinRoom} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              placeholder={`Room: ${roomId} (Switch code)`}
              aria-label="Switch booth room code"
              maxLength={32}
              className="flex-1 rounded-xl border border-slate-800 bg-[#0d1420] px-3 py-2 text-xs font-mono-tabular uppercase text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              Join
            </button>
          </form>
        </footer>
      </div>
    </div>
  );
}
