import type { SongDetail, SongSummary } from "../types/songs.ts";

export type ProjectorDisplayMode = "live" | "black" | "clear" | "logo";
export type ProjectorBackdropId =
  | "obsidian"
  | "espresso"
  | "sanctuary-blue"
  | "light-paper"
  | "cross-sanctuary"
  | "starry-galilee"
  | "olive-sanctuary"
  | "galilee-dawn"
  | "jerusalem-light"
  | "shepherd-valley"
  | "sinai-horizon"
  | "sanctuary-pavilion";
export type ProjectorTextScale = "sm" | "md" | "lg" | "xl";
export type ProjectorScriptMode = "both" | "primary" | "secondary";

export interface ProjectorState {
  songId: number | null;
  songTitle: string;
  songNativeTitle: string;
  songAuthor: string;
  songKey: string;
  slides: string[];
  slidesSecondary: string[];
  slideIndex: number;
  mode: ProjectorDisplayMode;
  backdrop: ProjectorBackdropId;
  textScale: ProjectorTextScale;
  scriptMode: ProjectorScriptMode;
  showSlideCounter: boolean;
  churchHeader: string;
  updatedAt: number;
}

export const PROJECTOR_CHANNEL_NAME = "sbn_worship_projector_v1";
export const PROJECTOR_STORAGE_KEY = "sbn_projector_live_state_v2";
export const WORSHIP_SETLIST_STORAGE_KEY = "sbn_worship_setlist_v1";

export const CHURCH_NAME_DISPLAY = "MCC Athinilam";
export const CHURCH_LOGO_URL = "/assets/aistudio/1795053353257_06b2919c.png";

export const DEFAULT_PROJECTOR_STATE: ProjectorState = {
  songId: null,
  songTitle: "",
  songNativeTitle: "",
  songAuthor: "",
  songKey: "",
  slides: [],
  slidesSecondary: [],
  slideIndex: 0,
  mode: "live",
  backdrop: "obsidian",
  textScale: "lg",
  scriptMode: "primary",
  showSlideCounter: true,
  churchHeader: CHURCH_NAME_DISPLAY,
  updatedAt: 0,
};

export function clampSlideIndex(index: number, totalSlides: number): number {
  if (totalSlides <= 0 || !Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(totalSlides - 1, Math.floor(index)));
}

export function getSlideCountFromState(state: Pick<ProjectorState, "slides" | "slidesSecondary">): number {
  return Math.max(state.slides.length, state.slidesSecondary.length);
}

export function getProjectorFooterTitle(
  state: Pick<ProjectorState, "songTitle" | "songNativeTitle" | "scriptMode">
): string {
  if (state.scriptMode === "secondary") {
    return state.songTitle || state.songNativeTitle;
  }
  return state.songNativeTitle || state.songTitle;
}

const NUMERIC_LYRIC_WORDS =
  /^(?:st|nd|rd|th|thousand|hundred|million|times|hours|days|years|months|weeks|minutes|seconds|reasons|commandments|disciples|apostles|tribes|books|percent|fold)\b/i;

export function stripProjectorStanzaNumbers(text: string): string {
  if (!text) return "";
  const cleanedLines: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      cleanedLines.push("");
      continue;
    }

    if (/^(?:(?:verse|stanza|v)\s*)?\d{1,2}[.)\-:]?$/i.test(trimmed)) {
      continue;
    }

    let line = rawLine;
    line = line.replace(/^\s*(?:verse|stanza)\s+\d{1,2}\s*[:.\-\s]\s*/i, "");
    line = line.replace(/^\s*v\d{1,2}\s*[:.\-]\s*/i, "");
    line = line.replace(/^\s*[\[(]\d{1,2}[\])]\s*[:.\-]?\s*/, "");

    const punctMatch = line.match(/^\s*(\d{1,2})[.):\-]\s*(.*)$/);
    if (
      punctMatch &&
      punctMatch[2].trim().length > 0 &&
      !NUMERIC_LYRIC_WORDS.test(punctMatch[2].trim())
    ) {
      line = punctMatch[2];
    } else {
      const spaceMatch = line.match(/^\s*(\d{1,2})\s+(.*)$/);
      if (
        spaceMatch &&
        spaceMatch[2].trim().length > 0 &&
        !NUMERIC_LYRIC_WORDS.test(spaceMatch[2].trim())
      ) {
        line = spaceMatch[2];
      }
    }

    cleanedLines.push(line.trimStart());
  }

  return cleanedLines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function stepProjectorSlide(state: ProjectorState, delta: number): ProjectorState {
  const total = getSlideCountFromState(state);
  if (total <= 0) return state;
  const nextIdx = clampSlideIndex(state.slideIndex + delta, total);
  return {
    ...state,
    slideIndex: nextIdx,
    mode: "live",
    updatedAt: Date.now(),
  };
}

