import "dotenv/config";
import express from "express";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { CANON_66, findBookBySlugOrQuery } from "./src/data/canon.ts";
import { CURATED_CHAPTERS } from "./src/data/scripture-corpus.ts";
import { ORIGINAL_WORDS_DATA } from "./src/data/original-words.ts";
import { CROSS_REFERENCES_DATA } from "./src/data/cross-references.ts";
import { CHARACTERS_DATA, PLACES_DATA } from "./src/data/encyclopedia.ts";
import type { VerseEntry } from "./src/types/bible.ts";
import type {
  DotGridMotif,
  EvidenceClass,
  PatternCategoryId,
  PatternStudy,
} from "./src/types/patterns.ts";
import { validateVideoAnimationRequest } from "./src/lib/video-animate.ts";
import { MEASUREMENTS_DATA } from "./src/data/measurements.ts";
import {
  buildMeasureExplainPrompt,
  normalizeMeasureAiResponse,
  validateMeasureExplainRequest,
  type MeasureAiExplainResponse,
} from "./src/lib/measures-ai.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "25mb" }));

function createGeminiClient(apiKey: string, timeoutMs = 45000) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Lightweight in-memory TTL cache for AI responses & in-flight deduplication
class TimedAiCache<T> {
  private map = new Map<string, { value: T; expiresAt: number }>();
  private maxEntries: number;
  private ttlMs: number;

  constructor(maxEntries = 120, ttlMs = 1000 * 60 * 60 * 4) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  get(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, { value, expiresAt: Date.now() + this.ttlMs });
    if (this.map.size > this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) this.map.delete(oldestKey);
    }
  }
}

const studyAiCache = new TimedAiCache<Record<string, any>>(120);
const patternAiCache = new TimedAiCache<PatternStudy>(120);
const mapsAiCache = new TimedAiCache<{ summary: string; mapsLinks: any[] }>(100);
const measuresAiCache = new TimedAiCache<MeasureAiExplainResponse>(120);
const inFlightAiTasks = new Map<string, Promise<any>>();

function runDeduplicated<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlightAiTasks.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = fn().finally(() => {
    inFlightAiTasks.delete(key);
  });
  inFlightAiTasks.set(key, promise);
  return promise;
}

function stripTrailingCommas(jsonText: string): string {
  return jsonText.replace(/,\s*([}\]])/g, "$1");
}

function extractJsonObject(rawText: string): Record<string, any> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error("AI model returned an empty response.");
  }
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(stripped) as Record<string, any>;
  } catch {
    const cleaned = stripTrailingCommas(stripped);
    try {
      return JSON.parse(cleaned) as Record<string, any>;
    } catch {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        const sliced = stripTrailingCommas(cleaned.slice(firstBrace, lastBrace + 1));
        return JSON.parse(sliced) as Record<string, any>;
      }
      throw new Error("AI response was incomplete JSON.");
    }
  }
}

function isFatalAuthOrArgError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|INVALID_ARGUMENT|401|403/i.test(
    msg
  );
}

function classifyGeminiError(err: unknown, fallbackMessage: string): {
  status: number;
  message: string;
} {
  const msg = err instanceof Error ? err.message : String(err || fallbackMessage);
  console.error("[Gemini AI Error]", msg);
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|billing|paid|FAILED_PRECONDITION|NOT_FOUND|404/i.test(msg)) {
    return {
      status: 403,
      message:
        "Video and paid-tier Gemini models require a valid paid Gemini API key in Settings > Secrets.",
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return {
      status: 429,
      message: "AI request limit reached right now. Please wait a few seconds and try again.",
    };
  }
  if (/JSON|empty response|MAX_TOKENS|incomplete|timeout|DEADLINE_EXCEEDED|ABORT|UNAVAILABLE|503|504/i.test(msg)) {
    return {
      status: 502,
      message:
        "The AI research synthesis timed out or returned an incomplete draft. Please try again.",
    };
  }
  return { status: 500, message: `${fallbackMessage}: ${msg.slice(0, 220)}` };
}

