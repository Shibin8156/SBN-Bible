import "dotenv/config";
import express from "express";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { CANON_66, findBookBySlugOrQuery } from "./src/data/canon.ts";
import { CURATED_CHAPTERS } from "./src/data/scripture-corpus.ts";
import { ORIGINAL_WORDS_DATA } from "./src/data/original-words.ts";
import { CROSS_REFERENCES_DATA } from "./src/data/cross-references.ts";
import { CHARACTERS_DATA, PLACES_DATA } from "./src/data/encyclopedia.ts";
import type { VerseEntry } from "./src/types/bible.ts";
import type { PatternStudy } from "./src/types/patterns.ts";
import { validateVideoAnimationRequest } from "./src/lib/video-animate.ts";
import { MEASUREMENTS_DATA } from "./src/data/measurements.ts";
import {
  buildMeasureExplainPrompt,
  normalizeMeasureAiResponse,
  validateMeasureExplainRequest,
  type MeasureAiExplainResponse,
} from "./src/lib/measures-ai.ts";
import {
  buildPatternFullSchema,
  normalizePatternStudy,
  normalizeStudyResult,
} from "./src/lib/generative-study-schemas.ts";
import { parsePartialTopLevelObject } from "./src/lib/partial-json.ts";
import {
  formatPassageDisplay,
  isVerseInSelection,
  parsePassageRefOrRange,
} from "./src/lib/passage-selection.ts";
import {
  buildBundleVersion,
} from "./src/lib/offline-helpers.ts";
import {
  getSongDetailById,
  getSongsCatalogIndexAsync,
  searchSongsIndex,
} from "./src/lib/songs-store.ts";
import {
  applyRemoteProjectorCommand,
  normalizeProjectorState,
  sanitizeProjectorRoomId,
  type ProjectorRemoteCommand,
  type ProjectorState,
} from "./src/lib/projector-sync.ts";
import {
  searchBibleVerses,
  type BibleSearchScope,
} from "./src/lib/bible-search.ts";
import {
  getLocalCorpusChapterAsync,
  loadBibleSearchIndexAsync,
} from "./src/lib/bible-search-store.ts";
import { getGodlyMalayalamChapter } from "./src/lib/godly-bible-store.ts";
import { getFbiChapter } from "./src/lib/fbi-bible-store.ts";
import { getNkjvChapter } from "./src/lib/nkjv-bible-store.ts";
import { parseApiBibleChapterPayload } from "./src/lib/bsi-bible-parser.ts";
import { getDeepRelatedVerses } from "./src/lib/cross-ref-store.ts";
import {
  buildChapterAudioChunks,
  buildVerseNarrationStyle,
  CHAPTER_CHUNK_GAP_SECONDS,
  isDailyQuotaError,
  isRateLimitError,
  parseRetryDelayMs,
  stripWavHeaderIfPresent,
  validateChapterStreamQuery,
  validateTtsRequest,
  validateTtsStreamRequest,
  VERSE_MOOD_LABELS,
  wrapInt16PcmAsWav,
  type AudioBibleLanguage,
  type AudioReadingTone,
  type AudioVoiceId,
  type VerseMood,
} from "./src/lib/audio-bible.ts";
import {
  buildFallbackMapsLink,
  createToolCooldown,
  isQuotaOrRateLimitError,
} from "./src/lib/maps-grounding.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "25mb" }));

const geminiClientPool = new Map<string, GoogleGenAI>();

function createGeminiClient(apiKey: string, timeoutMs = 45000): GoogleGenAI {
  const poolKey = `${apiKey}:${timeoutMs}`;
  const existing = geminiClientPool.get(poolKey);
  if (existing) return existing;
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  geminiClientPool.set(poolKey, client);
  return client;
}

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
const audioGeminiClientPool = new Map<string, GoogleGenAI>();

function createAudioGeminiClient(apiKey: string, timeoutMs = 45000): GoogleGenAI {
  const poolKey = `${apiKey}:${timeoutMs}`;
  const existing = audioGeminiClientPool.get(poolKey);
  if (existing) return existing;
  const client = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  audioGeminiClientPool.set(poolKey, client);
  return client;
}

