import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  History,
  ListPlus,
  Mic,
  MicOff,
  Play,
  Sparkles,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import {
  detectVoiceVerseCandidates,
  type VoiceVerseCandidate,
} from "../../lib/voice-verse-parser";

interface VoiceVerseListenerProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
  onGoLiveReference: (refString: string) => Promise<void> | void;
  onQueueReference?: (refString: string) => Promise<void> | void;
}

interface RecentVoiceProjection {
  id: string;
  referenceEn: string;
  referenceMl: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const SAMPLE_PHRASES_ML = [
  "യോഹന്നാന്റെ സുവിശേഷം മൂന്നാം അധ്യായം പതിനാറാം വാക്യം",
  "കൊരിന്ത്യർക്ക് എഴുതിയ ഒന്നാം ലേഖനം പതിമൂന്ന് നാലു മുതൽ ഏഴു വരെ",
  "ദാവീദിന്റെ 23-ാം സങ്കീർത്തനം",
  "അത്യുന്നതന്റെ മറവിൽ വസിക്കുന്നവൻ",
];

const SAMPLE_PHRASES_EN = [
  "Turn with me to Psalm 23 verse 1",
  "Let us read John 3:16 and Romans 8:28",
  "Like the prodigal son returning home",
];

export function VoiceVerseListener({
  open,
  locale,
  onClose,
  onGoLiveReference,
  onQueueReference,
}: VoiceVerseListenerProps) {
  const isMlUi = locale === "ml";
  // Default to Malayalam (ml-IN) for Malayalam-primary church sermons
  const [speechLang, setSpeechLang] = useState<"ml-IN" | "en-US">("ml-IN");
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [recentProjected, setRecentProjected] = useState<RecentVoiceProjection[]>([]);
  const [justProjectedLabel, setJustProjectedLabel] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [busyRef, setBusyRef] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const keepListeningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  // Tracks consumed SpeechRecognition result indices so already-projected verses never reappear
  const resultStartIndexRef = useRef(0);
  const latestResultLengthRef = useRef(0);
  const resetDismissedOnNextSpeechRef = useRef(false);

  const isMlMode = isMlUi;
  const speechSupported = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);
  const samplePhrases = speechLang === "ml-IN" ? SAMPLE_PHRASES_ML : SAMPLE_PHRASES_EN;

  const candidates = useMemo<VoiceVerseCandidate[]>(() => {
    if (!transcript.trim()) return [];
    return detectVoiceVerseCandidates(transcript).filter((c) => !dismissedIds.has(c.id));
  }, [transcript, dismissedIds]);

  useEffect(() => {
    if (!justProjectedLabel) return;
    const timer = window.setTimeout(() => setJustProjectedLabel(null), 3500);
    return () => window.clearTimeout(timer);
  }, [justProjectedLabel]);

