import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import type { Locale } from "../types/bible";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface Props {
  locale: Locale;
}

export function PWAInstallButton({ locale }: Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#9a743b] dark:bg-[#c7a46b] px-3 text-xs font-semibold text-white dark:text-[#1b1815] shadow-sm hover:brightness-110 whitespace-nowrap shrink-0 cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a743b]"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{locale === "ml" ? "ഇൻസ്റ്റാൾ" : "Install"}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#1b1815]/14 dark:border-white/15 bg-[#faf7f2]/85 dark:bg-white/8 px-3 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Download className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
          <span>{locale === "ml" ? "ഇൻസ്റ്റാൾ" : "Install"}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl border border-[#1b1815]/10 dark:border-white/12 bg-[#faf7f2] dark:bg-[#1c1916] p-6 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                  {locale === "ml" ? "iPhone / iPad-ൽ ഇൻസ്റ്റാൾ ചെയ്യുക" : "Install SBN BIBLE on iOS"}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="rounded-full p-1 text-[#6b6257] hover:text-[#1b1815] dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-[#574f46] dark:text-[#c7bfb4] leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-[#9a743b] dark:text-[#d4b47b]">1.</span>
                  <span>
                    {locale === "ml" ? "Safari-യിലെ " : "Tap the "}
                    <strong className="inline-flex items-center gap-1 text-[#1b1815] dark:text-white">
                      <Share className="h-3.5 w-3.5" aria-hidden="true" />
                      {locale === "ml" ? "Share" : "Share"}
                    </strong>{" "}
                    {locale === "ml" ? "ബട്ടൺ അമർത്തുക." : "button in Safari."}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tabular font-semibold text-[#9a743b] dark:text-[#d4b47b]">2.</span>
                  <span>
                    {locale === "ml"
                      ? "താഴേക്ക് സ്ക്രോൾ ചെയ്ത് 'Add to Home Screen' തിരഞ്ഞെടുക്കുക."
                      : "Scroll down and tap 'Add to Home Screen' for offline Bible reading."}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-full bg-[#1b1815] dark:bg-[#f3efe8] py-2.5 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] hover:opacity-90 cursor-pointer"
              >
                {locale === "ml" ? "ശരി" : "Got it"}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
