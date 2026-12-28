import { useCallback, useEffect, useRef, useState } from 'react';
import { streamDebateTurn } from '../api/debate';
import type { DebateSseEvent } from '../types';

interface StreamHandlers {
  onEvent?: (event: DebateSseEvent) => void;
  onError?: (message: string) => void;
}

export function useDebateStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [],
  );

  const stream = useCallback(async (sessionId: string, handlers: StreamHandlers = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setError(null);

    try {
      await streamDebateTurn(sessionId, {
        signal: controller.signal,
        onEvent: (event) => {
          handlers.onEvent?.(event);
        },
      });
    } catch (caught) {
      if ((caught as { name?: string })?.name === 'AbortError') {
        return;
      }

      const message =
        caught instanceof Error ? caught.message : 'Không thể kết nối tới AI đối thủ. Vui lòng thử lại.';
      setError(message);
      handlers.onError?.(message);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  }, []);

  return { stream, stop, isStreaming, error, setError };
}
