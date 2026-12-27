import test from "node:test";
import assert from "node:assert/strict";
import {
  BIBLE_DESKTOP_TABS,
  BIBLE_MOBILE_SECONDARY_TABS,
  deriveSongsNavUpdate,
  getHeaderPillarMode,
  getSongsCollectionTabs,
  getSongsDesktopNavItems,
  resolveSongsHeaderActiveTab,
} from "./songs-nav";

test("Songs is excluded from SBN BIBLE center nav and mobile secondary drawer", () => {
  assert.equal(BIBLE_DESKTOP_TABS.includes("songs"), false);
  assert.equal(BIBLE_MOBILE_SECONDARY_TABS.includes("songs"), false);
  assert.deepEqual(BIBLE_DESKTOP_TABS, [
    "home",
    "bible",
    "study",
    "explore",
    "atlas",
    "measurements",
    "sanctuary3d",
    "library",
  ]);
});

test("getHeaderPillarMode switches cleanly between bible and songs", () => {
  assert.equal(getHeaderPillarMode("home"), "bible");
  assert.equal(getHeaderPillarMode("bible"), "bible");
  assert.equal(getHeaderPillarMode("explore"), "bible");
  assert.equal(getHeaderPillarMode("songs"), "songs");
});

test("deriveSongsNavUpdate maps Songs nav tabs to catalog, saved, and setlist states", () => {
  assert.deepEqual(deriveSongsNavUpdate("all", "malayalam"), {
    activeCategory: "all",
    savedOnly: false,
    showSetlistPanel: false,
  });
  assert.deepEqual(deriveSongsNavUpdate("sunday-school", "all"), {
    activeCategory: "sunday-school",
    savedOnly: false,
    showSetlistPanel: false,
  });
  assert.deepEqual(deriveSongsNavUpdate("saved", "malayalam"), {
    activeCategory: "malayalam",
    savedOnly: true,
    showSetlistPanel: false,
  });
  assert.deepEqual(deriveSongsNavUpdate("setlist", "english"), {
    activeCategory: "english",
    savedOnly: false,
    showSetlistPanel: true,
  });
});

test("getSongsDesktopNavItems includes expected English & Malayalam items with Search centered", () => {
  const enItems = getSongsDesktopNavItems("en", { savedCount: 3, setlistCount: 2 });
  assert.deepEqual(
    enItems.map((i) => i.id),
    ["home", "all", "search", "malayalam", "saved"]
  );
  assert.equal(enItems.find((i) => i.id === "home")?.label, "HOME");
  assert.equal(enItems.find((i) => i.id === "all")?.label, "All");
  assert.equal(enItems.find((i) => i.id === "saved")?.label, "Saved (3)");
  assert.equal(enItems.find((i) => i.id === "search")?.label, "Search");

  const mlItems = getSongsDesktopNavItems("ml", { savedCount: 0, setlistCount: 0 });
  assert.equal(mlItems.find((i) => i.id === "home")?.label, "ഹോം");
  assert.equal(mlItems.find((i) => i.id === "all")?.label, "എല്ലാം");
  assert.equal(mlItems.find((i) => i.id === "search")?.label, "തിരയുക");
});

test("getSongsCollectionTabs returns 4 ordered collection segments with live counts", () => {
  const cats = [
    { id: "malayalam", labelEn: "Malayalam", labelMl: "മലയാളം", count: 4785 },
    { id: "sunday-school", labelEn: "Sunday School", labelMl: "സൺഡേ സ്കൂൾ", count: 128 },
    { id: "english", labelEn: "English", labelMl: "ഇംഗ്ലീഷ്", count: 23 },
  ];
  const tabs = getSongsCollectionTabs("en", 4936, cats);
  assert.deepEqual(
    tabs.map((t) => ({ id: t.id, count: t.count })),
    [
      { id: "all", count: 4936 },
      { id: "malayalam", count: 4785 },
      { id: "sunday-school", count: 128 },
      { id: "english", count: 23 },
    ]
  );
});

test("resolveSongsHeaderActiveTab highlights HOME whenever full lyrics view is shown", () => {
  assert.equal(
    resolveSongsHeaderActiveTab({
      searchModalOpen: false,
      openedBySearch: false,
      savedOnly: false,
      activeCategory: "malayalam",
    }),
    "home"
  );
  assert.equal(
    resolveSongsHeaderActiveTab({
      searchModalOpen: false,
      openedBySearch: true,
      savedOnly: true,
      activeCategory: "all",
    }),
    "home"
  );
  assert.equal(
    resolveSongsHeaderActiveTab({
      searchModalOpen: true,
      openedBySearch: true,
      savedOnly: false,
      activeCategory: "malayalam",
    }),
    "search"
  );
  assert.equal(
    resolveSongsHeaderActiveTab({
      searchModalOpen: true,
      openedBySearch: false,
      savedOnly: false,
      activeCategory: "all",
    }),
    "all"
  );
  assert.equal(
    resolveSongsHeaderActiveTab({
      searchModalOpen: true,
      openedBySearch: false,
      savedOnly: false,
      activeCategory: "malayalam",
    }),
    "malayalam"
  );
  assert.equal(
    resolveSongsHeaderActiveTab({
      searchModalOpen: true,
      openedBySearch: false,
      savedOnly: true,
      activeCategory: "malayalam",
    }),
    "saved"
  );
});
