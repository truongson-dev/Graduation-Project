import { ArrowLeft, Clock, MessageCircle } from 'lucide-react';
import type { AssistantConversation } from '../types';

interface AssistantHistoryProps {
  conversations: AssistantConversation[];
  isLoading: boolean;
  isError?: boolean;
  activeConversationId: string | null;
  onSelect: (conversationId: string) => void;
  onBack: () => void;
  onRetry?: () => void;
}

function formatUpdatedAt(value: string | null): string {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AssistantHistory({
  conversations,
  isLoading,
  isError = false,
  activeConversationId,
  onSelect,
  onBack,
  onRetry,
}: AssistantHistoryProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label="Quay lại trò chuyện"
          className="flex size-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
        >
          <ArrowLeft className="size-4" />
        </button>
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <Clock className="size-4 text-blue-600" />
          Lịch sử trò chuyện
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="space-y-2 p-1">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-12 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center px-4 py-10 text-center text-xs text-slate-500">
            <span>Không tải được lịch sử trò chuyện.</span>
            {onRetry ? (
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
              >
                Thử lại
              </button>
            ) : null}
          </div>
        ) : conversations.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-500">
            Chưa có cuộc trò chuyện nào. Hãy bắt đầu hỏi trợ lý nhé!
          </div>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conversation) => {
              const isActive = conversation.id === activeConversationId;

              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(conversation.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      isActive ? 'bg-blue-50 text-blue-800' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <MessageCircle
                      className={`mt-0.5 size-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-semibold">
                        {conversation.title || 'Cuộc trò chuyện'}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-slate-400">
                        {formatUpdatedAt(conversation.updated_at ?? conversation.created_at)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
