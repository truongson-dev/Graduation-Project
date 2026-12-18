import { Fragment, type ReactNode } from 'react';
import { cn } from 'cn';
import { parseTheoryMarkdown, type TheoryBlock } from '../theoryMarkdown';

export interface TheoryDocumentContent {
  markdown?: string;
  images?: Array<{ url: string; alt: string }>;
  attachments?: Array<{ url: string; name: string; type: string }>;
}

const INLINE_PATTERN =
  /(\*\*[^*\n]+\*\*|`[^`\n]+`|\*[^*\n]+\*|\[[^\]]+\]\((?:https?:\/\/|mailto:|\/)[^)\s]+\))/g;

function isSafeHref(href: string): boolean {
  return /^(https?:\/\/|mailto:|\/)/i.test(href.trim());
}

export function renderTheoryInline(text: string): ReactNode {
  const parts = text.split(INLINE_PATTERN);

  return parts.map((part, index) => {
    if (!part) {
      return null;
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={index}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={index} className="text-slate-700">
          {part.slice(1, -1)}
        </em>
      );
    }

    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (!isSafeHref(href)) {
        return <Fragment key={index}>{label}</Fragment>;
      }
      return (
        <a
          key={index}
          href={href}
          target={href.startsWith('/') ? undefined : '_blank'}
          rel={href.startsWith('/') ? undefined : 'noreferrer'}
          className="font-medium text-[#1447e6] underline-offset-2 hover:underline"
        >
          {label}
        </a>
      );
    }

    return <Fragment key={index}>{part}</Fragment>;
  });
}

function TheoryBlockView({ block }: { block: TheoryBlock }) {
  switch (block.type) {
    case 'heading':
      if (block.level === 2) {
        return (
          <h2 className="mt-6 text-xl font-semibold tracking-tight text-slate-900 first:mt-0">
            {renderTheoryInline(block.text)}
          </h2>
        );
      }
      return (
        <h3 className="mt-5 text-base font-semibold text-slate-900 first:mt-0">
          {renderTheoryInline(block.text)}
        </h3>
      );
    case 'paragraph':
      return (
        <p className="whitespace-pre-line text-[15px] leading-7 text-slate-700">
          {renderTheoryInline(block.text)}
        </p>
      );
    case 'bullet_list':
      return (
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-slate-700 marker:text-slate-400">
          {block.items
            .filter((item) => item.trim())
            .map((item, index) => (
              <li key={index} className="whitespace-pre-line pl-1">
                {renderTheoryInline(item)}
              </li>
            ))}
        </ul>
      );
    case 'numbered_list':
      return (
        <ol className="list-decimal space-y-1.5 pl-5 text-[15px] leading-7 text-slate-700 marker:text-slate-400">
          {block.items
            .filter((item) => item.trim())
            .map((item, index) => (
              <li key={index} className="whitespace-pre-line pl-1">
                {renderTheoryInline(item)}
              </li>
            ))}
        </ol>
      );
    case 'quote':
      return (
        <blockquote className="border-l-2 border-slate-300 pl-4 text-[15px] leading-7 text-slate-600">
          <span className="whitespace-pre-line">{renderTheoryInline(block.text)}</span>
        </blockquote>
      );
    case 'code':
      return (
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-[13px] leading-6 text-slate-800">
          <code>{block.text}</code>
        </pre>
      );
    default:
      return null;
  }
}

export function TheoryDocument({
  content,
  className,
}: {
  content: TheoryDocumentContent;
  className?: string;
}) {
  const blocks = parseTheoryMarkdown(content.markdown ?? '');
  const images = content.images ?? [];
  const attachments = content.attachments ?? [];
  const hasContent = blocks.length > 0 || images.length > 0 || attachments.length > 0;

  if (!hasContent) {
    return null;
  }

  return (
    <div className={cn('space-y-4', className)}>
      {blocks.map((block) => (
        <TheoryBlockView key={block.id} block={block} />
      ))}

      {images.length > 0 && (
        <div className="grid gap-3 pt-2 sm:grid-cols-2">
          {images.map((image, index) => (
            <img
              key={`${image.url}-${index}`}
              src={image.url}
              alt={image.alt || 'Ảnh minh họa bài học'}
              className="w-full rounded-lg border border-slate-200 object-cover"
            />
          ))}
        </div>
      )}

      {attachments.length > 0 && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <p className="text-[13px] font-medium text-slate-700">Tài nguyên đính kèm</p>
          <div className="space-y-2.5">
            {attachments.map((file, index) => {
              const key = `${file.url}-${index}`;
              if (file.type.startsWith('audio/')) {
                return <audio key={key} controls src={file.url} className="w-full" />;
              }
              if (file.type.startsWith('video/')) {
                return <video key={key} controls src={file.url} className="w-full rounded-lg" />;
              }
              if (file.type.startsWith('image/')) {
                return (
                  <img
                    key={key}
                    src={file.url}
                    alt={file.name}
                    className="max-h-96 rounded-lg border border-slate-200 object-contain"
                  />
                );
              }
              return (
                <a
                  key={key}
                  href={file.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex text-sm font-medium text-[#1447e6] underline-offset-2 hover:underline"
                >
                  {file.name}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
