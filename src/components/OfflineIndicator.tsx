import { WifiOff } from "lucide-react";
import type { Locale } from "../types/bible";
import { useOnlineStatus } from "../hooks/useOnlineStatus";

interface Props {
  locale: Locale;
}

export function OfflineIndicator({ locale }: Props) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-[72px] md:bottom-4 left-3 right-3 sm:left-4 sm:right-auto z-40 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-600/95 px-3.5 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {locale === "ml"
          ? "ഓഫ്‌ലൈൻ മോഡ് — കാഷ് ചെയ്ത തിരുവചനം ലഭ്യമാണ്"
          : "Offline Mode — Reading cached scripture"}
      </span>
    </div>
  );
}
