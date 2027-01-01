import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  Film,
  Image as ImageIcon,
  Keyboard,
  Layers,
  LifeBuoy,
  Lock,
  Monitor,
  Moon,
  Music2,
  Palette,
  QrCode,
  Radio,
  RotateCcw,
  Settings,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Tv,
  Type,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import type { Locale } from "../../types/bible";
import type { SongDetail } from "../../types/songs";
import { PROJECTOR_BACKDROPS, ProjectorScreen } from "../ProjectorScreen";
import {
  CHURCH_NAME_DISPLAY,
  CHURCH_SUBTITLE_DEFAULT,
  PROJECTOR_THEME_PRESETS,
  extractProjectorDisplayPreferences,
  parseProjectorSettingsImport,
  resetProjectorDisplayPreferences,
  type DisplayExtensionStatus,
  type ProjectorBroadcastStyle,
  type ProjectorFooterStyle,
  type ProjectorFontFamily,
  type ProjectorLayoutPosition,
  type ProjectorLineSpacing,
  type ProjectorSafeMargin,
  type ProjectorScriptMode,
  type ProjectorStageLayout,
  type ProjectorState,
  type ProjectorTextAlign,
  type ProjectorTextScale,
  type ProjectorTextShadowStrength,
  type ProjectorTransitionMode,
  type ProjectorTransitionSpeed,
  type ProjectorBroadcastTheme,
} from "../../lib/projector-sync";
import { MALAYALAM_FONT_PRESETS, type MalayalamFontId } from "../../lib/malayalam-font";
import type { ReadinessReport } from "../../lib/projector-studio";
import { exportSongUsageCsv, loadSongUsageLog, saveSongUsageLog } from "../../lib/service-plan";

export type ProjectorSettingsTabId = "display" | "effects" | "tools" | "screens" | "booth";

interface ProjectorSettingsModalProps {
  open: boolean;
  locale: Locale;
  studioTheme?: "light" | "dark";
  onChangeStudioTheme?: (mode: "light" | "dark") => void;
  showOutputDock?: boolean;
  onChangeShowOutputDock?: (show: boolean) => void;
  showBackdropStrip?: boolean;
  onChangeShowBackdropStrip?: (show: boolean) => void;
  showLiveScenesStrip?: boolean;
  onChangeShowLiveScenesStrip?: (show: boolean) => void;
  activeTab: ProjectorSettingsTabId;
  onTabChange: (tab: ProjectorSettingsTabId) => void;
  onClose: () => void;
  projectorState: ProjectorState;
  updateState: (updater: (prev: ProjectorState) => ProjectorState, recordUndo?: boolean) => void;
  song: SongDetail | null;
  hasDualScript: boolean;
  malayalamFontId: MalayalamFontId;
  onMalayalamFontChange: (id: MalayalamFontId) => void;
  // Timers & alerts
  countdownText: string | null;
  speakerTimer: { display: string; overtime: boolean } | null;
  timerLabelDraft: string;
  onTimerLabelDraftChange: (v: string) => void;
  customMinutes: string;
  onCustomMinutesChange: (v: string) => void;
  onStartCountdown: (mins: number, switchToLogo?: boolean) => void;
  onStopCountdown: () => void;
  speakerLabelDraft: string;
  onSpeakerLabelDraftChange: (v: string) => void;
  speakerMinutesDraft: string;
  onSpeakerMinutesDraftChange: (v: string) => void;
  onStartSpeakerTimer: (mins: number) => void;
  onStopSpeakerTimer: () => void;
  alertDraft: string;
  onAlertDraftChange: (v: string) => void;
  onApplyAlert: (msg: string) => void;
  quickAlerts: string[];
  // Screens, QR & Remote
  roomId: string;
  displayStatus: DisplayExtensionStatus;
  restrictedPreview: boolean;
  outputPath: string;
  stageOutputPath: string;
  broadcastOutputPath: string;
  mdOutputPath: string;
  remoteControlPath: string;
  onOpenOutputView: (
    view: "projector" | "stage" | "broadcast" | "md" | "remote",
    requestFs?: boolean
  ) => void;
  setupQrTarget: "remote" | "output" | "stage" | "md";
  onSetupQrTargetChange: (target: "remote" | "output" | "stage" | "md") => void;
  qrCodeDataUrl: string | null;
  copiedLink: boolean;
  onCopyOutputUrl: (path?: string) => void;
  // Booth
  readinessReport: ReadinessReport;
  onOpenReadiness: () => void;
  onOpenEmergency: () => void;
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  testId,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  testId?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#121622] px-3.5 py-2.5 cursor-pointer hover:border-white/[0.16] transition-colors">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-zinc-100 leading-snug">{label}</p>
        {hint && <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">{hint}</p>}
      </div>
      <div className="relative shrink-0 sbn-live-keep-dark">
        <input
          type="checkbox"
          data-testid={testId}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <div
          className={`h-5 w-9 rounded-full border transition-colors ${
            checked
              ? "border-[#c4a062] bg-[#d4b47b]"
              : "border-zinc-500/40 bg-zinc-700"
          }`}
        />
        <div
          className={`pointer-events-none absolute top-0.5 left-0.5 h-4 w-4 rounded-full shadow-sm transition-transform ${
            checked ? "translate-x-4 bg-[#09090b]" : "bg-white"
          }`}
        />
      </div>
    </label>
  );
}

