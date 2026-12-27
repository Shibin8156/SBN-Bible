import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eraser,
  Lock,
  MonitorOff,
  Play,
  Radio,
  Sparkles,
} from "lucide-react";
import {
  CHURCH_NAME_DISPLAY,
  DEFAULT_PROJECTOR_STATE,
  clampSlideIndex,
  formatCountdownRemaining,
  formatSpeakerTimer,
  getOrCreateProjectorRoomId,
  getProjectorFooterTitle,
  getSlideCountFromState,
  readStoredProjectorState,
  sanitizeProjectorRoomId,
  sendRemoteProjectorCommand,
  stripProjectorStanzaNumbers,
  subscribeProjectorState,
  type ProjectorDisplayMode,
  type ProjectorState,
} from "../lib/projector-sync";

interface RemoteControllerViewProps {
  initialRoomId?: string;
  embeddedPreview?: boolean;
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
  const [statusError, setStatusError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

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
  const currentText = isScripture
    ? rawCurrent
    : stripProjectorStanzaNumbers(rawCurrent);
  const rawNext =
    safeIndex + 1 < totalSlides
      ? liveState.slides[safeIndex + 1]?.trim() || liveState.slidesSecondary[safeIndex + 1]?.trim() || ""
      : "";
  const nextText = rawNext
    ? isScripture
      ? rawNext
      : stripProjectorStanzaNumbers(rawNext)
    : "";
  const speakerTimer = formatSpeakerTimer(liveState.speakerTimerEndsAt, nowMs);
  const countdownText = formatCountdownRemaining(liveState.countdownEndsAt, nowMs);
  const isLocked = liveState.remoteControlEnabled === false;

  async function dispatchCommand(
    command:
      | { type: "step"; delta: number }
      | { type: "goto"; slideIndex: number }
      | { type: "mode"; mode: ProjectorDisplayMode }
  ) {
    setSending(true);
    setStatusError(null);
    const res = await sendRemoteProjectorCommand(roomId, command);
    setSending(false);
    if (!res.ok) {
      setStatusError(res.error || "Unable to reach booth.");
    } else if (res.state) {
      setLiveState(res.state);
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
      className={`${embeddedPreview ? "min-h-full" : "min-h-dvh"} w-full bg-[#070b11] text-slate-100`}
    >
      <div
        className={`${embeddedPreview ? "min-h-full" : "min-h-dvh"} flex flex-col justify-between p-4 sm:p-6 gap-4 max-w-xl mx-auto`}
      >
      {/* Header + Room Status */}
      <header className="rounded-2xl border border-slate-800 bg-[#0d1420] p-3.5 space-y-2.5">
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
      </header>

      {/* Current + Next Slide Preview */}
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

        <section className="rounded-2xl border border-sky-500/35 bg-[#101929] p-4 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]">
            <span className="text-emerald-400">
              Current · {liveState.mode.toUpperCase()}
            </span>
            <span className="font-mono-tabular text-slate-300">
              {totalSlides > 0 ? `${safeIndex + 1} / ${totalSlides}` : "0 / 0"}
            </span>
          </div>
          <p
            data-testid="remote-current-slide"
            className="whitespace-pre-line text-lg sm:text-xl font-semibold leading-relaxed text-white font-[family-name:var(--font-sans-ml)] min-h-[5.5rem]"
          >
            {currentText || "Waiting for the booth to launch a song or scripture."}
          </p>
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
      </main>

      {/* Large Thumb Controls + Mode Switch + Room Switcher */}
      <footer className="space-y-3">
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
