export type AudioVoiceId = "Kore" | "Zephyr" | "Charon" | "Puck" | "Fenrir";

export type AudioReadingTone = "natural" | "devotional" | "storytelling" | "reverent" | "quiet";

export type AudioBibleLanguage = "en" | "ml";

export type VerseMood =
  | "comfort"
  | "joy"
  | "prayer"
  | "majesty"
  | "urgent"
  | "dialogue"
  | "wisdom"
  | "narrative";

export interface AudioVoicePreset {
  id: AudioVoiceId;
  nameEn: string;
  nameMl: string;
  roleEn: string;
  roleMl: string;
  gender: "female" | "male";
}

export interface AudioTonePreset {
  id: AudioReadingTone;
  labelEn: string;
  labelMl: string;
  descriptionEn: string;
  descriptionMl: string;
}

export interface AudioToneAcousticProfile {
  rateMultiplier: number;
  gainLevel: number;
  lowShelfDb: number;
  presenceDb: number;
  highShelfDb: number;
}

export interface AudioBiblePreferences {
  voice: AudioVoiceId;
  tone: AudioReadingTone;
  speed: number;
  autoNextChapter: boolean;
}

export const AUDIO_BIBLE_PREFS_STORAGE_KEY = "sbn_audio_bible_prefs_v1";

export const AUDIO_VOICE_PRESETS: ReadonlyArray<AudioVoicePreset> = [
  {
    id: "Kore",
    nameEn: "Grace",
    nameMl: "കൃപ",
    roleEn: "Warm female",
    roleMl: "സ്നേഹപൂർവ്വമായ സ്ത്രീ",
    gender: "female",
  },
  {
    id: "Zephyr",
    nameEn: "Hannah",
    nameMl: "ഹന്നാ",
    roleEn: "Gentle female",
    roleMl: "മൃദുവായ സ്ത്രീ",
    gender: "female",
  },
  {
    id: "Charon",
    nameEn: "Samuel",
    nameMl: "ശമൂവേൽ",
    roleEn: "Deep male",
    roleMl: "ഗംഭീര പുരുഷൻ",
    gender: "male",
  },
  {
    id: "Puck",
    nameEn: "John",
    nameMl: "യോഹന്നാൻ",
    roleEn: "Warm male",
    roleMl: "സൗമ്യനായ പുരുഷൻ",
    gender: "male",
  },
  {
    id: "Fenrir",
    nameEn: "David",
    nameMl: "ദാവീദ്",
    roleEn: "Rich baritone",
    roleMl: "ആഴമുള്ള പുരുഷൻ",
    gender: "male",
  },
] as const;

export const AUDIO_TONE_PRESETS: ReadonlyArray<AudioTonePreset> = [
  {
    id: "natural",
    labelEn: "Natural",
    labelMl: "സ്വാഭാവികം",
    descriptionEn: "Clear, relaxed, everyday human reading",
    descriptionMl: "ലളിതവും സ്വാഭാവികവുമായ മനുഷ്യശബ്ദം",
  },
  {
    id: "devotional",
    labelEn: "Soft & Calm",
    labelMl: "ശാന്തവും മൃദുവും",
    descriptionEn: "Gentle, slow, peaceful pauses",
    descriptionMl: "മൃദുവായതും സാവധാനമുള്ളതുമായ വായന",
  },
  {
    id: "storytelling",
    labelEn: "Storyteller",
    labelMl: "കഥപറച്ചിൽ",
    descriptionEn: "Warm, engaging narrative flow",
    descriptionMl: "ഹൃദ്യവും ജീവസ്സുറ്റതുമായ ആഖ്യാനം",
  },
  {
    id: "reverent",
    labelEn: "Classic Reading",
    labelMl: "ഭക്തിസാന്ദ്രം",
    descriptionEn: "Steady, grounded traditional cadence",
    descriptionMl: "സ്ഥിരതയും ഗാംഭീര്യവുമുള്ള വായന",
  },
  {
    id: "quiet",
    labelEn: "Night Whisper",
    labelMl: "രാത്രി സ്വരം",
    descriptionEn: "Quiet, hushed, restful evening voice",
    descriptionMl: "വളരെ മൃദുവായ ശാന്തമായ രാത്രി സ്വരം",
  },
] as const;

