import React, { useState } from 'react';
import type { TheoryContent } from '../../api/adminCurriculum';
import { Eye, Edit3, Heading2, Heading3, Bold, List, Quote, Code, FileText, Image, Video, Volume2 } from 'lucide-react';

export interface TheoryFormProps {
  value: TheoryContent;
  onChange: (value: TheoryContent) => void;
  onUploadImage?: (file: File) => Promise<string | null>;
  onUploadAttachment?: (file: File) => Promise<{ url: string; name: string; type: string } | null>;
  isUploading?: boolean;
}

export const TheoryForm: React.FC<TheoryFormProps> = ({ value, onChange, onUploadImage, onUploadAttachment, isUploading = false }) => {
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const markdown = value.markdown || '';

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange({
      ...value,
      markdown: e.target.value,
    });
  };

  const insertSnippet = (prefix: string, suffix = '') => {
    const textarea = document.getElementById(
      'theory-markdown-textarea',
    ) as HTMLTextAreaElement | null;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end) || 'nội dung';
    const replacement = `${prefix}${selectedText}${suffix}`;

    const newMarkdown = text.substring(0, start) + replacement + text.substring(end);
    onChange({ ...value, markdown: newMarkdown });

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selectedText.length,
      );
    }, 50);
  };

  const renderMarkdownPreview = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="prose prose-slate max-w-none space-y-3 text-slate-700 text-sm leading-relaxed">
        {lines.map((line, idx) => {
          if (line.startsWith('## ')) {
            return (
              <h2
                key={idx}
                className="mt-4 text-lg font-extrabold text-[#19345d] border-b border-slate-100 pb-1"
              >
                {line.replace('## ', '')}
              </h2>
            );
          }
          if (line.startsWith('### ')) {
            return (
              <h3 key={idx} className="mt-3 text-base font-bold text-slate-800">
                {line.replace('### ', '')}
              </h3>
            );
          }
          if (line.startsWith('- ') || line.startsWith('* ')) {
            return (
              <li key={idx} className="ml-5 list-disc text-slate-600">
                {line.replace(/^[-*]\s+/, '')}
              </li>
            );
          }
          if (line.startsWith('> ')) {
            return (
              <blockquote
                key={idx}
                className="border-l-4 border-blue-400 pl-3 italic text-slate-500 bg-blue-50/50 py-1 rounded-r"
              >
                {line.replace('> ', '')}
              </blockquote>
            );
          }
          if (line.startsWith('```')) {
            return null;
          }
          if (line.trim() === '') {
            return <div key={idx} className="h-2" />;
          }
          return (
            <p key={idx} className="text-slate-700">
              {line}
            </p>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-extrabold text-[#19345d]">Nội dung lý thuyết</h4>
          <p className="text-xs text-slate-500">
            Soạn thảo văn bản bài học định dạng Markdown chuẩn và xem trước thời gian thực.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeTab === 'editor'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            Biên soạn
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition ${
              activeTab === 'preview'
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Xem trước
          </button>
        </div>
      </div>

      {activeTab === 'editor' ? (
        <div className="space-y-2">
          {/* Markdown Toolbar */}
          <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => insertSnippet('## ')}
              title="Tiêu đề 2"
              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-lg transition text-xs font-bold"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('### ')}
              title="Tiêu đề 3"
              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-lg transition text-xs font-bold"
            >
              <Heading3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('**', '**')}
              title="Chữ đậm"
              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-lg transition text-xs font-bold"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('- ')}
              title="Danh sách gạch đầu dòng"
              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-lg transition text-xs font-bold"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('> ')}
              title="Trích dẫn"
              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-lg transition text-xs font-bold"
            >
              <Quote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => insertSnippet('`', '`')}
              title="Mã nội dòng"
              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-white rounded-lg transition text-xs font-bold"
            >
              <Code className="w-4 h-4" />
            </button>
            <span className="mx-1 h-5 w-px bg-slate-300" />
            {onUploadImage && <label title="Thêm ảnh" aria-label="Thêm ảnh" className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-[#0cb5b2] text-white hover:bg-[#0aa39f]"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" disabled={isUploading} onChange={async (event) => { const file = event.target.files?.[0]; if (file) { const url = await onUploadImage(file); if (url) onChange({ ...value, images: [...(value.images ?? []), { url, alt: 'Ảnh minh họa bài học' }] }); } event.target.value = ''; }} /><Image className="size-4" /></label>}
            {onUploadAttachment && <><label title="Thêm video" aria-label="Thêm video" className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"><input type="file" accept="video/*" className="hidden" disabled={isUploading} onChange={async (event) => { const file = event.target.files?.[0]; if (file) { const attachment = await onUploadAttachment(file); if (attachment) onChange({ ...value, attachments: [...(value.attachments ?? []), attachment] }); } event.target.value = ''; }} /><Video className="size-4" /></label><label title="Thêm âm thanh" aria-label="Thêm âm thanh" className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"><input type="file" accept="audio/*" className="hidden" disabled={isUploading} onChange={async (event) => { const file = event.target.files?.[0]; if (file) { const attachment = await onUploadAttachment(file); if (attachment) onChange({ ...value, attachments: [...(value.attachments ?? []), attachment] }); } event.target.value = ''; }} /><Volume2 className="size-4" /></label><label title="Thêm tài liệu" aria-label="Thêm tài liệu" className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-700 hover:bg-indigo-50"><input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx" className="hidden" disabled={isUploading} onChange={async (event) => { const file = event.target.files?.[0]; if (file) { const attachment = await onUploadAttachment(file); if (attachment) onChange({ ...value, attachments: [...(value.attachments ?? []), attachment] }); } event.target.value = ''; }} /><FileText className="size-4" /></label></>}
          </div>

          <textarea
            id="theory-markdown-textarea"
            rows={12}
            value={markdown}
            onChange={handleTextChange}
            placeholder="## Giới thiệu bài học&#10;&#10;Nhập nội dung bài lý thuyết tại đây với cú pháp Markdown..."
            className="w-full p-4 font-mono text-sm leading-relaxed rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition bg-slate-50/50"
          />
          {(value.images ?? []).length > 0 && <p className="text-[11px] text-slate-500">{value.images?.length} ảnh đã thêm.</p>}
          {(value.attachments ?? []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(value.attachments ?? []).map((file, index) => (
                <button key={file.url + index} type="button" title={file.name} className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-rose-50 hover:text-rose-600" onClick={() => onChange({ ...value, attachments: (value.attachments ?? []).filter((_, itemIndex) => itemIndex !== index) })}>{file.name} ×</button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="min-h-[280px] p-5 rounded-xl border border-slate-200 bg-white">
          {markdown.trim() ? (
            renderMarkdownPreview(markdown)
          ) : (
            <p className="text-center text-sm text-slate-400 py-10 italic">
              Chưa có nội dung lý thuyết để xem trước. Vui lòng chuyển sang tab Biên soạn.
            </p>
          )}
        </div>
      )}
    </div>
  );
};
