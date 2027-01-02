import type { ExploreSection, NavTab } from "../types/bible";
import type { ArkMode } from "./ark-nav";

export const APP_BOOT_ID =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `boot-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export interface AppRouteState {
  tab: NavTab;
  exploreSection: ExploreSection;
  homeArkMode: ArkMode;
  sbnLiveOpen: boolean;
  overlayKey?: string | null;
}

export interface SbnHistoryEntry extends AppRouteState {
  __sbnNav: true;
  rootGuard?: boolean;
  bootId?: string;
  seq: number;
}

export interface PopStateResolution {
  nextRoute: AppRouteState;
  shouldRePushGuard: boolean;
  dismissedOverlayKey: string | null;
}

export function isSbnHistoryEntry(state: unknown): state is SbnHistoryEntry {
  return Boolean(
    state &&
      typeof state === "object" &&
      (state as Partial<SbnHistoryEntry>).__sbnNav === true &&
      typeof (state as Partial<SbnHistoryEntry>).tab === "string"
  );
}

export function createSbnHistoryEntry(
  route: AppRouteState,
  seq: number,
  options?: { rootGuard?: boolean; bootId?: string }
): SbnHistoryEntry {
  return {
    __sbnNav: true,
    rootGuard: Boolean(options?.rootGuard),
    bootId: options?.bootId ?? APP_BOOT_ID,
    seq,
    tab: route.tab,
    exploreSection: route.exploreSection,
    homeArkMode: route.homeArkMode,
    sbnLiveOpen: Boolean(route.sbnLiveOpen),
    overlayKey: route.overlayKey ?? null,
  };
}

export function areAppRoutesEqual(a: AppRouteState, b: AppRouteState): boolean {
  if (a.tab !== b.tab) return false;
  if (Boolean(a.sbnLiveOpen) !== Boolean(b.sbnLiveOpen)) return false;
  if ((a.overlayKey ?? null) !== (b.overlayKey ?? null)) return false;
  if (a.tab === "explore" && a.exploreSection !== b.exploreSection) return false;
  if (a.tab === "home" && a.homeArkMode !== b.homeArkMode) return false;
  return true;
}

const SELECTION_CHILD_OVERLAYS = new Set([
  "bible:colors",
  "bible:note",
  "bible:compare",
  "bible:related",
  "bible:entity",
]);

export function shouldPushOverlayOverPrevious(
  prevOverlayKey: string | null | undefined,
  nextOverlayKey: string | null | undefined
): boolean {
  if (!prevOverlayKey || !nextOverlayKey) return false;
  return prevOverlayKey === "bible:selection" && SELECTION_CHILD_OVERLAYS.has(nextOverlayKey);
}

export function getHomeFallbackRoute(current: AppRouteState): AppRouteState {
  return {
    tab: "home",
    exploreSection: current.exploreSection,
    homeArkMode: "ark",
    sbnLiveOpen: false,
    overlayKey: null,
  };
}

export function resolveHashRoute(
  hash: string,
  current: AppRouteState
): Partial<AppRouteState> | null {
  switch (hash) {
    case "#reader":
      return { tab: "bible", sbnLiveOpen: false, overlayKey: null };
    case "#songs":
      return { tab: "songs", sbnLiveOpen: false, overlayKey: null };
    case "#explore":
      return { tab: "explore", sbnLiveOpen: false, overlayKey: null };
    case "#study":
      return { tab: "study", sbnLiveOpen: false, overlayKey: null };
    case "#live":
      return { sbnLiveOpen: true };
    default:
      return null;
  }
}

export function resolvePopStateTransition(
  current: AppRouteState,
  incomingState: unknown,
  locationHash = ""
): PopStateResolution {
  const prevOverlay = current.overlayKey ?? null;

  if (isSbnHistoryEntry(incomingState)) {
    if (incomingState.rootGuard) {
      return {
        nextRoute: getHomeFallbackRoute(current),
        shouldRePushGuard: true,
        dismissedOverlayKey: prevOverlay,
      };
    }

    const nextOverlay = incomingState.overlayKey ?? null;
    const nextRoute: AppRouteState = {
      tab: incomingState.tab,
      exploreSection: incomingState.exploreSection ?? current.exploreSection,
      homeArkMode: incomingState.homeArkMode ?? "ark",
      sbnLiveOpen: Boolean(incomingState.sbnLiveOpen),
      overlayKey: nextOverlay,
    };

    return {
      nextRoute,
      shouldRePushGuard: false,
      dismissedOverlayKey: prevOverlay && prevOverlay !== nextOverlay ? prevOverlay : null,
    };
  }

  // External / bare history entry (e.g. initial entry 0 or same-document #hash link without sbnNav state)
  const hashOverride = resolveHashRoute(locationHash, current);
  if (hashOverride) {
    return {
      nextRoute: { ...current, ...hashOverride },
      shouldRePushGuard: true,
      dismissedOverlayKey: prevOverlay,
    };
  }

  return {
    nextRoute: getHomeFallbackRoute(current),
    shouldRePushGuard: true,
    dismissedOverlayKey: prevOverlay,
  };
}

export function isEdgeSwipeTouch(clientX: number, viewportWidth: number, edgeMargin = 28): boolean {
  if (!Number.isFinite(clientX) || !Number.isFinite(viewportWidth) || viewportWidth <= 0) {
    return false;
  }
  return clientX <= edgeMargin || clientX >= viewportWidth - edgeMargin;
}

export interface EdgeBackSwipeInput {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  viewportWidth: number;
  durationMs: number;
  edgeMargin?: number;
  minDistance?: number;
}

export function detectInwardEdgeBackSwipe({
  startX,
  startY,
  endX,
  endY,
  viewportWidth,
  durationMs,
  edgeMargin = 24,
  minDistance = 64,
}: EdgeBackSwipeInput): boolean {
  if (
    !Number.isFinite(startX) ||
    !Number.isFinite(startY) ||
    !Number.isFinite(endX) ||
    !Number.isFinite(endY) ||
    !Number.isFinite(viewportWidth) ||
    viewportWidth <= 0 ||
    durationMs < 0 ||
    durationMs > 650
  ) {
    return false;
  }

  const dx = endX - startX;
  const dy = endY - startY;
  if (Math.abs(dy) > 48 || Math.abs(dx) < minDistance || Math.abs(dx) < Math.abs(dy) * 1.65) {
    return false;
  }

  const fromLeftEdge = startX <= edgeMargin && dx >= minDistance;
  const fromRightEdge = startX >= viewportWidth - edgeMargin && dx <= -minDistance;
  return fromLeftEdge || fromRightEdge;
}
