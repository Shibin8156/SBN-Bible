import type { WorshipScheduleItem } from "./projector-sync.ts";

export type ServiceSectionColor = "amber" | "sky" | "emerald" | "violet" | "rose";

export interface ServiceSectionMeta {
  id: string;
  labelEn: string;
  labelMl: string;
  plannedMinutes: number;
  color: ServiceSectionColor;
}

export interface SongUsageLogEntry {
  id: string;
  songId: number;
  title: string;
  nativeTitle: string;
  key: string;
  projectedAt: string;
}

export const SERVICE_SECTION_PRESETS: ServiceSectionMeta[] = [
  {
    id: "welcome",
    labelEn: "Welcome",
    labelMl: "സ്വാഗതം",
    plannedMinutes: 5,
    color: "sky",
  },
  {
    id: "worship",
    labelEn: "Praise & Worship",
    labelMl: "ആരാധന",
    plannedMinutes: 25,
    color: "amber",
  },
  {
    id: "scripture",
    labelEn: "Scripture Reading",
    labelMl: "വേദവായന",
    plannedMinutes: 5,
    color: "emerald",
  },
  {
    id: "message",
    labelEn: "Message",
    labelMl: "വചനസന്ദേശം",
    plannedMinutes: 30,
    color: "violet",
  },
  {
    id: "closing",
    labelEn: "Closing & Benediction",
    labelMl: "സമാപന ആശീർവാദം",
    plannedMinutes: 5,
    color: "rose",
  },
];

export const SONG_USAGE_STORAGE_KEY = "sbn_projector_song_usage_v1";

/**
 * Generates a ready-to-run Sunday Worship Service outline so operators
 * can immediately run a structured service with sections & timings.
 */
export function buildSundayServiceTemplate(): WorshipScheduleItem[] {
  return [
    {
      id: "tpl-sunday-welcome",
      kind: "custom",
      title: "Welcome & Call to Worship",
      sectionId: "welcome",
      sectionLabel: "Welcome",
      plannedMinutes: 5,
      slides: [
        "Welcome to Sunday Worship\n“The Lord is in His holy temple; let all the earth keep silence before Him.” — Habakkuk 2:20",
        "Prepare our hearts in quiet prayer as worship begins.",
      ],
      slidesSecondary: [
        "ഞായറാഴ്ച ആരാധനയിലേക്ക് സ്വാഗതം\n“യഹോവ തന്റെ വിശുദ്ധ മന്ദിരത്തിൽ ഉണ്ട്.”",
        "പ്രാർത്ഥനയോടെ ആരാധനയ്ക്കായി ഒരുങ്ങുക.",
      ],
    },
    {
      id: "tpl-sunday-reading-ps23",
      kind: "scripture",
      reference: "Psalm 23:1-3",
      versionLabel: "WEB · IRVMAL",
      sectionId: "scripture",
      sectionLabel: "Scripture Reading",
      plannedMinutes: 5,
      slides: [
        "1  The LORD is my shepherd: I shall lack nothing.\n2  He makes me lie down in green pastures. He leads me beside still waters.",
        "3  He restores my soul. He guides me in the paths of righteousness for his name's sake.",
      ],
      slidesSecondary: [
        "1  യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല.\n2  പച്ചയായ പുൽപ്പുറങ്ങളിൽ അവൻ എന്നെ കിടത്തുന്നു; സ്വസ്ഥതയുള്ള വെള്ളത്തിനരികത്തേക്ക് അവൻ എന്നെ നടത്തുന്നു.",
        "3  അവൻ എന്റെ പ്രാണനെ തണുപ്പിക്കുന്നു; തന്റെ നാമം നിമിത്തം എന്നെ നീതിയുടെ പാതകളിൽ നടത്തുന്നു.",
      ],
    },
    {
      id: "tpl-sunday-sermon-jhn316",
      kind: "scripture",
      reference: "John 3:16",
      versionLabel: "WEB · IRVMAL",
      sectionId: "message",
      sectionLabel: "Message",
      plannedMinutes: 30,
      slides: [
        "16  For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.",
      ],
      slidesSecondary: [
        "16  തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിനു ദൈവം അവനെ നല്കുവാൻ തക്കവണ്ണം ലോകത്തെ സ്നേഹിച്ചു.",
      ],
    },
    {
      id: "tpl-sunday-benediction",
      kind: "custom",
      title: "Benediction · 2 Cor 13:14",
      sectionId: "closing",
      sectionLabel: "Closing & Benediction",
      plannedMinutes: 5,
      slides: [
        "May the grace of the Lord Jesus Christ,\nand the love of God,\nand the fellowship of the Holy Spirit\nbe with you all. Amen.",
      ],
      slidesSecondary: [
        "കർത്താവായ യേശുക്രിസ്തുവിന്റെ കൃപയും ദൈവത്തിന്റെ സ്നേഹവും\nപരിശുദ്ധാത്മാവിന്റെ കൂട്ടായ്മയും നിങ്ങളോട് എല്ലാവരോടും കൂടെ ഇരിക്കുമാറാകട്ടെ. ആമേൻ.",
      ],
    },
  ];
}

