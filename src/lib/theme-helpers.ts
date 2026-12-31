import type { NavTab, ThemeMode } from "../types/bible";

export type ThemePreference = "system" | ThemeMode;

export const THEME_STORAGE_KEY = "sbn_theme_preference_v1";

export function parseThemePreference(raw: string | null | undefined): ThemePreference {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

export function resolveEffectiveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean
): ThemeMode {
  if (preference === "light" || preference === "dark") {
    return preference;
  }
  return systemPrefersDark ? "dark" : "light";
}

/**
 * Computes the next persisted ThemePreference when the user clicks the theme toggle.
 * If the toggled theme matches the device's OS preference, return `"system"` so
 * automatic OS tracking resumes cleanly without trapping the user in a stale override.
 */
export function getToggledThemePreference(
  currentEffective: ThemeMode,
  systemPrefersDark: boolean
): ThemePreference {
  const nextEffective: ThemeMode = currentEffective === "dark" ? "light" : "dark";
  const systemEffective: ThemeMode = systemPrefersDark ? "dark" : "light";
  return nextEffective === systemEffective ? "system" : nextEffective;
}

export function getThemeColorHex(effectiveTheme: ThemeMode, activeTab: NavTab): string {
  if (activeTab === "bible") {
    return effectiveTheme === "dark" ? "#000000" : "#ffffff";
  }
  if (activeTab === "songs") {
    return effectiveTheme === "dark" ? "#09111e" : "#f2f6fc";
  }
  return effectiveTheme === "dark" ? "#060a14" : "#f4f7fc";
}