function writeNdjson(res: express.Response, payload: unknown): void {
  if (res.writableEnded) return;
  res.write(`${JSON.stringify(payload)}\n`);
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
const mapsAiCache = new TimedAiCache<{ summary: string; mapsLinks: any[]; fallback?: boolean }>(100);
const mapsAiFallbackCache = new TimedAiCache<{ summary: string; mapsLinks: any[]; fallback: true }>(100, 1000 * 60 * 15);
const mapsGroundingToolCooldown = createToolCooldown(1000 * 60 * 10);
const measuresAiCache = new TimedAiCache<MeasureAiExplainResponse>(120);
interface CachedTtsPayload {
  audioBase64: string;
  mimeType: string;
  mood: VerseMood;
  moodLabelEn: string;
  moodLabelMl: string;
  voice: string;
  model: string;
}
const ttsAudioCache = new TimedAiCache<CachedTtsPayload>(160, 1000 * 60 * 60 * 6);
interface CachedPcmStreamPayload {
  pcm: Buffer;
  mood: VerseMood;
  model?: string;
}
const ttsStreamPcmCache = new TimedAiCache<CachedPcmStreamPayload>(24, 1000 * 60 * 60 * 6);
// Keep lower-tier fallback audio in a short-lived cache so users automatically
// upgrade back to gemini-3.8-flash-tts once a temporary burst cooldown passes.
const ttsStreamFallbackPcmCache = new TimedAiCache<CachedPcmStreamPayload>(16, 1000 * 60 * 3);
const PRIMARY_TTS_MODELS = new Set(["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"]);
const TTS_DISK_CACHE_DIR = path.join(os.tmpdir(), "sbn-bible-tts-cache");
const TTS_DISK_CACHE_MAX_ENTRIES = 48;
const TTS_DISK_CACHE_MAX_BYTES = 8 * 1024 * 1024;
const ttsModelCooldownUntil = new Map<string, number>();

function isTtsModelCoolingDown(model: string): boolean {
  const until = ttsModelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    ttsModelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function markTtsModelCooldown(model: string, err: unknown): void {
  const daily = isDailyQuotaError(err);
  const cooldownMs = parseRetryDelayMs(err, daily ? 12 * 60 * 60 * 1000 : 30 * 1000);
  const until = Date.now() + cooldownMs;
  const already = ttsModelCooldownUntil.get(model) ?? 0;
  ttsModelCooldownUntil.set(model, Math.max(already, until));
  if (already < Date.now()) {
    const mins = Math.round(cooldownMs / 60000);
    console.warn(
      `[Audio TTS] ${model} rate-limited (${daily ? "daily quota" : "burst"}) — pausing for ~${mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${Math.max(1, mins)}m`} and falling back.`
    );
  }
}

function sanitizeCacheFileHash(cacheKey: string): string {
  return createHash("sha256").update(cacheKey).digest("hex").slice(0, 32);
}

function readTtsDiskCache(cacheKey: string): CachedPcmStreamPayload | null {
  try {
    const id = sanitizeCacheFileHash(cacheKey);
    const pcmPath = path.join(TTS_DISK_CACHE_DIR, `${id}.pcm`);
    const metaPath = path.join(TTS_DISK_CACHE_DIR, `${id}.json`);
    if (!fs.existsSync(pcmPath) || !fs.existsSync(metaPath)) return null;
    const pcm = fs.readFileSync(pcmPath);
    if (pcm.byteLength === 0) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8")) as {
      mood?: VerseMood;
      model?: string;
    };
    const mood: VerseMood = meta.mood && meta.mood in VERSE_MOOD_LABELS ? meta.mood : "narrative";
    return { pcm, mood, model: typeof meta.model === "string" ? meta.model : undefined };
  } catch {
    return null;
  }
}

function writeTtsDiskCache(cacheKey: string, payload: CachedPcmStreamPayload): void {
  try {
    if (payload.pcm.byteLength === 0 || payload.pcm.byteLength > TTS_DISK_CACHE_MAX_BYTES) return;
    fs.mkdirSync(TTS_DISK_CACHE_DIR, { recursive: true });
    const id = sanitizeCacheFileHash(cacheKey);
    const pcmPath = path.join(TTS_DISK_CACHE_DIR, `${id}.pcm`);
    const metaPath = path.join(TTS_DISK_CACHE_DIR, `${id}.json`);
    fs.writeFileSync(pcmPath, payload.pcm);
    fs.writeFileSync(metaPath, JSON.stringify({ mood: payload.mood, model: payload.model }));

    // Keep disk cache bounded (oldest files evicted first)
    const files = fs
      .readdirSync(TTS_DISK_CACHE_DIR)
      .filter((f) => f.endsWith(".pcm"))
      .map((f) => {
        const full = path.join(TTS_DISK_CACHE_DIR, f);
        return { id: f.slice(0, -4), mtimeMs: fs.statSync(full).mtimeMs };
      })
      .sort((a, b) => a.mtimeMs - b.mtimeMs);
    while (files.length > TTS_DISK_CACHE_MAX_ENTRIES) {
      const oldest = files.shift();
      if (!oldest) break;
      try {
        fs.unlinkSync(path.join(TTS_DISK_CACHE_DIR, `${oldest.id}.pcm`));
        fs.unlinkSync(path.join(TTS_DISK_CACHE_DIR, `${oldest.id}.json`));
      } catch {
        // Ignore eviction race
      }
    }
  } catch {
    // Cache writes are best-effort
  }
}

async function openGenerateContentTtsSseChunks(params: {
  apiKey: string;
  model: string;
  text: string;
  voice: AudioVoiceId;
  signal: AbortSignal;
}): Promise<AsyncGenerator<Buffer, void, unknown>> {
  const { apiKey, model, text, voice, signal } = params;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:streamGenerateContent?alt=sse`;
  const resp = await fetch(endpoint, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
      "User-Agent": "aistudio-build",
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voice,
            },
          },
        },
      },
    }),
  });

  if (!resp.ok || !resp.body) {
    const errText = await resp.text().catch(() => "");
    throw new Error(`${resp.status} ${errText.slice(0, 400)}`);
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();

  async function* iterate(): AsyncGenerator<Buffer, void, unknown> {
    let buffer = "";
    let checkedHeader = false;
    try {
      while (true) {
        if (signal.aborted) break;
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload) as {
              candidates?: Array<{
                content?: { parts?: Array<{ inlineData?: { data?: string } }> };
              }>;
            };
            const parts = parsed.candidates?.[0]?.content?.parts;
            if (!Array.isArray(parts)) continue;
            for (const part of parts) {
              const base64 = part?.inlineData?.data;
              if (!base64) continue;
              let chunk = Buffer.from(base64, "base64");
              if (!checkedHeader && chunk.length > 0) {
                checkedHeader = true;
                chunk = Buffer.from(stripWavHeaderIfPresent(chunk));
              }
              if (chunk.length > 0) yield chunk;
            }
          } catch {
            // Skip malformed partial SSE frame
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  return iterate();
}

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
  if (/RESOURCE_EXHAUSTED|"code":\s*429/i.test(msg)) return false;
  return /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|INVALID_ARGUMENT|"code":\s*(?:401|403)/i.test(
    msg
  );
}

function classifyGeminiError(err: unknown, fallbackMessage: string): {
  status: number;
  message: string;
} {
  const msg = err instanceof Error ? err.message : String(err || fallbackMessage);
  console.error("[Gemini AI Error]", msg);
  if (/RESOURCE_EXHAUSTED|"code":\s*429|\bstatus[^0-9]*429\b|rate-limit|rate exceeded|limit exceeded|quota/i.test(msg)) {
    if (isDailyQuotaError(err)) {
      return {
        status: 429,
        message: "Daily quota reached for this API key. Try again after reset or upgrade the key tier.",
      };
    }
    return {
      status: 429,
      message: "AI request limit reached right now. Please wait a few seconds and try again.",
    };
  }
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|FAILED_PRECONDITION|NOT_FOUND|"code":\s*(?:401|403|404)/i.test(msg)) {
    return {
      status: 403,
      message:
        "Video and paid-tier Gemini models require a valid paid Gemini API key in Settings > Secrets.",
    };
  }
  if (/UNAVAILABLE|503|504/i.test(msg)) {
    return {
      status: 503,
      message: "AI service is temporarily busy right now. Please try again in a moment.",
    };
  }
  if (/timeout|DEADLINE_EXCEEDED|ABORT/i.test(msg)) {
    return {
      status: 504,
      message: "The AI synthesis timed out while generating. Please try again.",
    };
  }
  if (/JSON|empty response|MAX_TOKENS|incomplete/i.test(msg)) {
    return {
      status: 502,
      message:
        "The AI research synthesis returned an incomplete draft. Please try again.",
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
      await new Promise((resolve) => setTimeout(resolve, 250 * (i + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI generation failed.");
}

async function streamJsonWithFallback(
  streamFn: (
    model: "gemini-3.1-flash-lite" | "gemini-4-hydrogen",
    thinkingLevel: ThinkingLevel
  ) => Promise<AsyncIterable<{ text?: string; candidates?: Array<{ finishReason?: string }> }>>,
  onPartial?: (partialObj: Record<string, any>, keyCount: number) => void
): Promise<Record<string, any>> {
  const plan: Array<{
    model: "gemini-3.1-flash-lite" | "gemini-4-hydrogen";
    thinkingLevel: ThinkingLevel;
  }> = [
    { model: "gemini-3.1-flash-lite", thinkingLevel: ThinkingLevel.LOW },
    { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
  ];

  let lastError: unknown;
  for (let i = 0; i < plan.length; i++) {
    const step = plan[i];
    let buffer = "";
    let lastKeyCount = 0;
    let finishReason: string | undefined;

    try {
      const iterable = await streamFn(step.model, step.thinkingLevel);
      for await (const chunk of iterable) {
        const textPart = chunk.text ?? "";
        if (chunk.candidates?.[0]?.finishReason) {
          finishReason = chunk.candidates[0].finishReason;
        }
        if (!textPart) continue;
        buffer += textPart;
        if (onPartial && (textPart.includes(",") || textPart.includes("}"))) {
          const partial = parsePartialTopLevelObject(buffer);
          if (partial && !partial.done && partial.keyCount > lastKeyCount) {
            lastKeyCount = partial.keyCount;
            onPartial(partial.object, partial.keyCount);
          }
        }
      }

      if (finishReason === "MAX_TOKENS" && (!buffer || !buffer.trim().endsWith("}"))) {
        throw new Error("Response truncated at MAX_TOKENS.");
      }
      return extractJsonObject(buffer);
    } catch (err) {
      lastError = err;
      console.warn(
        `[Gemini Stream ${step.model} attempt ${i + 1}/${plan.length}]:`,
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

const API_BIBLE_ENV_MAP: Record<string, { envKeys: string[]; label: string }> = {
  "ml-bsi": {
    envKeys: ["API_BIBLE_ML_MSV_ID", "API_BIBLE_MALOVBSI_ID"],
    label: "Bible Society of India via API.Bible",
  },
};

async function fetchApiBibleChapter(
  bibleId: string,
  apiKey: string,
  bookId: string,
  chapter: number
): Promise<VerseEntry[] | null> {
  try {
    const chapterId = `${bookId}.${chapter}`;
    const url =
      `https://api.scripture.api.bible/v1/bibles/${encodeURIComponent(bibleId)}/chapters/${encodeURIComponent(chapterId)}` +
      `?content-type=json&include-notes=false&include-titles=true&include-chapter-numbers=false&include-verse-numbers=true`;
    const resp = await fetch(url, {
      headers: {
        "api-key": apiKey,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!resp.ok) return null;
    const payload = await resp.json();
    const parsed = parseApiBibleChapterPayload(payload, bookId, chapter);
    return parsed.length > 0 ? parsed : null;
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

  const localCorpusVerses = await getLocalCorpusChapterAsync(__dirname, translationId, book.id, chapter);
  if (localCorpusVerses && localCorpusVerses.length > 0) {
    chapterFetchCache.set(key, localCorpusVerses);
    return {
      verses: localCorpusVerses,
      sourceNote:
        translationId === "ml-irvmal"
          ? "Local Corpus (IRVMAL CC BY-SA 4.0)"
          : "Local Corpus (WEB)",
    };
  }

  if (translationId === "ml-wp") {
    const godlyVerses = getGodlyMalayalamChapter(__dirname, book.id, chapter);
    if (godlyVerses && godlyVerses.length > 0) {
      chapterFetchCache.set(key, godlyVerses);
      return {
        verses: godlyVerses,
        sourceNote: "Local Bible-Database (Wordproject / GNU GPL v3)",
      };
    }
  }

  if (translationId === "ml-fbi") {
    const fbiVerses = getFbiChapter(__dirname, book.id, chapter);
    if (fbiVerses && fbiVerses.length > 0) {
      chapterFetchCache.set(key, fbiVerses);
      return {
        verses: fbiVerses,
        sourceNote: "FreeBiblesIndia Malayalam Open Bible (CC BY-SA 4.0)",
      };
    }
  }

  if (translationId === "en-nkjv") {
    const nkjvVerses = getNkjvChapter(__dirname, book.id, chapter);
    if (nkjvVerses && nkjvVerses.length > 0) {
      chapterFetchCache.set(key, nkjvVerses);
      return {
        verses: nkjvVerses,
        sourceNote: "Local Bundled Open Bible (NKJV)",
      };
    }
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

  // 2. Authorized server-side API.Bible proxy for licensed editions (e.g. BSI Malayalam Standard Version)
  const apiBibleCfg = API_BIBLE_ENV_MAP[translationId];
  if (apiBibleCfg) {
    const apiKey = process.env.API_BIBLE_KEY?.trim();
    const remoteBibleId = apiBibleCfg.envKeys
      .map((envKey) => process.env[envKey]?.trim())
      .find(Boolean);

    if (apiKey && remoteBibleId) {
      const licensedVerses = await fetchApiBibleChapter(remoteBibleId, apiKey, book.id, chapter);
      if (licensedVerses && licensedVerses.length > 0) {
        chapterFetchCache.set(key, licensedVerses);
        return { verses: licensedVerses, sourceNote: apiBibleCfg.label };
      }
    }

    return {
      verses: [],
      sourceNote: "Requires BSI License (API.Bible) or Local Import",
      requiresLicenseOrImport: true,
    };
  }

  // 3. Fallback for Public Domain English chapters via bible-api.com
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

  // 4. Verified local curated corpus fallback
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

// Endpoint: Full 66-book bilingual + Manglish Bible verse search (31,106 parallel verses)
app.get("/api/bible/search", async (req, res) => {
  const index = await loadBibleSearchIndexAsync(__dirname);
  if (!index) {
    res.status(503).json({ error: "Bible search index is unavailable." });
    return;
  }

  const query = String(req.query.q || "");
  const scopeRaw = String(req.query.scope || "all");
  const scope = (
    ["all", "ot", "nt", "gospels", "wisdom"].includes(scopeRaw) ? scopeRaw : "all"
  ) as BibleSearchScope;
  const bookSlug = req.query.book ? String(req.query.book) : undefined;
  const limit = Math.min(80, Math.max(1, parseInt(String(req.query.limit || "40"), 10) || 40));

  const result = searchBibleVerses(index, {
    query,
    scope,
    bookSlug,
    limit,
  });

  res.setHeader("Cache-Control", "no-store");
  res.json(result);
});

// Endpoint: Deep verified cross-references (Curated + 298K TSK/OpenBible CC-BY + Reverse Index + Echoes)
app.get("/api/bible/related", (req, res) => {
  const bookParam = String(req.query.book || "john");
  const chapter = Math.max(1, parseInt(String(req.query.chapter || "4"), 10) || 1);
  const verse = Math.max(1, parseInt(String(req.query.verse || "14"), 10) || 1);
  const limit = Math.min(40, Math.max(6, parseInt(String(req.query.limit || "28"), 10) || 28));

  const payload = getDeepRelatedVerses(__dirname, bookParam, chapter, verse, limit);
  if (!payload) {
    res.status(404).json({ error: "Book or verse not found." });
    return;
  }

  res.setHeader("Cache-Control", "public, max-age=3600");
  res.json(payload);
});

// Endpoint: Grounded AI Bible Study Mentor via Gemini API (3-way parallel + optional NDJSON stream)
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
    stream = false,
    verifiedVerses: clientVerses = [],
  } = req.body as {
    entryType?: string;
    queryOrRef?: string;
    translationId?: string;
    studyLanguage?: "en" | "ml";
    depth?: "comprehensive" | "concise";
    stream?: boolean;
    verifiedVerses?: string[];
  };

  const trimmedQuery = queryOrRef.trim();
  if (!trimmedQuery) {
    res.status(400).json({ error: "Please enter a passage, character, place, topic, or question." });
    return;
  }

  const normalizedLang = studyLanguage === "ml" ? "ml" : "en";
  const cacheKey = `study-v2:${entryType}:${trimmedQuery.toLowerCase()}:${translationId}:${normalizedLang}:${depth}`;
  const cachedStudy = studyAiCache.get(cacheKey);
  if (cachedStudy) {
    if (stream) {
      res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      writeNdjson(res, { type: "complete", study: cachedStudy, cached: true });
      res.end();
    } else {
      res.json({ study: cachedStudy, cached: true });
    }
    return;
  }

  // Gather grounded context from local verified records (single keys, verse ranges, or whole chapters)
  const keys = trimmedQuery
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^[A-Z0-9]{3}\.\d+\.\d+$/.test(s));

  const parsedPassage =
    keys.length === 0 && entryType === "passage"
      ? parsePassageRefOrRange(trimmedQuery, CANON_66)
      : null;

  const matchedVerses: string[] = Array.isArray(clientVerses)
    ? clientVerses.filter((v) => typeof v === "string" && v.trim()).slice(0, 40)
    : [];

  if (matchedVerses.length === 0 && (keys.length > 0 || parsedPassage)) {
    const targetBook = parsedPassage
      ? parsedPassage.book
      : CANON_66.find((b) => b.id === keys[0].split(".")[0]);
    const chNum = parsedPassage
      ? parsedPassage.chapter
      : parseInt(keys[0].split(".")[1], 10);

    if (targetBook && Number.isFinite(chNum)) {
      const localKey = `${translationId}:${targetBook.id}:${chNum}`;
      const localVerses = chapterFetchCache.get(localKey) || CURATED_CHAPTERS[localKey];
      const verses =
        localVerses ??
        (await Promise.race([
          getChapterVerses(translationId, targetBook.slug, chNum).then((r) => r.verses),
          new Promise<VerseEntry[]>((resolve) => setTimeout(() => resolve([]), 1200)),
        ]));
      for (const v of verses) {
        const matches = parsedPassage
          ? isVerseInSelection(v.verse, parsedPassage.selection)
          : keys.includes(v.verseKey);
        if (matches) {
          matchedVerses.push(`${v.verseKey}: ${v.text}`);
        }
        if (matchedVerses.length >= 40) break;
      }
    }
  }

  const chapterPrefix =
    parsedPassage?.selection.mode === "all"
      ? `${parsedPassage.book.id}.${parsedPassage.chapter}.`
      : null;
  const effectiveVerseKeys =
    parsedPassage && parsedPassage.selection.mode === "range"
      ? Array.from(
          {
            length: Math.min(
              40,
              parsedPassage.selection.end - parsedPassage.selection.start + 1
            ),
          },
          (_, idx) =>
            `${parsedPassage.book.id}.${parsedPassage.chapter}.${parsedPassage.selection.mode === "range" ? parsedPassage.selection.start + idx : 1}`
        )
      : parsedPassage && parsedPassage.selection.mode === "single"
        ? [`${parsedPassage.book.id}.${parsedPassage.chapter}.${parsedPassage.selection.verse}`]
        : keys;

  const matchedWords = ORIGINAL_WORDS_DATA.filter((w) =>
    chapterPrefix ? w.verseKey.startsWith(chapterPrefix) : effectiveVerseKeys.includes(w.verseKey)
  );
  const matchedCrossRefs = CROSS_REFERENCES_DATA.filter((xr) =>
    chapterPrefix
      ? xr.fromVerseKey.startsWith(chapterPrefix)
      : effectiveVerseKeys.includes(xr.fromVerseKey)
  );
  const qLower = trimmedQuery.toLowerCase();
  const matchedPlaces = PLACES_DATA.filter(
    (p) =>
      p.keyVerses.some((kv) =>
        chapterPrefix ? kv.startsWith(chapterPrefix) : effectiveVerseKeys.includes(kv)
      ) || p.ancientNameEn.toLowerCase().includes(qLower)
  );
  const matchedChars = CHARACTERS_DATA.filter(
    (c) =>
      c.keyRefs.some((kr) =>
        chapterPrefix ? kr.startsWith(chapterPrefix) : effectiveVerseKeys.includes(kr)
      ) || c.nameEn.toLowerCase().includes(qLower)
  );
  const resolvedDisplayRef = parsedPassage
    ? formatPassageDisplay(
        parsedPassage.book,
        parsedPassage.chapter,
        parsedPassage.selection,
        normalizedLang
      )
    : trimmedQuery;

  const ai = createGeminiClient(apiKey, 95000);
  const isConcise = depth === "concise";
  const proseLangLabel = normalizedLang === "ml" ? "Malayalam (മലയാളം)" : "English";

  const systemInstruction = `You are a reverent, balanced, scholarly Biblical Research Assistant and Theological Guide for SBN BIBLE.
PRIMARY AUTHORITY & EPISTEMIC INTEGRITY:
1. Scripture is the primary authority. Rely on reliable biblical scholarship and historical evidence; never present speculation as fact or force artificial Christological/symbolic links.
2. Quote biblical text verbatim from verifiedVerses whenever provided (otherwise use concise ESV-aligned wording); never fabricate verse numbers, Strong's numbers, lemmas, locations, or citations. Mark uncertain Strong's/locations "Uncertain".
3. epistemicStatus / reliabilityTier MUST be one of: "Biblical Text", "Historical Fact", "Archaeological Evidence", "Scholarly Consensus", "Scholarly Disagreement", "Traditional View", "Uncertain Identification", "AI Synthesis".
4. Distinguish Established Biblical Teaching, Strong Contextual Conclusions, Theological Interpretation, and Debated Views. Never assign mystical meanings to numbers.

BILINGUAL & SPEED-OPTIMIZED 20-SECTION CONTRACT:
5. Write general prose in ${proseLangLabel}.
6. MANDATORY BILINGUAL FIELDS:
   - Section 3 ("verseByVerse"): cover the passage systematically (every verse for focused passages; if >12 verses in a chapter, cover key verse-blocks so no major teaching is skipped). Each item MUST include "bibleText", crisp "simpleMeaningEn" (English), AND natural "malayalamExplanation" (മലയാളം), plus concise "context", "detailedInterpretation", "importantWords", "crossReferences", and "practicalLesson".
   - Section 17 ("meditationAndMemorization"): include natural "malayalamExplanation" (മലയാളം).
7. OUTPUT FORMAT: Emit ONE compact JSON object with keys in this EXACT order (Sections 1–20 stream top-to-bottom):
{
  "title": string,
  "passageOrTopic": string,
  "introduction": { "mainTheme": string, "centralMessage": string, "passagePurpose": string, "keyVerse": string, "briefSummary": string, "bibleWideImportance": string, "majorDivisions": [{ "divisionTitle": string, "verseRange": string, "summary": string }] },
  "observation": { "who": string, "what": string, "when": string, "where": string, "why": string, "how": string, "mainCharacters": string, "importantEvents": string, "commandsPromisesWarnings": [string], "repeatedWordsAndIdeas": string, "contrastsAndComparisons": string, "causeAndEffect": string, "passageChanges": string, "explicitVsNotSaid": string, "keyWords": [{ "term": string, "originalScript": string, "transliteration": string, "lexicalVsContextual": string, "sourceLexicon": string }] },
  "verseByVerse": [{ "verseRef": string, "bibleText": string, "simpleMeaningEn": string, "malayalamExplanation": string, "context": string, "detailedInterpretation": string, "importantWords": string, "crossReferences": string, "practicalLesson": string }],
  "originalLanguageStudy": [{ "originalWord": string, "transliteration": string, "strongsId": string, "basicMeaning": string, "contextualMeaning": string, "relatedUsage": string, "significance": string }],
  "grammarAndTranslationNotes": { "rootsAndForms": string, "verbTensesAndGrammar": string, "idiomsAndFigures": string, "translationDifferences": string },
  "historicalCulturalBackground": { "periodAndPolitics": string, "authorAndAudience": string, "religiousPractices": string, "customsAndDailyLife": string, "socialStructure": string, "historicalEvents": string, "unfamiliarPractices": string, "originalAudienceUnderstanding": string, "epistemicNote": string },
  "placesAndGeography": [{ "biblicalName": string, "ancientName": string, "modernName": string, "presentCountryOrRegion": string, "historicalSignificance": string, "roleInPassage": string }],
  "literaryContext": { "precedingAndFollowing": string, "chapterAndBookPurpose": string, "fitsInChapterAndBook": string, "literaryGenreAndStructure": string, "literaryDevices": string, "authorCentralArgument": string, "originalAudienceUnderstanding": string },
  "fiveQuestionLens": { "originalLanguageSays": string, "originalAudienceUnderstood": string, "oldTestamentConnection": string, "revealsAboutJesus": string, "howShouldThisChangeMe": string },
  "interpretation": { "authorIntendedMeaning": string, "spiritualAndTheologicalMeaning": string, "teachesAboutGod": string, "revealsAboutHumanitySinFaith": string, "commonMisunderstandings": string, "difficultExpressions": [string], "majorInterpretations": [{ "viewpointName": string, "summary": string, "epistemicStatus": string }] },
  "testamentConnections": { "otBackground": string, "ntFulfillmentOrDevelopment": string, "propheciesAndFulfillments": string, "covenantConnections": string, "similarEventsPeopleTeachings": string, "repeatedBibleThemes": string, "quotationsAndAllusions": string },
  "crossReferences": [{ "reference": string, "category": string, "connectionStatus": string, "explanation": string }],
  "christCentredStudy": { "identityCharacterMission": string, "directReferences": string, "propheciesConcerningChrist": string, "typesAndForeshadowings": string, "gospelAndMinistryConnection": string },
  "theologicalInsights": [{ "doctrine": string, "insight": string, "scriptureSupport": string, "directTeachingVsInferred": string, "attributedHistoricalVoice": string }],
  "patternsAndSymbols": [{ "patternOrSymbol": string, "category": string, "biblicalEvidence": string, "crossPassageSignificance": string }],
  "characterStudies": [{ "nameAndMeaning": string, "familyAndBackground": string, "historicalSetting": string, "roleInPassageAndBible": string, "qualitiesAndWeaknesses": string, "faithDecisionsActions": string, "relationshipWithGodAndOthers": string, "keyLifeEvents": string, "lessons": string, "scriptureRefs": string, "explicitVsTraditionalNote": string }],
  "consolidatedTable": [{ "wordOrPhrase": string, "mainTheme": string, "relatedRefs": string, "connectionExplanation": string, "significance": string }],
  "visualExploration": { "geographicComparison": string, "timelineSequence": string, "relationshipOrFamilyFlow": string, "culturalOrArchitecturalVisual": string, "measurementsComparison": string, "uncertainDetailsNote": string },
  "practicalApplication": { "personal": string, "familyAndChurch": string, "whatToBelieve": string, "whatToStopDoing": string, "whatToStartDoing": string, "whatToChange": string, "attitudeToDevelop": string, "relationshipWithGod": string, "workAndSociety": string, "warningToHeed": string, "promiseToHold": string, "practicalSteps": [string], "suggestedPrayer": string },
  "reflectionQuestions": [{ "focusArea": string, "question": string }],
  "meditationAndMemorization": { "keyVerseRef": string, "keyVerseText": string, "malayalamExplanation": string, "importance": string, "keyWordsToRemember": string, "meditationGuide": string, "memorizationMethod": string, "revisionSchedule": string },
  "finalSummary": { "mainMessage": string, "importantLessons": [string], "keyTheologicalTruths": string, "originalLanguageDiscoveries": string, "meaningfulCrossReferences": string, "practicalActions": [string], "oneCentralTruth": string },
  "closingPrayer": string,
  "knowledgeCheck": [{ "category": string, "question": string, "options": [string, string, string, string], "correctIndex": integer_0_to_3, "explanation": string }],
  "references": [{ "title": string, "authorOrOrg": string, "reliabilityTier": string }]
}
8. SPEED & WORD BUDGET: ${isConcise
    ? "QUICK MODE — ULTRA-CONCISE: Keep EVERY string field to 6–14 words (1 punchy sentence/phrase, zero fluff). Use 1–2 items per array (except verseByVerse, 3 importantLessons, 3 knowledgeCheck MCQs). Target ~2,300 total output tokens for fast delivery."
    : "DETAILED MODE — CRISP SCHOLARSHIP: Keep EVERY string field to 12–25 words (1–2 crisp sentences, zero fluff). Use 2–3 items per array (2 majorDivisions, 3 originalLanguageStudy rows, 2–3 places/characters/doctrines/consolidatedTable rows, 4–5 importantLessons, 4 knowledgeCheck MCQs). Target ~3,800 total output tokens."}`;

  const groundedPayload = JSON.stringify({
    entryType,
    queryOrRef: trimmedQuery,
    passageDisplay: resolvedDisplayRef,
    translationId,
    studyLanguage: normalizedLang,
    verifiedVerses: matchedVerses,
    verifiedOriginalWords: matchedWords.slice(0, 6),
    verifiedCrossReferences: matchedCrossRefs.slice(0, 6),
    verifiedPlaces: matchedPlaces.slice(0, 3),
    verifiedCharacters: matchedChars.slice(0, 3),
  });

  if (stream) {
    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
  }

  try {
    const startMs = Date.now();
    const runSynthesis = async () => {
      const raw = await streamJsonWithFallback(
        (model, thinkingLevel) =>
          ai.models.generateContentStream({
            model,
            contents: `Analyze this Bible study request and return the complete 20-section structured JSON:\n${groundedPayload}`,
            config: {
              systemInstruction,
              ...(model === "gemini-3.1-flash-lite"
                ? {}
                : { thinkingConfig: { thinkingLevel } }),
              responseMimeType: "application/json",
            },
          }),
        stream
          ? (partialObj) => {
              writeNdjson(res, {
                type: "patch",
                study: normalizeStudyResult(partialObj, trimmedQuery, translationId, normalizedLang),
              });
            }
          : undefined
      );
      return normalizeStudyResult(raw, trimmedQuery, translationId, normalizedLang);
    };

    const finalStudy = stream
      ? await runSynthesis()
      : await runDeduplicated(cacheKey, runSynthesis);

    console.log(`[Study AI] synthesized "${trimmedQuery}" (${depth}) in ${Date.now() - startMs}ms`);
    studyAiCache.set(cacheKey, finalStudy);

    if (stream) {
      writeNdjson(res, { type: "complete", study: finalStudy });
      res.end();
    } else {
      res.json({ study: finalStudy });
    }
  } catch (err) {
    const classified = classifyGeminiError(err, "Failed to synthesize Bible study");
    if (stream) {
      writeNdjson(res, { type: "error", status: classified.status, error: classified.message });
      res.end();
    } else {
      res.status(classified.status).json({ error: classified.message });
    }
  }
});

// Endpoint: AI-Assisted Biblical Patterns, Symbols & Deep Connections Research (3-way parallel + optional NDJSON stream)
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
    stream = false,
  } = req.body as {
    question?: string;
    categoryId?: string;
    studyLanguage?: "en" | "ml";
    stream?: boolean;
  };

  const trimmed = question.trim();
  if (!trimmed) {
    res.status(400).json({ error: "Please enter a biblical pattern, number, symbol, or connection question." });
    return;
  }

  const normalizedLang = studyLanguage === "ml" ? "ml" : "en";
  const cacheKey = `pattern:${trimmed.toLowerCase()}:${categoryId}:${normalizedLang}`;
  const cachedPattern = patternAiCache.get(cacheKey);
  if (cachedPattern) {
    if (stream) {
      res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      writeNdjson(res, { type: "complete", patternStudy: cachedPattern, cached: true });
      res.end();
    } else {
      res.json({ patternStudy: cachedPattern, cached: true });
    }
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
  ).slice(0, 4);
  const matchedCrossRefs = CROSS_REFERENCES_DATA.filter(
    (xr) =>
      qLower.includes(xr.explanationEn.toLowerCase().slice(0, 12)) ||
      xr.toRefLabelEn.toLowerCase().split(" ").some((tok) => tok.length > 3 && qLower.includes(tok))
  ).slice(0, 4);

  const ai = createGeminiClient(apiKey);
  const isMl = normalizedLang === "ml";

  const systemInstruction = `You are the SBN BIBLE Biblical Patterns & Connections Research Engine.
BIBLICAL INTEGRITY RULES:
1. Scripture is primary authority. Cite real book, chapter, and verse references. Never fabricate verses, Strong's numbers, or archaeology.
2. Do NOT assign mystical meanings to numbers without biblical evidence. Note IMPORTANT DIFFERENCES alongside shared motifs.
3. Classify evidence using ONLY: "Explicit Biblical Teaching", "Strong Biblical Connection", "Recurring Biblical Pattern", "Theological Interpretation", or "Debated or Speculative Connection".
4. categoryId must be one of: "numbers", "themes", "symbols", "events", "prophecies", "characters", "locations", "periods", "contrasts", "hidden_connections".
5. testamentScope must be: "OT & NT", "OT", or "NT".
6. Write ALL narrative prose naturally in ${isMl ? "Malayalam (മലയാളം), keeping bookSlug in lowercase English (e.g. 'genesis', 'exodus', 'matthew')" : "English"}.
7. Brevity & Speed: Keep each prose field to 1–2 crisp sentences (3 bibleReferences, 2 individualEventStudies, 3 passageConnections, 2 originalLanguageStudy, 2 differentInterpretations, 3 timelineNodes, 2 diagramSteps).`;

  const groundedContext = JSON.stringify({
    question: trimmed,
    preferredCategoryId: categoryId,
    studyLanguage: normalizedLang,
    groundedContext: {
      characters: matchedChars.map((c) => ({ name: c.nameEn, refs: c.keyRefs })),
      places: matchedPlaces.map((p) => ({ name: p.ancientNameEn, modern: p.modernName, refs: p.keyVerses })),
      originalWords: matchedWords,
      crossRefs: matchedCrossRefs,
    },
  });

  if (stream) {
    res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();
  }

  try {
    const startMs = Date.now();
    const stableId = `ai-pattern-${Date.now()}`;
    const fullSchema = buildPatternFullSchema(isMl);

    const runSynthesis = async () => {
      const raw = await streamJsonWithFallback(
        (model, thinkingLevel) =>
          ai.models.generateContentStream({
            model,
            contents: `Investigate this Biblical Pattern / Connection thoroughly in JSON. Pick dotGridMotif from: "number_forty", "number_seven", "number_twelve", "wilderness", "creation", "water", "lamb", "crossing", "servant", "covenant_bridge", "sanctuary", "three_days", "contrast_scales", "eden_city", "scroll_pattern".\nContext:\n${groundedContext}`,
            config: {
              systemInstruction,
              ...(model === "gemini-3.1-flash-lite"
                ? {}
                : { thinkingConfig: { thinkingLevel } }),
              responseMimeType: "application/json",
              responseSchema: fullSchema,
            },
          }),
        stream
          ? (partialObj) => {
              writeNdjson(res, {
                type: "patch",
                patternStudy: normalizePatternStudy(
                  partialObj,
                  trimmed,
                  categoryId,
                  normalizedLang,
                  stableId
                ),
              });
            }
          : undefined
      );
      return normalizePatternStudy(raw, trimmed, categoryId, normalizedLang, stableId);
    };

    const study = stream
      ? await runSynthesis()
      : await runDeduplicated(cacheKey, runSynthesis);

    console.log(`[Patterns AI] synthesized "${trimmed}" in ${Date.now() - startMs}ms`);
    patternAiCache.set(cacheKey, study);

    if (stream) {
      writeNdjson(res, { type: "complete", patternStudy: study });
      res.end();
    } else {
      res.json({ patternStudy: study });
    }
  } catch (err) {
    const classified = classifyGeminiError(err, "Failed to synthesize Biblical Pattern study");
    if (stream) {
      writeNdjson(res, { type: "error", status: classified.status, error: classified.message });
      res.end();
    } else {
      res.status(classified.status).json({ error: classified.message });
    }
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
  const cachedFallback = mapsGroundingToolCooldown.isCoolingDown()
    ? mapsAiFallbackCache.get(cacheKey)
    : null;
  if (cachedFallback) {
    res.json({ ...cachedFallback, cached: true });
    return;
  }

  const ai = createGeminiClient(apiKey);
  const promptText =
    language === "ml"
      ? `${query.trim() || `${placeName} — ആധുനിക ചരിത്രപരമായ സ്ഥലങ്ങളും സമീപ പുരാവസ്തു കേന്ദ്രങ്ങളും സംക്ഷിപ്തമായി വിവരിക്കുക.`} ദയവായി മലയാളത്തിൽ 2-3 ലളിത വാക്യങ്ങളിൽ ചുരുങ്ങിയ മറുപടി നൽകുക.`
      : query.trim() ||
        `Provide a concise 2–3 sentence geographical and archaeological overview for ${placeName}, listing up to 3 notable nearby historic landmarks.`;

  try {
    const result = await runDeduplicated(cacheKey, async () => {
      const callMaps = (model: string, withMapsTool: boolean) =>
        ai.models.generateContent({
          model,
          contents: promptText,
          config: {
            ...(withMapsTool ? { tools: [{ googleMaps: {} }] } : {}),
            ...(model === "gemini-3.1-flash-lite"
              ? {}
              : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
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
      let usedFallback = false;

      if (!mapsGroundingToolCooldown.isCoolingDown()) {
        try {
          response = await callMaps("gemini-3.1-flash-lite", true);
        } catch (primaryErr) {
          if (isFatalAuthOrArgError(primaryErr)) throw primaryErr;
          if (isQuotaOrRateLimitError(primaryErr)) {
            mapsGroundingToolCooldown.mark();
            usedFallback = true;
          } else {
            try {
              response = await callMaps("gemini-4-hydrogen", true);
            } catch (secondaryErr) {
              if (isFatalAuthOrArgError(secondaryErr)) throw secondaryErr;
              if (isQuotaOrRateLimitError(secondaryErr)) {
                mapsGroundingToolCooldown.mark();
              }
              usedFallback = true;
            }
          }
        }
      } else {
        usedFallback = true;
      }

      if (usedFallback || !response) {
        try {
          response = await callMaps("gemini-3.1-flash-lite", false);
        } catch (fallbackErr) {
          if (isFatalAuthOrArgError(fallbackErr)) throw fallbackErr;
          response = await callMaps("gemini-4-hydrogen", false);
        }
      }

      const mapsLinks: Array<{
        title: string;
        uri: string;
        placeId?: string;
        reviewSnippets?: string[];
      }> = [];

      if (!usedFallback) {
        const rawChunks =
          response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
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
      }

      if (mapsLinks.length === 0) {
        const fallbackLink = buildFallbackMapsLink({
          placeName,
          query,
          lat: hasCoords ? lat : undefined,
          lng: hasCoords ? lng : undefined,
        });
        if (fallbackLink) mapsLinks.push(fallbackLink);
      }

      return {
        summary: (response.text ?? "").trim(),
        mapsLinks,
        ...(usedFallback ? { fallback: true as const } : {}),
      };
    });

    if (result.fallback) {
      mapsAiFallbackCache.set(cacheKey, {
        summary: result.summary,
        mapsLinks: result.mapsLinks,
        fallback: true,
      });
    } else {
      mapsAiCache.set(cacheKey, result);
    }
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

// Endpoint: Expressive human-like Audio Bible narration (EN & ML) via Gemini 3.8 TTS (v1beta)
app.post("/api/audio/tts", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets.",
    });
    return;
  }

  const validation = validateTtsRequest(req.body);
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const { text, language, voice, tone, bookId, chapter, verse } = validation.data;
  const { style, mood, inlinePrompt } = buildVerseNarrationStyle({
    text,
    bookId,
    language,
    tone,
  });
  const textHash = createHash("sha256").update(text).digest("hex").slice(0, 16);
  const cacheKey = `tts:${language}:${voice}:${tone}:${bookId ?? ""}:${chapter ?? ""}:${verse ?? ""}:${textHash}`;

  const cached = ttsAudioCache.get(cacheKey);
  if (cached) {
    res.json({ ...cached, cached: true });
    return;
  }

  const audioAi = createAudioGeminiClient(apiKey, 45000);
  const langCode = language === "ml" ? "ml-IN" : "en-US";
  const interactionModels = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"] as const;
  const sseFallbackModels = ["gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"] as const;

  try {
    const result = await runDeduplicated<CachedTtsPayload>(cacheKey, async () => {
      let lastError: unknown;
      for (const model of interactionModels) {
        if (isTtsModelCoolingDown(model)) continue;
        try {
          const interaction = await audioAi.interactions.create(
            {
              model,
              store: false,
              input: [
                {
                  type: "text",
                  text,
                  annotations: [
                    {
                      type: "speech_metadata",
                      style,
                    },
                  ],
                },
              ],
              response_format: { type: "audio" },
              generation_config: {
                speech_config: [
                  {
                    language: langCode,
                    voice,
                  },
                ],
              },
            },
            {
              retries: { strategy: "attempt-count-backoff", maxRetries: 1 },
              retry_codes: ["502", "503", "504"],
            }
          );

          const audio = interaction.output_audio;
          if (!audio?.data) {
            throw new Error(`No audio returned from ${model}`);
          }

          const payload: CachedTtsPayload = {
            audioBase64: audio.data,
            mimeType: audio.mime_type || "audio/wav",
            mood,
            moodLabelEn: VERSE_MOOD_LABELS[mood].en,
            moodLabelMl: VERSE_MOOD_LABELS[mood].ml,
            voice,
            model,
          };
          ttsAudioCache.set(cacheKey, payload);
          return payload;
        } catch (modelErr) {
          lastError = modelErr;
          if (isRateLimitError(modelErr)) markTtsModelCooldown(model, modelErr);
        }
      }

      for (const model of sseFallbackModels) {
        if (isTtsModelCoolingDown(model)) continue;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 45000);
        try {
          const sseText = language === "en" ? `${inlinePrompt}\n${text}` : text;
          const gen = await openGenerateContentTtsSseChunks({
            apiKey,
            model,
            text: sseText,
            voice,
            signal: controller.signal,
          });
          const parts: Buffer[] = [];
          for await (const chunk of gen) {
            parts.push(chunk);
          }
          if (parts.length === 0) {
            throw new Error(`No audio returned from ${model}`);
          }
          const wav = wrapInt16PcmAsWav(Buffer.concat(parts), 24000, 1);
          const payload: CachedTtsPayload = {
            audioBase64: Buffer.from(wav).toString("base64"),
            mimeType: "audio/wav",
            mood,
            moodLabelEn: VERSE_MOOD_LABELS[mood].en,
            moodLabelMl: VERSE_MOOD_LABELS[mood].ml,
            voice,
            model,
          };
          ttsAudioCache.set(cacheKey, payload);
          return payload;
        } catch (modelErr) {
          lastError = modelErr;
          if (isRateLimitError(modelErr)) markTtsModelCooldown(model, modelErr);
        } finally {
          clearTimeout(timeoutId);
        }
      }

      throw lastError ?? new Error("All expressive voice models are currently at their quota limit.");
    });

    res.json({ ...result, cached: false });
  } catch (err) {
    if (isRateLimitError(err)) {
      res.status(429).json({
        error: isDailyQuotaError(err)
          ? "Daily expressive voice limit reached across available models. Try again after reset or upgrade the key tier."
          : "Expressive voice is temporarily busy. Please wait a few seconds and try again.",
      });
      return;
    }
    const classified = classifyGeminiError(err, "Audio Bible narration failed");
    res.status(classified.status).json({ error: classified.message });
  }
});

const STREAM_TTS_CANDIDATES: ReadonlyArray<{
  model: string;
  mode: "interactions" | "sse";
}> = [
  { model: "gemini-3.8-flash-tts", mode: "interactions" },
  { model: "gemini-3.8-flash-lite-tts", mode: "interactions" },
  { model: "gemini-3.1-flash-tts-preview", mode: "sse" },
  { model: "gemini-2.5-flash-preview-tts", mode: "sse" },
];

function buildTtsStreamCacheKey(params: {
  text: string;
  language: AudioBibleLanguage;
  voice: AudioVoiceId;
  tone: AudioReadingTone;
  bookId?: string;
  chapter?: number;
  verse?: number;
}): string {
  const textHash = createHash("sha256").update(params.text).digest("hex").slice(0, 16);
  return `tts-stream:${params.language}:${params.voice}:${params.tone}:${params.bookId ?? ""}:${params.chapter ?? ""}:${params.verse ?? ""}:${textHash}`;
}

function getCachedTtsStreamPayload(cacheKey: string): CachedPcmStreamPayload | null {
  const primaryCached = ttsStreamPcmCache.get(cacheKey) ?? readTtsDiskCache(cacheKey);
  const cached =
    primaryCached && (!primaryCached.model || PRIMARY_TTS_MODELS.has(primaryCached.model))
      ? primaryCached
      : isTtsModelCoolingDown("gemini-3.8-flash-tts")
        ? (primaryCached ?? ttsStreamFallbackPcmCache.get(cacheKey))
        : null;
  if (cached && (!cached.model || PRIMARY_TTS_MODELS.has(cached.model))) {
    ttsStreamPcmCache.set(cacheKey, cached);
  }
  return cached;
}

/**
 * Synthesizes (or serves from cache) raw 24kHz mono L16 PCM for a chunk,
 * streaming bytes via `onPcmChunk` as they arrive while populating memory & disk caches.
 */
async function synthesizeTtsStreamPcm(params: {
  apiKey: string;
  text: string;
  language: AudioBibleLanguage;
  voice: AudioVoiceId;
  tone: AudioReadingTone;
  bookId?: string;
  chapter?: number;
  verse?: number;
  signal: AbortSignal;
  onPcmChunk?: (chunk: Buffer, meta: { mood: VerseMood; model: string; cached: boolean }) => Promise<void> | void;
}): Promise<{ pcm: Buffer; mood: VerseMood; model: string; cached: boolean }> {
  const { apiKey, text, language, voice, tone, bookId, chapter, verse, signal, onPcmChunk } = params;
  const { style, mood, inlinePrompt } = buildVerseNarrationStyle({
    text,
    bookId,
    language,
    tone,
  });
  const cacheKey = buildTtsStreamCacheKey({ text, language, voice, tone, bookId, chapter, verse });

  const cached = getCachedTtsStreamPayload(cacheKey);
  if (cached) {
    const model = cached.model || "gemini-3.8-flash-tts";
    if (onPcmChunk && !signal.aborted) {
      await onPcmChunk(cached.pcm, { mood: cached.mood, model, cached: true });
    }
    return { pcm: cached.pcm, mood: cached.mood, model, cached: true };
  }

  const audioAi = createAudioGeminiClient(apiKey, 60000);
  const langCode = language === "ml" ? "ml-IN" : "en-US";
  let lastError: unknown = null;

  for (const candidate of STREAM_TTS_CANDIDATES) {
    if (signal.aborted) {
      throw new Error("Aborted");
    }
    if (isTtsModelCoolingDown(candidate.model)) continue;

    const collected: Buffer[] = [];
    let emittedAny = false;
    let checkedHeader = false;

    try {
      if (candidate.mode === "interactions") {
        const stream = await audioAi.interactions.create(
          {
            model: candidate.model,
            store: false,
            stream: true,
            input: [
              {
                type: "text",
                text,
                annotations: [
                  {
                    type: "speech_metadata",
                    style,
                  },
                ],
              },
            ],
            response_format: { type: "audio" },
            generation_config: {
              speech_config: [
                {
                  language: langCode,
                  voice,
                },
              ],
            },
          },
          {
            retries: { strategy: "attempt-count-backoff", maxRetries: 1 },
            retry_codes: ["502", "503", "504"],
          }
        );

        for await (const event of stream) {
          if (signal.aborted) break;
          if (event.event_type === "step.delta" && event.delta?.type === "audio" && event.delta.data) {
            let chunk = Buffer.from(event.delta.data, "base64");
            if (!checkedHeader && chunk.length > 0) {
              checkedHeader = true;
              chunk = Buffer.from(stripWavHeaderIfPresent(chunk));
            }
            if (chunk.length > 0) {
              emittedAny = true;
              collected.push(chunk);
              if (onPcmChunk) {
                await onPcmChunk(chunk, { mood, model: candidate.model, cached: false });
              }
            }
          }
        }
      } else {
        const sseText = language === "en" ? `${inlinePrompt}\n${text}` : text;
        const sseChunks = await openGenerateContentTtsSseChunks({
          apiKey,
          model: candidate.model,
          text: sseText,
          voice,
          signal,
        });
        for await (const rawChunk of sseChunks) {
          if (signal.aborted) break;
          let chunk = rawChunk;
          if (!checkedHeader && chunk.length > 0) {
            checkedHeader = true;
            chunk = Buffer.from(stripWavHeaderIfPresent(chunk));
          }
          if (chunk.length > 0) {
            emittedAny = true;
            collected.push(chunk);
            if (onPcmChunk) {
              await onPcmChunk(chunk, { mood, model: candidate.model, cached: false });
            }
          }
        }
      }

      if (signal.aborted) {
        throw new Error("Aborted");
      }

      if (emittedAny && collected.length > 0) {
        const merged = Buffer.concat(collected);
        if (merged.length <= TTS_DISK_CACHE_MAX_BYTES) {
          const entry: CachedPcmStreamPayload = { pcm: merged, mood, model: candidate.model };
          if (PRIMARY_TTS_MODELS.has(candidate.model)) {
            ttsStreamPcmCache.set(cacheKey, entry);
            writeTtsDiskCache(cacheKey, entry);
          } else {
            ttsStreamFallbackPcmCache.set(cacheKey, entry);
          }
        }
        return { pcm: merged, mood, model: candidate.model, cached: false };
      }
      lastError = new Error(`No audio returned from ${candidate.model}`);
    } catch (candidateErr) {
      if (signal.aborted) throw candidateErr;
      lastError = candidateErr;
      if (isRateLimitError(candidateErr)) {
        markTtsModelCooldown(candidate.model, candidateErr);
      }
      // If partial bytes already streamed to caller, stop failing over mid-stream
      if (emittedAny) {
        if (collected.length > 0) {
          return { pcm: Buffer.concat(collected), mood, model: candidate.model, cached: false };
        }
        throw candidateErr;
      }
    }
  }

  throw lastError ?? new Error("All expressive voice models are currently unavailable.");
}

// Endpoint: Low-latency continuous multi-verse Audio Bible stream (raw L16 PCM 24kHz mono)
app.post("/api/audio/tts/stream", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets.",
    });
    return;
  }

  const validation = validateTtsStreamRequest(req.body);
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const { text, language, voice, tone, bookId, chapter, verse } = validation.data;
  const abortController = new AbortController();
  let clientClosed = false;
  res.on("close", () => {
    if (!res.writableEnded) {
      clientClosed = true;
      abortController.abort();
    }
  });

  let headersStarted = false;
  try {
    await synthesizeTtsStreamPcm({
      apiKey,
      text,
      language,
      voice,
      tone,
      bookId,
      chapter,
      verse,
      signal: abortController.signal,
      onPcmChunk: (chunk, meta) => {
        if (clientClosed) return;
        if (!headersStarted) {
          headersStarted = true;
          res.setHeader("Content-Type", "application/octet-stream");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Accel-Buffering", "no");
          res.setHeader("X-Audio-Sample-Rate", "24000");
          res.setHeader("X-Audio-Channels", "1");
          res.setHeader("X-Audio-Mood", meta.mood);
          res.setHeader("X-Audio-Tone", tone);
          res.setHeader("X-Audio-Cached", meta.cached ? "1" : "0");
          res.setHeader("X-Audio-Model", meta.model);
          res.flushHeaders?.();
        }
        res.write(chunk);
      },
    });
    if (!clientClosed && !res.writableEnded) {
      res.end();
    }
  } catch (err) {
    if (clientClosed || abortController.signal.aborted) return;
    if (!res.headersSent) {
      if (isRateLimitError(err)) {
        res.status(429).json({
          error: isDailyQuotaError(err)
            ? "Daily expressive voice limit reached across available models. Try again after reset or upgrade the key tier."
            : "Expressive voice is temporarily busy. Please wait a few seconds and try again.",
        });
        return;
      }
      const classified = classifyGeminiError(err, "Audio Bible stream failed");
      res.status(classified.status).json({ error: classified.message });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
});

function writeWritableWithBackpressure(
  stream: NodeJS.WritableStream,
  data: Buffer,
  isAborted: () => boolean
): Promise<void> {
  if (isAborted() || data.length === 0) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const onError = (err: Error) => {
      cleanup();
      reject(err);
    };
    const onDrain = () => {
      cleanup();
      resolve();
    };
    const cleanup = () => {
      stream.off("error", onError);
      stream.off("drain", onDrain);
    };
    stream.on("error", onError);
    try {
      const ok = stream.write(data);
      if (ok) {
        cleanup();
        resolve();
      } else {
        stream.once("drain", onDrain);
      }
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}

// Endpoint: Continuous progressive HTTP MP3 chapter stream (<audio src="...">).
// Eliminates per-chunk JS background fetches and blob: source swaps so lock-screen
// playback runs natively on Android / Samsung One UI / iOS without stopping at ~30s.
app.get("/api/audio/chapter-stream", async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: "GEMINI_API_KEY is not configured in Settings > Secrets.",
    });
    return;
  }

  const validation = validateChapterStreamQuery(req.query as Record<string, unknown>);
  if (!validation.ok) {
    res.status(400).json({ error: validation.error });
    return;
  }

  const { bookId, chapter, translationId, language, voice, tone, startVerse } = validation.data;
  const book = findBookBySlugOrQuery(bookId);
  if (!book) {
    res.status(404).json({ error: "Book not found." });
    return;
  }

  if (req.method === "HEAD") {
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Accept-Ranges", "none");
    res.setHeader("Cache-Control", "no-store");
    res.status(200).end();
    return;
  }

  req.setTimeout?.(0);
  res.setTimeout?.(0);

  const abortController = new AbortController();
  let clientClosed = false;
  let ffmpegProc: ChildProcessWithoutNullStreams | null = null;
  const getFfmpegProc = (): ChildProcessWithoutNullStreams | null => ffmpegProc;

  const cleanupResources = () => {
    clientClosed = true;
    abortController.abort();
    const proc = getFfmpegProc();
    if (proc && !proc.killed) {
      try {
        proc.stdin.destroy();
      } catch {
        // Ignore
      }
      try {
        proc.kill("SIGKILL");
      } catch {
        // Ignore
      }
    }
  };

  res.on("close", () => {
    if (!res.writableEnded) {
      cleanupResources();
    }
  });

  try {
    const safeChapter = Math.min(chapter, book.chapterCount);
    const { verses } = await getChapterVerses(translationId, book.slug, safeChapter);
    if (clientClosed) return;
    if (!verses || verses.length === 0) {
      res.status(404).json({ error: "Chapter text unavailable on server." });
      return;
    }

    const chunks = buildChapterAudioChunks(verses, {
      language,
      startFromVerse: startVerse,
      firstChunkMaxChars: 380,
      maxCharsPerChunk: 1400,
      maxVersesPerChunk: 7,
    });
    if (chunks.length === 0) {
      res.status(404).json({ error: "No speakable verses in chapter." });
      return;
    }

    const startChunkPromise = (idx: number) => {
      const chunk = chunks[idx];
      return synthesizeTtsStreamPcm({
        apiKey,
        text: chunk.combinedText,
        language,
        voice,
        tone,
        bookId: book.id,
        chapter: safeChapter,
        verse: chunk.startVerse,
        signal: abortController.signal,
      }).catch((err) => {
        if (clientClosed || abortController.signal.aborted) return null;
        throw err;
      });
    };

    let responseStarted = false;
    let ffmpegDonePromise: Promise<void> | null = null;
    let ffmpegStderr = "";

    const ensureEncoderStarted = () => {
      if (responseStarted && ffmpegProc) return;
      responseStarted = true;
      res.status(200);
      res.setHeader("Content-Type", "audio/mpeg");
      res.setHeader("Accept-Ranges", "none");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Accel-Buffering", "no");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Audio-Book", book.id);
      res.setHeader("X-Audio-Chapter", String(safeChapter));
      res.setHeader("X-Audio-Chunks", String(chunks.length));
      res.flushHeaders?.();

      const proc = spawn("ffmpeg", [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "s16le",
        "-ar",
        "24000",
        "-ac",
        "1",
        "-i",
        "pipe:0",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "64k",
        "-reservoir",
        "0",
        "-flush_packets",
        "1",
        "-fflags",
        "+flush_packets",
        "-f",
        "mp3",
        "pipe:1",
      ]);
      ffmpegProc = proc;

      proc.stderr.on("data", (d) => {
        if (ffmpegStderr.length < 1024) {
          ffmpegStderr += d.toString("utf8");
        }
      });

      proc.stdin.on("error", () => {
        // Closed stdin when client disconnects or ffmpeg exits early
      });

      ffmpegDonePromise = new Promise<void>((resolve, reject) => {
        let ended = false;
        const finish = (err?: unknown) => {
          if (ended) return;
          ended = true;
          if (err) reject(err);
          else resolve();
        };

        proc.stdout.on("data", (mp3Chunk: Buffer) => {
          if (clientClosed || res.writableEnded) return;
          const ok = res.write(mp3Chunk);
          if (!ok) {
            proc.stdout.pause();
            res.once("drain", () => {
              if (!clientClosed && !proc.killed) {
                proc.stdout.resume();
              }
            });
          }
        });

        proc.on("error", (err) => finish(err));
        proc.on("close", (code) => {
          if (clientClosed) {
            finish();
            return;
          }
          if (code && code !== 0) {
            finish(new Error(ffmpegStderr.trim() || `FFmpeg exited with code ${code}`));
            return;
          }
          finish();
        });
      });
    };

    const silenceGapPcm = Buffer.alloc(
      Math.floor(24000 * CHAPTER_CHUNK_GAP_SECONDS) * 2
    );

    // Kick off Chunk 1 prefetch once Chunk 0 starts yielding audio so there is zero pause between chunks.
    let nextPrefetchPromise: ReturnType<typeof startChunkPromise> | null = null;

    // Stream Chunk 0 first directly as Gemini yields PCM deltas (fastest TTFB)
    await synthesizeTtsStreamPcm({
      apiKey,
      text: chunks[0].combinedText,
      language,
      voice,
      tone,
      bookId: book.id,
      chapter: safeChapter,
      verse: chunks[0].startVerse,
      signal: abortController.signal,
      onPcmChunk: async (pcmChunk) => {
        if (clientClosed) return;
        ensureEncoderStarted();
        if (chunks.length > 1 && !nextPrefetchPromise) {
          nextPrefetchPromise = startChunkPromise(1);
        }
        const proc = getFfmpegProc();
        if (proc && !proc.killed) {
          await writeWritableWithBackpressure(proc.stdin, pcmChunk, () => clientClosed);
        }
      },
    });

    if (clientClosed) {
      cleanupResources();
      return;
    }

    // Sequentially feed Chunk 1..N while continuously pre-synthesizing Chunk i+1 ahead
    for (let i = 1; i < chunks.length; i++) {
      if (clientClosed) break;
      const currentPromise = nextPrefetchPromise ?? startChunkPromise(i);
      nextPrefetchPromise = i + 1 < chunks.length ? startChunkPromise(i + 1) : null;

      const chunkResult = await currentPromise;
      if (clientClosed || !chunkResult || chunkResult.pcm.length === 0) break;

      const proc = getFfmpegProc();
      if (proc && !proc.killed) {
        await writeWritableWithBackpressure(proc.stdin, silenceGapPcm, () => clientClosed);
        await writeWritableWithBackpressure(proc.stdin, chunkResult.pcm, () => clientClosed);
      }
    }

    const proc = getFfmpegProc();
    if (proc && !proc.killed) {
      proc.stdin.end();
    }
    if (ffmpegDonePromise) {
      await ffmpegDonePromise;
    }
    if (!clientClosed && !res.writableEnded) {
      res.end();
    }
  } catch (err) {
    if (clientClosed || abortController.signal.aborted) return;
    cleanupResources();
    if (!res.headersSent) {
      if (isRateLimitError(err)) {
        res.status(429).json({
          error: isDailyQuotaError(err)
            ? "Daily expressive voice limit reached across available models."
            : "Expressive voice is temporarily busy. Please wait a few seconds and try again.",
        });
        return;
      }
      const classified = classifyGeminiError(err, "Chapter audio stream failed");
      res.status(classified.status).json({ error: classified.message });
    } else if (!res.writableEnded) {
      res.end();
    }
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
1. Keep language super clear, warm, concrete, and jargon-free so a reader immediately pictures the scale.
2. Anchor analogies to ordinary objects around a home, grocery store, kitchen, sports field, or a day's wage.
3. Ground numbers using the provided context without inventing fake conversions.
4. Write ALL fields naturally in ${isMl ? "simple everyday Malayalam (മലയാളം)" : "plain everyday English"}.
5. Be ultra-concise for speed: simpleAnswer (1–2 short sentences), visualPicture (1 vivid sentence), realLifeAnalogies (3 short single-line comparisons), bibleMeaningNote (1 sentence), quickQuizTip (1 short fact).`;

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
    const explainClient = createGeminiClient(apiKey, 45000);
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

// Endpoints: Imported VerseView Song Lyrics Database (4,936 songs across Malayalam, Sunday School, and English)
app.get("/api/songs/categories", async (_req, res) => {
  const index = await getSongsCatalogIndexAsync(__dirname);
  res.setHeader("Cache-Control", "no-store");
  res.json({
    source: index.source,
    totalSongs: index.totalSongs,
    categories: index.categories,
  });
});

app.get("/api/songs/search", async (req, res) => {
  const index = await getSongsCatalogIndexAsync(__dirname);
  const category = String(req.query.category || "all");
  const query = String(req.query.q || "");
  const letter = String(req.query.letter || "");
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || "40"), 10) || 40));

  let ids: number[] | undefined;
  if (typeof req.query.ids === "string") {
    ids = req.query.ids
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0);
  }

  const result = searchSongsIndex(index, {
    category,
    query,
    letter,
    ids,
    page,
    limit,
  });

  res.setHeader("Cache-Control", "no-store");
  res.json(result);
});

app.get("/api/songs/:id", async (req, res) => {
  const id = parseInt(String(req.params.id || ""), 10);
  if (!Number.isFinite(id) || id <= 0) {
    res.status(400).json({ error: "Invalid song ID." });
    return;
  }
  const index = await getSongsCatalogIndexAsync(__dirname);
  const song = getSongDetailById(index, id);
  if (!song) {
    res.status(404).json({ error: "Song not found." });
    return;
  }
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.json({ song });
});

// Endpoints: Room-scoped Worship Projector SSE Sync Relay (bridges partitioned iframes, separate windows, or secondary devices)
const MAX_PROJECTOR_ROOMS = 200;
type ProjectorClientRole = "output" | "remote" | "console";

interface ProjectorRoomChannel {
  state: ProjectorState | null;
  updatedAt: number;
  clients: Map<express.Response, ProjectorClientRole>;
}
const projectorRooms = new Map<string, ProjectorRoomChannel>();

function countClientsByRole(room: ProjectorRoomChannel | undefined): {
  connectedOutputs: number;
  connectedRemotes: number;
} {
  if (!room) return { connectedOutputs: 0, connectedRemotes: 0 };
  let connectedOutputs = 0;
  let connectedRemotes = 0;
  for (const role of room.clients.values()) {
    if (role === "remote") connectedRemotes += 1;
    else if (role === "output") connectedOutputs += 1;
  }
  return { connectedOutputs, connectedRemotes };
}

function broadcastRoomState(room: ProjectorRoomChannel): void {
  if (!room.state) return;
  const frame = `data: ${JSON.stringify({ state: room.state })}\n\n`;
  for (const client of Array.from(room.clients.keys())) {
    if (client.writableEnded || client.destroyed) {
      room.clients.delete(client);
      continue;
    }
    try {
      client.write(frame);
    } catch {
      room.clients.delete(client);
    }
  }
}

function getOrCreateProjectorRoom(roomId: string): ProjectorRoomChannel {
  const key = roomId.toLowerCase();
  const existing = projectorRooms.get(key);
  if (existing) {
    return existing;
  }
  if (projectorRooms.size >= MAX_PROJECTOR_ROOMS) {
    let evictKey: string | null = null;
    let oldestTs = Infinity;
    for (const [k, entry] of projectorRooms.entries()) {
      if (entry.clients.size === 0 && entry.updatedAt < oldestTs) {
        oldestTs = entry.updatedAt;
        evictKey = k;
      }
    }
    if (!evictKey) {
      oldestTs = Infinity;
      for (const [k, entry] of projectorRooms.entries()) {
        if (entry.updatedAt < oldestTs) {
          oldestTs = entry.updatedAt;
          evictKey = k;
        }
      }
    }
    if (evictKey) {
      projectorRooms.delete(evictKey);
    }
  }
  const created: ProjectorRoomChannel = {
    state: null,
    updatedAt: Date.now(),
    clients: new Map(),
  };
  projectorRooms.set(key, created);
  return created;
}

app.post("/api/projector/state", (req, res) => {
  const body = req.body as { room?: unknown; state?: unknown } | undefined;
  const roomId = sanitizeProjectorRoomId(
    typeof body?.room === "string" ? body.room : null
  );
  if (!roomId) {
    res.status(400).json({ error: "Invalid projector room ID." });
    return;
  }
  const incoming = body?.state;
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) {
    res.status(400).json({ error: "Invalid projector state payload." });
    return;
  }

  const nextState = normalizeProjectorState(incoming);
  const room = getOrCreateProjectorRoom(roomId);
  const prevTs = typeof room.state?.updatedAt === "number" ? room.state.updatedAt : 0;
  const nextTs = nextState.updatedAt;
  const prevHasSlides =
    Boolean(room.state) &&
    Math.max(room.state!.slides.length, room.state!.slidesSecondary.length) > 0;
  const nextHasSlides =
    Math.max(nextState.slides.length, nextState.slidesSecondary.length) > 0;

  // Never let a freshly opened empty tab (updatedAt === 0, no slides) wipe an active live room
  const isEmptyInitialPublish = nextTs === 0 && !nextHasSlides && prevHasSlides;
  const shouldAccept =
    !isEmptyInitialPublish &&
    (!room.state || (nextTs > 0 && nextTs >= prevTs) || (nextTs === 0 && prevTs === 0));

  if (shouldAccept) {
    room.state = nextState;
    room.updatedAt = Date.now();
    broadcastRoomState(room);
  }

  const counts = countClientsByRole(room);
  res.setHeader("Cache-Control", "no-store");
  res.json({ ok: true, room: roomId, ...counts, updatedAt: room.state?.updatedAt ?? 0 });
});

app.post("/api/projector/command", async (req, res) => {
  const body = req.body as { room?: unknown; command?: unknown } | undefined;
  const roomId = sanitizeProjectorRoomId(
    typeof body?.room === "string" ? body.room : null
  );
  if (!roomId) {
    res.status(400).json({ error: "Invalid projector room ID." });
    return;
  }

  const rawCmd = body?.command as Partial<ProjectorRemoteCommand> | undefined;
  if (!rawCmd || typeof rawCmd !== "object" || typeof rawCmd.type !== "string") {
    res.status(400).json({ error: "Invalid remote command payload." });
    return;
  }

  const room = projectorRooms.get(roomId.toLowerCase());
  if (!room || !room.state) {
    res.status(404).json({ error: "Room not active yet. Open the Projector Console first." });
    return;
  }

  const nowTs = Math.max(Date.now(), (room.state.updatedAt || 0) + 1);
  let resolvedSongDetail = null;
  if (rawCmd.type === "project-schedule-item" && typeof rawCmd.itemId === "string") {
    const queueItem = (room.state.serviceQueue || []).find((entry) => entry.id === rawCmd.itemId);
    if (queueItem?.kind === "song" && !queueItem.slides?.length && queueItem.song.id > 0) {
      resolvedSongDetail = getSongDetailById(await getSongsCatalogIndexAsync(__dirname), queueItem.song.id);
    }
  }
  const result = applyRemoteProjectorCommand(
    room.state,
    rawCmd as ProjectorRemoteCommand,
    nowTs,
    resolvedSongDetail
  );
  if (!result.applied) {
    const statusCode = room.state.remoteControlEnabled === false ? 403 : 400;
    res.status(statusCode).json({ error: result.reason || "Command rejected.", state: room.state });
    return;
  }

  room.state = normalizeProjectorState(result.state);
  room.updatedAt = Date.now();
  broadcastRoomState(room);

  res.setHeader("Cache-Control", "no-store");
  res.json({ ok: true, room: roomId, state: room.state });
});

app.get("/api/projector/stream", (req, res) => {
  const roomId = sanitizeProjectorRoomId(
    typeof req.query.room === "string" ? req.query.room : null
  );
  if (!roomId) {
    res.status(400).json({ error: "Invalid projector room ID." });
    return;
  }

  const rawRole = typeof req.query.role === "string" ? req.query.role : "output";
  const role: ProjectorClientRole =
    rawRole === "remote" || rawRole === "console" ? rawRole : "output";

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const room = getOrCreateProjectorRoom(roomId);
  room.clients.set(res, role);
  room.updatedAt = Date.now();

  try {
    if (room.state) {
      res.write(`data: ${JSON.stringify({ state: room.state })}\n\n`);
    } else {
      res.write(": connected\n\n");
    }
  } catch {
    room.clients.delete(res);
    return;
  }

  const cleanup = () => {
    clearInterval(heartbeat);
    room.clients.delete(res);
  };

  const heartbeat = setInterval(() => {
    if (res.writableEnded || res.destroyed) {
      cleanup();
      return;
    }
    try {
      res.write(": ping\n\n");
    } catch {
      cleanup();
    }
  }, 20000);

  req.on("close", cleanup);
  res.on("error", cleanup);
});

app.get("/api/projector/status", (req, res) => {
  const roomId = sanitizeProjectorRoomId(
    typeof req.query.room === "string" ? req.query.room : null
  );
  if (!roomId) {
    res.status(400).json({ error: "Invalid projector room ID." });
    return;
  }
  const room = projectorRooms.get(roomId.toLowerCase());
  const counts = countClientsByRole(room);
  res.setHeader("Cache-Control", "no-store");
  res.json({
    room: roomId,
    ...counts,
    hasState: Boolean(room?.state),
    updatedAt: room?.state?.updatedAt ?? 0,
  });
});

function resolveOfflineDataFile(fileName: string): { filePath: string; stat: fs.Stats } | null {
  const filePath = path.resolve(process.cwd(), "data", fileName);
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return null;
    return { filePath, stat };
  } catch {
    return null;
  }
}

function streamOfflineBundle(
  res: express.Response,
  fileName: string
): void {
  const resolved = resolveOfflineDataFile(fileName);
  if (!resolved) {
    res.status(404).json({ error: `Offline bundle ${fileName} not found.` });
    return;
  }
  const version = buildBundleVersion(resolved.stat.size, resolved.stat.mtimeMs);
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("Content-Length", String(resolved.stat.size));
  res.setHeader("Cache-Control", "public, max-age=86400");
  res.setHeader("ETag", `"${version}"`);
  res.setHeader("X-Content-Type-Options", "nosniff");
  const stream = fs.createReadStream(resolved.filePath);
  stream.on("error", () => {
    if (!res.headersSent) {
      res.status(500).json({ error: "Failed to read offline bundle." });
    } else {
      res.end();
    }
  });
  stream.pipe(res);
}

app.get("/api/offline/manifest", (_req, res) => {
  const bible = resolveOfflineDataFile("bible-corpus-parallel.json.gz");
  const songs = resolveOfflineDataFile("songs-catalog.json.gz");
  if (!bible || !songs) {
    res.status(404).json({ error: "Offline data bundles are not available." });
    return;
  }
  const bibleVersion = buildBundleVersion(bible.stat.size, bible.stat.mtimeMs);
  const songsVersion = buildBundleVersion(songs.stat.size, songs.stat.mtimeMs);
  res.setHeader("Cache-Control", "no-store");
  res.json({
    version: `${bibleVersion}:${songsVersion}`,
    bible: {
      url: "/api/offline/bible-bundle",
      sizeBytes: bible.stat.size,
      version: bibleVersion,
      updatedAt: Math.floor(bible.stat.mtimeMs),
    },
    songs: {
      url: "/api/offline/songs-bundle",
      sizeBytes: songs.stat.size,
      version: songsVersion,
      updatedAt: Math.floor(songs.stat.mtimeMs),
    },
  });
});

app.get("/api/offline/bible-bundle", (_req, res) => {
  streamOfflineBundle(res, "bible-corpus-parallel.json.gz");
});

app.get("/api/offline/songs-bundle", (_req, res) => {
  streamOfflineBundle(res, "songs-catalog.json.gz");
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

const SERVER_BOOT_TIMESTAMP = Date.now();
let cachedDevRevision: { value: string; expiresAt: number } | null = null;

function collectTreeRevisionStats(dirPath: string): { count: number; maxMtimeMs: number } {
  let count = 0;
  let maxMtimeMs = 0;
  const stack = [dirPath];
  while (stack.length > 0) {
    const current = stack.pop()!;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith(".")) {
        continue;
      }
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else {
        count += 1;
        try {
          const stat = fs.statSync(fullPath);
          if (stat.mtimeMs > maxMtimeMs) maxMtimeMs = stat.mtimeMs;
        } catch {
          // Ignore transient file reads
        }
      }
    }
  }
  return { count, maxMtimeMs };
}

function getDevBuildRevision(): string {
  const now = Date.now();
  if (cachedDevRevision && now < cachedDevRevision.expiresAt) {
    return cachedDevRevision.value;
  }
  const srcStats = collectTreeRevisionStats(path.resolve(__dirname, "src"));
  const pubStats = collectTreeRevisionStats(path.resolve(__dirname, "public"));
  let indexMtime = 0;
  try {
    indexMtime = fs.statSync(path.resolve(__dirname, "index.html")).mtimeMs;
  } catch {
    indexMtime = 0;
  }
  const maxMtime = Math.floor(Math.max(srcStats.maxMtimeMs, pubStats.maxMtimeMs, indexMtime));
  const value = `dev-${SERVER_BOOT_TIMESTAMP}-${srcStats.count + pubStats.count}-${maxMtime}`;
  cachedDevRevision = { value, expiresAt: now + 1500 };
  return value;
}

app.get("/api/app-version", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  if (process.env.NODE_ENV !== "production") {
    const buildRevision = getDevBuildRevision();
    res.json({ mode: "development", entryScript: null, swRevision: null, buildRevision });
    return;
  }
  const distDir = path.resolve(__dirname, "dist");
  let entryScript: string | null = null;
  let swRevision: string | null = null;
  try {
    const html = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
    const match = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/i);
    entryScript = match?.[1] ?? null;
  } catch {
    entryScript = null;
  }
  try {
    const swStat = fs.statSync(path.join(distDir, "sw.js"));
    swRevision = `${swStat.size}-${Math.floor(swStat.mtimeMs)}`;
  } catch {
    swRevision = null;
  }
  const buildRevision = swRevision ? `${entryScript ?? ""}:${swRevision}` : entryScript;
  res.json({ mode: "production", entryScript, swRevision, buildRevision });
});

function readCliFlag(flag: string): string | undefined {
  const args = process.argv.slice(2);
  const idx = args.indexOf(flag);
  if (idx >= 0 && args[idx + 1]) return args[idx + 1];
  const prefix = `${flag}=`;
  const match = args.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

async function startServer() {
  const cliPort = Number(readCliFlag("--port"));
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;

  let PORT = 3000;
  if (Number.isFinite(cliPort) && cliPort > 0) {
    PORT = cliPort;
  } else if (
    process.env.NODE_ENV !== "production" &&
    Number.isFinite(nginxPort) &&
    nginxPort > 0 &&
    envPort === nginxPort
  ) {
    PORT = defaultAppPort;
  } else if (Number.isFinite(envPort) && envPort > 0) {
    PORT = envPort;
  } else {
    PORT = defaultAppPort;
  }
  const HOST = readCliFlag("--host") || process.env.HOST || "0.0.0.0";
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const enableHmr = process.env.VITE_ENABLE_HMR === "true" && process.env.DISABLE_HMR !== "true";
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(enableHmr ? { ws: { server: httpServer } } : { ws: false, hmr: false }),
      },
      appType: "spa",
    });
    if (!enableHmr) {
      app.get("/@vite/client", async (_req, res, next) => {
        try {
          const result = await vite.transformRequest("/@vite/client");
          if (!result?.code) {
            next();
            return;
          }
          // Prevent Vite dev client from falling back to wss://localhost:5173/, which triggers
          // Chrome's "wants to access other apps and services on this device" prompt.
          const safeCode = result.code.replace(
            "transport.connect(createHMRHandler(handleMessage));",
            "/* HMR disabled: skip localhost WebSocket connection */"
          );
          res.setHeader("Content-Type", "application/javascript; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.send(safeCode);
        } catch {
          next();
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use("/src/assets/images", express.static(path.resolve(__dirname, "src/assets/images")));
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const baseName = path.basename(filePath);
          if (baseName === "index.html") {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
          } else if (filePath.endsWith(".webmanifest")) {
            res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
          } else if (baseName === "sw.js" || /^workbox-.*\.js$/.test(baseName)) {
            res.setHeader("Content-Type", "text/javascript; charset=utf-8");
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            res.setHeader("Service-Worker-Allowed", "/");
          }
        },
      })
    );
    app.get("*", (req, res) => {
      if (
        req.path === "/manifest.webmanifest" ||
        req.path === "/sw.js" ||
        /^\/workbox-.*\.js$/.test(req.path)
      ) {
        res.status(404).end();
        return;
      }
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  httpServer.on("error", (err: NodeJS.ErrnoException) => {
    console.error(`[SBN BIBLE server error on ${HOST}:${PORT}]`, err.message);
    process.exit(1);
  });

  httpServer.listen(PORT, HOST, () => {
    console.log(`SBN BIBLE server running at http://localhost:${PORT}`);
    setTimeout(() => {
      void getSongsCatalogIndexAsync(__dirname)
        .then(() => loadBibleSearchIndexAsync(__dirname))
        .catch(() => {
          // Ignore warm-up errors; request handlers retry cleanly
        });
    }, 2500);
  });
}

startServer().catch((err) => {
  console.error("[SBN BIBLE fatal startup error]", err);
  process.exit(1);
});
