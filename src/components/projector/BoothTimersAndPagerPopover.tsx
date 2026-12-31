import { useState } from "react";
import { Baby, Bell, Clock, Mic2, Timer, X } from "lucide-react";
import {
  formatAlertExpiryRemaining,
  formatNurseryAlertMessage,
} from "../../lib/projector-sync";

interface BoothTimersAndPagerPopoverProps {
  open: boolean;
  isMl: boolean;
  countdownText: string | null;
  speakerTimer: { display: string; overtime: boolean } | null;
  activeAlertText: string;
  alertExpiresAt: number | null;
  nowMs: number;
  onClose: () => void;
  onStartCountdown: (minutes: number, switchToLogo?: boolean) => void;
  onStopCountdown: () => void;
  onStartSpeakerTimer: (minutes: number) => void;
  onStopSpeakerTimer: () => void;
  onSendTimedAlert: (message: string, durationSeconds: number | null) => void;
  onClearAlert: () => void;
}

const ALERT_DURATIONS: Array<{ label: string; seconds: number | null }> = [
  { label: "15s", seconds: 15 },
  { label: "30s", seconds: 30 },
  { label: "60s", seconds: 60 },
  { label: "Stay", seconds: null },
];

export function BoothTimersAndPagerPopover({
  open,
  isMl,
  countdownText,
  speakerTimer,
  activeAlertText,
  alertExpiresAt,
  nowMs,
  onClose,
  onStartCountdown,
  onStopCountdown,
  onStartSpeakerTimer,
  onStopSpeakerTimer,
  onSendTimedAlert,
  onClearAlert,
}: BoothTimersAndPagerPopoverProps) {
  const [badgeDraft, setBadgeDraft] = useState("");
  const [customAlertDraft, setCustomAlertDraft] = useState("");
  const [durationSeconds, setDurationSeconds] = useState<number | null>(30);

  if (!open) return null;

  const alertRemaining = formatAlertExpiryRemaining(alertExpiresAt, nowMs);

  function handleSendNurseryOrAlert(e: React.FormEvent) {
    e.preventDefault();
    const msg = badgeDraft.trim()
      ? formatNurseryAlertMessage(badgeDraft, customAlertDraft)
      : customAlertDraft.trim();
    if (!msg) return;
    onSendTimedAlert(msg, durationSeconds);
    setBadgeDraft("");
    setCustomAlertDraft("");
  }

  return (
    <div
      role="dialog"
      aria-label={isMl ? "ടൈമറുകളും നഴ്സറി പേജറും" : "Booth Timers & Nursery Pager"}
      data-testid="booth-timers-pager-popover"
      className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 z-50 w-auto sm:w-[396px] rounded-2xl border border-white/[0.16] bg-[#0c1018] p-4 shadow-[0_24px_60px_rgba(0,0,0,0.92)] space-y-3.5 text-xs text-zinc-100"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
        <div className="flex items-center gap-1.5 font-bold text-white">
          <Clock className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
          <span>{isMl ? "ടൈമറുകളും നഴ്സറി അലർട്ടും" : "Booth Timers & Parent Pager"}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close booth timers panel"
          className="rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Pre-Service Countdown */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
            <Timer className="h-3 w-3 text-sky-400" aria-hidden="true" />
            <span>{isMl ? "ആരാധന കൗണ്ട്ഡൗൺ" : "Pre-Service Countdown"}</span>
          </span>
          {countdownText && (
            <span className="font-mono-tabular text-[11px] font-bold text-[#f0d8a8]">
              {countdownText}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[5, 10, 15].map((mins) => (
            <button
              key={mins}
              type="button"
              data-testid={`quick-countdown-${mins}m-btn`}
              onClick={() => onStartCountdown(mins, true)}
              className="rounded-md border border-sky-400/30 bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-sky-100 hover:bg-sky-500/25 cursor-pointer"
            >
              {mins}m Logo
            </button>
          ))}
          {countdownText && (
            <button
              type="button"
              data-testid="quick-countdown-stop-btn"
              onClick={onStopCountdown}
              className="rounded-md border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
            >
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Speaker / Sermon Stage Timer */}
      <div className="space-y-1.5 border-t border-white/[0.07] pt-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
            <Mic2 className="h-3 w-3 text-emerald-400" aria-hidden="true" />
            <span>{isMl ? "പ്രസംഗ ടൈമർ (സ്റ്റേജിൽ)" : "Speaker Timer (Stage Only)"}</span>
          </span>
          {speakerTimer && (
            <span
              className={`font-mono-tabular text-[11px] font-bold ${
                speakerTimer.overtime ? "text-rose-400" : "text-emerald-300"
              }`}
            >
              {speakerTimer.display}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[2, 5, 15, 30].map((mins) => (
            <button
              key={mins}
              type="button"
              data-testid={`quick-speaker-${mins}m-btn`}
              onClick={() => onStartSpeakerTimer(mins)}
              className="rounded-md border border-emerald-400/30 bg-emerald-500/12 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
            >
              {mins}m
            </button>
          ))}
          {speakerTimer && (
            <button
              type="button"
              data-testid="quick-speaker-stop-btn"
              onClick={onStopSpeakerTimer}
              className="rounded-md border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
            >
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Nursery / Parent Badge Pager & Timed Audience Alert */}
      <form
        onSubmit={handleSendNurseryOrAlert}
        className="space-y-2 border-t border-white/[0.07] pt-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-200">
            <Baby className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>{isMl ? "നഴ്സറി / പാരന്റ് പേജർ" : "Nursery Pager & Timed Alert"}</span>
          </span>
          <div className="inline-flex items-center gap-1">
            {ALERT_DURATIONS.map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setDurationSeconds(opt.seconds)}
                className={`rounded px-1.5 py-0.5 text-[10px] font-mono-tabular font-semibold cursor-pointer ${
                  durationSeconds === opt.seconds
                    ? "bg-[#d4b47b] text-[#14100b]"
                    : "bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            data-testid="nursery-badge-input"
            value={badgeDraft}
            onChange={(e) => setBadgeDraft(e.target.value)}
            placeholder="Badge #104"
            aria-label="Nursery parent badge number"
            maxLength={12}
            className="w-28 rounded-lg border border-white/[0.12] bg-[#06090f] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
          />
          <input
            type="text"
            data-testid="quick-alert-text-input"
            value={customAlertDraft}
            onChange={(e) => setCustomAlertDraft(e.target.value)}
            placeholder="Optional notice text..."
            aria-label="Custom audience alert message"
            maxLength={110}
            className="flex-1 min-w-0 rounded-lg border border-white/[0.12] bg-[#06090f] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {[
              { label: "Offering", text: "Offering Ushers Ready · Worship in Giving" },
              { label: "Stream Live", text: "Worship Service is Livestreaming Live" },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onSendTimedAlert(p.text, durationSeconds)}
                className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-zinc-300 hover:border-amber-400/50 hover:text-amber-100 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            data-testid="send-nursery-alert-btn"
            className="inline-flex items-center gap-1 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer whitespace-nowrap"
          >
            <Bell className="h-3 w-3" aria-hidden="true" />
            <span>Send Alert</span>
          </button>
        </div>

        {activeAlertText && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2.5 py-1.5 text-[11px]">
            <span className="truncate font-medium text-amber-100">
              {activeAlertText}
              {alertRemaining ? ` · ${alertRemaining}` : ""}
            </span>
            <button
              type="button"
              data-testid="quick-clear-alert-btn"
              onClick={onClearAlert}
              className="shrink-0 font-bold text-rose-300 hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
