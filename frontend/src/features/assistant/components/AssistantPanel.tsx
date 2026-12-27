import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import {
  AlertCircle,
  ArrowDown,
  History,
  Plus,
  Send,
  Square,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import { deleteConversation, fetchConversations } from '../api/assistant';
import { getSuggestions } from '../context';
import { useAssistantChat } from '../hooks/useAssistantChat';
import type { AssistantConversation } from '../types';
import { AssistantHistory } from './AssistantHistory';
import { AssistantOrb } from './AssistantOrb';
import { AssistantMessageBubble } from './AssistantMessageBubble';

interface AssistantPanelProps {
  userId: string | number;
  onClose: () => void;
  onNavigate: (url: string) => void;
}

const MAX_INPUT_LENGTH = 2000;

export function AssistantPanel({ userId, onClose, onNavigate }: AssistantPanelProps) {
  const location = useLocation();
  const {
    messages,
    conversationId,
    isStreaming,
    isLoadingHistory,
    error,
    sendMessage,
    stopStreaming,
    startNewConversation,
    loadConversation,
    clearError,
  } = useAssistantChat(userId);

  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [deletingConversationId, setDeletingConversationId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);

  const suggestions = useMemo(() => getSuggestions(location.pathname), [location.pathname]);

  const conversationsQuery = useQuery({
    queryKey: ['assistant', 'conversations', userId],
    queryFn: fetchConversations,
    enabled: historyOpen,
    staleTime: 30_000,
    retry: false,
  });

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    autoScrollRef.current = true;
    setShowScrollDown(false);
    void conversationId;
  }, [conversationId]);

  useEffect(() => {
    if (!historyOpen && autoScrollRef.current && messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
    void messages;
  }, [messages, historyOpen]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
    void input;
  }, [input]);

  useEffect(() => {
    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => document.removeEventListener('keydown', handleDocumentKeyDown);
  }, [onClose]);

  const handleMessagesScroll = useCallback(() => {
    const container = messagesRef.current;
    if (!container) return;

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    autoScrollRef.current = distanceFromBottom < 80;
    setShowScrollDown(distanceFromBottom >= 80);
  }, []);

  const scrollToBottom = useCallback(() => {
    const container = messagesRef.current;
    if (!container) return;

    container.scrollTop = container.scrollHeight;
    autoScrollRef.current = true;
    setShowScrollDown(false);
  }, []);

  const handleSubmit = useCallback(
    (event?: FormEvent) => {
      event?.preventDefault();
      const text = input.trim();

      if (text === '' || isStreaming) {
        return;
      }

      setInput('');
      autoScrollRef.current = true;
      void sendMessage(text);
    },
    [input, isStreaming, sendMessage],
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      if (isStreaming) return;
      autoScrollRef.current = true;
      void sendMessage(suggestion);
    },
    [isStreaming, sendMessage],
  );

  const handleNewConversation = useCallback(() => {
    startNewConversation();
    setHistoryOpen(false);
    setInput('');
    textareaRef.current?.focus();
  }, [startNewConversation]);

  const handleSelectConversation = useCallback(
    async (selectedId: string) => {
      setHistoryOpen(false);
      await loadConversation(selectedId);
    },
    [loadConversation],
  );

  const handleDeleteConversation = useCallback(
    async (targetId: string) => {
      if (deletingConversationId !== null) {
        return;
      }

      const confirmed = window.confirm(
        'Bạn có chắc muốn xóa cuộc trò chuyện này? Thao tác này không thể hoàn tác.',
      );

      if (!confirmed) {
        return;
      }

      setDeleteError(null);
      setDeletingConversationId(targetId);

      try {
        await deleteConversation(targetId);

        queryClient.setQueryData<AssistantConversation[]>(
          ['assistant', 'conversations', userId],
          (current) => (current ?? []).filter((conversation) => conversation.id !== targetId),
        );

        if (targetId === conversationId) {
          startNewConversation();
        }

        void queryClient.invalidateQueries({ queryKey: ['assistant', 'conversations', userId] });
      } catch {
        setDeleteError('Không thể xóa cuộc trò chuyện. Vui lòng thử lại.');
      } finally {
        setDeletingConversationId(null);
      }
    },
    [conversationId, deletingConversationId, queryClient, startNewConversation, userId],
  );

  const handlePanelKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panelRef.current) {
      return;
    }

    const focusable = panelRef.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );

    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }, []);

  const isWelcome = !historyOpen && !isLoadingHistory && messages.length === 0;
  const lastMessage = messages[messages.length - 1];
  const showFollowUps =
    !isStreaming &&
    lastMessage?.role === 'assistant' &&
    lastMessage.status === 'done' &&
    (lastMessage.content.trim() !== '' || (lastMessage.artifacts?.length ?? 0) > 0);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label="Hỗ trợ học tập"
      onKeyDown={handlePanelKeyDown}
      className={`fixed inset-x-0 bottom-0 z-[70] flex h-[88dvh] flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-xl md:inset-x-auto md:bottom-6 md:right-6 md:h-[640px] md:max-h-[calc(100dvh-3rem)] md:w-[420px] md:rounded-2xl ${isWelcome ? 'assistant-welcome-panel' : ''}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark className="size-9 shrink-0" />
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold leading-tight text-slate-900">
              Hỗ trợ học tập
            </h3>
            <p className="mt-1 truncate text-xs text-slate-500">Trợ lý AI của SoftSkill</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleNewConversation}
            aria-label="Cuộc trò chuyện mới"
            title="Cuộc trò chuyện mới"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <Plus className="size-4.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setHistoryOpen((previous) => !previous);
            }}
            aria-label="Lịch sử trò chuyện"
            title="Lịch sử trò chuyện"
            aria-pressed={historyOpen}
            className={`flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-brand-600 ${
              historyOpen ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-brand-50 hover:text-brand-700'
            }`}
          >
            <History className="size-4.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trợ lý AI"
            title="Đóng"
            className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-brand-600"
          >
            <X className="size-4.5" />
          </button>
        </div>
      </div>

      {historyOpen ? (
        <AssistantHistory
          conversations={conversationsQuery.data ?? []}
          isLoading={conversationsQuery.isLoading}
          isError={conversationsQuery.isError}
          activeConversationId={conversationId}
          onSelect={(selectedId) => void handleSelectConversation(selectedId)}
          onBack={() => setHistoryOpen(false)}
          onRetry={() => void conversationsQuery.refetch()}
          onDelete={(targetId) => void handleDeleteConversation(targetId)}
          deletingConversationId={deletingConversationId}
          disableDelete={isStreaming}
          deleteError={deleteError}
        />
      ) : (
        <>
          <div
            ref={messagesRef}
            onScroll={handleMessagesScroll}
            className={`relative min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 ${isWelcome ? 'assistant-empty-surface' : 'bg-slate-50/60'}`}
            aria-live="polite"
          >
            {isLoadingHistory ? (
              <div className="space-y-2.5" aria-label="Đang tải cuộc trò chuyện">
                <div className="ml-auto h-9 w-2/3 animate-pulse rounded-2xl bg-slate-200/70" />
                <div className="h-20 w-5/6 animate-pulse rounded-2xl bg-slate-200/70" />
              </div>
            ) : messages.length === 0 ? (
              <div className="mx-auto flex min-h-full max-w-[336px] flex-col items-center justify-end gap-9 pt-8 text-center">
                <h4 className="text-[22px] leading-tight font-semibold tracking-tight text-slate-900">
                  Bạn cần giúp gì?
                </h4>
                <div className="assistant-orb-stage" aria-hidden="true">
                  <AssistantOrb />
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                const isLast = index === messages.length - 1;
                const followUps = isLast && showFollowUps ? suggestions.slice(0, 2) : undefined;

                return (
                  <AssistantMessageBubble
                    key={message.id}
                    message={message}
                    onNavigate={onNavigate}
                    followUps={followUps}
                    onFollowUpClick={handleSuggestionClick}
                  />
                );
              })
            )}

            {showScrollDown ? (
              <button
                type="button"
                onClick={scrollToBottom}
                aria-label="Xuống cuối cuộc trò chuyện"
                className="sticky bottom-1 left-1/2 z-10 flex -translate-x-1/2 cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-600 shadow-md hover:text-brand-700"
              >
                <ArrowDown className="size-3" />
                Xuống cuối
              </button>
            ) : null}
          </div>

          {error ? (
            <div className="mx-3 mt-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-700">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <p className="flex-1 leading-snug">{error}</p>
              <button
                type="button"
                onClick={clearError}
                aria-label="Đóng thông báo lỗi"
                className="rounded-md p-0.5 text-rose-500 hover:bg-rose-100 hover:text-rose-700"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ) : null}

          <form
            onSubmit={handleSubmit}
            className={`shrink-0 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${isWelcome ? 'border-transparent bg-transparent' : 'border-slate-200 bg-white'}`}
          >
            <div className={`flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-1.5 transition-colors focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-500/15 ${isWelcome ? 'bg-white/65 backdrop-blur-sm' : 'bg-white'}`}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={1}
                maxLength={MAX_INPUT_LENGTH}
                placeholder="Nhập câu hỏi của bạn…"
                aria-label="Nhập câu hỏi cho trợ lý AI"
                className="max-h-[112px] min-h-[24px] min-w-0 flex-1 resize-none bg-transparent text-sm leading-relaxed text-slate-800 outline-none placeholder:text-slate-500"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  aria-label="Dừng tạo câu trả lời"
                  title="Dừng tạo"
                  className="flex size-9 shrink-0 self-end cursor-pointer items-center justify-center rounded-lg bg-brand-600 text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <Square className="size-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={input.trim() === ''}
                  aria-label="Gửi tin nhắn"
                  title="Gửi"
                  className="flex size-9 shrink-0 self-end cursor-pointer items-center justify-center rounded-lg bg-brand-600 text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                >
                  <Send className="size-3.5" />
                </button>
              )}
            </div>
            <p className="mt-2 text-xs leading-snug text-slate-500">
              AI có thể mắc lỗi, vui lòng đối chiếu lại câu trả lời.
            </p>
          </form>
        </>
      )}
    </div>
  );
}
