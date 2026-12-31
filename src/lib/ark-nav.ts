import type { NavTab } from "../types/bible";

export type ArkMode = "ark" | "bible" | "songs" | "live";

export interface ArkModeItem {
  id: Exclude<ArkMode, "ark">;
  role: "primary" | "studio";
  labelEn: string;
  labelMl: string;
  shortLabelEn: string;
  shortLabelMl: string;
  descriptionEn: string;
  descriptionMl: string;
}

export const ARK_HOME_ITEM = {
  id: "ark" as const,
  labelEn: "SBN Ark",
  labelMl: "SBN ആർക്ക്",
  descriptionEn: "Scripture, Worship & Live Projection",
  descriptionMl: "വചനം, ആരാധന, ലൈവ് പ്രൊജക്ഷൻ",
};

export const ARK_MODE_ITEMS: ArkModeItem[] = [
  {
    id: "bible",
    role: "primary",
    labelEn: "SBN Bible",
    labelMl: "SBN ബൈബിൾ",
    shortLabelEn: "Bible",
    shortLabelMl: "ബൈബിൾ",
    descriptionEn: "66 Books, Bilingual Reader & Daily Scripture",
    descriptionMl: "66 പുസ്തകങ്ങൾ, സമാന്തര വായനയും ദിനവചനവും",
  },
  {
    id: "songs",
    role: "primary",
    labelEn: "SBN Songs",
    labelMl: "SBN ഗാനങ്ങൾ",
    shortLabelEn: "Songs",
    shortLabelMl: "ഗാനങ്ങൾ",
    descriptionEn: "4,936 Malayalam, Sunday School & English Lyrics",
    descriptionMl: "4,936 മലയാളം, സൺഡേ സ്കൂൾ, ഇംഗ്ലീഷ് ഗാനങ്ങൾ",
  },
  {
    id: "live",
    role: "studio",
    labelEn: "SBN Live",
    labelMl: "SBN ലൈവ്",
    shortLabelEn: "Live",
    shortLabelMl: "ലൈവ്",
    descriptionEn: "Stage, Audience, OBS & Phone Remote Projection",
    descriptionMl: "സ്റ്റേജ്, പ്രേക്ഷകർ, OBS, ഫോൺ റിമോട്ട് പ്രൊജക്ഷൻ",
  },
];

export const ARK_PRIMARY_DOCK_ITEMS = ARK_MODE_ITEMS.filter(
  (item) => item.role === "primary"
);

export const ARK_LIVE_DOCK_ITEM = ARK_MODE_ITEMS.find(
  (item) => item.id === "live"
)!;

export function resolveActiveArkMode(
  activeTab: NavTab,
  homeArkMode: ArkMode
): ArkMode {
  if (activeTab === "songs") return "songs";
  if (activeTab === "home") return homeArkMode;
  return "bible";
}
