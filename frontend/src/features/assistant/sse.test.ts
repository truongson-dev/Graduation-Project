import { describe, expect, it } from 'vitest';
import { parseSseStream } from './sse';

function streamFromChunks(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>) {
  const frames: Record<string, unknown>[] = [];

  for await (const frame of parseSseStream(stream)) {
    frames.push(frame);
  }

  return frames;
}

describe('parseSseStream', () => {
  it('parses JSON data frames split across network chunks', async () => {
    const frames = await collect(
      streamFromChunks([
        'data: {"type":"meta","conversation_id":"abc"}\n\ndata: {"type":"text_del',
        'ta","delta":"Xin chào"}\n\n',
        'data: {"type":"done","conversation_id":"abc"}\n\n',
      ]),
    );

    expect(frames).toHaveLength(3);
    expect(frames[0]).toEqual({ type: 'meta', conversation_id: 'abc' });
    expect(frames[1]).toEqual({ type: 'text_delta', delta: 'Xin chào' });
  });

  it('handles CRLF line endings, multi-line data fields, malformed JSON and [DONE]', async () => {
    const frames = await collect(
      streamFromChunks([
        'data: {"type":"sources",\r\n',
        'data: "sources":[]}\r\n\r\n',
        'data: not-json\n\n',
        'data: [DONE]\n\n',
        'data: {"type":"done"}\n\n',
      ]),
    );

    expect(frames).toEqual([{ type: 'sources', sources: [] }, { type: 'done' }]);
  });
});
