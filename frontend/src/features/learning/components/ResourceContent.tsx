import React from 'react';
import { ExternalLink, FileText, Headphones } from 'lucide-react';
import type { LessonContent, LessonType } from '../types';

export const ResourceContent: React.FC<{
  content: LessonContent;
  type: Extract<LessonType, 'postcard' | 'document'>;
  onComplete: () => void;
  isSubmitting?: boolean;
}> = ({ content, type, onComplete, isSubmitting = false }) => {
  const url = content.url?.trim() || '';
  const isAudio = /\.(mp3|wav|m4a|ogg)(\?|$)/i.test(url);
  const isImage = /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-brand-600/20 bg-gradient-to-br from-brand-50 via-white to-brand-50 p-5 sm:p-8">
        <div className="mb-5 flex items-center gap-3 text-brand-700">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-600/15">
            {type === 'postcard' ? <Headphones className="size-6" /> : <FileText className="size-6" />}
          </span>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.18em]">{type === 'postcard' ? 'Postcard / Audio' : 'Tài liệu đọc'}</p>
            <p className="text-sm font-semibold text-ink-1">Nội dung do admin cung cấp</p>
          </div>
        </div>
        {content.description && <p className="mb-5 whitespace-pre-line text-sm leading-relaxed text-slate-600">{content.description}</p>}
        {isAudio ? (
          <audio controls src={url} className="w-full" />
        ) : isImage ? (
          <img src={url} alt="Nội dung postcard" className="mx-auto max-h-[520px] w-full rounded-xl object-contain" />
        ) : type === 'document' && url ? (
          <iframe title="Tài liệu học tập" src={url} className="h-[min(620px,70vh)] w-full rounded-xl border border-slate-200 bg-white" />
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-brand-700 shadow-sm ring-1 ring-slate-200 hover:bg-brand-50">
            Mở tài nguyên <ExternalLink className="size-4" />
          </a>
        )}
      </div>
      <div className="flex justify-end">
        <button type="button" onClick={onComplete} disabled={isSubmitting} className="rounded-xl bg-primary px-5 py-3 text-sm font-extrabold text-primary-foreground shadow-md shadow-brand-600/20 hover:bg-primary-2 disabled:opacity-50">
          {isSubmitting ? 'Đang lưu...' : 'Đã đọc & Hoàn thành'}
        </button>
      </div>
    </div>
  );
};
