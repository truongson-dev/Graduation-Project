import type { ReactNode } from 'react';
import { Eye, FileText, Music, Video } from 'lucide-react';
import { serializeTheoryBlocks } from '@/features/learning/theoryMarkdown';
import { TheoryDocument } from '@/features/learning/components/TheoryRenderer';
import type { LessonDraft } from './lessonDraft';
import { getFileNameFromUrl, isImageUrl } from './mediaConfig';

function PreviewPlaceholder({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-[13px] text-slate-500">
      {children}
    </div>
  );
}

function QuizPreview({ draft }: { draft: LessonDraft }) {
  if (draft.quizQuestions.length === 0) {
    return <PreviewPlaceholder>Chưa có câu hỏi trắc nghiệm.</PreviewPlaceholder>;
  }

  return (
    <div className="space-y-5">
      {draft.quizQuestions.map((question, index) => (
        <div key={index} className="space-y-2.5">
          <p className="text-[13px] font-medium text-slate-500">Câu {index + 1}</p>
          <p className="whitespace-pre-line text-sm font-medium leading-6 text-slate-900">
            {question.text.trim() || 'Nội dung câu hỏi...'}
          </p>
          <div className="space-y-1.5">
            {question.options.map((option, optionIndex) => (
              <div
                key={optionIndex}
                className="flex items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-slate-300 text-[11px] font-medium text-slate-500">
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <span className="min-w-0 truncate">
                  {option.trim() || `Phương án ${String.fromCharCode(65 + optionIndex)}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function WritingPreview({ draft }: { draft: LessonDraft }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[13px] font-medium text-slate-500">Đề bài</p>
        <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-800">
          {draft.writing.prompt.trim() || 'Nội dung đề bài sẽ hiển thị tại đây.'}
        </p>
      </div>
      <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
        <p className="text-xs text-slate-500">
          Yêu cầu tối thiểu: {Number(draft.writing.min_words) || 50} từ
        </p>
        <textarea
          readOnly
          rows={4}
          aria-label="Bài làm của học viên"
          placeholder="Học viên nhập bài viết của mình tại đây..."
          className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-700 placeholder:text-slate-400 focus:outline-none"
        />
      </div>
    </div>
  );
}

function MediaPreview({ draft }: { draft: LessonDraft }) {
  const { url, description } = draft.media;

  if (draft.type === 'video') {
    return (
      <div className="space-y-3">
        {url ? (
          <video key={url} controls src={url} className="aspect-video w-full rounded-lg bg-black" />
        ) : (
          <PreviewPlaceholder>
            <span className="mx-auto mb-2 flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400">
              <Video className="size-4" aria-hidden="true" />
            </span>
            Chưa có video bài giảng. Tải lên tệp để xem trước.
          </PreviewPlaceholder>
        )}
        {description.trim() && (
          <p className="whitespace-pre-line text-sm leading-6 text-slate-600">{description}</p>
        )}
      </div>
    );
  }

  if (draft.type === 'postcard') {
    return (
      <div className="space-y-3">
        {url ? (
          isImageUrl(url) ? (
            <img
              src={url}
              alt={description.trim() || 'Ảnh postcard bài học'}
              className="w-full rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-medium text-slate-600">
                <Music className="size-4 text-slate-400" aria-hidden="true" />
                Audio bài học
              </div>
              <audio controls src={url} className="w-full" />
            </div>
          )
        ) : (
          <PreviewPlaceholder>
            <span className="mx-auto mb-2 flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400">
              <Music className="size-4" aria-hidden="true" />
            </span>
            Chưa có tệp postcard / audio. Tải lên tệp để xem trước.
          </PreviewPlaceholder>
        )}
        {description.trim() && (
          <p className="whitespace-pre-line text-sm leading-6 text-slate-600">{description}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {url ? (
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
            <FileText className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-slate-800">
              {getFileNameFromUrl(url) || 'Tài liệu bài học'}
            </p>
            <p className="mt-0.5 truncate text-xs text-slate-400">{url}</p>
          </div>
        </div>
      ) : (
        <PreviewPlaceholder>
          <span className="mx-auto mb-2 flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400">
            <FileText className="size-4" aria-hidden="true" />
          </span>
          Chưa có tài liệu. Tải lên tệp để xem trước.
        </PreviewPlaceholder>
      )}
      {description.trim() && (
        <p className="whitespace-pre-line text-sm leading-6 text-slate-600">{description}</p>
      )}
    </div>
  );
}

export function LessonPreview({ draft }: { draft: LessonDraft }) {
  const markdown = serializeTheoryBlocks(draft.theoryBlocks);
  const hasTheoryContent =
    markdown.trim().length > 0 ||
    draft.theoryImages.length > 0 ||
    draft.theoryAttachments.length > 0;

  return (
    <section
      aria-label="Xem trước bài học"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white"
    >
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <Eye className="size-4 text-slate-400" aria-hidden="true" />
          <h2 className="text-[13px] font-semibold text-slate-900">Xem trước</h2>
        </div>
        <span className="text-xs text-slate-400">Học viên sẽ thấy</span>
      </header>

      <div className="px-4 py-4">
        {draft.type === 'theory' &&
          (hasTheoryContent ? (
            <TheoryDocument
              content={{
                markdown,
                images: draft.theoryImages,
                attachments: draft.theoryAttachments,
              }}
            />
          ) : (
            <PreviewPlaceholder>
              Nội dung lý thuyết sẽ hiển thị tại đây khi bạn nhập nội dung.
            </PreviewPlaceholder>
          ))}
        {draft.type === 'quiz' && <QuizPreview draft={draft} />}
        {draft.type === 'writing' && <WritingPreview draft={draft} />}
        {(draft.type === 'video' || draft.type === 'postcard' || draft.type === 'document') && (
          <MediaPreview draft={draft} />
        )}
      </div>

      {draft.exerciseEnabled && (
        <div className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
          Kèm bài tập sau bài học · {draft.exerciseQuestions.length} câu hỏi
        </div>
      )}
    </section>
  );
}
