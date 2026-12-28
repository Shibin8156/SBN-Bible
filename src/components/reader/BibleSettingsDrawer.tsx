import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertTriangle,
  AlignJustify,
  AlignLeft,
  BookOpen,
  Check,
  Columns2,
  Compass,
  Copy,
  Download,
  Eye,
  FileJson,
  Headphones,
  Languages,
  Layers,
  Loader2,
  Maximize2,
  Moon,
  Palette,
  Play,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Square,
  Sun,
  Type,
  Upload,
  Volume2,
  X,
} from "lucide-react";
import type { CanonBook, Locale, ThemeMode } from "../../types/bible";
import { TRANSLATIONS } from "../../data/canon";
import {
  MALAYALAM_FONT_PRESETS,
  getMalayalamFontPreset,
  type MalayalamFontId,
} from "../../lib/malayalam-font";
import {
  AUDIO_TONE_PRESETS,
  AUDIO_VOICE_PRESETS,
  type AudioBiblePreferences,
  type AudioReadingTone,
  type AudioVoiceId,
} from "../../lib/audio-bible";
import type { AudioPlaybackMode } from "../../lib/audio-media-session";
import { AUDIO_SPEED_OPTIONS } from "../../lib/reader-helpers";
import {
  READER_BG_SWATCHES,
  READER_COLOR_PRESETS,
  READER_TEXT_SWATCHES,
  applyCustomBackgroundColor,
  applyCustomFontColor,
  getContrastRatio,
  isLowContrastPair,
  resolveReaderColors,
  type ReaderAppearancePreference,
  type ReaderPresetId,
} from "../../lib/reader-appearance";
import {
  BIBLE_ENGLISH_FONT_OPTIONS,
  BIBLE_READING_PROFILES,
  DEFAULT_BIBLE_READER_SETTINGS,
  buildBibleSettingsExportPayload,
  findMatchingReadingProfile,
  formatCopiedScripture,
  parseBibleSettingsImportPayload,
  resolveBibleTypographyTokens,
  type BibleChapterHeaderStyle,
  type BibleColumnMeasure,
  type BibleCopyFormat,
  type BibleEnglishFont,
  type BibleFontWeight,
  type BibleLetterSpacing,
  type BibleLineSpacing,
  type BibleParallelLayout,
  type BibleReaderSettings,
  type BibleReadingFlow,
  type BibleReadingProfile,
  type BibleTextAlign,
  type BibleVerseNumbersStyle,
  type BibleVerseSpacing,
} from "../../lib/reader-settings";
import type { StudyLinksMode } from "../../lib/verse-entities";

export type BibleSettingsTabId = "appearance" | "typography" | "layout" | "audio";

interface Props {
  open: boolean;
  initialTab?: BibleSettingsTabId;
  onClose: () => void;
  locale: Locale;
  onToggleLocale?: () => void;
  deviceTheme: ThemeMode;
  onToggleDeviceTheme: () => void;
  onPrintChapter?: () => void;
  currentBook: CanonBook;
  chapter: number;
  primaryId: string;
  onSelectPrimaryId?: (id: string) => void;
  compareId: string | null;
  onSelectCompareId: (id: string | null) => void;
  sampleVerseEn?: string;
  sampleVerseMl?: string;
  sampleHeading?: string;
  settings: BibleReaderSettings;
  onUpdateSettings: (patch: Partial<BibleReaderSettings>) => void;
  onResetDisplaySettings: () => void;
  onResetAllSettings: () => void;
  appearance: ReaderAppearancePreference;
  onChangeAppearance: (next: ReaderAppearancePreference) => void;
  malayalamFontId: MalayalamFontId;
  onChangeMalayalamFont: (id: MalayalamFontId) => void;
  studyLinksMode: StudyLinksMode;
  onChangeStudyLinksMode: (mode: StudyLinksMode) => void;
  distractionFree: boolean;
  onToggleDistractionFree: () => void;
  showSideNotes: boolean;
  onToggleSideNotes: () => void;
  showPassageVisuals: boolean;
  onTogglePassageVisuals: () => void;
  hasChapterScenes: boolean;
  speaking?: boolean;
  onToggleSpeech?: () => void;
  audioPrefs: AudioBiblePreferences;
  speechRate: number;
  playbackMode: AudioPlaybackMode;
  previewingVoiceId: AudioVoiceId | null;
  onChangeAudioVoice: (voice: AudioVoiceId) => void;
  onPreviewAudioVoice: (voice: AudioVoiceId) => void;
  onChangeAudioTone: (tone: AudioReadingTone) => void;
  onChangeSpeechRate: (rate: number) => void;
  onChangePlaybackMode: (mode: AudioPlaybackMode) => void;
  onOpenAudioSheet: () => void;
  savedBookmarksCount?: number;
  savedHighlightsCount?: number;
  bookCacheProgress: {
    active: boolean;
    completed: number;
    total: number;
    bookName?: string;
  } | null;
  onSaveBookOffline: () => void;
  onImportScriptureFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importStatus: string | null;
}

