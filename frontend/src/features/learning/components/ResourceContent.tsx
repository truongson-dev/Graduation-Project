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
      <div className="overflow-hidden rounded-2xl border border-[#0cb5b2]/20 bg-gradient-to-br from-[#e9fbfa] via-white to-[#f0f5fa] p-5 sm:p-8">
        <div className="mb-5 flex items-center gap-3 text-[#087f7c]">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-[#0cb5b2]/15">
            {type === 'postcard' ? <Headphones className="size-6" /> : <FileText className="size-6" />}
          </span>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em]">{type === 'postcard' ? 'Postcard / Audio' : 'Tài liệu đọc'}</p>
            <p className="text-sm font-semibold text-[#19345d]">Nội dung do admin cung cấp</p>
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
          <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#0048bc] shadow-sm ring-1 ring-slate-200 hover:bg-[#e9fbfa]">
            Mở tài nguyên <ExternalLink className="size-4" />
          </a>
        )}
      </div>
      <div className="flex justify-end">
        <button type="button" onClick={onComplete} disabled={isSubmitting} className="rounded-xl bg-[#0cb5b2] px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-[#0cb5b2]/20 hover:bg-[#0aa39f] disabled:opacity-50">
          {isSubmitting ? 'Đang lưu...' : 'Đã đọc & Hoàn thành'}
        </button>
      </div>
    </div>
  );
};