async function generateJsonWithRetry(
  callFn: (
    model: "gemini-4-hydrogen" | "gemini-3.1-flash-lite",
    thinkingLevel: ThinkingLevel
  ) => Promise<{ text?: string; candidates?: Array<{ finishReason?: string }> }>,
  primaryModel: "gemini-4-hydrogen" | "gemini-3.1-flash-lite" = "gemini-4-hydrogen"
): Promise<Record<string, any>> {
  const plan: Array<{
    model: "gemini-4-hydrogen" | "gemini-3.1-flash-lite";
    thinkingLevel: ThinkingLevel;
  }> =
    primaryModel === "gemini-3.1-flash-lite"
      ? [
          { model: "gemini-3.1-flash-lite", thinkingLevel: ThinkingLevel.LOW },
          { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
        ]
      : [
          { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
          { model: "gemini-3.1-flash-lite", thinkingLevel: ThinkingLevel.LOW },
        ];

  let lastError: unknown;
  for (let i = 0; i < plan.length; i++) {
    const step = plan[i];
    try {
      const response = await callFn(step.model, step.thinkingLevel);
      const finishReason = response.candidates?.[0]?.finishReason;
      const rawText = response.text ?? "";
      if (finishReason === "MAX_TOKENS" && (!rawText || !rawText.trim().endsWith("}"))) {
        throw new Error("Response truncated at MAX_TOKENS.");
      }
      return extractJsonObject(rawText);
    } catch (err) {
      lastError = err;
      console.warn(
        `[Gemini AI ${step.model} attempt ${i + 1}/${plan.length}]:`,
        err instanceof Error ? err.message.slice(0, 200) : err
      );
      if (isFatalAuthOrArgError(err) || i === plan.length - 1) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI generation failed.");
}

const VALID_CATEGORY_IDS: PatternCategoryId[] = [
  "numbers",
  "themes",
  "symbols",
  "events",
  "prophecies",
  "characters",
  "locations",
  "periods",
  "contrasts",
  "hidden_connections",
];

const VALID_EVIDENCE_CLASSES: EvidenceClass[] = [
  "Explicit Biblical Teaching",
  "Strong Biblical Connection",
  "Recurring Biblical Pattern",
  "Theological Interpretation",
  "Debated or Speculative Connection",
];

const VALID_MOTIFS: DotGridMotif[] = [
  "number_forty",
  "number_seven",
  "number_twelve",
  "wilderness",
  "creation",
  "water",
  "lamb",
  "crossing",
  "servant",
  "covenant_bridge",
  "sanctuary",
  "three_days",
  "contrast_scales",
  "eden_city",
  "scroll_pattern",
];

function canonicalizeEvidenceClass(val: unknown): EvidenceClass {
  const str = typeof val === "string" ? val.trim() : "";
  const exact = VALID_EVIDENCE_CLASSES.find((e) => e.toLowerCase() === str.toLowerCase());
  if (exact) return exact;
  if (/explicit/i.test(str)) return "Explicit Biblical Teaching";
  if (/strong|quote|cross/i.test(str)) return "Strong Biblical Connection";
  if (/theolog/i.test(str)) return "Theological Interpretation";
  if (/debated|speculat/i.test(str)) return "Debated or Speculative Connection";
  return "Recurring Biblical Pattern";
}

function canonicalizeTestament(val: unknown): "OT" | "NT" {
  return typeof val === "string" && /NT|new/i.test(val) ? "NT" : "OT";
}

function canonicalizeBookSlug(slugVal: unknown, fallbackLabel = ""): string {
  const s = typeof slugVal === "string" ? slugVal.trim() : "";
  const found =
    findBookBySlugOrQuery(s) ||
    findBookBySlugOrQuery(fallbackLabel.replace(/\d+.*$/, "").trim());
  return found?.slug || "john";
}

function normalizePatternStudy(
  raw: Record<string, any>,
  question: string,
  requestedCategoryId: string,
  studyLanguage: "en" | "ml"
): PatternStudy {
  const id = `ai-pattern-${Date.now()}`;
  const categoryId: PatternCategoryId = VALID_CATEGORY_IDS.includes(
    raw.categoryId as PatternCategoryId
  )
    ? (raw.categoryId as PatternCategoryId)
    : VALID_CATEGORY_IDS.includes(requestedCategoryId as PatternCategoryId)
      ? (requestedCategoryId as PatternCategoryId)
      : "hidden_connections";

  const scopeRaw = typeof raw.testamentScope === "string" ? raw.testamentScope.trim() : "";
  const testamentScope: "OT & NT" | "OT" | "NT" =
    scopeRaw === "OT" || scopeRaw === "NT" || scopeRaw === "OT & NT"
      ? scopeRaw
      : "OT & NT";

  const introRaw = raw.introduction && typeof raw.introduction === "object" ? raw.introduction : {};
  const mainRef = String(introRaw.mainPassageRef || "John 1:1");
  const mainBookSlug = canonicalizeBookSlug(introRaw.mainPassageBookSlug, mainRef);

  const refs = Array.isArray(raw.bibleReferences)
    ? raw.bibleReferences.map((r: any) => {
        const refLabel = String(r?.referenceLabel || mainRef);
        return {
          bookSlug: canonicalizeBookSlug(r?.bookSlug, refLabel),
          chapter: Math.max(1, Number(r?.chapter) || 1),
          verseStart: Math.max(1, Number(r?.verseStart) || 1),
          ...(Number(r?.verseEnd) > 0 ? { verseEnd: Number(r.verseEnd) } : {}),
          referenceLabel: refLabel,
          testament: canonicalizeTestament(r?.testament),
          chronologicalStage: String(r?.chronologicalStage || "Canonical Context"),
          englishText: String(r?.englishText || ""),
          malayalamText: String(r?.malayalamText || r?.englishText || ""),
          explanationEn: String(r?.explanationEn || ""),
          explanationMl: String(r?.explanationMl || r?.explanationEn || ""),
        };
      })
    : [];

  const events = Array.isArray(raw.individualEventStudies)
    ? raw.individualEventStudies.map((ev: any) => {
        const refLabel = String(ev?.reference || mainRef);
        return {
          titleEn: String(ev?.titleEn || ev?.titleMl || refLabel),
          titleMl: String(ev?.titleMl || ev?.titleEn || refLabel),
          reference: refLabel,
          bookSlug: canonicalizeBookSlug(ev?.bookSlug, refLabel),
          chapter: Math.max(1, Number(ev?.chapter) || 1),
          ...(Number(ev?.verse) > 0 ? { verse: Number(ev.verse) } : {}),
          whatHappened: String(ev?.whatHappened || ""),
          whoInvolved: String(ev?.whoInvolved || ""),
          whenAndWhere: String(ev?.whenAndWhere || ""),
          historicalSituation: String(ev?.historicalSituation || ""),
          whyItHappened: String(ev?.whyItHappened || ""),
          aftermath: String(ev?.aftermath || ""),
          originalAudienceUnderstood: String(ev?.originalAudienceUnderstood || ""),
          immediateContextTeaching: String(ev?.immediateContextTeaching || ""),
        };
      })
    : [];

  const connections = Array.isArray(raw.passageConnections)
    ? raw.passageConnections.map((pc: any) => ({
        eventOrOccurrence: String(pc?.eventOrOccurrence || ""),
        reference: String(pc?.reference || mainRef),
        testament: canonicalizeTestament(pc?.testament),
        sharedThemeOrPattern: String(pc?.sharedThemeOrPattern || ""),
        importantDifferences: String(pc?.importantDifferences || ""),
        connectionToCentralTopic: String(pc?.connectionToCentralTopic || ""),
        broaderNarrativeSignificance: String(pc?.broaderNarrativeSignificance || ""),
        evidenceClass: canonicalizeEvidenceClass(pc?.evidenceClass),
      }))
    : [];

  const lexical = Array.isArray(raw.originalLanguageStudy)
    ? raw.originalLanguageStudy.map((lx: any) => {
        const langRaw = String(lx?.language || "Hebrew");
        const language: "Hebrew" | "Aramaic" | "Greek" = /greek/i.test(langRaw)
          ? "Greek"
          : /aramaic/i.test(langRaw)
            ? "Aramaic"
            : "Hebrew";
        return {
          originalWord: String(lx?.originalWord || ""),
          language,
          strongsId: String(lx?.strongsId || "Lexical study"),
          transliteration: String(lx?.transliteration || ""),
          pronunciation: String(lx?.pronunciation || ""),
          meaning: String(lx?.meaning || ""),
          usageInPassage: String(lx?.usageInPassage || ""),
          otherOccurrences: String(lx?.otherOccurrences || ""),
          lexicalSource: String(lx?.lexicalSource || "Standard Biblical Lexicon"),
        };
      })
    : [];

  const hist =
    raw.historicalCulturalBackground && typeof raw.historicalCulturalBackground === "object"
      ? raw.historicalCulturalBackground
      : {};
  const theo =
    raw.theologicalSignificance && typeof raw.theologicalSignificance === "object"
      ? raw.theologicalSignificance
      : {};
  const imp =
    raw.importantConnections && typeof raw.importantConnections === "object"
      ? raw.importantConnections
      : {};
  const prac =
    raw.practicalApplication && typeof raw.practicalApplication === "object"
      ? raw.practicalApplication
      : {};
  const sum = raw.summary && typeof raw.summary === "object" ? raw.summary : {};
  const vis = raw.visualData && typeof raw.visualData === "object" ? raw.visualData : {};

  const otRefsCount = refs.filter((r) => r.testament === "OT").length;
  const ntRefsCount = refs.filter((r) => r.testament === "NT").length;

  const dotGridMotif: DotGridMotif = VALID_MOTIFS.includes(vis.dotGridMotif as DotGridMotif)
    ? (vis.dotGridMotif as DotGridMotif)
    : "scroll_pattern";

  const timelineNodes =
    Array.isArray(vis.timelineNodes) && vis.timelineNodes.length > 0
      ? vis.timelineNodes.map((tn: any) => {
          const refLabel = String(tn?.reference || mainRef);
          return {
            label: String(tn?.label || refLabel),
            reference: refLabel,
            testament: canonicalizeTestament(tn?.testament),
            era: String(tn?.era || "Biblical Era"),
            note: String(tn?.note || ""),
            bookSlug: canonicalizeBookSlug(tn?.bookSlug, refLabel),
            chapter: Math.max(1, Number(tn?.chapter) || 1),
            ...(Number(tn?.verse) > 0 ? { verse: Number(tn.verse) } : {}),
          };
        })
      : refs.slice(0, 5).map((r) => ({
          label: r.chronologicalStage,
          reference: r.referenceLabel,
          testament: r.testament,
          era: r.chronologicalStage,
          note: studyLanguage === "ml" ? r.explanationMl : r.explanationEn,
          bookSlug: r.bookSlug,
          chapter: r.chapter,
          verse: r.verseStart,
        }));

  const diagramSteps =
    Array.isArray(vis.diagramSteps) && vis.diagramSteps.length > 0
      ? vis.diagramSteps.map((ds: any) => ({
          stage: String(ds?.stage || "Biblical Progression"),
          otAnchor: String(ds?.otAnchor || "Old Testament Anchor"),
          bridgeLabel: String(ds?.bridgeLabel || "Fulfillment / Echo"),
          ntAnchor: String(ds?.ntAnchor || "New Testament Anchor"),
          evidenceClass: canonicalizeEvidenceClass(ds?.evidenceClass),
        }))
      : connections.slice(0, 3).map((pc, idx) => ({
          stage: `Step ${idx + 1}`,
          otAnchor: pc.reference,
          bridgeLabel: pc.sharedThemeOrPattern.slice(0, 48) || "Canonical Bridge",
          ntAnchor: mainRef,
          evidenceClass: pc.evidenceClass,
        }));

  const relatedByCat: Record<PatternCategoryId, string[]> = {
    numbers: ["num-40", "num-7", "num-12"],
    themes: ["theme-wilderness-testing", "theme-creation-new-creation", "theme-shepherd-sheep"],
    symbols: ["symbol-water", "symbol-lamb", "symbol-bread-wine"],
    events: ["event-water-crossings", "event-younger-chosen", "theme-wilderness-testing"],
    prophecies: ["prophecy-suffering-servant", "prophecy-new-covenant", "char-moses-jesus"],
    characters: ["char-moses-jesus", "char-elijah-john", "contrast-adam-christ"],
    locations: ["loc-jerusalem-moriah", "loc-babylon-babel", "hidden-eden-new-jerusalem"],
    periods: ["period-three-days", "period-feasts", "num-50"],
    contrasts: ["contrast-adam-christ", "contrast-old-new-covenant", "char-moses-jesus"],
    hidden_connections: ["hidden-deuteronomy-temptation", "hidden-eden-new-jerusalem", "hidden-bronze-serpent"],
  };

  return {
    id,
    slug: id,
    categoryId,
    featured: false,
    popular: false,
    recentlyAdded: true,
    isAiGenerated: true,
    studyLanguage,
    testamentScope,
    primaryEvidenceClass: canonicalizeEvidenceClass(raw.primaryEvidenceClass),
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t: unknown) => String(t)).filter(Boolean).slice(0, 8)
      : [categoryId],
    relatedStudyIds: relatedByCat[categoryId] || ["num-40", "theme-wilderness-testing", "hidden-deuteronomy-temptation"],
    introduction: {
      titleEn: String(introRaw.titleEn || introRaw.title || question),
      titleMl: String(introRaw.titleMl || introRaw.titleEn || introRaw.title || question),
      centralQuestionEn: String(introRaw.centralQuestionEn || introRaw.centralQuestion || question),
      centralQuestionMl: String(introRaw.centralQuestionMl || introRaw.centralQuestionEn || introRaw.centralQuestion || question),
      shortIntroEn: String(introRaw.shortIntroEn || introRaw.shortIntro || ""),
      shortIntroMl: String(introRaw.shortIntroMl || introRaw.shortIntroEn || introRaw.shortIntro || ""),
      whyImportant: String(introRaw.whyImportant || ""),
      mainPassageRef: mainRef,
      mainPassageBookSlug: mainBookSlug,
      mainPassageChapter: Math.max(1, Number(introRaw.mainPassageChapter) || 1),
      ...(Number(introRaw.mainPassageVerse) > 0
        ? { mainPassageVerse: Number(introRaw.mainPassageVerse) }
        : {}),
    },
    bibleReferences: refs,
    individualEventStudies: events,
    passageConnections: connections,
    originalLanguageStudy: lexical,
    historicalCulturalBackground: {
      historicalPeriod: String(hist.historicalPeriod || "Biblical covenant eras across OT & NT"),
      culturalCustoms: String(hist.culturalCustoms || "Ancient Israelite & First-Century Mediterranean life"),
      religiousPractices: String(hist.religiousPractices || "Tabernacle, Temple, and covenant worship"),
      politicalSituation: String(hist.politicalSituation || "Ancient Near Eastern empires and Roman Judea"),
      geography: String(hist.geography || "Israel, Wilderness regions, and Mediterranean world"),
      originalAudience: String(hist.originalAudience || "Original Israelite and apostolic communities"),
      archaeologicalEvidence: String(hist.archaeologicalEvidence || "Preserved manuscript and Ancient Near Eastern historical parallels."),
    },
    theologicalSignificance: {
      godsCharacter: String(theo.godsCharacter || ""),
      godsPromises: String(theo.godsPromises || ""),
      humanNature: String(theo.humanNature || ""),
      sinAndObedience: String(theo.sinAndObedience || ""),
      faithAndSalvation: String(theo.faithAndSalvation || ""),
      jesusChrist: String(theo.jesusChrist || ""),
      holySpirit: String(theo.holySpirit || ""),
      redemptivePlan: String(theo.redemptivePlan || ""),
      oldAndNewTestaments: String(theo.oldAndNewTestaments || ""),
    },
    importantConnections: {
      originalLanguageSays: String(imp.originalLanguageSays || ""),
      originalAudienceUnderstood: String(imp.originalAudienceUnderstood || ""),
      connectsToOldTestament: String(imp.connectsToOldTestament || ""),
      revealsAboutJesus: String(imp.revealsAboutJesus || ""),
      howShouldThisChangeMe: String(imp.howShouldThisChangeMe || ""),
    },
    differentInterpretations: Array.isArray(raw.differentInterpretations)
      ? raw.differentInterpretations.map((di: any) => ({
          viewpointName: String(di?.viewpointName || ""),
          traditionOrSchool: String(di?.traditionOrSchool || ""),
          biblicalReasoning: String(di?.biblicalReasoning || ""),
          evidenceClass: canonicalizeEvidenceClass(di?.evidenceClass),
        }))
      : [],
    practicalApplication: {
      personalSpiritualLessons: String(prac.personalSpiritualLessons || ""),
      faithAndChristianLiving: String(prac.faithAndChristianLiving || ""),
      practicalApplications: Array.isArray(prac.practicalApplications)
        ? prac.practicalApplications.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      reflectionQuestions: Array.isArray(prac.reflectionQuestions)
        ? prac.reflectionQuestions.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      prayerPoints: Array.isArray(prac.prayerPoints)
        ? prac.prayerPoints.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      keyVerseForMeditationRef: String(prac.keyVerseForMeditationRef || mainRef),
      keyVerseForMeditationText: String(prac.keyVerseForMeditationText || refs[0]?.englishText || ""),
    },
    summary: {
      mainDiscovery: String(sum.mainDiscovery || ""),
      mostImportantConnections: Array.isArray(sum.mostImportantConnections)
        ? sum.mostImportantConnections.map((x: unknown) => String(x)).filter(Boolean)
        : [],
      keyReferences: Array.isArray(sum.keyReferences) && sum.keyReferences.length > 0
        ? sum.keyReferences.map((x: unknown) => String(x)).filter(Boolean)
        : refs.slice(0, 4).map((r) => r.referenceLabel),
      clearlyTaughtByScripture: String(sum.clearlyTaughtByScripture || ""),
      interpretiveOrUncertain: String(sum.interpretiveOrUncertain || ""),
    },
    visualData: {
      dotGridMotif,
      visualCaption: String(vis.visualCaption || introRaw.shortIntroEn || introRaw.shortIntro || question),
      otCount: Number(vis.otCount) || otRefsCount || 1,
      ntCount: Number(vis.ntCount) || ntRefsCount || 1,
      timelineNodes,
      diagramSteps,
    },
  };
}

// In-memory cache for fetched chapters
const chapterFetchCache = new Map<string, VerseEntry[]>();

const HELLOAO_MAP: Record<string, { remoteId: string; label: string }> = {
  "ml-irvmal": { remoteId: "mal_irv", label: "HelloAO (IRVMAL CC BY-SA 4.0)" },
  "ml-mcb": { remoteId: "mal_bib", label: "HelloAO (Malayalam Contemporary Bible CC BY-SA 4.0)" },
  "ml-sat": { remoteId: "mal_fbf", label: "HelloAO (Satyavedapusthakam 1910)" },
  "en-web": { remoteId: "ENGWEBP", label: "HelloAO (WEB)" },
  "en-bsb": { remoteId: "BSB", label: "HelloAO (Berean Standard Bible)" },
  "en-kjv": { remoteId: "eng_kjv", label: "HelloAO (KJV)" },
  "en-asv": { remoteId: "eng_asv", label: "HelloAO (ASV 1901)" },
  "en-bbe": { remoteId: "eng_bbe", label: "HelloAO (Bible in Basic English)" },
  "en-fbv": { remoteId: "eng_fbv", label: "HelloAO (Free Bible Version)" },
};

const BIBLE_API_TRANS_MAP: Record<string, string> = {
  "en-web": "web",
  "en-kjv": "kjv",
  "en-asv": "asv",
  "en-bbe": "bbe",
};

async function fetchHelloAoChapter(
  remoteId: string,
  bookId: string,
  chapter: number
): Promise<VerseEntry[] | null> {
  try {
    const resp = await fetch(
      `https://bible.helloao.org/api/${encodeURIComponent(remoteId)}/${encodeURIComponent(bookId)}/${chapter}.simple.json`,
      { signal: AbortSignal.timeout(9000) }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      chapter?: {
        content?: Array<
          | { type: "heading"; text?: string }
          | { type: "verse"; number?: number; text?: string }
          | { type: string }
        >;
      };
    };
    const content = data.chapter?.content;
    if (!Array.isArray(content)) return null;

    const verses: VerseEntry[] = [];
    let pendingHeading: string | undefined;
    for (const item of content) {
      if (item.type === "heading" && "text" in item && item.text) {
        pendingHeading = item.text.trim();
      } else if (item.type === "verse" && "number" in item && typeof item.number === "number" && "text" in item && item.text) {
        verses.push({
          verse: item.number,
          verseKey: `${bookId}.${chapter}.${item.number}`,
          text: item.text.replace(/\s+/g, " ").trim(),
          ...(pendingHeading ? { sectionHeading: pendingHeading } : {}),
        });
        pendingHeading = undefined;
      }
    }
    return verses.length > 0 ? verses : null;
  } catch {
    return null;
  }
}

async function getChapterVerses(
  translationId: string,
  bookSlug: string,
  chapter: number
): Promise<{ verses: VerseEntry[]; sourceNote: string; requiresLicenseOrImport?: boolean }> {
  const book = findBookBySlugOrQuery(bookSlug) || CANON_66.find((b) => b.id === "JHN")!;
  const key = `${translationId}:${book.id}:${chapter}`;

  if (chapterFetchCache.has(key)) {
    return { verses: chapterFetchCache.get(key)!, sourceNote: "Cached Chapter" };
  }

  // 1. Open-licensed full-chapter fetch via HelloAO across all supported EN & ML editions
  const helloCfg = HELLOAO_MAP[translationId];
  if (helloCfg) {
    const remoteVerses = await fetchHelloAoChapter(helloCfg.remoteId, book.id, chapter);
    if (remoteVerses && remoteVerses.length > 0) {
      chapterFetchCache.set(key, remoteVerses);
      return { verses: remoteVerses, sourceNote: helloCfg.label };
    }
  }

  // 2. Fallback for Public Domain English chapters via bible-api.com
  const apiTrans = BIBLE_API_TRANS_MAP[translationId];
  if (apiTrans) {
    try {
      const resp = await fetch(
        `https://bible-api.com/${book.apiName}+${chapter}?translation=${apiTrans}`,
        { signal: AbortSignal.timeout(8000) }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          verses?: Array<{ verse: number; text: string }>;
        };
        if (Array.isArray(data.verses) && data.verses.length > 0) {
          const parsed: VerseEntry[] = data.verses.map((v) => ({
            verse: v.verse,
            verseKey: `${book.id}.${chapter}.${v.verse}`,
            text: v.text.replace(/\s+/g, " ").trim(),
          }));
          chapterFetchCache.set(key, parsed);
          return { verses: parsed, sourceNote: `bible-api.com (${apiTrans.toUpperCase()})` };
        }
      }
    } catch {
      // Fall through to local curated corpus below
    }
  }

  // 3. Verified local curated corpus fallback
  if (CURATED_CHAPTERS[key]) {
    return { verses: CURATED_CHAPTERS[key], sourceNote: "Verified Local Corpus" };
  }

  return { verses: [], sourceNote: "Not available offline yet" };
}

// Endpoint: Fetch chapter in 1 or more translations (supports parallel reading)
app.get("/api/bible/chapter", async (req, res) => {
  const bookParam = String(req.query.book || "john");
  const chapter = Math.max(1, parseInt(String(req.query.chapter || "4"), 10) || 1);
  const versions = String(req.query.versions || "en-web")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const book = findBookBySlugOrQuery(bookParam);
  if (!book) {
    res.status(404).json({ error: "Book not found" });
    return;
  }

  const safeChapter = Math.min(chapter, book.chapterCount);
  const results: Record<
    string,
    { verses: VerseEntry[]; sourceNote: string; requiresLicenseOrImport?: boolean }
  > = {};

  await Promise.all(
    versions.map(async (vId) => {
      results[vId] = await getChapterVerses(vId, book.slug, safeChapter);
    })
  );

  const hasAnyVerses = Object.values(results).some((r) => r.verses.length > 0);
  if (hasAnyVerses) {
    res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
  }

  res.json({
    book,
    chapter: safeChapter,
    translations: results,
  });
});

// Endpoint: Grounded AI Bible Study Mentor via Gemini API
app.post("/api/study/generate", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets. Please add a Gemini API key to run AI Study Synthesis.",
    });
    return;
  }

  const {
    entryType = "passage",
    queryOrRef = "JHN.4.14",
    translationId = "en-web",
    studyLanguage = "en",
    depth = "comprehensive",
  } = req.body as {
    entryType?: string;
    queryOrRef?: string;
    translationId?: string;
    studyLanguage?: "en" | "ml";
    depth?: "comprehensive" | "concise";
  };

  const trimmedQuery = queryOrRef.trim();
  if (!trimmedQuery) {
    res.status(400).json({ error: "Please enter a passage, character, place, topic, or question." });
    return;
  }

  const cacheKey = `study:${entryType}:${trimmedQuery.toLowerCase()}:${translationId}:${studyLanguage}:${depth}`;
  const cachedStudy = studyAiCache.get(cacheKey);
  if (cachedStudy) {
    res.json({ study: cachedStudy, cached: true });
    return;
  }

  // Gather grounded context from local verified records (non-blocking 1800ms cap on external chapter API)
  const keys = trimmedQuery
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-Z0-9]{3}\.\d+\.\d+$/.test(s));

  const matchedVerses: string[] = [];
  if (keys.length > 0) {
    const firstKey = keys[0];
    const [bId, chStr] = firstKey.split(".");
    const book = CANON_66.find((b) => b.id === bId);
    if (book) {
      const chNum = parseInt(chStr, 10);
      const localKey = `${translationId}:${book.id}:${chNum}`;
      const localVerses = chapterFetchCache.get(localKey) || CURATED_CHAPTERS[localKey];
      const verses =
        localVerses ??
        (await Promise.race([
          getChapterVerses(translationId, book.slug, chNum).then((r) => r.verses),
          new Promise<VerseEntry[]>((resolve) => setTimeout(() => resolve([]), 1800)),
        ]));
      for (const v of verses) {
        if (keys.includes(v.verseKey)) {
          matchedVerses.push(`${v.verseKey}: ${v.text}`);
        }
      }
    }
  }

  const matchedWords = ORIGINAL_WORDS_DATA.filter((w) => keys.includes(w.verseKey));
  const matchedCrossRefs = CROSS_REFERENCES_DATA.filter((xr) => keys.includes(xr.fromVerseKey));
  const qLower = trimmedQuery.toLowerCase();
  const matchedPlaces = PLACES_DATA.filter(
    (p) =>
      p.keyVerses.some((kv) => keys.includes(kv)) ||
      p.ancientNameEn.toLowerCase().includes(qLower)
  );
  const matchedChars = CHARACTERS_DATA.filter(
    (c) =>
      c.keyRefs.some((kr) => keys.includes(kr)) ||
      c.nameEn.toLowerCase().includes(qLower)
  );

  const ai = createGeminiClient(apiKey);
  const isConcise = depth === "concise";

  const systemInstruction = `You are the SBN BIBLE Study Mentor.
STRICT ACCURACY & EPISTEMIC RULES:
1. Quote biblical text ONLY from verifiedVerses when provided; never invent or fabricate verse numbers or quotations.
2. Never invent Strong's numbers, Hebrew/Greek lemmas, archaeological discoveries, or academic citations.
3. Explicitly tag epistemicStatus using ONLY: "Biblical Text", "Historical Fact", "Archaeological Evidence", "Scholarly Consensus", "Scholarly Disagreement", "Traditional View", "Uncertain Identification", or "AI Synthesis".
4. Present differing Christian views fairly without overstating speculation.
5. Write ALL text fluently in ${studyLanguage === "ml" ? "Malayalam (മലയാളം)" : "English"}.
6. Depth: ${isConcise ? "QUICK/CONCISE — 1 crisp high-insight sentence per field; 2 keyWords, 2 majorInterpretations, 2 crossReferences, 2 theologicalInsights, 2 practicalSteps, 2 references." : "DETAILED — 2 rich, focused sentences per field; 2–3 keyWords, 2 majorInterpretations, 3 crossReferences, 3 theologicalInsights, 3 practicalSteps, 2–3 references."}`;

  const groundedPayload = JSON.stringify({
    entryType,
    queryOrRef: trimmedQuery,
    translationId,
    studyLanguage,
    verifiedVerses: matchedVerses,
    verifiedOriginalWords: matchedWords.slice(0, 6),
    verifiedCrossReferences: matchedCrossRefs.slice(0, 6),
    verifiedPlaces: matchedPlaces.slice(0, 3),
    verifiedCharacters: matchedChars.slice(0, 3),
  });

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      passageOrTopic: { type: Type.STRING },
      studyLanguage: { type: Type.STRING },
      translationUsed: { type: Type.STRING },
      fiveQuestionLens: {
        type: Type.OBJECT,
        properties: {
          originalLanguageSays: { type: Type.STRING },
          originalAudienceUnderstood: { type: Type.STRING },
          oldTestamentConnection: { type: Type.STRING },
          revealsAboutJesus: { type: Type.STRING },
          howShouldThisChangeMe: { type: Type.STRING },
        },
        required: [
          "originalLanguageSays",
          "originalAudienceUnderstood",
          "oldTestamentConnection",
          "revealsAboutJesus",
          "howShouldThisChangeMe",
        ],
      },
      observation: {
        type: Type.OBJECT,
        properties: {
          who: { type: Type.STRING },
          what: { type: Type.STRING },
          when: { type: Type.STRING },
          where: { type: Type.STRING },
          why: { type: Type.STRING },
          how: { type: Type.STRING },
          keyWords: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                term: { type: Type.STRING },
                originalScript: { type: Type.STRING },
                transliteration: { type: Type.STRING },
                lexicalVsContextual: { type: Type.STRING },
                sourceLexicon: { type: Type.STRING },
              },
              required: ["term", "originalScript", "transliteration", "lexicalVsContextual", "sourceLexicon"],
            },
          },
          commandsPromisesWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ["who", "what", "when", "where", "why", "how", "keyWords", "commandsPromisesWarnings"],
      },
      historicalCulturalBackground: {
        type: Type.OBJECT,
        properties: {
          periodAndPolitics: { type: Type.STRING },
          customsAndDailyLife: { type: Type.STRING },
          originalAudienceUnderstanding: { type: Type.STRING },
          epistemicNote: { type: Type.STRING },
        },
        required: ["periodAndPolitics", "customsAndDailyLife", "originalAudienceUnderstanding", "epistemicNote"],
      },
      literaryContext: {
        type: Type.OBJECT,
        properties: {
          precedingAndFollowing: { type: Type.STRING },
          chapterAndBookPurpose: { type: Type.STRING },
          literaryGenreAndStructure: { type: Type.STRING },
        },
        required: ["precedingAndFollowing", "chapterAndBookPurpose", "literaryGenreAndStructure"],
      },
      interpretation: {
        type: Type.OBJECT,
        properties: {
          authorIntendedMeaning: { type: Type.STRING },
          difficultExpressions: { type: Type.ARRAY, items: { type: Type.STRING } },
          majorInterpretations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                viewpointName: { type: Type.STRING },
                summary: { type: Type.STRING },
                epistemicStatus: { type: Type.STRING },
              },
              required: ["viewpointName", "summary", "epistemicStatus"],
            },
          },
        },
        required: ["authorIntendedMeaning", "difficultExpressions", "majorInterpretations"],
      },
      crossReferences: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            reference: { type: Type.STRING },
            category: { type: Type.STRING },
            connectionStatus: { type: Type.STRING },
            explanation: { type: Type.STRING },
          },
          required: ["reference", "category", "connectionStatus", "explanation"],
        },
      },
      theologicalInsights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            doctrine: { type: Type.STRING },
            insight: { type: Type.STRING },
            attributedHistoricalVoice: { type: Type.STRING },
          },
          required: ["doctrine", "insight", "attributedHistoricalVoice"],
        },
      },
      practicalApplication: {
        type: Type.OBJECT,
        properties: {
          personal: { type: Type.STRING },
          familyAndChurch: { type: Type.STRING },
          examinationQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          practicalSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          suggestedPrayer: { type: Type.STRING },
        },
        required: ["personal", "familyAndChurch", "examinationQuestions", "practicalSteps", "suggestedPrayer"],
      },
      meditationAndMemorization: {
        type: Type.OBJECT,
        properties: {
          keyVerseRef: { type: Type.STRING },
          keyVerseText: { type: Type.STRING },
          importance: { type: Type.STRING },
          memorizationMethod: { type: Type.STRING },
          revisionSchedule: { type: Type.STRING },
        },
        required: ["keyVerseRef", "keyVerseText", "importance", "memorizationMethod", "revisionSchedule"],
      },
      references: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            authorOrOrg: { type: Type.STRING },
            reliabilityTier: { type: Type.STRING },
          },
          required: ["title", "authorOrOrg", "reliabilityTier"],
        },
      },
    },
    required: [
      "title",
      "passageOrTopic",
      "studyLanguage",
      "translationUsed",
      "fiveQuestionLens",
      "observation",
      "historicalCulturalBackground",
      "literaryContext",
      "interpretation",
      "crossReferences",
      "theologicalInsights",
      "practicalApplication",
      "meditationAndMemorization",
      "references",
    ],
  };

  try {
    const startMs = Date.now();
    const parsed = await runDeduplicated(cacheKey, () =>
      generateJsonWithRetry(
        (model, thinkingLevel) =>
          ai.models.generateContent({
            model,
            contents: `Generate an accurate inductive Bible study JSON from this context:\n${groundedPayload}`,
            config: {
              systemInstruction,
              ...(model === "gemini-3.1-flash-lite"
                ? {}
                : { thinkingConfig: { thinkingLevel } }),
              responseMimeType: "application/json",
              responseSchema,
            },
          }),
        "gemini-3.1-flash-lite"
      )
    );
    console.log(`[Study AI] synthesized "${trimmedQuery}" (${depth}) in ${Date.now() - startMs}ms`);
    const normalizedStudy = {
      title: String(parsed.title || trimmedQuery),
      passageOrTopic: String(parsed.passageOrTopic || trimmedQuery),
      studyLanguage: parsed.studyLanguage === "ml" || studyLanguage === "ml" ? "ml" : "en",
      translationUsed: String(parsed.translationUsed || translationId.toUpperCase()),
      fiveQuestionLens: {
        originalLanguageSays: String(parsed.fiveQuestionLens?.originalLanguageSays || ""),
        originalAudienceUnderstood: String(parsed.fiveQuestionLens?.originalAudienceUnderstood || ""),
        oldTestamentConnection: String(parsed.fiveQuestionLens?.oldTestamentConnection || ""),
        revealsAboutJesus: String(parsed.fiveQuestionLens?.revealsAboutJesus || ""),
        howShouldThisChangeMe: String(parsed.fiveQuestionLens?.howShouldThisChangeMe || ""),
      },
      observation: {
        who: String(parsed.observation?.who || ""),
        what: String(parsed.observation?.what || ""),
        when: String(parsed.observation?.when || ""),
        where: String(parsed.observation?.where || ""),
        why: String(parsed.observation?.why || ""),
        how: String(parsed.observation?.how || ""),
        keyWords: Array.isArray(parsed.observation?.keyWords) ? parsed.observation.keyWords : [],
        commandsPromisesWarnings: Array.isArray(parsed.observation?.commandsPromisesWarnings)
          ? parsed.observation.commandsPromisesWarnings
          : [],
      },
      historicalCulturalBackground: {
        periodAndPolitics: String(parsed.historicalCulturalBackground?.periodAndPolitics || ""),
        customsAndDailyLife: String(parsed.historicalCulturalBackground?.customsAndDailyLife || ""),
        originalAudienceUnderstanding: String(
          parsed.historicalCulturalBackground?.originalAudienceUnderstanding || ""
        ),
        epistemicNote: String(parsed.historicalCulturalBackground?.epistemicNote || ""),
      },
      literaryContext: {
        precedingAndFollowing: String(parsed.literaryContext?.precedingAndFollowing || ""),
        chapterAndBookPurpose: String(parsed.literaryContext?.chapterAndBookPurpose || ""),
        literaryGenreAndStructure: String(parsed.literaryContext?.literaryGenreAndStructure || ""),
      },
      interpretation: {
        authorIntendedMeaning: String(parsed.interpretation?.authorIntendedMeaning || ""),
        difficultExpressions: Array.isArray(parsed.interpretation?.difficultExpressions)
          ? parsed.interpretation.difficultExpressions
          : [],
        majorInterpretations: Array.isArray(parsed.interpretation?.majorInterpretations)
          ? parsed.interpretation.majorInterpretations
          : [],
      },
      crossReferences: Array.isArray(parsed.crossReferences) ? parsed.crossReferences : [],
      theologicalInsights: Array.isArray(parsed.theologicalInsights) ? parsed.theologicalInsights : [],
      practicalApplication: {
        personal: String(parsed.practicalApplication?.personal || ""),
        familyAndChurch: String(parsed.practicalApplication?.familyAndChurch || ""),
        examinationQuestions: Array.isArray(parsed.practicalApplication?.examinationQuestions)
          ? parsed.practicalApplication.examinationQuestions
          : [],
        practicalSteps: Array.isArray(parsed.practicalApplication?.practicalSteps)
          ? parsed.practicalApplication.practicalSteps
          : [],
        suggestedPrayer: String(parsed.practicalApplication?.suggestedPrayer || ""),
      },
      meditationAndMemorization: {
        keyVerseRef: String(parsed.meditationAndMemorization?.keyVerseRef || trimmedQuery),
        keyVerseText: String(parsed.meditationAndMemorization?.keyVerseText || ""),
        importance: String(parsed.meditationAndMemorization?.importance || ""),
        memorizationMethod: String(parsed.meditationAndMemorization?.memorizationMethod || ""),
        revisionSchedule: String(parsed.meditationAndMemorization?.revisionSchedule || ""),
      },
      references: Array.isArray(parsed.references) ? parsed.references : [],
    };
    studyAiCache.set(cacheKey, normalizedStudy);
    res.json({ study: normalizedStudy });
  } catch (err) {
    const classified = classifyGeminiError(err, "Failed to synthesize Bible study");
    res.status(classified.status).json({ error: classified.message });
  }
});

