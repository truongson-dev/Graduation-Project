import type { ComponentType } from 'react';
import { AdminShell } from '../components/AdminShell';
import { AdminToolbar } from '../components/AdminToolbar';
import { Activity, Bell, MessageSquare, Plus, Settings, ShieldCheck } from 'lucide-react';

interface EmptyManagementPageProps {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  actionLabel: string;
}

function EmptyManagementPage({
  title,
  description,
  icon: Icon,
  actionLabel,
}: EmptyManagementPageProps) {
  return (
    <AdminShell
      title={title}
      description={description}
      action={
        <button
          type="button"
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
        >
          <Plus className="size-4" /> {actionLabel}
        </button>
      }
    >
      <AdminToolbar placeholder={`Tìm kiếm trong ${title.toLowerCase()}...`} />
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-20 text-center shadow-sm">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Icon className="size-7" />
        </span>
        <h3 className="mt-4 font-extrabold text-[#18345c]">Chưa có dữ liệu để hiển thị</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
          Hãy tạo dữ liệu đầu tiên hoặc kết nối API quản trị để bắt đầu quản lý{' '}
          {title.toLowerCase()}.
        </p>
        <button
          type="button"
          className="mt-5 rounded-xl border border-blue-200 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 transition"
        >
          Tìm hiểu quy trình
        </button>
      </div>
    </AdminShell>
  );
}

export { AdminUsersPage } from './AdminUsersPage';
export { AdminCurriculumPage as AdminLearningPathsPage } from './AdminCurriculumPage';
export { AdminLessonsPage } from './AdminLessonsPage';
export { AdminPresentationsPage } from './AdminPresentationsPage';

export const AdminAiResultsPage = () => (
  <EmptyManagementPage
    title="Kết quả AI"
    description="Theo dõi điểm số và xu hướng cải thiện theo từng tiêu chí."
    icon={Activity}
    actionLabel="Tải báo cáo"
  />
);

export const AdminFeedbackPage = () => (
  <EmptyManagementPage
    title="Phản hồi"
    description="Tiếp nhận, phân loại và xử lý phản hồi từ người dùng."
    icon={MessageSquare}
    actionLabel="Tạo phản hồi"
  />
);

export const AdminNotificationsPage = () => (
  <EmptyManagementPage
    title="Thông báo"
    description="Tạo và gửi thông báo đến các nhóm người dùng."
    icon={Bell}
    actionLabel="Tạo thông báo"
  />
);

export const AdminAuditLogsPage = () => (
  <EmptyManagementPage
    title="Nhật ký hoạt động"
    description="Theo dõi các thao tác quản trị và thay đổi dữ liệu quan trọng."
    icon={ShieldCheck}
    actionLabel="Xuất nhật ký"
  />
);

export const AdminSettingsPage = () => (
  <EmptyManagementPage
    title="Cài đặt"
    description="Cấu hình hệ thống, giới hạn tệp và trạng thái dịch vụ AI."
    icon={Settings}
    actionLabel="Lưu cấu hình"
  />
);
