export type ShowcaseOutputMode = "audience" | "stage" | "broadcast" | "remote";
export type ShowcaseStageState = "live" | "black" | "clear" | "logo";
export type ShowcaseScriptMode = "both" | "ml" | "en";
export type ShowcaseTextScale = "sm" | "md" | "lg";
export type ShowcaseBroadcastTheme = "lower-third" | "chroma" | "glass";
export type ShowcaseQueueFilter = "all" | "scripture" | "song";
export type ShowcaseBackdropId =
  | "hall"
  | "beams"
  | "horizon"
  | "sanctuary"
  | "cross"
  | "night"
  | "galilee"
  | "booth";

export interface ShowcaseSlide {
  id: string;
  kind: "scripture" | "song";
  referenceEn: string;
  referenceMl: string;
  versionLabel: string;
  verseNum?: string;
  primaryMl: string;
  primaryEn: string;
  upNextEn: string;
  upNextMl: string;
  whisperEn: string;
  whisperMl: string;
  defaultBackdrop: ShowcaseBackdropId;
}

export const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    id: "psalm-23-1",
    kind: "scripture",
    referenceEn: "Psalm 23:1",
    referenceMl: "സങ്കീർത്തനങ്ങൾ 23:1",
    versionLabel: "IRVMAL · WEB",
    verseNum: "1.",
    primaryMl: "യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്ക് ഒരു കുറവും ഉണ്ടാകുകയില്ല.",
    primaryEn: "The Lord is my shepherd; I shall not want.",
    upNextEn: "2. He makes me lie down in green pastures. He leads me beside still waters.",
    upNextMl: "2. പച്ചയായ മേച്ചിൽപുറങ്ങളിൽ കർത്താവ് എന്നെ കിടത്തുന്നു.",
    whisperEn: "Reading slowly · Hold for reflection",
    whisperMl: "ശാന്തമായി വായിക്കുക · ധ്യാനത്തിന് നിർത്തുക",
    defaultBackdrop: "hall",
  },
  {
    id: "john-3-16",
    kind: "scripture",
    referenceEn: "John 3:16",
    referenceMl: "യോഹന്നാൻ 3:16",
    versionLabel: "WEB · IRVMAL",
    verseNum: "16.",
    primaryMl:
      "തന്റെ ഏകജാതനായ പുത്രനിൽ വിശ്വസിക്കുന്ന ഏവനും നശിച്ചുപോകാതെ നിത്യജീവൻ പ്രാപിക്കേണ്ടതിന് ദൈവം ലോകത്തെ സ്നേഹിച്ചു.",
    primaryEn:
      "For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.",
    upNextEn: "17. For God didn't send his Son into the world to judge the world...",
    upNextMl: "17. ദൈവം തന്റെ പുത്രനെ ലോകത്തിലേക്ക് അയച്ചത്...",
    whisperEn: "Core Subject Anchor · Keep pinned for sermon",
    whisperMl: "കോർ വിഷയ വാക്യം · പ്രസംഗത്തിനായി പിൻ ചെയ്തു സൂക്ഷിക്കുക",
    defaultBackdrop: "horizon",
  },
  {
    id: "song-worship",
    kind: "song",
    referenceEn: "Worship Chorus",
    referenceMl: "ആരാധന ഗാനം",
    versionLabel: "SBN Songs",
    primaryMl: "സ്തുതിപ്പിൻ സ്തുതിപ്പിൻ യേശുവിൻ നാമത്തെ\nഎന്നെന്നും വാഴ്ത്തിടുമേ",
    primaryEn: "Praise the name of Jesus forevermore,\nLift every heart in worship and awe.",
    upNextEn: "Verse 2 · Faithful through every season and storm",
    upNextMl: "ചരണം 2 · എല്ലാ കാലങ്ങളിലും വിശ്വസ്തനായവൻ",
    whisperEn: "Repeat Chorus 2x · Band swells gently",
    whisperMl: "പല്ലവി 2 പ്രാവശ്യം ആവർത്തിക്കുക",
    defaultBackdrop: "cross",
  },
  {
    id: "romans-8-28",
    kind: "scripture",
    referenceEn: "Romans 8:28",
    referenceMl: "റോമർ 8:28",
    versionLabel: "IRVMAL · NKJV",
    verseNum: "28.",
    primaryMl:
      "ദൈവത്തെ സ്നേഹിക്കുന്നവർക്ക്, നിർണ്ണയപ്രകാരം വിളിക്കപ്പെട്ടവർക്ക് തന്നെ, സകലവും നന്മയ്ക്കായി കൂടി വ്യാപരിക്കുന്നു.",
    primaryEn:
      "And we know that all things work together for good to those who love God, to those who are the called according to His purpose.",
    upNextEn: "29. For whom He foreknew, He also predestined...",
    upNextMl: "29. അവൻ മുന്നറിഞ്ഞവരെ തന്റെ പുത്രൻ...",
    whisperEn: "Stand by for closing benediction",
    whisperMl: "സമാപന ആശീർവാദത്തിനായി തയ്യാറാകുക",
    defaultBackdrop: "night",
  },
  {
    id: "song-grace",
    kind: "song",
    referenceEn: "Closing Hymn",
    referenceMl: "സമാപന ഗാനം",
    versionLabel: "SBN Songs · Key G",
    primaryMl: "എന്നുമേ നിന്റെ കൃപ മതിയേ\nയേശുവേ എൻ ബലമായവനെ",
    primaryEn: "Your grace is enough for every day,\nJesus my strength along the way.",
    upNextEn: "Bridge · All honor and glory belong to You",
    upNextMl: "ബ്രിഡ്ജ് · സർവ്വ മഹത്വവും നിനക്കു മാത്രം",
    whisperEn: "Soft keys under final prayer",
    whisperMl: "സമാപന പ്രാർത്ഥനയിൽ മൃദുവായി വായിക്കുക",
    defaultBackdrop: "galilee",
  },
  {
    id: "phil-4-13",
    kind: "scripture",
    referenceEn: "Philippians 4:13",
    referenceMl: "ഫിലിപ്പിയർ 4:13",
    versionLabel: "WEB · IRVMAL",
    verseNum: "13.",
    primaryMl: "എന്നെ ശക്തനാക്കുന്നവൻ മുഖാന്തരം ഞാൻ സകലത്തിനും മതിയായവനാകുന്നു.",
    primaryEn: "I can do all things through Christ, who strengthens me.",
    upNextEn: "14. However you did well that you shared in my affliction.",
    upNextMl: "14. എങ്കിലും നിങ്ങൾ എന്റെ കഷ്ടതയിൽ പങ്കുചേർന്നതു നന്നു.",
    whisperEn: "Benediction & send-off slide",
    whisperMl: "ആശീർവാദത്തോടെയുള്ള സമാപന സ്ലൈഡ്",
    defaultBackdrop: "beams",
  },
];

