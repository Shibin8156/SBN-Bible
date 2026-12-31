import test from "node:test";
import assert from "node:assert/strict";
import {
  ARK_HOME_ITEM,
  ARK_LIVE_DOCK_ITEM,
  ARK_MODE_ITEMS,
  ARK_PRIMARY_DOCK_ITEMS,
  resolveActiveArkMode,
} from "./ark-nav";

test("ARK_HOME_ITEM identifies the SBN Ark landing homepage", () => {
  assert.equal(ARK_HOME_ITEM.id, "ark");
  assert.equal(ARK_HOME_ITEM.labelEn, "SBN Ark");
});

test("ARK_MODE_ITEMS exposes SBN Bible, SBN Songs, and SBN Live in order", () => {
  assert.deepEqual(
    ARK_MODE_ITEMS.map((item) => item.id),
    ["bible", "songs", "live"]
  );
  assert.deepEqual(
    ARK_MODE_ITEMS.map((item) => item.labelEn),
    ["SBN Bible", "SBN Songs", "SBN Live"]
  );
});

test("floating dock partitions SBN Bible and SBN Songs as primary mode selectors", () => {
  assert.deepEqual(
    ARK_PRIMARY_DOCK_ITEMS.map((item) => item.id),
    ["bible", "songs"]
  );
  assert.equal(ARK_LIVE_DOCK_ITEM.id, "live");
  assert.equal(ARK_LIVE_DOCK_ITEM.labelEn, "SBN Live");
});

test("resolveActiveArkMode maps activeTab and homeArkMode accurately including ark home", () => {
  assert.equal(resolveActiveArkMode("home", "ark"), "ark");
  assert.equal(resolveActiveArkMode("home", "bible"), "bible");
  assert.equal(resolveActiveArkMode("home", "songs"), "songs");
  assert.equal(resolveActiveArkMode("home", "live"), "live");
  assert.equal(resolveActiveArkMode("bible", "ark"), "bible");
  assert.equal(resolveActiveArkMode("bible", "songs"), "bible");
  assert.equal(resolveActiveArkMode("songs", "ark"), "songs");
});
