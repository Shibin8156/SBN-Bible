import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import type { Locale } from "../types/bible";

interface Props {
  locale: Locale;
  onTranscript: (text: string) => void;
  onError?: (message: string) => void;
  compact?: boolean;
  className?: string;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      if (commaIdx === -1) {
        reject(new Error("Failed to encode recorded audio."));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error("Failed to read recorded audio."));
    reader.readAsDataURL(blob);
  });
}

function getSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "audio/webm";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "audio/webm";
}

export function VoiceMicButton({
  locale,
  onTranscript,
  onError,
  compact = false,
  className = "",
}: Props) {
  const [status, setStatus] = useState<"idle" | "recording" | "transcribing">("idle");
  const [seconds, setSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function startRecording() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      onError?.(
        locale === "ml"
          ? "ഈ ബ്രൗസറിൽ മൈക്രോഫോൺ റെക്കോർഡിംഗ് ലഭ്യമല്ല."
          : "Microphone recording is not supported in this browser."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = getSupportedMimeType();
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || mimeType });
        chunksRef.current = [];
        if (blob.size < 200) {
          setStatus("idle");
          return;
        }

        setStatus("transcribing");
        try {
          const audioBase64 = await blobToBase64(blob);
          const resp = await fetch("/api/audio/transcribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64,
              mimeType: blob.type || mimeType,
              languageHint: locale,
            }),
          });
          const data = (await resp.json()) as { transcript?: string; error?: string };
          if (!resp.ok) {
            throw new Error(data.error || "Transcription failed.");
          }
          if (data.transcript?.trim()) {
            onTranscript(data.transcript.trim());
          } else {
            onError?.(
              locale === "ml"
                ? "ശബ്ദം വ്യക്തമായി തിരിച്ചറിയാൻ കഴിഞ്ഞില്ല."
                : "No speech detected in the recording."
            );
          }
        } catch (err) {
          onError?.(err instanceof Error ? err.message : "Audio transcription failed.");
        } finally {
          setStatus("idle");
          setSeconds(0);
        }
      };

      setSeconds(0);
      setStatus("recording");
      recorder.start();
      timerRef.current = window.setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } catch {
      onError?.(
        locale === "ml"
          ? "മൈക്രോഫോൺ അനുമതി ലഭിച്ചില്ല."
          : "Microphone permission was denied or unavailable."
      );
      setStatus("idle");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  const label =
    status === "recording"
      ? locale === "ml"
        ? `നിർത്തുക (${seconds}s)`
        : `Stop (${seconds}s)`
      : status === "transcribing"
        ? locale === "ml"
          ? "മാറ്റിയെഴുതുന്നു..."
          : "Transcribing..."
        : locale === "ml"
          ? "ശബ്ദം വഴി നൽകുക"
          : "Speak";

  return (
    <button
      type="button"
      onClick={status === "recording" ? stopRecording : startRecording}
      disabled={status === "transcribing"}
      title={
        status === "recording"
          ? locale === "ml"
            ? "റെക്കോർഡിംഗ് നിർത്താൻ ക്ലിക്ക് ചെയ്യുക"
            : "Click to stop and transcribe audio"
          : locale === "ml"
            ? "മൈക്രോഫോൺ വഴി സംസാരിച്ച് ടെക്സ്റ്റ് നൽകുക"
            : "Record voice with microphone and transcribe"
      }
      aria-label={label}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
        status === "recording"
          ? "border-rose-500 bg-rose-500/12 text-rose-600 dark:text-rose-400"
          : "border-[#1b1815]/14 dark:border-white/14 bg-[#faf7f2]/90 dark:bg-[#1c1916] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] hover:text-[#9a743b] dark:hover:border-[#d4b47b] dark:hover:text-[#d4b47b]"
      } ${compact ? "px-3 py-2 text-xs font-medium" : "px-3.5 py-2.5 text-xs font-semibold"} ${className}`}
    >
      {status === "recording" ? (
        <>
          <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
          <Square className="h-3.5 w-3.5 fill-current" />
          <span>{seconds}s</span>
        </>
      ) : status === "transcribing" ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin text-[#9a743b] dark:text-[#d4b47b]" />
          {!compact && <span>{label}</span>}
        </>
      ) : (
        <>
          <Mic className="h-4 w-4" />
          {!compact && <span>{label}</span>}
        </>
      )}
    </button>
  );
}
