import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, ExternalLink, Share, Smartphone, X } from "lucide-react";
import type { Locale } from "../types/bible";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { getPWAInstallGuideContent, type PWAInstallGuideMode } from "../lib/pwa-install-helpers";

interface GuideModalProps {
  open: boolean;
  locale: Locale;
  mode: PWAInstallGuideMode;
  onClose: () => void;
}

export function PWAInstallGuideModal({ open, locale, mode, onClose }: GuideModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const content = getPWAInstallGuideContent(mode, locale);
  const currentUrl = typeof window !== "undefined" ? window.location.href : "";

  async function handleCopyUrl() {
    if (!currentUrl) return;
    try {
      await navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for restricted clipboard contexts
      const input = document.getElementById("pwa-install-copy-url") as HTMLInputElement | null;
      if (input) {
        input.select();
        input.setSelectionRange(0, input.value.length);
        setCopied(document.execCommand?.("copy") ?? false);
      }
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-modal-title"
      data-testid="pwa-install-modal"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#1b1815]/12 dark:border-white/14 bg-[#faf7f2] dark:bg-[#1c1916] p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#9a743b]/12 dark:bg-[#c7a46b]/18 text-[#9a743b] dark:text-[#d4b47b]">
              {mode === "iframe" ? (
                <ExternalLink className="h-5 w-5" aria-hidden="true" />
              ) : mode === "ios-safari" ? (
                <Share className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="space-y-0.5">
              <h3
                id="pwa-install-modal-title"
                className="font-display text-lg font-semibold leading-snug text-[#1b1815] dark:text-[#f4efe6]"
              >
                {content.title}
              </h3>
              <p className="text-xs leading-relaxed text-[#6b6257] dark:text-[#b6aea2]">
                {content.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Close install instructions"}
            className="rounded-full p-1.5 text-[#6b6257] hover:bg-[#1b1815]/6 hover:text-[#1b1815] dark:text-[#b6aea2] dark:hover:bg-white/10 dark:hover:text-white cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="space-y-2.5 text-sm text-[#4a433b] dark:text-[#d5cec2] leading-relaxed">
          {content.steps.map((step, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1b1815]/8 dark:bg-white/10 font-mono-tabular text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        {content.showCopyUrl && currentUrl && (
          <div className="space-y-2.5 pt-1">
            {mode === "iframe" && (
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#9a743b] dark:bg-[#c7a46b] py-2.5 px-4 text-xs font-semibold text-white dark:text-[#1b1815] hover:brightness-110 transition-all"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "ബ്രൗസറിൽ തുറക്കുക" : "Open in Browser Tab"}</span>
              </a>
            )}
            <div className="flex items-center gap-2 rounded-2xl border border-[#1b1815]/12 dark:border-white/12 bg-white/80 dark:bg-[#12100e] p-1.5 pl-3">
              <input
                id="pwa-install-copy-url"
                type="text"
                readOnly
                value={currentUrl}
                aria-label={locale === "ml" ? "ആപ്പ് ലിങ്ക്" : "App link"}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 bg-transparent text-xs text-[#3b352e] dark:text-[#dcd5c9] focus:outline-none truncate"
              />
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-[#9a743b] dark:bg-[#c7a46b] px-3 text-xs font-semibold text-white dark:text-[#1b1815] hover:brightness-110 cursor-pointer transition-all"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{locale === "ml" ? "കോപ്പി ചെയ്തു" : "Copied"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{locale === "ml" ? "ലിങ്ക് കോപ്പി" : "Copy Link"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {content.note && (
          <p className="rounded-xl border border-[#9a743b]/20 bg-[#9a743b]/6 dark:border-[#c7a46b]/20 dark:bg-[#c7a46b]/10 px-3 py-2 text-xs text-[#5d4a2a] dark:text-[#e2caa0]">
            {content.note}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-[#1b1815] dark:bg-[#f3efe8] py-2.5 text-xs font-semibold text-[#f3efe8] dark:text-[#1b1815] hover:opacity-90 cursor-pointer transition-opacity"
        >
          {locale === "ml" ? "ശരി" : "Got it"}
        </button>
      </div>
    </div>,
    document.body
  );
}

interface Props {
  locale: Locale;
  variant?: "header" | "footer";
}

const BANNER_DISMISSED_KEY = "sbn_install_banner_dismissed_v1";

export function PWAInstallButton({ locale, variant = "header" }: Props) {
  const { isInstallable, isInstalled, guideMode, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(() => {
    try {
      return typeof window !== "undefined" && window.sessionStorage.getItem(BANNER_DISMISSED_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      const result = await install();
      if (result === "unavailable" || result === "error") {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  }

  function dismissBanner() {
    setBannerDismissed(true);
    try {
      window.sessionStorage.setItem(BANNER_DISMISSED_KEY, "1");
    } catch {
      // Ignore restricted storage
    }
  }

  const label = locale === "ml" ? "ഇൻസ്റ്റാൾ" : "Install";
  const ariaLabel = locale === "ml" ? "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക" : "Install SBN BIBLE app";
  const isFooter = variant === "footer";

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title={ariaLabel}
        aria-label={ariaLabel}
        data-testid="pwa-install-btn"
        className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c7a46b] ${
          isFooter ? "h-8 px-3 text-[11px]" : "h-7 w-7 sm:h-8 sm:w-auto sm:px-3 text-xs"
        } ${
          isInstallable
            ? isFooter
              ? "bg-[#c7a46b] text-[#1b1815] shadow-sm hover:brightness-110"
              : "bg-[#9a743b] dark:bg-[#c7a46b] text-white dark:text-[#1b1815] shadow-sm hover:brightness-110"
            : isFooter
              ? "border border-white/15 bg-white/6 text-[#f4efe6] hover:border-[#c7a46b]"
              : "border border-[#1b1815]/14 dark:border-white/15 bg-[#faf7f2]/85 dark:bg-white/8 text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] dark:hover:border-[#c7a46b]"
        }`}
      >
        <Download
          className={`h-3.5 w-3.5 shrink-0 ${
            isInstallable ? "" : isFooter ? "text-[#d4b47b]" : "text-[#9a743b] dark:text-[#d4b47b]"
          }`}
          aria-hidden="true"
        />
        <span className={isFooter ? "inline" : "hidden sm:inline"}>{label}</span>
      </button>

      {isInstallable && !bannerDismissed && typeof document !== "undefined" &&
        createPortal(
          <div
            data-testid="pwa-native-install-banner"
            className="no-print fixed bottom-[68px] md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-40 flex items-center justify-between gap-3 rounded-2xl border border-[#9a743b]/35 bg-[#1b1815]/95 px-3.5 py-2.5 text-[#f4efe6] shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#9a743b] text-white">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {locale === "ml" ? "SBN BIBLE ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക" : "Install SBN BIBLE App"}
                </p>
                <p className="text-[11px] text-[#c7bdb0] truncate">
                  {locale === "ml"
                    ? "ഓഫ്‌ലൈൻ വായനയും ഓട്ടോ-അപ്ഡേറ്റുകളും"
                    : "Offline reading & automatic updates"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleClick()}
                className="rounded-full bg-[#c7a46b] px-3 py-1.5 text-xs font-semibold text-[#1b1815] hover:brightness-110 cursor-pointer transition-all"
              >
                {label}
              </button>
              <button
                type="button"
                onClick={dismissBanner}
                aria-label={locale === "ml" ? "അടയ്ക്കുക" : "Dismiss install prompt"}
                className="rounded-full p-1 text-[#b6aea2] hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>,
          document.body
        )}

      <PWAInstallGuideModal
        open={showGuide}
        locale={locale}
        mode={guideMode}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
}