// Keep rateMultiplier at 1 for every tone so Web Audio never warps pitch or
// makes natural speech sound slow-motion. Let the flagship TTS model perform
// the genuine slow, calm, lively, or hushed human cadence natively.
export const AUDIO_TONE_ACOUSTIC_PROFILES: Record<AudioReadingTone, AudioToneAcousticProfile> = {
  natural: {
    rateMultiplier: 1,
    gainLevel: 1,
    lowShelfDb: 0,
    presenceDb: 0,
    highShelfDb: 0,
  },
  devotional: {
    rateMultiplier: 1,
    gainLevel: 0.94,
    lowShelfDb: 1.2,
    presenceDb: -0.2,
    highShelfDb: -1.0,
  },
  storytelling: {
    rateMultiplier: 1,
    gainLevel: 1,
    lowShelfDb: 0,
    presenceDb: 1.0,
    highShelfDb: 0.4,
  },
  reverent: {
    rateMultiplier: 1,
    gainLevel: 0.98,
    lowShelfDb: 1.5,
    presenceDb: 0.2,
    highShelfDb: -0.4,
  },
  quiet: {
    rateMultiplier: 1,
    gainLevel: 0.84,
    lowShelfDb: 1.0,
    presenceDb: -0.8,
    highShelfDb: -2.0,
  },
};

export function getToneAcousticProfile(tone: AudioReadingTone): AudioToneAcousticProfile {
  return AUDIO_TONE_ACOUSTIC_PROFILES[tone] ?? AUDIO_TONE_ACOUSTIC_PROFILES.natural;
}

export const DEFAULT_AUDIO_BIBLE_PREFS: AudioBiblePreferences = {
  voice: "Kore",
  tone: "natural",
  speed: 1,
  autoNextChapter: true,
};

const VALID_VOICE_IDS = new Set<string>(AUDIO_VOICE_PRESETS.map((v) => v.id));
const VALID_TONE_IDS = new Set<string>(AUDIO_TONE_PRESETS.map((t) => t.id));

export function isValidAudioVoiceId(value: unknown): value is AudioVoiceId {
  return typeof value === "string" && VALID_VOICE_IDS.has(value);
}

export function isValidAudioTone(value: unknown): value is AudioReadingTone {
  return typeof value === "string" && VALID_TONE_IDS.has(value);
}

export function clampAudioSpeed(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.max(0.5, Math.min(2, Math.round(num * 100) / 100));
}

export function parseAudioBiblePrefs(raw: string | null | undefined): AudioBiblePreferences {
  if (!raw) return DEFAULT_AUDIO_BIBLE_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<AudioBiblePreferences> | null;
    if (!parsed || typeof parsed !== "object") return DEFAULT_AUDIO_BIBLE_PREFS;
    return {
      voice: isValidAudioVoiceId(parsed.voice) ? parsed.voice : DEFAULT_AUDIO_BIBLE_PREFS.voice,
      tone: isValidAudioTone(parsed.tone) ? parsed.tone : DEFAULT_AUDIO_BIBLE_PREFS.tone,
      speed: parsed.speed !== undefined ? clampAudioSpeed(parsed.speed) : DEFAULT_AUDIO_BIBLE_PREFS.speed,
      autoNextChapter:
        typeof parsed.autoNextChapter === "boolean"
          ? parsed.autoNextChapter
          : DEFAULT_AUDIO_BIBLE_PREFS.autoNextChapter,
    };
  } catch {
    return DEFAULT_AUDIO_BIBLE_PREFS;
  }
}

export function getAudioVoicePreset(id: AudioVoiceId): AudioVoicePreset {
  return AUDIO_VOICE_PRESETS.find((v) => v.id === id) ?? AUDIO_VOICE_PRESETS[0];
}

export const VERSE_MOOD_LABELS: Record<VerseMood, { en: string; ml: string }> = {
  comfort: { en: "Tender & comforting", ml: "ആശ്വാസവും ആർദ്രതയും" },
  joy: { en: "Joyful & grateful", ml: "സന്തോഷവും സ്തുതിയും" },
  prayer: { en: "Heartfelt prayer", ml: "ഹൃദയംഗമമായ പ്രാർത്ഥന" },
  majesty: { en: "Awe & reverence", ml: "ഭക്തിയും മഹത്വവും" },
  urgent: { en: "Earnest & compelling", ml: "ഗൗരവപൂർണ്ണമായ ആഹ്വാനം" },
  dialogue: { en: "Warm dialogue", ml: "സ്വാഭാവിക സംഭാഷണം" },
  wisdom: { en: "Calm reflection", ml: "ശാന്തമായ വിവേകം" },
  narrative: { en: "Warm storytelling", ml: "ഹൃദ്യമായ ആഖ്യാനം" },
};

const WISDOM_BOOKS = new Set(["PRO", "ECC", "JOB", "JAS", "SNG"]);
const PROPHETIC_BOOKS = new Set([
  "ISA",
  "JER",
  "EZK",
  "DAN",
  "HOS",
  "JOL",
  "AMO",
  "OBA",
  "JON",
  "MIC",
  "NAM",
  "HAB",
  "ZEP",
  "HAG",
  "ZEC",
  "MAL",
  "REV",
]);

