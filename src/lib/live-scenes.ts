import type { ProjectorState } from "./projector-sync.ts";

export type LiveScenePatch = Partial<
  Pick<
    ProjectorState,
    | "mode"
    | "backdrop"
    | "backdropDim"
    | "backdropBlur"
    | "backdropMotion"
    | "layoutPosition"
    | "fontFamily"
    | "textAlign"
    | "textScale"
    | "lineSpacing"
    | "textShadowStrength"
    | "textReadabilityBoost"
    | "broadcastStyle"
    | "stageLayout"
    | "footerStyle"
    | "transitionMode"
    | "transitionSpeed"
    | "uppercaseLyrics"
  >
>;

export interface LiveSceneMacro {
  id: string;
  label: string;
  labelMl: string;
  isBuiltIn?: boolean;
  patch: LiveScenePatch;
}

export const CUSTOM_SCENES_STORAGE_KEY = "sbn_projector_custom_scenes_v1";

export const BUILT_IN_LIVE_SCENES: LiveSceneMacro[] = [
  {
    id: "worship",
    label: "Worship",
    labelMl: "ആരാധന",
    isBuiltIn: true,
    patch: {
      mode: "live",
      backdrop: "visualizer-aurora",
      backdropDim: 48,
      backdropBlur: false,
      backdropMotion: true,
      layoutPosition: "center",
      fontFamily: "sans",
      textAlign: "center",
      textScale: "lg",
      lineSpacing: "normal",
      textShadowStrength: "strong",
      textReadabilityBoost: true,
      broadcastStyle: "glass",
      stageLayout: "focus",
      footerStyle: "minimal",
      transitionMode: "fade",
      transitionSpeed: "normal",
      uppercaseLyrics: false,
    },
  },
  {
    id: "scripture",
    label: "Scripture",
    labelMl: "വേദഭാഗം",
    isBuiltIn: true,
    patch: {
      mode: "live",
      backdrop: "olive-sanctuary",
      backdropDim: 68,
      backdropBlur: true,
      backdropMotion: false,
      layoutPosition: "center",
      fontFamily: "serif",
      textAlign: "center",
      textScale: "lg",
      lineSpacing: "relaxed",
      textShadowStrength: "strong",
      textReadabilityBoost: true,
      broadcastStyle: "glass",
      stageLayout: "classic",
      footerStyle: "standard",
      transitionMode: "fade",
      transitionSpeed: "normal",
      uppercaseLyrics: false,
    },
  },
  {
    id: "sermon",
    label: "Sermon",
    labelMl: "പ്രസംഗം",
    isBuiltIn: true,
    patch: {
      mode: "live",
      backdrop: "obsidian",
      backdropDim: 74,
      backdropBlur: false,
      backdropMotion: false,
      layoutPosition: "lower-third",
      fontFamily: "sans",
      textAlign: "left",
      textScale: "md",
      lineSpacing: "normal",
      textShadowStrength: "soft",
      textReadabilityBoost: true,
      broadcastStyle: "side-fade",
      stageLayout: "compact",
      footerStyle: "minimal",
      transitionMode: "fade",
      transitionSpeed: "fast",
      uppercaseLyrics: false,
    },
  },
  {
    id: "prayer",
    label: "Prayer",
    labelMl: "പ്രാർത്ഥന",
    isBuiltIn: true,
    patch: {
      mode: "live",
      backdrop: "starry-galilee",
      backdropDim: 78,
      backdropBlur: true,
      backdropMotion: true,
      layoutPosition: "center",
      fontFamily: "serif",
      textAlign: "center",
      textScale: "lg",
      lineSpacing: "relaxed",
      textShadowStrength: "strong",
      textReadabilityBoost: true,
      broadcastStyle: "strip",
      stageLayout: "focus",
      footerStyle: "hidden",
      transitionMode: "fade",
      transitionSpeed: "slow",
      uppercaseLyrics: false,
    },
  },
  {
    id: "intermission",
    label: "Logo Hold",
    labelMl: "ലോഗോ ഹോൾഡ്",
    isBuiltIn: true,
    patch: {
      mode: "logo",
      backdrop: "sanctuary-blue",
      backdropDim: 62,
      backdropMotion: true,
    },
  },
];

export function extractLiveScenePatch(state: ProjectorState): LiveScenePatch {
  return {
    mode: state.mode,
    backdrop: state.backdrop,
    backdropDim: state.backdropDim,
    backdropBlur: state.backdropBlur,
    backdropMotion: state.backdropMotion,
    layoutPosition: state.layoutPosition,
    fontFamily: state.fontFamily,
    textAlign: state.textAlign,
    textScale: state.textScale,
    lineSpacing: state.lineSpacing,
    textShadowStrength: state.textShadowStrength,
    textReadabilityBoost: state.textReadabilityBoost,
    broadcastStyle: state.broadcastStyle,
    stageLayout: state.stageLayout,
    footerStyle: state.footerStyle,
    transitionMode: state.transitionMode,
    transitionSpeed: state.transitionSpeed,
    uppercaseLyrics: state.uppercaseLyrics,
  };
}

/**
 * Applies a scene macro without altering the currently live song, Scripture, or queue.
 */
export function applyLiveSceneMacro(
  state: ProjectorState,
  scene: LiveSceneMacro
): ProjectorState {
  return {
    ...state,
    ...scene.patch,
  };
}

export function loadCustomLiveScenes(): LiveSceneMacro[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_SCENES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LiveSceneMacro =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.label === "string" &&
        item.patch &&
        typeof item.patch === "object"
    );
  } catch {
    return [];
  }
}

export function saveCustomLiveScenes(scenes: LiveSceneMacro[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_SCENES_STORAGE_KEY, JSON.stringify(scenes.slice(0, 12)));
  } catch {
    // Ignore storage quota failures
  }
}
