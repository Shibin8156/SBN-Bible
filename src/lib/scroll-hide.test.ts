import test from "node:test";
import assert from "node:assert/strict";
import { INITIAL_SCROLL_HIDE_STATE, nextScrollHideState } from "./scroll-hide";

test("hides search controls on fast scroll down when list has enough overflow", () => {
  const s1 = nextScrollHideState({
    state: INITIAL_SCROLL_HIDE_STATE,
    scrollTop: 120,
    scrollHeight: 1200,
    clientHeight: 400,
    enabled: true,
    nowMs: 1000,
  });
  assert.equal(s1.hidden, true);
  assert.equal(s1.anchorScrollTop, 120);
});

test("hides search controls on slow incremental trackpad scroll down", () => {
  let state = INITIAL_SCROLL_HIDE_STATE;
  let now = 1000;
  for (let top = 2; top <= 30; top += 2) {
    now += 30;
    state = nextScrollHideState({
      state,
      scrollTop: top,
      scrollHeight: 1000,
      clientHeight: 400,
      enabled: true,
      nowMs: now,
    });
  }
  assert.equal(state.hidden, true);
});

test("does not hide when list does not have enough vertical overflow", () => {
  const s1 = nextScrollHideState({
    state: INITIAL_SCROLL_HIDE_STATE,
    scrollTop: 40,
    scrollHeight: 480,
    clientHeight: 400,
    enabled: true,
    nowMs: 1000,
  });
  assert.equal(s1.hidden, false);
});

test("ignores tiny downward jitter and reveals on deliberate upward scroll or top return", () => {
  let state = nextScrollHideState({
    state: INITIAL_SCROLL_HIDE_STATE,
    scrollTop: 220,
    scrollHeight: 1400,
    clientHeight: 400,
    enabled: true,
    nowMs: 1000,
  });
  assert.equal(state.hidden, true);

  // Inside transition lock window: stays hidden
  state = nextScrollHideState({
    state,
    scrollTop: 200,
    scrollHeight: 1400,
    clientHeight: 400,
    enabled: true,
    nowMs: 1100,
  });
  assert.equal(state.hidden, true);

  // Small 4px bounce after lock expires: stays hidden
  state = nextScrollHideState({
    state,
    scrollTop: 196,
    scrollHeight: 1400,
    clientHeight: 400,
    enabled: true,
    nowMs: 1300,
  });
  assert.equal(state.hidden, true);

  // Deliberate upward scroll >= 18px: shows search controls again
  state = nextScrollHideState({
    state,
    scrollTop: 170,
    scrollHeight: 1400,
    clientHeight: 400,
    enabled: true,
    nowMs: 1350,
  });
  assert.equal(state.hidden, false);
});

test("resets to visible immediately when disabled", () => {
  const hiddenState = {
    hidden: true,
    anchorScrollTop: 150,
    lockedUntilMs: 0,
  };
  const reset = nextScrollHideState({
    state: hiddenState,
    scrollTop: 150,
    scrollHeight: 1400,
    clientHeight: 400,
    enabled: false,
    nowMs: 2000,
  });
  assert.equal(reset.hidden, false);
});
