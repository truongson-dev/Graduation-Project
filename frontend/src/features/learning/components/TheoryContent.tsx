import React from 'react';
import type { LessonContent } from '../types';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { TheoryDocument } from './TheoryRenderer';

interface TheoryContentProps {
  content: LessonContent;
  onComplete: () => void;
  isSubmitting?: boolean;
}

export const TheoryContent: React.FC<TheoryContentProps> = ({
  content,
  onComplete,
  isSubmitting = false,
}) => {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
        <TheoryDocument content={content} />
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onComplete}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Đang lưu tiến trình...</span>
            </>
          ) : (
            <>
              <Icon name="check_circle" className="text-base" />
              <span>Đã hiểu & Hoàn thành</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
