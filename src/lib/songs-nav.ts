import type { Locale, NavTab } from "../types/bible";

export type SongsNavSection =
  | "all"
  | "malayalam"
  | "sunday-school"
  | "english"
  | "saved"
  | "setlist";

export type SongsCategoryFilter = "all" | "malayalam" | "sunday-school" | "english";

export interface SongsNavFilterState {
  activeCategory: SongsCategoryFilter;
  savedOnly: boolean;
  showSetlistPanel: boolean;
}

export interface SongsNavCounts {
  savedCount: number;
  setlistCount: number;
}

export interface SongsDesktopNavItem {
  id: SongsNavSection | "home" | "search";
  label: string;
}

export const BIBLE_DESKTOP_TABS: NavTab[] = [
  "home",
  "bible",
  "study",
  "explore",
  "atlas",
  "measurements",
  "sanctuary3d",
  "library",
];

export const BIBLE_MOBILE_SECONDARY_TABS: NavTab[] = [
  "atlas",
  "measurements",
  "sanctuary3d",
  "library",
];

export type SongsHeaderActiveTab =
  | "home"
  | "all"
  | "search"
  | "malayalam"
  | "sunday-school"
  | "english"
  | "saved"
  | "setlist";

export function getHeaderPillarMode(activeTab: NavTab): "bible" | "songs" {
  return activeTab === "songs" ? "songs" : "bible";
}

export function resolveSongsHeaderActiveTab(params: {
  searchModalOpen: boolean;
  openedBySearch: boolean;
  savedOnly: boolean;
  activeCategory: SongsCategoryFilter;
  showSetlistPanel?: boolean;
}): SongsHeaderActiveTab {
  if (!params.searchModalOpen) {
    return params.showSetlistPanel ? "setlist" : "home";
  }
  if (params.openedBySearch) {
    return "search";
  }
  if (params.savedOnly) {
    return "saved";
  }
  return params.activeCategory;
}

export function deriveSongsNavUpdate(
  section: SongsNavSection,
  prevCategory: SongsCategoryFilter = "all"
): SongsNavFilterState {
  switch (section) {
    case "all":
      return {
        activeCategory: "all",
        savedOnly: false,
        showSetlistPanel: false,
      };
    case "malayalam":
    case "sunday-school":
    case "english":
      return {
        activeCategory: section,
        savedOnly: false,
        showSetlistPanel: false,
      };
    case "saved":
      return {
        activeCategory: prevCategory,
        savedOnly: true,
        showSetlistPanel: false,
      };
    case "setlist":
      return {
        activeCategory: prevCategory,
        savedOnly: false,
        showSetlistPanel: true,
      };
  }
}

export interface SongsCollectionTab {
  id: SongsCategoryFilter;
  label: string;
  subtitle: string;
  count: number;
}

export function getSongsCollectionTabs(
  locale: Locale,
  totalArchiveCount: number,
  categories: Array<{ id: string; labelEn: string; labelMl: string; count: number }>
): SongsCollectionTab[] {
  const isMl = locale === "ml";
  const countMap = new Map(categories.map((c) => [c.id, c]));
  const mlCat = countMap.get("malayalam");
  const ssCat = countMap.get("sunday-school");
  const enCat = countMap.get("english");

  return [
    {
      id: "all",
      label: isMl ? "എല്ലാം" : "All Songs",
      subtitle: isMl ? "സമ്പൂർണ്ണ ശേഖരം" : "Complete Archive",
      count: totalArchiveCount,
    },
    {
      id: "malayalam",
      label: isMl ? (mlCat?.labelMl || "മലയാളം") : (mlCat?.labelEn || "Malayalam"),
      subtitle: isMl ? "ക്രിസ്തീയ ഗീതങ്ങൾ" : "Malayalam Worship",
      count: mlCat?.count ?? 0,
    },
    {
      id: "sunday-school",
      label: isMl ? (ssCat?.labelMl || "സൺഡേ സ്കൂൾ") : (ssCat?.labelEn || "Sunday School"),
      subtitle: isMl ? "ബാലഗീതങ്ങൾ" : "Children's Choruses",
      count: ssCat?.count ?? 0,
    },
    {
      id: "english",
      label: isMl ? (enCat?.labelMl || "ഇംഗ്ലീഷ്") : (enCat?.labelEn || "English"),
      subtitle: isMl ? "ഇംഗ്ലീഷ് ഗാനങ്ങൾ" : "Classic Hymns",
      count: enCat?.count ?? 0,
    },
  ];
}

export function getSongsDesktopNavItems(
  locale: Locale,
  counts: SongsNavCounts
): SongsDesktopNavItem[] {
  const isMl = locale === "ml";
  const savedLabel = isMl
    ? counts.savedCount > 0
      ? `സൂക്ഷിച്ചവ (${counts.savedCount})`
      : "സൂക്ഷിച്ചവ"
    : counts.savedCount > 0
      ? `Saved (${counts.savedCount})`
      : "Saved";

  return [
    { id: "home", label: isMl ? "ഹോം" : "HOME" },
    { id: "all", label: isMl ? "എല്ലാം" : "All" },
    { id: "search", label: isMl ? "തിരയുക" : "Search" },
    { id: "malayalam", label: isMl ? "മലയാളം" : "Malayalam" },
    { id: "saved", label: savedLabel },
  ];
}
