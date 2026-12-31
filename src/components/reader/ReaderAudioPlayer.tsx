import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AudioLines,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Gauge,
  Headphones,
  Heart,
  Loader2,
  Mic2,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  RotateCcw,
  ScrollText,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Square,
  Volume2,
  Wind,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import {
  AUDIO_SPEED_OPTIONS,
  formatAudioClock,
  formatSleepTimerLabel,
  SLEEP_TIMER_OPTIONS,
} from "../../lib/reader-helpers";
import {
  AUDIO_TONE_PRESETS,
  AUDIO_VOICE_PRESETS,
  getAudioVoicePreset,
  type AudioReadingTone,
  type AudioVoiceId,
} from "../../lib/audio-bible";
import type { AudioPlaybackMode, AudioResumeBookmark } from "../../lib/audio-media-session";

interface CapsuleProps {
  visible: boolean;
  locale: Locale;
  bookName: string;
  chapter: number;
  speaking: boolean;
  audioLoading?: boolean;
  progress: number;
  canPrev: boolean;
  canNext: boolean;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onOpenBooks: () => void;
  onTogglePlay: () => void;
  onOpenAudioSheet: () => void;
}

export function ReaderBottomCapsule({
  visible,
  locale,
  bookName,
  chapter,
  speaking,
  audioLoading = false,
  progress,
  canPrev,
  canNext,
  onPrevChapter,
  onNextChapter,
  onOpenBooks,
  onTogglePlay,
  onOpenAudioSheet,
}: CapsuleProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - clamped);

  return (
    <div
      data-testid="reader-bottom-capsule"
      aria-hidden={!visible} inert={!visible}
      className={`no-print md:hidden fixed bottom-[calc(12px+env(safe-area-inset-bottom))] inset-x-0 z-30 flex justify-center px-3 pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        visible ? "translate-y-0" : "translate-y-[calc(100%+5.5rem)]"
      }`}
    >
      <div className="pointer-events-auto flex items-center gap-2.5 max-w-full">
        <button
          type="button"
          data-testid="reader-capsule-audio-btn"
          onClick={onTogglePlay}
          aria-label={speaking ? "Pause audio reading" : "Play audio reading"}
          className={`relative inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border backdrop-blur-2xl shadow-[0_10px_28px_-10px_rgba(18,16,14,0.42)] cursor-pointer transition-colors ${
            speaking
              ? "border-[#c43d3d]/60 bg-[#fff5f5]/95 dark:bg-[#2a1212]/95 text-[#b42323] dark:text-[#ff8a8a]"
              : "border-black/14 dark:border-white/18 bg-white/95 dark:bg-[#090e1d]/95 text-black dark:text-white hover:border-[#5948ca] dark:hover:border-[#b7b0ff]"
          }`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="24"
              cy="24"
              r={ringRadius}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeWidth="2.5"
            />
            {clamped > 0 && (
              <circle
                cx="24"
                cy="24"
                r={ringRadius}
                fill="none"
                stroke={speaking ? "#c43d3d" : "#9a743b"}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            )}
          </svg>
          {audioLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : speaking ? (
            <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4 translate-x-[1px] fill-current" aria-hidden="true" />
          )}
        </button>

        <div className="flex h-12 min-w-0 items-center gap-0.5 rounded-full border border-black/14 dark:border-white/18 bg-white/95 dark:bg-[#090e1d]/95 backdrop-blur-2xl px-1.5 shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)]">
          <button
            type="button"
            disabled={!canPrev}
            onClick={onPrevChapter}
            aria-label={locale === "ml" ? "മുൻ അധ്യായം" : "Previous chapter"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black dark:text-white hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="reader-capsule-chapter-btn"
            onClick={onOpenBooks}
            aria-label={locale === "ml" ? "പുസ്തകവും അധ്യായവും തിരഞ്ഞെടുക്കുക" : "Choose book and chapter"}
            className="inline-flex h-9 min-w-0 items-center justify-center rounded-full px-3 text-[13px] sm:text-sm font-semibold text-black dark:text-white hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer transition-colors whitespace-nowrap"
          >
            <span className="truncate max-w-[155px] sm:max-w-[240px]">
              {bookName} {chapter}
            </span>
          </button>

          <button
            type="button"
            disabled={!canNext}
            onClick={onNextChapter}
            aria-label={locale === "ml" ? "അടുത്ത അധ്യായം" : "Next chapter"}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-black dark:text-white hover:bg-black/8 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            data-testid="reader-capsule-sheet-btn"
            onClick={onOpenAudioSheet}
            aria-label={locale === "ml" ? "ഓഡിയോ കൺട്രോളുകൾ തുറക്കുക" : "Open audio player controls"}
            className="inline-flex h-9 w-8 shrink-0 items-center justify-center rounded-full border-l border-[#19223c]/10 dark:border-white/10 text-[#56647e] dark:text-[#b0bed8] hover:text-[#5948ca] dark:hover:text-[#b7b0ff] cursor-pointer transition-colors"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface FloatingDockProps {
  visible: boolean;
  locale: Locale;
  bookName: string;
  chapter: number;
  speaking: boolean;
  audioLoading?: boolean;
  speakingVerse: number | null;
  voiceId: AudioVoiceId;
  readingTone: AudioReadingTone;
  activeMoodLabel?: string | null;
  statusNotice?: string | null;
  autoNextChapter: boolean;
  progress: number;
  onTogglePlay: () => void;
  onChangeVoice: (voice: AudioVoiceId) => void;
  onChangeTone: (tone: AudioReadingTone) => void;
  onToggleAutoNext: () => void;
  onExpand: () => void;
  onClose: () => void;
}

export function ReaderFloatingAudioDock({
  visible,
  locale,
  bookName,
  chapter,
  speaking,
  audioLoading = false,
  speakingVerse,
  voiceId,
  readingTone,
  activeMoodLabel = null,
  statusNotice = null,
  autoNextChapter,
  progress,
  onTogglePlay,
  onChangeVoice,
  onChangeTone,
  onToggleAutoNext,
  onExpand,
  onClose,
}: FloatingDockProps) {
  const pct = Math.max(0, Math.min(100, progress * 100));
  const activeTonePreset = AUDIO_TONE_PRESETS.find((t) => t.id === readingTone);
  const activeToneLabel =
    readingTone !== "natural" && activeTonePreset
      ? locale === "ml"
        ? activeTonePreset.labelMl
        : activeTonePreset.labelEn
      : null;
  const subtitle =
    statusNotice ||
    (speaking
      ? activeToneLabel ||
        activeMoodLabel ||
        (locale === "ml" ? "വായിച്ചുകൊണ്ടിരിക്കുന്നു" : "Playing")
      : locale === "ml"
        ? "താൽക്കാലികമായി നിർത്തി"
        : "Paused");

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          data-testid="reader-floating-audio-dock"
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="no-print hidden md:flex fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[min(780px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-black/12 dark:border-white/15 bg-white/95 dark:bg-[#11100e]/95 backdrop-blur-2xl shadow-[0_18px_46px_-16px_rgba(18,16,14,0.42)] text-[#19223c] dark:text-[#eef2ff]"
        >
          <div className="h-[2.5px] w-full bg-[#19223c]/8 dark:bg-white/10">
            <div
              className={`h-full transition-[width] duration-300 ${
                speaking ? "bg-[#c43d3d]" : "bg-[#5948ca] dark:bg-[#b7b0ff]"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center gap-3 px-3.5 py-2.5">
            <button
              type="button"
              data-testid="reader-dock-play-btn"
              onClick={onTogglePlay}
              aria-label={speaking ? "Pause audio" : "Play audio"}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm cursor-pointer transition-transform hover:scale-[1.04] active:scale-[0.97] ${
                speaking
                  ? "bg-[#b42323] text-white"
                  : "bg-[#19223c] text-[#f6f7fc] dark:bg-[#b7b0ff] dark:text-[#090e1d]"
              }`}
            >
              {audioLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : speaking ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 translate-x-[1px] fill-current" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0 flex-1 pr-1">
              <p className="text-xs font-bold leading-tight truncate tabular-nums">
                {bookName} {chapter}
                {speakingVerse ? `:${speakingVerse}` : ""}
              </p>
              <p
                data-testid="reader-dock-status"
                className={`text-[11px] leading-tight mt-0.5 truncate ${
                  statusNotice
                    ? "text-[#5948ca] dark:text-[#b7b0ff] font-medium"
                    : "text-[#56647e] dark:text-[#b0bed8]"
                }`}
              >
                {subtitle}
              </p>
            </div>

            <label className="hidden lg:flex items-center gap-1.5 shrink-0">
              <Mic2 className="h-3.5 w-3.5 text-[#7a6f62] dark:text-[#b0bed8]" aria-hidden="true" />
              <select
                data-testid="reader-dock-voice-select"
                aria-label={locale === "ml" ? "ശബ്ദം മാറ്റുക" : "Switch narrator voice"}
                value={voiceId}
                onChange={(e) => onChangeVoice(e.target.value as AudioVoiceId)}
                className="rounded-xl border border-[#19223c]/12 dark:border-white/14 bg-[#f7f3eb] dark:bg-[#1e1a16] px-2.5 py-1.5 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] cursor-pointer focus:outline-none focus:border-[#5948ca]"
              >
                {AUDIO_VOICE_PRESETS.map((v) => (
                  <option
                    key={v.id}
                    value={v.id}
                    className="bg-[#f6f7fc] text-[#19223c] dark:bg-[#19223c] dark:text-[#eef2ff]"
                  >
                    {locale === "ml" ? v.nameMl : v.nameEn}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-1.5 shrink-0">
              <Heart className="h-3.5 w-3.5 text-[#7a6f62] dark:text-[#b0bed8]" aria-hidden="true" />
              <select
                data-testid="reader-dock-tone-select"
                aria-label={locale === "ml" ? "ഭാവം മാറ്റുക" : "Switch reading tone"}
                value={readingTone}
                onChange={(e) => onChangeTone(e.target.value as AudioReadingTone)}
                className="rounded-xl border border-[#19223c]/12 dark:border-white/14 bg-[#f7f3eb] dark:bg-[#1e1a16] px-2.5 py-1.5 text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] cursor-pointer focus:outline-none focus:border-[#5948ca]"
              >
                {AUDIO_TONE_PRESETS.map((t) => (
                  <option
                    key={t.id}
                    value={t.id}
                    className="bg-[#f6f7fc] text-[#19223c] dark:bg-[#19223c] dark:text-[#eef2ff]"
                  >
                    {locale === "ml" ? t.labelMl : t.labelEn}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              data-testid="reader-dock-autonext-btn"
              aria-pressed={autoNextChapter}
              onClick={onToggleAutoNext}
              title={
                locale === "ml"
                  ? "അടുത്ത അധ്യായം സ്വയം തുടരുക"
                  : "Auto-play next chapter"
              }
              aria-label={
                locale === "ml"
                  ? "അടുത്ത അധ്യായം സ്വയം തുടരുക"
                  : "Auto-play next chapter"
              }
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border cursor-pointer transition-colors ${
                autoNextChapter
                  ? "border-[#5948ca]/60 bg-[#eeecff] text-[#7a541b] dark:border-[#b7b0ff]/60 dark:bg-[#2a2117] dark:text-[#efd5a8]"
                  : "border-[#19223c]/12 dark:border-white/12 text-[#56647e] dark:text-[#b0bed8] hover:bg-black/5 dark:hover:bg-white/10"
              }`}
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="reader-dock-expand-btn"
              onClick={onExpand}
              title={locale === "ml" ? "പൂർണ്ണ ഓഡിയോ കൺട്രോളുകൾ" : "Full audio controls"}
              aria-label={locale === "ml" ? "പൂർണ്ണ ഓഡിയോ കൺട്രോളുകൾ" : "Full audio controls"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#19223c]/12 dark:border-white/12 text-[#56647e] dark:text-[#b0bed8] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="reader-dock-close-btn"
              onClick={onClose}
              title={locale === "ml" ? "ഓഡിയോ നിർത്തുക" : "Stop and close audio bar"}
              aria-label={locale === "ml" ? "ഓഡിയോ നിർത്തുക" : "Stop and close audio bar"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#56647e] dark:text-[#b0bed8] hover:bg-black/5 dark:hover:bg-white/10 hover:text-[#19223c] dark:hover:text-white cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface SheetProps {
  open: boolean;
  locale: Locale;
  translationTitle: string;
  translationCode: string;
  bookName: string;
  chapter: number;
  speaking: boolean;
  audioLoading?: boolean;
  speakingVerse: number | null;
  voiceId: AudioVoiceId;
  readingTone: AudioReadingTone;
  activeMoodLabel?: string | null;
  statusNotice?: string | null;
  fallbackNotice?: string | null;
  previewingVoiceId?: AudioVoiceId | null;
  autoNextChapter?: boolean;
  speechRate: number;
  elapsedSeconds: number;
  totalSeconds: number;
  progress: number;
  sleepTimerMinutes: number;
  sleepRemainingSeconds: number | null;
  canPrev: boolean;
  canNext: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  onSkipVerse?: (delta: -1 | 1) => void;
  onSeek: (ratio: number) => void;
  onChangeVoice: (voice: AudioVoiceId) => void;
  onPreviewVoice?: (voice: AudioVoiceId) => void;
  onChangeTone: (tone: AudioReadingTone) => void;
  onChangeSpeed: (rate: number) => void;
  onChangeSleepTimer: (minutes: number) => void;
  onToggleAutoNext?: () => void;
  playbackMode?: AudioPlaybackMode;
  onChangePlaybackMode?: (mode: AudioPlaybackMode) => void;
  resumeBookmark?: AudioResumeBookmark | null;
  onResumeBookmark?: (bookmark: AudioResumeBookmark) => void;
  usingDeviceFallback?: boolean;
  onOpenPocketMode?: () => void;
}

export function ReaderAudioPlayerSheet({
  open,
  locale,
  translationTitle,
  translationCode,
  bookName,
  chapter,
  speaking,
  audioLoading = false,
  speakingVerse,
  voiceId,
  readingTone,
  activeMoodLabel = null,
  statusNotice = null,
  fallbackNotice = null,
  previewingVoiceId = null,
  autoNextChapter = true,
  speechRate,
  elapsedSeconds,
  totalSeconds,
  progress,
  sleepTimerMinutes,
  sleepRemainingSeconds,
  canPrev,
  canNext,
  onClose,
  onTogglePlay,
  onPrevChapter,
  onNextChapter,
  onSkipVerse,
  onSeek,
  onChangeVoice,
  onPreviewVoice,
  onChangeTone,
  onChangeSpeed,
  onChangeSleepTimer,
  onToggleAutoNext,
  playbackMode,
  onChangePlaybackMode,
  resumeBookmark = null,
  onResumeBookmark,
  usingDeviceFallback = false,
  onOpenPocketMode,
}: SheetProps) {
  const [activeMenu, setActiveMenu] = useState<"none" | "voice" | "tone" | "speed" | "timer">("none");
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setActiveMenu("none");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const activeVoice = getAudioVoicePreset(voiceId);
  const activeTone = AUDIO_TONE_PRESETS.find((t) => t.id === readingTone) ?? AUDIO_TONE_PRESETS[0];

  const pct = Math.max(0, Math.min(100, progress * 100));
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);

  const toneIcon = (toneId: AudioReadingTone) => {
    switch (toneId) {
      case "devotional":
        return <Wind className="h-4 w-4" aria-hidden="true" />;
      case "storytelling":
        return <BookOpen className="h-4 w-4" aria-hidden="true" />;
      case "reverent":
        return <ScrollText className="h-4 w-4" aria-hidden="true" />;
      case "quiet":
        return <Moon className="h-4 w-4" aria-hidden="true" />;
      case "natural":
      default:
        return <AudioLines className="h-4 w-4" aria-hidden="true" />;
    }
  };

  const describeSpeed = (rate: number) => {
    if (rate <= 0.6) return locale === "ml" ? "വളരെ സാവധാനം" : "Slow & contemplative";
    if (rate <= 0.85) return locale === "ml" ? "സാവധാനം" : "Relaxed pacing";
    if (rate <= 1.05) return locale === "ml" ? "സ്വാഭാവിക വേഗത" : "Natural pace";
    if (rate <= 1.3) return locale === "ml" ? "ചെറിയ വേഗത" : "Slightly brisk";
    if (rate <= 1.6) return locale === "ml" ? "വേഗത്തിൽ" : "Brisk reading";
    if (rate <= 1.85) return locale === "ml" ? "കൂടുതൽ വേഗത" : "Fast study pace";
    return locale === "ml" ? "ഏറ്റവും വേഗത്തിൽ" : "Double speed";
  };

  const stepSpeed = (dir: -1 | 1) => {
    const idx = AUDIO_SPEED_OPTIONS.findIndex((r) => Math.abs(r - speechRate) < 0.01);
    if (idx >= 0) {
      const next = AUDIO_SPEED_OPTIONS[Math.max(0, Math.min(AUDIO_SPEED_OPTIONS.length - 1, idx + dir))];
      onChangeSpeed(next);
      return;
    }
    const next = Math.max(0.5, Math.min(2, Math.round((speechRate + dir * 0.25) * 100) / 100));
    onChangeSpeed(next);
  };

  const timerCompactValue =
    sleepRemainingSeconds !== null && sleepRemainingSeconds > 0
      ? formatAudioClock(sleepRemainingSeconds)
      : sleepTimerMinutes > 0
        ? formatSleepTimerLabel(sleepTimerMinutes, locale)
        : locale === "ml"
          ? "ഓഫ്"
          : "Off";

  const activeMetaTone =
    readingTone !== "natural"
      ? locale === "ml"
        ? activeTone.labelMl
        : activeTone.labelEn
      : activeMoodLabel;

  const timedSleepOptions = SLEEP_TIMER_OPTIONS.filter((m) => m > 0);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Audio Bible Player"
          data-testid="reader-audio-sheet"
          className="no-print fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#090e1d]/50 backdrop-blur-[6px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.99 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex w-full max-w-[520px] max-h-[90vh] flex-col overflow-hidden rounded-t-[30px] md:rounded-[28px] border border-black/10 dark:border-white/12 bg-[#fdfcfa] dark:bg-[#141311] shadow-[0_28px_80px_-20px_rgba(12,10,8,0.5)] text-[#19223c] dark:text-[#eef2ff]"
          >
            {/* Mobile Grab Handle */}
            <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
              <div className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/20" />
            </div>

            {/* Scrollable Inner Studio */}
            <div className="overflow-y-auto px-5 sm:px-6 pt-2.5 md:pt-6 pb-[calc(env(safe-area-inset-bottom)+24px)] md:pb-6">
              {/* Calm Editorial Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-display text-[21px] sm:text-2xl font-semibold tracking-tight leading-tight truncate tabular-nums">
                    {bookName} {chapter}
                    {speakingVerse ? (
                      <span className="text-[#5948ca] dark:text-[#b7b0ff] font-medium">
                        :{speakingVerse}
                      </span>
                    ) : null}
                  </h2>
                  <p className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#6f665b] dark:text-[#b0bed8]">
                    <span className="truncate max-w-[230px] sm:max-w-[280px]">{translationTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#4d453d] dark:text-[#d1c9be]">{translationCode}</span>
                    {speaking && activeMetaTone ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8a652d] dark:text-[#e0c38b]">{activeMetaTone}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close audio player"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5c5349] dark:text-[#b0bed8] hover:bg-black/6 dark:hover:bg-white/10 hover:text-[#19223c] dark:hover:text-white cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                >
                  <X className="h-[18px] w-[18px]" />
                </button>
              </div>

              {/* One-Tap Resume Listening Strip (When Saved Position Exists) */}
              {resumeBookmark && onResumeBookmark && (
                <button
                  type="button"
                  data-testid="reader-audio-resume-bookmark-btn"
                  onClick={() => onResumeBookmark(resumeBookmark)}
                  className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-[#5948ca]/22 dark:border-[#b7b0ff]/25 bg-[#f7f1e6] dark:bg-[#221c15] px-3.5 py-2.5 text-left cursor-pointer hover:bg-[#f0e7d6] dark:hover:bg-[#2a2219] transition-colors"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <RotateCcw className="h-4 w-4 shrink-0 text-[#8a652d] dark:text-[#b7b0ff]" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold text-[#19223c] dark:text-[#eef2ff] truncate tabular-nums">
                        {locale === "ml" ? "തുടർന്ന് കേൾക്കുക: " : "Resume "}
                        {resumeBookmark.bookName} {resumeBookmark.chapter}:{resumeBookmark.verse}
                      </span>
                      {resumeBookmark.translationCode ? (
                        <span className="block text-[10px] text-[#6f665b] dark:text-[#b0bed8]">
                          {resumeBookmark.translationCode}
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <Play className="h-3.5 w-3.5 shrink-0 fill-current text-[#8a652d] dark:text-[#b7b0ff]" aria-hidden="true" />
                </button>
              )}

              {/* Subtle Live Notice (Only When Switching or Falling Back) */}
              <AnimatePresence initial={false}>
                {(statusNotice || fallbackNotice) && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                    className="mt-3 flex items-center gap-2 rounded-xl bg-[#f5efe4] dark:bg-[#231d16] px-3.5 py-2 text-xs font-medium text-[#7b5820] dark:text-[#e6ca96]"
                  >
                    <AudioLines className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                    <span data-testid={statusNotice ? "reader-audio-status-notice" : undefined} className="truncate">
                      {statusNotice || fallbackNotice}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Hairline Progress Scrubber */}
              <div className="mt-4 sm:mt-6">
                <div className="relative h-6 flex items-center group">
                  <div className="w-full h-[3px] rounded-full bg-black/10 dark:bg-white/14 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#5948ca] dark:bg-[#b7b0ff] transition-[width] duration-150"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full bg-[#19223c] dark:bg-[#eef2ff] shadow-sm ring-2 ring-[#fdfcfa] dark:ring-[#141311] transition-transform duration-150 group-hover:scale-110"
                    style={{ left: `${pct}%` }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={1000}
                    step={1}
                    value={Math.round(pct * 10)}
                    onChange={(e) => onSeek(Number(e.target.value) / 1000)}
                    aria-label={locale === "ml" ? "ഓഡിയോ പുരോഗതി" : "Audio progress scrubber"}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[11px] font-mono-tabular tabular-nums text-[#766c61] dark:text-[#9c9285]">
                  <span>{formatAudioClock(elapsedSeconds)}</span>
                  <span>−{formatAudioClock(remainingSeconds)}</span>
                </div>
              </div>

              {/* Balanced Transport Controls */}
              <div className="mt-4 flex items-center justify-center gap-2.5 sm:gap-4">
                <button
                  type="button"
                  disabled={!canPrev}
                  onClick={onPrevChapter}
                  aria-label={locale === "ml" ? "മുൻ അധ്യായം" : "Previous chapter"}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#3d362e] dark:text-[#d8d1c7] hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                >
                  <SkipBack className="h-[19px] w-[19px] fill-current" />
                </button>

                {onSkipVerse && (
                  <button
                    type="button"
                    data-testid="reader-audio-prev-verse-btn"
                    onClick={() => onSkipVerse(-1)}
                    aria-label={locale === "ml" ? "മുൻ വാക്യം" : "Previous verse"}
                    title={locale === "ml" ? "മുൻ വാക്യം" : "Previous verse"}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#3d362e] dark:text-[#d8d1c7] hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                <button
                  type="button"
                  data-testid="reader-audio-play-btn"
                  onClick={onTogglePlay}
                  aria-label={speaking ? "Pause audio" : "Play audio"}
                  className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[#19223c] text-[#fdfcfa] dark:bg-[#b7b0ff] dark:text-[#090e1d] shadow-[0_12px_30px_-10px_rgba(18,16,14,0.45)] hover:scale-[1.04] active:scale-[0.96] cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5948ca]"
                >
                  {audioLoading ? (
                    <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                  ) : speaking ? (
                    <Pause className="h-6 w-6 fill-current" />
                  ) : (
                    <Play className="h-6 w-6 translate-x-[1.5px] fill-current" />
                  )}
                </button>

                {onSkipVerse && (
                  <button
                    type="button"
                    data-testid="reader-audio-next-verse-btn"
                    onClick={() => onSkipVerse(1)}
                    aria-label={locale === "ml" ? "അടുത്ത വാക്യം" : "Next verse"}
                    title={locale === "ml" ? "അടുത്ത വാക്യം" : "Next verse"}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#3d362e] dark:text-[#d8d1c7] hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canNext}
                  onClick={onNextChapter}
                  aria-label={locale === "ml" ? "അടുത്ത അധ്യായം" : "Next chapter"}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#3d362e] dark:text-[#d8d1c7] hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-25 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                >
                  <SkipForward className="h-[19px] w-[19px] fill-current" />
                </button>
              </div>

              {/* Modern Segmented 4-Tab Rail */}
              <div
                role="tablist"
                aria-label={locale === "ml" ? "ഓഡിയോ ക്രമീകരണങ്ങൾ" : "Audio studio controls"}
                className="mt-5 sm:mt-7 grid grid-cols-4 gap-1 rounded-2xl bg-[#eef2ff] dark:bg-[#1e1c19] p-1"
              >
                {(
                  [
                    {
                      id: "voice" as const,
                      testId: "reader-audio-voice-btn",
                      label: locale === "ml" ? "ശബ്ദം" : "Voice",
                      value: locale === "ml" ? activeVoice.nameMl : activeVoice.nameEn,
                      icon: <Mic2 className="h-4 w-4" aria-hidden="true" />,
                    },
                    {
                      id: "tone" as const,
                      testId: "reader-audio-tone-btn",
                      label: locale === "ml" ? "ഭാവം" : "Tone",
                      value: locale === "ml" ? activeTone.labelMl : activeTone.labelEn,
                      icon: <Heart className="h-4 w-4" aria-hidden="true" />,
                    },
                    {
                      id: "speed" as const,
                      testId: "reader-audio-speed-btn",
                      label: locale === "ml" ? "വേഗത" : "Speed",
                      value: `${speechRate}x`,
                      icon: <Gauge className="h-4 w-4" aria-hidden="true" />,
                    },
                    {
                      id: "timer" as const,
                      testId: "reader-audio-timer-btn",
                      label: locale === "ml" ? "ടൈമർ" : "Timer",
                      value: timerCompactValue,
                      icon: <Clock className="h-4 w-4" aria-hidden="true" />,
                    },
                  ] as const
                ).map((tab) => {
                  const isActive = activeMenu === tab.id;
                  const isHighlighted = isActive || (tab.id === "timer" && sleepTimerMinutes > 0);
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-expanded={isActive}
                      data-testid={tab.testId}
                      onClick={() => setActiveMenu((m) => (m === tab.id ? "none" : tab.id))}
                      className={`relative flex min-h-[54px] sm:min-h-[58px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1.5 sm:py-2 text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                        isActive
                          ? "text-[#19223c] dark:text-[#f7f2ea]"
                          : isHighlighted
                            ? "text-[#8a652d] dark:text-[#e0c38b]"
                            : "text-[#6d6459] dark:text-[#aba296] hover:text-[#19223c] dark:hover:text-[#ece5da]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="audioSheetActiveTab"
                          transition={{ type: "spring", stiffness: 520, damping: 36 }}
                          className="absolute inset-0 rounded-xl bg-white dark:bg-[#312c25] dark:ring-1 dark:ring-white/10 shadow-[0_2px_8px_-2px_rgba(18,16,14,0.14)] dark:shadow-[0_2px_12px_-2px_rgba(0,0,0,0.5)]"
                        />
                      )}
                      <span className="relative z-10 flex items-center justify-center">{tab.icon}</span>
                      <span className="relative z-10 text-[10px] font-medium leading-none mt-0.5 opacity-80">
                        {tab.label}
                      </span>
                      <span className="relative z-10 w-full truncate text-[11px] font-semibold leading-tight tabular-nums">
                        {tab.value}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Clean Tab Panel Content (Instant Swap — Zero Blank Flash, Hairline Dividers) */}
              {activeMenu === "voice" && (
                <motion.div
                  key="voice"
                  role="tabpanel"
                  data-testid="reader-audio-voice-menu"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-3.5 sm:mt-4 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]"
                >
                  <p className="px-1 pb-1.5 sm:pb-2 pt-1.5 sm:pt-2 text-[11px] font-medium text-[#766c61] dark:text-[#9c9285]">
                    {locale === "ml"
                      ? "ഒരു ശബ്ദം തിരഞ്ഞെടുക്കുകയോ സാമ്പിൾ കേൾക്കുകയോ ചെയ്യുക"
                      : "Select a narrator or tap the speaker to preview"}
                  </p>
                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                    {AUDIO_VOICE_PRESETS.map((v) => {
                      const active = voiceId === v.id;
                      const previewing = previewingVoiceId === v.id;
                      const displayName = locale === "ml" ? v.nameMl : v.nameEn;
                      const initial = v.nameEn.charAt(0).toUpperCase();
                      return (
                        <div
                          key={v.id}
                          className={`flex items-center justify-between gap-3 py-2 sm:py-2.5 px-2 -mx-2 rounded-xl transition-colors ${
                            active ? "bg-[#f5efe4]/80 dark:bg-[#19223c]" : "hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`reader-audio-voice-${v.id}`}
                            onClick={() => onChangeVoice(v.id)}
                            className="flex flex-1 min-w-0 items-center gap-3 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] rounded-lg"
                          >
                            <span
                              aria-hidden="true"
                              className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                                active
                                  ? "bg-[#5948ca] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                                  : v.gender === "female"
                                    ? "bg-[#efe8dc] text-[#6d4f24] dark:bg-[#262019] dark:text-[#d9be8d]"
                                    : "bg-[#e8e7e4] text-[#423d37] dark:bg-[#242320] dark:text-[#cbc4ba]"
                              }`}
                            >
                              {initial}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold truncate">{displayName}</span>
                                {active && (
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0 text-[#8a652d] dark:text-[#b7b0ff]"
                                    aria-label="Selected"
                                  />
                                )}
                              </span>
                              <span className="block text-xs text-[#6f665b] dark:text-[#9c9285] truncate">
                                {locale === "ml" ? v.roleMl : v.roleEn}
                              </span>
                            </span>
                          </button>

                          {onPreviewVoice && (
                            <button
                              type="button"
                              data-testid={`reader-audio-preview-${v.id}`}
                              onClick={() => onPreviewVoice(v.id)}
                              aria-label={
                                previewing
                                  ? `Stop ${v.nameEn} preview`
                                  : `Preview ${v.nameEn} voice`
                              }
                              title={locale === "ml" ? "ശബ്ദം കേട്ടുനോക്കുക" : "Preview voice"}
                              className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                                previewing
                                  ? "bg-[#19223c] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                                  : "bg-black/[0.045] dark:bg-white/[0.08] text-[#4d453d] dark:text-[#d8d1c7] hover:bg-black/[0.08] dark:hover:bg-white/[0.14]"
                              }`}
                            >
                              {previewing ? (
                                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                              ) : (
                                <Volume2 className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

                {activeMenu === "tone" && (
                  <motion.div
                    key="tone"
                    role="tabpanel"
                    data-testid="reader-audio-tone-menu"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-3.5 sm:mt-4 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]"
                  >
                    <p className="px-1 pb-1.5 sm:pb-2 pt-1.5 sm:pt-2 text-[11px] font-medium text-[#766c61] dark:text-[#9c9285]">
                      {locale === "ml"
                        ? "തിരഞ്ഞെടുത്ത ഭാവത്തിനനുസരിച്ച് വായന തത്സമയം മാറും"
                        : "Choose how the narrator reads each passage"}
                    </p>
                    <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                      {AUDIO_TONE_PRESETS.map((t) => {
                        const active = readingTone === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            data-testid={`reader-audio-tone-${t.id}`}
                            onClick={() => onChangeTone(t.id)}
                            className={`flex w-full items-center gap-3 py-2 sm:py-2.5 px-2 -mx-2 rounded-xl text-left cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                              active ? "bg-[#f5efe4]/80 dark:bg-[#19223c]" : "hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                            }`}
                          >
                            <span
                              className={`inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                                active
                                  ? "bg-[#5948ca] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                                  : "bg-[#f1ece4] text-[#5e5449] dark:bg-[#22201c] dark:text-[#bfb6aa]"
                              }`}
                            >
                              {toneIcon(t.id)}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold leading-tight">
                                {locale === "ml" ? t.labelMl : t.labelEn}
                              </span>
                              <span className="block text-xs text-[#6f665b] dark:text-[#9c9285] mt-0.5 leading-snug">
                                {locale === "ml" ? t.descriptionMl : t.descriptionEn}
                              </span>
                            </span>
                            {active && (
                              <Check
                                className="h-4 w-4 shrink-0 text-[#8a652d] dark:text-[#b7b0ff]"
                                aria-label="Selected"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {activeMenu === "speed" && (
                  <motion.div
                    key="speed"
                    role="tabpanel"
                    data-testid="reader-audio-speed-menu"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-4 pt-5 pb-2 border-t border-black/[0.06] dark:border-white/[0.08]"
                  >
                    <div className="flex items-center justify-center gap-6">
                      <button
                        type="button"
                        disabled={speechRate <= 0.5}
                        onClick={() => stepSpeed(-1)}
                        aria-label={locale === "ml" ? "വേഗത കുറയ്ക്കുക" : "Decrease speed"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#eef2ff] dark:bg-[#23201c] text-[#19223c] dark:text-[#eef2ff] hover:bg-[#e8e0d2] dark:hover:bg-[#2d2924] disabled:opacity-30 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                      >
                        <Minus className="h-4 w-4" />
                      </button>

                      <div className="min-w-[130px] text-center">
                        <p className="font-display text-4xl font-semibold tracking-tight tabular-nums leading-none">
                          {Number.isInteger(speechRate)
                            ? speechRate.toFixed(1)
                            : Number.isInteger(Math.round(speechRate * 100) / 10)
                              ? speechRate.toFixed(1)
                              : speechRate.toFixed(2)}
                          <span className="text-xl text-[#8a652d] dark:text-[#b7b0ff] ml-0.5">×</span>
                        </p>
                        <p className="mt-1.5 text-xs text-[#6f665b] dark:text-[#9c9285]">
                          {describeSpeed(speechRate)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={speechRate >= 2}
                        onClick={() => stepSpeed(1)}
                        aria-label={locale === "ml" ? "വേഗത കൂട്ടുക" : "Increase speed"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#eef2ff] dark:bg-[#23201c] text-[#19223c] dark:text-[#eef2ff] hover:bg-[#e8e0d2] dark:hover:bg-[#2d2924] disabled:opacity-30 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca]"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Smooth continuous speed range */}
                    <div className="mt-5 px-1">
                      <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.05}
                        value={speechRate}
                        onChange={(e) => onChangeSpeed(Number(e.target.value))}
                        aria-label={locale === "ml" ? "വായനാ വേഗത സ്ലൈഡർ" : "Playback speed slider"}
                        className="w-full h-1.5 cursor-pointer appearance-none rounded-full bg-black/10 dark:bg-white/14 accent-[#5948ca] dark:accent-[#b7b0ff]"
                      />
                    </div>

                    {/* Balanced 7-stop quick presets */}
                    <div className="mt-4 grid grid-cols-7 gap-1">
                      {AUDIO_SPEED_OPTIONS.map((rate) => {
                        const active = Math.abs(speechRate - rate) < 0.01;
                        return (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => onChangeSpeed(rate)}
                            className={`h-10 rounded-xl text-[11px] font-semibold tabular-nums cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                              active
                                ? "bg-[#19223c] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                                : "bg-[#eef2ff] dark:bg-[#201e1a] text-[#4d453d] dark:text-[#c9c0b5] hover:bg-[#e8e0d2] dark:hover:bg-[#2b2722]"
                            }`}
                          >
                            {rate}x
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {activeMenu === "timer" && (
                  <motion.div
                    key="timer"
                    role="tabpanel"
                    data-testid="reader-audio-timer-menu"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-4 pt-4 pb-2 border-t border-black/[0.06] dark:border-white/[0.08]"
                  >
                    <div className="flex items-center justify-between gap-3 mb-3.5 px-0.5">
                      <div>
                        <p className="text-sm font-semibold">
                          {sleepRemainingSeconds !== null && sleepRemainingSeconds > 0
                            ? `${formatAudioClock(sleepRemainingSeconds)} ${locale === "ml" ? "ശേഷിക്കുന്നു" : "remaining"}`
                            : locale === "ml"
                              ? "സ്ലീപ്പ് ടൈമർ"
                              : "Stop automatically after"}
                        </p>
                        <p className="text-xs text-[#6f665b] dark:text-[#9c9285] mt-0.5">
                          {sleepTimerMinutes > 0
                            ? locale === "ml"
                              ? "സമയം കഴിയുമ്പോൾ ഓഡിയോ സ്വയം നിർത്തും"
                              : "Audio will pause gently when the timer ends"
                            : locale === "ml"
                              ? "നിലവിൽ ടൈമർ ഓഫ് ആണ്"
                              : "Currently turned off"}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onChangeSleepTimer(0)}
                        className={`h-9 rounded-xl px-3.5 text-xs font-semibold cursor-pointer transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                          sleepTimerMinutes === 0
                            ? "bg-[#19223c] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                            : "bg-[#eef2ff] dark:bg-[#23201c] text-[#4d453d] dark:text-[#d1c9be] hover:bg-[#e8e0d2] dark:hover:bg-[#2e2a25]"
                        }`}
                      >
                        {formatSleepTimerLabel(0, locale)}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {timedSleepOptions.map((mins) => {
                        const active = sleepTimerMinutes === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => onChangeSleepTimer(mins)}
                            className={`flex h-12 items-center justify-center rounded-xl text-sm font-semibold tabular-nums cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                              active
                                ? "bg-[#5948ca] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                                : "bg-[#eef2ff] dark:bg-[#201e1a] text-[#352f29] dark:text-[#e2dbd0] hover:bg-[#e8e0d2] dark:hover:bg-[#2b2722]"
                            }`}
                          >
                            {formatSleepTimerLabel(mins, locale)}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

              {/* After Chapter Behavior (Next / Repeat / Stop) */}
              {(onChangePlaybackMode || onToggleAutoNext) && (
                <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {playbackMode === "repeat-chapter" ? (
                        <Repeat1 className="h-4 w-4 shrink-0 text-[#8a652d] dark:text-[#b7b0ff]" aria-hidden="true" />
                      ) : (
                        <Repeat className="h-4 w-4 shrink-0 text-[#8a652d] dark:text-[#b7b0ff]" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold leading-tight">
                          {locale === "ml" ? "അധ്യായത്തിന് ശേഷം" : "After chapter"}
                        </p>
                        <p className="text-[11px] text-[#766c61] dark:text-[#9c9285] mt-0.5 truncate">
                          {(() => {
                            const effectiveMode: AudioPlaybackMode =
                              playbackMode ?? (autoNextChapter ? "auto-next" : "stop-after");
                            if (effectiveMode === "repeat-chapter") {
                              return locale === "ml"
                                ? "ഈ അധ്യായം വീണ്ടും കേൾക്കുക"
                                : "Loops this chapter continuously";
                            }
                            if (effectiveMode === "stop-after") {
                              return locale === "ml"
                                ? "അധ്യായം കഴിയുമ്പോൾ നിർത്തുക"
                                : "Stops gently when chapter ends";
                            }
                            return locale === "ml"
                              ? "അടുത്ത അധ്യായം തുടർന്ന് വായിക്കുന്നു"
                              : "Continues to the next chapter";
                          })()}
                        </p>
                      </div>
                    </div>

                    {onChangePlaybackMode ? (
                      <div
                        role="group"
                        aria-label={locale === "ml" ? "അധ്യായത്തിന് ശേഷം" : "After chapter playback mode"}
                        className="inline-flex shrink-0 items-center rounded-xl bg-[#eef2ff] dark:bg-[#1e1c19] p-0.5"
                      >
                        {(
                          [
                            {
                              id: "auto-next" as const,
                              label: locale === "ml" ? "അടുത്തത്" : "Next",
                            },
                            {
                              id: "repeat-chapter" as const,
                              label: locale === "ml" ? "ആവർത്തനം" : "Repeat",
                            },
                            {
                              id: "stop-after" as const,
                              label: locale === "ml" ? "നിർത്തുക" : "Stop",
                            },
                          ] as const
                        ).map((opt) => {
                          const effectiveMode: AudioPlaybackMode =
                            playbackMode ?? (autoNextChapter ? "auto-next" : "stop-after");
                          const active = effectiveMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`reader-audio-mode-${opt.id}`}
                              aria-pressed={active}
                              onClick={() => onChangePlaybackMode(opt.id)}
                              className={`h-8 rounded-[10px] px-2.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                                active
                                  ? "bg-white dark:bg-[#312c25] text-[#19223c] dark:text-[#f7f2ea] shadow-[0_1px_4px_rgba(18,16,14,0.14)]"
                                  : "text-[#6d6459] dark:text-[#aba296] hover:text-[#19223c] dark:hover:text-[#ece5da]"
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoNextChapter}
                        data-testid="reader-audio-autonext-toggle"
                        onClick={onToggleAutoNext}
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5948ca] ${
                          autoNextChapter
                            ? "bg-[#5948ca] dark:bg-[#b7b0ff]"
                            : "bg-black/16 dark:bg-white/20"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 rounded-full bg-white dark:bg-[#090e1d] shadow-sm transition-transform duration-200 ${
                            autoNextChapter ? "translate-x-[24px]" : "translate-x-[4px]"
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  {/* Quiet Background / Pocket Mode Controls */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2 text-[11px] text-[#766c61] dark:text-[#9c9285]">
                      {usingDeviceFallback ? (
                        <Smartphone className="h-3.5 w-3.5 shrink-0 text-[#b45309] dark:text-[#f59e0b]" aria-hidden="true" />
                      ) : (
                        <Headphones className="h-3.5 w-3.5 shrink-0 opacity-80 text-[#8a652d] dark:text-[#b7b0ff]" aria-hidden="true" />
                      )}
                      <span className={usingDeviceFallback ? "text-[#92400e] dark:text-[#fcd34d]" : ""}>
                        {usingDeviceFallback
                          ? locale === "ml"
                            ? "ഉപകരണ ശബ്ദം ലോക്ക് ചെയ്യുമ്പോൾ നിൽക്കും — പോക്കറ്റ് മോഡ് ഉപയോഗിക്കുക"
                            : "Device voice pauses when locked — use Pocket Mode to keep listening"
                          : locale === "ml"
                            ? "സ്ക്രീൻ ലോക്ക് ചെയ്താലും തുടർന്നു കേൾക്കാം · ഇയർബഡ്സ് വഴി നിയന്ത്രിക്കാം"
                            : "Plays with screen locked · Control from lock screen or earbuds"}
                      </span>
                    </div>

                    {onOpenPocketMode && (
                      <button
                        type="button"
                        data-testid="reader-audio-pocket-mode-btn"
                        onClick={onOpenPocketMode}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                          usingDeviceFallback
                            ? "bg-[#19223c] text-white dark:bg-[#b7b0ff] dark:text-[#090e1d]"
                            : "bg-[#eef2ff] dark:bg-[#1e1c19] text-[#352f29] dark:text-[#e2dbd0] hover:bg-[#e8e0d2] dark:hover:bg-[#2b2722]"
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{locale === "ml" ? "പോക്കറ്റ് മോഡ്" : "Pocket Mode"}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface PocketModeProps {
  open: boolean;
  locale: Locale;
  bookName: string;
  chapter: number;
  speakingVerse: number | null;
  speaking: boolean;
  audioLoading?: boolean;
  wakeLockActive?: boolean;
  usingDeviceFallback?: boolean;
  onTogglePlay: () => void;
  onSkipVerse: (delta: -1 | 1) => void;
  onPrevChapter: () => void;
  onNextChapter: () => void;
  canPrev: boolean;
  canNext: boolean;
  onClose: () => void;
}

/**
 * Pure-black OLED listening screen that keeps the phone awake via Screen Wake
 * Lock while protecting against pocket touches — ideal while working or when
 * device speech fallback is active without studio audio.
 */
export function ReaderPocketModeOverlay({
  open,
  locale,
  bookName,
  chapter,
  speakingVerse,
  speaking,
  audioLoading = false,
  wakeLockActive = false,
  usingDeviceFallback = false,
  onTogglePlay,
  onSkipVerse,
  onPrevChapter,
  onNextChapter,
  canPrev,
  canNext,
  onClose,
}: PocketModeProps) {
  const [controlsRevealed, setControlsRevealed] = useState(true);

  useEffect(() => {
    if (!open) return;
    setControlsRevealed(true);
    const timer = window.setTimeout(() => setControlsRevealed(false), 4000);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={locale === "ml" ? "പോക്കറ്റ് ലിസണിംഗ് മോഡ്" : "Pocket Listening Mode"}
          data-testid="reader-pocket-mode-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => setControlsRevealed(true)}
          className="no-print fixed inset-0 z-[70] flex flex-col items-center justify-between bg-black text-white/80 px-6 py-12 select-none"
        >
          <div className="flex flex-col items-center text-center gap-1.5 opacity-60">
            <p className="text-[11px] font-medium tracking-[0.14em] uppercase text-white/50">
              {locale === "ml" ? "പോക്കറ്റ് മോഡ്" : "Pocket Mode"}
            </p>
            <p className="text-[11px] text-white/40">
              {wakeLockActive
                ? locale === "ml"
                  ? "സ്ക്രീൻ ഓണായിരിക്കും · ബാറ്ററി സംരക്ഷണം"
                  : "Screen kept awake · OLED black saves battery"
                : usingDeviceFallback
                  ? locale === "ml"
                    ? "തുടർന്ന് കേൾക്കാൻ ഈ സ്ക്രീൻ തുറന്നിടുക"
                    : "Keep this screen open while working"
                  : locale === "ml"
                    ? "ടാപ്പ് ചെയ്ത് നിയന്ത്രണങ്ങൾ കാണുക"
                    : "Tap anywhere to show controls"}
            </p>
          </div>

          <div className="flex flex-col items-center text-center gap-6">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white/90 tabular-nums">
                {bookName} {chapter}
                {speakingVerse ? <span className="text-[#b7b0ff]">:{speakingVerse}</span> : null}
              </h2>
              <p className="mt-2 text-xs text-white/45">
                {audioLoading
                  ? locale === "ml"
                    ? "തയ്യാറാക്കുന്നു..."
                    : "Preparing audio..."
                  : speaking
                    ? locale === "ml"
                      ? "കേൾക്കുന്നു"
                      : "Listening"
                    : locale === "ml"
                      ? "നിർത്തിവെച്ചിരിക്കുന്നു"
                      : "Paused"}
              </p>
            </div>

            <div
              className={`flex items-center justify-center gap-4 transition-opacity duration-300 ${
                controlsRevealed ? "opacity-100" : "opacity-20"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={!canPrev}
                onClick={onPrevChapter}
                aria-label={locale === "ml" ? "മുൻ അധ്യായം" : "Previous chapter"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 text-white/70 hover:bg-white/10 disabled:opacity-25 cursor-pointer"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={() => onSkipVerse(-1)}
                aria-label={locale === "ml" ? "മുൻ വാക്യം" : "Previous verse"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 text-white/70 hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <button
                type="button"
                data-testid="pocket-mode-play-btn"
                onClick={onTogglePlay}
                aria-label={speaking ? "Pause audio" : "Play audio"}
                className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-white/15 border border-white/25 text-white hover:bg-white/25 cursor-pointer"
              >
                {audioLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                ) : speaking ? (
                  <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-6 w-6 translate-x-[1px] fill-current" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSkipVerse(1)}
                aria-label={locale === "ml" ? "അടുത്ത വാക്യം" : "Next verse"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 text-white/70 hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <button
                type="button"
                disabled={!canNext}
                onClick={onNextChapter}
                aria-label={locale === "ml" ? "അടുത്ത അധ്യായം" : "Next chapter"}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/12 text-white/70 hover:bg-white/10 disabled:opacity-25 cursor-pointer"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="pocket-mode-exit-btn"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-medium text-white/90 hover:bg-white/20 cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>{locale === "ml" ? "പുറത്തുകടക്കുക" : "Exit Pocket Mode"}</span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
