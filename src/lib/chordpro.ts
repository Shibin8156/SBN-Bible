import { transposeMusicalKey } from "./songs-settings.ts";

export interface ChordTokenSegment {
  chord: string | null;
  lyric: string;
}

export interface ParsedChordLine {
  hasChords: boolean;
  segments: ChordTokenSegment[];
  plainText: string;
}

export interface TapTempoState {
  taps: number[];
  bpm: number | null;
}

const CHORD_TOKEN_RE = /\[([^\]]+)\]/g;
const CHORD_SHAPE_RE =
  /^[A-G](?:[#b♯♭]?)(?:maj|min|m|dim|aug|sus|add)?\d*(?:(?:maj|min|m|dim|aug|add|sus)\d*)*(?:\/[A-G](?:[#b♯♭]?))?$/i;

export function isMusicalChordToken(rawToken: string): boolean {
  const cleaned = rawToken.trim();
  if (!cleaned) return false;
  if (cleaned === "N.C." || cleaned === "NC") return true;
  return CHORD_SHAPE_RE.test(cleaned);
}

/**
 * Strips inline ChordPro `[G]` / `[Am7]` markers while preserving non-chord
 * section tags like `[Chorus]` or `[Verse 1]` unless `stripAllBrackets` is requested.
 */
export function stripChordProChords(text: string): string {
  if (!text) return "";
  return text
    .split(/\r?\n/)
    .map((line) => {
      const stripped = line.replace(CHORD_TOKEN_RE, (full, inner: string) =>
        isMusicalChordToken(inner) ? "" : full
      );
      return stripped.replace(/\s{2,}/g, " ").trimEnd();
    })
    .join("\n")
    .trim();
}

export function hasChordProMarkers(text: string): boolean {
  if (!text) return false;
  let found = false;
  const re = new RegExp(CHORD_TOKEN_RE.source, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (isMusicalChordToken(match[1])) {
      found = true;
      break;
    }
  }
  return found;
}

export function transposeChordSymbol(rawChord: string, semitones: number): string {
  const trimmed = rawChord.trim();
  if (!trimmed || trimmed === "N.C." || trimmed === "NC" || semitones === 0) {
    return trimmed;
  }
  const slashIdx = trimmed.indexOf("/");
  if (slashIdx > 0) {
    const mainPart = trimmed.slice(0, slashIdx);
    const bassPart = trimmed.slice(slashIdx + 1);
    return `${transposeMusicalKey(mainPart, semitones)}/${transposeMusicalKey(bassPart, semitones)}`;
  }
  return transposeMusicalKey(trimmed, semitones);
}

export function parseChordProLine(line: string, transposeSemitones = 0): ParsedChordLine {
  if (!line) {
    return { hasChords: false, segments: [{ chord: null, lyric: "" }], plainText: "" };
  }

  const segments: ChordTokenSegment[] = [];
  let lastIndex = 0;
  let pendingChord: string | null = null;
  let hasChords = false;
  const re = new RegExp(CHORD_TOKEN_RE.source, "g");
  let match: RegExpExecArray | null;

  while ((match = re.exec(line)) !== null) {
    const tokenInner = match[1];
    if (!isMusicalChordToken(tokenInner)) {
      continue;
    }
    hasChords = true;
    const textBetween = line.slice(lastIndex, match.index);
    if (textBetween.length > 0 || pendingChord !== null) {
      segments.push({ chord: pendingChord, lyric: textBetween });
      pendingChord = null;
    }
    pendingChord = transposeChordSymbol(tokenInner, transposeSemitones);
    lastIndex = match.index + match[0].length;
  }

  const tail = line.slice(lastIndex);
  if (tail.length > 0 || pendingChord !== null || segments.length === 0) {
    segments.push({ chord: pendingChord, lyric: tail });
  }

  return {
    hasChords,
    segments,
    plainText: stripChordProChords(line),
  };
}

export function parseChordProSlide(
  slideText: string,
  transposeSemitones = 0
): ParsedChordLine[] {
  if (!slideText) return [];
  return slideText.split(/\r?\n/).map((line) => parseChordProLine(line, transposeSemitones));
}

export function transposeChordProText(text: string, semitones: number): string {
  if (!text || semitones === 0) return text;
  return text.replace(CHORD_TOKEN_RE, (full, inner: string) => {
    if (!isMusicalChordToken(inner)) return full;
    return `[${transposeChordSymbol(inner, semitones)}]`;
  });
}

/**
 * Tap-tempo calculator: requires at least 2 taps, resets window after 2.4s pause,
 * and averages up to the last 6 intervals clamped cleanly to 40–210 BPM.
 */
export function recordTapTempo(
  prev: TapTempoState,
  nowMs: number = Date.now()
): TapTempoState {
  const lastTap = prev.taps[prev.taps.length - 1];
  const recentTaps =
    lastTap !== undefined && nowMs - lastTap <= 2400 ? [...prev.taps, nowMs].slice(-6) : [nowMs];

  if (recentTaps.length < 2) {
    return { taps: recentTaps, bpm: prev.bpm };
  }

  let totalInterval = 0;
  for (let i = 1; i < recentTaps.length; i++) {
    totalInterval += recentTaps[i] - recentTaps[i - 1];
  }
  const avgMs = totalInterval / (recentTaps.length - 1);
  if (avgMs <= 0) {
    return { taps: recentTaps, bpm: prev.bpm };
  }
  const rawBpm = Math.round(60000 / avgMs);
  const clampedBpm = Math.max(40, Math.min(210, rawBpm));
  return { taps: recentTaps, bpm: clampedBpm };
}

export interface ChordProSongSheetParseResult {
  title: string;
  author: string;
  key: string;
  tempo: number | null;
  slides: string[];
}

/**
 * Parses a pasted or imported ChordPro / OnSong / plain lyric sheet into structured
 * title, author, key, tempo, and multi-slide blocks cleanly.
 */
export function parseChordProSongSheet(rawText: string): ChordProSongSheetParseResult {
  if (!rawText || !rawText.trim()) {
    return { title: "", author: "", key: "", tempo: null, slides: [] };
  }

  let title = "";
  let author = "";
  let key = "";
  let tempo: number | null = null;

  const processedLines: string[] = [];

  for (const rawLine of rawText.split(/\r?\n/)) {
    const trimmed = rawLine.trim();

    if (/^[-_]{3,}$/.test(trimmed) || /^\{(?:new_slide|ns|np|new_page)\}$/i.test(trimmed)) {
      processedLines.push("");
      continue;
    }

    const dirMatch = trimmed.match(/^\{([a-z_]+)(?::\s*(.*?))?\}$/i);
    if (dirMatch) {
      const directive = dirMatch[1].toLowerCase();
      const value = (dirMatch[2] || "").trim();

      if ((directive === "title" || directive === "t") && value) {
        if (!title) title = value;
        continue;
      }
      if (
        (directive === "subtitle" ||
          directive === "st" ||
          directive === "artist" ||
          directive === "author" ||
          directive === "ccli") &&
        value
      ) {
        if (!author && directive !== "ccli") author = value;
        continue;
      }
      if (directive === "key" && value) {
        if (!key) key = value;
        continue;
      }
      if ((directive === "tempo" || directive === "bpm") && value) {
        const parsedBpm = Number.parseInt(value, 10);
        if (Number.isFinite(parsedBpm) && parsedBpm >= 40 && parsedBpm <= 210) {
          tempo = parsedBpm;
        }
        continue;
      }
      if ((directive === "comment" || directive === "c") && value) {
        if (processedLines.length > 0 && processedLines[processedLines.length - 1] !== "") {
          processedLines.push("");
        }
        processedLines.push(`[${value}]`);
        continue;
      }
      if (directive === "start_of_chorus" || directive === "soc") {
        if (processedLines.length > 0 && processedLines[processedLines.length - 1] !== "") {
          processedLines.push("");
        }
        processedLines.push(`[${value || "Chorus"}]`);
        continue;
      }
      if (directive === "start_of_verse" || directive === "sov") {
        if (processedLines.length > 0 && processedLines[processedLines.length - 1] !== "") {
          processedLines.push("");
        }
        processedLines.push(`[${value || "Verse"}]`);
        continue;
      }
      if (directive === "start_of_bridge" || directive === "sob") {
        if (processedLines.length > 0 && processedLines[processedLines.length - 1] !== "") {
          processedLines.push("");
        }
        processedLines.push(`[${value || "Bridge"}]`);
        continue;
      }
      // Skip end_of_* or unknown ChordPro directives cleanly
      continue;
    }

    processedLines.push(rawLine.trimEnd());
  }

  const slides: string[] = [];
  let bucket: string[] = [];

  for (const line of processedLines) {
    if (!line.trim()) {
      if (bucket.length > 0) {
        slides.push(bucket.join("\n").trim());
        bucket = [];
      }
      continue;
    }
    bucket.push(line);
  }
  if (bucket.length > 0) {
    slides.push(bucket.join("\n").trim());
  }

  return {
    title,
    author,
    key,
    tempo,
    slides: slides.filter(Boolean),
  };
}

