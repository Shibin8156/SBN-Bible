import { AlertTriangle, Palette, RotateCcw } from "lucide-react";
import type { Locale, ThemeMode } from "../../types/bible";
import {
  READER_BG_SWATCHES,
  READER_COLOR_PRESETS,
  READER_TEXT_SWATCHES,
  applyCustomBackgroundColor,
  applyCustomFontColor,
  isLowContrastPair,
  resolveReaderColors,
  type ReaderAppearancePreference,
  type ReaderPresetId,
} from "../../lib/reader-appearance";

interface Props {
  locale: Locale;
  deviceTheme: ThemeMode;
  value: ReaderAppearancePreference;
  onChange: (next: ReaderAppearancePreference) => void;
  compact?: boolean;
}

export function ReaderColorControls({
  locale,
  deviceTheme,
  value,
  onChange,
  compact = false,
}: Props) {
  const resolved = resolveReaderColors(value, deviceTheme);
  const lowContrast = isLowContrastPair(resolved.backgroundColor, resolved.textColor);
  const isCustomOrNonAuto = value.presetId !== "auto";

  function handleSelectPreset(presetId: Exclude<ReaderPresetId, "custom">) {
    if (presetId === "auto") {
      onChange({
        presetId: "auto",
        customBgColor: deviceTheme === "dark" ? "#000000" : "#ffffff",
        customTextColor: deviceTheme === "dark" ? "#ffffff" : "#000000",
      });
      return;
    }
    const preset = READER_COLOR_PRESETS.find((p) => p.id === presetId);
    onChange({
      presetId,
      customBgColor: preset?.previewBg ?? "#ffffff",
      customTextColor: preset?.previewText ?? "#000000",
    });
  }

  return (
    <div
      data-testid={compact ? "reader-color-controls-inline" : "reader-color-controls"}
      className={compact ? "space-y-2.5" : "space-y-3"}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5 text-[#5948ca] dark:text-[#b7b0ff]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#19223c] dark:text-[#eef2ff]">
            {locale === "ml" ? "പശ്ചാത്തലവും അക്ഷര നിറവും" : "Background & Font Color"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {lowContrast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              {locale === "ml" ? "കുറഞ്ഞ ദൃശ്യത" : "Low contrast"}
            </span>
          )}
          {isCustomOrNonAuto && (
            <button
              type="button"
              data-testid="reader-color-reset-btn"
              onClick={() => handleSelectPreset("auto")}
              className="inline-flex items-center gap-1 rounded-full border border-black/15 dark:border-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 hover:border-[#5948ca] dark:hover:border-[#b7b0ff] cursor-pointer transition-colors"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{locale === "ml" ? "ഓട്ടോയിലേക്ക് മാറ്റുക" : "Reset to Auto"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Curated Presets Row */}
      <div className="flex flex-wrap items-center gap-2">
        {READER_COLOR_PRESETS.map((preset) => {
          const active = value.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              data-testid={`reader-color-preset-${preset.id}`}
              aria-pressed={active}
              onClick={() => handleSelectPreset(preset.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                active
                  ? "border-[#5948ca] ring-2 ring-[#5948ca]/30 dark:border-[#b7b0ff] dark:ring-[#b7b0ff]/30 bg-black/5 dark:bg-white/10 text-black dark:text-white"
                  : "border-black/14 dark:border-white/15 bg-transparent text-neutral-700 dark:text-neutral-200 hover:border-[#5948ca]/70"
              }`}
            >
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/20 dark:border-white/25 text-[10px] font-bold shadow-xs"
                style={
                  preset.splitBg
                    ? {
                        background: `linear-gradient(135deg, ${preset.previewBg} 50%, ${preset.splitBg} 50%)`,
                        color: deviceTheme === "dark" ? "#ffffff" : "#000000",
                      }
                    : {
                        backgroundColor: preset.previewBg,
                        color: preset.previewText,
                      }
                }
              >
                {preset.splitBg ? "" : "Aa"}
              </span>
              <span>{locale === "ml" ? preset.labelMl : preset.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Separate Background & Font Color Pickers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
        {/* Background Color Controls */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-black/10 dark:border-white/12 bg-black/[0.025] dark:bg-white/[0.04] px-3 py-2">
          <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 mr-1">
            {locale === "ml" ? "പശ്ചാത്തലം:" : "Background:"}
          </span>
          {READER_BG_SWATCHES.map((swatch) => {
            const active = resolved.backgroundColor === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                data-testid={`reader-bg-swatch-${swatch.hex.slice(1)}`}
                aria-label={`${locale === "ml" ? "പശ്ചാത്തല നിറം" : "Background color"}: ${locale === "ml" ? swatch.labelMl : swatch.labelEn}`}
                title={locale === "ml" ? swatch.labelMl : swatch.labelEn}
                onClick={() => onChange(applyCustomBackgroundColor(value, swatch.hex, deviceTheme))}
                className={`h-6 w-6 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                  active
                    ? "ring-2 ring-[#5948ca] dark:ring-[#b7b0ff] ring-offset-1 border-black/30 dark:border-white/40"
                    : "border-black/20 dark:border-white/25"
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
          <label
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-black px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer hover:border-[#5948ca]"
            title={locale === "ml" ? "ഇഷ്ടമുള്ള പശ്ചാത്തല നിറം" : "Pick custom background color"}
          >
            <input
              type="color"
              data-testid="reader-bg-custom-input"
              aria-label={locale === "ml" ? "ഇഷ്ടമുള്ള പശ്ചാത്തല നിറം" : "Custom background color"}
              value={resolved.backgroundColor}
              onChange={(e) =>
                onChange(applyCustomBackgroundColor(value, e.target.value, deviceTheme))
              }
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            <span>{locale === "ml" ? "മറ്റുള്ളവ" : "Custom"}</span>
          </label>
        </div>

        {/* Font Color Controls */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-black/10 dark:border-white/12 bg-black/[0.025] dark:bg-white/[0.04] px-3 py-2">
          <span className="text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 mr-1">
            {locale === "ml" ? "അക്ഷര നിറം:" : "Font Color:"}
          </span>
          {READER_TEXT_SWATCHES.map((swatch) => {
            const active = resolved.textColor === swatch.hex;
            return (
              <button
                key={swatch.hex}
                type="button"
                data-testid={`reader-text-swatch-${swatch.hex.slice(1)}`}
                aria-label={`${locale === "ml" ? "അക്ഷര നിറം" : "Font color"}: ${locale === "ml" ? swatch.labelMl : swatch.labelEn}`}
                title={locale === "ml" ? swatch.labelMl : swatch.labelEn}
                onClick={() => onChange(applyCustomFontColor(value, swatch.hex, deviceTheme))}
                className={`h-6 w-6 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                  active
                    ? "ring-2 ring-[#5948ca] dark:ring-[#b7b0ff] ring-offset-1 border-black/30 dark:border-white/40"
                    : "border-black/20 dark:border-white/25"
                }`}
                style={{ backgroundColor: swatch.hex }}
              />
            );
          })}
          <label
            className="ml-auto inline-flex items-center gap-1 rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-black px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 cursor-pointer hover:border-[#5948ca]"
            title={locale === "ml" ? "ഇഷ്ടമുള്ള അക്ഷര നിറം" : "Pick custom font color"}
          >
            <input
              type="color"
              data-testid="reader-text-custom-input"
              aria-label={locale === "ml" ? "ഇഷ്ടമുള്ള അക്ഷര നിറം" : "Custom font color"}
              value={resolved.textColor}
              onChange={(e) =>
                onChange(applyCustomFontColor(value, e.target.value, deviceTheme))
              }
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            <span>{locale === "ml" ? "മറ്റുള്ളവ" : "Custom"}</span>
          </label>
        </div>
      </div>
    </div>
  );
}