// Endpoint: AI-Assisted Biblical Patterns, Symbols & Deep Connections Research
app.post("/api/patterns/generate", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to run live AI Patterns & Connections research.",
    });
    return;
  }

  const {
    question = "",
    categoryId = "hidden_connections",
    studyLanguage = "en",
  } = req.body as {
    question?: string;
    categoryId?: string;
    studyLanguage?: "en" | "ml";
  };

  const trimmed = question.trim();
  if (!trimmed) {
    res.status(400).json({ error: "Please enter a biblical pattern, number, symbol, or connection question." });
    return;
  }

  const cacheKey = `pattern:${trimmed.toLowerCase()}:${categoryId}:${studyLanguage}`;
  const cachedPattern = patternAiCache.get(cacheKey);
  if (cachedPattern) {
    res.json({ patternStudy: cachedPattern, cached: true });
    return;
  }

  const qLower = trimmed.toLowerCase();
  const matchedChars = CHARACTERS_DATA.filter((c) =>
    qLower.includes(c.nameEn.toLowerCase()) || c.keyRefs.some((k) => qLower.includes(k.toLowerCase()))
  ).slice(0, 3);
  const matchedPlaces = PLACES_DATA.filter((p) =>
    qLower.includes(p.ancientNameEn.toLowerCase()) || p.keyVerses.some((k) => qLower.includes(k.toLowerCase()))
  ).slice(0, 3);
  const matchedWords = ORIGINAL_WORDS_DATA.filter(
    (w) =>
      qLower.includes(w.lexicalMeaningEn.toLowerCase()) ||
      qLower.includes(w.transliteration.toLowerCase())
  ).slice(0, 5);
  const matchedCrossRefs = CROSS_REFERENCES_DATA.filter(
    (xr) =>
      qLower.includes(xr.explanationEn.toLowerCase().slice(0, 12)) ||
      xr.toRefLabelEn.toLowerCase().split(" ").some((tok) => tok.length > 3 && qLower.includes(tok))
  ).slice(0, 5);

  const ai = createGeminiClient(apiKey);
  const isMl = studyLanguage === "ml";

  const systemInstruction = `You are the SBN BIBLE Biblical Patterns & Connections Research Engine.
BIBLICAL INTEGRITY RULES:
1. Scripture is primary authority. Cite real book, chapter, and verse references. Never fabricate verses, Strong's numbers, or archaeology.
2. Do NOT assign mystical meanings to numbers without biblical evidence. Note IMPORTANT DIFFERENCES alongside shared motifs.
3. Classify evidence using ONLY: "Explicit Biblical Teaching", "Strong Biblical Connection", "Recurring Biblical Pattern", "Theological Interpretation", or "Debated or Speculative Connection".
4. categoryId must be one of: "numbers", "themes", "symbols", "events", "prophecies", "characters", "locations", "periods", "contrasts", "hidden_connections".
5. testamentScope must be: "OT & NT", "OT", or "NT".
6. Write ALL narrative prose naturally in ${isMl ? "Malayalam (മലയാളം), keeping bookSlug in lowercase English (e.g. 'genesis', 'exodus', 'matthew')" : "English"}.
7. Keep output crisp and structured (1–2 insightful sentences per field; 3–4 bibleReferences, 2 individualEventStudies, 3 passageConnections, 2 originalLanguageStudy, 2 differentInterpretations, 3–4 timelineNodes, 2 diagramSteps) so JSON finishes rapidly and completely.`;

  // Request prose strictly in the active language so we halve token output and double response speed
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      categoryId: { type: Type.STRING },
      testamentScope: { type: Type.STRING },
      primaryEvidenceClass: { type: Type.STRING },
      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      introduction: {
        type: Type.OBJECT,
        properties: {
          ...(isMl
            ? {
                titleMl: { type: Type.STRING },
                centralQuestionMl: { type: Type.STRING },
                shortIntroMl: { type: Type.STRING },
              }
            : {
                titleEn: { type: Type.STRING },
                centralQuestionEn: { type: Type.STRING },
                shortIntroEn: { type: Type.STRING },
              }),
          whyImportant: { type: Type.STRING },
          mainPassageRef: { type: Type.STRING },
          mainPassageBookSlug: { type: Type.STRING },
          mainPassageChapter: { type: Type.INTEGER },
          mainPassageVerse: { type: Type.INTEGER },
        },
        required: [
          isMl ? "titleMl" : "titleEn",
          isMl ? "centralQuestionMl" : "centralQuestionEn",
          isMl ? "shortIntroMl" : "shortIntroEn",
          "whyImportant",
          "mainPassageRef",
          "mainPassageBookSlug",
          "mainPassageChapter",
        ],
      },
      bibleReferences: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            bookSlug: { type: Type.STRING },
            chapter: { type: Type.INTEGER },
            verseStart: { type: Type.INTEGER },
            referenceLabel: { type: Type.STRING },
            testament: { type: Type.STRING },
            chronologicalStage: { type: Type.STRING },
            ...(isMl
              ? { malayalamText: { type: Type.STRING }, explanationMl: { type: Type.STRING } }
              : { englishText: { type: Type.STRING }, explanationEn: { type: Type.STRING } }),
          },
          required: [
            "bookSlug",
            "chapter",
            "verseStart",
            "referenceLabel",
            "testament",
            "chronologicalStage",
            isMl ? "malayalamText" : "englishText",
            isMl ? "explanationMl" : "explanationEn",
          ],
        },
      },
      individualEventStudies: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            ...(isMl ? { titleMl: { type: Type.STRING } } : { titleEn: { type: Type.STRING } }),
            reference: { type: Type.STRING },
            bookSlug: { type: Type.STRING },
            chapter: { type: Type.INTEGER },
            verse: { type: Type.INTEGER },
            whatHappened: { type: Type.STRING },
            whoInvolved: { type: Type.STRING },
            whenAndWhere: { type: Type.STRING },
            historicalSituation: { type: Type.STRING },
            whyItHappened: { type: Type.STRING },
            aftermath: { type: Type.STRING },
            originalAudienceUnderstood: { type: Type.STRING },
            immediateContextTeaching: { type: Type.STRING },
          },
          required: [
            isMl ? "titleMl" : "titleEn",
            "reference",
            "bookSlug",
            "chapter",
            "whatHappened",
            "whoInvolved",
            "whenAndWhere",
            "immediateContextTeaching",
          ],
        },
      },
      passageConnections: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            eventOrOccurrence: { type: Type.STRING },
            reference: { type: Type.STRING },
            testament: { type: Type.STRING },
            sharedThemeOrPattern: { type: Type.STRING },
            importantDifferences: { type: Type.STRING },
            connectionToCentralTopic: { type: Type.STRING },
            broaderNarrativeSignificance: { type: Type.STRING },
            evidenceClass: { type: Type.STRING },
          },
          required: [
            "eventOrOccurrence",
            "reference",
            "testament",
            "sharedThemeOrPattern",
            "importantDifferences",
            "connectionToCentralTopic",
            "evidenceClass",
          ],
        },
      },
      originalLanguageStudy: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            originalWord: { type: Type.STRING },
            language: { type: Type.STRING },
            strongsId: { type: Type.STRING },
            transliteration: { type: Type.STRING },
            pronunciation: { type: Type.STRING },
            meaning: { type: Type.STRING },
            usageInPassage: { type: Type.STRING },
            otherOccurrences: { type: Type.STRING },
            lexicalSource: { type: Type.STRING },
          },
          required: ["originalWord", "language", "transliteration", "meaning", "usageInPassage"],
        },
      },
      historicalCulturalBackground: {
        type: Type.OBJECT,
        properties: {
          historicalPeriod: { type: Type.STRING },
          culturalCustoms: { type: Type.STRING },
          religiousPractices: { type: Type.STRING },
          politicalSituation: { type: Type.STRING },
          geography: { type: Type.STRING },
          originalAudience: { type: Type.STRING },
          archaeologicalEvidence: { type: Type.STRING },
        },
        required: ["historicalPeriod", "culturalCustoms", "originalAudience", "archaeologicalEvidence"],
      },
      theologicalSignificance: {
        type: Type.OBJECT,
        properties: {
          godsCharacter: { type: Type.STRING },
          godsPromises: { type: Type.STRING },
          humanNature: { type: Type.STRING },
          sinAndObedience: { type: Type.STRING },
          faithAndSalvation: { type: Type.STRING },
          jesusChrist: { type: Type.STRING },
          holySpirit: { type: Type.STRING },
          redemptivePlan: { type: Type.STRING },
          oldAndNewTestaments: { type: Type.STRING },
        },
        required: ["godsCharacter", "faithAndSalvation", "jesusChrist", "redemptivePlan", "oldAndNewTestaments"],
      },
      importantConnections: {
        type: Type.OBJECT,
        properties: {
          originalLanguageSays: { type: Type.STRING },
          originalAudienceUnderstood: { type: Type.STRING },
          connectsToOldTestament: { type: Type.STRING },
          revealsAboutJesus: { type: Type.STRING },
          howShouldThisChangeMe: { type: Type.STRING },
        },
        required: [
          "originalLanguageSays",
          "originalAudienceUnderstood",
          "connectsToOldTestament",
          "revealsAboutJesus",
          "howShouldThisChangeMe",
        ],
      },
      differentInterpretations: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            viewpointName: { type: Type.STRING },
            traditionOrSchool: { type: Type.STRING },
            biblicalReasoning: { type: Type.STRING },
            evidenceClass: { type: Type.STRING },
          },
          required: ["viewpointName", "traditionOrSchool", "biblicalReasoning", "evidenceClass"],
        },
      },
      practicalApplication: {
        type: Type.OBJECT,
        properties: {
          personalSpiritualLessons: { type: Type.STRING },
          faithAndChristianLiving: { type: Type.STRING },
          practicalApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
          reflectionQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          prayerPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyVerseForMeditationRef: { type: Type.STRING },
          keyVerseForMeditationText: { type: Type.STRING },
        },
        required: [
          "personalSpiritualLessons",
          "faithAndChristianLiving",
          "practicalApplications",
          "reflectionQuestions",
          "prayerPoints",
          "keyVerseForMeditationRef",
          "keyVerseForMeditationText",
        ],
      },
      summary: {
        type: Type.OBJECT,
        properties: {
          mainDiscovery: { type: Type.STRING },
          mostImportantConnections: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyReferences: { type: Type.ARRAY, items: { type: Type.STRING } },
          clearlyTaughtByScripture: { type: Type.STRING },
          interpretiveOrUncertain: { type: Type.STRING },
        },
        required: [
          "mainDiscovery",
          "mostImportantConnections",
          "keyReferences",
          "clearlyTaughtByScripture",
          "interpretiveOrUncertain",
        ],
      },
      visualData: {
        type: Type.OBJECT,
        properties: {
          dotGridMotif: { type: Type.STRING },
          visualCaption: { type: Type.STRING },
          otCount: { type: Type.INTEGER },
          ntCount: { type: Type.INTEGER },
          timelineNodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                reference: { type: Type.STRING },
                testament: { type: Type.STRING },
                era: { type: Type.STRING },
                note: { type: Type.STRING },
                bookSlug: { type: Type.STRING },
                chapter: { type: Type.INTEGER },
                verse: { type: Type.INTEGER },
              },
              required: ["label", "reference", "testament", "bookSlug", "chapter"],
            },
          },
          diagramSteps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                otAnchor: { type: Type.STRING },
                bridgeLabel: { type: Type.STRING },
                ntAnchor: { type: Type.STRING },
                evidenceClass: { type: Type.STRING },
              },
              required: ["stage", "otAnchor", "bridgeLabel", "ntAnchor", "evidenceClass"],
            },
          },
        },
        required: ["dotGridMotif", "visualCaption", "otCount", "ntCount", "timelineNodes", "diagramSteps"],
      },
    },
    required: [
      "categoryId",
      "testamentScope",
      "primaryEvidenceClass",
      "introduction",
      "bibleReferences",
      "individualEventStudies",
      "passageConnections",
      "originalLanguageStudy",
      "historicalCulturalBackground",
      "theologicalSignificance",
      "importantConnections",
      "differentInterpretations",
      "practicalApplication",
      "summary",
      "visualData",
    ],
  };

  try {
    const startMs = Date.now();
    const study = await runDeduplicated(cacheKey, async () => {
      const raw = await generateJsonWithRetry(
        (model, thinkingLevel) =>
          ai.models.generateContent({
            model,
            contents: `Generate a structured Biblical Patterns & Connections study JSON for:
${JSON.stringify({
  question: trimmed,
  preferredCategoryId: categoryId,
  studyLanguage,
  groundedContext: {
    characters: matchedChars.map((c) => ({ name: c.nameEn, refs: c.keyRefs })),
    places: matchedPlaces.map((p) => ({ name: p.ancientNameEn, modern: p.modernName, refs: p.keyVerses })),
    originalWords: matchedWords.slice(0, 4),
    crossRefs: matchedCrossRefs.slice(0, 4),
  },
})}

Pick dotGridMotif from: "number_forty", "number_seven", "number_twelve", "wilderness", "creation", "water", "lamb", "crossing", "servant", "covenant_bridge", "sanctuary", "three_days", "contrast_scales", "eden_city", "scroll_pattern".`,
            config: {
              systemInstruction,
              ...(model === "gemini-3.1-flash-lite"
                ? {}
                : { thinkingConfig: { thinkingLevel } }),
              responseMimeType: "application/json",
              responseSchema,
            },
          }),
        "gemini-3.1-flash-lite"
      );
      console.log(`[Patterns AI] synthesized "${trimmed}" in ${Date.now() - startMs}ms`);
      return normalizePatternStudy(raw, trimmed, categoryId, studyLanguage);
    });

    patternAiCache.set(cacheKey, study);
    res.json({ patternStudy: study });
  } catch (err) {
    const classified = classifyGeminiError(err, "Failed to synthesize Biblical Pattern study");
    res.status(classified.status).json({ error: classified.message });
  }
});

