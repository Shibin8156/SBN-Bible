import { useState } from "react";
import { ArrowLeftRight, BookmarkPlus, Check, X } from "lucide-react";
import type { Locale } from "../../types/bible";
import {
  PROJECTOR_ENGLISH_VERSIONS,
  PROJECTOR_MALAYALAM_VERSIONS,
  PROJECTOR_VERSION_PRESETS,
  deleteCustomBibleVersionSet,
  getProjectorVersionShortName,
  loadSavedBibleVersionSets,
  matchesVersionPreset,
  normalizeProjectorVersionPair,
  saveCustomBibleVersionSet,
  swapProjectorVersionPair,
  type SavedBibleVersionSet,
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
  const [savedSets, setSavedSets] = useState<SavedBibleVersionSet[]>(() =>
    loadSavedBibleVersionSets()
  );
  const [savingOpen, setSavingOpen] = useState(false);
  const [setNameDraft, setSetNameDraft] = useState("");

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

  function handleSaveCurrentSet(e: React.FormEvent) {
    e.preventDefault();
    const defaultLabel = `${getProjectorVersionShortName(pair.primaryVersionId)}${
      pair.secondaryVersionId ? ` + ${getProjectorVersionShortName(pair.secondaryVersionId)}` : ""
    }`;
    const next = saveCustomBibleVersionSet(
      setNameDraft.trim() || defaultLabel,
      pair.primaryVersionId,
      pair.secondaryVersionId
    );
    setSavedSets(next);
    setSetNameDraft("");
    setSavingOpen(false);
  }

  function handleDeleteSet(id: string) {
    setSavedSets(deleteCustomBibleVersionSet(id));
  }

  return (
    <div
      data-testid={compact ? "quick-bible-version-controls" : "bible-nav-version-panel"}
      className="space-y-2.5"
    >
      {/* 1-Click Favorite Version Presets */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
            {isMl ? "വേഗത്തിലുള്ള വിവർത്തനങ്ങൾ" : "Quick Presets"}
          </p>
          <button
            type="button"
            data-testid="bible-version-save-set-toggle"
            onClick={() => setSavingOpen((v) => !v)}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#d4b47b] hover:text-[#f0dec0] cursor-pointer"
          >
            <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
            <span>{isMl ? "സെറ്റ് സേവ്" : "Save Pair"}</span>
          </button>
        </div>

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

          {savedSets.map((custom) => {
            const active =
              custom.primaryVersionId === pair.primaryVersionId &&
              (custom.secondaryVersionId ?? null) === (pair.secondaryVersionId ?? null);
            return (
              <span
                key={custom.id}
                className={`inline-flex items-center rounded-md border text-[11px] font-semibold overflow-hidden ${
                  active
                    ? "border-sky-400 bg-sky-500/25 text-white"
                    : "border-sky-400/30 bg-sky-500/10 text-sky-200"
                }`}
              >
                <button
                  type="button"
                  data-testid={`bible-saved-set-${custom.id}`}
                  onClick={() =>
                    onChangePair(custom.primaryVersionId, custom.secondaryVersionId)
                  }
                  className="px-2 py-1 cursor-pointer hover:text-white"
                >
                  {custom.label}
                </button>
                <button
                  type="button"
                  aria-label={`Remove saved version set ${custom.label}`}
                  onClick={() => handleDeleteSet(custom.id)}
                  className="px-1.5 py-1 text-zinc-400 hover:text-rose-300 cursor-pointer border-l border-white/10"
                >
                  <X className="h-2.5 w-2.5" aria-hidden="true" />
                </button>
              </span>
            );
          })}
        </div>

        {savingOpen && (
          <form onSubmit={handleSaveCurrentSet} className="flex items-center gap-1.5 pt-1">
            <input
              type="text"
              data-testid="bible-version-save-set-input"
              value={setNameDraft}
              onChange={(e) => setSetNameDraft(e.target.value)}
              placeholder="Set name (e.g. Sunday Youth ESV+IRV)"
              maxLength={40}
              className="flex-1 rounded-md border border-white/15 bg-[#0a0a0d] px-2.5 py-1 text-[11px] text-white placeholder:text-zinc-500 focus:border-[#d4b47b] focus:outline-none"
            />
            <button
              type="submit"
              data-testid="bible-version-save-set-confirm"
              className="rounded-md bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#09090b] hover:bg-[#e5c997] cursor-pointer"
            >
              Save
            </button>
          </form>
        )}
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
