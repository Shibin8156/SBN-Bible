import { Monitor as DisplayIcon, Piano as StageIcon, LibraryBig as LibraryIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlignCenter,
  AlignLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  Eye,
  Gauge,
  Keyboard,
  ListMusic,
  ListPlus,
  Minus,
  Monitor,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  SunMedium,
  Type,
  Upload,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Locale, ThemeMode } from "../../types/bible";
import type { SongDetail, SongSummary } from "../../types/songs";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../../lib/malayalam-font";
import type { SongsCategoryFilter, SongsCollectionTab } from "../../lib/songs-nav";
import {
  COMMON_MUSICAL_KEYS,
  SONGS_READER_THEMES,
  computeCapoShapeKey,
  resolveSongsThemeTokens,
  transposeMusicalKey,
  type SongStageAdjustment,
  type SongsCardStyle,
  type SongsCopyFormat,
  type SongsDefaultCategory,
  type SongsFontWeight,
  type SongsLineSpacing,
  type SongsReaderThemeId,
  type SongsScriptMode,
  type SongsUserPreferences,
} from "../../lib/songs-settings";
import { YouTubeSignLink } from "./YouTubeSignLink";

export type ScriptMode = SongsScriptMode;
export type SettingsDrawerTab = "display" | "stage" | "library";

interface Props {
  open: boolean;
  onClose: () => void;
  locale: Locale;
  appTheme: ThemeMode;
  selectedSong: SongDetail | null;
  slideCount: number;
  hasDualScript: boolean;
  preferences: SongsUserPreferences;
  onUpdatePreferences: (patch: Partial<SongsUserPreferences>) => void;
  onResetDisplayPreferences: () => void;
  onResetAllPreferences: () => void;
  malayalamFontId: MalayalamFontId;
  onChangeMalayalamFont: (id: MalayalamFontId) => void;
  stageAdjustment: SongStageAdjustment;
  onUpdateStageAdjustment: (patch: Partial<SongStageAdjustment>) => void;
  onResetStageAdjustment: () => void;
  autoScrollActive: boolean;
  onToggleAutoScroll: () => void;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  metronomeActive: boolean;
  metronomeBpm: number;
  metronomeBeat: number;
  metronomeSoundOn: boolean;
  onToggleMetronome: () => void;
  onChangeMetronomeBpm: (bpm: number) => void;
  onTapTempo: () => void;
  onToggleMetronomeSound: () => void;
  isSelectedSaved: boolean;
  onToggleSaveCurrent: () => void;
  isSelectedInSetlist: boolean;
  onToggleCurrentInSetlist: () => void;
  setlistCount: number;
  savedCount: number;
  onLaunchProjector: () => void;
  copied: boolean;
  onCopyLyrics: () => void;
  onOpenSearch: () => void;
  collectionTabs: SongsCollectionTab[];
  activeCategory: SongsCategoryFilter;
  savedOnly: boolean;
  onSelectCategory: (cat: SongsCategoryFilter) => void;
  onToggleSavedOnly: () => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onExportBackup: () => void;
  onImportBackupFile: (file: File) => void;
  importStatus: "idle" | "success" | "error";
  worshipSetlist: SongSummary[];
}

