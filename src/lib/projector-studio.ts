import type {
  ProjectorState,
  WorshipScheduleItem,
} from "./projector-sync.ts";

export type SlideSectionKind = "chorus" | "verse" | "prechorus" | "bridge" | "tag" | "slide";

export interface SlideSectionTag {
  slideIndex: number;
  kind: SlideSectionKind;
  shortLabel: string;
  label: string;
}

const SECTION_HEADER_REGEX =
  /^\s*[\[(]?\s*(chorus|refrain|pallavi|coro|hook|പല്ലവി|verse|stanza|v|anupallavi|അനുപല്ലവി|pre-?chorus|bridge|tag|outro|intro|ending)\s*(\d{0,2})\s*[\]):\-]?\s*$/i;

const INLINE_VERSE_NUM_REGEX = /^\s*(?:verse|stanza|v)?\s*(\d{1,2})[.):\-\s]/i;

function normalizeSlideForComparison(slide: string): string {
  return slide
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Inspired by myPresenter's section map & chorus suggestion:
 * labels slides by explicit tags ([Chorus], Verse 1, പല്ലവി, അനുപല്ലവി)
 * or detects repeated blocks across the song as Chorus automatically.
 */
export function parseSlideSections(slides: string[]): SlideSectionTag[] {
  if (!Array.isArray(slides) || slides.length === 0) return [];

  const normalizedCounts = new Map<string, number>();
  for (const slide of slides) {
    const key = normalizeSlideForComparison(slide);
    if (key.length >= 12) {
      normalizedCounts.set(key, (normalizedCounts.get(key) ?? 0) + 1);
    }
  }

  let verseCounter = 0;
  let bridgeCounter = 0;
  let chorusCounter = 0;

  return slides.map((raw, slideIndex) => {
    const firstLine = (raw || "").split(/\r?\n/).find((l) => l.trim().length > 0)?.trim() || "";
    const headerMatch = firstLine.match(SECTION_HEADER_REGEX);

    if (headerMatch) {
      const token = headerMatch[1].toLowerCase();
      const explicitNum = headerMatch[2];
      if (["chorus", "refrain", "pallavi", "coro", "hook", "പല്ലവി"].includes(token)) {
        chorusCounter += 1;
        return {
          slideIndex,
          kind: "chorus",
          shortLabel: chorusCounter > 1 ? `C${chorusCounter}` : "C",
          label: `Chorus${explicitNum ? ` ${explicitNum}` : ""}`,
        };
      }
      if (["pre-chorus", "prechorus"].includes(token)) {
        return {
          slideIndex,
          kind: "prechorus",
          shortLabel: "P",
          label: "Pre-Chorus",
        };
      }
      if (token === "bridge") {
        bridgeCounter += 1;
        return {
          slideIndex,
          kind: "bridge",
          shortLabel: bridgeCounter > 1 ? `B${bridgeCounter}` : "B",
          label: `Bridge${explicitNum ? ` ${explicitNum}` : ""}`,
        };
      }
      if (["tag", "outro", "ending", "intro"].includes(token)) {
        return {
          slideIndex,
          kind: "tag",
          shortLabel: token === "intro" ? "In" : "Tag",
          label: token.charAt(0).toUpperCase() + token.slice(1),
        };
      }
      const num = explicitNum || String(++verseCounter);
      return {
        slideIndex,
        kind: "verse",
        shortLabel: `V${num}`,
        label: `Verse ${num}`,
      };
    }

    if (/പല്ലവി/.test(firstLine) && !/അനുപല്ലവി/.test(firstLine)) {
      return {
        slideIndex,
        kind: "chorus",
        shortLabel: "C",
        label: "Chorus",
      };
    }

    if (/അനുപല്ലവി/.test(firstLine)) {
      verseCounter += 1;
      return {
        slideIndex,
        kind: "verse",
        shortLabel: `V${verseCounter}`,
        label: `Verse ${verseCounter}`,
      };
    }

    const numMatch = firstLine.match(INLINE_VERSE_NUM_REGEX);
    if (numMatch) {
      const n = parseInt(numMatch[1], 10);
      verseCounter = Math.max(verseCounter, n);
      return {
        slideIndex,
        kind: "verse",
        shortLabel: `V${n}`,
        label: `Verse ${n}`,
      };
    }

    // Chorus suggestion when an unnamed block repeats later in the song
    const norm = normalizeSlideForComparison(raw);
    if (norm.length >= 12 && (normalizedCounts.get(norm) ?? 0) > 1) {
      return {
        slideIndex,
        kind: "chorus",
        shortLabel: "C",
        label: "Chorus",
      };
    }

    // First slide of a multi-slide hymn without explicit number is often Chorus/Pallavi
    if (slideIndex === 0 && slides.length >= 3) {
      return {
        slideIndex,
        kind: "chorus",
        shortLabel: "C",
        label: "Opening / Chorus",
      };
    }

    return {
      slideIndex,
      kind: "slide",
      shortLabel: String(slideIndex + 1).padStart(2, "0"),
      label: `Slide ${slideIndex + 1}`,
    };
  });
}

/**
 * Inspired by myPresenter's "Paste lyrics, get slides":
 * splits pasted worship lyrics by blank lines, strips pure section marker headings
 * when followed by lyric lines, and breaks dense (> maxLinesPerSlide) stanzas cleanly.
 */
export function smartSplitLyricsToSlides(
  rawText: string,
  maxLinesPerSlide = 4
): string[] {
  const safeMax = Math.max(2, Math.min(8, Math.floor(maxLinesPerSlide)));
  const rawBlocks = (rawText || "")
    .split(/\r?\n\s*\r?\n/)
    .map((block) =>
      block
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    )
    .filter((lines) => lines.length > 0);

  const out: string[] = [];

  for (const lines of rawBlocks) {
    // Strip standalone bracketed/named section marker header if lyric lines follow it
    const cleanedLines =
      lines.length > 1 && SECTION_HEADER_REGEX.test(lines[0]) ? lines.slice(1) : lines;

    if (cleanedLines.length <= safeMax) {
      out.push(cleanedLines.join("\n"));
      continue;
    }

    // Evenly chunk dense stanza into projector-safe slide groups
    const chunkCount = Math.ceil(cleanedLines.length / safeMax);
    const idealSize = Math.ceil(cleanedLines.length / chunkCount);
    for (let i = 0; i < cleanedLines.length; i += idealSize) {
      out.push(cleanedLines.slice(i, i + idealSize).join("\n"));
    }
  }

  return out;
}

export type ReadinessSeverity = "warning" | "info";
export type ReadinessFixType =
  | "auto-split-slides"
  | "boost-readability"
  | "return-to-live"
  | "jump-slide"
  | "add-schedule"
  | "enable-remote";

export interface ReadinessIssue {
  id: string;
  severity: ReadinessSeverity;
  titleEn: string;
  titleMl: string;
  detailEn: string;
  detailMl: string;
  slideIndex?: number;
  fixType?: ReadinessFixType;
}

export interface ReadinessReport {
  score: number;
  denseSlideIndices: number[];
  issues: ReadinessIssue[];
  summaryEn: string;
  summaryMl: string;
}

const PHOTO_BACKDROPS = new Set([
  "cross-sanctuary",
  "starry-galilee",
  "olive-sanctuary",
  "galilee-dawn",
  "jerusalem-light",
  "shepherd-valley",
  "sinai-horizon",
  "sanctuary-pavilion",
]);

/**
 * Inspired by myPresenter's Pre-Service Readiness Check:
 * audits the live slides, dual-language coverage, text density/wrapping risk,
 * background legibility, and output/schedule status into a 0–100 score.
 */
export function analyzeScheduleReadiness(params: {
  state: ProjectorState;
  schedule: WorshipScheduleItem[];
  outputConnected: boolean;
}): ReadinessReport {
  const { state, schedule, outputConnected } = params;
  const issues: ReadinessIssue[] = [];
  const denseSlideIndices: number[] = [];
  let score = 100;

  if (state.mode !== "live") {
    score -= 15;
    issues.push({
      id: "paused-mode",
      severity: "warning",
      titleEn: `Audience output is currently on ${state.mode.toUpperCase()}`,
      titleMl: `ഔട്ട്പുട്ട് ഇപ്പോൾ ${state.mode.toUpperCase()} മോഡിലാണ്`,
      detailEn: "Congregation cannot see active lyrics until Live mode resumes.",
      detailMl: "വരികൾ കാണിക്കാൻ Live മോഡിലേക്ക് മാറ്റുക.",
      fixType: "return-to-live",
    });
  }

  state.slides.forEach((slide, idx) => {
    const trimmed = slide.trim();
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length > 4 || trimmed.length > 210) {
      denseSlideIndices.push(idx);
    }
  });

  if (denseSlideIndices.length > 0) {
    score -= Math.min(28, denseSlideIndices.length * 8);
    const firstIdx = denseSlideIndices[0];
    issues.push({
      id: "dense-slides",
      severity: "warning",
      titleEn: `${denseSlideIndices.length} slide${denseSlideIndices.length > 1 ? "s" : ""} may wrap tightly on screen`,
      titleMl: `${denseSlideIndices.length} സ്ലൈഡുകളിൽ വരികൾ കൂടുതലാണ്`,
      detailEn: `Slide ${firstIdx + 1} has >4 lines or >210 chars. Auto-split makes projection crisp from the back row.`,
      detailMl: `സ്ലൈഡ് ${firstIdx + 1} വലുതാണ്. ഓട്ടോ-സ്പ്ലിറ്റ് വഴി വായിക്കാൻ എളുപ്പമാക്കാം.`,
      slideIndex: firstIdx,
      fixType: "auto-split-slides",
    });
  }

  if (state.scriptMode === "both") {
    const missingSecCount = state.slides.filter(
      (s, idx) => s.trim().length > 0 && !(state.slidesSecondary[idx] || "").trim()
    ).length;
    if (missingSecCount > 0) {
      score -= 10;
      issues.push({
        id: "missing-secondary",
        severity: "info",
        titleEn: `${missingSecCount} slide${missingSecCount > 1 ? "s lack" : " lacks"} secondary translation`,
        titleMl: `${missingSecCount} സ്ലൈഡുകളിൽ രണ്ടാം ലിപി ഇല്ല`,
        detailEn: "Both-script mode is enabled, so slides without Manglish/English will show single script only.",
        detailMl: "രണ്ടാം ലിപി ഇല്ലാത്ത സ്ലൈഡുകളിൽ പ്രധാന ഭാഷ മാത്രം കാണിക്കും.",
      });
    }
  }

  if (PHOTO_BACKDROPS.has(state.backdrop) && !state.textReadabilityBoost) {
    score -= 10;
    issues.push({
      id: "photo-contrast",
      severity: "info",
      titleEn: "Photo backdrop active without Contrast Boost",
      titleMl: "ഫോട്ടോ പശ്ചാത്തലത്തിൽ കോൺട്രാസ്റ്റ് ബൂസ്റ്റ് ഓഫ് ആണ്",
      detailEn: "Enable Text Readability Boost for brighter halls so lyrics stay high-contrast over scenery.",
      detailMl: "വെളിച്ചമുള്ള ഹാളിൽ വരികൾ തെളിഞ്ഞു കാണാൻ കോൺട്രാസ്റ്റ് ബൂസ്റ്റ് ഓൺ ചെയ്യുക.",
      fixType: "boost-readability",
    });
  }

  if (schedule.length === 0) {
    score -= 12;
    issues.push({
      id: "empty-schedule",
      severity: "info",
      titleEn: "Worship Schedule queue is empty",
      titleMl: "ആരാധന ക്രമം ശൂന്യമാണ്",
      detailEn: "Queue your opening song, scripture reading, and closing benediction so Space flows cleanly.",
      detailMl: "ആരാധന ക്രമത്തിലേക്ക് ഗാനങ്ങളും വാക്യങ്ങളും ചേർക്കുക.",
      fixType: "add-schedule",
    });
  }

  if (!outputConnected) {
    score -= 10;
    issues.push({
      id: "output-not-open",
      severity: "info",
      titleEn: "No external Audience / Stage window connected yet",
      titleMl: "പുറത്തുള്ള പ്രൊജക്ടർ വിൻഡോ ഇതുവരെ തുറന്നിട്ടില്ല",
      detailEn: "Open Output for Screen 2, Stage View, or Broadcast Stream when ready to go live.",
      detailMl: "രണ്ടാം സ്ക്രീനിനായി Open Output വിൻഡോ തുറക്കുക.",
    });
  }

  const finalScore = Math.max(20, Math.min(100, score));
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return {
    score: finalScore,
    denseSlideIndices,
    issues,
    summaryEn:
      warningCount === 0 && finalScore >= 90
        ? "Service looks crisp and booth-ready."
        : warningCount > 0
          ? `${warningCount} attention item${warningCount > 1 ? "s" : ""} before going live.`
          : "Almost 100% ready — review optional tips below.",
    summaryMl:
      warningCount === 0 && finalScore >= 90
        ? "ആരാധന പ്രൊജക്ഷന് പൂർണ്ണമായും തയ്യാറാണ്."
        : `${issues.length} നിർദ്ദേശങ്ങൾ താഴെ കാണാം.`,
  };
}