const COMFORT_EN =
  /\b(comfort|peace|mercy|gentle|shepherd|tears?|weep|wept|sorrow|weary|burden|rest|heal|healed|fear not|do not be afraid|compassion|love|grace|shelter|refuge|still waters|heartache|grief)\b/i;
const COMFORT_ML =
  /(ആശ്വസി|ആശ്വാസം|സമാധാന|കരുണ|ഇടയ[ൻന]|കണ്ണുനീ[ർര]|കരയ|വിലാപ|തളർന്ന|ഭാരം|വിശ്രമ|സൗഖ്യ|സുഖപ്പെടുത്ത|ഭയപ്പെട|അഭയം|സ്നേഹ|കൃപ|ഹൃദയം തകർ)/;

const JOY_EN =
  /\b(rejoice|praise|sing|hallelujah|alleluia|glad|joy|joyful|thanksgiving|thank|blessed be|shout for joy|delight|glory|celebrate|exult|melody)\b/i;
const JOY_ML =
  /(സന്തോഷി|സ്തുതി|ആനന്ദ|ഹല്ലേലൂയാ|പാടുവിൻ|പാടുക|നന്ദി|സ്തോത്രം|ഘോഷി|ആഹ്ലാദി|ധന്യ|മഹത്വം)/;

const PRAYER_EN =
  /\b(o lord|o god|hear my|forgive|have mercy|i cry|help me|save me|teach me|guide me|my father|our father|answer me|deliver me|trust in you|i wait for you)\b/i;
const PRAYER_ML =
  /(കർത്താവേ|ദൈവമേ|പിതാവേ|കേൾക്കേണമേ|ക്ഷമിക്കേണമേ|കരുണ തോന്നേണമേ|സഹായിക്കേണമേ|രക്ഷിക്കേണമേ|നടത്തേണമേ|പഠിപ്പിക്കേണമേ|കാത്തിരിക്കുന്നു|പ്രാർത്ഥി|അപേക്ഷി)/;

const MAJESTY_EN =
  /\b(throne|almighty|holy,?\s+holy|heavens?|thunder|lightning|creation|created|everlasting|eternal|light|majesty|sovereign|glorious|earth trembles)\b/i;
const MAJESTY_ML =
  /(സിംഹാസനം|സർവ്വശക്ത|പരിശുദ്ധ|ആകാശ|ഇടിമുഴക്കം|മിന്നൽ|സൃഷ്ടി|നിത്യ|ശാശ്വത|പ്രകാശം|വെളിച്ചം|മഹത്വ|ഭൂമി കുലു)/;

const URGENT_EN =
  /\b(woe|repent|watch out|beware|behold|take heed|flee|turn back|wake up|stay awake)\b/i;
const URGENT_ML = /(അയ്യോ|മാനസാന്തര|ജാഗരി|സൂക്ഷി|കരുതിയിരി|ഉണരുവിൻ|ഇതാ,)/;

