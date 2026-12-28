import { useState, type FormEvent } from 'react';
import {
  Archive,
  Edit3,
  Loader2,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  useAdminDebateTopics,
  useCreateAdminDebateTopic,
  useDeleteAdminDebateTopic,
  useUpdateAdminDebateTopic,
  type AdminDebateTopicPayload,
  type AdminDebateTopicsParams,
} from '../api/adminDebate';
import type { AdminDebateTopic } from '@/features/debate/types';
import { DIFFICULTY_LABELS } from '@/features/debate/types';

const CATEGORY_OPTIONS = [
  'education',
  'technology',
  'environment',
  'society',
  'work',
  'health',
  'media',
  'lifestyle',
  'ethics',
  'economy',
];

const DEFAULT_FORM: AdminDebateTopicPayload = {
  title: '',
  description: '',
  language: 'vi',
  category: 'education',
  difficulty: 'medium',
  is_active: true,
};

export function AdminDebateTopicsPage() {
  const [filters, setFilters] = useState<AdminDebateTopicsParams>({
    language: '',
    difficulty: '',
    is_active: '',
    trashed: 'without',
    q: '',
    page: 1,
    per_page: 15,
  });
  const [searchInput, setSearchInput] = useState('');
  const [editingTopic, setEditingTopic] = useState<AdminDebateTopic | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<AdminDebateTopicPayload>(DEFAULT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminDebateTopic | null>(null);

  const listQuery = useAdminDebateTopics(filters);
  const createMutation = useCreateAdminDebateTopic();
  const updateMutation = useUpdateAdminDebateTopic();
  const deleteMutation = useDeleteAdminDebateTopic();

  const topics = listQuery.data?.data ?? [];
  const meta = listQuery.data?.meta;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreate = () => {
    setEditingTopic(null);
    setForm(DEFAULT_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (topic: AdminDebateTopic) => {
    setEditingTopic(topic);
    setForm({
      title: topic.title,
      description: topic.description ?? '',
      language: topic.language,
      category: topic.category ?? '',
      difficulty: topic.difficulty,
      is_active: topic.is_active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const applySearch = (event: FormEvent) => {
    event.preventDefault();
    setFilters((previous) => ({ ...previous, q: searchInput.trim(), page: 1 }));
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);

    const title = form.title.trim();
    if (title.length < 10 || title.length > 300) {
      setFormError('Tiêu đề chủ đề cần từ 10 đến 300 ký tự.');
      return;
    }

    const payload: AdminDebateTopicPayload = {
      title,
      description: form.description?.trim() ? form.description.trim() : null,
      language: form.language,
      category: form.category?.trim() ? form.category.trim() : null,
      difficulty: form.difficulty ?? 'medium',
      is_active: form.is_active ?? true,
    };

    try {
      if (editingTopic) {
        await updateMutation.mutateAsync({ id: editingTopic.id, payload });
        toast.success('Đã cập nhật chủ đề tranh biện.');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Đã tạo chủ đề tranh biện.');
      }
      setModalOpen(false);
      setEditingTopic(null);
    } catch (error) {
      const apiError = getApiError(error, 'Không thể lưu chủ đề tranh biện.');
      setFormError(apiError.fields.title ?? apiError.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success('Đã lưu trữ chủ đề tranh biện.');
      setDeleteTarget(null);
    } catch (error) {
      setDeleteTarget(null);
      toast.error(getApiError(error, 'Không thể lưu trữ chủ đề tranh biện.').message);
    }
  };

  return (
    <AdminShell
      title="Chủ đề phản biện"
      description="Quản lý kho chủ đề tranh biện dùng chung cho học viên."
      action={
        <Button
          type="button"
          onClick={openCreate}
          className="min-h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="size-4" aria-hidden="true" />
          Thêm chủ đề
        </Button>
      }
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <form onSubmit={applySearch} className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm tiêu đề hoặc mô tả..."
              aria-label="Tìm kiếm chủ đề"
              className="min-h-10 rounded-xl pl-9 text-sm"
            />
          </form>
          <select
            aria-label="Lọc ngôn ngữ"
            value={filters.language ?? ''}
            onChange={(event) =>
              setFilters((previous) => ({ ...previous, language: event.target.value, page: 1 }))
            }
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Mọi ngôn ngữ</option>
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
          <select
            aria-label="Lọc độ khó"
            value={filters.difficulty ?? ''}
            onChange={(event) =>
              setFilters((previous) => ({ ...previous, difficulty: event.target.value, page: 1 }))
            }
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Mọi độ khó</option>
            <option value="easy">Dễ</option>
            <option value="medium">Trung bình</option>
            <option value="hard">Khó</option>
          </select>
          <select
            aria-label="Lọc trạng thái"
            value={String(filters.is_active ?? '')}
            onChange={(event) =>
              setFilters((previous) => ({ ...previous, is_active: event.target.value, page: 1 }))
            }
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="1">Đang bật</option>
            <option value="0">Đang tắt</option>
          </select>
          <select
            aria-label="Lọc lưu trữ"
            value={filters.trashed ?? 'without'}
            onChange={(event) =>
              setFilters((previous) => ({
                ...previous,
                trashed: event.target.value as AdminDebateTopicsParams['trashed'],
                page: 1,
              }))
            }
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="without">Chưa lưu trữ</option>
            <option value="with">Gồm đã lưu trữ</option>
            <option value="only">Chỉ đã lưu trữ</option>
          </select>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {listQuery.isLoading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải chủ đề...
          </div>
        ) : listQuery.isError ? (
          <div role="alert" className="p-6 text-sm text-rose-700">
            Không thể tải danh sách chủ đề. Vui lòng thử lại.
          </div>
        ) : topics.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Chưa có chủ đề phù hợp. Hãy thêm chủ đề mới.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Chủ đề</th>
                  <th className="px-3 py-3">Ngôn ngữ</th>
                  <th className="px-3 py-3">Danh mục</th>
                  <th className="px-3 py-3">Độ khó</th>
                  <th className="px-3 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topics.map((topic) => {
                  const archived = topic.deleted_at !== null;
                  return (
                    <tr key={topic.id} className="align-top hover:bg-slate-50/60">
                      <td className="max-w-md px-4 py-3">
                        <p className="font-semibold text-slate-900">{topic.title}</p>
                        {topic.description ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                            {topic.description}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        {topic.language === 'vi' ? 'Tiếng Việt' : 'English'}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">{topic.category ?? '—'}</td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        {DIFFICULTY_LABELS[topic.difficulty] ?? topic.difficulty}
                      </td>
                      <td className="px-3 py-3">
                        {archived ? (
                          <Badge
                            variant="outline"
                            className="rounded-full border-slate-200 bg-slate-100 text-xs text-slate-600"
                          >
                            Đã lưu trữ
                          </Badge>
                        ) : topic.is_active ? (
                          <Badge
                            variant="outline"
                            className="rounded-full border-emerald-200 bg-emerald-50 text-xs text-emerald-700"
                          >
                            Đang bật
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="rounded-full border-amber-200 bg-amber-50 text-xs text-amber-700"
                          >
                            Đang tắt
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1.5">
                          {!archived ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openEdit(topic)}
                                aria-label={`Sửa chủ đề ${topic.title}`}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                <Edit3 className="size-3.5" aria-hidden="true" />
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(topic)}
                                aria-label={`Lưu trữ chủ đề ${topic.title}`}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                              >
                                <Archive className="size-3.5" aria-hidden="true" />
                                Lưu trữ
                              </button>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              Không khả dụng
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {meta && meta.last_page > 1 ? (
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            Trang {meta.current_page}/{meta.last_page} · {meta.total} chủ đề
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() => setFilters((previous) => ({ ...previous, page: Math.max(1, (previous.page ?? 1) - 1) }))}
              className="min-h-8 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => setFilters((previous) => ({ ...previous, page: (previous.page ?? 1) + 1 }))}
              className="min-h-8 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      ) : null}

      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="debate-topic-modal-title"
        >
          <form
            onSubmit={(event) => void handleSave(event)}
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
          >
            <h2
              id="debate-topic-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              {editingTopic ? 'Sửa chủ đề' : 'Thêm chủ đề'}
            </h2>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="debate-topic-title" className="text-sm font-semibold text-slate-700">
                  Tiêu đề
                </label>
                <textarea
                  id="debate-topic-title"
                  value={form.title}
                  onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))}
                  rows={2}
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                />
                <p className="mt-1 text-xs text-slate-500">{form.title.trim().length}/300 ký tự (tối thiểu 10)</p>
              </div>

              <div>
                <label htmlFor="debate-topic-description" className="text-sm font-semibold text-slate-700">
                  Mô tả
                </label>
                <textarea
                  id="debate-topic-description"
                  value={form.description ?? ''}
                  onChange={(event) =>
                    setForm((previous) => ({ ...previous, description: event.target.value }))
                  }
                  rows={3}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="debate-topic-language" className="text-sm font-semibold text-slate-700">
                    Ngôn ngữ
                  </label>
                  <select
                    id="debate-topic-language"
                    value={form.language}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        language: event.target.value as 'vi' | 'en',
                      }))
                    }
                    className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="vi">Tiếng Việt</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="debate-topic-category" className="text-sm font-semibold text-slate-700">
                    Danh mục
                  </label>
                  <input
                    id="debate-topic-category"
                    list="debate-topic-categories"
                    value={form.category ?? ''}
                    onChange={(event) =>
                      setForm((previous) => ({ ...previous, category: event.target.value }))
                    }
                    className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-400"
                  />
                  <datalist id="debate-topic-categories">
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="debate-topic-difficulty" className="text-sm font-semibold text-slate-700">
                    Độ khó
                  </label>
                  <select
                    id="debate-topic-difficulty"
                    value={form.difficulty ?? 'medium'}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        difficulty: event.target.value as 'easy' | 'medium' | 'hard',
                      }))
                    }
                    className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.is_active ?? true}
                      onChange={(event) =>
                        setForm((previous) => ({ ...previous, is_active: event.target.checked }))
                      }
                      className="size-4 accent-brand-600"
                    />
                    Đang bật
                  </label>
                </div>
              </div>

              {formError ? (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {formError}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                disabled={isSaving}
                className="min-h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-2 disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
                {editingTopic ? 'Lưu thay đổi' : 'Tạo chủ đề'}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Lưu trữ chủ đề tranh biện?"
        description={
          deleteTarget
            ? `Chủ đề "${deleteTarget.title}" sẽ bị ẩn khỏi kho của học viên nhưng vẫn giữ liên kết lịch sử.`
            : ''
        }
        confirmLabel="Lưu trữ"
        variant="warning"
        isLoading={deleteMutation.isPending}
      />
    </AdminShell>
  );
}
