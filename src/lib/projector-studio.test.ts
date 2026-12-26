import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PROJECTOR_STATE,
  applyRemoteProjectorCommand,
  buildProjectorOutputPath,
  formatSpeakerTimer,
} from "./projector-sync.ts";
import {
  analyzeScheduleReadiness,
  diagnoseProjectorSymptom,
  parseSlideSections,
  smartSplitLyricsToSlides,
} from "./projector-studio.ts";

test("parseSlideSections labels explicit sections and detects repeated chorus automatically", () => {
  const slides = [
    "[Chorus]\nHoly, holy, holy Lord",
    "1. Early in the morning\nOur song shall rise",
    "Holy, holy, holy Lord\nMighty and merciful",
    "Bridge\nAll creation bows",
  ];
  const tags = parseSlideSections(slides);
  assert.equal(tags[0].kind, "chorus");
  assert.equal(tags[0].shortLabel, "C");
  assert.equal(tags[1].kind, "verse");
  assert.equal(tags[1].shortLabel, "V1");
  assert.equal(tags[3].kind, "bridge");
  assert.equal(tags[3].shortLabel, "B");

  // Implicit repeated stanza detection (myPresenter chorus suggestion)
  const implicit = parseSlideSections([
    "Jesus loves me this I know\nFor the Bible tells me so",
    "Verse text here is different line one\nLine two",
    "Jesus loves me this I know\nFor the Bible tells me so",
  ]);
  assert.equal(implicit[0].kind, "chorus");
  assert.equal(implicit[2].kind, "chorus");
});

test("smartSplitLyricsToSlides strips section headers and breaks dense stanzas into <=4 lines", () => {
  const raw = [
    "[Verse 1]",
    "Line one of praise",
    "Line two of praise",
    "Line three of praise",
    "Line four of praise",
    "Line five of praise",
    "Line six of praise",
    "",
    "[Chorus]",
    "Hallelujah Amen",
    "Glory to the King",
  ].join("\n");

  const split = smartSplitLyricsToSlides(raw, 4);
  assert.equal(split.length, 3);
  assert.equal(split[0].split("\n").length, 3);
  assert.equal(split[1].split("\n").length, 3);
  assert.equal(split[2], "Hallelujah Amen\nGlory to the King");
});

test("formatSpeakerTimer formats countdown and overtime with leading minus sign", () => {
  assert.equal(formatSpeakerTimer(null, 1000), null);
  const ahead = formatSpeakerTimer(125_000, 0);
  assert.deepEqual(ahead, { display: "02:05", overtime: false });
  const over = formatSpeakerTimer(10_000, 85_000);
  assert.deepEqual(over, { display: "-01:15", overtime: true });
});

test("applyRemoteProjectorCommand respects booth lock and clamps slide navigation", () => {
  const base = {
    ...DEFAULT_PROJECTOR_STATE,
    slides: ["A", "B", "C"],
    slideIndex: 0,
    mode: "clear" as const,
    remoteControlEnabled: true,
  };

  const stepped = applyRemoteProjectorCommand(base, { type: "step", delta: 1 }, 5000);
  assert.equal(stepped.applied, true);
  assert.equal(stepped.state.slideIndex, 1);
  assert.equal(stepped.state.mode, "live");

  const locked = applyRemoteProjectorCommand(
    { ...base, remoteControlEnabled: false },
    { type: "step", delta: 1 },
    6000
  );
  assert.equal(locked.applied, false);
  assert.match(locked.reason || "", /locked/i);

  assert.equal(
    buildProjectorOutputPath("AB12", "broadcast"),
    "/?projector=1&room=AB12&view=broadcast"
  );
  assert.equal(buildProjectorOutputPath("AB12", "remote"), "/?remote=1&room=AB12");
});

test("analyzeScheduleReadiness scores clean state near 100 and flags dense slides & paused modes", () => {
  const cleanReport = analyzeScheduleReadiness({
    state: {
      ...DEFAULT_PROJECTOR_STATE,
      slides: ["Line 1\nLine 2", "Line 3\nLine 4"],
      mode: "live",
    },
    schedule: [{ id: "song-1", kind: "song", song: { id: 1, title: "Grace", nativeTitle: "", category: "english", categoryLabelEn: "English", categoryLabelMl: "English", key: "C", author: "", hasDualScript: false, hasYoutube: false, slideCount: 2, previewLine: "Line 1" } }],
    outputConnected: true,
  });
  assert.equal(cleanReport.score, 100);
  assert.equal(cleanReport.issues.length, 0);

  const riskyReport = analyzeScheduleReadiness({
    state: {
      ...DEFAULT_PROJECTOR_STATE,
      slides: ["1\n2\n3\n4\n5\n6"],
      mode: "black",
      backdrop: "cross-sanctuary",
      textReadabilityBoost: false,
    },
    schedule: [],
    outputConnected: false,
  });
  assert.ok(riskyReport.score < 70);
  assert.ok(riskyReport.issues.some((i) => i.id === "paused-mode"));
  assert.ok(riskyReport.issues.some((i) => i.id === "dense-slides"));
});

test("diagnoseProjectorSymptom provides actionable one-click patches", () => {
  const blank = diagnoseProjectorSymptom("blank-screen", {
    ...DEFAULT_PROJECTOR_STATE,
    mode: "black",
  });
  assert.equal(blank.patch?.mode, "live");

  const dense = diagnoseProjectorSymptom("text-small-or-dense", DEFAULT_PROJECTOR_STATE);
  assert.equal(dense.needsAutoSplit, true);
  assert.equal(dense.patch?.textScale, "xl");
});