// Endpoint: Expose runtime Maps JS key configured in Secrets/env for <APIProvider>
app.get("/api/maps/config", (_req, res) => {
  const apiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    "";
  res.json({ apiKey });
});

// Endpoint: Real-world place & geographic grounding via Gemini 4 Hydrogen + Google Maps tool
app.post("/api/maps/grounding", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets.",
    });
    return;
  }

  const {
    query = "",
    placeName = "",
    lat,
    lng,
    language = "en",
  } = req.body as {
    query?: string;
    placeName?: string;
    lat?: number;
    lng?: number;
    language?: "en" | "ml";
  };

  if (!query.trim() && !placeName.trim()) {
    res.status(400).json({ error: "Please provide a location query or place name." });
    return;
  }

  const hasCoords =
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    typeof lng === "number" &&
    Number.isFinite(lng);

  const cacheKey = `maps:${placeName.trim().toLowerCase()}:${query.trim().toLowerCase()}:${language}:${hasCoords ? `${lat!.toFixed(2)},${lng!.toFixed(2)}` : ""}`;
  const cachedMaps = mapsAiCache.get(cacheKey);
  if (cachedMaps) {
    res.json({ ...cachedMaps, cached: true });
    return;
  }

  const ai = createGeminiClient(apiKey);
  const promptText =
    language === "ml"
      ? `${query.trim() || `${placeName} — ആധുനിക ചരിത്രപരമായ സ്ഥലങ്ങളും സമീപ പുരാവസ്തു കേന്ദ്രങ്ങളും സംക്ഷിപ്തമായി വിവരിക്കുക.`} ദയവായി മലയാളത്തിൽ വ്യക്തവും ചുരുക്കവുമായ മറുപടി നൽകുക.`
      : query.trim() ||
        `Provide a concise, accurate geographical and archaeological visitor overview for ${placeName}, including notable nearby historic landmarks and current setting.`;

  try {
    const result = await runDeduplicated(cacheKey, async () => {
      const callMaps = (model: string, withMapsTool: boolean) =>
        ai.models.generateContent({
          model,
          contents: promptText,
          config: {
            ...(withMapsTool ? { tools: [{ googleMaps: {} }] } : {}),
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            ...(withMapsTool && hasCoords
              ? {
                  toolConfig: {
                    retrievalConfig: {
                      latLng: {
                        latitude: lat!,
                        longitude: lng!,
                      },
                    },
                  },
                }
              : {}),
          },
        });

      let response;
      try {
        response = await callMaps("gemini-4-hydrogen", true);
      } catch (primaryErr) {
        if (isFatalAuthOrArgError(primaryErr)) throw primaryErr;
        response = await callMaps("gemini-3.1-flash-lite", true);
      }

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const mapsLinks: Array<{
        title: string;
        uri: string;
        placeId?: string;
        reviewSnippets?: string[];
      }> = [];

      for (const chunk of rawChunks as Array<{
        maps?: {
          title?: string;
          uri?: string;
          placeId?: string;
          placeAnswerSources?: {
            reviewSnippets?: Array<{ content?: string; text?: string } | string>;
          };
        };
      }>) {
        if (chunk.maps?.uri) {
          const rawSnippets = chunk.maps.placeAnswerSources?.reviewSnippets ?? [];
          const reviewSnippets = rawSnippets
            .map((s) => (typeof s === "string" ? s : s.content || s.text || ""))
            .filter(Boolean)
            .slice(0, 3);

          mapsLinks.push({
            title: chunk.maps.title || chunk.maps.uri,
            uri: chunk.maps.uri,
            placeId: chunk.maps.placeId,
            reviewSnippets: reviewSnippets.length > 0 ? reviewSnippets : undefined,
          });
        }
      }

      return {
        summary: (response.text ?? "").trim(),
        mapsLinks,
      };
    });

    mapsAiCache.set(cacheKey, result);
    res.json(result);
  } catch (err) {
    const classified = classifyGeminiError(err, "Maps grounding request failed");
    res.status(classified.status).json({
      error: classified.message,
      status: classified.status === 429 ? "RESOURCE_EXHAUSTED" : "ERROR",
    });
  }
});