function SettingSwitch({
  id,
  label,
  description,
  checked,
  onChange,
  testId,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  testId?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[11px] leading-snug text-[#5B7597] dark:text-[#7E99BC]">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        data-testid={testId}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] ${
          checked
            ? "border-[#1D4ED8] bg-[#1D4ED8] dark:border-[#38BDF8] dark:bg-[#38BDF8]"
            : "border-[#1E3A5F]/20 dark:border-[#93C5FD]/25 bg-[#E2E8F0] dark:bg-[#1E293B]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-[#071120] shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function SongsSettingsDrawer({
  open,
  onClose,
  locale,
  appTheme,
  selectedSong,
  slideCount,
  hasDualScript,
  preferences,
  onUpdatePreferences,
  onResetDisplayPreferences,
  onResetAllPreferences,
  malayalamFontId,
  onChangeMalayalamFont,
  stageAdjustment,
  onUpdateStageAdjustment,
  onResetStageAdjustment,
  autoScrollActive,
  onToggleAutoScroll,
  wakeLockSupported,
  wakeLockActive,
  metronomeActive,
  metronomeBpm,
  metronomeBeat,
  metronomeSoundOn,
  onToggleMetronome,
  onChangeMetronomeBpm,
  onTapTempo,
  onToggleMetronomeSound,
  isSelectedSaved,
  onToggleSaveCurrent,
  isSelectedInSetlist,
  onToggleCurrentInSetlist,
  setlistCount,
  savedCount,
  onLaunchProjector,
  copied,
  onCopyLyrics,
  onOpenSearch,
  collectionTabs,
  activeCategory,
  savedOnly,
  onSelectCategory,
  onToggleSavedOnly,
  hasActiveFilters,
  onResetFilters,
  onExportBackup,
  onImportBackupFile,
  importStatus,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<SettingsDrawerTab>("display");
  const [fallbackKey, setFallbackKey] = useState<string>("G");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [activeTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const baseKey = selectedSong?.key?.trim() || fallbackKey;
  const soundingKey = transposeMusicalKey(baseKey, stageAdjustment.transpose);
  const capoShapeKey = computeCapoShapeKey(soundingKey, stageAdjustment.capo);
  const previewThemeTokens = resolveSongsThemeTokens(preferences.readerTheme, appTheme);
  const previewLine =
    selectedSong?.slides[0]?.split("\n")[0]?.trim() ||
    (isMl ? "എന്റെ യേശുവേ എൻ രക്ഷകാ" : "Praise the Lord, O my soul");

  const tabs: Array<{ id: SettingsDrawerTab; labelEn: string; labelMl: string }> = [
    { id: "display", labelEn: "Display", labelMl: "ദൃശ്യം" },
    { id: "stage", labelEn: "Stage", labelMl: "സ്റ്റേജ്" },
    { id: "library", labelEn: "Library", labelMl: "ശേഖരം" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={isMl ? "ഗാന ക്രമീകരണങ്ങൾ" : "Song settings"}
          data-testid="songs-settings-drawer"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#071120]/55"
          />

          <motion.aside
            initial={prefersReducedMotion ? { opacity: 1 } : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="song-settings relative z-10 flex h-full w-full max-w-md flex-col overflow-hidden border-l border-[#1E3A5F]/14 dark:border-[#93C5FD]/14 bg-[#FAFBFD] dark:bg-[#0D1829] shadow-2xl"
          >
            {/* Fixed Drawer Header + Sub-Tab Navigation */}
            <div className="shrink-0 z-20 border-b border-[#1E3A5F]/10 dark:border-[#93C5FD]/12 bg-[#FAFBFD] dark:bg-[#0D1829] px-5 pt-4 pb-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <SlidersHorizontal
                    className="h-4 w-4 text-[#1D4ED8] dark:text-[#38BDF8] shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="text-base font-bold text-[#0F213A] dark:text-[#F0F6FF] truncate">
                    {isMl ? "SBN ഗാന ക്രമീകരണങ്ങൾ" : "Songs Settings"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isMl ? "അടയ്ക്കുക" : "Close settings"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#445D7E] dark:text-[#9DB6D8] hover:bg-[#1E3A5F]/8 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Clean Segmented Tabs */}
              <div
                role="tablist"
                aria-label={isMl ? "ക്രമീകരണ വിഭാഗങ്ങൾ" : "Settings sections"}
                className="grid grid-cols-3 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1"
              >
                {tabs.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      data-testid={`settings-tab-${tab.id}`}
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[36px] rounded-lg px-2 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        selected
                          ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120] shadow-xs"
                          : "text-[#445D7E] dark:text-[#9DB6D8] hover:text-[#0F213A] dark:hover:text-white"
                      }`}
                    >
                      {tab.id === "display" ? <DisplayIcon/> : tab.id === "stage" ? <StageIcon/> : <LibraryIcon/>} {isMl ? tab.labelMl : tab.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div ref={scrollBodyRef} className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* ========================= TAB 1: DISPLAY ========================= */}
              {activeTab === "display" && (
                <div className="space-y-6" role="tabpanel" aria-label="Display settings">
                  {/* Live Sample Preview Card */}
                  <div
                    data-testid="settings-live-preview"
                    className="rounded-2xl border p-3.5 transition-colors"
                    style={
                      previewThemeTokens.isForcedTheme
                        ? {
                            backgroundColor: previewThemeTokens.articleStyle?.backgroundColor,
                            borderColor: previewThemeTokens.articleStyle?.borderColor,
                          }
                        : undefined
                    }
                  >
                    <p
                      className={`text-[11px] font-medium mb-1.5 ${
                        previewThemeTokens.isForcedTheme
                          ? previewThemeTokens.isDarkSurface
                            ? "text-white/60"
                            : "text-black/50"
                          : "text-[#5B7597] dark:text-[#7E99BC]"
                      }`}
                    >
                      {isMl ? "തത്സമയ മാതൃക" : "Live Preview"}
                    </p>
                    <p
                      className={`leading-snug ${
                        preferences.textAlign === "center" ? "text-center" : "text-left"
                      } ${preferences.fontWeight === "semibold" ? "font-semibold" : "font-normal"} ${
                        selectedSong?.category === "malayalam"
                          ? "scripture-serif-ml"
                          : "font-serif-en"
                      }`}
                      style={{
                        fontSize: `${Math.min(24, Math.max(14, Math.round(preferences.fontSize * 0.85)))}px`,
                        lineHeight:
                          preferences.lineSpacing === "compact"
                            ? 1.4
                            : preferences.lineSpacing === "relaxed"
                              ? 1.85
                              : 1.6,
                        color: previewThemeTokens.isForcedTheme
                          ? previewThemeTokens.primaryTextColor
                          : undefined,
                      }}
                    >
                      {preferences.showStanzaNumbers && (
                        <span
                          className="mr-1.5 font-sans font-semibold tabular-nums"
                          style={{
                            color: previewThemeTokens.isForcedTheme
                              ? previewThemeTokens.numberAccentColor
                              : undefined,
                          }}
                        >
                          1.
                        </span>
                      )}
                      {previewLine}
                    </p>
                  </div>

                  {/* Reading Canvas Theme Presets */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        <SunMedium className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "വായനാ തീം" : "Reading Surface Theme"}</span>
                      </h3>
                      {preferences.readerTheme !== "auto" && (
                        <button
                          type="button"
                          onClick={() => onUpdatePreferences({ readerTheme: "auto" })}
                          className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          {isMl ? "ഓട്ടോ ആക്കുക" : "Use Auto"}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {SONGS_READER_THEMES.map((preset) => {
                        const active = preferences.readerTheme === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`songs-theme-${preset.id}`}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdatePreferences({
                                readerTheme: preset.id as SongsReaderThemeId,
                              })
                            }
                            className={`flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25 dark:border-[#38BDF8] dark:ring-[#38BDF8]/25"
                                : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 hover:border-[#1D4ED8]/60"
                            } bg-white dark:bg-white/[0.04]`}
                          >
                            <span
                              aria-hidden="true"
                              className="inline-flex h-7 w-full items-center justify-between rounded-lg border border-black/10 px-2 text-xs font-bold"
                              style={{
                                backgroundColor: preset.swatchBg,
                                color: preset.swatchInk,
                              }}
                            >
                              <span>Aa</span>
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: preset.swatchAccent }}
                              />
                            </span>
                            <span className="w-full truncate text-[11px] font-semibold text-[#0F213A] dark:text-[#F0F6FF]">
                              {isMl ? preset.labelMl : preset.labelEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Script Mode */}
                  {hasDualScript && (
                    <section className="space-y-2 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                      <p className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        {isMl ? "ലിപി" : "Script Display"}
                      </p>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                        {(
                          [
                            { id: "primary", en: "Native", ml: "ലിപി" },
                            { id: "both", en: "Both", ml: "രണ്ടും" },
                            { id: "secondary", en: "Manglish", ml: "മംഗ്ലീഷ്" },
                          ] as const
                        ).map((opt) => {
                          const active = preferences.scriptMode === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`settings-script-${opt.id}`}
                              onClick={() => onUpdatePreferences({ scriptMode: opt.id })}
                              className={`min-h-[36px] rounded-lg py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120] shadow-xs"
                                  : "text-[#445D7E] dark:text-[#9DB6D8] hover:text-[#0F213A] dark:hover:text-white"
                              }`}
                            >
                              {isMl ? opt.ml : opt.en}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Typography: Size, Alignment, Line Height, Weight & Font */}
                  <section className="space-y-4 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        <Type className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "അക്ഷര ക്രമീകരണം" : "Typography & Layout"}</span>
                      </h3>
                      <button
                        type="button"
                        data-testid="settings-reset-display-btn"
                        onClick={onResetDisplayPreferences}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>{isMl ? "സാധാരണ നില" : "Reset Display"}</span>
                      </button>
                    </div>

                    {/* Text Size */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="songs-font-size-range"
                          className="text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]"
                        >
                          {isMl ? "അക്ഷര വലിപ്പം" : "Text Size"}
                        </label>
                        <span
                          data-testid="settings-font-size-value"
                          className="font-mono-tabular text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] tabular-nums"
                        >
                          {preferences.fontSize}px
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePreferences({
                              fontSize: Math.max(15, preferences.fontSize - 2),
                            })
                          }
                          aria-label="Decrease lyrics font size"
                          className="inline-flex h-9 w-11 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.05] text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
                        >
                          A-
                        </button>
                        <input
                          id="songs-font-size-range"
                          type="range"
                          min={15}
                          max={40}
                          step={1}
                          value={preferences.fontSize}
                          onChange={(e) =>
                            onUpdatePreferences({ fontSize: Number(e.target.value) })
                          }
                          className="flex-1 accent-[#1D4ED8] dark:accent-[#38BDF8] cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePreferences({
                              fontSize: Math.min(40, preferences.fontSize + 2),
                            })
                          }
                          aria-label="Increase lyrics font size"
                          className="inline-flex h-9 w-11 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.05] text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] cursor-pointer"
                        >
                          A+
                        </button>
                      </div>
                    </div>

                    {/* Alignment & Weight */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                          {isMl ? "വിന്യാസം" : "Alignment"}
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                          <button
                            type="button"
                            data-testid="settings-align-left"
                            onClick={() => onUpdatePreferences({ textAlign: "left" })}
                            className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              preferences.textAlign === "left"
                                ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                : "text-[#445D7E] dark:text-[#9DB6D8]"
                            }`}
                          >
                            <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isMl ? "ഇടത്" : "Left"}</span>
                          </button>
                          <button
                            type="button"
                            data-testid="settings-align-center"
                            onClick={() => onUpdatePreferences({ textAlign: "center" })}
                            className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              preferences.textAlign === "center"
                                ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                : "text-[#445D7E] dark:text-[#9DB6D8]"
                            }`}
                          >
                            <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isMl ? "മധ്യം" : "Center"}</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                          {isMl ? "കട്ടി" : "Font Weight"}
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                          {(
                            [
                              { id: "regular", en: "Regular", ml: "സാധാ" },
                              { id: "semibold", en: "Bold", ml: "കട്ടി" },
                            ] as const
                          ).map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              data-testid={`settings-weight-${w.id}`}
                              onClick={() =>
                                onUpdatePreferences({ fontWeight: w.id as SongsFontWeight })
                              }
                              className={`min-h-[34px] rounded-lg px-2 text-xs whitespace-nowrap cursor-pointer transition-colors ${
                                w.id === "semibold" ? "font-bold" : "font-medium"
                              } ${
                                preferences.fontWeight === w.id
                                  ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                  : "text-[#445D7E] dark:text-[#9DB6D8]"
                              }`}
                            >
                              {isMl ? w.ml : w.en}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Line Spacing */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                        {isMl ? "വരികൾക്കിടയിലെ അകലം" : "Line Spacing"}
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                        {(
                          [
                            { id: "compact", en: "Compact", ml: "കുറവ്" },
                            { id: "normal", en: "Balanced", ml: "മിതം" },
                            { id: "relaxed", en: "Relaxed", ml: "കൂടുതൽ" },
                          ] as const
                        ).map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            data-testid={`settings-spacing-${sp.id}`}
                            onClick={() =>
                              onUpdatePreferences({ lineSpacing: sp.id as SongsLineSpacing })
                            }
                            className={`min-h-[34px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              preferences.lineSpacing === sp.id
                                ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                : "text-[#445D7E] dark:text-[#9DB6D8]"
                            }`}
                          >
                            {isMl ? sp.ml : sp.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Stanza Card Style */}
                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                        {isMl ? "ഖണ്ഡിക ശൈലി" : "Stanza Layout Style"}
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                        {(
                          [
                            { id: "alternating", en: "Cards", ml: "കാർഡ്" },
                            { id: "minimal", en: "Minimal", ml: "ലളിതം" },
                            { id: "contrast", en: "Stage Box", ml: "ബോർഡർ" },
                          ] as const
                        ).map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            data-testid={`settings-cardstyle-${st.id}`}
                            onClick={() =>
                              onUpdatePreferences({ cardStyle: st.id as SongsCardStyle })
                            }
                            className={`min-h-[34px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              preferences.cardStyle === st.id
                                ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                : "text-[#445D7E] dark:text-[#9DB6D8]"
                            }`}
                          >
                            {isMl ? st.ml : st.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Malayalam Font */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="songs-ml-font-select"
                        className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]"
                      >
                        {isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam Font"}
                      </label>
                      <select
                        id="songs-ml-font-select"
                        data-testid="songs-ml-font-select"
                        value={malayalamFontId}
                        onChange={(e) =>
                          onChangeMalayalamFont(e.target.value as MalayalamFontId)
                        }
                        className="w-full rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-[#13233B] px-3 py-2 text-sm font-medium text-[#0F213A] dark:text-[#F0F6FF] focus:border-[#1D4ED8] dark:focus:border-[#38BDF8] focus:outline-none cursor-pointer"
                      >
                        {MALAYALAM_FONT_PRESETS.map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {isMl ? preset.labelMl : preset.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>
                  </section>

                  {/* Reading Visibility Switches */}
                  <section className="space-y-1 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC] mb-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "കാഴ്ച നിയന്ത്രണങ്ങൾ" : "Reader Controls"}</span>
                    </h3>

                    <SettingSwitch
                      id="switch-focus-header"
                      testId="settings-switch-focus-header"
                      label={isMl ? "ഫോക്കസ് മോഡ് (ചെറിയ തലക്കെട്ട്)" : "Compact Focus Header"}
                      description={
                        isMl
                          ? "വരികൾക്കായി മുകളിലെ ചിത്രം ചെറുതാക്കുക"
                          : "Shrink hero artwork for maximum lyrics space"
                      }
                      checked={preferences.focusHeader}
                      onChange={(focusHeader) => onUpdatePreferences({ focusHeader })}
                    />

                    <SettingSwitch
                      id="switch-stanza-numbers"
                      testId="settings-switch-stanza-numbers"
                      label={isMl ? "ഖണ്ഡിക നമ്പറുകൾ കാണിക്കുക" : "Show Stanza Numbers"}
                      description={
                        isMl
                          ? "ഓരോ ചരണത്തിന് മുന്നിലും 1, 2 നമ്പർ കാണിക്കുക"
                          : "Display verse numbers in the left gutter"
                      }
                      checked={preferences.showStanzaNumbers}
                      onChange={(showStanzaNumbers) =>
                        onUpdatePreferences({ showStanzaNumbers })
                      }
                    />

                    <SettingSwitch
                      id="switch-verse-jump"
                      testId="settings-switch-verse-jump"
                      label={isMl ? "വേഗത്തിലുള്ള ചരണം തിരഞ്ഞെടുക്കൽ" : "Stanza Quick-Jump Bar"}
                      description={
                        isMl
                          ? "വരികളുടെ മുകളിൽ ഖണ്ഡിക ബട്ടണുകൾ കാണിക്കുക"
                          : "Show quick buttons above lyrics to jump to any stanza"
                      }
                      checked={preferences.showVerseJumpBar}
                      onChange={(showVerseJumpBar) =>
                        onUpdatePreferences({ showVerseJumpBar })
                      }
                    />
                  </section>
                </div>
              )}

              {/* ========================= TAB 2: STAGE & TOOLS ========================= */}
              {activeTab === "stage" && (
                <div className="space-y-6" role="tabpanel" aria-label="Stage and worship tools">
                  {/* Musical Key & Capo Transposer */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        <Music2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "കീ ട്രാൻസ്പോസും കേപ്പോയും" : "Key Transpose & Capo"}</span>
                      </h3>
                      {(stageAdjustment.transpose !== 0 || stageAdjustment.capo !== 0) && (
                        <button
                          type="button"
                          data-testid="settings-reset-stage-key"
                          onClick={onResetStageAdjustment}
                          className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          {isMl ? "യഥാർത്ഥ കീ" : "Reset Key"}
                        </button>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] p-3.5 space-y-3.5">
                      {/* Reference Base Key (when song metadata lacks a key, allow setting base) */}
                      {!selectedSong?.key?.trim() && (
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="settings-fallback-key"
                            className="text-xs font-medium text-[#445D7E] dark:text-[#9DB6D8]"
                          >
                            {isMl ? "അടിസ്ഥാന കീ തിരഞ്ഞെടുക്കുക" : "Reference Base Key"}
                          </label>
                          <select
                            id="settings-fallback-key"
                            value={fallbackKey}
                            onChange={(e) => setFallbackKey(e.target.value)}
                            className="rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-[#FAFBFD] dark:bg-[#13233B] px-2.5 py-1 text-xs font-mono-tabular font-semibold text-[#0F213A] dark:text-[#F0F6FF]"
                          >
                            {COMMON_MUSICAL_KEYS.map((k) => (
                              <option key={k} value={k}>
                                {k}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {/* Live Key Readout Strip */}
                      <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F2F6FC] dark:bg-[#112036] p-2.5 text-center">
                        <div>
                          <span className="block text-[10px] font-medium text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "യഥാർത്ഥം" : "Original"}
                          </span>
                          <span className="font-mono-tabular text-sm font-bold text-[#0F213A] dark:text-[#F0F6FF]">
                            {baseKey}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-medium text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "മാറ്റിയ കീ" : "Sounding"}
                          </span>
                          <span
                            data-testid="settings-sounding-key"
                            className="font-mono-tabular text-sm font-bold text-[#1D4ED8] dark:text-[#38BDF8]"
                          >
                            {soundingKey}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-medium text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "കേപ്പോ ഷേപ്പ്" : "Play Shape"}
                          </span>
                          <span
                            data-testid="settings-capo-shape-key"
                            className="font-mono-tabular text-sm font-bold text-[#0F213A] dark:text-[#F0F6FF]"
                          >
                            {stageAdjustment.capo > 0 ? capoShapeKey : soundingKey}
                          </span>
                        </div>
                      </div>

                      {/* Semitone Stepper */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                          {isMl ? "സെമിറ്റോൺ മാറ്റം" : "Transpose"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid="settings-transpose-down"
                            disabled={stageAdjustment.transpose <= -6}
                            onClick={() =>
                              onUpdateStageAdjustment({
                                transpose: Math.max(-6, stageAdjustment.transpose - 1),
                              })
                            }
                            aria-label="Transpose down one semitone"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-[#FAFBFD] dark:bg-[#13233B] text-[#0F213A] dark:text-[#F0F6FF] disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span
                            data-testid="settings-transpose-value"
                            className="min-w-[44px] text-center font-mono-tabular text-xs font-bold text-[#0F213A] dark:text-[#F0F6FF] tabular-nums"
                          >
                            {stageAdjustment.transpose > 0
                              ? `+${stageAdjustment.transpose}`
                              : stageAdjustment.transpose}
                          </span>
                          <button
                            type="button"
                            data-testid="settings-transpose-up"
                            disabled={stageAdjustment.transpose >= 6}
                            onClick={() =>
                              onUpdateStageAdjustment({
                                transpose: Math.min(6, stageAdjustment.transpose + 1),
                              })
                            }
                            aria-label="Transpose up one semitone"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-[#FAFBFD] dark:bg-[#13233B] text-[#0F213A] dark:text-[#F0F6FF] disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {/* Capo Fret Selector */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                            {isMl ? "ഗിറ്റാർ കേപ്പോ" : "Guitar Capo Fret"}
                          </span>
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                            {stageAdjustment.capo === 0
                              ? isMl
                                ? "ഇല്ല"
                                : "None"
                              : `Fret ${stageAdjustment.capo}`}
                          </span>
                        </div>
                        <div className="grid grid-cols-8 gap-1">
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((fret) => {
                            const active = stageAdjustment.capo === fret;
                            return (
                              <button
                                key={fret}
                                type="button"
                                data-testid={`settings-capo-${fret}`}
                                onClick={() => onUpdateStageAdjustment({ capo: fret })}
                                className={`h-8 rounded-lg font-mono-tabular text-xs font-semibold cursor-pointer transition-colors ${
                                  active
                                    ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                    : "border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 text-[#445D7E] dark:text-[#9DB6D8] hover:border-[#1D4ED8]"
                                }`}
                              >
                                {fret === 0 ? "0" : fret}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Auto-Scroll Prompter */}
                  <section className="space-y-3 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "ഓട്ടോ സ്ക്രോൾ പ്രോംപ്റ്റർ" : "Auto-Scroll Prompter"}</span>
                      </h3>
                      <button
                        type="button"
                        data-testid="settings-autoscroll-toggle"
                        onClick={onToggleAutoScroll}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          autoScrollActive
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                        }`}
                      >
                        {autoScrollActive ? (
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        )}
                        <span>
                          {autoScrollActive
                            ? isMl
                              ? "നിർത്തുക"
                              : "Pause"
                            : isMl
                              ? "തുടങ്ങുക"
                              : "Start Scroll"}
                        </span>
                      </button>
                    </div>

                    <div className="space-y-2 rounded-2xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] p-3.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="songs-autoscroll-speed"
                          className="text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]"
                        >
                          {isMl ? "വേഗത" : "Scroll Speed"}
                        </label>
                        <span className="font-mono-tabular text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] tabular-nums">
                          {preferences.autoScrollSpeed.toFixed(1)}x
                        </span>
                      </div>
                      <input
                        id="songs-autoscroll-speed"
                        type="range"
                        min={0.4}
                        max={3.0}
                        step={0.2}
                        value={preferences.autoScrollSpeed}
                        onChange={(e) =>
                          onUpdatePreferences({ autoScrollSpeed: Number(e.target.value) })
                        }
                        className="w-full accent-[#1D4ED8] dark:accent-[#38BDF8] cursor-pointer"
                      />
                    </div>
                  </section>

                  {/* Metronome & Tap Tempo */}
                  <section className="space-y-3 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        {isMl ? "മെട്രോനോം & ടെമ്പോ" : "Metronome & Tap Tempo"}
                      </h3>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onToggleMetronomeSound}
                          aria-label={
                            metronomeSoundOn
                              ? "Mute metronome click"
                              : "Unmute metronome click"
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] text-[#445D7E] dark:text-[#9DB6D8] cursor-pointer"
                        >
                          {metronomeSoundOn ? (
                            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                        <button
                          type="button"
                          data-testid="settings-metronome-toggle"
                          onClick={onToggleMetronome}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            metronomeActive
                              ? "bg-rose-600 text-white hover:bg-rose-700"
                              : "border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                          }`}
                        >
                          {metronomeActive ? (
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {metronomeActive
                              ? isMl
                                ? "നിർത്തുക"
                                : "Stop"
                              : isMl
                                ? "ഓൺ ആക്കുക"
                                : "Start"}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            data-testid="settings-metronome-bpm"
                            className="font-mono-tabular text-lg font-bold text-[#0F213A] dark:text-[#F0F6FF] tabular-nums"
                          >
                            {metronomeBpm}
                          </span>
                          <span className="text-[11px] font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                            BPM
                          </span>
                        </div>

                        {/* 4-Beat Visual Indicator */}
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          {[0, 1, 2, 3].map((b) => {
                            const isBeat = metronomeActive && metronomeBeat === b;
                            return (
                              <span
                                key={b}
                                className={`h-2.5 w-2.5 rounded-full transition-transform ${
                                  isBeat
                                    ? b === 0
                                      ? "scale-125 bg-[#1D4ED8] dark:bg-[#38BDF8]"
                                      : "scale-110 bg-[#60A5FA] dark:bg-[#7DD3FC]"
                                    : "bg-[#CBD5E1] dark:bg-[#334155]"
                                }`}
                              />
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          data-testid="settings-tap-tempo-btn"
                          onClick={onTapTempo}
                          className="rounded-lg border border-[#1D4ED8]/30 dark:border-[#38BDF8]/30 bg-[#1D4ED8]/8 dark:bg-[#38BDF8]/12 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:bg-[#1D4ED8] hover:text-white dark:hover:bg-[#38BDF8] dark:hover:text-[#071120] cursor-pointer transition-colors"
                        >
                          {isMl ? "ടാപ്പ്" : "Tap Tempo"}
                        </button>
                      </div>

                      <input
                        type="range"
                        aria-label="Metronome tempo in BPM"
                        min={40}
                        max={200}
                        step={1}
                        value={metronomeBpm}
                        onChange={(e) => onChangeMetronomeBpm(Number(e.target.value))}
                        className="w-full accent-[#1D4ED8] dark:accent-[#38BDF8] cursor-pointer"
                      />
                    </div>
                  </section>

                  {/* Stage Actions, Keep Screen Awake & Copy Format */}
                  <section className="space-y-3 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <SettingSwitch
                      id="switch-keep-awake"
                      testId="settings-switch-wake-lock"
                      label={isMl ? "സ്ക്രീൻ ഓൺ ആയി നിലനിർത്തുക" : "Keep Screen Awake"}
                      description={
                        wakeLockSupported
                          ? wakeLockActive
                            ? isMl
                              ? "സ്ക്രീൻ ലോക്ക് ആകുന്നത് തടഞ്ഞു"
                              : "Screen Wake Lock active during singing"
                            : isMl
                              ? "ആരാധനയ്ക്കിടെ സ്ക്രീൻ അണയാതിരിക്കാൻ"
                              : "Prevent screen from sleeping on stage"
                          : isMl
                            ? "ഈ ബ്രൗസറിൽ ലഭ്യമല്ല"
                            : "Prevent screen dimming where supported"
                      }
                      checked={preferences.keepScreenAwake}
                      onChange={(keepScreenAwake) =>
                        onUpdatePreferences({ keepScreenAwake })
                      }
                    />

                    {/* Copy Format Selector */}
                    <div className="space-y-1.5 pt-1">
                      <span className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                        {isMl ? "കോപ്പി ശൈലി" : "Lyrics Copy Format"}
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-[#E9F0F9] dark:bg-[#13233B] p-1">
                        {(
                          [
                            { id: "plain", en: "Clean", ml: "സാധാ" },
                            { id: "slides", en: "Slides", ml: "സ്ലൈഡ്" },
                            { id: "bilingual", en: "Bilingual", ml: "രണ്ടും" },
                          ] as const
                        ).map((cf) => (
                          <button
                            key={cf.id}
                            type="button"
                            onClick={() =>
                              onUpdatePreferences({ copyFormat: cf.id as SongsCopyFormat })
                            }
                            className={`min-h-[34px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              preferences.copyFormat === cf.id
                                ? "bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#071120]"
                                : "text-[#445D7E] dark:text-[#9DB6D8]"
                            }`}
                          >
                            {isMl ? cf.ml : cf.en}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Stage Action Buttons */}
                    {selectedSong && (
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <button
                          type="button"
                          onClick={onToggleSaveCurrent}
                          aria-pressed={isSelectedSaved}
                          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            isSelectedSaved
                              ? "border-[#1D4ED8]/40 bg-[#1D4ED8]/10 text-[#1D4ED8] dark:border-[#38BDF8]/40 dark:bg-[#38BDF8]/16 dark:text-[#38BDF8]"
                              : "border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${isSelectedSaved ? "fill-current" : ""}`}
                            aria-hidden="true"
                          />
                          <span>
                            {isSelectedSaved
                              ? isMl
                                ? "സൂക്ഷിച്ചു"
                                : "Saved"
                              : isMl
                                ? "സൂക്ഷിക്കുക"
                                : "Save Song"}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="settings-copy-lyrics-btn"
                          onClick={onCopyLyrics}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] whitespace-nowrap cursor-pointer transition-colors"
                        >
                          {copied ? (
                            <Check
                              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {copied ? (isMl ? "പകർത്തി" : "Copied") : isMl ? "പകർത്തുക" : "Copy Lyrics"}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="settings-toggle-setlist-btn"
                          onClick={onToggleCurrentInSetlist}
                          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            isSelectedInSetlist
                              ? "border-emerald-600/35 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300"
                              : "border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                          }`}
                        >
                          {isSelectedInSetlist ? (
                            <ListMusic className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>
                            {isSelectedInSetlist
                              ? isMl
                                ? `സെറ്റ്ലിസ്റ്റിൽ (${setlistCount})`
                                : `In Setlist (${setlistCount})`
                              : isMl
                                ? "സെറ്റ്ലിസ്റ്റിൽ ചേർക്കുക"
                                : "Add to Setlist"}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="settings-launch-projector-btn"
                          onClick={() => {
                            onClose();
                            onLaunchProjector();
                          }}
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] px-3 py-2 text-xs font-semibold text-white dark:text-[#071120] hover:opacity-92 whitespace-nowrap cursor-pointer transition-opacity"
                        >
                          <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isMl ? "പ്രൊജക്ട് (SBN Live)" : "Open Projector"}</span>
                        </button>
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* ========================= TAB 3: LIBRARY & INFO ========================= */}
              {activeTab === "library" && (
                <div className="space-y-6" role="tabpanel" aria-label="Library and preferences">
                  {/* Startup & Navigation Preferences */}
                  <section className="space-y-2">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                      <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "ഗാനശേഖര ക്രമീകരണങ്ങൾ" : "Behavior & Navigation"}</span>
                    </h3>

                    <div className="space-y-1.5 pt-1">
                      <label
                        htmlFor="settings-default-category"
                        className="block text-xs font-medium text-[#0F213A] dark:text-[#F0F6FF]"
                      >
                        {isMl ? "ആരംഭ വിഭാഗം" : "Default Startup Collection"}
                      </label>
                      <select
                        id="settings-default-category"
                        data-testid="settings-default-category"
                        value={preferences.defaultCategory}
                        onChange={(e) =>
                          onUpdatePreferences({
                            defaultCategory: e.target.value as SongsDefaultCategory,
                          })
                        }
                        className="w-full rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-[#13233B] px-3 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] focus:border-[#1D4ED8] focus:outline-none cursor-pointer"
                      >
                        <option value="malayalam">
                          {isMl ? "മലയാളം ക്രിസ്തീയ ഗാനങ്ങൾ" : "Malayalam Christian Songs"}
                        </option>
                        <option value="sunday-school">
                          {isMl ? "സൺഡേ സ്കൂൾ ഗാനങ്ങൾ" : "Sunday School Songs"}
                        </option>
                        <option value="english">
                          {isMl ? "ഇംഗ്ലീഷ് ഗാനങ്ങൾ" : "English Worship Songs"}
                        </option>
                        <option value="all">{isMl ? "എല്ലാ ഗാനങ്ങളും" : "All Collections"}</option>
                      </select>
                    </div>

                    <div className="pt-1 divide-y divide-[#1E3A5F]/8 dark:divide-[#93C5FD]/10">
                      <SettingSwitch
                        id="switch-song-details"
                        testId="settings-switch-song-details"
                        label={isMl ? "താഴെ ഗാന വിവരങ്ങൾ കാണിക്കുക" : "Show Song Details Footer"}
                        description={
                          isMl
                            ? "രചയിതാവ്, കീ, യൂട്യൂബ് ലിങ്ക് എന്നിവ കാണിക്കുക"
                            : "Show author, key, slide count & YouTube sign below lyrics"
                        }
                        checked={preferences.showSongDetails}
                        onChange={(showSongDetails) =>
                          onUpdatePreferences({ showSongDetails })
                        }
                      />

                      <SettingSwitch
                        id="switch-arrow-nav"
                        testId="settings-switch-arrow-nav"
                        label={isMl ? "കീബോർഡ് ആരോ കീകൾ" : "Keyboard Arrow Navigation"}
                        description={
                          isMl
                            ? "അടുത്ത/മുമ്പത്തെ ഗാനത്തിലേക്ക് ഇടത്/വലത് കീ ഉപയോഗിക്കുക"
                            : "Flip between previous and next song with Left / Right keys"
                        }
                        checked={preferences.keyboardArrowNav}
                        onChange={(keyboardArrowNav) =>
                          onUpdatePreferences({ keyboardArrowNav })
                        }
                      />

                      <SettingSwitch
                        id="switch-autoscroll-top"
                        testId="settings-switch-scroll-top"
                        label={isMl ? "പുതിയ ഗാനത്തിൽ മുകളിലേക്ക് പോകുക" : "Scroll to Top on Song Switch"}
                        description={
                          isMl
                            ? "അടുത്ത ഗാനം തുറക്കുമ്പോൾ മുകളിലേക്ക് സ്ക്രോൾ ചെയ്യുക"
                            : "Automatically jump to verse 1 when switching songs"
                        }
                        checked={preferences.autoScrollTopOnNav}
                        onChange={(autoScrollTopOnNav) =>
                          onUpdatePreferences({ autoScrollTopOnNav })
                        }
                      />
                    </div>
                  </section>

                  {/* Browse & Collections */}
                  <section className="space-y-3 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        {isMl ? "വിഭാഗങ്ങൾ" : "Collections"}
                      </h3>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#38BDF8] hover:underline cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>{isMl ? "പുനഃക്രമീകരിക്കുക" : "Reset Filters"}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {collectionTabs.map((tab) => {
                        const active = !savedOnly && activeCategory === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              onSelectCategory(tab.id);
                              onClose();
                              onOpenSearch();
                            }}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                              active
                                ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120]"
                                : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          onToggleSavedOnly();
                          onClose();
                          onOpenSearch();
                        }}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          savedOnly
                            ? "border-[#1D4ED8] bg-[#1D4ED8] text-white dark:border-[#38BDF8] dark:bg-[#38BDF8] dark:text-[#071120]"
                            : "border-[#1E3A5F]/12 dark:border-[#93C5FD]/14 bg-white dark:bg-white/[0.04] text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8]"
                        }`}
                      >
                        {isMl ? `സൂക്ഷിച്ചവ (${savedCount})` : `Saved (${savedCount})`}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSearch();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                    >
                      <Search className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                      <span>{isMl ? "ഗാനങ്ങൾ തിരയുക (Ctrl+K)" : "Search All Songs (Ctrl+K)"}</span>
                    </button>
                  </section>

                  {/* Worship Data Backup & Restore */}
                  <section className="space-y-2.5 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        {isMl ? "ബാക്കപ്പ് & ക്രമീകരണങ്ങൾ" : "Backup & Reset"}
                      </h3>
                      <span className="font-mono-tabular text-[11px] text-[#5B7597] dark:text-[#7E99BC] tabular-nums">
                        {savedCount} {isMl ? "സൂക്ഷിച്ചവ" : "saved"} · {setlistCount}{" "}
                        {isMl ? "സെറ്റ്ലിസ്റ്റ്" : "queued"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        data-testid="settings-export-backup-btn"
                        onClick={onExportBackup}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                      >
                        <Download className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                        <span>{isMl ? "ബാക്കപ്പ് എടുക്കുക" : "Export Backup"}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="settings-import-backup-btn"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#1E3A5F]/14 dark:border-[#93C5FD]/16 bg-white dark:bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#0F213A] dark:text-[#F0F6FF] hover:border-[#1D4ED8] cursor-pointer transition-colors"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-[#38BDF8]" aria-hidden="true" />
                        <span>{isMl ? "തിരിച്ചെടുക്കുക" : "Restore Backup"}</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) onImportBackupFile(file);
                          e.currentTarget.value = "";
                        }}
                      />
                    </div>

                    {importStatus === "success" && (
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                        {isMl
                          ? "ബാക്കപ്പ് വിജയകരമായി പുനഃസ്ഥാപിച്ചു."
                          : "Saved songs and preferences restored."}
                      </p>
                    )}
                    {importStatus === "error" && (
                      <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                        {isMl
                          ? "സാധുവായ ബാക്കപ്പ് ഫയൽ തിരഞ്ഞെടുക്കുക."
                          : "Could not read backup file. Choose a valid SBN backup JSON."}
                      </p>
                    )}

                    <button
                      type="button"
                      data-testid="settings-reset-all-btn"
                      onClick={onResetAllPreferences}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/[0.05] px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "എല്ലാ ക്രമീകരണങ്ങളും പുനഃക്രമീകരിക്കുക" : "Reset All Settings to Default"}</span>
                    </button>
                  </section>

                  {/* Selected Song Details */}
                  {selectedSong && (
                    <section className="space-y-3 pt-3 border-t border-[#1E3A5F]/10 dark:border-[#93C5FD]/12">
                      <h3 className="text-xs font-semibold text-[#5B7597] dark:text-[#7E99BC]">
                        {isMl ? "ഗാന വിവരങ്ങൾ" : "Current Song Info"}
                      </h3>
                      <dl className="space-y-2 text-xs">
                        {selectedSong.nativeTitle &&
                          selectedSong.nativeTitle !== selectedSong.title && (
                            <div className="flex justify-between gap-3">
                              <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                                {isMl ? "ഇംഗ്ലീഷ് പേര്" : "Title"}
                              </dt>
                              <dd className="text-right font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                                {selectedSong.title}
                              </dd>
                            </div>
                          )}
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "വിഭാഗം" : "Category"}
                          </dt>
                          <dd className="text-right font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                            {isMl
                              ? selectedSong.categoryLabelMl
                              : selectedSong.categoryLabelEn}
                          </dd>
                        </div>
                        {selectedSong.key && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                              {isMl ? "കീ" : "Key"}
                            </dt>
                            <dd className="text-right font-mono-tabular font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                              {selectedSong.key}
                            </dd>
                          </div>
                        )}
                        {selectedSong.author && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                              {isMl ? "രചയിതാവ്" : "Author"}
                            </dt>
                            <dd className="text-right font-medium text-[#0F213A] dark:text-[#F0F6FF]">
                              {selectedSong.author}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#5B7597] dark:text-[#7E99BC]">
                            {isMl ? "ഭാഗങ്ങൾ" : "Slides"}
                          </dt>
                          <dd className="text-right font-mono-tabular font-medium text-[#0F213A] dark:text-[#F0F6FF] tabular-nums">
                            {slideCount}
                          </dd>
                        </div>
                      </dl>

                      {selectedSong.youtubeUrl && (
                        <div className="pt-1">
                          <YouTubeSignLink
                            url={selectedSong.youtubeUrl}
                            locale={locale}
                            testId="drawer-song-youtube-link"
                          />
                        </div>
                      )}

                      {selectedSong.notes && (
                        <p className="text-xs leading-relaxed text-[#445D7E] dark:text-[#9DB6D8] pt-1">
                          {selectedSong.notes}
                        </p>
                      )}
                    </section>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
