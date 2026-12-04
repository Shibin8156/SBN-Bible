export interface PartialJsonParseResult {
  done: boolean;
  keyCount: number;
  object: Record<string, any>;
}

/**
 * Extracts a valid partial or complete top-level JSON object from an incremental
 * LLM text buffer as soon as one or more top-level properties have completed.
 */
export function parsePartialTopLevelObject(raw: string): PartialJsonParseResult | null {
  if (!raw) return null;
  const openIdx = raw.indexOf("{");
  if (openIdx < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  let lastTopCommaIdx = -1;
  let completeEndIdx = -1;

  for (let i = openIdx; i < raw.length; i++) {
    const ch = raw[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{" || ch === "[") {
      depth++;
    } else if (ch === "}" || ch === "]") {
      depth--;
      if (depth === 0 && ch === "}") {
        completeEndIdx = i;
        break;
      }
    } else if (ch === "," && depth === 1) {
      lastTopCommaIdx = i;
    }
  }

  try {
    if (completeEndIdx > openIdx) {
      const parsed = JSON.parse(raw.slice(openIdx, completeEndIdx + 1)) as Record<string, any>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { done: true, keyCount: Object.keys(parsed).length, object: parsed };
      }
    }
    if (lastTopCommaIdx > openIdx) {
      const candidate = `${raw.slice(openIdx, lastTopCommaIdx)}}`;
      const parsed = JSON.parse(candidate) as Record<string, any>;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { done: false, keyCount: Object.keys(parsed).length, object: parsed };
      }
    }
  } catch {
    return null;
  }

  return null;
}