// Endpoint: Speech-to-text microphone audio transcription via gemini-3.5-transcribe
app.post("/api/audio/transcribe", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets.",
    });
    return;
  }

  const {
    audioBase64 = "",
    mimeType = "audio/webm",
    languageHint = "en",
  } = req.body as {
    audioBase64?: string;
    mimeType?: string;
    languageHint?: "en" | "ml";
  };

  if (!audioBase64.trim()) {
    res.status(400).json({ error: "No audio recording payload provided." });
    return;
  }

  const normalizedMime = mimeType.split(";")[0].trim() || "audio/webm";
  const ai = createGeminiClient(apiKey);

  try {
    const promptInstruction =
      languageHint === "ml"
        ? "Transcribe this audio accurately. It may contain Malayalam or English biblical terms, book names, verse numbers, or study questions. Output only the clean transcript text without extra commentary."
        : "Transcribe this audio accurately. It may contain English or Malayalam biblical terms, book names, verse references, place names, or study notes. Output only the clean transcript text without extra commentary.";

    const response = await ai.models.generateContent({
      model: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMime,
              data: audioBase64,
            },
          },
          { text: promptInstruction },
        ],
      },
    });

    res.json({
      transcript: (response.text ?? "").trim(),
    });
  } catch (err) {
    const classified = classifyGeminiError(err, "Audio transcription failed");
    res.status(classified.status).json({ error: classified.message });
  }
});