export const SHOWCASE_TEXT_SCALES: ShowcaseTextScale[] = ["sm", "md", "lg"];

export function stepShowcaseSlide(
  currentIndex: number,
  delta: number,
  total: number = SHOWCASE_SLIDES.length
): number {
  if (total <= 0) return 0;
  return ((currentIndex + delta) % total + total) % total;
}

export function stepShowcaseTextScale(
  current: ShowcaseTextScale,
  delta: -1 | 1
): ShowcaseTextScale {
  const idx = SHOWCASE_TEXT_SCALES.indexOf(current);
  const safeIdx = idx === -1 ? 1 : idx;
  const nextIdx = Math.min(SHOWCASE_TEXT_SCALES.length - 1, Math.max(0, safeIdx + delta));
  return SHOWCASE_TEXT_SCALES[nextIdx];
}

export function resolveShowcaseLines(
  slide: ShowcaseSlide,
  locale: "en" | "ml",
  scriptMode: ShowcaseScriptMode
): { primary: string; secondary: string | null } {
  if (scriptMode === "ml") {
    return { primary: slide.primaryMl, secondary: null };
  }
  if (scriptMode === "en") {
    return { primary: slide.primaryEn, secondary: null };
  }
  return locale === "ml"
    ? { primary: slide.primaryMl, secondary: slide.primaryEn }
    : { primary: slide.primaryEn, secondary: slide.primaryMl };
}

export function toggleShowcaseStageState(
  current: ShowcaseStageState,
  target: Exclude<ShowcaseStageState, "live">
): ShowcaseStageState {
  return current === target ? "live" : target;
}

export function toggleShowcasePin(pinnedIds: string[], id: string): string[] {
  return pinnedIds.includes(id)
    ? pinnedIds.filter((item) => item !== id)
    : [...pinnedIds, id];
}

export function formatShowcaseCounter(
  index: number,
  total: number = SHOWCASE_SLIDES.length
): string {
  const safeTotal = Math.max(1, total);
  const safeIdx = Math.min(safeTotal, Math.max(1, index + 1));
  return `${String(safeIdx).padStart(2, "0")} / ${String(safeTotal).padStart(2, "0")}`;
}

export function moveShowcaseQueueItem(
  queue: ShowcaseSlide[],
  id: string,
  direction: "up" | "down"
): ShowcaseSlide[] {
  const idx = queue.findIndex((item) => item.id === id);
  if (idx === -1) return queue;
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= queue.length) return queue;
  const next = [...queue];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return next;
}

export function filterShowcaseSlides(
  queue: ShowcaseSlide[],
  filter: ShowcaseQueueFilter
): ShowcaseSlide[] {
  if (filter === "all") return queue;
  return queue.filter((slide) => slide.kind === filter);
}

export function getNextQueueSlide(
  queue: ShowcaseSlide[],
  activeIndex: number
): ShowcaseSlide | null {
  if (queue.length <= 1) return null;
  return queue[stepShowcaseSlide(activeIndex, 1, queue.length)] ?? null;
}