const DIALOGUE_EN = /[“”"]|\bsaid to\b|\banswered\b|\breplied\b|\basked\b/i;
const DIALOGUE_ML = /[“”"]|പറഞ്ഞു\s*:|അവളോട്|അവനോട്|അവരോട്|ചോദിച്ചു/;

const WISDOM_EN =
  /\b(wisdom|wise|understanding|truth|righteous|folly|fool|blessed are|blessed is|commandment|meditate|counsel|knowledge|patience|humble)\b/i;
const WISDOM_ML = /(ജ്ഞാനം|ജ്ഞാനി|വിവേക|സത്യം|നീതിമാൻ|ഭോഷൻ|ഭാഗ്യവാൻ|ഭാഗ്യമുള്ള|കല്പന|ഉപദേശം|അറിവ്|ക്ഷമ|താഴ്മ)/;

/**
 * Infers the emotional register of a Bible verse in English or Malayalam
 * so narration carries natural human feeling rather than flat AI cadence.
 */
export function detectVerseMood(params: {
  text: string;
  bookId?: string;
  language: AudioBibleLanguage;
}): VerseMood {
  const { text, bookId = "", language } = params;
  const normalized = text.trim();
  if (!normalized) return "narrative";

  const isMl = language === "ml";

  // Direct prayers & cries of the heart take top emotional priority
  if ((isMl ? PRAYER_ML : PRAYER_EN).test(normalized)) return "prayer";
  if ((isMl ? COMFORT_ML : COMFORT_EN).test(normalized)) return "comfort";
  if ((isMl ? JOY_ML : JOY_EN).test(normalized)) return "joy";
  if ((isMl ? URGENT_ML : URGENT_EN).test(normalized)) return "urgent";
  if ((isMl ? MAJESTY_ML : MAJESTY_EN).test(normalized)) return "majesty";
  if ((isMl ? DIALOGUE_ML : DIALOGUE_EN).test(normalized)) return "dialogue";
  if ((isMl ? WISDOM_ML : WISDOM_EN).test(normalized)) return "wisdom";

  const upperBook = bookId.toUpperCase();
  if (upperBook === "PSA" || upperBook === "LAM") return "prayer";
  if (WISDOM_BOOKS.has(upperBook)) return "wisdom";
  if (PROPHETIC_BOOKS.has(upperBook)) return "majesty";
  return "narrative";
}

const CONCISE_TONE_STYLES: Record<AudioReadingTone, { en: string; ml: string; inlineEn: string }> = {
  natural: {
    en: "Clear, relaxed, natural everyday voice. Warm and unhurried.",
    ml: "Clear, relaxed, natural Kerala Malayalam voice. Unhurried everyday pace.",
    inlineEn: "Read in a clear, relaxed, natural voice:",
  },
  devotional: {
    en: "Soft, gentle, slow, calm voice with peaceful pauses.",
    ml: "Soft, gentle, slow, calm Kerala Malayalam voice with peaceful pauses.",
    inlineEn: "Read softly, gently, and calmly with slow pauses:",
  },
  storytelling: {
    en: "Warm, lively, engaging storyteller with natural rise and fall.",
    ml: "Warm, lively, engaging Kerala Malayalam storyteller with natural intonation.",
    inlineEn: "Read like a warm, lively, engaging storyteller:",
  },
  reverent: {
    en: "Steady, grounded, dignified classic Scripture reading.",
    ml: "Steady, grounded, dignified classic Malayalam Scripture reading.",
    inlineEn: "Read in a steady, grounded, dignified voice:",
  },
  quiet: {
    en: "Very quiet, hushed, low, slow restful bedtime voice.",
    ml: "Very quiet, hushed, low, slow restful bedtime Malayalam voice.",
    inlineEn: "Read very quietly, softly, and slowly like a calm bedtime voice:",
  },
};

const SUBTLE_MOOD_NOTES: Record<VerseMood, string> = {
  comfort: "Gentle warmth.",
  joy: "Light, grateful tone.",
  prayer: "Quiet sincerity.",
  majesty: "Calm, steady weight.",
  urgent: "Clear, earnest focus.",
  dialogue: "Natural conversational phrasing.",
  wisdom: "Thoughtful, even pace.",
  narrative: "Easy, natural flow.",
};

/**
 * Builds crisp, natural, un-dramatic voice direction for Gemini expressive TTS
 * tailored to both English and Malayalam reading prosody.
 * Short positive directions outperform long theatrical essays and avoid over-acting.
 */
export function buildVerseNarrationStyle(params: {
  text: string;
  bookId?: string;
  language: AudioBibleLanguage;
  tone: AudioReadingTone;
}): { style: string; mood: VerseMood; inlinePrompt: string } {
  const { text, bookId, language, tone } = params;
  const mood = detectVerseMood({ text, bookId, language });
  const isMl = language === "ml";
  const preset = CONCISE_TONE_STYLES[tone] ?? CONCISE_TONE_STYLES.natural;

  // Keep user's explicit tone pure and distinct; only add a light mood hint on Natural.
  const style =
    tone === "natural"
      ? `${isMl ? preset.ml : preset.en} ${SUBTLE_MOOD_NOTES[mood]}`
      : isMl
        ? preset.ml
        : preset.en;

  return {
    mood,
    style,
    inlinePrompt: preset.inlineEn,
  };
}

/**
 * Ensures a short, deeply human sample phrase for one-tap voice auditioning.
 */
export function buildVoicePreviewText(language: AudioBibleLanguage): string {
  return language === "ml"
    ? "യഹോവ എന്റെ ഇടയനാകുന്നു; എനിക്കു മുട്ടുണ്ടാകയില്ല."
    : "The Lord is my shepherd; I shall not want. He leads me beside still waters.";
}

/**
 * Cleans stray formatting artifacts from verse text before TTS synthesis
 * while keeping every word completely faithful to Scripture.
 */
export function prepareVerseTextForSpeech(text: string): string {
  return text
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, (ch) => (ch === "\u200D" || ch === "\u200C" ? ch : ""))
    .replace(/\s+/g, " ")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*:\s*([“”"'])/g, ": $1")
    .trim();
}

/**
 * Joins consecutive verses with natural breathing punctuation so voices never
 * rush from the end of one verse directly into the start of the next.
 */
export function joinVersesWithBreath(texts: ReadonlyArray<string>): string {
  return texts
    .map((raw) => {
      const cleaned = prepareVerseTextForSpeech(raw);
      if (!cleaned) return "";
      if (/[.!?।…]["”'’)]*$/.test(cleaned)) return cleaned;
      if (/[,;:]$/.test(cleaned)) return `${cleaned.slice(0, -1)}.`;
      return `${cleaned}.`;
    })
    .filter(Boolean)
    .join(" ");
}

export interface TtsApiRequestPayload {
  text: string;
  language: AudioBibleLanguage;
  voice: AudioVoiceId;
  tone: AudioReadingTone;
  bookId?: string;
  chapter?: number;
  verse?: number;
}

export function validateTtsRequest(
  raw: unknown
): { ok: true; data: TtsApiRequestPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const body = raw as Record<string, unknown>;
  const rawText = typeof body.text === "string" ? prepareVerseTextForSpeech(body.text) : "";
  if (!rawText) {
    return { ok: false, error: "Verse text is required." };
  }
  if (rawText.length > 1200) {
    return { ok: false, error: "Verse text is too long for single-verse narration." };
  }

  const language: AudioBibleLanguage = body.language === "ml" ? "ml" : "en";
  const voice: AudioVoiceId = isValidAudioVoiceId(body.voice)
    ? body.voice
    : DEFAULT_AUDIO_BIBLE_PREFS.voice;
  const tone: AudioReadingTone = isValidAudioTone(body.tone)
    ? body.tone
    : DEFAULT_AUDIO_BIBLE_PREFS.tone;

  const bookId =
    typeof body.bookId === "string" && /^[A-Za-z0-9]{2,6}$/.test(body.bookId.trim())
      ? body.bookId.trim().toUpperCase()
      : undefined;
  const chapter =
    typeof body.chapter === "number" && Number.isFinite(body.chapter) && body.chapter > 0
      ? Math.floor(body.chapter)
      : undefined;
  const verse =
    typeof body.verse === "number" && Number.isFinite(body.verse) && body.verse > 0
      ? Math.floor(body.verse)
      : undefined;

  return {
    ok: true,
    data: {
      text: rawText,
      language,
      voice,
      tone,
      bookId,
      chapter,
      verse,
    },
  };
}

export interface AudioVerseItem {
  verse: number;
  text: string;
}

export interface ChapterAudioChunk {
  index: number;
  verses: AudioVerseItem[];
  startVerse: number;
  endVerse: number;
  combinedText: string;
  weights: number[];
  totalWeight: number;
}

/**
 * Computes a relative speaking-duration weight for a verse so the active
 * verse highlight tracks smoothly along a continuous multi-verse audio stream.
 */
export function computeVerseSpeechWeight(text: string, isMalayalam: boolean): number {
  const cleaned = prepareVerseTextForSpeech(text);
  if (!cleaned) return 1;
  // Characters track Malayalam agglutinative syllables much better than space-delimited words
  const charBase = isMalayalam ? cleaned.length * 1.05 : cleaned.length;
  const punctuationBonus = (cleaned.match(/[.,;:?!।]/g) || []).length * (isMalayalam ? 8 : 6);
  return Math.max(12, charBase + punctuationBonus);
}

/**
 * Groups consecutive chapter verses into continuous narration chunks so the
 * Audio Bible streams smoothly across verses with natural human phrasing and
 * zero loading gaps between verses.
 */
export function buildChapterAudioChunks(
  verses: ReadonlyArray<AudioVerseItem>,
  options: {
    language: AudioBibleLanguage;
    startFromVerse?: number | null;
    firstChunkMaxChars?: number;
    maxCharsPerChunk?: number;
    maxVersesPerChunk?: number;
  }
): ChapterAudioChunk[] {
  const {
    language,
    startFromVerse = null,
    // Keep the very first chunk slightly tighter only if the chapter is huge, so playback begins fast
    firstChunkMaxChars = 1100,
    maxCharsPerChunk = 1600,
    maxVersesPerChunk = 8,
  } = options;
  const isMl = language === "ml";

  let startIdx = 0;
  if (startFromVerse !== null) {
    const found = verses.findIndex((v) => v.verse === startFromVerse);
    if (found >= 0) startIdx = found;
  }

  const sliced = verses.slice(startIdx).filter((v) => prepareVerseTextForSpeech(v.text).length > 0);
  if (sliced.length === 0) return [];

  const chunks: ChapterAudioChunk[] = [];
  let current: AudioVerseItem[] = [];
  let currentLen = 0;

  const flush = () => {
    if (current.length === 0) return;
    const weights = current.map((v) => computeVerseSpeechWeight(v.text, isMl));
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    const combinedText = joinVersesWithBreath(current.map((v) => v.text));
    chunks.push({
      index: chunks.length,
      verses: current,
      startVerse: current[0].verse,
      endVerse: current[current.length - 1].verse,
      combinedText,
      weights,
      totalWeight,
    });
    current = [];
    currentLen = 0;
  };

  for (const item of sliced) {
    const cleanedLen = prepareVerseTextForSpeech(item.text).length;
    const charLimit = chunks.length === 0 ? firstChunkMaxChars : maxCharsPerChunk;
    const wouldExceedChars = current.length > 0 && currentLen + cleanedLen + 1 > charLimit;
    const wouldExceedVerses = current.length >= maxVersesPerChunk;
    if (wouldExceedChars || wouldExceedVerses) {
      flush();
    }
    current.push(item);
    currentLen += cleanedLen + 1;
  }
  flush();

  return chunks;
}

/**
 * Estimates which verse inside a continuous chunk is currently being spoken
 * given the chunk's elapsed audio progress [0..1].
 */
export function resolveVerseInChunk(chunk: ChapterAudioChunk, progress: number): number {
  if (chunk.verses.length === 0) return chunk.startVerse;
  if (chunk.verses.length === 1 || chunk.totalWeight <= 0) return chunk.verses[0].verse;
  const clamped = Math.max(0, Math.min(0.9999, Number.isFinite(progress) ? progress : 0));
  const target = clamped * chunk.totalWeight;
  let acc = 0;
  for (let i = 0; i < chunk.verses.length; i++) {
    acc += chunk.weights[i];
    if (target <= acc) return chunk.verses[i].verse;
  }
  return chunk.verses[chunk.verses.length - 1].verse;
}

/**
 * Estimates the spoken duration (seconds) of a text block at 1x speed so the
 * live verse highlighter stays smooth even while the stream is still arriving.
 */
export function estimateChunkSecondsAtNormalRate(
  text: string,
  language: AudioBibleLanguage
): number {
  const cleaned = prepareVerseTextForSpeech(text);
  if (!cleaned) return 1;
  const charsPerSecond = language === "ml" ? 13.5 : 14.5;
  return Math.max(1.5, cleaned.length / charsPerSecond);
}

/**
 * Validates a continuous multi-verse streaming TTS payload.
 */
export function validateTtsStreamRequest(
  raw: unknown
): { ok: true; data: TtsApiRequestPayload } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const body = raw as Record<string, unknown>;
  const rawText = typeof body.text === "string" ? prepareVerseTextForSpeech(body.text) : "";
  if (!rawText) {
    return { ok: false, error: "Narration text is required." };
  }
  if (rawText.length > 4500) {
    return { ok: false, error: "Narration chunk is too long." };
  }

  const language: AudioBibleLanguage = body.language === "ml" ? "ml" : "en";
  const voice: AudioVoiceId = isValidAudioVoiceId(body.voice)
    ? body.voice
    : DEFAULT_AUDIO_BIBLE_PREFS.voice;
  const tone: AudioReadingTone = isValidAudioTone(body.tone)
    ? body.tone
    : DEFAULT_AUDIO_BIBLE_PREFS.tone;

  const bookId =
    typeof body.bookId === "string" && /^[A-Za-z0-9]{2,6}$/.test(body.bookId.trim())
      ? body.bookId.trim().toUpperCase()
      : undefined;
  const chapter =
    typeof body.chapter === "number" && Number.isFinite(body.chapter) && body.chapter > 0
      ? Math.floor(body.chapter)
      : undefined;
  const verse =
    typeof body.verse === "number" && Number.isFinite(body.verse) && body.verse > 0
      ? Math.floor(body.verse)
      : undefined;

  return {
    ok: true,
    data: {
      text: rawText,
      language,
      voice,
      tone,
      bookId,
      chapter,
      verse,
    },
  };
}

export interface ChapterStreamQueryParams {
  bookId: string;
  chapter: number;
  translationId: string;
  language: AudioBibleLanguage;
  voice: AudioVoiceId;
  tone: AudioReadingTone;
  startVerse: number;
}

/**
 * Validates query parameters for GET /api/audio/chapter-stream so <audio src="...">
 * can stream an entire Bible chapter continuously without background JS fetches.
 */
export function validateChapterStreamQuery(
  raw: Record<string, unknown> | null | undefined
): { ok: true; data: ChapterStreamQueryParams } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid query parameters." };
  }

  const bookRaw = typeof raw.bookId === "string" ? raw.bookId.trim().toUpperCase() : "";
  if (!/^[A-Za-z0-9]{2,6}$/.test(bookRaw)) {
    return { ok: false, error: "Valid bookId is required." };
  }

  const chapterNum = Number(raw.chapter);
  if (!Number.isFinite(chapterNum) || chapterNum < 1 || chapterNum > 150) {
    return { ok: false, error: "Valid chapter number is required." };
  }

  const translationRaw =
    typeof raw.translationId === "string" ? raw.translationId.trim().toLowerCase() : "en-web";
  if (!/^[a-z0-9_-]{2,32}$/.test(translationRaw)) {
    return { ok: false, error: "Valid translationId is required." };
  }

  const startVerseRaw = raw.startVerse !== undefined ? Number(raw.startVerse) : 1;
  const startVerse =
    Number.isFinite(startVerseRaw) && startVerseRaw >= 1 && startVerseRaw <= 200
      ? Math.floor(startVerseRaw)
      : 1;

  const language: AudioBibleLanguage =
    raw.language === "ml" || translationRaw.startsWith("ml") ? "ml" : "en";
  const voice: AudioVoiceId = isValidAudioVoiceId(raw.voice)
    ? raw.voice
    : DEFAULT_AUDIO_BIBLE_PREFS.voice;
  const tone: AudioReadingTone = isValidAudioTone(raw.tone)
    ? raw.tone
    : DEFAULT_AUDIO_BIBLE_PREFS.tone;

  return {
    ok: true,
    data: {
      bookId: bookRaw,
      chapter: Math.floor(chapterNum),
      translationId: translationRaw,
      language,
      voice,
      tone,
      startVerse,
    },
  };
}

/**
 * Builds the direct GET URL for <audio src="..."> progressive chapter MP3 streaming.
 */
export function buildChapterStreamUrl(params: ChapterStreamQueryParams): string {
  const qs = new URLSearchParams({
    bookId: params.bookId.toUpperCase(),
    chapter: String(Math.max(1, Math.floor(params.chapter))),
    translationId: params.translationId,
    language: params.language,
    voice: params.voice,
    tone: params.tone,
    startVerse: String(Math.max(1, Math.floor(params.startVerse || 1))),
  });
  return `/api/audio/chapter-stream?${qs.toString()}`;
}

export const CHAPTER_CHUNK_GAP_SECONDS = 0.35;

/**
 * Estimates total duration and resolves which verse is currently being spoken
 * at `elapsedSeconds` inside a single continuous chapter MP3 stream (handling
 * both live progressive streams where el.duration is Infinity and completed streams).
 */
export function resolveChapterStreamVerse(params: {
  chunks: ReadonlyArray<ChapterAudioChunk>;
  elapsedSeconds: number;
  language: AudioBibleLanguage;
  knownDurationSeconds?: number | null;
}): {
  verse: number;
  chunkIndex: number;
  estimatedTotalSeconds: number;
  effectiveDurationSeconds: number;
} {
  const { chunks, elapsedSeconds, language, knownDurationSeconds } = params;
  if (chunks.length === 0) {
    return {
      verse: 1,
      chunkIndex: 0,
      estimatedTotalSeconds: 0,
      effectiveDurationSeconds: 0,
    };
  }

  const chunkDurations = chunks.map(
    (chunk, idx) =>
      estimateChunkSecondsAtNormalRate(chunk.combinedText, language) +
      (idx > 0 ? CHAPTER_CHUNK_GAP_SECONDS : 0)
  );
  const estimatedTotalSeconds = chunkDurations.reduce((sum, d) => sum + d, 0);
  const hasKnownDuration =
    typeof knownDurationSeconds === "number" &&
    Number.isFinite(knownDurationSeconds) &&
    knownDurationSeconds > 0;
  const effectiveDurationSeconds = hasKnownDuration
    ? knownDurationSeconds!
    : Math.max(estimatedTotalSeconds, (Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0) + 1);

  const safeElapsed = Math.max(0, Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0);
  // If finite total duration is known, map elapsed linearly onto estimated chunk durations
  const mappedElapsed =
    hasKnownDuration && estimatedTotalSeconds > 0
      ? (safeElapsed / knownDurationSeconds!) * estimatedTotalSeconds
      : safeElapsed;

  let acc = 0;
  for (let i = 0; i < chunks.length; i++) {
    const dur = chunkDurations[i];
    if (mappedElapsed <= acc + dur || i === chunks.length - 1) {
      const localElapsed = Math.max(0, mappedElapsed - acc);
      const progress = dur > 0 ? Math.max(0, Math.min(0.9999, localElapsed / dur)) : 0;
      return {
        verse: resolveVerseInChunk(chunks[i], progress),
        chunkIndex: i,
        estimatedTotalSeconds,
        effectiveDurationSeconds,
      };
    }
    acc += dur;
  }

  const last = chunks[chunks.length - 1];
  return {
    verse: last.endVerse,
    chunkIndex: chunks.length - 1,
    estimatedTotalSeconds,
    effectiveDurationSeconds,
  };
}

/**
 * Safely splits an arbitrary byte chunk of 16-bit LE PCM audio into even-length
 * samples plus a 0-or-1-byte remainder carried into the next network chunk so
 * samples never become misaligned or crackle.
 */
export function splitInt16PcmBytes(
  incoming: Uint8Array,
  carry: Uint8Array | null
): { evenBytes: Uint8Array; remainder: Uint8Array | null } {
  let combined: Uint8Array;
  if (carry && carry.length > 0) {
    combined = new Uint8Array(carry.length + incoming.length);
    combined.set(carry, 0);
    combined.set(incoming, carry.length);
  } else {
    combined = incoming;
  }

  const evenLength = combined.length - (combined.length % 2);
  if (evenLength === combined.length) {
    return { evenBytes: combined, remainder: null };
  }
  return {
    evenBytes: combined.subarray(0, evenLength),
    remainder: combined.subarray(evenLength),
  };
}

/**
 * Checks whether a Gemini error indicates a 429 / quota / rate-limit failure.
 */
export function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /RESOURCE_EXHAUSTED|"code":\s*429|\bstatus[^0-9]*429\b|\b429\b|rate[- ]limit|limit exceeded|quota/i.test(
    msg
  );
}

/**
 * Checks whether a Gemini error indicates an exhausted daily request quota.
 */
export function isDailyQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /requests per day|per day on free tier|daily.*quota|quota.*day/i.test(msg);
}

