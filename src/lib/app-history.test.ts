import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  APP_BOOT_ID,
  areAppRoutesEqual,
  createSbnHistoryEntry,
  detectInwardEdgeBackSwipe,
  isEdgeSwipeTouch,
  isSbnHistoryEntry,
  resolvePopStateTransition,
  shouldPushOverlayOverPrevious,
  type AppRouteState,
} from "./app-history";

const HOME_ROUTE: AppRouteState = {
  tab: "home",
  exploreSection: "books",
  homeArkMode: "ark",
  sbnLiveOpen: false,
  overlayKey: null,
};

describe("app-history back navigation state machine", () => {
  it("recognizes valid SBN history entries and compares routes cleanly", () => {
    const entry = createSbnHistoryEntry(HOME_ROUTE, 1);
    assert.equal(isSbnHistoryEntry(entry), true);
    assert.equal(entry.bootId, APP_BOOT_ID);
    assert.equal(isSbnHistoryEntry(null), false);
    assert.equal(isSbnHistoryEntry({ foo: 1 }), false);

    assert.equal(areAppRoutesEqual(HOME_ROUTE, { ...HOME_ROUTE, exploreSection: "places" }), true);
    assert.equal(
      areAppRoutesEqual(
        { ...HOME_ROUTE, tab: "explore", exploreSection: "books" },
        { ...HOME_ROUTE, tab: "explore", exploreSection: "characters" }
      ),
      false
    );
  });

  it("steps back from open Bible drawer to Bible Reader without leaving Bible view", () => {
    const current: AppRouteState = {
      ...HOME_ROUTE,
      tab: "bible",
      overlayKey: "bible:books",
    };
    const bibleEntry = createSbnHistoryEntry({ ...HOME_ROUTE, tab: "bible", overlayKey: null }, 3);
    const res = resolvePopStateTransition(current, bibleEntry);

    assert.equal(res.nextRoute.tab, "bible");
    assert.equal(res.nextRoute.overlayKey, null);
    assert.equal(res.dismissedOverlayKey, "bible:books");
    assert.equal(res.shouldRePushGuard, false);
  });

  it("stacks sub-panels above verse selection and pops back cleanly", () => {
    assert.equal(shouldPushOverlayOverPrevious("bible:selection", "bible:colors"), true);
    assert.equal(shouldPushOverlayOverPrevious("bible:selection", "bible:note"), true);
    assert.equal(shouldPushOverlayOverPrevious("bible:books", "bible:settings"), false);

    const current: AppRouteState = {
      ...HOME_ROUTE,
      tab: "bible",
      overlayKey: "bible:colors",
    };
    const selectionEntry = createSbnHistoryEntry(
      { ...HOME_ROUTE, tab: "bible", overlayKey: "bible:selection" },
      4
    );
    const res = resolvePopStateTransition(current, selectionEntry);
    assert.equal(res.nextRoute.overlayKey, "bible:selection");
    assert.equal(res.dismissedOverlayKey, "bible:colors");
  });

  it("steps back from Bible Reader to the previous section (e.g. Explore -> Home)", () => {
    const inBible: AppRouteState = { ...HOME_ROUTE, tab: "bible" };
    const exploreEntry = createSbnHistoryEntry(
      { ...HOME_ROUTE, tab: "explore", exploreSection: "characters" },
      2
    );
    const res1 = resolvePopStateTransition(inBible, exploreEntry);
    assert.equal(res1.nextRoute.tab, "explore");
    assert.equal(res1.nextRoute.exploreSection, "characters");
    assert.equal(res1.shouldRePushGuard, false);

    const homeEntry = createSbnHistoryEntry(HOME_ROUTE, 1);
    const res2 = resolvePopStateTransition(res1.nextRoute, homeEntry);
    assert.equal(res2.nextRoute.tab, "home");
    assert.equal(res2.shouldRePushGuard, false);
  });

  it("never exits when hitting the root guard or bare null history state — stays on Home and re-arms guard", () => {
    const guardEntry = createSbnHistoryEntry(HOME_ROUTE, 0, { rootGuard: true });
    const fromBible = resolvePopStateTransition({ ...HOME_ROUTE, tab: "bible" }, guardEntry);
    assert.equal(fromBible.nextRoute.tab, "home");
    assert.equal(fromBible.nextRoute.sbnLiveOpen, false);
    assert.equal(fromBible.shouldRePushGuard, true);

    const fromHome = resolvePopStateTransition(HOME_ROUTE, guardEntry);
    assert.equal(fromHome.nextRoute.tab, "home");
    assert.equal(fromHome.shouldRePushGuard, true);

    const fromNull = resolvePopStateTransition({ ...HOME_ROUTE, tab: "songs" }, null);
    assert.equal(fromNull.nextRoute.tab, "home");
    assert.equal(fromNull.shouldRePushGuard, true);
  });

  it("detects edge swipe touch zones without blocking normal center swipes", () => {
    assert.equal(isEdgeSwipeTouch(12, 390), true);
    assert.equal(isEdgeSwipeTouch(375, 390), true);
    assert.equal(isEdgeSwipeTouch(195, 390), false);
    assert.equal(isEdgeSwipeTouch(30, 390), false);
  });

  it("detects inward left-edge and right-edge back swipes and ignores vertical/center/slow drags", () => {
    assert.equal(
      detectInwardEdgeBackSwipe({
        startX: 8,
        startY: 320,
        endX: 98,
        endY: 326,
        viewportWidth: 390,
        durationMs: 180,
      }),
      true
    );
    assert.equal(
      detectInwardEdgeBackSwipe({
        startX: 382,
        startY: 320,
        endX: 292,
        endY: 315,
        viewportWidth: 390,
        durationMs: 180,
      }),
      true
    );
    // Center swipe should NOT trigger edge-back
    assert.equal(
      detectInwardEdgeBackSwipe({
        startX: 180,
        startY: 320,
        endX: 290,
        endY: 320,
        viewportWidth: 390,
        durationMs: 180,
      }),
      false
    );
    // Vertical drift should NOT trigger edge-back
    assert.equal(
      detectInwardEdgeBackSwipe({
        startX: 10,
        startY: 320,
        endX: 90,
        endY: 420,
        viewportWidth: 390,
        durationMs: 180,
      }),
      false
    );
  });
});