// Endpoint: Animate an uploaded/selected still photo into video via Gemini Interactions API (gemini-omni-1.2-flash)
app.post("/api/video/animate", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error:
        "GEMINI_API_KEY is not configured in Settings > Secrets. Video generation with Gemini Omni Flash requires a paid Gemini API key.",
    });
    return;
  }

  const validation = validateVideoAnimationRequest(req.body ?? {});
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const ai = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      timeout: 310000,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  try {
    const interaction = await ai.interactions.create(
      {
        model: "gemini-omni-1.2-flash",
        input: [
          {
            type: "image",
            mime_type: validation.mimeType,
            data: validation.imageBase64,
          },
          {
            type: "text",
            text: validation.prompt,
          },
        ],
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: "video",
          aspect_ratio: validation.aspectRatio,
        },
      },
      { timeout: 300000 }
    );

    const videoPart = interaction.output_video;
    if (videoPart?.data) {
      const mimeType = videoPart.mime_type || "video/mp4";
      res.json({
        videoDataUrl: `data:${mimeType};base64,${videoPart.data}`,
        mimeType,
        aspectRatio: validation.aspectRatio,
      });
      return;
    }

    if (videoPart?.uri) {
      const mimeType = videoPart.mime_type || "video/mp4";
      res.json({
        videoUri: videoPart.uri,
        mimeType,
        aspectRatio: validation.aspectRatio,
      });
      return;
    }

    res.status(502).json({
      error: "Video generation completed without a playable video output.",
    });
  } catch (err) {
    const classified = classifyGeminiError(err, "Video generation failed");
    res.status(classified.status).json({ error: classified.message });
  }
});

