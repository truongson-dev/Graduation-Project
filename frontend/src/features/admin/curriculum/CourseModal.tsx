import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { getApiError } from '@/core/api/client';
import { useCreateCourse, useUpdateCourse, type AdminCourse } from '../api/adminCurriculum';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { COURSE_STATUS_META, resolveCourseStatus, type CourseStatusKey } from './curriculumMeta';

export interface CourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  course?: AdminCourse | null;
  onSaved?: (saved: AdminCourse) => void;
}

const LEVEL_OPTIONS = ['Cơ bản', 'Trung cấp', 'Nâng cao'];
const STATUS_OPTIONS: CourseStatusKey[] = ['draft', 'published', 'archived'];

const FIELD_CLASS =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400';

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-blue-600/15';

function FieldLabel({
  htmlFor,
  children,
  hint,
}: {
  htmlFor: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-slate-700">
        {children}
      </label>
      {hint && <span className="text-xs text-slate-400">{hint}</span>}
    </div>
  );
}

export function CourseSettingsSheet({ isOpen, onClose, course, onSaved }: CourseModalProps) {
  const isEditing = Boolean(course?.id);
  const createMutation = useCreateCourse();
  const updateMutation = useUpdateCourse();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<CourseStatusKey>('draft');
  const [level, setLevel] = useState('');
  const [audience, setAudience] = useState('');
  const [duration, setDuration] = useState('');
  const [objectives, setObjectives] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (course) {
      setTitle(course.title ?? '');
      setSlug(course.slug ?? '');
      setSubtitle(course.subtitle ?? '');
      setDescription(course.description ?? '');
      setStatus(resolveCourseStatus(course));
      setLevel(course.level ?? '');
      setAudience(course.audience ?? '');
      setDuration(course.duration ?? '');
      setObjectives(course.objectives ?? '');
      setCoverImageUrl(course.cover_image_url ?? '');
    } else {
      setTitle('');
      setSlug('');
      setSubtitle('');
      setDescription('');
      setStatus('draft');
      setLevel('');
      setAudience('');
      setDuration('');
      setObjectives('');
      setCoverImageUrl('');
    }

    setError(null);
  }, [isOpen, course]);

  const levelOptions =
    level && !LEVEL_OPTIONS.includes(level) ? [level, ...LEVEL_OPTIONS] : LEVEL_OPTIONS;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!title.trim()) {
      setError('Vui lòng nhập tên khóa học.');
      return;
    }

    const payload = {
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      description: description.trim() || null,
      status,
      is_active: status === 'published',
      level: level.trim() || null,
      audience: audience.trim() || null,
      duration: duration.trim() || null,
      objectives: objectives.trim() || null,
      cover_image_url: coverImageUrl.trim() || null,
    };

    try {
      setError(null);

      const saved =
        isEditing && course
          ? await updateMutation.mutateAsync({
              id: course.id,
              ...payload,
              slug: slug.trim() || course.slug,
            })
          : await createMutation.mutateAsync({
              ...payload,
              slug: slug.trim() || undefined,
              icon: course?.icon ?? 'school',
            });

      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(getApiError(err).message || 'Không thể lưu khóa học. Vui lòng thử lại.');
    }
  };

  return (
    <Sheet
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isPending) {
          onClose();
        }
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="flex w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 sm:max-w-xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <SheetTitle className="text-lg font-semibold tracking-tight text-slate-900">
              {isEditing ? 'Chỉnh sửa khóa học' : 'Tạo khóa học mới'}
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-[13px] text-slate-500">
              {isEditing
                ? 'Cập nhật thông tin tổng quan hiển thị cho học viên.'
                : 'Đặt tên và thông tin cơ bản trước khi thêm phần học, bài học.'}
            </SheetDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Đóng"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700"
              >
                {error}
              </div>
            )}

            <div>
              <FieldLabel htmlFor="course-title">
                Tên khóa học <span className="text-rose-500">*</span>
              </FieldLabel>
              <input
                id="course-title"
                type="text"
                required
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="VD: Kỹ năng thuyết trình chuyên nghiệp"
                className={FIELD_CLASS}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="course-status">Trạng thái</FieldLabel>
                <select
                  id="course-status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value as CourseStatusKey)}
                  className={FIELD_CLASS}
                >
                  {STATUS_OPTIONS.map((key) => (
                    <option key={key} value={key}>
                      {COURSE_STATUS_META[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="course-level">Trình độ</FieldLabel>
                <select
                  id="course-level"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  className={FIELD_CLASS}
                >
                  <option value="">Chưa xác định</option>
                  {levelOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="-mt-3 text-xs text-slate-500">
              Học viên chỉ nhìn thấy khóa học ở trạng thái “Đang phát hành”.
            </p>

            <div>
              <FieldLabel htmlFor="course-subtitle">Mô tả ngắn</FieldLabel>
              <input
                id="course-subtitle"
                type="text"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                placeholder="Một câu tóm tắt giá trị của khóa học"
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <FieldLabel htmlFor="course-description">Giới thiệu chi tiết</FieldLabel>
              <textarea
                id="course-description"
                rows={3}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Mô tả nội dung, lợi ích và đối tượng của khóa học..."
                className={TEXTAREA_CLASS}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="course-audience">Đối tượng học viên</FieldLabel>
                <input
                  id="course-audience"
                  type="text"
                  value={audience}
                  onChange={(event) => setAudience(event.target.value)}
                  placeholder="VD: Sinh viên năm 2"
                  className={FIELD_CLASS}
                />
              </div>

              <div>
                <FieldLabel htmlFor="course-duration">Thời lượng dự kiến</FieldLabel>
                <input
                  id="course-duration"
                  type="text"
                  value={duration}
                  onChange={(event) => setDuration(event.target.value)}
                  placeholder="VD: 6 giờ 30 phút"
                  className={FIELD_CLASS}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="course-objectives">Mục tiêu đào tạo</FieldLabel>
              <textarea
                id="course-objectives"
                rows={3}
                value={objectives}
                onChange={(event) => setObjectives(event.target.value)}
                placeholder="Liệt kê các năng lực học viên đạt được sau khóa học..."
                className={TEXTAREA_CLASS}
              />
            </div>

            <div>
              <FieldLabel htmlFor="course-slug" hint="Để trống để tự tạo từ tên khóa học">
                Đường dẫn (slug)
              </FieldLabel>
              <div className="flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-blue-600/15">
                <span className="flex h-9 shrink-0 items-center border-r border-slate-200 bg-slate-50 px-3 text-xs text-slate-500">
                  /courses/
                </span>
                <input
                  id="course-slug"
                  type="text"
                  value={slug}
                  onChange={(event) => setSlug(event.target.value)}
                  placeholder="ky-nang-thuyet-trinh"
                  className="h-9 w-full bg-transparent px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="course-cover" hint="Tuỳ chọn">
                Ảnh bìa (URL)
              </FieldLabel>
              <input
                id="course-cover"
                type="url"
                value={coverImageUrl}
                onChange={(event) => setCoverImageUrl(event.target.value)}
                placeholder="https://..."
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="h-9 rounded-lg px-3.5 text-[13px] font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2 disabled:opacity-50"
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              {isEditing ? 'Lưu thay đổi' : 'Tạo khóa học'}
            </button>
          </footer>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export const CourseModal = CourseSettingsSheet;
