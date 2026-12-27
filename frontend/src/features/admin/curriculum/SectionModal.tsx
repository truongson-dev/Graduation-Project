import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { getApiError } from '@/core/api/client';
import { useCreateSection, useUpdateSection, type AdminSection } from '../api/adminCurriculum';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

export interface SectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: number;
  section?: AdminSection | null;
  onSaved?: () => void;
}

const FIELD_CLASS =
  'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400';

export function SectionSettingsSheet({
  isOpen,
  onClose,
  courseId,
  section,
  onSaved,
}: SectionModalProps) {
  const isEditing = Boolean(section?.id);
  const createMutation = useCreateSection();
  const updateMutation = useUpdateSection();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(section?.title ?? '');
    setSubtitle(section?.subtitle ?? '');
    setError(null);
  }, [isOpen, section]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên phần học.');
      return;
    }

    try {
      setError(null);
      if (isEditing && section) {
        await updateMutation.mutateAsync({
          id: section.id,
          title: title.trim(),
          subtitle: subtitle.trim() || null,
        });
      } else {
        await createMutation.mutateAsync({
          course_id: courseId,
          title: title.trim(),
          subtitle: subtitle.trim() || null,
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(getApiError(err).message || 'Không thể lưu phần học. Vui lòng thử lại.');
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
        className="flex w-full flex-col gap-0 border-l border-slate-200 bg-white p-0 sm:max-w-md"
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <SheetTitle className="text-base font-semibold tracking-tight text-slate-900">
              {isEditing ? 'Chỉnh sửa phần học' : 'Tạo phần học mới'}
            </SheetTitle>
            <SheetDescription className="mt-0.5 text-[13px] text-slate-500">
              {isEditing
                ? 'Cập nhật tên và mô tả ngắn của phần học.'
                : 'Thêm một phần học mới vào cuối chương trình khóa học.'}
            </SheetDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            aria-label="Đóng"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] text-rose-700"
              >
                {error}
              </div>
            )}

            <div>
              <label
                htmlFor="section-title"
                className="mb-1 block text-[13px] font-medium text-slate-700"
              >
                Tên phần học <span className="text-rose-500">*</span>
              </label>
              <input
                id="section-title"
                type="text"
                required
                autoFocus
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="VD: Nhập môn Thuyết trình & Giao tiếp"
                className={FIELD_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="section-subtitle"
                className="mb-1 block text-[13px] font-medium text-slate-700"
              >
                Phụ đề mô tả ngắn
              </label>
              <input
                id="section-subtitle"
                type="text"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                placeholder="VD: Nền tảng xây dựng sự tự tin trước đám đông"
                className={FIELD_CLASS}
              />
            </div>

            <p className="text-xs text-slate-500">
              Thứ tự phần học được điều chỉnh trực tiếp trong khung chương trình khóa học.
            </p>
          </div>

          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3.5">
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
              {isEditing ? 'Lưu thay đổi' : 'Tạo phần học'}
            </button>
          </footer>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export const SectionModal = SectionSettingsSheet;
