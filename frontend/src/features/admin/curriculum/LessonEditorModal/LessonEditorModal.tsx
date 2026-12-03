import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { getApiError } from '@/core/api/client';
import type {
  AdminLesson,
  LessonType,
  TheoryContent,
  QuizContent,
  WritingContent,
} from '../../api/adminCurriculum';
import { TheoryForm } from './TheoryForm';
import { QuizForm } from './QuizForm';
import { WritingForm } from './WritingForm';

type MediaContent = { url: string; description?: string };

export interface LessonEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (data: any) => Promise<void> | void;
  sectionId?: number;
  lesson?: AdminLesson | null;
  sections?: Array<{ id: number; title: string }>;
}

const EMPTY_SECTIONS: Array<{ id: number; title: string }> = [];

export const LessonEditorModal: React.FC<LessonEditorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  sectionId,
  lesson,
  sections = EMPTY_SECTIONS,
}) => {
  const isEditing = Boolean(lesson?.id);

  const [selectedSectionId, setSelectedSectionId] = useState<number>(
    sectionId || lesson?.section_id || (sections[0]?.id ?? 1),
  );
  const [title, setTitle] = useState('');
  const [type, setType] = useState<LessonType>('theory');
  const [passThreshold, setPassThreshold] = useState<number>(70);
  const [xpReward, setXpReward] = useState<number>(15);
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Sub-form states
  const [theoryContent, setTheoryContent] = useState<TheoryContent>({
    markdown: '',
  });
  const [quizContent, setQuizContent] = useState<QuizContent>({
    questions: [
      {
        text: '',
        options: ['', ''],
        correct: 0,
        explanation: '',
      },
    ],
  });
  const [writingContent, setWritingContent] = useState<WritingContent>({
    prompt: '',
    rubric: '',
    sample_answer: '',
    min_words: 50,
  });
  const [mediaContent, setMediaContent] = useState<MediaContent>({ url: '', description: '' });

  useEffect(() => {
    if (isOpen) {
      if (lesson) {
        setTitle(lesson.title || '');
        setType(lesson.type || 'theory');
        setPassThreshold(lesson.pass_threshold ?? 70);
        setXpReward(lesson.xp_reward ?? 15);
        setSortOrder(lesson.sort_order ?? 1);
        setSelectedSectionId(lesson.section_id || sectionId || (sections[0]?.id ?? 1));

        const content = lesson.content_json || {};
        if (lesson.type === 'theory') {
          setTheoryContent({
            markdown: (content as any).markdown || '',
            images: (content as any).images || [],
          });
        } else if (lesson.type === 'quiz') {
          const qList = (content as any).questions;
          if (Array.isArray(qList) && qList.length > 0) {
            setQuizContent({
              questions: qList.map((q: any) => ({
                text: q.text || '',
                options: Array.isArray(q.options) ? q.options : ['', ''],
                correct: typeof q.correct === 'number' ? q.correct : 0,
                explanation: q.explanation || '',
              })),
            });
          }
        } else if (lesson.type === 'writing') {
          setWritingContent({
            prompt: (content as any).prompt || '',
            rubric: (content as any).rubric || '',
            sample_answer: (content as any).sample_answer || '',
            min_words: (content as any).min_words ?? 50,
          });
        } else {
          setMediaContent({ url: (content as any).url || '', description: (content as any).description || '' });
        }
      } else {
        setTitle('');
        setType('theory');
        setPassThreshold(70);
        setXpReward(15);
        setSortOrder(1);
        setSelectedSectionId(sectionId || (sections[0]?.id ?? 1));
        setTheoryContent({ markdown: '' });
        setQuizContent({
          questions: [
            {
              text: '',
              options: ['', ''],
              correct: 0,
              explanation: '',
            },
          ],
        });
        setWritingContent({
          prompt: '',
          rubric: '',
          sample_answer: '',
          min_words: 50,
        });
        setMediaContent({ url: '', description: '' });
      }
      setError(null);
    }
  }, [isOpen, lesson, sectionId, sections[0]?.id]);

  if (!isOpen) return null;

  const isPending = submitting;

  const validate = (): string | null => {
    if (!title.trim()) {
      return 'Vui lòng nhập tiêu đề bài học.';
    }

    if (type === 'theory') {
      if (!theoryContent.markdown?.trim()) {
        return 'Vui lòng nhập nội dung lý thuyết markdown.';
      }
    } else if (type === 'quiz') {
      if (!quizContent.questions || quizContent.questions.length === 0) {
        return 'Bài học trắc nghiệm phải có ít nhất một câu hỏi.';
      }
      for (let i = 0; i < quizContent.questions.length; i++) {
        const q = quizContent.questions[i];
        if (!q.text.trim()) {
          return `Vui lòng nhập nội dung cho câu hỏi #${i + 1}.`;
        }
        if (!q.options || q.options.length < 2) {
          return `Câu hỏi #${i + 1} phải có ít nhất 2 đáp án lựa chọn.`;
        }
        for (let j = 0; j < q.options.length; j++) {
          if (!q.options[j].trim()) {
            return `Phương án ${String.fromCharCode(65 + j)} của câu #${i + 1} không được để trống.`;
          }
        }
        if (typeof q.correct !== 'number' || q.correct < 0 || q.correct >= q.options.length) {
          return `Vui lòng chọn đáp án đúng hợp lệ cho câu hỏi #${i + 1}.`;
        }
      }
    } else if (type === 'writing') {
      if (!writingContent.prompt?.trim()) {
        return 'Vui lòng nhập đề bài thực hành viết (Prompt).';
      }
    } else if (!mediaContent.url.trim()) {
      return 'Vui lòng nhập đường dẫn tài nguyên.';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valError = validate();
    if (valError) {
      setError(valError);
      return;
    }

    let content_json: any = {};
    if (type === 'theory') {
      content_json = {
        markdown: theoryContent.markdown.trim(),
        images: theoryContent.images || [],
      };
    } else if (type === 'quiz') {
      content_json = {
        questions: quizContent.questions.map((q) => ({
          text: q.text.trim(),
          options: q.options.map((opt) => opt.trim()),
          correct: Number(q.correct),
          explanation: q.explanation?.trim() || undefined,
        })),
      };
    } else if (type === 'writing') {
      content_json = {
        prompt: writingContent.prompt.trim(),
        rubric: writingContent.rubric?.trim() || undefined,
        sample_answer: writingContent.sample_answer?.trim() || undefined,
        min_words: Number(writingContent.min_words) || 50,
      };
    } else {
      content_json = { url: mediaContent.url.trim(), description: mediaContent.description?.trim() || undefined };
    }

    const payload = {
      title: title.trim(),
      type,
      section_id: Number(selectedSectionId),
      sort_order: Number(sortOrder) || 1,
      pass_threshold: Number(passThreshold) || 70,
      xp_reward: Number(xpReward) || 15,
      content_json,
    };

    setSubmitting(true);
    setError(null);

    try {
      if (onSave) {
        await onSave(payload);
      }
      onClose();
    } catch (err: any) {
      setError(getApiError(err).message || err?.message || 'Có lỗi xảy ra khi lưu bài học.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl my-8 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-[#19345d]">
              {isEditing ? 'Chỉnh sửa bài học' : 'Tạo bài học mới'}
            </h3>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Cập nhật nội dung và thiết lập điểm thưởng cho bài học.'
                : 'Thêm bài học lý thuyết, trắc nghiệm hoặc bài tập viết vào chương trình.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-3.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {error}
            </div>
          )}

          {/* Common metadata row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sections.length > 1 && (
              <div className="md:col-span-2">
                <label
                  htmlFor="lesson-section-select"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Thuộc phần học (Section) <span className="text-rose-500">*</span>
                </label>
                <select
                  id="lesson-section-select"
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(Number(e.target.value))}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600 transition"
                >
                  {sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="md:col-span-2">
              <label htmlFor="lesson-title" className="block text-xs font-bold text-slate-700 mb-1">
                Tiêu đề bài học <span className="text-rose-500">*</span>
              </label>
              <input
                id="lesson-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Cấu trúc 3 phần trong bài nói truyền cảm hứng"
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
              />
            </div>

            <div>
              <label
                htmlFor="lesson-type-select"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Loại bài học <span className="text-rose-500">*</span>
              </label>
              <select
                id="lesson-type-select"
                aria-label="Loại bài học"
                value={type}
                onChange={(e) => setType(e.target.value as LessonType)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-600 transition font-medium"
              >
                <option value="theory">Lý thuyết (Theory)</option>
                <option value="quiz">Trắc nghiệm (Quiz)</option>
                <option value="writing">Thực hành viết (Writing)</option>
                <option value="video">Video bài giảng</option>
                <option value="postcard">Postcard / audio</option>
                <option value="document">Tài liệu / file</option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor="lesson-pass-threshold"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Điểm đạt (%)
                </label>
                <input
                  id="lesson-pass-threshold"
                  type="number"
                  min="0"
                  max="100"
                  value={passThreshold}
                  onChange={(e) => setPassThreshold(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="lesson-xp-reward"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Thưởng XP
                </label>
                <input
                  id="lesson-xp-reward"
                  type="number"
                  min="0"
                  value={xpReward}
                  onChange={(e) => setXpReward(parseInt(e.target.value, 10) || 0)}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="lesson-sort-order"
                  className="block text-xs font-bold text-slate-700 mb-1"
                >
                  Thứ tự
                </label>
                <input
                  id="lesson-sort-order"
                  type="number"
                  min="1"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 1)}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Dynamic sub-form */}
          <div className="pt-1">
            {type === 'theory' && <TheoryForm value={theoryContent} onChange={setTheoryContent} />}
            {type === 'quiz' && <QuizForm value={quizContent} onChange={setQuizContent} />}
            {type === 'writing' && (
              <WritingForm value={writingContent} onChange={setWritingContent} />
            )}
            {['video', 'postcard', 'document'].includes(type) && (
              <div className="space-y-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                <div><label htmlFor="lesson-resource-url" className="block text-xs font-bold text-slate-700 mb-1">Đường dẫn tài nguyên <span className="text-rose-500">*</span></label><input id="lesson-resource-url" type="url" required value={mediaContent.url} onChange={(e) => setMediaContent((prev) => ({ ...prev, url: e.target.value }))} placeholder={type === 'video' ? 'https://.../video.mp4' : 'https://...'} className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600" /></div>
                <div><label htmlFor="lesson-resource-description" className="block text-xs font-bold text-slate-700 mb-1">Mô tả hiển thị</label><textarea id="lesson-resource-description" value={mediaContent.description} onChange={(e) => setMediaContent((prev) => ({ ...prev, description: e.target.value }))} rows={3} className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-600" /></div>
                <p className="text-xs text-slate-500">Dữ liệu được lưu trực tiếp vào bài học; giáo viên có thể cập nhật hoặc thay thế tài nguyên bất cứ lúc nào.</p>
              </div>
            )}
          </div>

          {/* Hidden button to submit on enter if needed */}
          <button type="submit" className="hidden" aria-hidden="true" />
        </form>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60 rounded-xl transition"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#0cb5b2] hover:bg-[#0aa39f] rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEditing ? 'Lưu thay đổi' : 'Tạo bài học'}
          </button>
        </div>
      </div>
    </div>
  );
};
