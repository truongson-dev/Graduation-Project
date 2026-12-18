import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface AssistantMarkdownProps {
  content: string;
}

function safeHref(href?: string): string | null {
  if (!href) return null;
  const trimmed = href.trim();

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return null;
}

const components: Components = {
  a({ href, children }) {
    const safe = safeHref(href);

    if (!safe) {
      return <span>{children}</span>;
    }

    const external = /^https?:\/\//i.test(safe);

    return (
      <a
        href={safe}
        className="font-semibold text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-800"
        {...(external ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
      >
        {children}
      </a>
    );
  },
  img() {
    return null;
  },
  table({ children }) {
    return (
      <div className="my-2 w-full overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-left text-xs">{children}</table>
      </div>
    );
  },
  thead({ children }) {
    return <thead className="bg-slate-50 text-slate-600">{children}</thead>;
  },
  th({ children }) {
    return <th className="border-b border-slate-200 px-2.5 py-1.5 font-bold">{children}</th>;
  },
  td({ children }) {
    return <td className="border-b border-slate-100 px-2.5 py-1.5 align-top text-slate-700">{children}</td>;
  },
  code({ children, className }) {
    const isBlock = Boolean(className);

    if (isBlock) {
      return (
        <code className="block overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">
          {children}
        </code>
      );
    }

    return (
      <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
        {children}
      </code>
    );
  },
  pre({ children }) {
    return <pre className="my-2">{children}</pre>;
  },
  p({ children }) {
    return <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>;
  },
  ul({ children }) {
    return <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">{children}</ul>;
  },
  ol({ children }) {
    return <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">{children}</ol>;
  },
  li({ children }) {
    return <li className="leading-relaxed">{children}</li>;
  },
  h1({ children }) {
    return <h3 className="mb-2 mt-1 text-sm font-bold text-slate-900">{children}</h3>;
  },
  h2({ children }) {
    return <h3 className="mb-2 mt-1 text-sm font-bold text-slate-900">{children}</h3>;
  },
  h3({ children }) {
    return <h4 className="mb-1.5 mt-2 text-[13px] font-bold text-slate-900">{children}</h4>;
  },
  h4({ children }) {
    return <h5 className="mb-1 mt-2 text-xs font-bold text-slate-900">{children}</h5>;
  },
  blockquote({ children }) {
    return (
      <blockquote className="my-2 border-l-2 border-blue-300 bg-blue-50/50 py-1.5 pl-3 text-slate-600">
        {children}
      </blockquote>
    );
  },
  hr() {
    return <hr className="my-2 border-slate-200" />;
  },
  strong({ children }) {
    return <strong className="font-bold text-slate-900">{children}</strong>;
  },
};

export function AssistantMarkdown({ content }: AssistantMarkdownProps) {
  return (
    <div className="break-words text-[13px] text-slate-700">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
