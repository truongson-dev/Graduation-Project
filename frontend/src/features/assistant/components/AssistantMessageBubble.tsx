import { Sparkles } from 'lucide-react';
import type { AssistantMessage } from '../types';
import { AssistantArtifact } from './AssistantArtifact';
import { AssistantMarkdown } from './AssistantMarkdown';
import { AssistantSources } from './AssistantSources';

interface AssistantMessageBubbleProps {
  message: AssistantMessage;
  onNavigate?: (url: string) => void;
  followUps?: string[];
  onFollowUpClick?: (text: string) => void;
}

export function AssistantMessageBubble({
  message,
  onNavigate,
  followUps,
  onFollowUpClick,
}: AssistantMessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[86%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-blue-600 px-3.5 py-2 text-[13px] leading-relaxed text-white shadow-xs">
          {message.content}
        </div>
      </div>
    );
  }

  const artifacts = message.artifacts ?? [];
  const sources = message.sources ?? [];
  const hasContent = message.content.trim() !== '';
  const isStreaming = message.status === 'streaming';

  if (!hasContent && artifacts.length === 0 && !isStreaming) {
    return null;
  }

  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-800 text-white shadow-sm">
        <Sparkles className="size-3.5" />
      </div>
      <div className="min-w-0 max-w-[88%]">
        <div className="rounded-2xl rounded-tl-md border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-xs">
          {artifacts.map((artifact, index) => (
            <AssistantArtifact
              key={`${message.id}-artifact-${artifact.id ?? index}`}
              artifact={artifact}
              onNavigate={onNavigate}
            />
          ))}

          {hasContent ? <AssistantMarkdown content={message.content} /> : null}

          {isStreaming && !hasContent && artifacts.length === 0 ? (
            <div className="flex items-center gap-2 py-0.5 text-[12px] text-slate-500" role="status">
              <span className="flex gap-1">
                <span className="size-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.2s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.1s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-blue-500" />
              </span>
              Đang tìm trong học liệu…
            </div>
          ) : null}

          {isStreaming && hasContent ? (
            <span
              className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-blue-500 align-middle"
              aria-hidden="true"
            />
          ) : null}
        </div>

        <AssistantSources sources={sources} onNavigate={onNavigate} />

        {followUps && followUps.length > 0 && !isStreaming && onFollowUpClick ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {followUps.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onFollowUpClick(suggestion)}
                className="cursor-pointer rounded-full border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100"
              >
                {suggestion}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
