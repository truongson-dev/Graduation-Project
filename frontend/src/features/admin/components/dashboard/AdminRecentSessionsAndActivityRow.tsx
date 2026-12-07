import { Link } from 'react-router';
import { Activity, ArrowRight, Mic } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DataTableExport } from '@/components/ui/data-table-export';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { AdminDashboardData } from '../../api/adminDashboard';
import { AdminCommunityStatsCard } from './AdminCommunityStatsCard';

interface AdminRecentSessionsAndActivityRowProps {
  data: AdminDashboardData;
}

function sessionStatusBadge(status: string) {
  if (status === 'completed' || status === 'Hoàn thành') {
    return (
      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
        Hoàn thành
      </Badge>
    );
  }
  if (status === 'processing') {
    return (
      <Badge variant="outline" className="border-blue-200 bg-[#f0f5fa] text-[#0055dd]">
        Đang xử lý
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
      {status}
    </Badge>
  );
}

export function AdminRecentSessionsAndActivityRow({
  data,
}: AdminRecentSessionsAndActivityRowProps) {
  const recentActivity = data.activity.slice(-4).reverse();

  return (
    <section
      aria-label="Phiên thuyết trình và cộng đồng"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Left: Recent Presentation Sessions Table */}
      <Card className="rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0 lg:col-span-7">
        <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-semibold text-slate-900">
                Phiên thuyết trình gần đây
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-slate-500">
                Theo dõi kết quả chấm điểm AI mới nhất của học viên
              </CardDescription>
            </div>

            <div className="flex items-center gap-2.5">
              <DataTableExport
                data={data.recent_sessions}
                columns={[
                  { id: 'student_name', header: 'Học viên' },
                  { id: 'title', header: 'Nội dung' },
                  { id: 'overall_score', header: 'Điểm' },
                  {
                    id: 'status',
                    header: 'Trạng thái',
                    format: (val) => (val === 'completed' ? 'Hoàn thành' : String(val)),
                  },
                  { id: 'created_at', header: 'Thời gian' },
                ]}
                title="Phiên thuyết trình gần đây"
                fileName="phien-thuyet-trinh-gan-day"
              />
              <Link
                to="/admin/presentations"
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#dfdfdf] bg-white px-3 text-xs font-semibold text-slate-700 transition hover-fine:hover:bg-slate-50"
              >
                Xem tất cả
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {data.recent_sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-[#dfdfdf] bg-[#f6f6f4] text-slate-500">
                <Mic className="size-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Chưa có phiên thuyết trình nào.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Các bài luyện nói cùng AI của học viên sẽ xuất hiện tại đây.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-100 bg-[#f6f6f4]/70 hover:bg-[#f6f6f4]/70">
                  <TableHead className="pl-5 text-xs font-semibold text-slate-600">
                    Học viên
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-600">Nội dung</TableHead>
                  <TableHead className="text-xs font-semibold text-slate-600">Trạng thái</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-slate-600">
                    Điểm AI
                  </TableHead>
                  <TableHead className="pr-5 text-right text-xs font-semibold text-slate-600">
                    Thời gian
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recent_sessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="py-3 pl-5 font-semibold text-slate-900">
                      {session.student_name}
                    </TableCell>
                    <TableCell className="py-3">
                      <span className="block max-w-[200px] truncate text-sm text-slate-600">
                        {session.title}
                      </span>
                    </TableCell>
                    <TableCell className="py-3">{sessionStatusBadge(session.status)}</TableCell>
                    <TableCell className="py-3 text-right font-semibold text-slate-900 tabular-nums">
                      {session.overall_score}
                    </TableCell>
                    <TableCell className="py-3 pr-5 text-right text-xs text-slate-500 tabular-nums">
                      {session.created_at}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Right: Community Stats & Recent System Activity */}
      <div className="flex flex-col gap-5 lg:col-span-5">
        <AdminCommunityStatsCard community={data.community} />

        <Card className="rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0">
          <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="font-display text-lg font-semibold text-slate-900">
                  Hoạt động gần đây
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-slate-500">
                  Nhật ký hệ thống theo ngày
                </CardDescription>
              </div>
              <Link
                to="/admin/audit-logs"
                className="text-xs font-semibold text-[#0055dd] hover:underline"
              >
                Xem nhật ký
              </Link>
            </div>
          </CardHeader>

          <CardContent className="px-5 py-4 sm:px-6">
            {recentActivity.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Chưa có nhật ký hoạt động.
              </p>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((point) => (
                  <div key={point.date} className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f0f5fa] text-[#0055dd]">
                      <Activity className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed text-slate-700 tabular-nums">
                        <strong className="font-semibold text-slate-900">{point.date}</strong>:{' '}
                        {point.sessions} phiên AI · {point.posts ?? 0} bài viết ·{' '}
                        {point.active_users} người dùng
                      </p>
                      <p className="text-[11px] text-slate-400">Ghi nhận hệ thống</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
