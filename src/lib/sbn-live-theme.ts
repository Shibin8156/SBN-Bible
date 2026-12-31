export type SbnLiveThemeMode = "light" | "dark";

export const SBN_LIVE_THEME_STORAGE_KEY = "sbn-live-theme-v1";
export const SBN_LIVE_THEME_CHANGE_EVENT = "sbn-live-theme-change";

export function parseSbnLiveTheme(raw: string | null | undefined): SbnLiveThemeMode | null {
  if (raw === "light" || raw === "dark") {
    return raw;
  }
  return null;
}

export function resolveInitialSbnLiveTheme(
  fallbackAppTheme?: SbnLiveThemeMode,
  storedRaw?: string | null
): SbnLiveThemeMode {
  const parsedStored = parseSbnLiveTheme(storedRaw);
  if (parsedStored) {
    return parsedStored;
  }
  if (fallbackAppTheme === "light" || fallbackAppTheme === "dark") {
    return fallbackAppTheme;
  }
  return "dark";
}

export function toggleSbnLiveTheme(current: SbnLiveThemeMode): SbnLiveThemeMode {
  return current === "light" ? "dark" : "light";
}

export function loadSbnLiveTheme(fallbackAppTheme?: SbnLiveThemeMode): SbnLiveThemeMode {
  if (typeof window === "undefined") {
    return resolveInitialSbnLiveTheme(fallbackAppTheme, null);
  }
  try {
    const raw = window.localStorage.getItem(SBN_LIVE_THEME_STORAGE_KEY);
    return resolveInitialSbnLiveTheme(fallbackAppTheme, raw);
  } catch {
    return resolveInitialSbnLiveTheme(fallbackAppTheme, null);
  }
}

export function saveSbnLiveTheme(mode: SbnLiveThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SBN_LIVE_THEME_STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent<SbnLiveThemeMode>(SBN_LIVE_THEME_CHANGE_EVENT, { detail: mode }));
  } catch {
    // Ignore restricted storage environments
  }
}
