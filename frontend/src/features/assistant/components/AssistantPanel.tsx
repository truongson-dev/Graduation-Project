import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { AlertCircle, ArrowDown, History, Plus, Send, Square, X } from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/components/ui/message-scroller';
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
  const [deletingConversationId, setDeletingConversationId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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

  const handleSubmit = useCallback(
    (event?: FormEvent) => {
      event?.preventDefault();
      const text = input.trim();

      if (text === '' || isStreaming) {
        return;
      }

      setInput('');
      void sendMessage(text);
    },
    [input, isStreaming, sendMessage],
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      if (isStreaming) return;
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
      className={`fixed inset-x-0 top-0 bottom-0 z-[70] flex h-dvh flex-col overflow-hidden bg-white md:inset-x-auto md:top-auto md:right-6 md:bottom-6 md:h-[640px] md:max-h-[calc(100dvh-3rem)] md:w-[420px] md:rounded-2xl md:border md:border-slate-200 md:shadow-xl ${isWelcome ? 'assistant-welcome-panel' : ''}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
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
              historyOpen
                ? 'bg-brand-50 text-brand-700'
                : 'text-slate-500 hover:bg-brand-50 hover:text-brand-700'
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
          <MessageScrollerProvider autoScroll defaultScrollPosition="last-anchor">
            <MessageScroller className="min-h-0 flex-1">
              <MessageScrollerViewport
                aria-label="Cuộc trò chuyện với trợ lý AI"
                className={isWelcome ? 'assistant-empty-surface' : 'bg-slate-50/60'}
              >
                <MessageScrollerContent className="gap-4 px-4 py-4" aria-live="polite">
                  {isLoadingHistory ? (
                    <div className="space-y-2.5" aria-label="Đang tải cuộc trò chuyện">
                      <div className="ml-auto h-9 w-2/3 animate-pulse rounded-2xl bg-slate-200/70" />
                      <div className="h-20 w-5/6 animate-pulse rounded-2xl bg-slate-200/70" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="mx-auto flex w-full max-w-[336px] flex-1 flex-col items-center justify-end gap-9 pt-8 text-center">
                      <h4 className="text-[22px] leading-tight font-semibold tracking-tight text-slate-900">
                        Bạn cần giúp gì?
                      </h4>
                      <div className="assistant-orb-stage" aria-hidden="true">
                        <AssistantOrb />
                      </div>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <MessageScrollerItem
                        key={message.id}
                        messageId={message.id}
                        scrollAnchor={message.role === 'user'}
                      >
                        <AssistantMessageBubble message={message} onNavigate={onNavigate} />
                      </MessageScrollerItem>
                    ))
                  )}
                </MessageScrollerContent>
              </MessageScrollerViewport>

              <MessageScrollerButton
                direction="end"
                aria-label="Xuống cuối cuộc trò chuyện"
                title="Xuống cuối"
                className="border-slate-200 bg-white text-slate-600 shadow-md hover:bg-brand-50 hover:text-brand-700"
              >
                <ArrowDown className="size-3.5" />
              </MessageScrollerButton>
            </MessageScroller>
          </MessageScrollerProvider>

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
            className={`shrink-0 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${isWelcome ? 'bg-transparent' : 'bg-slate-50/60'}`}
          >
            {showFollowUps ? (
              <div
                role="group"
                aria-label="Gợi ý câu hỏi"
                className="scroll-fade-x -mx-1 mb-2 flex gap-2 overflow-x-auto overscroll-x-contain px-1 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="shrink-0 cursor-pointer rounded-full border-brand-200 bg-white/90 text-xs font-semibold text-brand-700 shadow-xs hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            ) : null}

            <InputGroup
              className={`rounded-[26px] border-0 shadow-[0_2px_14px_rgba(15,23,42,0.12)] transition-shadow focus-within:shadow-[0_4px_20px_rgba(12,181,178,0.22)] has-[[data-slot=input-group-control]:focus-visible]:border-0 has-[[data-slot=input-group-control]:focus-visible]:ring-0 ${isWelcome ? 'bg-white/80 backdrop-blur-sm' : 'bg-white'}`}
            >
              <InputGroupTextarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                rows={1}
                maxLength={MAX_INPUT_LENGTH}
                placeholder="Nhập câu hỏi của bạn…"
                aria-label="Nhập câu hỏi cho trợ lý AI"
                className="max-h-[112px] min-h-6 px-4 pt-3 pb-1 text-sm leading-relaxed text-slate-800 placeholder:text-slate-500"
              />

              <InputGroupAddon
                align="block-end"
                className="cursor-default justify-end px-2.5 pt-0 pb-2.5"
              >
                {isStreaming ? (
                  <InputGroupButton
                    type="button"
                    variant="default"
                    size="icon-sm"
                    onClick={stopStreaming}
                    aria-label="Dừng tạo câu trả lời"
                    title="Dừng tạo"
                    className="size-9 cursor-pointer rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <Square className="size-3.5 fill-current" />
                  </InputGroupButton>
                ) : (
                  <InputGroupButton
                    type="submit"
                    variant="default"
                    size="icon-sm"
                    disabled={input.trim() === ''}
                    aria-label="Gửi tin nhắn"
                    title="Gửi"
                    className="size-9 cursor-pointer rounded-full bg-brand-600 text-white transition-colors hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 disabled:opacity-100"
                  >
                    <Send className="size-3.5" />
                  </InputGroupButton>
                )}
              </InputGroupAddon>
            </InputGroup>
            <p className="mt-2 text-xs leading-snug text-slate-500">
              AI có thể mắc lỗi, vui lòng đối chiếu lại câu trả lời.
            </p>
          </form>
        </>
      )}
    </div>
  );
}