// Endpoint: AI Visual & Everyday Explainer for Biblical Measures
app.post("/api/measures/explain", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets. Add a Gemini API key to use AI Measures Explanations.",
    });
    return;
  }

  const validation = validateMeasureExplainRequest(req.body ?? {});
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const reqVal = validation.value;
  const cacheKey = `measure:${reqVal.unitId}:${reqVal.qty}:${reqVal.locale}:${reqVal.question.toLowerCase()}`;
  const cached = measuresAiCache.get(cacheKey);
  if (cached) {
    res.json({ explanation: cached, cached: true });
    return;
  }

  const unit = MEASUREMENTS_DATA.find((m) => m.id === reqVal.unitId);
  const groundedPayload = buildMeasureExplainPrompt(reqVal, unit);
  const isMl = reqVal.locale === "ml";

  const systemInstruction = `You are a friendly, vivid teacher helping an everyday Bible reader picture biblical weights, lengths, coins, jars, and times clearly in real life.
GUIDELINES:
1. Keep language super clear, warm, concrete, and jargon-free so even a 12-year-old or first-time reader immediately pictures the scale.
2. Anchor your analogies to ordinary objects around a home, grocery store, kitchen, sports field, or a single day's honest wage.
3. Ground historical numbers accurately using the provided context (do not invent fake conversions). Note clearly when historical standards varied slightly.
4. Write ALL fields naturally in ${isMl ? "simple, clear everyday Malayalam (മലയാളം)" : "plain everyday English"}.
5. Keep output concise: simpleAnswer (2-3 sentences), visualPicture (1-2 vivid sentences), realLifeAnalogies (3 crisp single-line comparisons), bibleMeaningNote (1-2 sentences), quickQuizTip (1 memorable fact).`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      simpleAnswer: { type: Type.STRING },
      visualPicture: { type: Type.STRING },
      realLifeAnalogies: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      bibleMeaningNote: { type: Type.STRING },
      quickQuizTip: { type: Type.STRING },
    },
    required: [
      "simpleAnswer",
      "visualPicture",
      "realLifeAnalogies",
      "bibleMeaningNote",
      "quickQuizTip",
    ],
  };

  try {
    const startMs = Date.now();
    const explainClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 45000,
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    const parsed = await runDeduplicated(cacheKey, () =>
      generateJsonWithRetry(
        (model, thinkingLevel) =>
          explainClient.models.generateContent({
            model,
            contents: `Explain this biblical measurement simply and visually in JSON:\n${groundedPayload}`,
            config: {
              systemInstruction,
              ...(model === "gemini-3.1-flash-lite"
                ? {}
                : { thinkingConfig: { thinkingLevel } }),
              responseMimeType: "application/json",
              responseSchema,
            },
          }),
        "gemini-3.1-flash-lite"
      )
    );
    console.log(`[Measures AI] explained ${reqVal.unitId} in ${Date.now() - startMs}ms`);
    const normalized = normalizeMeasureAiResponse(parsed, reqVal.unitName);
    measuresAiCache.set(cacheKey, normalized);
    res.json({ explanation: normalized });
  } catch (err) {
    const classified = classifyGeminiError(err, "Failed to generate measure explanation");
    res.status(classified.status).json({ error: classified.message });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use("/src/assets/images", express.static(path.resolve(__dirname, "src/assets/images")));
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`SBN BIBLE server running at http://localhost:${PORT}`);
  });
}

startServer();