export interface ActivePlanSectionSummary {
  sectionLabel: string;
  positionLabel: string;
  nextSectionLabel: string | null;
  totalMinutes: number;
}

/**
 * Summarizes the active plan section & position for the Stage Monitor & Music Director strip
 * (e.g., "PRAISE & WORSHIP · 2 of 4 · Next: Scripture Reading").
 */
export function summarizeActivePlanSection(
  schedule: WorshipScheduleItem[],
  activeScheduleId: string | null
): ActivePlanSectionSummary | null {
  if (schedule.length === 0) return null;
  const idx = activeScheduleId
    ? schedule.findIndex((item) => item.id === activeScheduleId)
    : 0;
  const safeIdx = idx >= 0 ? idx : 0;
  const current = schedule[safeIdx];
  const sectionLabel =
    current.sectionLabel?.trim() ||
    (current.kind === "song"
      ? "Praise & Worship"
      : current.kind === "scripture"
        ? "Scripture Reading"
        : "Service Cue");

  const nextDiffItem = schedule.slice(safeIdx + 1).find((item) => {
    const lbl = item.sectionLabel?.trim();
    return lbl && lbl !== sectionLabel;
  });

  const totalMinutes = schedule.reduce(
    (sum, item) => sum + (typeof item.plannedMinutes === "number" ? item.plannedMinutes : 4),
    0
  );

  return {
    sectionLabel: sectionLabel.toUpperCase(),
    positionLabel: `${safeIdx + 1} of ${schedule.length}`,
    nextSectionLabel: nextDiffItem?.sectionLabel || null,
    totalMinutes,
  };
}

export function appendSongUsageLog(
  existing: SongUsageLogEntry[],
  entry: Omit<SongUsageLogEntry, "id" | "projectedAt">,
  nowIso: string = new Date().toISOString()
): SongUsageLogEntry[] {
  // Deduplicate if the exact same songId was logged within the last entry
  const last = existing[0];
  if (last && last.songId === entry.songId && last.key === entry.key) {
    return existing;
  }
  const next: SongUsageLogEntry = {
    id: `${entry.songId}-${nowIso}`,
    ...entry,
    projectedAt: nowIso,
  };
  return [next, ...existing].slice(0, 200);
}

function escapeCsvCell(value: string): string {
  const safe = (value || "").replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportSongUsageCsv(entries: SongUsageLogEntry[]): string {
  const header = "Projected At,Song ID,Title,Native Title,Key";
  const rows = entries.map((e) =>
    [
      escapeCsvCell(e.projectedAt),
      String(e.songId),
      escapeCsvCell(e.title),
      escapeCsvCell(e.nativeTitle),
      escapeCsvCell(e.key),
    ].join(",")
  );
  return [header, ...rows].join("\n");
}

export function loadSongUsageLog(): SongUsageLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SONG_USAGE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SongUsageLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveSongUsageLog(entries: SongUsageLogEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SONG_USAGE_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors
  }
}
