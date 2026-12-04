import test from "node:test";
import assert from "node:assert/strict";
import { consumeNdjsonOrJson, extractNdjsonLines, parseNdjsonLine } from "./ndjson-stream";

test("extractNdjsonLines splits complete lines and preserves trailing partial buffer", () => {
  const chunk1 = '{"type":"patch","n":1}\n{"type":"patch",';
  const r1 = extractNdjsonLines(chunk1);
  assert.deepEqual(r1.lines, ['{"type":"patch","n":1}']);
  assert.equal(r1.rest, '{"type":"patch",');

  const chunk2 = r1.rest + '"n":2}\n\ndata: {"type":"done"}\n';
  const r2 = extractNdjsonLines(chunk2);
  assert.deepEqual(r2.lines, ['{"type":"patch","n":2}', '{"type":"done"}']);
  assert.equal(r2.rest, "");
});

test("parseNdjsonLine handles malformed lines and DONE sentinel safely", () => {
  assert.equal(parseNdjsonLine(""), null);
  assert.equal(parseNdjsonLine("[DONE]"), null);
  assert.equal(parseNdjsonLine("{broken"), null);
  assert.deepEqual(parseNdjsonLine<{ ok: boolean }>('{"ok":true}'), { ok: true });
});

test("consumeNdjsonOrJson streams NDJSON chunks incrementally", async () => {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode('{"type":"patch","step":1}\n{"type":'));
      controller.enqueue(encoder.encode('"complete","step":2}\n'));
      controller.close();
    },
  });

  const resp = new Response(stream, {
    status: 200,
    headers: { "Content-Type": "application/x-ndjson" },
  });

  const events: Array<{ type: string; step: number }> = [];
  let fallbackCalled = false;

  await consumeNdjsonOrJson<{ type: string; step: number }>(
    resp,
    (ev) => events.push(ev),
    () => {
      fallbackCalled = true;
    }
  );

  assert.equal(fallbackCalled, false);
  assert.deepEqual(events, [
    { type: "patch", step: 1 },
    { type: "complete", step: 2 },
  ]);
});