function SettingSwitchRow({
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
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-[11px] leading-snug text-[#6b6257] dark:text-[#a89f93]">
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
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a743b] ${
          checked
            ? "border-[#9a743b] bg-[#9a743b] dark:border-[#d4b47b] dark:bg-[#d4b47b]"
            : "border-[#1b1815]/18 dark:border-white/20 bg-[#e6dfd3] dark:bg-[#2a2520]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-[#141210] shadow-xs transition-transform ${
            checked ? "translate-x-5" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function BibleSettingsDrawer({
  open,
  initialTab = "appearance",
  onClose,
  locale,
  onToggleLocale,
  deviceTheme,
  onToggleDeviceTheme,
  onPrintChapter,
  currentBook,
  chapter,
  primaryId,
  onSelectPrimaryId,
  compareId,
  onSelectCompareId,
  sampleVerseEn,
  sampleVerseMl,
  sampleHeading,
  settings,
  onUpdateSettings,
  onResetDisplaySettings,
  onResetAllSettings,
  appearance,
  onChangeAppearance,
  malayalamFontId,
  onChangeMalayalamFont,
  studyLinksMode,
  onChangeStudyLinksMode,
  distractionFree,
  onToggleDistractionFree,
  showSideNotes,
  onToggleSideNotes,
  showPassageVisuals,
  onTogglePassageVisuals,
  hasChapterScenes,
  speaking = false,
  onToggleSpeech,
  audioPrefs,
  speechRate,
  playbackMode,
  previewingVoiceId,
  onChangeAudioVoice,
  onPreviewAudioVoice,
  onChangeAudioTone,
  onChangeSpeechRate,
  onChangePlaybackMode,
  onOpenAudioSheet,
  savedBookmarksCount = 0,
  savedHighlightsCount = 0,
  bookCacheProgress,
  onSaveBookOffline,
  onImportScriptureFile,
  importStatus,
}: Props) {
  const isMl = locale === "ml";
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<BibleSettingsTabId>(initialTab);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const settingsImportRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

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

  const resolvedColors = resolveReaderColors(appearance, deviceTheme);
  const contrastRatio = getContrastRatio(resolvedColors.backgroundColor, resolvedColors.textColor);
  const lowContrast = isLowContrastPair(resolvedColors.backgroundColor, resolvedColors.textColor);
  const tokens = resolveBibleTypographyTokens(settings);
  const mlPreset = getMalayalamFontPreset(malayalamFontId);
  const isPrimaryMalayalam = primaryId.startsWith("ml");
  const activeProfileId = findMatchingReadingProfile(settings, appearance);
  const activePresetMeta = READER_COLOR_PRESETS.find((p) => p.id === appearance.presetId);

  const previewHeadingText =
    sampleHeading || (isMl ? "വചനത്തിന്റെ വെളിച്ചം" : "The Living Word");
  const previewPrimaryLine = isPrimaryMalayalam
    ? sampleVerseMl || "ആദിയിൽ വചനം ഉണ്ടായിരുന്നു; വചനം ദൈവത്തോടുകൂടെ ആയിരുന്നു."
    : sampleVerseEn || "In the beginning was the Word, and the Word was with God.";
  const previewSecondLine = isPrimaryMalayalam
    ? "വചനം ജഡമായി തീർന്നു കൃപയും സത്യവും നിറഞ്ഞവനായി നമ്മുടെ ഇടയിൽ വസിച്ചു."
    : "And the Word became flesh, and lived among us, full of grace and truth.";

  const copyPreviewText = formatCopiedScripture({
    reference: `${isMl ? currentBook.nameMl : currentBook.nameEn} ${chapter}:1`,
    translationCode: TRANSLATIONS.find((t) => t.id === primaryId)?.code || "WEB",
    verses: [{ verse: 1, text: previewPrimaryLine }],
    format: settings.copyFormat,
  });

  function handleSelectPreset(presetId: Exclude<ReaderPresetId, "custom">) {
    if (presetId === "auto") {
      onChangeAppearance({
        presetId: "auto",
        customBgColor: deviceTheme === "dark" ? "#000000" : "#ffffff",
        customTextColor: deviceTheme === "dark" ? "#ffffff" : "#000000",
      });
      return;
    }
    const preset = READER_COLOR_PRESETS.find((p) => p.id === presetId);
    onChangeAppearance({
      presetId,
      customBgColor: preset?.previewBg ?? "#ffffff",
      customTextColor: preset?.previewText ?? "#000000",
    });
  }

  function handleApplyProfile(profile: BibleReadingProfile) {
    onUpdateSettings(profile.settingsPatch);
    handleSelectPreset(profile.appearancePresetId);
  }

  function handleExportSettingsJson() {
    const payload = buildBibleSettingsExportPayload({
      settings,
      appearance,
      malayalamFontId,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sbn-bible-settings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice(
      isMl
        ? "ക്രമീകരണങ്ങൾ JSON ഫയലായി ഡൗൺലോഡ് ചെയ്തു."
        : "Reader settings exported as JSON."
    );
  }

  async function handleImportSettingsJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = parseBibleSettingsImportPayload(raw);
      if (!parsed) {
        setBackupNotice(
          isMl
            ? "സാധുവായ SBN ബൈബിൾ ക്രമീകരണ ഫയൽ തിരഞ്ഞെടുക്കുക."
            : "Invalid SBN Bible settings JSON file."
        );
        return;
      }
      onUpdateSettings(parsed.settings);
      onChangeAppearance(parsed.appearance);
      onChangeMalayalamFont(parsed.malayalamFontId);
      setBackupNotice(
        isMl
          ? "ക്രമീകരണങ്ങൾ വിജയകരമായി പുനഃസ്ഥാപിച്ചു."
          : "Settings imported and applied."
      );
    } catch {
      setBackupNotice(
        isMl ? "ഫയൽ വായിക്കാൻ സാധിച്ചില്ല." : "Could not read backup file."
      );
    } finally {
      e.target.value = "";
    }
  }

  const tabs: Array<{
    id: BibleSettingsTabId;
    labelEn: string;
    labelMl: string;
    Icon: typeof Palette;
  }> = [
    { id: "appearance", labelEn: "Paper", labelMl: "പേപ്പർ", Icon: Palette },
    { id: "typography", labelEn: "Type", labelMl: "അക്ഷരം", Icon: Type },
    { id: "layout", labelEn: "Study", labelMl: "പഠനം", Icon: BookOpen },
    { id: "audio", labelEn: "Audio", labelMl: "ഓഡിയോ", Icon: Headphones },
  ];

  const hasCustomWarmth = settings.blueLightWarmth > 0;
  const activeEditionCode = TRANSLATIONS.find((t) => t.id === primaryId)?.code || primaryId;
  const activePaperName = isMl
    ? activePresetMeta?.labelMl || "കസ്റ്റം"
    : activePresetMeta?.labelEn || "Custom";

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={isMl ? "ബൈബിൾ ക്രമീകരണങ്ങൾ" : "SBN Bible Settings"}
          data-testid="bible-settings-drawer"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#12100e]/55 backdrop-blur-[2px]"
          />

          {/* Slide-Over Settings Studio */}
          <motion.aside
            initial={prefersReducedMotion ? { opacity: 1 } : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-[520px] flex-col overflow-hidden border-l border-[#1b1815]/12 dark:border-white/12 bg-[#faf7f2] dark:bg-[#141210] shadow-2xl"
          >
            {/* Header + Quick Workspace Actions + Icon Tabs */}
            <div className="shrink-0 z-20 border-b border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-[#141210] px-4 sm:px-5 pt-4 pb-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#9a743b]/30 dark:border-[#d4b47b]/30 bg-[#9a743b]/10 dark:bg-[#d4b47b]/14 text-[#8c642c] dark:text-[#d4b47b]">
                    <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border border-[#faf7f2] dark:border-[#141210] shadow-xs"
                      style={{
                        background: `linear-gradient(135deg, ${resolvedColors.backgroundColor} 52%, ${resolvedColors.textColor} 52%)`,
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-bold text-[#1b1815] dark:text-[#f4efe6] truncate leading-tight">
                      {isMl ? "SBN ബൈബിൾ ക്രമീകരണങ്ങൾ" : "Reader Settings Studio"}
                    </h2>
                    <p className="text-[11px] text-[#6b6257] dark:text-[#a89f93] truncate font-mono-tabular tabular-nums">
                      {isMl ? currentBook.nameMl : currentBook.nameEn} {chapter} ·{" "}
                      {activeEditionCode} · {settings.fontSize}px · {activePaperName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {onToggleLocale && (
                    <button
                      type="button"
                      data-testid="bible-settings-locale-btn"
                      onClick={onToggleLocale}
                      aria-label={isMl ? "Switch to English" : "മലയാളത്തിലേക്ക് മാറ്റുക"}
                      title={isMl ? "Switch UI to English" : "Switch UI to Malayalam"}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] px-2 text-[11px] font-bold text-[#473f36] dark:text-[#e2dad0] hover:border-[#9a743b] cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      <Languages className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "EN" : "ML"}</span>
                    </button>
                  )}
                  {onPrintChapter && (
                    <button
                      type="button"
                      onClick={onPrintChapter}
                      aria-label={isMl ? "അധ്യായം പ്രിന്റ് ചെയ്യുക" : "Print chapter"}
                      title={isMl ? "പ്രിന്റ് ചെയ്യുക" : "Print Chapter"}
                      className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] text-[#473f36] dark:text-[#d0c8bd] hover:border-[#9a743b] cursor-pointer transition-colors"
                    >
                      <Printer className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="bible-settings-theme-btn"
                    onClick={onToggleDeviceTheme}
                    aria-label={
                      deviceTheme === "dark" ? "Switch app to light mode" : "Switch app to dark mode"
                    }
                    title={deviceTheme === "dark" ? "App Light Mode" : "App Dark Mode"}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] text-[#473f36] dark:text-[#d4b47b] hover:border-[#9a743b] cursor-pointer transition-colors"
                  >
                    {deviceTheme === "dark" ? (
                      <Sun className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    data-testid="bible-settings-close-btn"
                    onClick={onClose}
                    aria-label={isMl ? "അടയ്ക്കുക" : "Close reader settings"}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1b1815]/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] text-[#473f36] dark:text-[#d0c8bd] hover:border-[#9a743b] cursor-pointer transition-colors"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Icon + Label Segmented Studio Tabs */}
              <div
                role="tablist"
                aria-label={isMl ? "ക്രമീകരണ വിഭാഗങ്ങൾ" : "Bible settings sections"}
                className="grid grid-cols-4 gap-1 rounded-xl border border-[#1b1815]/10 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1"
              >
                {tabs.map(({ id, labelEn, labelMl, Icon }) => {
                  const selected = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      data-testid={`bible-settings-tab-${id}`}
                      aria-selected={selected}
                      onClick={() => setActiveTab(id)}
                      className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-1.5 sm:px-2 py-1.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                        selected
                          ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210] shadow-xs"
                          : "text-[#574f46] dark:text-[#b5aba0] hover:text-[#1b1815] dark:hover:text-[#f4efe6]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{isMl ? labelMl : labelEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Body */}
            <div ref={scrollBodyRef} className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-5">
              {/* Live Interactive Bilingual Scripture Specimen Card */}
              {activeTab !== "audio" && (
                <div
                  data-testid="bible-settings-live-preview"
                  className="relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 transition-colors duration-150"
                  style={{
                    backgroundColor: resolvedColors.backgroundColor,
                    color: resolvedColors.textColor,
                    borderColor: resolvedColors.borderColor,
                  }}
                >
                  {hasCustomWarmth && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 mix-blend-multiply"
                      style={{
                        backgroundColor: `rgba(255, 198, 120, ${tokens.warmOverlayOpacity * 0.65})`,
                      }}
                    />
                  )}

                  <div className="relative z-0">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: resolvedColors.mutedTextColor }}
                        >
                          {isMl ? "തത്സമയ മാതൃക" : "Live Specimen"}
                        </span>
                        <span
                          className="text-[10px] font-mono-tabular tabular-nums"
                          style={{ color: resolvedColors.mutedTextColor }}
                        >
                          · {contrastRatio.toFixed(1)}:1 {contrastRatio >= 7 ? "AAA" : contrastRatio >= 4.5 ? "AA" : "!"}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })
                          }
                          aria-label="Quick decrease text size"
                          className="inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold cursor-pointer transition-opacity hover:opacity-80"
                          style={{
                            borderColor: resolvedColors.borderColor,
                            color: resolvedColors.textColor,
                          }}
                        >
                          A-
                        </button>
                        <span
                          className="font-mono-tabular px-1 text-[10px] font-semibold tabular-nums"
                          style={{ color: resolvedColors.mutedTextColor }}
                        >
                          {settings.fontSize}px
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ fontSize: Math.min(32, settings.fontSize + 1) })
                          }
                          aria-label="Quick increase text size"
                          className="inline-flex h-6 w-6 items-center justify-center rounded border text-[10px] font-bold cursor-pointer transition-opacity hover:opacity-80"
                          style={{
                            borderColor: resolvedColors.borderColor,
                            color: resolvedColors.textColor,
                          }}
                        >
                          A+
                        </button>
                      </div>
                    </div>

                    {settings.showHeadings && (
                      <p
                        className="mb-1.5 pb-1 border-b text-xs font-semibold"
                        style={{
                          borderColor: resolvedColors.borderColor,
                          color: resolvedColors.textColor,
                        }}
                      >
                        {previewHeadingText}
                      </p>
                    )}

                    <div
                      className={`${tokens.fontWeightClass} ${tokens.textAlignClass} ${tokens.letterSpacingClass} max-h-[132px] sm:max-h-[160px] overflow-hidden`}
                      style={{
                        fontSize: `${Math.max(13, Math.min(20, Math.round(settings.fontSize * 0.84)))}px`,
                        lineHeight: tokens.lineHeightNumber,
                        fontFamily: isPrimaryMalayalam
                          ? mlPreset.serifStack
                          : tokens.englishFontFamily,
                        color: resolvedColors.textColor,
                      }}
                    >
                      {settings.readingFlow === "paragraph" ? (
                        <p>
                          {settings.showDropCap && (
                            <span
                              aria-hidden="true"
                              className="float-left mr-2.5 -mt-0.5 font-display text-3xl font-extrabold leading-[0.88] text-[#9a743b] dark:text-[#d4b47b]"
                            >
                              {chapter}
                            </span>
                          )}
                          <span>
                            {settings.verseNumbersStyle !== "hidden" && !settings.showDropCap && (
                              <VerseNumSpecimen styleType={settings.verseNumbersStyle} num={1} />
                            )}
                            {previewPrimaryLine}{" "}
                          </span>
                          <span>
                            {settings.verseNumbersStyle !== "hidden" && (
                              <VerseNumSpecimen styleType={settings.verseNumbersStyle} num={2} />
                            )}
                            {previewSecondLine}
                          </span>
                        </p>
                      ) : (
                        <div className="space-y-1">
                          <p>
                            {settings.showDropCap && (
                              <span
                                aria-hidden="true"
                                className="float-left mr-2.5 -mt-0.5 font-display text-3xl font-extrabold leading-[0.88] text-[#9a743b] dark:text-[#d4b47b]"
                              >
                                {chapter}
                              </span>
                            )}
                            {settings.verseNumbersStyle !== "hidden" && !settings.showDropCap && (
                              <VerseNumSpecimen styleType={settings.verseNumbersStyle} num={1} />
                            )}
                            {previewPrimaryLine}
                          </p>
                          <p>
                            {settings.verseNumbersStyle !== "hidden" && (
                              <VerseNumSpecimen styleType={settings.verseNumbersStyle} num={2} />
                            )}
                            {previewSecondLine}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ======================= TAB 1: PAPER & PROFILES ======================= */}
              {activeTab === "appearance" && (
                <div className="space-y-5" role="tabpanel" aria-label="Paper and appearance settings">
                  {/* 1-Tap Curated Reading Profiles */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        <Compass className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "ഒറ്റ-ടാപ്പ് വായനാ മോഡുകൾ" : "1-Tap Reading Modes"}</span>
                      </h3>
                      <span className="text-[10.5px] font-medium text-[#6b6257] dark:text-[#a89f93]">
                        {isMl ? "ഒരുമിച്ച് മാറ്റുക" : "Coordinated presets"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {BIBLE_READING_PROFILES.map((profile) => {
                        const active = activeProfileId === profile.id;
                        const preset = READER_COLOR_PRESETS.find(
                          (p) => p.id === profile.appearancePresetId
                        );
                        const bg = preset?.previewBg ?? "#ffffff";
                        const fg = preset?.previewText ?? "#1b1815";
                        return (
                          <button
                            key={profile.id}
                            type="button"
                            data-testid={`bible-profile-${profile.id}`}
                            aria-pressed={active}
                            onClick={() => handleApplyProfile(profile)}
                            className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/65 dark:bg-white/[0.03] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <div
                              aria-hidden="true"
                              className={`flex h-9 w-9 shrink-0 rounded-lg border border-black/12 text-xs font-bold shadow-xs ${
                                preset?.splitBg
                                  ? "items-start justify-start p-1.5"
                                  : "items-center justify-center"
                              }`}
                              style={
                                preset?.splitBg
                                  ? {
                                      background: `linear-gradient(135deg, ${bg} 66%, ${preset.splitBg} 66%)`,
                                      color: "#1b1815",
                                    }
                                  : { backgroundColor: bg, color: fg }
                              }
                            >
                              Aa
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                                  {isMl ? profile.labelMl : profile.labelEn}
                                </span>
                                {active && (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-[#9a743b] dark:text-[#d4b47b]" />
                                )}
                              </div>
                              <span className="block truncate text-[10px] text-[#6b6257] dark:text-[#a89f93]">
                                {isMl ? profile.descMl : profile.descEn}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Paper & Surface Themes */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        <Palette className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "പേപ്പർ & പ്രതല തീമുകൾ" : "Paper & Surface Themes"}</span>
                      </h3>
                      {appearance.presetId !== "auto" && (
                        <button
                          type="button"
                          data-testid="reader-color-reset-btn"
                          onClick={() => handleSelectPreset("auto")}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b] hover:underline cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>{isMl ? "ഓട്ടോ ആക്കുക" : "Reset Auto"}</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {READER_COLOR_PRESETS.map((preset) => {
                        const active = appearance.presetId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`reader-color-preset-${preset.id}`}
                            aria-pressed={active}
                            onClick={() => handleSelectPreset(preset.id)}
                            className={`group flex flex-col items-start gap-1.5 rounded-xl border p-2 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/30 dark:border-[#d4b47b] dark:ring-[#d4b47b]/30 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/60 dark:bg-white/[0.03] hover:border-[#9a743b]/60"
                            }`}
                          >
                            <div
                              aria-hidden="true"
                              className="relative flex h-10 w-full flex-col justify-between overflow-hidden rounded-lg border border-black/10 p-1.5"
                              style={
                                preset.splitBg
                                  ? {
                                      background: `linear-gradient(135deg, ${preset.previewBg} 50%, ${preset.splitBg} 50%)`,
                                    }
                                  : {
                                      backgroundColor: preset.previewBg,
                                      color: preset.previewText,
                                    }
                              }
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className="text-[11px] font-bold font-serif-en leading-none"
                                  style={{
                                    color: preset.splitBg
                                      ? "#9a743b"
                                      : preset.previewText,
                                  }}
                                >
                                  Aa
                                </span>
                                {active && (
                                  <span
                                    className="inline-flex h-4 w-4 items-center justify-center rounded-full shadow-xs"
                                    style={{
                                      backgroundColor: preset.splitBg
                                        ? "#d4b47b"
                                        : preset.accentHex,
                                      color:
                                        preset.splitBg ||
                                        preset.accentHex === "#d4b47b" ||
                                        preset.accentHex === "#85b2d9"
                                          ? "#141210"
                                          : "#ffffff",
                                    }}
                                  >
                                    <Check className="h-2.5 w-2.5 stroke-[2.8]" />
                                  </span>
                                )}
                              </div>
                              <div className="space-y-1 opacity-45">
                                <div
                                  className="h-[2px] w-4/5 rounded-full"
                                  style={{
                                    backgroundColor: preset.splitBg
                                      ? "#9a743b"
                                      : preset.previewText,
                                  }}
                                />
                                <div
                                  className="h-[2px] w-3/5 rounded-full"
                                  style={{
                                    backgroundColor: preset.splitBg
                                      ? "#9a743b"
                                      : preset.previewText,
                                  }}
                                />
                              </div>
                            </div>
                            <div className="w-full min-w-0">
                              <span className="block text-[11px] font-semibold leading-tight text-[#1b1815] dark:text-[#f4efe6]">
                                {isMl ? preset.labelMl : preset.labelEn}
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-tight text-[#6b6257] dark:text-[#a89f93] line-clamp-2">
                                {isMl ? preset.subtitleMl : preset.subtitleEn}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Custom Paper & Ink Color Fine-Tuning */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        <Sparkles className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>
                          {isMl ? "ഇഷ്ടമുള്ള നിറങ്ങൾ തിരഞ്ഞെടുക്കുക" : "Custom Paper & Ink Colors"}
                        </span>
                      </h3>
                      {lowContrast && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          <span>{isMl ? "കുറഞ്ഞ ദൃശ്യത" : "Low contrast"}</span>
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                          {isMl ? "പശ്ചാത്തല നിറം" : "Background Surface"}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {READER_BG_SWATCHES.map((swatch) => {
                            const active = resolvedColors.backgroundColor === swatch.hex;
                            return (
                              <button
                                key={swatch.hex}
                                type="button"
                                data-testid={`reader-bg-swatch-${swatch.hex.slice(1)}`}
                                aria-label={`Background: ${swatch.labelEn}`}
                                title={isMl ? swatch.labelMl : swatch.labelEn}
                                onClick={() =>
                                  onChangeAppearance(
                                    applyCustomBackgroundColor(appearance, swatch.hex, deviceTheme)
                                  )
                                }
                                className={`h-7 w-7 rounded-full border cursor-pointer transition-transform hover:scale-105 ${
                                  active
                                    ? "ring-2 ring-[#9a743b] dark:ring-[#d4b47b] ring-offset-1 border-black/30 dark:border-white/40"
                                    : "border-black/20 dark:border-white/25"
                                }`}
                                style={{ backgroundColor: swatch.hex }}
                              />
                            );
                          })}
                          <label
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-[#1e1b17] px-2 text-[11px] font-medium text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                            title={isMl ? "കസ്റ്റം നിറം" : "Pick custom background"}
                          >
                            <input
                              type="color"
                              data-testid="reader-bg-custom-input"
                              aria-label="Custom background color"
                              value={resolvedColors.backgroundColor}
                              onChange={(e) =>
                                onChangeAppearance(
                                  applyCustomBackgroundColor(appearance, e.target.value, deviceTheme)
                                )
                              }
                              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                            />
                            <span>{isMl ? "മറ്റവ" : "Pick"}</span>
                          </label>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                          {isMl ? "അക്ഷര നിറം" : "Text Ink Color"}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {READER_TEXT_SWATCHES.map((swatch) => {
                            const active = resolvedColors.textColor === swatch.hex;
                            return (
                              <button
                                key={swatch.hex}
                                type="button"
                                data-testid={`reader-text-swatch-${swatch.hex.slice(1)}`}
                                aria-label={`Text ink: ${swatch.labelEn}`}
                                title={isMl ? swatch.labelMl : swatch.labelEn}
                                onClick={() =>
                                  onChangeAppearance(
                                    applyCustomFontColor(appearance, swatch.hex, deviceTheme)
                                  )
                                }
                                className={`h-7 w-7 rounded-full border cursor-pointer transition-transform hover:scale-105 ${
                                  active
                                    ? "ring-2 ring-[#9a743b] dark:ring-[#d4b47b] ring-offset-1 border-black/30 dark:border-white/40"
                                    : "border-black/20 dark:border-white/25"
                                }`}
                                style={{ backgroundColor: swatch.hex }}
                              />
                            );
                          })}
                          <label
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-[#1e1b17] px-2 text-[11px] font-medium text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                            title={isMl ? "കസ്റ്റം അക്ഷര നിറം" : "Pick custom ink"}
                          >
                            <input
                              type="color"
                              data-testid="reader-text-custom-input"
                              aria-label="Custom font color"
                              value={resolvedColors.textColor}
                              onChange={(e) =>
                                onChangeAppearance(
                                  applyCustomFontColor(appearance, e.target.value, deviceTheme)
                                )
                              }
                              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                            />
                            <span>{isMl ? "മറ്റവ" : "Pick"}</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Evening Blue-Light Warmth Filter */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="bible-warmth-range"
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "കണ്ണിനുള്ള സന്ധ്യാവെളിച്ച ഫിൽട്ടർ" : "Evening Amber Warmth"}</span>
                      </label>
                      <span
                        data-testid="bible-warmth-value"
                        className="font-mono-tabular text-xs font-semibold text-[#9a743b] dark:text-[#d4b47b] tabular-nums"
                      >
                        {settings.blueLightWarmth}%
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-medium text-[#6b6257] dark:text-[#a89f93]">
                        {isMl ? "നിർമ്മലം" : "Crisp"}
                      </span>
                      <input
                        id="bible-warmth-range"
                        data-testid="bible-warmth-slider"
                        type="range"
                        min={0}
                        max={40}
                        step={5}
                        value={settings.blueLightWarmth}
                        onChange={(e) =>
                          onUpdateSettings({ blueLightWarmth: Number(e.target.value) })
                        }
                        className="flex-1 accent-[#9a743b] dark:accent-[#d4b47b] cursor-pointer"
                      />
                      <span className="text-[10px] font-medium text-[#9a743b] dark:text-[#d4b47b]">
                        {isMl ? "ഊഷ്മളം" : "Warm"}
                      </span>
                    </div>
                  </section>

                  {/* Chapter Header Density with Schematic SVG */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      {isMl ? "അധ്യായ ശീർഷക രൂപം" : "Chapter Masthead Style"}
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            id: "rich" as BibleChapterHeaderStyle,
                            en: "Editorial Banner",
                            ml: "പൂർണ്ണ ബാനർ",
                            descEn: "Book genre, progress & Study CTA",
                            descMl: "പുസ്തക വിവരവും പുരോഗതിയും",
                          },
                          {
                            id: "minimal" as BibleChapterHeaderStyle,
                            en: "Compact Strip",
                            ml: "ചുരുക്കിയ ശീർഷകം",
                            descEn: "More vertical space for Scripture",
                            descMl: "കൂടുതൽ വാക്യങ്ങൾ കാണാൻ",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.chapterHeaderStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`bible-header-style-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ chapterHeaderStyle: opt.id })}
                            className={`flex flex-col items-start gap-2 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/50 dark:bg-white/[0.02] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <svg
                              viewBox="0 0 120 44"
                              className="h-9 w-full rounded-md border border-black/8 dark:border-white/10 bg-[#f6f2ea] dark:bg-[#1b1815]"
                              aria-hidden="true"
                            >
                              {opt.id === "rich" ? (
                                <>
                                  <rect x="6" y="5" width="108" height="17" rx="3" fill="currentColor" fillOpacity="0.12" />
                                  <rect x="11" y="9" width="42" height="3.5" rx="1.5" fill="#9a743b" />
                                  <rect x="11" y="15" width="60" height="2.5" rx="1" fill="currentColor" fillOpacity="0.35" />
                                  <rect x="8" y="27" width="100" height="3" rx="1.5" fill="currentColor" fillOpacity="0.22" />
                                  <rect x="8" y="34" width="84" height="3" rx="1.5" fill="currentColor" fillOpacity="0.22" />
                                </>
                              ) : (
                                <>
                                  <rect x="6" y="5" width="48" height="6" rx="2" fill="#9a743b" fillOpacity="0.8" />
                                  <rect x="8" y="16" width="102" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="8" y="23" width="96" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="8" y="30" width="100" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="8" y="37" width="76" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                </>
                              )}
                            </svg>
                            <div>
                              <span className="block text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                                {isMl ? opt.ml : opt.en}
                              </span>
                              <span className="block text-[10.5px] leading-snug text-[#6b6257] dark:text-[#a89f93]">
                                {isMl ? opt.descMl : opt.descEn}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>
              )}

              {/* ======================= TAB 2: TYPOGRAPHY ======================= */}
              {activeTab === "typography" && (
                <div className="space-y-5" role="tabpanel" aria-label="Typography settings">
                  {/* Text Size */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="bible-font-size-range"
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]"
                      >
                        <Type className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "വാക്യ അക്ഷര വലിപ്പം" : "Scripture Text Size"}</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <span
                          data-testid="bible-font-size-value"
                          className="font-mono-tabular text-xs font-bold text-[#9a743b] dark:text-[#d4b47b] tabular-nums"
                        >
                          {settings.fontSize}px
                        </span>
                        {settings.fontSize !== DEFAULT_BIBLE_READER_SETTINGS.fontSize && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({ fontSize: DEFAULT_BIBLE_READER_SETTINGS.fontSize })
                            }
                            className="text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93] hover:text-[#9a743b] cursor-pointer"
                          >
                            {isMl ? "സാധാരണ" : "Reset"}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        data-testid="bible-font-decrease-btn"
                        onClick={() =>
                          onUpdateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })
                        }
                        aria-label="Decrease Bible font size"
                        className="inline-flex h-10 w-12 items-center justify-center rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-white/[0.05] text-xs font-bold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
                      >
                        A-
                      </button>
                      <input
                        id="bible-font-size-range"
                        data-testid="bible-font-size-slider"
                        type="range"
                        min={14}
                        max={32}
                        step={1}
                        value={settings.fontSize}
                        onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                        className="flex-1 accent-[#9a743b] dark:accent-[#d4b47b] cursor-pointer"
                      />
                      <button
                        type="button"
                        data-testid="bible-font-increase-btn"
                        onClick={() =>
                          onUpdateSettings({ fontSize: Math.min(32, settings.fontSize + 1) })
                        }
                        aria-label="Increase Bible font size"
                        className="inline-flex h-10 w-12 items-center justify-center rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-white/[0.05] text-sm font-bold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
                      >
                        A+
                      </button>
                    </div>
                  </section>

                  {/* English Typeface Specimen Cards */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      {isMl ? "ഇംഗ്ലീഷ് ഫോണ്ട് ശൈലി" : "English Typeface"}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {BIBLE_ENGLISH_FONT_OPTIONS.map((fontOpt) => {
                        const active = settings.englishFont === fontOpt.id;
                        return (
                          <button
                            key={fontOpt.id}
                            type="button"
                            data-testid={`bible-en-font-${fontOpt.id}`}
                            aria-pressed={active}
                            onClick={() =>
                              onUpdateSettings({ englishFont: fontOpt.id as BibleEnglishFont })
                            }
                            className={`flex flex-col items-start gap-1 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/50 dark:bg-white/[0.02] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <span
                              className="text-lg font-semibold leading-none text-[#1b1815] dark:text-[#f4efe6]"
                              style={{ fontFamily: fontOpt.fontFamily }}
                            >
                              Aa
                            </span>
                            <span className="w-full text-[11px] font-semibold leading-tight text-[#1b1815] dark:text-[#f4efe6]">
                              {isMl ? fontOpt.labelMl : fontOpt.labelEn}
                            </span>
                            <span className="w-full text-[10px] leading-tight text-[#6b6257] dark:text-[#a89f93] line-clamp-2">
                              {isMl ? fontOpt.subtitleMl : fontOpt.subtitleEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Malayalam Script Font Specimen Cards + Select */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        {isMl ? "മലയാളം ലിപി ശൈലി" : "Malayalam Script Font"}
                      </span>
                      <select
                        data-testid="bible-ml-font-select"
                        aria-label={isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                        value={malayalamFontId}
                        onChange={(e) => onChangeMalayalamFont(e.target.value as MalayalamFontId)}
                        className="rounded-lg border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#1e1b17] px-2.5 py-1 text-[11px] font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                      >
                        {MALAYALAM_FONT_PRESETS.map((preset) => (
                          <option key={preset.id} value={preset.id}>
                            {isMl ? preset.labelMl : preset.labelEn}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {MALAYALAM_FONT_PRESETS.map((preset) => {
                        const active = malayalamFontId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            data-testid={`bible-ml-font-card-${preset.id}`}
                            aria-pressed={active}
                            onClick={() => onChangeMalayalamFont(preset.id)}
                            className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/50 dark:bg-white/[0.02] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="block text-xs font-semibold leading-tight text-[#1b1815] dark:text-[#f4efe6]">
                                {isMl ? preset.labelMl : preset.labelEn}
                              </span>
                              <span className="mt-0.5 block text-[10px] leading-tight text-[#6b6257] dark:text-[#a89f93] line-clamp-2">
                                {preset.subtitleEn}
                              </span>
                            </div>
                            <span
                              className="shrink-0 text-sm font-medium text-[#9a743b] dark:text-[#d4b47b]"
                              style={{ fontFamily: preset.serifStack }}
                            >
                              വചനം
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Weight & Text Alignment */}
                  <section className="grid grid-cols-2 gap-3 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        {isMl ? "അക്ഷര കട്ടി" : "Font Weight"}
                      </span>
                      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1">
                        {(
                          [
                            { id: "regular" as BibleFontWeight, en: "Regular", ml: "സാധാ" },
                            { id: "medium" as BibleFontWeight, en: "Medium", ml: "കട്ടി" },
                          ] as const
                        ).map((w) => {
                          const active = settings.fontWeight === w.id;
                          return (
                            <button
                              key={w.id}
                              type="button"
                              data-testid={`bible-weight-${w.id}`}
                              aria-pressed={active}
                              onClick={() => onUpdateSettings({ fontWeight: w.id })}
                              className={`min-h-[36px] rounded-lg px-2 text-xs whitespace-nowrap cursor-pointer transition-colors ${
                                w.id === "medium" ? "font-semibold" : "font-normal"
                              } ${
                                active
                                  ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "text-[#574f46] dark:text-[#b5aba0]"
                              }`}
                            >
                              {isMl ? w.ml : w.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        {isMl ? "വരി വിന്യാസം" : "Alignment"}
                      </span>
                      <div className="grid grid-cols-2 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1">
                        {(
                          [
                            {
                              id: "left" as BibleTextAlign,
                              en: "Left",
                              ml: "ഇടത്",
                              Icon: AlignLeft,
                            },
                            {
                              id: "justify" as BibleTextAlign,
                              en: "Justify",
                              ml: "സമം",
                              Icon: AlignJustify,
                            },
                          ] as const
                        ).map(({ id, en, ml, Icon }) => {
                          const active = settings.textAlign === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              data-testid={`bible-align-${id}`}
                              aria-pressed={active}
                              onClick={() => onUpdateSettings({ textAlign: id })}
                              className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "text-[#574f46] dark:text-[#b5aba0]"
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isMl ? ml : en}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>

                  {/* Line Height, Letter Tracking & Verse Spacing */}
                  <section className="space-y-3 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                          {isMl ? "വരികൾ തമ്മിലുള്ള അകലം" : "Line Height"}
                        </span>
                        <span className="font-mono-tabular text-[11px] font-semibold text-[#9a743b] dark:text-[#d4b47b]">
                          {tokens.lineHeightNumber.toFixed(2)}×
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: "compact" as BibleLineSpacing, en: "Compact", ml: "കുറവ്", gap: 6 },
                            { id: "balanced" as BibleLineSpacing, en: "Balanced", ml: "മിതം", gap: 9 },
                            { id: "relaxed" as BibleLineSpacing, en: "Relaxed", ml: "കൂടുതൽ", gap: 12 },
                          ] as const
                        ).map((sp) => {
                          const active = settings.lineSpacing === sp.id;
                          return (
                            <button
                              key={sp.id}
                              type="button"
                              data-testid={`bible-line-spacing-${sp.id}`}
                              aria-pressed={active}
                              onClick={() => onUpdateSettings({ lineSpacing: sp.id })}
                              className={`flex items-center justify-center gap-2 min-h-[42px] rounded-xl border px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                                active
                                  ? "border-[#9a743b] bg-[#1b1815] text-[#faf7f2] dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "border-[#1b1815]/12 dark:border-white/12 bg-white/60 dark:bg-white/[0.03] text-[#574f46] dark:text-[#c7bfb4] hover:border-[#9a743b]/55"
                              }`}
                            >
                              <svg viewBox="0 0 20 26" className="h-4 w-3.5 shrink-0" aria-hidden="true">
                                <line x1="2" y1="4" x2="18" y2="4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="2" y1={4 + sp.gap} x2="18" y2={4 + sp.gap} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                                <line x1="2" y1={Math.min(24, 4 + sp.gap * 2)} x2="14" y2={Math.min(24, 4 + sp.gap * 2)} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                              </svg>
                              <span>{isMl ? sp.ml : sp.en}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        {isMl ? "അക്ഷരങ്ങൾ തമ്മിലുള്ള അകലം" : "Letter Tracking"}
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1">
                        {(
                          [
                            { id: "tight" as BibleLetterSpacing, en: "Tight", ml: "അടുത്തത്" },
                            { id: "normal" as BibleLetterSpacing, en: "Standard", ml: "സാധാ" },
                            { id: "wide" as BibleLetterSpacing, en: "Open", ml: "വിശാലം" },
                          ] as const
                        ).map((lt) => {
                          const active = settings.letterSpacing === lt.id;
                          return (
                            <button
                              key={lt.id}
                              type="button"
                              data-testid={`bible-letter-spacing-${lt.id}`}
                              aria-pressed={active}
                              onClick={() => onUpdateSettings({ letterSpacing: lt.id })}
                              className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "text-[#574f46] dark:text-[#b5aba0]"
                              }`}
                            >
                              {isMl ? lt.ml : lt.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        {isMl ? "വാക്യങ്ങൾക്കിടയിലെ അകലം" : "Spacing Between Verses"}
                      </span>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1">
                        {(
                          [
                            { id: "tight" as BibleVerseSpacing, en: "Tight", ml: "അടുത്തത്" },
                            { id: "normal" as BibleVerseSpacing, en: "Standard", ml: "സാധാ" },
                            { id: "airy" as BibleVerseSpacing, en: "Airy", ml: "വിശാലം" },
                          ] as const
                        ).map((vs) => {
                          const active = settings.verseSpacing === vs.id;
                          return (
                            <button
                              key={vs.id}
                              type="button"
                              data-testid={`bible-verse-spacing-${vs.id}`}
                              aria-pressed={active}
                              onClick={() => onUpdateSettings({ verseSpacing: vs.id })}
                              className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "text-[#574f46] dark:text-[#b5aba0]"
                              }`}
                            >
                              {isMl ? vs.ml : vs.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* ======================= TAB 3: READING & EDITIONS ======================= */}
              {activeTab === "layout" && (
                <div className="space-y-5" role="tabpanel" aria-label="Layout and study settings">
                  {/* Direct Primary & Compare Translation Pickers */}
                  <section className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      <Columns2 className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "ബൈബിൾ പതിപ്പുകളും താരതമ്യവും" : "Bible Editions & Parallel Layout"}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {onSelectPrimaryId && (
                        <label className="space-y-1">
                          <span className="block text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                            {isMl ? "പ്രധാന പതിപ്പ്" : "Primary Edition"}
                          </span>
                          <select
                            data-testid="bible-settings-primary-select"
                            value={primaryId}
                            onChange={(e) => onSelectPrimaryId(e.target.value)}
                            className="h-9 w-full rounded-xl border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#1e1b17] px-2.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                          >
                            <optgroup label={isMl ? "മലയാളം" : "Malayalam"}>
                              {TRANSLATIONS.filter((t) => t.languageCode === "ml").map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.code} · {t.nativeName}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label={isMl ? "ഇംഗ്ലീഷ്" : "English"}>
                              {TRANSLATIONS.filter((t) => t.languageCode === "en").map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.code} · {t.fullName}
                                </option>
                              ))}
                            </optgroup>
                          </select>
                        </label>
                      )}

                      <label className={`space-y-1 ${!onSelectPrimaryId ? "sm:col-span-2" : ""}`}>
                        <span className="block text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                          {isMl ? "സമാന്തര താരതമ്യം" : "Parallel Compare"}
                        </span>
                        <select
                          data-testid="bible-settings-compare-select"
                          aria-label={isMl ? "താരതമ്യ പതിപ്പ്" : "Parallel comparison version"}
                          value={compareId || ""}
                          onChange={(e) => onSelectCompareId(e.target.value || null)}
                          className="h-9 w-full rounded-xl border border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-[#1e1b17] px-2.5 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                        >
                          <option value="">{isMl ? "താരതമ്യം ഓഫ് (ഒറ്റ പതിപ്പ്)" : "Single Edition (Off)"}</option>
                          {TRANSLATIONS.filter((t) => t.id !== primaryId).map((t) => (
                            <option key={t.id} value={t.id}>
                              + {t.code} ({t.languageCode.toUpperCase()})
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            id: "columns" as BibleParallelLayout,
                            en: "Side-by-Side",
                            ml: "വശങ്ങളിൽ",
                            descEn: "Two columns on desktop",
                            descMl: "ഇരു വശങ്ങളിലായി",
                          },
                          {
                            id: "interleaved" as BibleParallelLayout,
                            en: "Interleaved Rows",
                            ml: "ഒന്നിനു താഴെ",
                            descEn: "Primary above secondary verse",
                            descMl: "ഓരോ വാക്യത്തിനും താഴെ രണ്ടാം ഭാഷ",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.parallelLayout === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`bible-parallel-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ parallelLayout: opt.id })}
                            className={`flex flex-col items-start gap-1.5 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/50 dark:bg-white/[0.02] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <svg
                              viewBox="0 0 120 32"
                              className="h-7 w-full rounded bg-[#f6f2ea] dark:bg-[#1b1815]"
                              aria-hidden="true"
                            >
                              {opt.id === "columns" ? (
                                <>
                                  <rect x="6" y="6" width="50" height="4" rx="1.5" fill="#9a743b" />
                                  <rect x="64" y="6" width="50" height="4" rx="1.5" fill="#295173" />
                                  <rect x="6" y="14" width="46" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="64" y="14" width="46" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="6" y="21" width="38" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="64" y="21" width="42" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                </>
                              ) : (
                                <>
                                  <rect x="6" y="5" width="108" height="3.5" rx="1.5" fill="#9a743b" />
                                  <rect x="6" y="11" width="96" height="3" rx="1.5" fill="#295173" fillOpacity="0.85" />
                                  <rect x="6" y="20" width="102" height="3.5" rx="1.5" fill="#9a743b" />
                                  <rect x="6" y="26" width="88" height="3" rx="1.5" fill="#295173" fillOpacity="0.85" />
                                </>
                              )}
                            </svg>
                            <div>
                              <span className="block text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                                {isMl ? opt.ml : opt.en}
                              </span>
                              <span className="block text-[10px] text-[#6b6257] dark:text-[#a89f93]">
                                {isMl ? opt.descMl : opt.descEn}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Reading Flow Schematic Selector */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      <BookOpen className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "വാക്യ വായനാ രീതി" : "Reading Flow Mode"}</span>
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(
                        [
                          {
                            id: "verse-by-verse" as BibleReadingFlow,
                            en: "Verse by Verse",
                            ml: "വാക്യം വീതം",
                            descEn: "Structured numbered lines for study",
                            descMl: "ഓരോ വാക്യവും വെവ്വേറെ വരിയിൽ",
                          },
                          {
                            id: "paragraph" as BibleReadingFlow,
                            en: "Paragraph Prose",
                            ml: "ഖണ്ഡിക ശൈലി",
                            descEn: "Continuous literary book flow",
                            descMl: "നോവൽ പോലെ തുടർച്ചയായ വായന",
                          },
                        ] as const
                      ).map((opt) => {
                        const active = settings.readingFlow === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`bible-flow-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ readingFlow: opt.id })}
                            className={`flex flex-col items-start gap-2 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/50 dark:bg-white/[0.02] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <svg
                              viewBox="0 0 120 46"
                              className="h-10 w-full rounded-md border border-black/8 dark:border-white/10 bg-[#f6f2ea] dark:bg-[#1b1815]"
                              aria-hidden="true"
                            >
                              {opt.id === "verse-by-verse" ? (
                                <>
                                  <rect x="8" y="7" width="8" height="4" rx="1" fill="#9a743b" />
                                  <rect x="20" y="7" width="90" height="3.5" rx="1.5" fill="currentColor" fillOpacity="0.28" />
                                  <rect x="20" y="13" width="66" height="3" rx="1.5" fill="currentColor" fillOpacity="0.2" />

                                  <rect x="8" y="23" width="8" height="4" rx="1" fill="#9a743b" />
                                  <rect x="20" y="23" width="86" height="3.5" rx="1.5" fill="currentColor" fillOpacity="0.28" />

                                  <rect x="8" y="34" width="8" height="4" rx="1" fill="#9a743b" />
                                  <rect x="20" y="34" width="76" height="3.5" rx="1.5" fill="currentColor" fillOpacity="0.28" />
                                </>
                              ) : (
                                <>
                                  <rect x="8" y="7" width="12" height="12" rx="2" fill="#9a743b" fillOpacity="0.85" />
                                  <rect x="24" y="8" width="88" height="3" rx="1.5" fill="currentColor" fillOpacity="0.28" />
                                  <rect x="24" y="14" width="84" height="3" rx="1.5" fill="currentColor" fillOpacity="0.28" />
                                  <rect x="8" y="23" width="104" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="8" y="29" width="100" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                  <rect x="8" y="35" width="72" height="3" rx="1.5" fill="currentColor" fillOpacity="0.25" />
                                </>
                              )}
                            </svg>
                            <div>
                              <span className="block text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                                {isMl ? opt.ml : opt.en}
                              </span>
                              <span className="block text-[10.5px] leading-snug text-[#6b6257] dark:text-[#a89f93]">
                                {isMl ? opt.descMl : opt.descEn}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Reading Column Width */}
                  <section className="space-y-2.5 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      {isMl ? "വായനാ പേജിന്റെ വീതി" : "Page Reading Width"}
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "narrow" as BibleColumnMeasure, en: "Focused", ml: "ചെറുത്", w: 46 },
                          { id: "balanced" as BibleColumnMeasure, en: "Balanced", ml: "മിതം", w: 72 },
                          { id: "wide" as BibleColumnMeasure, en: "Wide", ml: "വിശാലം", w: 98 },
                        ] as const
                      ).map((m) => {
                        const active = settings.columnMeasure === m.id;
                        const x = (120 - m.w) / 2;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            data-testid={`bible-measure-${m.id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ columnMeasure: m.id })}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 cursor-pointer transition-all ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/50 dark:bg-white/[0.02] hover:border-[#9a743b]/55"
                            }`}
                          >
                            <svg
                              viewBox="0 0 120 34"
                              className="h-7 w-full rounded bg-[#f6f2ea] dark:bg-[#1b1815]"
                              aria-hidden="true"
                            >
                              <rect x={x} y="7" width={m.w} height="3" rx="1.5" fill="currentColor" fillOpacity="0.35" />
                              <rect x={x} y="14" width={m.w} height="3" rx="1.5" fill="#9a743b" fillOpacity="0.7" />
                              <rect x={x} y="21" width={Math.max(20, m.w - 14)} height="3" rx="1.5" fill="currentColor" fillOpacity="0.28" />
                            </svg>
                            <span className="text-[11px] font-semibold text-[#1b1815] dark:text-[#f4efe6] whitespace-nowrap">
                              {isMl ? m.ml : m.en}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Verse Number Style */}
                  <section className="space-y-2 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <span className="block text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      {isMl ? "വാക്യ നമ്പർ ശൈലി" : "Verse Number Style"}
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1">
                      {(
                        [
                          { id: "superscript" as BibleVerseNumbersStyle, en: "Superscript", ml: "മുകളിൽ" },
                          { id: "badge" as BibleVerseNumbersStyle, en: "Tonal Tag", ml: "ബോക്സ്" },
                          { id: "hidden" as BibleVerseNumbersStyle, en: "Hidden", ml: "മറയ്ക്കുക" },
                        ] as const
                      ).map((opt) => {
                        const active = settings.verseNumbersStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`bible-verse-num-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ verseNumbersStyle: opt.id })}
                            className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                : "text-[#574f46] dark:text-[#b5aba0]"
                            }`}
                          >
                            {isMl ? opt.ml : opt.en}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Smart Study Links Mode */}
                  <section className="space-y-2 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div>
                      <span className="block text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                        {isMl ? "പഠന ലിങ്കുകൾ (വ്യക്തികൾ / സ്ഥലങ്ങൾ)" : "Smart Entity Study Links"}
                      </span>
                      <span className="block text-[11px] text-[#6b6257] dark:text-[#a89f93]">
                        {isMl
                          ? "ബൈബിൾ പേരുകളും സ്ഥലങ്ങളും അളവുകളും ക്ലിക്ക് ചെയ്യാവുന്ന ലിങ്കുകളാക്കുന്നു"
                          : "Highlight biblical people, places & measurements inside verses"}
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-label={isMl ? "പഠന ലിങ്കുകൾ" : "Smart Study Links"}
                      data-testid="study-links-mode-toggle"
                      className="grid grid-cols-3 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1"
                    >
                      {(
                        [
                          { id: "first", labelEn: "First Mention", labelMl: "ആദ്യം മാത്രം" },
                          { id: "all", labelEn: "All Mentions", labelMl: "എല്ലാം" },
                          { id: "off", labelEn: "Off", labelMl: "ഓഫ്" },
                        ] as const
                      ).map((opt) => {
                        const active = studyLinksMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`study-links-mode-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onChangeStudyLinksMode(opt.id)}
                            className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                : "text-[#574f46] dark:text-[#b5aba0]"
                            }`}
                          >
                            {isMl ? opt.labelMl : opt.labelEn}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Reading & Study Visibility Switches */}
                  <section className="divide-y divide-[#1b1815]/8 dark:divide-white/8 pt-2 border-t border-[#1b1815]/10 dark:border-white/10">
                    <SettingSwitchRow
                      id="switch-dropcap"
                      testId="bible-switch-dropcap"
                      label={isMl ? "അധ്യായ ഡ്രോപ്പ് ക്യാപ്" : "Chapter Drop Cap Numeral"}
                      description={
                        isMl
                          ? "ഒന്നാം വാക്യത്തിന് മുന്നിൽ വലിയ അധ്യായ നമ്പർ"
                          : "Large ornamental chapter numeral before Verse 1"
                      }
                      checked={settings.showDropCap}
                      onChange={(v) => onUpdateSettings({ showDropCap: v })}
                    />
                    <SettingSwitchRow
                      id="switch-headings"
                      testId="bible-switch-headings"
                      label={isMl ? "ഉപശീർഷകങ്ങൾ" : "Section Headings"}
                      description={
                        isMl
                          ? "ഖണ്ഡികകൾക്ക് മുകളിലുള്ള അധ്യായ തലക്കെട്ടുകൾ"
                          : "Display editorial passage subheadings between sections"
                      }
                      checked={settings.showHeadings}
                      onChange={(v) => onUpdateSettings({ showHeadings: v })}
                    />
                    <SettingSwitchRow
                      id="switch-chapter-progress"
                      testId="bible-switch-progress"
                      label={isMl ? "അധ്യായ പുരോഗതി രേഖ" : "Book Progress Indicator"}
                      description={
                        isMl
                          ? "അധ്യായ ശീർഷകത്തിന് താഴെയുള്ള പുരോഗതി വര"
                          : "Show slim progress track beneath the chapter masthead"
                      }
                      checked={settings.showChapterProgress}
                      onChange={(v) => onUpdateSettings({ showChapterProgress: v })}
                    />
                    <SettingSwitchRow
                      id="switch-sidenotes"
                      testId="bible-switch-sidenotes"
                      label={isMl ? "പഠന വശ പാനലുകൾ" : "Study Side Margin Panels"}
                      description={
                        isMl
                          ? "പ്രധാന പോയിന്റുകളും മാപ്പും റഫറൻസുകളും വശങ്ങളിൽ"
                          : "Show key themes, original roots, maps & cross-references"
                      }
                      checked={showSideNotes}
                      onChange={onToggleSideNotes}
                    />
                    <SettingSwitchRow
                      id="switch-focus-mode"
                      testId="bible-switch-focus-mode"
                      label={isMl ? "ഏകാഗ്രത വായനാ മോഡ്" : "Centered Focus Column"}
                      description={
                        isMl
                          ? "വായനയ്ക്ക് അനുയോജ്യമായ മധ്യ നിര വിന്യാസം"
                          : "Center Scripture with flanking study margins on wide screens"
                      }
                      checked={distractionFree}
                      onChange={onToggleDistractionFree}
                    />
                    {hasChapterScenes && (
                      <SettingSwitchRow
                        id="switch-passage-visuals"
                        testId="bible-switch-visuals"
                        label={isMl ? "വാക്യ ദൃശ്യങ്ങൾ" : "Contextual Passage Artwork"}
                        description={
                          isMl
                            ? "അധ്യായവുമായി ബന്ധപ്പെട്ട ചരിത്ര ദൃശ്യങ്ങൾ"
                            : "Show illustrated biblical scene plates anchored to verses"
                        }
                        checked={showPassageVisuals}
                        onChange={onTogglePassageVisuals}
                      />
                    )}
                    <SettingSwitchRow
                      id="switch-personal-marks"
                      testId="bible-switch-personal-marks"
                      label={isMl ? "ഹൈലൈറ്റുകളും ബുക്ക്‌മാർക്കുകളും" : "Show Highlights & Bookmarks"}
                      description={
                        isMl
                          ? "വൃത്തിയായ വായനയ്ക്കായി നിറങ്ങൾ താൽക്കാലികമായി മറയ്ക്കാം"
                          : "Toggle visual highlight colors and bookmark icons cleanly"
                      }
                      checked={settings.showPersonalMarks}
                      onChange={(v) => onUpdateSettings({ showPersonalMarks: v })}
                    />
                  </section>

                  {/* Copy Verse Formatting */}
                  <section className="space-y-2 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      <Copy className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "വാക്യം കോപ്പി ചെയ്യുന്ന ശൈലി" : "Verse Copy Format"}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1b1815]/12 dark:border-white/12 bg-[#efe9de] dark:bg-[#1e1b17] p-1">
                      {(
                        [
                          { id: "reference" as BibleCopyFormat, en: "With Ref", ml: "റഫറൻസ്" },
                          { id: "inline" as BibleCopyFormat, en: "Quotation", ml: "ഉദ്ധരണി" },
                          { id: "plain" as BibleCopyFormat, en: "Plain Text", ml: "സാധാ" },
                        ] as const
                      ).map((opt) => {
                        const active = settings.copyFormat === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`bible-copy-format-${opt.id}`}
                            aria-pressed={active}
                            onClick={() => onUpdateSettings({ copyFormat: opt.id })}
                            className={`min-h-[36px] rounded-lg px-2 text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? "bg-[#1b1815] text-[#faf7f2] dark:bg-[#d4b47b] dark:text-[#141210]"
                                : "text-[#574f46] dark:text-[#b5aba0]"
                            }`}
                          >
                            {isMl ? opt.ml : opt.en}
                          </button>
                        );
                      })}
                    </div>
                    <pre className="whitespace-pre-wrap rounded-xl border border-[#1b1815]/10 dark:border-white/10 bg-white/75 dark:bg-white/[0.03] px-3 py-2 font-sans text-[11px] leading-relaxed text-[#574f46] dark:text-[#c7bfb4]">
                      {copyPreviewText}
                    </pre>
                  </section>
                </div>
              )}

              {/* ======================= TAB 4: AUDIO, CONTROLS & BACKUP ======================= */}
              {activeTab === "audio" && (
                <div className="space-y-5" role="tabpanel" aria-label="Audio, controls and backup settings">
                  {/* Personal Study Summary */}
                  <section className="grid grid-cols-3 gap-2 rounded-2xl border border-[#1b1815]/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] p-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a89f93]">
                        {isMl ? "ബുക്ക്‌മാർക്ക്" : "Bookmarks"}
                      </p>
                      <p className="mt-0.5 font-mono-tabular text-base font-bold text-[#1b1815] dark:text-[#f4efe6] tabular-nums">
                        {savedBookmarksCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a89f93]">
                        {isMl ? "ഹൈലൈറ്റ്" : "Highlights"}
                      </p>
                      <p className="mt-0.5 font-mono-tabular text-base font-bold text-[#1b1815] dark:text-[#f4efe6] tabular-nums">
                        {savedHighlightsCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6b6257] dark:text-[#a89f93]">
                        {isMl ? "പതിപ്പ്" : "Edition"}
                      </p>
                      <p className="mt-0.5 font-mono-tabular text-base font-bold text-[#9a743b] dark:text-[#d4b47b] truncate">
                        {activeEditionCode}
                      </p>
                    </div>
                  </section>

                  {/* Studio Audio Bible Section */}
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        <Headphones className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "സ്റ്റുഡിയോ ഓഡിയോ ബൈബിൾ" : "Studio Audio Narrator"}</span>
                      </h3>
                      <div className="flex items-center gap-1.5">
                        {onToggleSpeech && (
                          <button
                            type="button"
                            data-testid="reader-settings-play-audio-btn"
                            onClick={onToggleSpeech}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                              speaking
                                ? "border-[#b42323]/40 bg-[#c43d3d]/12 text-[#b42323] dark:text-[#ff8a8a]"
                                : "border-[#1b1815]/15 dark:border-white/15 bg-white dark:bg-white/[0.05] text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b]"
                            }`}
                          >
                            {speaking ? (
                              <>
                                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                                <span>{isMl ? "നിർത്തുക" : "Stop Chapter"}</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                                <span>{isMl ? "കേൾക്കുക" : "Listen Now"}</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="reader-open-audio-sheet-btn"
                          onClick={() => {
                            onClose();
                            onOpenAudioSheet();
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#9a743b]/35 dark:border-[#d4b47b]/35 bg-[#9a743b]/10 dark:bg-[#d4b47b]/14 px-2.5 py-1 text-[11px] font-semibold text-[#7d5721] dark:text-[#e5c78f] hover:border-[#9a743b] cursor-pointer transition-colors"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isMl ? "പ്ലെയർ തുറക്കുക" : "Full Player"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {AUDIO_VOICE_PRESETS.map((voice, idx) => {
                        const active = audioPrefs.voice === voice.id;
                        const isPreviewing = previewingVoiceId === voice.id;
                        const isOddLast =
                          AUDIO_VOICE_PRESETS.length % 2 === 1 &&
                          idx === AUDIO_VOICE_PRESETS.length - 1;
                        return (
                          <div
                            key={voice.id}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-all ${
                              isOddLast ? "sm:col-span-2" : ""
                            } ${
                              active
                                ? "border-[#9a743b] ring-2 ring-[#9a743b]/25 dark:border-[#d4b47b] dark:ring-[#d4b47b]/25 bg-white dark:bg-white/[0.08]"
                                : "border-[#1b1815]/12 dark:border-white/12 bg-white/60 dark:bg-white/[0.03]"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onChangeAudioVoice(voice.id)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span className="block truncate text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6]">
                                {isMl ? voice.nameMl : voice.nameEn}
                              </span>
                              <span className="block truncate text-[10.5px] text-[#6b6257] dark:text-[#a89f93]">
                                {isMl ? voice.roleMl : voice.roleEn}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onPreviewAudioVoice(voice.id)}
                              aria-label={
                                isPreviewing
                                  ? `Stop preview ${voice.nameEn}`
                                  : `Preview ${voice.nameEn}`
                              }
                              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border cursor-pointer transition-colors ${
                                isPreviewing
                                  ? "border-[#9a743b] bg-[#9a743b] text-white dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "border-[#1b1815]/12 dark:border-white/14 text-[#574f46] dark:text-[#c7bfb4] hover:border-[#9a743b]"
                              }`}
                            >
                              {isPreviewing ? (
                                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                              ) : (
                                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="space-y-1">
                        <span className="block text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                          {isMl ? "വായനാ ശബ്ദം" : "Narrator Select"}
                        </span>
                        <select
                          data-testid="reader-audio-voice-select"
                          value={audioPrefs.voice}
                          onChange={(e) => onChangeAudioVoice(e.target.value as AudioVoiceId)}
                          className="h-9 w-full rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-[#1e1b17] px-3 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                        >
                          {AUDIO_VOICE_PRESETS.map((v) => (
                            <option key={v.id} value={v.id}>
                              {isMl ? `${v.nameMl} (${v.roleMl})` : `${v.nameEn} (${v.roleEn})`}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="block text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                          {isMl ? "വായനാ ഭാവം" : "Reading Tone"}
                        </span>
                        <select
                          data-testid="reader-audio-tone-select"
                          value={audioPrefs.tone}
                          onChange={(e) => onChangeAudioTone(e.target.value as AudioReadingTone)}
                          className="h-9 w-full rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-[#1e1b17] px-3 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] cursor-pointer"
                        >
                          {AUDIO_TONE_PRESETS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {isMl ? t.labelMl : t.labelEn}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Speed Chips */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#6b6257] dark:text-[#a89f93]">
                          {isMl ? "ശബ്ദ വേഗത" : "Narration Speed"}
                        </span>
                        <span className="font-mono-tabular text-xs font-bold text-[#9a743b] dark:text-[#d4b47b]">
                          {speechRate}x
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-1">
                        {AUDIO_SPEED_OPTIONS.map((rate) => {
                          const active = Math.abs(speechRate - rate) < 0.01;
                          return (
                            <button
                              key={rate}
                              type="button"
                              onClick={() => onChangeSpeechRate(rate)}
                              className={`min-h-[34px] rounded-lg border text-[11px] font-mono-tabular font-semibold cursor-pointer transition-colors ${
                                active
                                  ? "border-[#9a743b] bg-[#1b1815] text-[#faf7f2] dark:border-[#d4b47b] dark:bg-[#d4b47b] dark:text-[#141210]"
                                  : "border-[#1b1815]/12 dark:border-white/12 bg-white/60 dark:bg-white/[0.03] text-[#574f46] dark:text-[#c7bfb4]"
                              }`}
                            >
                              {rate}×
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <SettingSwitchRow
                      id="switch-auto-next-chapter"
                      label={isMl ? "അടുത്ത അധ്യായം സ്വയം കേൾപ്പിക്കുക" : "Auto-Advance Chapters"}
                      description={
                        isMl
                          ? "ഒരു അധ്യായം തീർന്നാൽ തുടർന്ന് അടുത്ത അധ്യായം വായിക്കും"
                          : "Continue seamlessly into the next chapter when reading finishes"
                      }
                      checked={playbackMode === "auto-next"}
                      onChange={(checked) =>
                        onChangePlaybackMode(checked ? "auto-next" : "stop-after")
                      }
                    />
                  </section>

                  {/* Reading Comfort, Screen Awake & Navigation Gestures */}
                  <section className="divide-y divide-[#1b1815]/8 dark:divide-white/8 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <div className="pb-2">
                      <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                        <Smartphone className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "വായനാ സൗകര്യങ്ങളും നിയന്ത്രണങ്ങളും" : "Comfort & Gestures"}</span>
                      </h3>
                    </div>

                    <SettingSwitchRow
                      id="switch-keep-awake"
                      testId="bible-switch-wake-lock"
                      label={isMl ? "സ്ക്രീൻ ഓഫ് ആകാതെ സൂക്ഷിക്കുക" : "Keep Screen Awake"}
                      description={
                        isMl
                          ? "വായിക്കുമ്പോൾ സ്ക്രീൻ തനിയെ ലോക്ക് ആകുന്നത് തടയുന്നു"
                          : "Prevent display sleep during long sermon or devotional reading"
                      }
                      checked={settings.keepScreenAwake}
                      onChange={(v) => onUpdateSettings({ keepScreenAwake: v })}
                    />

                    <SettingSwitchRow
                      id="switch-keyboard-nav"
                      testId="bible-switch-keyboard-nav"
                      label={isMl ? "കീബോർഡ് അധ്യായ മാറ്റം (← / →)" : "Keyboard Chapter Turn (← / →)"}
                      description={
                        isMl
                          ? "ഇടത്/വലത് ആരോ കീകൾ ഉപയോഗിച്ച് അധ്യായം മാറാം"
                          : "Use Left and Right arrow keys to step between chapters"
                      }
                      checked={settings.keyboardNavigation}
                      onChange={(v) => onUpdateSettings({ keyboardNavigation: v })}
                    />

                    <SettingSwitchRow
                      id="switch-swipe-chapters"
                      testId="bible-switch-swipe-chapters"
                      label={isMl ? "സ്വൈപ്പ് അധ്യായ മാറ്റം" : "Swipe to Turn Chapters"}
                      description={
                        isMl
                          ? "മൊബൈലിൽ ഇടത്തോട്ടോ വലത്തോട്ടോ സ്വൈപ്പ് ചെയ്ത് മാറാം"
                          : "Horizontal swipe gesture navigates previous or next chapter"
                      }
                      checked={settings.swipeChapters}
                      onChange={(v) => onUpdateSettings({ swipeChapters: v })}
                    />

                    <SettingSwitchRow
                      id="switch-autohide-toolbar"
                      testId="bible-switch-autohide"
                      label={isMl ? "സ്ക്രോൾ ചെയ്യുമ്പോൾ ബാർ മറയ്ക്കുക" : "Auto-Hide Toolbar on Scroll"}
                      description={
                        isMl
                          ? "മൊബൈലിൽ താഴേക്ക് വായിക്കുമ്പോൾ കൂടുതൽ ഇടം നൽകുന്നു"
                          : "Hide reader navigation bars while scrolling down on mobile"
                      }
                      checked={settings.autoHideToolbar}
                      onChange={(v) => onUpdateSettings({ autoHideToolbar: v })}
                    />
                  </section>

                  {/* Offline Books, Licensed USFM & Settings Backup */}
                  <section className="space-y-3 pt-3.5 border-t border-[#1b1815]/10 dark:border-white/10">
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4]">
                      <Layers className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "ഓഫ്‌ലൈൻ പുസ്തകങ്ങളും ബാക്കപ്പും" : "Offline Archive & Settings Backup"}</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={onSaveBookOffline}
                        disabled={bookCacheProgress?.active}
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-white/[0.05] px-3 py-2 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] disabled:opacity-60 cursor-pointer transition-colors"
                      >
                        {bookCacheProgress?.active ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#9a743b]" aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {bookCacheProgress?.active
                            ? `${bookCacheProgress.completed}/${bookCacheProgress.total}...`
                            : isMl
                              ? `${currentBook.nameMl} ഓഫ്‌ലൈനാക്കുക`
                              : `Save ${currentBook.nameEn} Offline`}
                        </span>
                      </button>

                      <label className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white dark:bg-white/[0.05] px-3 py-2 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors">
                        <Upload className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span className="truncate">
                          {isMl ? "USFM / JSON ഇംപോർട്ട്" : "Import USFM / JSON"}
                        </span>
                        <input
                          type="file"
                          accept=".json,.usfm,.sfm,.txt"
                          onChange={onImportScriptureFile}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {importStatus && (
                      <p className="text-[11px] font-medium text-[#9a743b] dark:text-[#d4b47b]">
                        {importStatus}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="bible-settings-export-btn"
                        onClick={handleExportSettingsJson}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white/75 dark:bg-white/[0.03] px-3 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
                      >
                        <FileJson className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "സെറ്റിംഗ്സ് എക്സ്പോർട്ട്" : "Export Settings"}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="bible-settings-import-btn"
                        onClick={() => settingsImportRef.current?.click()}
                        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#1b1815]/14 dark:border-white/14 bg-white/75 dark:bg-white/[0.03] px-3 text-xs font-semibold text-[#1b1815] dark:text-[#f4efe6] hover:border-[#9a743b] cursor-pointer transition-colors"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                        <span>{isMl ? "സെറ്റിംഗ്സ് ഇംപോർട്ട്" : "Import Settings"}</span>
                      </button>
                      <input
                        ref={settingsImportRef}
                        type="file"
                        accept=".json"
                        onChange={(e) => void handleImportSettingsJson(e)}
                        className="hidden"
                      />
                    </div>

                    {backupNotice && (
                      <p className="text-[11px] font-medium text-[#2e5a44] dark:text-[#7ec49f]">
                        {backupNotice}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <button
                        type="button"
                        data-testid="bible-settings-reset-display-btn"
                        onClick={onResetDisplaySettings}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#574f46] dark:text-[#c7bfb4] hover:text-[#9a743b] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "ദൃശ്യ ക്രമീകരണങ്ങൾ റീസെറ്റ്" : "Reset Display Only"}</span>
                      </button>

                      <button
                        type="button"
                        data-testid="bible-settings-reset-all-btn"
                        onClick={() => {
                          onResetAllSettings();
                          setBackupNotice(
                            isMl
                              ? "എല്ലാ ക്രമീകരണങ്ങളും സാധാരണ നിലയിലാക്കി."
                              : "All reader settings restored to defaults."
                          );
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9a4a31] dark:text-[#e79d84] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "എല്ലാം റീസെറ്റ് ചെയ്യുക" : "Reset All Settings"}</span>
                      </button>
                    </div>
                  </section>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-[#1b1815]/10 dark:border-white/10 bg-[#faf7f2] dark:bg-[#141210] px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0 flex items-center gap-1.5 text-[11px] text-[#6b6257] dark:text-[#a89f93]">
                <Maximize2 className="h-3.5 w-3.5 shrink-0 text-[#9a743b] dark:text-[#d4b47b]" aria-hidden="true" />
                <span className="truncate">
                  {isMl ? "മാറ്റങ്ങൾ സ്വയം സേവ് ആകുന്നു" : "All changes save automatically"}
                </span>
              </div>
              <button
                type="button"
                data-testid="bible-settings-done-btn"
                onClick={onClose}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#1b1815] dark:bg-[#d4b47b] px-4 text-xs font-semibold text-[#faf7f2] dark:text-[#141210] hover:opacity-92 cursor-pointer transition-opacity shrink-0"
              >
                {isMl ? "പൂർത്തിയായി" : "Done"}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function VerseNumSpecimen({
  styleType,
  num,
}: {
  styleType: BibleVerseNumbersStyle;
  num: number;
}) {
  if (styleType === "hidden") return null;
  if (styleType === "badge") {
    return (
      <span className="mr-1.5 inline-flex items-center justify-center rounded border border-[#9a743b]/30 dark:border-[#d4b47b]/30 bg-[#9a743b]/12 dark:bg-[#d4b47b]/16 px-1.5 py-0.2 font-mono-tabular text-[10px] font-bold text-[#8a632b] dark:text-[#e2c287] align-baseline select-none">
        {num}
      </span>
    );
  }
  return (
    <sup className="mr-1 font-mono-tabular text-[10.5px] font-bold text-[#9a743b] dark:text-[#d4b47b] select-none">
      {num}
    </sup>
  );
}