export type EmergencySymptomId =
  | "blank-screen"
  | "remote-locked"
  | "text-small-or-dense"
  | "low-contrast"
  | "wrong-text-position";

export interface EmergencyDiagnosis {
  symptomId: EmergencySymptomId;
  questionEn: string;
  questionMl: string;
  causeEn: string;
  causeMl: string;
  fixLabelEn: string;
  fixLabelMl: string;
  needsAutoSplit?: boolean;
  patch?: Partial<ProjectorState>;
}

/**
 * Inspired by myPresenter's F9 Emergency self-check:
 * inspects live state against common booth emergencies and builds instant 1-click fixes.
 */
export function diagnoseProjectorSymptom(
  symptomId: EmergencySymptomId,
  state: ProjectorState
): EmergencyDiagnosis {
  switch (symptomId) {
    case "blank-screen":
      if (state.mode !== "live") {
        return {
          symptomId,
          questionEn: "Audience screen is black, blank, or stuck on Logo",
          questionMl: "സ്ക്രീൻ കറുത്തിരിക്കുകയോ ലോഗോയിൽ നിൽക്കുകയോ ചെയ്യുന്നു",
          causeEn: `Output mode is currently "${state.mode.toUpperCase()}". Switching back to LIVE restores text immediately.`,
          causeMl: `ഔട്ട്പുട്ട് ഇപ്പോൾ "${state.mode.toUpperCase()}" മോഡിലാണ്. Live ആക്കിയാൽ വരികൾ തിരിച്ചെത്തും.`,
          fixLabelEn: "Restore LIVE Mode Now",
          fixLabelMl: "ഇപ്പോൾ LIVE ആക്കുക",
          patch: { mode: "live" },
        };
      }
      return {
        symptomId,
        questionEn: "Audience screen is black, blank, or stuck on Logo",
        questionMl: "സ്ക്രീൻ കറുത്തിരിക്കുകയോ ലോഗോയിൽ നിൽക്കുകയോ ചെയ്യുന്നു",
        causeEn: "Output is already LIVE. Check that Display 2 has the Open Output tab (/?projector=1) synced to this Room Code.",
        causeMl: "ഔട്ട്പുട്ട് LIVE ആണ്. രണ്ടാം സ്ക്രീനിലെ റൂം കോഡ് ശരിയാണോ എന്ന് പരിശോധിക്കുക.",
        fixLabelEn: "Force Re-Sync Live Slide",
        fixLabelMl: "വീണ്ടും സിങ്ക് ചെയ്യുക",
        patch: { mode: "live", slideIndex: state.slideIndex },
      };

    case "remote-locked":
      return {
        symptomId,
        questionEn: "Speaker / leader phone remote cannot advance slides",
        questionMl: "ഫോൺ റിമോട്ട് വഴി സ്ലൈഡുകൾ മാറുന്നില്ല",
        causeEn:
          state.remoteControlEnabled === false
            ? "Booth operator lock is ON — remote commands are currently blocked."
            : "Remote access is enabled. Confirm the phone scanned this room's QR or matches the 4-char Room Code.",
        causeMl:
          state.remoteControlEnabled === false
            ? "റിമോട്ട് നിയന്ത്രണം ലോക്ക് ചെയ്തിരിക്കുകയാണ്."
            : "ഫോണിലെ റൂം കോഡ് കൺസോളിലെ കോഡുമായി പൊരുത്തപ്പെടുന്നുണ്ടെന്ന് ഉറപ്പാക്കുക.",
        fixLabelEn:
          state.remoteControlEnabled === false
            ? "Unlock Phone Remote"
            : "Re-broadcast Remote Ready",
        fixLabelMl:
          state.remoteControlEnabled === false
            ? "റിമോട്ട് അൺലോക്ക് ചെയ്യുക"
            : "റിമോട്ട് പുതുക്കുക",
        patch: { remoteControlEnabled: true },
      };

    case "text-small-or-dense":
      return {
        symptomId,
        questionEn: "Lyrics look too small or have too many lines",
        questionMl: "അക്ഷരങ്ങൾ ചെറുതായോ വരികൾ തിങ്ങിയോ കാണുന്നു",
        causeEn:
          "Splitting dense slides to 4 lines max and bumping Text Size to XL boosts back-row clarity.",
        causeMl: "വരികൾ വിഭജിച്ച് അക്ഷര വലിപ്പം XL ആക്കിയാൽ വായന സുഗമമാകും.",
        fixLabelEn: "Auto-Split Slides + Set XL",
        fixLabelMl: "സ്ലൈഡ് വിഭജിച്ച് XL ആക്കുക",
        needsAutoSplit: true,
        patch: { textScale: "xl" },
      };

    case "low-contrast":
      return {
        symptomId,
        questionEn: "Lyrics are hard to read over the background",
        questionMl: "പശ്ചാത്തലത്തിന് മുകളിൽ വരികൾ വ്യക്തമായി കാണുന്നില്ല",
        causeEn:
          "Photo backdrops in bright halls need Text Readability Boost (darker frosted scrim) or solid Obsidian dark.",
        causeMl: "വരികൾ തെളിഞ്ഞു കാണാൻ കോൺട്രാസ്റ്റ് ബൂസ്റ്റ് അല്ലെങ്കിൽ കറുപ്പ് പശ്ചാത്തലം ഉപയോഗിക്കുക.",
        fixLabelEn: "Enable Contrast Boost",
        fixLabelMl: "കോൺട്രാസ്റ്റ് ബൂസ്റ്റ് ഓൺ ആക്കുക",
        patch: { textReadabilityBoost: true, mode: "live" },
      };

    case "wrong-text-position":
      return {
        symptomId,
        questionEn: "Text sits too low or blocks stage camera view",
        questionMl: "അക്ഷരങ്ങൾ താഴെയോ മുകളിലോ തെറ്റായ സ്ഥാനത്താണ്",
        causeEn:
          "Room Audience text should stay Upper/Center while Broadcast Stream uses dedicated ?view=broadcast lower-third.",
        causeMl: "ഓഡിയൻസ് സ്ക്രീൻ Center/Upper ആക്കിയും സ്ട്രീമിന് Broadcast വ്യൂവും ഉപയോഗിക്കാം.",
        fixLabelEn: "Reset Audience to Center",
        fixLabelMl: "നടുവിലേക്ക് ക്രമീകരിക്കുക",
        patch: { layoutPosition: "center", mode: "live" },
      };
  }
}