  function stopRecognition() {
    keepListeningRef.current = false;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore cleanup failure
    }
    recognitionRef.current = null;
    setListening(false);
  }

  useEffect(() => {
    return () => {
      stopRecognition();
    };
  }, []);

  if (!open) return null;

  function clearActiveSearch() {
    // Advance speech cursor past everything heard so far so old utterances don't re-populate
    resultStartIndexRef.current = latestResultLengthRef.current;
    setTranscript("");
    setDismissedIds(new Set());
  }

  function startRecognition(lang: "ml-IN" | "en-US") {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setMicError(
        isMlMode
          ? "ഈ ബ്രൗസറിൽ ലൈവ് മൈക്ക് ലഭ്യമല്ല; താഴെ മലയാളത്തിലോ ഇംഗ്ലീഷിലോ വാക്യം ടൈപ്പ് ചെയ്യുക."
          : "Live speech recognition unavailable here — type or test a sermon phrase below."
      );
      return;
    }

    setMicError(null);
    keepListeningRef.current = true;
    resultStartIndexRef.current = 0;
    latestResultLengthRef.current = 0;

    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang;
      rec.onresult = (ev) => {
        latestResultLengthRef.current = ev.results.length;
        // Read only unconsumed results since the last Go Live / Clear action
        const startIdx = Math.min(resultStartIndexRef.current, ev.results.length);
        const segments: string[] = [];
        for (let i = startIdx; i < ev.results.length; i++) {
          const text = ev.results[i][0]?.transcript || "";
          if (text.trim()) segments.push(text.trim());
        }
        // Keep only the latest 3 phrases so long sermons stay fast and never merge distant numbers
        const recent = segments.slice(-3).join(" ");
        if (recent) {
          if (resetDismissedOnNextSpeechRef.current) {
            resetDismissedOnNextSpeechRef.current = false;
            setDismissedIds(new Set());
          }
          setTranscript(recent);
          setJustProjectedLabel(null);
        }
      };
      rec.onerror = (ev) => {
        // Ignore harmless "no-speech" timeouts during sermon pauses so auto-restart keeps listening
        if (ev.error === "no-speech") return;
        keepListeningRef.current = false;
        setMicError(
          ev.error === "not-allowed"
            ? isMlMode
              ? "മൈക്രോഫോൺ അനുമതി നിരസിച്ചു. താഴെ മലയാളം വാചകം ടൈപ്പ് ചെയ്ത് പരീക്ഷിക്കാം."
              : "Microphone permission denied. Type a phrase below to detect verses."
            : isMlMode
              ? `മൈക്ക് താൽക്കാലികമായി നിർത്തി (${ev.error || "unavailable"}). താഴെ വാചകം ടൈപ്പ് ചെയ്യാം.`
              : `Mic paused (${ev.error || "unavailable"}). You can type phrases manually below.`
        );
        setListening(false);
      };
      rec.onend = () => {
        // Auto-resume Malayalam/English sermon listening after silence timeouts
        if (keepListeningRef.current) {
          restartTimerRef.current = window.setTimeout(() => {
            if (keepListeningRef.current) startRecognition(lang);
          }, 250);
        } else {
          setListening(false);
        }
      };
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      keepListeningRef.current = false;
      setMicError(
        isMlMode
          ? "മൈക്രോഫോൺ ആരംഭിക്കാൻ കഴിഞ്ഞില്ല. താഴെ വാചകം ടൈപ്പ് ചെയ്യുക."
          : "Could not start microphone stream. Type a sermon phrase below."
      );
      setListening(false);
    }
  }

  function toggleListening() {
    if (listening) {
      stopRecognition();
      return;
    }
    startRecognition(speechLang);
  }

  function handleLanguageSwitch(nextLang: "ml-IN" | "en-US") {
    setSpeechLang(nextLang);
    if (listening) {
      stopRecognition();
      window.setTimeout(() => startRecognition(nextLang), 120);
    }
  }

  async function handleGoLive(cand: VoiceVerseCandidate) {
    setBusyRef(cand.id);
    try {
      await onGoLiveReference(cand.referenceEn);
      // Consume mic buffer up to current phrase and clear projected verse to make room for next search
      resultStartIndexRef.current = latestResultLengthRef.current;

      const displayRef =
        isMlMode || speechLang === "ml-IN" ? cand.referenceMl : cand.referenceEn;
      setJustProjectedLabel(displayRef);
      setRecentProjected((prev) =>
        [
          { id: cand.id, referenceEn: cand.referenceEn, referenceMl: cand.referenceMl },
          ...prev.filter((item) => item.id !== cand.id),
        ].slice(0, 4)
      );

      const remaining = candidates.filter((c) => c.id !== cand.id);
      if (remaining.length === 0) {
        resetDismissedOnNextSpeechRef.current = false;
        setTranscript("");
        setDismissedIds(new Set());
      } else {
        // Multi-verse sentence: remove only the already-projected card so siblings stay clickable
        resetDismissedOnNextSpeechRef.current = true;
        setDismissedIds((prev) => {
          const next = new Set(prev);
          next.add(cand.id);
          return next;
        });
      }
    } finally {
      setBusyRef(null);
    }
  }

  async function handleReplayRecent(item: RecentVoiceProjection) {
    setBusyRef(item.id);
    try {
      await onGoLiveReference(item.referenceEn);
      setJustProjectedLabel(
        isMlMode || speechLang === "ml-IN" ? item.referenceMl : item.referenceEn
      );
    } finally {
      setBusyRef(null);
    }
  }

  async function handleQueue(cand: VoiceVerseCandidate) {
    if (!onQueueReference) return;
    setBusyRef(cand.id);
    try {
      await onQueueReference(cand.referenceEn);
    } finally {
      setBusyRef(null);
    }
  }

  function handleDismiss(id: string) {
    const remaining = candidates.filter((c) => c.id !== id);
    if (remaining.length === 0) {
      clearActiveSearch();
      return;
    }
    setDismissedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  return (
    <section
      data-testid="voice-verse-listener-panel"
      className="shrink-0 rounded-xl border border-emerald-400/30 bg-gradient-to-br from-[#0d1722] via-[#0c121c] to-[#12101a] p-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            data-testid="voice-verse-mic-btn"
            onClick={toggleListening}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
              listening
                ? "border-rose-400 bg-rose-500/20 text-rose-200 animate-pulse"
                : "border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
            }`}
          >
            {listening ? (
              <MicOff className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Mic className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {listening
                ? isMlMode
                  ? "മലയാളം കേൾക്കുന്നു..."
                  : "Listening"
                : isMlMode
                  ? "മൈക്ക് ഓൺ"
                  : speechSupported
                    ? "Listen Mic"
                    : "Voice Assist"}
            </span>
          </button>

          <div
            role="group"
            aria-label="Voice listener language"
            className="inline-flex shrink-0 overflow-hidden rounded-lg border border-white/12 bg-[#080c14]"
          >
            <button
              type="button"
              data-testid="voice-lang-ml-btn"
              aria-pressed={speechLang === "ml-IN"}
              onClick={() => handleLanguageSwitch("ml-IN")}
              className={`px-2 py-1.5 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                speechLang === "ml-IN"
                  ? "bg-[#d4b47b] text-[#14100b]"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              മലയാളം
            </button>
            <button
              type="button"
              data-testid="voice-lang-en-btn"
              aria-pressed={speechLang === "en-US"}
              onClick={() => handleLanguageSwitch("en-US")}
              className={`px-2 py-1.5 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap border-l border-white/10 ${
                speechLang === "en-US"
                  ? "bg-[#d4b47b] text-[#14100b]"
                  : "text-zinc-300 hover:text-white"
              }`}
            >
              EN
            </button>
          </div>

          <span className="hidden md:inline text-[11px] font-semibold text-zinc-300 truncate">
            {speechLang === "ml-IN"
              ? "മലയാളം വോയിസ്-ടു-വേഴ്സ് (പ്രസംഗ വാക്യ കണ്ടെത്തൽ)"
              : "Voice-to-Verse Sermon Detector"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            stopRecognition();
            onClose();
          }}
          aria-label="Close voice listener"
          className="shrink-0 rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Transcript / Manual Sermon Phrase Input */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          data-testid="voice-verse-transcript-input"
          value={transcript}
          onChange={(e) => {
            setTranscript(e.target.value);
            if (dismissedIds.size > 0) setDismissedIds(new Set());
            if (justProjectedLabel) setJustProjectedLabel(null);
          }}
          placeholder={
            speechLang === "ml-IN"
              ? "ഉദാ: യോഹന്നാന്റെ സുവിശേഷം 3-ാം അധ്യായം 16-ാം വാക്യം, ദാവീദിന്റെ 23-ാം സങ്കീർത്തനം..."
              : 'Spoken phrase or ref (e.g. "Turn to Psalm 23:1" or "prodigal son")...'
          }
          className="flex-1 min-w-[200px] rounded-lg border border-white/12 bg-[#080c14] px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#d4b47b] focus:outline-none"
        />
        {transcript && (
          <button
            type="button"
            onClick={clearActiveSearch}
            className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap"
          >
            Clear
          </button>
        )}
      </div>

      {/* Confirmation Banner after Auto-Clear on Go Live */}
      {justProjectedLabel && (
        <div
          data-testid="voice-auto-cleared-status"
          className="flex items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="truncate">
            Sent <strong>{justProjectedLabel}</strong> live — ready for the next verse
          </span>
        </div>
      )}

      {/* Quick Sermon Phrase Pills when empty */}
      {!transcript.trim() && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="text-zinc-500 font-medium">
            {speechLang === "ml-IN" ? "ഉദാഹരണങ്ങൾ:" : "Try:"}
          </span>
          {samplePhrases.map((phrase) => (
            <button
              key={phrase}
              type="button"
              onClick={() => {
                setDismissedIds(new Set());
                setJustProjectedLabel(null);
                setTranscript(phrase);
              }}
              className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-zinc-200 hover:border-[#d4b47b]/55 hover:text-white cursor-pointer text-left"
            >
              {phrase}
            </button>
          ))}
        </div>
      )}

      {micError && <p className="text-[11px] text-amber-300">{micError}</p>}

      {/* Detected Candidate Review Cards */}
      {candidates.length > 0 && (
        <div
          data-testid="voice-verse-candidates"
          className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5"
        >
          {candidates.slice(0, 6).map((cand) => {
            const isNamed = cand.kind === "named";
            const busy = busyRef === cand.id;
            return (
              <div
                key={cand.id}
                data-testid={`voice-candidate-${cand.id}`}
                className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                  isNamed
                    ? "border-[#d4b47b]/45 bg-[#d4b47b]/10"
                    : "border-sky-400/40 bg-sky-500/10"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        isNamed
                          ? "bg-[#d4b47b]/25 text-[#f3dfb6]"
                          : "bg-sky-500/25 text-sky-200"
                      }`}
                    >
                      {isNamed ? (
                        <BookOpen className="h-2.5 w-2.5" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                      )}
                      {isNamed
                        ? isMlMode
                          ? "വാക്യം"
                          : "Ref"
                        : isMlMode
                          ? "വിഷയം"
                          : "Topic"}
                    </span>
                    <strong className="truncate text-white">
                      {isMlMode || speechLang === "ml-IN" ? cand.referenceMl : cand.referenceEn}
                    </strong>
                    {(isMlMode || speechLang === "ml-IN") && (
                      <span className="text-[10px] font-mono-tabular text-zinc-400 truncate">
                        ({cand.referenceEn})
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[10.5px] text-zinc-400 mt-0.5">
                    {cand.hint ? `${cand.hint} · “${cand.matchedPhrase}”` : cand.matchedPhrase}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {onQueueReference && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleQueue(cand)}
                      title="Add to Service Queue"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/12 bg-white/[0.04] text-zinc-200 hover:border-[#d4b47b]/60 cursor-pointer"
                    >
                      <ListPlus className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    data-testid={`voice-golive-${cand.id}`}
                    onClick={() => void handleGoLive(cand)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#d4b47b] px-2 py-1 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer whitespace-nowrap"
                  >
                    <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                    <span>Go Live</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDismiss(cand.id)}
                    aria-label="Dismiss detected verse"
                    className="rounded p-1 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 1-Tap Recent Voice Recall Chips (stays handy even after auto-clear) */}
      {recentProjected.length > 0 && (
        <div
          data-testid="voice-recent-recall-strip"
          className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/[0.06] text-[11px]"
        >
          <span className="inline-flex items-center gap-1 text-zinc-400 font-medium">
            <History className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
            <span>Recent:</span>
          </span>
          {recentProjected.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={busyRef === item.id}
              data-testid={`voice-recent-${item.id}`}
              onClick={() => void handleReplayRecent(item)}
              title={`Re-project ${item.referenceEn}`}
              className="rounded-md border border-white/10 bg-[#080c14] px-2 py-0.5 text-zinc-200 hover:border-[#d4b47b]/60 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {isMlMode || speechLang === "ml-IN" ? item.referenceMl : item.referenceEn}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
