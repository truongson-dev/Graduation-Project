import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import { Bubble, BubbleContent } from '@/components/ui/bubble';
import { Button } from '@/components/ui/button';
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker';
import { Message, MessageContent, MessageFooter } from '@/components/ui/message';
import { Spinner } from '@/components/ui/spinner';
import type { AssistantMessage } from '../types';
import { AssistantArtifact } from './AssistantArtifact';
import { AssistantMarkdown } from './AssistantMarkdown';
import { AssistantSources } from './AssistantSources';

interface AssistantMessageBubbleProps {
  message: AssistantMessage;
  onNavigate?: (url: string) => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy copy path.
  }

  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied =
      typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}

function AssistantCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const didCopy = await copyTextToClipboard(text);
    if (!didCopy) return;

    setCopied(true);
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      setCopied(false);
      timeoutRef.current = null;
    }, 2000);
  };

  const label = copied ? 'Đã sao chép câu trả lời' : 'Sao chép câu trả lời';

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={() => void handleCopy()}
      aria-label={label}
      title={copied ? 'Đã sao chép' : 'Sao chép'}
      className="-ml-1.5 cursor-pointer text-slate-500 hover:bg-slate-200/70 hover:text-slate-700"
    >
      {copied ? <Check className="size-3.5 text-brand-600" /> : <Copy className="size-3.5" />}
    </Button>
  );
}

export function AssistantMessageBubble({ message, onNavigate }: AssistantMessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <Message align="end">
        <MessageContent>
          <Bubble align="end" className="max-w-[86%]">
            <BubbleContent className="rounded-2xl rounded-br-md whitespace-pre-wrap">
              {message.content}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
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
    <Message className="items-start gap-2">
      <BrandMark className="mt-1 size-7 shrink-0" />
      <MessageContent className="min-w-0 flex-1">
        <AssistantSources sources={sources} onNavigate={onNavigate} />

        <Bubble variant="ghost" className="w-full">
          <BubbleContent className="w-full">
            {artifacts.map((artifact, index) => (
              <AssistantArtifact
                key={`${message.id}-artifact-${artifact.id ?? index}`}
                artifact={artifact}
                onNavigate={onNavigate}
              />
            ))}

            {hasContent ? <AssistantMarkdown content={message.content} /> : null}

            {isStreaming && !hasContent && artifacts.length === 0 ? (
              <Marker role="status" className="py-0.5 text-xs text-slate-500">
                <MarkerIcon>
                  <Spinner className="size-3.5 text-brand-600" aria-hidden="true" />
                </MarkerIcon>
                <MarkerContent className="shimmer">Đang tìm trong học liệu…</MarkerContent>
              </Marker>
            ) : null}

            {isStreaming && hasContent ? (
              <span
                className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse rounded-xs bg-brand-500 align-middle"
                aria-hidden="true"
              />
            ) : null}
          </BubbleContent>
        </Bubble>

        {hasContent && !isStreaming ? (
          <MessageFooter className="gap-1 px-0">
            <AssistantCopyButton text={message.content} />
          </MessageFooter>
        ) : null}
      </MessageContent>
    </Message>
  );
}
