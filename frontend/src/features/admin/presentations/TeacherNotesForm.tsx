import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  RotateCw,
  Save,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getApiError } from '@/core/api/client';
import {
  useRetryAdminPresentationAi,
  useSubmitInstructorFeedback,
} from '../api/adminPresentations';

export interface TeacherNotesFormProps {
  sessionId: string;
  initialNotes?: string | null;
  reviewedByName?: string | null;
  feedbackAt?: string | null;
  onSuccess?: () => void;
  className?: string;
}

export const TeacherNotesForm: React.FC<TeacherNotesFormProps> = ({
  sessionId,
  initialNotes = '',
  reviewedByName,
  feedbackAt,
  onSuccess,
  className = '',
}) => {
  const [notes, setNotes] = useState(initialNotes || '');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitFeedback = useSubmitInstructorFeedback();
  const retryAi = useRetryAdminPresentationAi();

  useEffect(() => {
    setNotes(initialNotes || '');
  }, [initialNotes]);

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    const trimmed = notes.trim();
    if (!trimmed) {
      setErrorMessage('Vui lòng nhập nội dung nhận xét của giảng viên.');
      return;
    }

    try {
      await submitFeedback.mutateAsync({
        id: sessionId,
        instructor_notes: trimmed,
      });
      setSuccessMessage('Lưu nhận xét của giảng viên thành công!');
      onSuccess?.();
    } catch (err) {
      setErrorMessage(getApiError(err, 'Không thể lưu nhận xét. Vui lòng thử lại.').message);
    }
  };

  const handleRetryAi = async () => {
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      await retryAi.mutateAsync(sessionId);
      setSuccessMessage('Đã gửi yêu cầu chấm lại bằng AI vào hàng đợi xử lý!');
      onSuccess?.();
    } catch (err) {
      setErrorMessage(getApiError(err, 'Không thể gửi yêu cầu chấm lại AI.').message);
    }
  };

  const formattedFeedbackAt = feedbackAt
    ? new Date(feedbackAt).toLocaleString('vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : null;

  const isSubmitting = submitFeedback.isPending;
  const isRetrying = retryAi.isPending;

  return (
    <div
      className={`space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="size-5 text-indigo-600" />
          <h3 className="font-extrabold text-slate-800">Nhận xét & Hướng dẫn của Giảng viên</h3>
        </div>
        <span className="text-xs font-semibold text-slate-400">Tối đa 2.000 ký tự</span>
      </div>

      {/* Reviewer audit info */}
      {(reviewedByName || formattedFeedbackAt) && (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2 text-xs text-blue-900">
          {reviewedByName && (
            <div className="flex items-center gap-1.5 font-bold">
              <User className="size-3.5 text-blue-600" />
              <span>Người đánh giá: {reviewedByName}</span>
            </div>
          )}
          {formattedFeedbackAt && (
            <div className="flex items-center gap-1.5 text-blue-700">
              <Clock className="size-3.5 text-blue-500" />
              <span>Thời gian: {formattedFeedbackAt}</span>
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          <AlertCircle className="size-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSaveNotes} className="space-y-3">
        <div>
          <label htmlFor="instructor-notes-textarea" className="sr-only">
            Nhận xét của giảng viên
          </label>
          <textarea
            id="instructor-notes-textarea"
            rows={5}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isSubmitting || isRetrying}
            placeholder="Nhập ghi chú, góp ý chi tiết về phong thái, giọng nói, cấu trúc bài nói cho học viên..."
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
          />
          <div className="mt-1 flex justify-end">
            <span
              className={`text-[11px] font-semibold ${
                notes.length > 1800 ? 'text-rose-500 font-bold' : 'text-slate-400'
              }`}
            >
              {notes.length} / 2000 ký tự
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRetryAi}
            disabled={isRetrying || isSubmitting}
            className="h-9 gap-2 rounded-xl border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {isRetrying ? (
              <Loader2 className="size-4 animate-spin text-indigo-600" />
            ) : (
              <RotateCw className="size-4 text-slate-500" />
            )}
            <span>Chấm lại bằng AI (Retry AI)</span>
          </Button>

          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting || isRetrying}
            className="h-9 gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span>Lưu nhận xét</span>
          </Button>
        </div>
      </form>
    </div>
  );
};