/**
 * Extracts a retry delay (in milliseconds) from Gemini rate-limit messages such as
 * "Please retry in 14h52m47s" or "Please retry in 42.5s". Clamped between 5s and 24h.
 */
export function parseRetryDelayMs(err: unknown, fallbackMs = 15 * 60 * 1000): number {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const hmsMatch = msg.match(
    /retry\s+in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i
  );
  if (hmsMatch && (hmsMatch[1] || hmsMatch[2] || hmsMatch[3])) {
    const hours = Number(hmsMatch[1] || 0);
    const minutes = Number(hmsMatch[2] || 0);
    const seconds = Number(hmsMatch[3] || 0);
    const totalMs = Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);
    if (Number.isFinite(totalMs) && totalMs > 0) {
      return Math.max(5_000, Math.min(24 * 60 * 60 * 1000, totalMs));
    }
  }
  return Math.max(5_000, Math.min(24 * 60 * 60 * 1000, fallbackMs));
}

/**
 * Wraps headerless 16-bit little-endian PCM bytes in a standard 44-byte RIFF/WAV header
 * so unary audio endpoints always return directly playable audio/wav data.
 */
export function wrapInt16PcmAsWav(
  pcmBytes: Uint8Array,
  sampleRate = 24000,
  channels = 1
): Uint8Array {
  const evenLength = pcmBytes.byteLength - (pcmBytes.byteLength % 2);
  const blockAlign = channels * 2;
  const byteRate = sampleRate * blockAlign;
  const wav = new Uint8Array(44 + evenLength);
  const view = new DataView(wav.buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      wav[offset + i] = str.charCodeAt(i);
    }
  };

  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + evenLength, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true); // PCM subchunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(36, "data");
  view.setUint32(40, evenLength, true);
  wav.set(pcmBytes.subarray(0, evenLength), 44);
  return wav;
}

