import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import {
  AssistantApiError,
  fetchConversationMessages,
  streamAssistantChat,
} from '../api/assistant';
import { buildPageContext } from '../context';
import type {
  AssistantArtifact,
  AssistantMessage,
  AssistantPageContext,
  AssistantSource,
  AssistantStatsArtifact,
  AssistantStreamEvent,
} from '../types';

const MAX_INPUT_LENGTH = 2000;

function conversationStorageKey(userId: string | number): string {
  return `softskill_assistant_conversation_${userId}`;
}

function readStoredConversation(userId: string | number): string | null {
  try {
    return window.localStorage.getItem(conversationStorageKey(userId));
  } catch {
    return null;
  }
}

function writeStoredConversation(userId: string | number, conversationId: string | null): void {
  try {
    if (conversationId) {
      window.localStorage.setItem(conversationStorageKey(userId), conversationId);
    } else {
      window.localStorage.removeItem(conversationStorageKey(userId));
    }
  } catch {
    // Ignore storage errors (private mode / disabled storage).
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export function useAssistantChat(userId: string | number, scope?: 'debate') {
  const storageId = scope ? `${userId}_${scope}` : userId;
  const location = useLocation();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const activeStorageIdRef = useRef<string | number>(storageId);
  activeStorageIdRef.current = storageId;

  // Restore the last conversation for this user when the widget mounts or the user changes.
  useEffect(() => {
    let cancelled = false;
    abortRef.current?.abort();
    abortRef.current = null;

    setMessages([]);
    setConversationId(null);
    setError(null);
    setIsStreaming(false);

    const storedId = readStoredConversation(storageId);
    if (!storedId) {
      return () => {
        cancelled = true;
      };
    }

    setConversationId(storedId);
    setIsLoadingHistory(true);

    fetchConversationMessages(storedId)
      .then((loadedMessages) => {
        if (cancelled) return;
        setMessages(loadedMessages);
      })
      .catch(() => {
        if (cancelled) return;
        writeStoredConversation(storageId, null);
        setConversationId(null);
        setMessages([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [storageId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const updateAssistantMessage = useCallback(
    (assistantId: string, updater: (message: AssistantMessage) => AssistantMessage) => {
      setMessages((previous) =>
        previous.map((message) => (message.id === assistantId ? updater(message) : message)),
      );
    },
    [],
  );

  const handleStreamEvent = useCallback(
    (event: AssistantStreamEvent, assistantId: string) => {
      switch (event.type) {
        case 'meta': {
          const nextConversationId = event.conversation_id;
          if (typeof nextConversationId === 'string' && nextConversationId !== '') {
            setConversationId(nextConversationId);
            writeStoredConversation(activeStorageIdRef.current, nextConversationId);
          }
          break;
        }
        case 'sources': {
          const sources = Array.isArray(event.sources) ? (event.sources as AssistantSource[]) : [];
          updateAssistantMessage(assistantId, (message) => ({
            ...message,
            sources,
          }));
          break;
        }
        case 'artifact': {
          const artifact = event.artifact as AssistantStatsArtifact | undefined;
          if (artifact && typeof artifact.type === 'string') {
            const nextArtifact: AssistantArtifact = {
              type: artifact.type,
              payload: artifact,
            };
            updateAssistantMessage(assistantId, (message) => ({
              ...message,
              artifacts: [...(message.artifacts ?? []), nextArtifact],
            }));
          }
          break;
        }
        case 'text_delta': {
          const delta = typeof event.delta === 'string' ? event.delta : '';
          if (delta !== '') {
            updateAssistantMessage(assistantId, (message) => ({
              ...message,
              content: message.content + delta,
            }));
          }
          break;
        }
        case 'done': {
          const doneConversationId = event.conversation_id;
          if (typeof doneConversationId === 'string' && doneConversationId !== '') {
            setConversationId(doneConversationId);
            writeStoredConversation(activeStorageIdRef.current, doneConversationId);
          }
          updateAssistantMessage(assistantId, (message) => ({
            ...message,
            status: 'done',
          }));
          break;
        }
        case 'error': {
          const messageText =
            typeof event.message === 'string' && event.message !== ''
              ? event.message
              : 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.';
          if (event.discarded_conversation === true) {
            setConversationId(null);
            writeStoredConversation(activeStorageIdRef.current, null);
          }
          setError(messageText);
          updateAssistantMessage(assistantId, (message) => ({
            ...message,
            status: 'error',
          }));
          break;
        }
        default:
          break;
      }
    },
    [updateAssistantMessage],
  );

  const sendMessage = useCallback(
    async (rawText: string, context?: AssistantPageContext) => {
      const text = rawText.trim().slice(0, MAX_INPUT_LENGTH);
      if (text === '' || isStreaming) {
        return;
      }

      const timestamp = Date.now();
      const userMessageId = `user-${timestamp}`;
      const assistantMessageId = `assistant-${timestamp}`;

      setError(null);
      setIsStreaming(true);
      setMessages((previous) => [
        ...previous,
        { id: userMessageId, role: 'user', content: text, status: 'done' },
        {
          id: assistantMessageId,
          role: 'assistant',
          content: '',
          status: 'streaming',
          sources: [],
          artifacts: [],
        },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        await streamAssistantChat(
          {
            message: text,
            conversation_id: conversationId,
            context: {
              ...buildPageContext(location.pathname, location.search),
              ...context,
            },
          },
          {
            signal: controller.signal,
            onEvent: (event) => {
              if (abortRef.current === controller) handleStreamEvent(event, assistantMessageId);
            },
          },
        );

        if (abortRef.current !== controller) return;
        updateAssistantMessage(assistantMessageId, (message) => ({
          ...message,
          status: message.status === 'error' ? 'error' : 'done',
        }));
      } catch (streamError) {
        if (abortRef.current !== controller) return;
        if (isAbortError(streamError)) {
          updateAssistantMessage(assistantMessageId, (message) => ({
            ...message,
            status: 'done',
          }));
        } else {
          const messageText =
            streamError instanceof AssistantApiError
              ? streamError.message
              : 'Không thể kết nối tới trợ lý AI. Vui lòng kiểm tra mạng và thử lại.';
          setError(messageText);
          updateAssistantMessage(assistantMessageId, (message) => ({
            ...message,
            status: 'error',
          }));
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [
      conversationId,
      handleStreamEvent,
      isStreaming,
      location.pathname,
      location.search,
      updateAssistantMessage,
    ],
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const startNewConversation = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setConversationId(null);
    setError(null);
    setIsStreaming(false);
    writeStoredConversation(activeStorageIdRef.current, null);
  }, []);

  const loadConversation = useCallback(async (nextConversationId: string) => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setError(null);
    setIsLoadingHistory(true);

    try {
      const loadedMessages = await fetchConversationMessages(nextConversationId);
      setMessages(loadedMessages);
      setConversationId(nextConversationId);
      writeStoredConversation(activeStorageIdRef.current, nextConversationId);
    } catch {
      setError('Không thể tải cuộc trò chuyện này. Vui lòng thử lại.');
    } finally {
      setIsLoadingHistory(false);
    }
  }, []);

  return {
    messages,
    conversationId,
    isStreaming,
    isLoadingHistory,
    error,
    sendMessage,
    stopStreaming,
    startNewConversation,
    loadConversation,
    clearError: () => setError(null),
  };
}
