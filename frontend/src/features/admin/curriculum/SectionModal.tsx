import { useEffect, useState } from 'react';
import { getApiError } from '@/core/api/client';
import { useCreateSection, useUpdateSection, type AdminSection } from '../api/adminCurriculum';
import { X, Loader2 } from 'lucide-react';

export interface SectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  learningPathId: number;
  section?: AdminSection | null;
  onSaved?: () => void;
}

export function SectionModal({
  isOpen,
  onClose,
  learningPathId,
  section,
  onSaved,
}: SectionModalProps) {
  const isEditing = Boolean(section?.id);
  const createMutation = useCreateSection();
  const updateMutation = useUpdateSection();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState('school');
  const [sortOrder, setSortOrder] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (section) {
        setTitle(section.title || '');
        setSubtitle(section.subtitle || '');
        setIcon(section.icon || 'school');
        setSortOrder(section.sort_order ?? 1);
      } else {
        setTitle('');
        setSubtitle('');
        setIcon('school');
        setSortOrder(1);
      }
      setError(null);
    }
  }, [isOpen, section]);

  if (!isOpen) return null;

  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          icon: icon.trim() || 'school',
          sort_order: Number(sortOrder) || 1,
        });
      } else {
        await createMutation.mutateAsync({
          learning_path_id: learningPathId,
          title: title.trim(),
          subtitle: subtitle.trim() || null,
          icon: icon.trim() || 'school',
          sort_order: Number(sortOrder) || 1,
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(getApiError(err).message || 'Có lỗi xảy ra khi lưu phần học.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="relative w-full max-w-lg overflow-hidden bg-white rounded-2xl shadow-xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-extrabold text-[#19345d]">
              {isEditing ? 'Chỉnh sửa phần học' : 'Tạo phần học mới'}
            </h3>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Cập nhật thông tin tiêu đề và icon phần học.'
                : 'Thêm chương hoặc phần học vào lộ trình hiện tại.'}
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="section-title" className="block text-xs font-bold text-slate-700 mb-1">
              Tên phần học <span className="text-rose-500">*</span>
            </label>
            <input
              id="section-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Nhập môn Thuyết trình & Giao tiếp"
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
            />
          </div>

          <div>
            <label
              htmlFor="section-subtitle"
              className="block text-xs font-bold text-slate-700 mb-1"
            >
              Phụ đề mô tả ngắn
            </label>
            <input
              id="section-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="VD: Nền tảng xây dựng sự tự tin trước đám đông"
              className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="section-icon" className="block text-xs font-bold text-slate-700 mb-1">
                Tên Icon (Material/Lucide)
              </label>
              <input
                id="section-icon"
                type="text"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                placeholder="school, book, speech..."
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
              />
            </div>

            <div>
              <label
                htmlFor="section-sort-order"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Thứ tự sắp xếp
              </label>
              <input
                id="section-sort-order"
                type="number"
                min="1"
                value={sortOrder}
                onChange={(e) => setSortOrder(parseInt(e.target.value, 10) || 1)}
                className="w-full h-10 px-3 text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 transition"
              />
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-[#0cb5b2] hover:bg-[#0aa39f] rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEditing ? 'Lưu cập nhật' : 'Tạo phần học'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
