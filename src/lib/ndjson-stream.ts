export function extractNdjsonLines(buffer: string): {
  lines: string[];
  rest: string;
} {
  const lines: string[] = [];
  let start = 0;

  while (true) {
    const newlineIdx = buffer.indexOf("\n", start);
    if (newlineIdx === -1) break;
    const rawLine = buffer.slice(start, newlineIdx).trim();
    if (rawLine) {
      lines.push(rawLine.startsWith("data:") ? rawLine.slice(5).trim() : rawLine);
    }
    start = newlineIdx + 1;
  }

  return {
    lines,
    rest: buffer.slice(start),
  };
}

export function parseNdjsonLine<T>(line: string): T | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed === "[DONE]") return null;
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    return null;
  }
}

export async function consumeNdjsonOrJson<TEvent>(
  resp: Response,
  onEvent: (event: TEvent) => void,
  onJsonFallback: (data: unknown) => void
): Promise<void> {
  const contentType = (resp.headers.get("content-type") || "").toLowerCase();
  const isStream =
    (contentType.includes("application/x-ndjson") ||
      contentType.includes("text/event-stream")) &&
    Boolean(resp.body);

  if (!isStream || !resp.body) {
    const rawText = await resp.text();
    if (!rawText) {
      onJsonFallback({});
      return;
    }
    try {
      onJsonFallback(JSON.parse(rawText));
    } catch {
      onJsonFallback({});
    }
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (value) {
        buffer += decoder.decode(value, { stream: !done });
        const { lines, rest } = extractNdjsonLines(buffer);
        buffer = rest;
        for (const line of lines) {
          const parsed = parseNdjsonLine<TEvent>(line);
          if (parsed !== null) {
            onEvent(parsed);
          }
        }
      }
      if (done) break;
    }
    buffer += decoder.decode();
    const tail = buffer.trim();
    if (tail) {
      const cleanTail = tail.startsWith("data:") ? tail.slice(5).trim() : tail;
      const parsed = parseNdjsonLine<TEvent>(cleanTail);
      if (parsed !== null) {
        onEvent(parsed);
      }
    }
  } finally {
    reader.releaseLock();
  }
}