export function toggleProjectorMode(
  current: ProjectorDisplayMode,
  target: Exclude<ProjectorDisplayMode, "live">
): ProjectorDisplayMode {
  return current === target ? "live" : target;
}

export function buildProjectorSongPatch(song: SongDetail): Partial<ProjectorState> {
  return {
    songId: song.id,
    songTitle: song.title,
    songNativeTitle: song.nativeTitle,
    songAuthor: song.author,
    songKey: song.key,
    slides: song.slides,
    slidesSecondary: song.slidesSecondary,
    slideIndex: 0,
    mode: "live",
    updatedAt: Date.now(),
  };
}

export function addSongToSetlist(setlist: SongSummary[], song: SongSummary): SongSummary[] {
  if (setlist.some((s) => s.id === song.id)) return setlist;
  return [...setlist, song];
}

export function removeSongFromSetlist(setlist: SongSummary[], songId: number): SongSummary[] {
  return setlist.filter((s) => s.id !== songId);
}

export function moveSetlistSong(
  setlist: SongSummary[],
  songId: number,
  direction: "up" | "down"
): SongSummary[] {
  const idx = setlist.findIndex((s) => s.id === songId);
  if (idx < 0) return setlist;
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= setlist.length) return setlist;
  const copy = [...setlist];
  const [moved] = copy.splice(idx, 1);
  copy.splice(targetIdx, 0, moved);
  return copy;
}

export function getNextSetlistSong(
  setlist: SongSummary[],
  currentSongId: number | null
): SongSummary | null {
  if (setlist.length === 0) return null;
  if (currentSongId === null) return setlist[0];
  const idx = setlist.findIndex((s) => s.id === currentSongId);
  if (idx < 0) return setlist[0];
  if (idx + 1 < setlist.length) return setlist[idx + 1];
  return null;
}

export function loadWorshipSetlist(): SongSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(WORSHIP_SETLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SongSummary[]) : [];
  } catch {
    return [];
  }
}

export function saveWorshipSetlist(setlist: SongSummary[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(WORSHIP_SETLIST_STORAGE_KEY, JSON.stringify(setlist));
  } catch {
    // Ignore storage quota errors
  }
}

export function readStoredProjectorState(): ProjectorState {
  if (typeof window === "undefined") return DEFAULT_PROJECTOR_STATE;
  try {
    const raw = window.localStorage.getItem(PROJECTOR_STORAGE_KEY);
    if (!raw) return DEFAULT_PROJECTOR_STATE;
    const parsed = JSON.parse(raw) as Partial<ProjectorState>;
    const normalizedHeader =
      !parsed.churchHeader || parsed.churchHeader === "SBN BIBLE · Church Worship"
        ? CHURCH_NAME_DISPLAY
        : parsed.churchHeader;
    return {
      ...DEFAULT_PROJECTOR_STATE,
      ...parsed,
      churchHeader: normalizedHeader,
      slides: Array.isArray(parsed.slides) ? parsed.slides : [],
      slidesSecondary: Array.isArray(parsed.slidesSecondary) ? parsed.slidesSecondary : [],
    };
  } catch {
    return DEFAULT_PROJECTOR_STATE;
  }
}

export function publishProjectorState(state: ProjectorState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROJECTOR_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
      ch.postMessage(state);
      ch.close();
    } catch {
      // Fallback to storage events
    }
  }
}

export function subscribeProjectorState(
  onState: (state: ProjectorState) => void
): () => void {
  if (typeof window === "undefined") return () => {};

  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== "undefined") {
    try {
      bc = new BroadcastChannel(PROJECTOR_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event.data && typeof event.data === "object") {
          onState({
            ...DEFAULT_PROJECTOR_STATE,
            ...(event.data as Partial<ProjectorState>),
          });
        }
      };
    } catch {
      bc = null;
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === PROJECTOR_STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as Partial<ProjectorState>;
        onState({
          ...DEFAULT_PROJECTOR_STATE,
          ...parsed,
        });
      } catch {
        // Ignore malformed payload
      }
    }
  };

  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("storage", onStorage);
    if (bc) {
      bc.close();
    }
  };
}