/**
 * Deterministic 32-bit FNV-1a hex fingerprint safe in both browsers and Node.
 * Used to key client-side PCM caches by exact text content so different
 * translations with the same chapter/length never collide.
 */
export function fingerprintText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Removes a 44-byte RIFF/WAVE header if a TTS backend unexpectedly emits WAV
 * bytes inside a raw L16 PCM stream, preventing a loud click/pop at startup.
 */
export function stripWavHeaderIfPresent(bytes: Uint8Array): Uint8Array {
  if (bytes.byteLength < 44) return bytes;
  const isRiff =
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46;   // F
  const isWave =
    bytes[8] === 0x57 && // W
    bytes[9] === 0x41 && // A
    bytes[10] === 0x56 && // V
    bytes[11] === 0x45;   // E
  if (!isRiff || !isWave) return bytes;

  // Locate the "data" subchunk safely instead of assuming offset 44
  for (let offset = 12; offset + 8 <= bytes.byteLength; ) {
    const isData =
      bytes[offset] === 0x64 && // d
      bytes[offset + 1] === 0x61 && // a
      bytes[offset + 2] === 0x74 && // t
      bytes[offset + 3] === 0x61;   // a
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const chunkSize = view.getUint32(offset + 4, true);
    if (isData) {
      return bytes.subarray(offset + 8);
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  return bytes.subarray(44);
}

