import { ArrowLeftRight, Check } from "lucide-react";
import type { Locale } from "../../types/bible";
import {
  PROJECTOR_ENGLISH_VERSIONS,
  PROJECTOR_MALAYALAM_VERSIONS,
  PROJECTOR_VERSION_PRESETS,
  getProjectorVersionShortName,
  matchesVersionPreset,
  normalizeProjectorVersionPair,
  swapProjectorVersionPair,
} from "../../lib/projector-bible-versions";

interface ProjectorBibleVersionControlsProps {
  locale: Locale;
  primaryVersionId: string;
  secondaryVersionId: string | null;
  autoSyncLive?: boolean;
  onChangePair: (primaryId: string, secondaryId: string | null) => void;
  onToggleAutoSync?: (next: boolean) => void;
  compact?: boolean;
}

export function ProjectorBibleVersionControls({
  locale,
  primaryVersionId,
  secondaryVersionId,
  autoSyncLive,
  onChangePair,
  onToggleAutoSync,
  compact = false,
}: ProjectorBibleVersionControlsProps) {
  const isMl = locale === "ml";
  const pair = normalizeProjectorVersionPair(primaryVersionId, secondaryVersionId);

  function handlePrimaryChange(nextPrimary: string) {
    const normalized = normalizeProjectorVersionPair(nextPrimary, pair.secondaryVersionId);
    onChangePair(normalized.primaryVersionId, normalized.secondaryVersionId);
  }

  function handleSecondaryChange(nextSecondary: string) {
    const val = nextSecondary === "none" ? null : nextSecondary;
    const normalized = normalizeProjectorVersionPair(pair.primaryVersionId, val);
    onChangePair(normalized.primaryVersionId, normalized.secondaryVersionId);
  }

  function handleSwap() {
    const swapped = swapProjectorVersionPair(pair.primaryVersionId, pair.secondaryVersionId);
    onChangePair(swapped.primaryVersionId, swapped.secondaryVersionId);
  }

  return (
    <div
      data-testid={compact ? "quick-bible-version-controls" : "bible-nav-version-panel"}
      className="space-y-2.5"
    >
      {/* 1-Click Favorite Version Presets */}
      <div className="space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
          {isMl ? "വേഗത്തിലുള്ള വിവർത്തനങ്ങൾ" : "Quick Presets"}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {PROJECTOR_VERSION_PRESETS.map((preset) => {
            const active = matchesVersionPreset(
              preset,
              pair.primaryVersionId,
              pair.secondaryVersionId
            );
            return (
              <button
                key={preset.id}
                type="button"
                data-testid={`bible-version-preset-${preset.id}`}
                onClick={() => onChangePair(preset.primaryVersionId, preset.secondaryVersionId)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? "border-[#d4b47b] bg-[#d4b47b] text-[#09090b]"
                    : "border-white/[0.1] bg-[#0a0a0d] text-zinc-300 hover:border-[#d4b47b]/50 hover:text-white"
                }`}
              >
                {active && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>{isMl ? preset.labelMl : preset.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary + Optional Parallel Secondary Selectors + Swap */}
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
        <label className="block space-y-1 min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            {isMl ? "പ്രധാന വിവർത്തനം" : "Primary Version"}
          </span>
          <select
            data-testid={compact ? "quick-bible-primary-version" : "bible-nav-primary-version"}
            aria-label={isMl ? "പ്രധാന ബൈബിൾ വിവർത്തനം" : "Primary Bible version"}
            value={pair.primaryVersionId}
            onChange={(e) => handlePrimaryChange(e.target.value)}
            className="w-full rounded-lg border border-white/[0.12] bg-[#0a0a0d] px-2.5 py-1.5 text-xs font-semibold text-[#f5f2eb] focus:border-[#d4b47b]/70 focus:outline-none cursor-pointer"
          >
            <optgroup label="Malayalam" className="bg-[#141418] text-[#d4b47b]">
              {PROJECTOR_MALAYALAM_VERSIONS.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#141418] text-zinc-100">
                  {getProjectorVersionShortName(v.id)}
                </option>
              ))}
            </optgroup>
            <optgroup label="English" className="bg-[#141418] text-[#d4b47b]">
              {PROJECTOR_ENGLISH_VERSIONS.map((v) => (
                <option key={v.id} value={v.id} className="bg-[#141418] text-zinc-100">
                  {getProjectorVersionShortName(v.id)}
                </option>
              ))}
            </optgroup>
          </select>
        </label>

        <button
          type="button"
          data-testid={compact ? "quick-bible-swap-versions-btn" : "bible-nav-swap-versions-btn"}
          disabled={!pair.secondaryVersionId}
          onClick={handleSwap}
          title={isMl ? "വിവർത്തനങ്ങൾ പരസ്പരം മാറ്റുക" : "Swap primary and parallel versions"}
          aria-label={isMl ? "വിവർത്തനങ്ങൾ പരസ്പരം മാറ്റുക" : "Swap primary and parallel versions"}
          className="inline-flex h-[32px] w-full sm:w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#0a0a0d] text-zinc-300 hover:border-[#d4b47b]/60 hover:text-[#d4b47b] disabled:opacity-30 cursor-pointer transition-colors"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <label className="block space-y-1 min-w-0">
          <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            {isMl ? "രണ്ടാം വിവർത്തനം (Parallel)" : "Parallel (2nd Version)"}
          </span>
          <select
            data-testid={compact ? "quick-bible-secondary-version" : "bible-nav-secondary-version"}
            aria-label={isMl ? "രണ്ടാം ബൈബിൾ വിവർത്തനം" : "Secondary parallel Bible version"}
            value={pair.secondaryVersionId || "none"}
            onChange={(e) => handleSecondaryChange(e.target.value)}
            className="w-full rounded-lg border border-white/[0.12] bg-[#0a0a0d] px-2.5 py-1.5 text-xs font-medium text-zinc-200 focus:border-[#d4b47b]/70 focus:outline-none cursor-pointer"
          >
            <option value="none" className="bg-[#141418] text-zinc-400">
              {isMl ? "ഒറ്റ വിവർത്തനം മാത്രം" : "None (Single Version)"}
            </option>
            <optgroup label="Malayalam" className="bg-[#141418] text-[#d4b47b]">
              {PROJECTOR_MALAYALAM_VERSIONS.filter((v) => v.id !== pair.primaryVersionId).map((v) => (
                <option key={v.id} value={v.id} className="bg-[#141418] text-zinc-100">
                  {getProjectorVersionShortName(v.id)}
                </option>
              ))}
            </optgroup>
            <optgroup label="English" className="bg-[#141418] text-[#d4b47b]">
              {PROJECTOR_ENGLISH_VERSIONS.filter((v) => v.id !== pair.primaryVersionId).map((v) => (
                <option key={v.id} value={v.id} className="bg-[#141418] text-zinc-100">
                  {getProjectorVersionShortName(v.id)}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      </div>

      {/* Auto-sync toggle when provided */}
      {typeof autoSyncLive === "boolean" && onToggleAutoSync && (
        <label className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#0a0a0d] px-3 py-2 text-[11px] font-medium text-zinc-200 cursor-pointer hover:border-white/[0.16]">
          <span>
            {isMl
              ? "വിവർത്തനം മാറ്റുമ്പോൾ ലൈവ് സ്ക്രീനും തൽക്ഷണം മാറ്റുക"
              : "Auto-update live screen when switching version"}
          </span>
          <input
            type="checkbox"
            data-testid="bible-nav-autosync-toggle"
            checked={autoSyncLive}
            onChange={(e) => onToggleAutoSync(e.target.checked)}
            className="accent-[#d4b47b] rounded cursor-pointer"
          />
        </label>
      )}
    </div>
  );
}
