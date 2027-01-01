import type { Locale, NavTab } from "../types/bible";
import { ARK_MODE_ITEMS, type ArkMode } from "../lib/ark-nav";
import sbnArkLogoUrl from "../assets/sbn-ark-icon.webp";
import { ArrowLeft } from "lucide-react";

interface Props {
  locale: Locale;
  activeTab: NavTab;
  activeArkMode: ArkMode;
  onBrandClick: () => void;
  onSelectArkMode: (mode: ArkMode) => void;
  chromeHidden?: boolean;
}

export function AppHeader({
  locale,
  activeTab,
  activeArkMode,
  onBrandClick,
  onSelectArkMode,
  chromeHidden = false,
}: Props) {
  const isMl = locale === "ml";
  const isArkHome = activeArkMode === "ark";

  return (
    <header
      className={`no-print sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        chromeHidden ? "max-md:-translate-y-full max-md:pointer-events-none" : "translate-y-0"
      } ${
        isArkHome
          ? "border-b border-[#E5B567]/12 bg-[#070B14]/76 backdrop-blur-md"
          : activeArkMode === "songs"
            ? "border-b border-[#1D4ED8]/14 dark:border-[#60A5FA]/15 bg-[#F2F6FC]/92 dark:bg-[#081120]/92 backdrop-blur-2xl"
            : activeTab === "bible"
              ? "border-b border-black/10 dark:border-white/12 bg-white/95 dark:bg-black/95 backdrop-blur-2xl"
              : "border-b border-slate-900/[0.07] dark:border-white/[0.08] bg-[#F4F7FC]/90 dark:bg-[#060A14]/90 backdrop-blur-2xl backdrop-saturate-150"
      }`}
    >
      <div className="mx-auto flex h-[52px] md:h-[58px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6">
        {/* Left: Minimal SBN Ark Brand Lockup */}
        <button
          type="button"
          data-testid="sbn-ark-brand-btn"
          onClick={onBrandClick}
          className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer rounded-xl py-1 pr-1.5 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5B567]"
        >
          <span className="relative inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0B2340] via-[#1D4ED8] to-[#071124] shadow-[0_6px_18px_-4px_rgba(29,78,216,0.4)] ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3">
            <img
              src={sbnArkLogoUrl}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-contain"
            />
          </span>
          <span
            className={`font-display text-sm sm:text-[15px] font-bold tracking-[-0.02em] whitespace-nowrap ${
              isArkHome ? "text-[#F5F2EB]" : "text-[#0A1224] dark:text-[#F1F5FB]"
            }`}
          >
            SBN Ark
          </span>
        </button>

        {/* Right: Compact non-intrusive mode switcher / back-to-Ark pill ONLY on non-hero views */}
        {!isArkHome && (
          <nav
            data-testid="compact-header-mode-switcher"
            aria-label={isMl ? "SBN ആർക്ക് നാവിഗേഷൻ" : "Switch SBN Ark mode"}
            className="inline-flex items-center gap-0.5 rounded-full border border-slate-900/[0.1] dark:border-white/[0.14] bg-white/88 dark:bg-[#0D1628]/90 p-0.5 shadow-sm shrink-0"
          >
            <button
              type="button"
              data-testid="header-back-to-ark-btn"
              onClick={() => onSelectArkMode("ark")}
              title={isMl ? "SBN ആർക്ക് ഹോം" : "Back to SBN Ark"}
              aria-label={isMl ? "SBN ആർക്കിലേക്ക് മടങ്ങുക" : "Back to SBN Ark"}
              className="inline-flex h-8 w-8 sm:w-auto sm:px-2.5 items-center justify-center gap-1 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#0A1224] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Ark</span>
            </button>

            <span
              aria-hidden="true"
              className="h-4 w-px bg-slate-900/[0.1] dark:bg-white/[0.14] shrink-0 mx-0.5"
            />

            {ARK_MODE_ITEMS.map((item) => {
              const active = activeArkMode === item.id;
              return (
                <button
                  key={`header-pill-${item.id}`}
                  type="button"
                  data-testid={`header-mode-${item.id}-btn`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onSelectArkMode(item.id)}
                  className={`inline-flex h-8 items-center justify-center rounded-full px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? item.id === "live"
                        ? "bg-[#E5B567] text-[#070B14]"
                        : "bg-[#0A1224] dark:bg-[#E5B567] text-white dark:text-[#070B14]"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#0A1224] dark:hover:text-white"
                  }`}
                >
                  {isMl ? item.shortLabelMl : item.shortLabelEn}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
