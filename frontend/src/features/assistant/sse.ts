/**
 * Parse a text/event-stream response body into JSON data frames.
 *
 * Handles chunks split across network reads, CRLF line endings and multi-line data fields.
 */
export async function* parseSseStream(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<Record<string, unknown>> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      buffer = buffer.replace(/\r\n/g, '\n');

      let separatorIndex = buffer.indexOf('\n\n');

      while (separatorIndex !== -1) {
        const rawBlock = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + 2);
        const payload = parseSseBlock(rawBlock);

        if (payload !== null) {
          yield payload;
        }

        separatorIndex = buffer.indexOf('\n\n');
      }
    }

    buffer += decoder.decode();
    const tail = parseSseBlock(buffer.replace(/\r\n/g, '\n'));

    if (tail !== null) {
      yield tail;
    }
  } finally {
    reader.releaseLock();
  }
}

function parseSseBlock(block: string): Record<string, unknown> | null {
  const trimmed = block.trim();

  if (trimmed === '') {
    return null;
  }

  const dataLines = trimmed
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart());

  if (dataLines.length === 0) {
    return null;
  }

  const data = dataLines.join('\n');

  if (data === '[DONE]') {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(data);

    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
