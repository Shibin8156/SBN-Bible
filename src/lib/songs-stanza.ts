const NUMERIC_LYRIC_WORDS =
  /^(?:st|nd|rd|th|john|corinthians|thessalonians|timothy|peter|kings|chronicles|samuel|thousand|hundred|million|times|hours|days|years|months|weeks|minutes|seconds|reasons|commandments|disciples|apostles|tribes|books|percent|fold)\b|^\d/i;

export interface ParsedSongStanza {
  stanzaNumber: string | null;
  body: string;
}

/**
 * Separates a leading stanza number (e.g. "1 കാഹളനാദം..." or "2. Text")
 * from the stanza body so the UI can render "1. Text" consistently.
 */
export function parseSongStanza(text: string): ParsedSongStanza {
  if (!text) {
    return { stanzaNumber: null, body: "" };
  }

  const trimmed = text.trim();
  const match = trimmed.match(/^(\d{1,2})\.?\s+([\s\S]+)$/);
  if (match) {
    const [, num, rest] = match;
    const body = rest.trimStart();
    if (body.length > 0 && !NUMERIC_LYRIC_WORDS.test(body)) {
      return {
        stanzaNumber: num,
        body,
      };
    }
  }

  return {
    stanzaNumber: null,
    body: trimmed,
  };
}
