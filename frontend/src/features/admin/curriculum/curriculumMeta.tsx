import type { ComponentType } from 'react';
import { BookOpen, FileText, FolderOpen, HelpCircle, Mail, PenLine, Video } from 'lucide-react';
import { cn } from 'cn';
import type { AdminCourse, LessonType } from '../api/adminCurriculum';

export interface LessonTypeMeta {
  label: string;
  Icon: ComponentType<{ className?: string }>;
  /** Chip dùng cho badge nhỏ, ví dụ trong bảng bài học */
  chipClass: string;
  /** Ô icon nền nhạt dùng trong danh sách bài học */
  iconClass: string;
}

/**
 * Metadata loại bài học theo hướng trung tính: icon + nhãn, không dùng 6 màu pastel
 * khác nhau để tránh giao diện rối và "màu mè".
 */
export const LESSON_TYPE_META: Record<LessonType, LessonTypeMeta> = {
  video: {
    label: 'Video',
    Icon: Video,
    chipClass: 'text-slate-600',
    iconClass: 'text-slate-500',
  },
  theory: {
    label: 'Lý thuyết',
    Icon: BookOpen,
    chipClass: 'text-slate-600',
    iconClass: 'text-slate-500',
  },
  quiz: {
    label: 'Trắc nghiệm',
    Icon: HelpCircle,
    chipClass: 'text-slate-600',
    iconClass: 'text-slate-500',
  },
  writing: {
    label: 'Thực hành viết',
    Icon: PenLine,
    chipClass: 'text-slate-600',
    iconClass: 'text-slate-500',
  },
  postcard: {
    label: 'Postcard',
    Icon: Mail,
    chipClass: 'text-slate-600',
    iconClass: 'text-slate-500',
  },
  document: {
    label: 'Tài liệu',
    Icon: FolderOpen,
    chipClass: 'text-slate-600',
    iconClass: 'text-slate-500',
  },
};

const FALLBACK_TYPE_META: LessonTypeMeta = {
  label: 'Khác',
  Icon: FileText,
  chipClass: 'text-slate-500',
  iconClass: 'text-slate-400',
};

export function getLessonTypeMeta(type: LessonType): LessonTypeMeta {
  return LESSON_TYPE_META[type] ?? FALLBACK_TYPE_META;
}

export function LessonTypeBadge({
  type,
  className,
  showIcon = true,
}: {
  type: LessonType;
  className?: string;
  showIcon?: boolean;
}) {
  const meta = getLessonTypeMeta(type);
  const Icon = meta.Icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium leading-5 text-slate-600',
        className,
      )}
    >
      {showIcon && <Icon className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />}
      {meta.label}
    </span>
  );
}

export type CourseStatusKey = 'draft' | 'published' | 'archived';

export const COURSE_STATUS_META: Record<
  CourseStatusKey,
  { label: string; chipClass: string; dotClass: string }
> = {
  published: {
    label: 'Đang phát hành',
    chipClass: 'text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
  draft: {
    label: 'Bản nháp',
    chipClass: 'text-amber-700',
    dotClass: 'bg-amber-500',
  },
  archived: {
    label: 'Lưu trữ',
    chipClass: 'text-slate-500',
    dotClass: 'bg-slate-400',
  },
};

/** Chuẩn hoá trạng thái khóa học từ `status` mới, fallback về `is_active` cũ. */
export function resolveCourseStatus(
  course: Pick<AdminCourse, 'status' | 'is_active'>,
): CourseStatusKey {
  const status = (course.status ?? '').toLowerCase();
  if (status === 'published' || status === 'draft' || status === 'archived') {
    return status;
  }
  return course.is_active === false ? 'draft' : 'published';
}

export function CourseStatusBadge({
  course,
  className,
}: {
  course: Pick<AdminCourse, 'status' | 'is_active'>;
  className?: string;
}) {
  const meta = COURSE_STATUS_META[resolveCourseStatus(course)];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium leading-5',
        meta.chipClass,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function countCourseLessons(course: AdminCourse): number {
  return (course.sections ?? []).reduce((sum, section) => sum + (section.lessons?.length ?? 0), 0);
}
