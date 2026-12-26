import { useEffect, useState } from "react";
import { WifiOff, CloudDownload, CheckCircle2, RefreshCw } from "lucide-react";
import type { Locale } from "../types/bible";
import { useOnlineStatus } from "../hooks/useOnlineStatus";
import { useOfflineBundles } from "../hooks/useOfflineBundles";
import { getOfflineStatusSummary } from "../lib/offline-helpers";

interface Props {
  locale: Locale;
}

export function OfflineIndicator({ locale }: Props) {
  const isOnline = useOnlineStatus();
  const { status } = useOfflineBundles();
  const [updatingApp, setUpdatingApp] = useState(false);

  useEffect(() => {
    const onUpdating = () => setUpdatingApp(true);
    window.addEventListener("sbn-app-updating", onUpdating);
    return () => window.removeEventListener("sbn-app-updating", onUpdating);
  }, []);

  if (updatingApp) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="app-updating-indicator"
        className="no-print fixed bottom-[72px] md:bottom-4 left-3 right-3 sm:left-4 sm:right-auto z-50 flex items-center gap-2 rounded-xl border border-[#9a743b]/40 bg-[#1b1815]/95 px-3.5 py-2 text-xs font-semibold text-[#f4efe6] shadow-xl backdrop-blur-md"
      >
        <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-[#d4b47b]" aria-hidden="true" />
        <span>{locale === "ml" ? "പുതിയ പതിപ്പിലേക്ക് അപ്ഡേറ്റ് ചെയ്യുന്നു..." : "Updating to latest version..."}</span>
      </div>
    );
  }

  // While online, only show the compact toast during active background sync
  if (isOnline && !status.downloading) {
    return null;
  }

  const label = getOfflineStatusSummary(status, locale);
  const ready = status.bibleReady && status.songsReady;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className={`no-print fixed bottom-[72px] md:bottom-4 left-3 right-3 sm:left-4 sm:right-auto z-40 flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md ${
        status.downloading
          ? "border-[#60a5fa]/40 bg-[#1d4ed8]/95"
          : ready
            ? "border-emerald-400/40 bg-emerald-700/95"
            : "border-amber-400/40 bg-amber-600/95"
      }`}
    >
      {status.downloading ? (
        <CloudDownload className="h-3.5 w-3.5 shrink-0 animate-pulse" aria-hidden="true" />
      ) : ready ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </div>
  );
}
