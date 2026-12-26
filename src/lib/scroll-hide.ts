export interface ScrollHideState {
  hidden: boolean;
  anchorScrollTop: number;
  lockedUntilMs: number;
}

export interface ScrollHideInput {
  state: ScrollHideState;
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  enabled: boolean;
  nowMs: number;
}

export const INITIAL_SCROLL_HIDE_STATE: ScrollHideState = {
  hidden: false,
  anchorScrollTop: 0,
  lockedUntilMs: 0,
};

const HIDE_MIN_SCROLL_TOP = 24;
const HIDE_DOWNWARD_DISTANCE = 16;
const SHOW_MAX_TOP_ZONE = 8;
const SHOW_UPWARD_DISTANCE = 18;
const MIN_REMAINING_OVERFLOW = 120;
const TRANSITION_LOCK_MS = 220;

export function nextScrollHideState({
  state,
  scrollTop,
  scrollHeight,
  clientHeight,
  enabled,
  nowMs,
}: ScrollHideInput): ScrollHideState {
  const clampedTop = Math.max(0, scrollTop);

  if (!enabled) {
    return {
      hidden: false,
      anchorScrollTop: clampedTop,
      lockedUntilMs: 0,
    };
  }

  if (nowMs < state.lockedUntilMs) {
    return {
      hidden: state.hidden,
      anchorScrollTop: clampedTop,
      lockedUntilMs: state.lockedUntilMs,
    };
  }

  const maxScroll = Math.max(0, scrollHeight - clientHeight);

  if (!state.hidden) {
    const nextAnchor = Math.min(state.anchorScrollTop, clampedTop);
    const downwardDistance = clampedTop - nextAnchor;
    if (
      clampedTop >= HIDE_MIN_SCROLL_TOP &&
      downwardDistance >= HIDE_DOWNWARD_DISTANCE &&
      maxScroll >= MIN_REMAINING_OVERFLOW
    ) {
      return {
        hidden: true,
        anchorScrollTop: clampedTop,
        lockedUntilMs: nowMs + TRANSITION_LOCK_MS,
      };
    }
    return {
      hidden: false,
      anchorScrollTop: nextAnchor,
      lockedUntilMs: state.lockedUntilMs,
    };
  }

  // Currently hidden: reveal when back near top or after deliberate upward scroll
  const peakAnchor = Math.max(state.anchorScrollTop, clampedTop);
  const upwardDistance = peakAnchor - clampedTop;

  if (clampedTop <= SHOW_MAX_TOP_ZONE || upwardDistance >= SHOW_UPWARD_DISTANCE) {
    return {
      hidden: false,
      anchorScrollTop: clampedTop,
      lockedUntilMs: nowMs + TRANSITION_LOCK_MS,
    };
  }

  return {
    hidden: true,
    anchorScrollTop: peakAnchor,
    lockedUntilMs: state.lockedUntilMs,
  };
}
