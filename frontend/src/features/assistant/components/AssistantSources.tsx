import { BookOpen, ExternalLink, HelpCircle } from 'lucide-react';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace';
import type { AssistantSource } from '../types';

interface AssistantSourcesProps {
  sources: AssistantSource[];
  onNavigate?: (url: string) => void;
}

export function AssistantSources({ sources, onNavigate }: AssistantSourcesProps) {
  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <Trace aria-label="Nguồn tham khảo">
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <BookOpen />
            </TraceIcon>
            <TraceTitle>Đã tham khảo {sources.length} nguồn</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>

        <TraceCollapsibleContent>
          <Trace>
            {sources.map((source, index) => {
              const Icon = source.type === 'faq' ? HelpCircle : BookOpen;
              const url =
                typeof source.url === 'string' && source.url.startsWith('/') ? source.url : null;
              const tooltip = source.snippet ?? source.title;

              const line = (
                <TraceLine>
                  <TraceIcon>
                    <Icon />
                  </TraceIcon>
                  <TraceTitle>{source.title}</TraceTitle>
                  {url && onNavigate ? (
                    <TraceIcon>
                      <ExternalLink />
                    </TraceIcon>
                  ) : null}
                </TraceLine>
              );

              if (url && onNavigate) {
                return (
                  <button
                    key={`${source.id}-${index}`}
                    type="button"
                    title={tooltip}
                    onClick={() => onNavigate(url)}
                    className="cursor-pointer bg-transparent p-0 text-left"
                  >
                    {line}
                  </button>
                );
              }

              return (
                <span key={`${source.id}-${index}`} title={tooltip} className="bg-transparent p-0">
                  {line}
                </span>
              );
            })}
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
