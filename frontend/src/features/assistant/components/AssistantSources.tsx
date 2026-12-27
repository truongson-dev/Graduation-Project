import { BookOpen, ExternalLink, HelpCircle } from 'lucide-react';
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
    <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Nguồn tham khảo">
      {sources.map((source, index) => {
        const Icon = source.type === 'faq' ? HelpCircle : BookOpen;
        const url = typeof source.url === 'string' && source.url.startsWith('/') ? source.url : null;
        const className =
          'inline-flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-600 transition-colors';

        if (url && onNavigate) {
          return (
            <button
              key={`${source.id}-${index}`}
              type="button"
              title={source.snippet ?? source.title}
              onClick={() => onNavigate(url)}
              className={`${className} cursor-pointer hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700`}
            >
              <Icon className="size-3.5 shrink-0 text-brand-600" />
              <span className="truncate">{source.title}</span>
              <ExternalLink className="size-3 shrink-0 opacity-60" />
            </button>
          );
        }

        return (
          <span key={`${source.id}-${index}`} title={source.snippet ?? source.title} className={className}>
            <Icon className="size-3.5 shrink-0 text-brand-600" />
            <span className="truncate">{source.title}</span>
          </span>
        );
      })}
    </div>
  );
}
