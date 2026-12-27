const NUMERIC_LYRIC_WORDS =
  /^(?:st|nd|rd|th|john|corinthians|thessalonians|timothy|peter|kings|chronicles|samuel|thousand|hundred|million|times|hours|days|years|months|weeks|minutes|seconds|reasons|commandments|disciples|apostles|tribes|books|percent|fold)\b|^\d/i;

export interface ParsedSongStanza {
  stanzaNumber: string | null;
  body: string;
  lines: string[];
}

/**
 * Normalizes spacing and punctuation artifacts inside raw lyric lines so every
 * line in a stanza aligns uniformly and reads cleanly.
 */
export function normalizeLyricLines(text: string): string[] {
  if (!text) return [];
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const cleaned = raw
      .replace(/[\u00A0\t ]+/g, " ")
      .replace(/\s*;\s*-\s*/g, "; ")
      .replace(/;\s*$/g, "")
      .replace(/\s+([,.;!?])/g, "$1")
      .replace(/([^\s(])\(/g, "$1 (")
      .trim();
    if (cleaned.length > 0) {
      out.push(cleaned);
    }
  }
  return out;
}

/**
 * Separates a leading stanza number (e.g. "1 കാഹളനാദം..." or "2. Text")
 * from the stanza body and normalizes its lines so the UI renders every stanza
 * with uniform line alignment.
 */
export function parseSongStanza(text: string): ParsedSongStanza {
  if (!text) {
    return { stanzaNumber: null, body: "", lines: [] };
  }

  const trimmed = text.trim();
  const match = trimmed.match(/^(\d{1,2})\.?\s+([\s\S]+)$/);
  if (match) {
    const [, num, rest] = match;
    const rawBody = rest.trimStart();
    if (rawBody.length > 0 && !NUMERIC_LYRIC_WORDS.test(rawBody)) {
      const lines = normalizeLyricLines(rawBody);
      return {
        stanzaNumber: num,
        body: lines.join("\n"),
        lines,
      };
    }
  }

  const lines = normalizeLyricLines(trimmed);
  return {
    stanzaNumber: null,
    body: lines.join("\n"),
    lines,
  };
}