export function ProjectorSettingsModal({
  open,
  locale,
  studioTheme = "dark",
  onChangeStudioTheme,
  showOutputDock = true,
  onChangeShowOutputDock,
  showBackdropStrip = true,
  onChangeShowBackdropStrip,
  showLiveScenesStrip = true,
  onChangeShowLiveScenesStrip,
  activeTab,
  onTabChange,
  onClose,
  projectorState,
  updateState,
  song,
  hasDualScript,
  malayalamFontId,
  onMalayalamFontChange,
  countdownText,
  speakerTimer,
  timerLabelDraft,
  onTimerLabelDraftChange,
  customMinutes,
  onCustomMinutesChange,
  onStartCountdown,
  onStopCountdown,
  speakerLabelDraft,
  onSpeakerLabelDraftChange,
  speakerMinutesDraft,
  onSpeakerMinutesDraftChange,
  onStartSpeakerTimer,
  onStopSpeakerTimer,
  alertDraft,
  onAlertDraftChange,
  onApplyAlert,
  quickAlerts,
  roomId,
  displayStatus,
  restrictedPreview,
  outputPath,
  stageOutputPath,
  broadcastOutputPath,
  mdOutputPath,
  remoteControlPath,
  onOpenOutputView,
  setupQrTarget,
  onSetupQrTargetChange,
  qrCodeDataUrl,
  copiedLink,
  onCopyOutputUrl,
  readinessReport,
  onOpenReadiness,
  onOpenEmergency,
}: ProjectorSettingsModalProps) {
  const isMl = locale === "ml";
  const importFileRef = useRef<HTMLInputElement | null>(null);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);
  const [previewSampleMode, setPreviewSampleMode] = useState<"live" | "logo">("live");
  const [usageEntries, setUsageEntries] = useState(() => loadSongUsageLog());

  if (!open) return null;

  const flashNotice = (msg: string) => {
    setSettingsNotice(msg);
    window.setTimeout(() => {
      setSettingsNotice((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = PROJECTOR_THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateState((prev) => ({
      ...prev,
      ...preset.patch,
    }));
    flashNotice(isMl ? `${preset.nameMl} പ്രയോഗിച്ചു` : `Applied "${preset.nameEn}"`);
  };

  const handleResetDefaults = () => {
    updateState((prev) => resetProjectorDisplayPreferences(prev));
    flashNotice(isMl ? "ഡിഫോൾട്ട് ക്രമീകരണങ്ങൾ പുനഃസ്ഥാപിച്ചു" : "Display settings reset to defaults");
  };

  const handleExportJson = () => {
    try {
      const payload = JSON.stringify(
        {
          app: "SBN Live Worship Console",
          version: 1,
          exportedAt: new Date().toISOString(),
          settings: extractProjectorDisplayPreferences(projectorState),
        },
        null,
        2
      );
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sbn-live-settings-${roomId.toLowerCase()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      flashNotice(isMl ? "സെറ്റിംഗ്സ് ഫയൽ ഡൗൺലോഡ് ചെയ്തു" : "Settings exported (.json)");
    } catch {
      flashNotice(isMl ? "എക്സ്പോർട്ട് പരാജയപ്പെട്ടു" : "Could not export settings file");
    }
  };

  const handleExportUsageCsv = () => {
    try {
      const latest = loadSongUsageLog();
      setUsageEntries(latest);
      const csv = exportSongUsageCsv(latest);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sbn-song-usage-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      flashNotice(isMl ? "പാട്ട് ഉപയോഗ റിപ്പോർട്ട് ഡൗൺലോഡ് ചെയ്തു" : "Song usage report exported (.csv)");
    } catch {
      flashNotice("Could not export song usage CSV");
    }
  };

  const handleClearUsageLog = () => {
    saveSongUsageLog([]);
    setUsageEntries([]);
    flashNotice("Cleared song usage history");
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      const patch = parseProjectorSettingsImport(raw, projectorState);
      if (!patch) {
        flashNotice(isMl ? "അസാധുവായ സെറ്റിംഗ്സ് ഫയൽ" : "Invalid settings JSON file");
        return;
      }
      updateState((prev) => ({
        ...prev,
        ...patch,
      }));
      flashNotice(isMl ? "സെറ്റിംഗ്സ് ഇംപോർട്ട് ചെയ്തു" : "Settings imported & synced live");
    };
    reader.readAsText(file);
  };

  const navItems: Array<{
    id: ProjectorSettingsTabId;
    en: string;
    ml: string;
    subEn: string;
    Icon: typeof Palette;
    accentClass: string;
  }> = [
    {
      id: "display",
      en: "Display & Text",
      ml: "ഡിസ്പ്ലേ",
      subEn: "Themes, Fonts, Scale",
      Icon: Type,
      accentClass: "text-[#e2c286]",
    },
    {
      id: "effects",
      en: "Backdrop & OBS",
      ml: "ഇഫക്ട്സ്",
      subEn: "Dim, Margins, Stream",
      Icon: Layers,
      accentClass: "text-sky-400",
    },
    {
      id: "tools",
      en: "Timers & Stage",
      ml: "ടൈമർ",
      subEn: "Countdown, Clock, Alert",
      Icon: Clock,
      accentClass: "text-emerald-400",
    },
    {
      id: "screens",
      en: "Screens & QR",
      ml: "സ്ക്രീൻ",
      subEn: "Multi-Display & Remote",
      Icon: Monitor,
      accentClass: "text-amber-300",
    },
    {
      id: "booth",
      en: "Booth & Keys",
      ml: "സഹായം",
      subEn: "Readiness, Backup, Keys",
      Icon: Keyboard,
      accentClass: "text-rose-300",
    },
  ];

  const previewState: ProjectorState = {
    ...projectorState,
    mode: previewSampleMode === "logo" ? "logo" : "live",
    slides:
      projectorState.slides.length > 0
        ? projectorState.slides
        : ["Blessed assurance, Jesus is mine!\nO what a foretaste of glory divine!"],
    slidesSecondary:
      projectorState.slidesSecondary.length > 0
        ? projectorState.slidesSecondary
        : ["എന്തൊരു ഭാഗ്യം യേശു എന്റേത്\nമഹത്വത്തിന്റെ മുൻരുചി ഇത്"],
  };

  const activeBackdropMeta = PROJECTOR_BACKDROPS.find((b) => b.id === projectorState.backdrop);

  const readinessCircumference = 2 * Math.PI * 22;
  const readinessOffset =
    readinessCircumference - (Math.max(0, Math.min(100, readinessReport.score)) / 100) * readinessCircumference;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isMl ? "SBN ലൈവ് ക്രമീകരണ സ്റ്റുഡിയോ" : "SBN Live Presentation Settings"}
        data-testid="projector-display-options-panel"
        className="sbn-live-settings-dialog w-[min(96vw,920px)] h-[min(90dvh,760px)] flex flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0b0e16] text-[#f5f2eb] shadow-[0_32px_90px_rgba(0,0,0,0.92)]"
      >
        {/* Top Studio Title Bar */}
        <header className="shrink-0 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0f131f] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#d4b47b]/35 bg-gradient-to-br from-[#d4b47b]/20 to-sky-500/10 text-[#e5c990]">
              <Sliders className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm sm:text-base font-bold tracking-tight text-white">
                {isMl ? "SBN ലൈവ് പ്രൊജക്ടർ സെറ്റിംഗ്സ്" : "SBN Live Studio Settings"}
              </h2>
              <p className="truncate text-[11px] text-zinc-400 font-mono-tabular">
                Room {roomId} · {activeBackdropMeta ? (isMl ? activeBackdropMeta.labelMl : activeBackdropMeta.labelEn) : projectorState.backdrop} ·{" "}
                {projectorState.textScale.toUpperCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {settingsNotice && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                <Check className="h-3 w-3" aria-hidden="true" />
                {settingsNotice}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isMl ? "ക്രമീകരണങ്ങൾ അടയ്ക്കുക" : "Close settings"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-zinc-300 hover:bg-rose-500/15 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Main Split Body: Left Sidebar Rail (Desktop) / Top Compact Icon Strip (Mobile) */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <nav
            role="tablist"
            aria-label={isMl ? "സെറ്റിംഗ്സ് വിഭാഗങ്ങൾ" : "Settings sections"}
            className="sbn-live-settings-nav shrink-0 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible md:w-56 border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#0e121c] p-2 sm:p-2.5"
          >
            {navItems.map(({ id, en, ml, subEn, Icon, accentClass }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`projector-settings-tab-${id}`}
                  onClick={() => onTabChange(id)}
                  className={`sbn-live-settings-tab flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left whitespace-nowrap md:whitespace-normal shrink-0 cursor-pointer transition-all ${
                    active
                      ? "border border-[#d4b47b]/45 bg-gradient-to-r from-[#d4b47b]/18 to-[#d4b47b]/5 text-white shadow-sm"
                      : "border border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                      active
                        ? "border-[#d4b47b]/45 bg-[#19150d] text-[#e5c990]"
                        : `border-white/[0.08] bg-[#121622] ${accentClass}`
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-tight">
                      {isMl ? ml : en}
                    </p>
                    <p className="hidden md:block truncate text-[10px] text-zinc-400 mt-0.5">
                      {subEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Right Scrollable Settings Canvas */}
          <div className="sbn-live-settings-canvas flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 space-y-5">
            {settingsNotice && (
              <div className="sm:hidden flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300">
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{settingsNotice}</span>
              </div>
            )}

            {/* ================= TAB 1: DISPLAY & TYPOGRAPHY ================= */}
            {activeTab === "display" && (
              <div className="space-y-5">
                {/* Interactive Live Slide Preview Banner */}
                <section className="rounded-xl border border-white/[0.09] bg-[#111521] p-3 sm:p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Eye className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-300">
                        {isMl ? "തത്സമയ പ്രിവ്യൂ" : "Live Slide Preview"}
                      </span>
                    </div>
                    <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#0a0d14] p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPreviewSampleMode("live")}
                        className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer transition-colors ${
                          previewSampleMode === "live"
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        Slide
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewSampleMode("logo")}
                        className={`rounded-md px-2 py-0.5 font-semibold cursor-pointer transition-colors ${
                          previewSampleMode === "logo"
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        Logo
                      </button>
                    </div>
                  </div>
                  <div
                    data-testid="settings-live-preview-stage"
                    className="sbn-live-keep-dark aspect-video w-full max-w-md mx-auto overflow-hidden rounded-xl border border-white/15 shadow-lg"
                  >
                    <ProjectorScreen state={previewState} embedded hideFullscreenControls />
                  </div>
                </section>

                {/* Console Color Mode (Dark / Light) */}
                {onChangeStudioTheme && (
                  <section className="rounded-xl border border-white/[0.08] bg-[#111521] p-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {isMl ? "സ്റ്റുഡിയോ കളർ മോഡ്" : "SBN Live Color Mode"}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {isMl
                          ? "ഓപ്പറേറ്റർ കൺസോൾ ഡാർക്ക് അല്ലെങ്കിൽ ലൈറ്റ് തീമിൽ കാണുക (പ്രൊജക്ടർ സ്ക്രീൻ മാറില്ല)"
                          : "Switch operator console between Dark and Light mode without altering the stage screen"}
                      </p>
                    </div>
                    <div
                      role="group"
                      aria-label={isMl ? "കൺസോൾ കളർ മോഡ്" : "Studio console color mode"}
                      className="inline-flex rounded-lg border border-white/[0.08] bg-[#090c14] p-1 gap-1"
                    >
                      <button
                        type="button"
                        data-testid="settings-console-theme-dark"
                        aria-pressed={studioTheme === "dark"}
                        onClick={() => onChangeStudioTheme("dark")}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                          studioTheme === "dark"
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "ഡാർക്ക്" : "Dark"}</span>
                      </button>
                      <button
                        type="button"
                        data-testid="settings-console-theme-light"
                        aria-pressed={studioTheme === "light"}
                        onClick={() => onChangeStudioTheme("light")}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                          studioTheme === "light"
                            ? "bg-[#d4b47b] text-[#09090b]"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isMl ? "ലൈറ്റ്" : "Light"}</span>
                      </button>
                    </div>
                  </section>
                )}

                {/* Quick Style Profiles */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                        {isMl ? "പ്രൊഫൈൽ തീമുകൾ" : "Quick Style Profiles"}
                      </h3>
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      {isMl ? "ഒറ്റ ക്ലിക്കിൽ മാറ്റുക" : "1-click presentation bundles"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PROJECTOR_THEME_PRESETS.map((preset, idx) => {
                      const isMatch =
                        projectorState.backdrop === preset.patch.backdrop &&
                        projectorState.fontFamily === preset.patch.fontFamily &&
                        projectorState.layoutPosition === preset.patch.layoutPosition &&
                        Boolean(projectorState.uppercaseLyrics) ===
                          Boolean(preset.patch.uppercaseLyrics);
                      const spanLast =
                        PROJECTOR_THEME_PRESETS.length % 2 === 1 &&
                        idx === PROJECTOR_THEME_PRESETS.length - 1;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`projector-preset-${preset.id}`}
                          onClick={() => handleApplyPreset(preset.id)}
                          className={`group flex items-center gap-2.5 rounded-xl border p-2.5 text-left cursor-pointer transition-all ${
                            spanLast ? "sm:col-span-2" : ""
                          } ${
                            isMatch
                              ? "border-[#d4b47b] bg-[#d4b47b]/12"
                              : "border-white/[0.08] bg-[#121622] hover:border-white/25"
                          }`}
                        >
                          <div
                            className="sbn-live-keep-dark relative h-9 w-12 shrink-0 rounded-lg border border-white/20 flex items-center justify-center overflow-hidden"
                            style={{ background: preset.previewBg }}
                          >
                            <span
                              className="text-[11px] font-bold tracking-tight"
                              style={{ color: preset.previewAccent }}
                            >
                              Aa
                            </span>
                            {isMatch && (
                              <span className="absolute top-0.5 right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#d4b47b] text-[#09090b]">
                                <Check className="h-2.5 w-2.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white leading-tight">
                              {isMl ? preset.nameMl : preset.nameEn}
                            </p>
                            <p className="text-[10.5px] text-zinc-400 leading-snug mt-0.5">
                              {isMl ? preset.subtitleMl : preset.subtitleEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Script Mode + Text Size */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {hasDualScript && (
                    <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                        {isMl ? "ലിപി തിരഞ്ഞെടുക്കൽ" : "Script Display Mode"}
                      </p>
                      <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                        {(
                          [
                            {
                              id: "primary",
                              en:
                                projectorState.contentKind === "scripture"
                                  ? "Primary"
                                  : song?.category === "malayalam"
                                    ? "Malayalam"
                                    : "Primary",
                              ml: "പ്രധാനം",
                            },
                            { id: "both", en: "Both", ml: "രണ്ടും" },
                            {
                              id: "secondary",
                              en:
                                projectorState.contentKind === "scripture"
                                  ? "Secondary"
                                  : "Manglish",
                              ml: "രണ്ടാം ലിപി",
                            },
                          ] as { id: ProjectorScriptMode; en: string; ml: string }[]
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => updateState((p) => ({ ...p, scriptMode: m.id }))}
                            className={`rounded-md px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                              projectorState.scriptMode === m.id
                                ? "bg-[#d4b47b] text-[#09090b]"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            {isMl ? m.ml : m.en}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className={`space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3 ${
                      !hasDualScript ? "sm:col-span-2" : ""
                    }`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "അക്ഷര വലിപ്പം" : "Projection Text Size"}
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: "sm", sample: "text-xs", label: "SM" },
                          { id: "md", sample: "text-sm", label: "MD" },
                          { id: "lg", sample: "text-base", label: "LG" },
                          { id: "xl", sample: "text-lg", label: "XL" },
                        ] as { id: ProjectorTextScale; sample: string; label: string }[]
                      ).map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, textScale: sc.id }))}
                          className={`flex flex-col items-center justify-center rounded-lg border py-1.5 cursor-pointer transition-colors ${
                            projectorState.textScale === sc.id
                              ? "border-[#d4b47b] bg-[#d4b47b] text-[#09090b]"
                              : "border-white/[0.08] bg-[#0a0d14] text-zinc-300 hover:border-white/25"
                          }`}
                        >
                          <span className={`font-bold leading-none ${sc.sample}`}>Aa</span>
                          <span className="mt-0.5 font-mono-tabular text-[10px] font-bold">
                            {sc.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Typography Engine: Font Style, Alignment, Line Spacing, Shadow */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "അക്ഷര ശൈലി (Font)" : "Typeface Style"}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "sans", en: "Clean Sans", font: "font-sans" },
                          { id: "serif", en: "Serif", font: "font-serif-en" },
                          { id: "condensed", en: "Stage Tight", font: "font-archive-sans" },
                        ] as { id: ProjectorFontFamily; en: string; font: string }[]
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          data-testid={`projector-font-family-${f.id}`}
                          onClick={() => updateState((p) => ({ ...p, fontFamily: f.id }))}
                          className={`rounded-lg border px-2 py-2 text-center cursor-pointer transition-colors ${
                            projectorState.fontFamily === f.id
                              ? "border-[#d4b47b] bg-[#d4b47b]/18 text-[#f5dfb3]"
                              : "border-white/[0.08] bg-[#0a0d14] text-zinc-300 hover:border-white/20"
                          }`}
                        >
                          <span className={`block text-sm font-bold leading-tight ${f.font}`}>
                            Aa
                          </span>
                          <span className="block text-[10px] mt-0.5 truncate">{f.en}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "വരി വിന്യാസം" : "Text Alignment"}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "left", en: "Left", Icon: AlignLeft },
                          { id: "center", en: "Center", Icon: AlignCenter },
                          { id: "right", en: "Right", Icon: AlignRight },
                        ] as { id: ProjectorTextAlign; en: string; Icon: typeof AlignCenter }[]
                      ).map(({ id, en, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          data-testid={`projector-text-align-${id}`}
                          onClick={() => updateState((p) => ({ ...p, textAlign: id }))}
                          className={`flex flex-col items-center justify-center gap-1 rounded-lg border py-2 cursor-pointer transition-colors ${
                            projectorState.textAlign === id
                              ? "border-[#d4b47b] bg-[#d4b47b]/18 text-[#f5dfb3]"
                              : "border-white/[0.08] bg-[#0a0d14] text-zinc-300 hover:border-white/20"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                          <span className="text-[10px] font-semibold">{en}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "വരികൾക്കിടയിലെ അകലം" : "Line Spacing"}
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                      {(
                        [
                          { id: "compact", en: "Compact" },
                          { id: "normal", en: "Normal" },
                          { id: "relaxed", en: "Relaxed" },
                        ] as { id: ProjectorLineSpacing; en: string }[]
                      ).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, lineSpacing: sp.id }))}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                            projectorState.lineSpacing === sp.id
                              ? "bg-[#d4b47b] text-[#09090b]"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {sp.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "അക്ഷര നിഴൽ (Shadow)" : "Drop Shadow & Outline"}
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                      {(
                        [
                          { id: "none", en: "None" },
                          { id: "soft", en: "Soft" },
                          { id: "strong", en: "Strong" },
                        ] as { id: ProjectorTextShadowStrength; en: string }[]
                      ).map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, textShadowStrength: sh.id }))}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                            projectorState.textShadowStrength === sh.id
                              ? "bg-[#d4b47b] text-[#09090b]"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {sh.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Malayalam Font + All-Caps Toggle */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
                  <label className="block space-y-1.5 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam Script Font"}
                    </span>
                    <select
                      data-testid="projector-ml-font-select"
                      aria-label={isMl ? "മലയാളം ഫോണ്ട്" : "Malayalam font"}
                      value={malayalamFontId}
                      onChange={(e) => onMalayalamFontChange(e.target.value as MalayalamFontId)}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#090c14] px-2.5 py-2 text-xs font-semibold text-zinc-100 focus:border-[#d4b47b]/70 focus:outline-none cursor-pointer"
                    >
                      {MALAYALAM_FONT_PRESETS.map((preset) => (
                        <option
                          key={preset.id}
                          value={preset.id}
                          className="bg-[#141418] text-zinc-100"
                        >
                          {isMl ? preset.labelMl : preset.labelEn}
                        </option>
                      ))}
                    </select>
                  </label>

                  <ToggleRow
                    testId="projector-uppercase-toggle"
                    label={isMl ? "വലിയ ഇംഗ്ലീഷ് അക്ഷരങ്ങൾ (ALL CAPS)" : "All-Caps English Lyrics"}
                    hint={isMl ? "വലിയ ഹാളിൽ പെട്ടെന്ന് വായിക്കാൻ സഹായിക്കുന്നു" : "Popular modern stage worship style"}
                    checked={Boolean(projectorState.uppercaseLyrics)}
                    onChange={(checked) =>
                      updateState((p) => ({ ...p, uppercaseLyrics: checked }))
                    }
                  />
                </div>
              </div>
            )}

            {/* ================= TAB 2: BACKDROP, FRAMING & OBS ================= */}
            {activeTab === "effects" && (
              <div className="space-y-5">
                {(onChangeShowBackdropStrip || onChangeShowLiveScenesStrip) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {onChangeShowBackdropStrip && (
                      <ToggleRow
                        testId="settings-backdrop-strip-toggle"
                        label={
                          isMl
                            ? "ബാക്ക്‌ഡ്രോപ്പ് ക്വിക്ക്-പിക്കർ കാണിക്കുക"
                            : "Show Backdrop Quick-Picker"
                        }
                        hint={
                          isMl
                            ? "ലൈവ് പ്രിവ്യൂവിന് താഴെയുള്ള പശ്ചാത്തല ബട്ടണുകൾ"
                            : "Show backdrop swatches below Live Output"
                        }
                        checked={showBackdropStrip}
                        onChange={onChangeShowBackdropStrip}
                      />
                    )}
                    {onChangeShowLiveScenesStrip && (
                      <ToggleRow
                        testId="settings-live-scenes-toggle"
                        label={
                          isMl
                            ? "ലൈവ് സീൻസ് സ്ട്രിപ്പ് കാണിക്കുക"
                            : "Show Live Scenes Strip"
                        }
                        hint={
                          isMl
                            ? "Worship, Scripture, Sermon പ്രീസെറ്റുകൾ കാണിക്കുക"
                            : "Show quick scene presets below Live Output"
                        }
                        checked={showLiveScenesStrip}
                        onChange={onChangeShowLiveScenesStrip}
                      />
                    )}
                  </div>
                )}

                {/* Visual Backdrop Gallery */}
                <section className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
                      {isMl ? "സങ്കേത പശ്ചാത്തലങ്ങൾ" : "Sanctuary Backdrops & Themes"}
                    </h3>
                  </div>
                  <div className="sbn-live-keep-dark grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {PROJECTOR_BACKDROPS.map((bg) => {
                      const active = projectorState.backdrop === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, backdrop: bg.id }))}
                          className={`group relative overflow-hidden rounded-xl border text-left cursor-pointer transition-all ${
                            active
                              ? "border-[#d4b47b] ring-2 ring-[#d4b47b]/35"
                              : "border-white/[0.1] hover:border-white/30"
                          }`}
                        >
                          <div className={`relative h-14 w-full ${bg.swatchClass}`}>
                            {bg.image && (
                              <img
                                src={bg.image}
                                alt={bg.labelEn}
                                className="h-full w-full object-cover"
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                            {active && (
                              <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#d4b47b] text-[#09090b] shadow">
                                <Check className="h-2.5 w-2.5" aria-hidden="true" />
                              </span>
                            )}
                            <span className="absolute bottom-1 left-1.5 right-1.5 truncate text-[10px] font-semibold text-white">
                              {isMl ? bg.labelMl : bg.labelEn}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Scrim Dimness Slider & Visual Atmosphere Toggles */}
                <section className="rounded-xl border border-white/[0.08] bg-[#111521] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-white">
                        {isMl ? "പശ്ചാത്തല ഇരുട്ട് (Scrim Dimness)" : "Backdrop Scrim Dimness"}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {isMl
                          ? "ഫോട്ടോയ്ക്ക് മുകളിൽ കറുപ്പ് കൂട്ടി വരികൾക്ക് വ്യക്തത നൽകുക"
                          : "Darkens scenic photography for crisp congregation contrast"}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-sm font-bold text-[#e5c990]">
                      {projectorState.backdropDim ?? 66}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    step={2}
                    data-testid="projector-backdrop-dim-slider"
                    aria-label="Backdrop dim overlay percentage"
                    value={projectorState.backdropDim ?? 66}
                    onChange={(e) =>
                      updateState((p) => ({ ...p, backdropDim: Number(e.target.value) }))
                    }
                    className="w-full accent-[#d4b47b] cursor-pointer"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <ToggleRow
                      testId="projector-backdrop-blur-toggle"
                      label={isMl ? "സോഫ്റ്റ് ബ്ലർ" : "Soft Lens Blur"}
                      hint="Depth of field"
                      checked={Boolean(projectorState.backdropBlur)}
                      onChange={(checked) =>
                        updateState((p) => ({ ...p, backdropBlur: checked }))
                      }
                    />
                    <ToggleRow
                      label={isMl ? "പശ്ചാത്തല ചലനം" : "Living Motion"}
                      hint="Gentle Ken Burns"
                      checked={projectorState.backdropMotion !== false}
                      onChange={(checked) =>
                        updateState((p) => ({ ...p, backdropMotion: checked }))
                      }
                    />
                    <ToggleRow
                      testId="projector-readability-boost-toggle"
                      label={isMl ? "കോൺട്രാസ്റ്റ് ബൂസ്റ്റ്" : "Readability Boost"}
                      hint="High contrast 82%"
                      checked={Boolean(projectorState.textReadabilityBoost)}
                      onChange={(checked) =>
                        updateState((p) => ({ ...p, textReadabilityBoost: checked }))
                      }
                    />
                  </div>
                </section>

                {/* Visual Text Position & Safe Margins with Mini SVG Schematics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "സ്ലൈഡ് സ്ഥാനം" : "Vertical Slide Position"}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "upper", en: "Upper", ml: "മുകളിൽ", boxY: "items-start pt-1.5" },
                          { id: "center", en: "Center", ml: "നടുവിൽ", boxY: "items-center" },
                          { id: "lower-third", en: "Lower 3rd", ml: "താഴെ", boxY: "items-end pb-1" },
                        ] as { id: ProjectorLayoutPosition; en: string; ml: string; boxY: string }[]
                      ).map((pos) => {
                        const active = (projectorState.layoutPosition || "center") === pos.id;
                        return (
                          <button
                            key={pos.id}
                            type="button"
                            data-testid={`projector-position-${pos.id}`}
                            onClick={() => updateState((p) => ({ ...p, layoutPosition: pos.id }))}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 cursor-pointer transition-colors ${
                              active
                                ? "border-[#d4b47b] bg-[#d4b47b]/16 text-[#f5dfb3]"
                                : "border-white/[0.08] bg-[#0a0d14] text-zinc-400 hover:text-white"
                            }`}
                          >
                            <div
                              className={`w-full h-9 rounded border border-current/25 bg-black/40 flex justify-center px-1.5 ${pos.boxY}`}
                            >
                              <div className="w-3/4 space-y-0.5">
                                <div className="h-1 rounded-full bg-current opacity-85" />
                                <div className="h-1 w-2/3 mx-auto rounded-full bg-current opacity-55" />
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold">
                              {isMl ? pos.ml : pos.en}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "സേഫ് ഏരിയ മാർജിൻ" : "Overscan Safe Margins"}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: "tight", en: "Tight", inset: "p-0.5" },
                          { id: "standard", en: "Standard", inset: "p-1.5" },
                          { id: "wide", en: "Wide", inset: "p-2.5" },
                        ] as { id: ProjectorSafeMargin; en: string; inset: string }[]
                      ).map((mg) => {
                        const active = (projectorState.safeMargin || "standard") === mg.id;
                        return (
                          <button
                            key={mg.id}
                            type="button"
                            onClick={() => updateState((p) => ({ ...p, safeMargin: mg.id }))}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 cursor-pointer transition-colors ${
                              active
                                ? "border-sky-400 bg-sky-500/15 text-sky-200"
                                : "border-white/[0.08] bg-[#0a0d14] text-zinc-400 hover:text-white"
                            }`}
                          >
                            <div
                              className={`w-full h-9 rounded border border-current/25 bg-black/40 flex ${mg.inset}`}
                            >
                              <div className="w-full h-full rounded-[2px] border border-dashed border-current/65" />
                            </div>
                            <span className="text-[10px] font-semibold">{mg.en}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Transitions, Speed & Footer Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <div className="flex items-center gap-1.5">
                      <Film className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                        {isMl ? "സ്ലൈഡ് മാറ്റവും വേഗതയും" : "Slide Transition & Speed"}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                      {(
                        [
                          { id: "fade", en: "Smooth Fade", ml: "മൃദു മാറ്റം" },
                          { id: "instant", en: "Instant Cut", ml: "വേഗത്തിൽ" },
                        ] as { id: ProjectorTransitionMode; en: string; ml: string }[]
                      ).map((tr) => (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, transitionMode: tr.id }))}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                            (projectorState.transitionMode || "fade") === tr.id
                              ? "bg-[#d4b47b] text-[#09090b]"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {isMl ? tr.ml : tr.en}
                        </button>
                      ))}
                    </div>
                    {projectorState.transitionMode !== "instant" && (
                      <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                        {(
                          [
                            { id: "fast", en: "Fast (120ms)" },
                            { id: "normal", en: "Normal" },
                            { id: "slow", en: "Gentle (360ms)" },
                          ] as { id: ProjectorTransitionSpeed; en: string }[]
                        ).map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => updateState((p) => ({ ...p, transitionSpeed: sp.id }))}
                            className={`rounded-md px-1.5 py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                              (projectorState.transitionSpeed || "normal") === sp.id
                                ? "bg-sky-400 text-[#09090b]"
                                : "text-zinc-400 hover:text-white"
                            }`}
                          >
                            {sp.en}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#111521] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "താഴെയുള്ള ബാർ & സ്ലൈഡ് #" : "Bottom Footer Bar"}
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                      {(
                        [
                          { id: "standard", en: "Standard" },
                          { id: "minimal", en: "Minimal" },
                          { id: "hidden", en: "Hidden" },
                        ] as { id: ProjectorFooterStyle; en: string }[]
                      ).map((fs) => (
                        <button
                          key={fs.id}
                          type="button"
                          onClick={() => updateState((p) => ({ ...p, footerStyle: fs.id }))}
                          className={`rounded-md px-2 py-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                            (projectorState.footerStyle || "standard") === fs.id
                              ? "bg-[#d4b47b] text-[#09090b]"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {fs.en}
                        </button>
                      ))}
                    </div>
                    <ToggleRow
                      label={isMl ? "സ്ലൈഡ് നമ്പർ കാണിക്കുക" : "Show Slide Counter (01/06)"}
                      checked={projectorState.showSlideCounter}
                      onChange={(checked) =>
                        updateState((p) => ({ ...p, showSlideCounter: checked }))
                      }
                    />
                  </div>
                </div>

                {/* Broadcast Stream Theme (OBS / vMix) */}
                <section className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Radio className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-300">
                        {isMl ? "സ്ട്രീം ഔട്ട്പുട്ട് (OBS / vMix)" : "Broadcast Stream Keying (OBS / vMix)"}
                      </h3>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-zinc-400">?view=broadcast</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: "lower-third-dark",
                          en: "Dark Bar",
                          bg: "bg-[#070b11]",
                          bar: "bg-[#0f172a] border-white/25",
                        },
                        {
                          id: "chroma-green",
                          en: "Chroma Green",
                          bg: "bg-[#00b140]",
                          bar: "bg-black/85 border-white/25",
                        },
                        {
                          id: "transparent-key",
                          en: "Alpha Key",
                          bg: "bg-[linear-gradient(45deg,#18181b_25%,#27272a_25%,#27272a_50%,#18181b_50%,#18181b_75%,#27272a_75%)] bg-[length:12px_12px]",
                          bar: "bg-black/75 border-white/30",
                        },
                      ] as {
                        id: ProjectorBroadcastTheme;
                        en: string;
                        bg: string;
                        bar: string;
                      }[]
                    ).map((bt) => {
                      const active = (projectorState.broadcastTheme || "lower-third-dark") === bt.id;
                      return (
                        <button
                          key={bt.id}
                          type="button"
                          data-testid={`broadcast-theme-${bt.id}`}
                          onClick={() => updateState((p) => ({ ...p, broadcastTheme: bt.id }))}
                          className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 cursor-pointer transition-all ${
                            active
                              ? "border-[#d4b47b] bg-[#d4b47b]/15 text-white"
                              : "border-white/[0.08] bg-[#0a0d14] text-zinc-300 hover:border-white/25"
                          }`}
                        >
                          <div
                            className={`w-full h-11 rounded-lg border border-white/15 p-1.5 flex items-end ${bt.bg}`}
                          >
                            <div className={`w-full h-3.5 rounded border ${bt.bar}`} />
                          </div>
                          <span className="text-[11px] font-semibold">{bt.en}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="pt-1 space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                      {isMl ? "ലോവർ-തേർഡ് ശൈലി" : "Lower-Third Layout Style"}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "glass", en: "Glass Card" },
                          { id: "strip", en: "Full Strip" },
                          { id: "side-fade", en: "Side Fade" },
                        ] as { id: ProjectorBroadcastStyle; en: string }[]
                      ).map((bs) => (
                        <button
                          key={bs.id}
                          type="button"
                          data-testid={`broadcast-style-${bs.id}`}
                          onClick={() => updateState((p) => ({ ...p, broadcastStyle: bs.id }))}
                          className={`rounded-lg border py-1.5 px-2 text-[11px] font-semibold cursor-pointer transition-colors ${
                            (projectorState.broadcastStyle || "glass") === bs.id
                              ? "border-emerald-400 bg-emerald-500/15 text-emerald-200"
                              : "border-white/[0.08] bg-[#0a0d14] text-zinc-300 hover:border-white/25"
                          }`}
                        >
                          {bs.en}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ================= TAB 3: TIMERS, ALERTS & STAGE ================= */}
            {activeTab === "tools" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Service Countdown */}
                  <div
                    data-testid="projector-timer-panel"
                    className="space-y-3 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                          {isMl ? "സർവീസ് കൗണ്ട്ഡൗൺ" : "Service Countdown"}
                        </p>
                      </div>
                      {countdownText && (
                        <button
                          type="button"
                          onClick={onStopCountdown}
                          className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                        >
                          {isMl ? "നിർത്തുക" : "Stop"} ({countdownText})
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {[3, 5, 10, 15].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => onStartCountdown(mins, true)}
                          className="rounded-lg border border-white/[0.1] bg-[#0a0d14] py-1.5 font-mono-tabular text-xs font-semibold text-zinc-200 hover:border-[#d4b47b]/60 hover:text-white cursor-pointer transition-colors"
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={timerLabelDraft}
                      onChange={(e) => onTimerLabelDraftChange(e.target.value)}
                      placeholder="Worship Service Begins In"
                      aria-label="Countdown caption"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                    />

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={customMinutes}
                        onChange={(e) => onCustomMinutesChange(e.target.value)}
                        aria-label="Custom countdown minutes"
                        className="w-20 rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2.5 py-1.5 text-xs font-mono-tabular text-zinc-100 focus:border-[#d4b47b]/70 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onStartCountdown(Number(customMinutes) || 5, true)}
                        className="flex-1 rounded-lg bg-[#d4b47b] px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
                      >
                        {isMl ? "ആരംഭിക്കുക" : "Start on Logo"}
                      </button>
                    </div>
                  </div>

                  {/* Speaker Timer */}
                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Tv className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                          {isMl ? "പ്രസംഗ ടൈമർ (സ്റ്റേജ്)" : "Speaker Timer (Stage)"}
                        </p>
                      </div>
                      {speakerTimer && (
                        <button
                          type="button"
                          onClick={onStopSpeakerTimer}
                          className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                        >
                          {isMl ? "നിർത്തുക" : "Stop"} ({speakerTimer.display})
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[15, 25, 35].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          data-testid={`speaker-timer-${mins}m`}
                          onClick={() => onStartSpeakerTimer(mins)}
                          className="rounded-lg border border-white/[0.1] bg-[#0a0d14] py-1.5 font-mono-tabular text-xs font-semibold text-zinc-200 hover:border-emerald-400/60 cursor-pointer transition-colors"
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={speakerLabelDraft}
                        onChange={(e) => onSpeakerLabelDraftChange(e.target.value)}
                        placeholder="Sermon"
                        aria-label="Speaker timer label"
                        className="flex-1 min-w-0 rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400/70 focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={speakerMinutesDraft}
                        onChange={(e) => onSpeakerMinutesDraftChange(e.target.value)}
                        aria-label="Speaker minutes"
                        className="w-16 rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2 py-1.5 text-xs font-mono-tabular text-zinc-100 focus:border-emerald-400/70 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onStartSpeakerTimer(Number(speakerMinutesDraft) || 25)}
                        className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-[#09090b] hover:bg-emerald-400 cursor-pointer"
                      >
                        Go
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stage Notice / Nursery Alert Banner */}
                <div
                  data-testid="projector-alert-panel"
                  className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                        {isMl ? "പ്രൊജക്ടർ അറിയിപ്പ് ബാനർ" : "Audience Notice / Nursery Alert"}
                      </p>
                    </div>
                    {projectorState.alertBanner.trim() && (
                      <button
                        type="button"
                        onClick={() => onApplyAlert("")}
                        className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                      >
                        {isMl ? "മായ്ക്കുക" : "Clear Active Alert"}
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {quickAlerts.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onApplyAlert(preset)}
                        className="rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2.5 py-1 text-[11px] text-zinc-200 hover:border-[#d4b47b]/60 text-left cursor-pointer transition-colors"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      data-testid="projector-alert-input"
                      value={alertDraft}
                      onChange={(e) => onAlertDraftChange(e.target.value)}
                      placeholder={
                        isMl ? "ഉദാ: നഴ്സറി / വാഹന നമ്പർ..." : "e.g. Nursery: Parent of #4"
                      }
                      className="flex-1 rounded-lg border border-white/[0.1] bg-[#0a0d14] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onApplyAlert(alertDraft)}
                        className="rounded-lg bg-[#d4b47b] px-4 py-2 text-xs font-bold text-[#09090b] hover:bg-[#e1c693] cursor-pointer transition-colors"
                      >
                        {isMl ? "കാണിക്കുക" : "Show Banner"}
                      </button>
                      <button
                        type="button"
                        onClick={() => onApplyAlert("")}
                        className="rounded-lg border border-white/[0.1] px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/[0.06] cursor-pointer"
                      >
                        {isMl ? "നീക്കുക" : "Clear"}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stage Monitor Panels + Welcome Logo Screen Branding */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-300">
                      {isMl ? "സ്റ്റേജ് മോണിറ്റർ വിവരങ്ങൾ" : "Stage Confidence Monitor"}
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/[0.08] bg-[#090c14] p-1">
                      {(
                        [
                          { id: "classic", en: "Classic" },
                          { id: "focus", en: "Focus" },
                          { id: "compact", en: "Split" },
                        ] as { id: ProjectorStageLayout; en: string }[]
                      ).map((sl) => (
                        <button
                          key={sl.id}
                          type="button"
                          data-testid={`stage-layout-${sl.id}`}
                          onClick={() => updateState((p) => ({ ...p, stageLayout: sl.id }))}
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                            (projectorState.stageLayout || "classic") === sl.id
                              ? "bg-sky-500 text-white"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {sl.en}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <ToggleRow
                        testId="stage-chords-toggle"
                        label={isMl ? "സ്റ്റേജിൽ കോർഡുകൾ കാണിക്കുക" : "Show ChordPro Chords on Stage"}
                        checked={projectorState.stageShowChords !== false}
                        onChange={(checked) =>
                          updateState((p) => ({ ...p, stageShowChords: checked }))
                        }
                      />
                      <ToggleRow
                        testId="stage-bpm-pulse-toggle"
                        label={isMl ? "BPM ബീറ്റ് പൾസ്" : "Show Tap-Synced BPM Beat Pulse"}
                        checked={projectorState.bpmPulseEnabled !== false}
                        onChange={(checked) =>
                          updateState((p) => ({ ...p, bpmPulseEnabled: checked }))
                        }
                      />
                      <ToggleRow
                        label={isMl ? "തത്സമയ ക്ലോക്ക് കാണിക്കുക" : "Show Live Stage Clock"}
                        checked={projectorState.stageShowClock !== false}
                        onChange={(checked) =>
                          updateState((p) => ({ ...p, stageShowClock: checked }))
                        }
                      />
                      <ToggleRow
                        label={isMl ? "24-മണിക്കൂർ സമയം" : "24-Hour Military Clock"}
                        checked={Boolean(projectorState.stageClock24h)}
                        onChange={(checked) =>
                          updateState((p) => ({ ...p, stageClock24h: checked }))
                        }
                      />
                      <ToggleRow
                        label={isMl ? "അടുത്ത സ്ലൈഡ് പ്രിവ്യൂ" : "Show Up-Next Slide Preview"}
                        checked={projectorState.stageShowNextSlide !== false}
                        onChange={(checked) =>
                          updateState((p) => ({ ...p, stageShowNextSlide: checked }))
                        }
                      />
                      <ToggleRow
                        label={isMl ? "ബൂത്ത് കുറിപ്പ് ബോക്സ്" : "Show Booth Whisper / Notes"}
                        checked={projectorState.stageShowNotes !== false}
                        onChange={(checked) =>
                          updateState((p) => ({ ...p, stageShowNotes: checked }))
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                      {isMl ? "വെൽക്കം / ലോഗോ സ്ക്രീൻ" : "Welcome Logo Screen Branding"}
                    </p>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400">
                        {isMl ? "പ്രധാന തലക്കെട്ട്" : "Church Welcome Header"}
                      </span>
                      <input
                        type="text"
                        data-testid="projector-church-header-input"
                        value={projectorState.churchHeader}
                        onChange={(e) =>
                          updateState((p) => ({ ...p, churchHeader: e.target.value }))
                        }
                        placeholder={CHURCH_NAME_DISPLAY}
                        className="w-full rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400">
                        {isMl ? "ഉപവാക്യം (Logo Subtitle)" : "Subtitle / Motto Verse"}
                      </span>
                      <input
                        type="text"
                        data-testid="projector-church-subtitle-input"
                        value={projectorState.churchSubtitle}
                        onChange={(e) =>
                          updateState((p) => ({ ...p, churchSubtitle: e.target.value }))
                        }
                        placeholder={CHURCH_SUBTITLE_DEFAULT}
                        className="w-full rounded-lg border border-white/[0.1] bg-[#0a0d14] px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#d4b47b]/70 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 4: SCREENS, QR & REMOTE ================= */}
            {activeTab === "screens" && (
              <div data-testid="projector-setup-guide-panel" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                      {isMl ? "3-സ്ക്രീൻ ഔട്ട്പുട്ട് & ഫോൺ റിമോട്ട്" : "Multi-Display Outputs & Remote"}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {isMl
                        ? "ഓരോ സ്ക്രീനും തത്സമയം ഒരേ റൂമിലേക്ക് സിങ്ക് ചെയ്യുന്നു."
                        : `All screens sync live in real time over Room ${roomId}.`}
                    </p>
                  </div>
                  <span
                    data-testid="projector-display-status-badge"
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                      displayStatus === "extended"
                        ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                        : displayStatus === "single-or-mirrored"
                          ? "border-amber-400/35 bg-amber-400/15 text-amber-200"
                          : "border-white/10 bg-[#121622] text-zinc-300"
                    }`}
                  >
                    {displayStatus === "extended"
                      ? isMl
                        ? "Extended Ready"
                        : "2nd Screen Extended"
                      : displayStatus === "single-or-mirrored"
                        ? isMl
                          ? "Single / Mirror"
                          : "Single / Mirrored"
                        : `Room ${roomId}`}
                  </span>
                </div>

                {onChangeShowOutputDock && (
                  <ToggleRow
                    label={
                      isMl
                        ? "ഔട്ട്പുട്ട് ക്വിക്ക്-സ്വിച്ച് ഡോക്ക് കാണിക്കുക"
                        : "Show Output Quick-Switch Dock"
                    }
                    hint={
                      isMl
                        ? "ലൈവ് പ്രിവ്യൂവിന് താഴെയുള്ള Hall, Stage, MD, OBS, Remote ബട്ടണുകൾ കാണിക്കുകയോ മറയ്ക്കുകയോ ചെയ്യുക."
                        : "Show Hall, Stage, MD, OBS, and Remote buttons below Live Output"
                    }
                    checked={showOutputDock}
                    onChange={onChangeShowOutputDock}
                    testId="settings-output-dock-toggle"
                  />
                )}

                {restrictedPreview && (
                  <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2.5 text-[11px] leading-snug text-amber-200/95">
                    {isMl
                      ? "AI Studio പ്രിവ്യൂവിൽ പുതിയ ടാബുകളും ഫോൺ QR ലിങ്കുകളും 403 തടയാറുണ്ട്. താഴെയുള്ള സ്ക്രീനുകൾ ഇവിടെത്തന്നെ തുറക്കാം; 2-ാം സ്ക്രീനിനായി ആപ്പ് പബ്ലിഷ് (Publish) ചെയ്യുക."
                      : "AI Studio's private preview blocks separate browser tabs (403). Clicking any output card opens it directly inside this studio; Publish the app for multi-window Screen 2 & Phone QR pairing."}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={outputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        onOpenOutputView("projector", true);
                        onClose();
                      }
                    }}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111521] p-3 hover:border-[#d4b47b]/60 transition-colors"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4b47b]/30 bg-[#d4b47b]/12 text-[#d4b47b]">
                      <Monitor className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#f5f2eb] truncate">1. Audience Screen</p>
                      <p className="text-[11px] text-zinc-400 truncate">Main Hall Projector (Screen 2)</p>
                    </div>
                  </a>

                  <a
                    href={stageOutputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="header-stage-view-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        onOpenOutputView("stage", false);
                        onClose();
                      }
                    }}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111521] p-3 hover:border-emerald-400/60 transition-colors"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/12 text-emerald-400">
                      <Tv className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#f5f2eb] truncate">2. Stage Monitor</p>
                      <p className="text-[11px] text-zinc-400 truncate">Current + Up Next + Timers</p>
                    </div>
                  </a>

                  <a
                    href={broadcastOutputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="open-broadcast-stream-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        onOpenOutputView("broadcast", false);
                        onClose();
                      }
                    }}
                    className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111521] p-3 hover:border-sky-400/60 transition-colors"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/12 text-sky-400">
                      <Radio className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#f5f2eb] truncate">3. Broadcast OBS</p>
                      <p className="text-[11px] text-zinc-400 truncate">Lower-3rd / Chroma / Alpha</p>
                    </div>
                  </a>

                  <a
                    href={remoteControlPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="open-phone-remote-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        onOpenOutputView("remote", false);
                        onClose();
                      }
                    }}
                    className="flex items-center gap-3 rounded-xl border border-[#d4b47b]/35 bg-[#d4b47b]/[0.08] p-3 hover:border-[#d4b47b] transition-colors"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#d4b47b]/40 bg-[#d4b47b]/20 text-[#f0d8a8]">
                      <Smartphone className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#f5f2eb] truncate">4. Phone Remote</p>
                      <p className="text-[11px] text-zinc-300 truncate">Stage Mobile Controller</p>
                    </div>
                  </a>

                  <a
                    href={mdOutputPath}
                    target={restrictedPreview ? undefined : "_blank"}
                    rel={restrictedPreview ? undefined : "noopener noreferrer"}
                    data-testid="open-md-output-link"
                    onClick={(e) => {
                      if (restrictedPreview) {
                        e.preventDefault();
                        onOpenOutputView("md", false);
                        onClose();
                      }
                    }}
                    className="sm:col-span-2 flex items-center gap-3 rounded-xl border border-amber-400/35 bg-amber-500/[0.08] p-3 hover:border-amber-400 transition-colors"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-400/20 text-[#f3cb74]">
                      <Music2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#f5f2eb] truncate">5. Music Director (?view=md)</p>
                      <p className="text-[11px] text-zinc-300 truncate">Live Chords, Key Transpose, Capo, BPM Tap &amp; Run Sheet</p>
                    </div>
                  </a>
                </div>

                {/* Remote Control Security Lock */}
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#111521] px-3.5 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {projectorState.remoteControlEnabled !== false ? (
                      <Unlock className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <Lock className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#f5f2eb] truncate">
                        {isMl ? "ഫോൺ റിമോട്ട് അനുവദിക്കുക" : "Allow Phone Remote Control"}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {projectorState.remoteControlEnabled !== false
                          ? "Paired phones can advance slides live"
                          : "Locked — view-only on paired phones"}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="toggle-remote-lock-btn"
                    onClick={() =>
                      updateState((p) => ({
                        ...p,
                        remoteControlEnabled: p.remoteControlEnabled === false,
                      }))
                    }
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors shrink-0 ${
                      projectorState.remoteControlEnabled !== false
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                        : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    }`}
                  >
                    {projectorState.remoteControlEnabled !== false ? "Unlocked" : "Locked"}
                  </button>
                </div>

                {/* QR Code & Direct URL Copy */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-white/[0.08] bg-[#111521] p-3.5">
                  {qrCodeDataUrl ? (
                    <img
                      src={qrCodeDataUrl}
                      alt={`QR Code for room ${roomId}`}
                      className="h-24 w-24 rounded-lg bg-white p-1.5 shrink-0"
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-lg bg-white/[0.05] flex items-center justify-center shrink-0">
                      <QrCode className="h-8 w-8 text-zinc-500" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap gap-1 rounded-lg border border-white/[0.1] bg-[#0a0d14] p-0.5 text-[11px]">
                      {(
                        [
                          { id: "remote", label: "Phone Remote QR" },
                          { id: "output", label: "Hall Screen QR" },
                          { id: "stage", label: "Stage QR" },
                          { id: "md", label: "Music Director QR" },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          data-testid={`qr-target-${t.id}`}
                          onClick={() => onSetupQrTargetChange(t.id)}
                          className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer ${
                            setupQrTarget === t.id ? "bg-[#d4b47b] text-[#14100b]" : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-zinc-400">
                      {setupQrTarget === "remote"
                        ? "Scan on any smartphone to control slides from the stage:"
                        : setupQrTarget === "stage"
                          ? "Scan on stage iPad or monitor to open Stage Confidence view:"
                          : setupQrTarget === "md"
                            ? "Scan on musician iPad for chords, transposed keys & BPM:"
                            : "Scan on a 2nd projector laptop or tablet:"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-sm font-bold tracking-[0.2em] text-[#d4b47b] pr-2">
                        {roomId}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onCopyOutputUrl(
                            setupQrTarget === "remote"
                              ? remoteControlPath
                              : setupQrTarget === "stage"
                                ? stageOutputPath
                                : setupQrTarget === "md"
                                  ? mdOutputPath
                                  : outputPath
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:border-[#d4b47b]/50 cursor-pointer"
                      >
                        {copiedLink ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedLink
                            ? isMl
                              ? "പകർത്തി!"
                              : "Copied!"
                            : setupQrTarget === "remote"
                              ? "Copy Remote Link"
                              : "Copy Output URL"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= TAB 5: BOOTH, PRESETS & KEYS ================= */}
            {activeTab === "booth" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Readiness Ring Button */}
                  <button
                    type="button"
                    data-testid="projector-readiness-btn"
                    onClick={() => {
                      onClose();
                      onOpenReadiness();
                    }}
                    className={`flex items-center gap-3.5 rounded-xl border p-3.5 text-left cursor-pointer transition-colors ${
                      readinessReport.score >= 90
                        ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/18"
                        : "border-[#d4b47b]/35 bg-[#d4b47b]/10 text-[#f3dfb6] hover:bg-[#d4b47b]/18"
                    }`}
                  >
                    <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
                        <circle
                          cx="26"
                          cy="26"
                          r="22"
                          fill="none"
                          stroke="currentColor"
                          strokeOpacity="0.18"
                          strokeWidth="4"
                        />
                        <circle
                          cx="26"
                          cy="26"
                          r="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeDasharray={readinessCircumference}
                          strokeDashoffset={readinessOffset}
                        />
                      </svg>
                      <span className="absolute font-mono-tabular text-[11px] font-bold">
                        {readinessReport.score}%
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{isMl ? "സർവീസ് പരിശോധന" : "Pre-Service Readiness Check"}</span>
                      </p>
                      <p className="text-[11px] opacity-80 mt-0.5">
                        {isMl
                          ? "സ്ലൈഡുകളും സിങ്കും പരിശോധിക്കുക"
                          : "Inspect slide length, contrast & output status"}
                      </p>
                    </div>
                  </button>

                  {/* F9 Emergency Troubleshooter */}
                  <button
                    type="button"
                    data-testid="projector-emergency-btn"
                    onClick={() => {
                      onClose();
                      onOpenEmergency();
                    }}
                    className="flex items-center gap-3.5 rounded-xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-left text-rose-200 hover:bg-rose-500/18 cursor-pointer transition-colors"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-500/15">
                      <LifeBuoy className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold">
                        {isMl ? "അടിയന്തര സഹായം (F9)" : "Live Booth Troubleshooter (F9)"}
                      </p>
                      <p className="text-[11px] opacity-80 mt-0.5">
                        {isMl
                          ? "സ്ക്രീൻ പ്രശ്നങ്ങൾ ഒറ്റ ക്ലിക്കിൽ പരിഹരിക്കുക"
                          : "1-click diagnostics for blank screen or readability"}
                      </p>
                    </div>
                  </button>
                </div>

                {/* Export / Import Settings Backup */}
                <section className="rounded-xl border border-white/[0.08] bg-[#111521] p-3.5 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Settings className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                      {isMl ? "സെറ്റിംഗ്സ് ബാക്കപ്പ് & പുനഃസ്ഥാപനം" : "Console Settings Backup & Reset"}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="projector-export-settings-btn"
                      onClick={handleExportJson}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0a0d14] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-[#d4b47b]/60 cursor-pointer transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                      <span>{isMl ? "എക്സ്പോർട്ട് (.json)" : "Export Settings (.json)"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => importFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0a0d14] px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-sky-400/60 cursor-pointer transition-colors"
                    >
                      <Upload className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                      <span>{isMl ? "ഇംപോർട്ട് (.json)" : "Import Settings (.json)"}</span>
                    </button>
                    <input
                      ref={importFileRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFileChange}
                      className="hidden"
                    />

                    <button
                      type="button"
                      data-testid="projector-reset-defaults-btn"
                      onClick={handleResetDefaults}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer transition-colors ml-auto"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isMl ? "ഡിഫോൾട്ടാക്കുക" : "Reset Display Defaults"}</span>
                    </button>
                  </div>
                </section>

                {/* Song Usage Log & CSV Export */}
                <section
                  data-testid="projector-song-usage-section"
                  className="rounded-xl border border-white/[0.08] bg-[#111521] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Music2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                        {isMl ? "പാട്ട് ഉപയോഗ റിപ്പോർട്ട് (CCLI CSV)" : `Worship Song Usage Report (${usageEntries.length})`}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="export-song-usage-csv-btn"
                        onClick={handleExportUsageCsv}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        <span>Export CSV</span>
                      </button>
                      {usageEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearUsageLog}
                          className="text-[11px] text-zinc-400 hover:text-rose-300 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    Automatically records every worship song projected in live service for weekly CCLI / archive reporting.
                  </p>
                </section>

                {/* Operator Keyboard Shortcuts Grid */}
                <section className="rounded-xl border border-white/[0.08] bg-[#111521] p-3.5 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Keyboard className="h-3.5 w-3.5 text-[#d4b47b]" aria-hidden="true" />
                    <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d4b47b]">
                      {isMl ? "ഓപ്പറേറ്റർ കീകൾ" : "Operator Keyboard Shortcuts"}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                    {[
                      ["Space / →", isMl ? "അടുത്ത സ്ലൈഡ്" : "Next Slide"],
                      ["←", isMl ? "മുമ്പത്തെ സ്ലൈഡ്" : "Previous Slide"],
                      ["R / V", isMl ? "പല്ലവി / വാക്യം" : "Jump Chorus / Verse"],
                      ["T", isMl ? "ടാപ്പ് ടെമ്പോ (BPM)" : "Tap Beat Tempo (BPM)"],
                      ["1 – 9", isMl ? "നേരിട്ട് സ്ലൈഡിലേക്ക്" : "Jump to Slide #"],
                      ["Ctrl+Z", isMl ? "പഴയപടിയാക്കുക" : "Undo Clear / Change"],
                      ["/", isMl ? "ഗാനം / ബൈബിൾ തിരയുക" : "Quick Find"],
                      ["B / C / L", isMl ? "കറുപ്പ് / മായ്ക്കുക / ലോഗോ" : "Black / Clear / Logo"],
                      ["F / F9 / ?", isMl ? "ഫുൾസ്ക്രീൻ / സഹായം" : "Fullscreen / F9 / Keys"],
                    ].map(([k, desc]) => (
                      <div
                        key={k}
                        className="flex items-center justify-between gap-2 border-b border-white/[0.05] pb-1.5 text-zinc-300"
                      >
                        <span>{desc}</span>
                        <kbd className="rounded-md border border-white/[0.12] bg-[#090c14] px-2 py-0.5 font-mono-tabular text-[11px] font-semibold text-[#e5c990]">
                          {k}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Studio Footer Bar */}
        <footer className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#0f131f] px-4 py-2.5 sm:px-5 text-xs">
          <p className="text-[11px] text-zinc-400 font-mono-tabular truncate">
            {projectorState.fontFamily.toUpperCase()} · {projectorState.textAlign.toUpperCase()} ·{" "}
            {projectorState.layoutPosition.toUpperCase()} · Dim {projectorState.backdropDim ?? 66}%
          </p>
          <div className="flex items-center gap-2 shrink-0 ml-auto">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-300 hover:bg-white/[0.06] cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{isMl ? "റീസെറ്റ്" : "Reset"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#d4b47b] px-4 py-1.5 text-xs font-bold text-[#09090b] hover:bg-[#e5c693] cursor-pointer transition-colors"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isMl ? "പൂർത്തിയായി" : "Done"}</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
