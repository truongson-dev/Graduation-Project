import { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Flag,
  MessageSquare,
  MoreHorizontal,
  RotateCw,
  ShieldAlert,
  Trash2,
  Undo2,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
} from '@/components/ui/data-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import type { ExportColumnDefinition } from '@/core/utils/export';
import {
  useAdminCommunityPosts,
  useAdminCommunityReports,
  useModerateCommunityPostMutation,
  useResolveCommunityReportMutation,
  type AdminCommunityPost,
  type AdminCommunityReport,
  type AdminCommunityReportGroup,
} from '../api/adminCommunity';
import { AdminShell } from '../components/AdminShell';
import { ModerationActionDialog } from '../components/ModerationActionDialog';
import { CommunityPostDetailDrawer } from '../community/CommunityPostDetailDrawer';
import {
  CommunityAuthorBlock,
  PostBadges,
  PostStatusBadge,
  REASON_OPTIONS,
  REPORT_STATUS_OPTIONS,
  ReportStatusBadge,
  formatCommunityDateTime,
  getPostKindLabel,
  getPostStatusConfig,
} from '../community/communityUi';

type PageMode = 'queue' | 'posts';

interface PendingAction {
  type: 'dismiss-report' | 'post';
  reportId?: number;
  postId: number;
  action?: 'hide' | 'remove' | 'restore';
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'danger' | 'warning' | 'primary';
}

interface DrawerTarget {
  post: AdminCommunityPost;
  reports: AdminCommunityReport[];
}

function PostActionsMenu({
  post,
  onViewDetail,
  onAction,
}: {
  post: AdminCommunityPost;
  onViewDetail: () => void;
  onAction: (post: AdminCommunityPost, action: 'hide' | 'remove' | 'restore') => void;
}) {
  const canHide = post.status === 'published';
  const canRemove = post.status === 'published' || post.status === 'archived';
  const canRestore = post.status === 'archived' || post.status === 'removed';
  const hasModerationActions = canHide || canRemove || canRestore;

  return (
    <div className="flex items-center justify-center" onClick={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Tùy chọn cho bài viết của ${post.author?.name ?? 'thành viên'}`}
              className="size-8 cursor-pointer rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent
          align="end"
          className="w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-md"
        >
          <DropdownMenuItem
            onClick={onViewDetail}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs"
          >
            <Eye className="size-3.5 shrink-0 text-blue-600" />
            <span>Xem chi tiết bài viết</span>
          </DropdownMenuItem>
          {hasModerationActions && (
            <DropdownMenuSeparator className="my-1 border-t border-slate-100" />
          )}
          {canHide && (
            <DropdownMenuItem
              onClick={() => onAction(post, 'hide')}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-amber-700 focus:bg-amber-50 focus:text-amber-800"
            >
              <EyeOff className="size-3.5 shrink-0" />
              <span>Ẩn tạm</span>
            </DropdownMenuItem>
          )}
          {canRemove && (
            <DropdownMenuItem
              onClick={() => onAction(post, 'remove')}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-rose-600 focus:bg-rose-50 focus:text-rose-700"
            >
              <Trash2 className="size-3.5 shrink-0" />
              <span>Gỡ bài viết</span>
            </DropdownMenuItem>
          )}
          {canRestore && (
            <DropdownMenuItem
              onClick={() => onAction(post, 'restore')}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-blue-700 focus:bg-blue-50 focus:text-blue-800"
            >
              <Undo2 className="size-3.5 shrink-0" />
              <span>Khôi phục</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function ReportList({
  reports,
  onDismiss,
}: {
  reports: AdminCommunityReport[];
  onDismiss: (report: AdminCommunityReport) => void;
}) {
  return (
    <div className="min-w-[260px] max-w-[400px] space-y-2 py-0.5">
      {reports.map((report) => (
        <div
          key={report.id}
          className="space-y-1.5 rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Badge
                variant="outline"
                className="rounded-full border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700"
              >
                {report.reason_label}
              </Badge>
              <ReportStatusBadge status={report.status} />
            </div>
            {report.status === 'pending' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={(event) => {
                  event.stopPropagation();
                  onDismiss(report);
                }}
                className="h-6 shrink-0 cursor-pointer gap-1 rounded-lg border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
              >
                <CheckCircle2 className="size-3" />
                <span>Bỏ qua</span>
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-700">
              {report.reporter?.name ?? 'Ẩn danh'}
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              · {formatCommunityDateTime(report.created_at)}
            </span>
          </div>
          {report.details && (
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">{report.details}</p>
          )}
          {report.resolution_note && (
            <p className="text-[11px] text-slate-500">Ghi chú xử lý: {report.resolution_note}</p>
          )}
          {report.resolved_by && (
            <p className="text-[11px] text-slate-400">
              Xử lý bởi {report.resolved_by.name}
              {report.resolved_at ? ` · ${formatCommunityDateTime(report.resolved_at)}` : ''}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export function AdminCommunityReportsPage() {
  const [mode, setMode] = useState<PageMode>('queue');
  const [queueStatus, setQueueStatus] = useState('pending');
  const [actionTarget, setActionTarget] = useState<PendingAction | null>(null);
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget | null>(null);

  const resolveReport = useResolveCommunityReportMutation();
  const moderatePost = useModerateCommunityPostMutation();

  const reportsQuery = useAdminCommunityReports({ status: queueStatus, per_page: 100 });
  const postsQuery = useAdminCommunityPosts({ status: 'all', per_page: 100 });

  const isQueue = mode === 'queue';
  const reports = reportsQuery.data?.data ?? [];
  const posts = postsQuery.data?.data ?? [];
  const totalPosts = postsQuery.data?.meta?.total ?? posts.length;

  const isPending = isQueue ? reportsQuery.isPending : postsQuery.isPending;
  const isError = isQueue ? reportsQuery.isError : postsQuery.isError;
  const refetch = isQueue ? reportsQuery.refetch : postsQuery.refetch;
  const isKpiLoading = postsQuery.isPending && reportsQuery.isPending;

  // Compute live KPI statistics matching AdminUsersPage
  const pendingReportsTotal = useMemo(() => {
    const fromPosts = posts.reduce((sum, post) => sum + (post.pending_reports_count ?? 0), 0);
    if (queueStatus === 'pending') {
      const fromQueue = reports.reduce((sum, group) => sum + (group.pending_reports_count ?? 0), 0);
      return Math.max(fromPosts, fromQueue);
    }
    return fromPosts;
  }, [posts, queueStatus, reports]);

  const publishedCount = useMemo(
    () => posts.filter((post) => post.status === 'published').length,
    [posts],
  );

  const moderatedCount = useMemo(
    () => posts.filter((post) => post.status === 'archived' || post.status === 'removed').length,
    [posts],
  );

  const handleOpenDrawer = useCallback(
    (post: AdminCommunityPost, groupReports: AdminCommunityReport[] = []) => {
      setDrawerTarget({ post, reports: groupReports });
    },
    [],
  );

  const liveDrawerGroup = useMemo(
    () =>
      drawerTarget ? reports.find((group) => group.post.id === drawerTarget.post.id) : undefined,
    [drawerTarget, reports],
  );

  const liveDrawerPost = useMemo(() => {
    if (!drawerTarget) return null;
    return (
      posts.find((post) => post.id === drawerTarget.post.id) ??
      liveDrawerGroup?.post ??
      drawerTarget.post
    );
  }, [drawerTarget, liveDrawerGroup, posts]);

  const liveDrawerReports = liveDrawerGroup?.reports ?? drawerTarget?.reports ?? [];

  const switchMode = (nextMode: PageMode) => {
    setMode(nextMode);
  };

  const openPostAction = useCallback(
    (post: AdminCommunityPost, action: 'hide' | 'remove' | 'restore') => {
      const authorName = post.author?.name ?? 'thành viên';
      const preview = post.body?.trim()
        ? `“${post.body.trim().slice(0, 120)}${post.body.trim().length > 120 ? '…' : ''}”`
        : 'bài viết này';

      if (action === 'hide') {
        setActionTarget({
          type: 'post',
          postId: post.id,
          action,
          title: 'Ẩn tạm bài viết',
          description: `Bài viết của ${authorName} sẽ bị ẩn khỏi bảng tin và luồng thảo luận. Các báo cáo đang chờ sẽ được đánh dấu đã xử lý và bạn có thể khôi phục lại sau.`,
          confirmLabel: 'Ẩn bài viết',
          variant: 'warning',
        });
        return;
      }

      if (action === 'remove') {
        setActionTarget({
          type: 'post',
          postId: post.id,
          action,
          title: 'Gỡ bài viết khỏi cộng đồng',
          description: `Bài viết ${preview} của ${authorName} sẽ bị gỡ khỏi bảng tin và luồng thảo luận. Các báo cáo đang chờ sẽ được đánh dấu đã xử lý.`,
          confirmLabel: 'Gỡ bài viết',
          variant: 'danger',
        });
        return;
      }

      setActionTarget({
        type: 'post',
        postId: post.id,
        action,
        title: 'Khôi phục bài viết',
        description: `Bài viết của ${authorName} sẽ hiển thị lại công khai trong cộng đồng. Bộ đếm chủ đề sẽ được cập nhật tương ứng.`,
        confirmLabel: 'Khôi phục',
        variant: 'primary',
      });
    },
    [],
  );

  const openDismissReport = useCallback((report: AdminCommunityReport) => {
    setActionTarget({
      type: 'dismiss-report',
      reportId: report.id,
      postId: report.post?.id ?? 0,
      title: 'Bỏ qua báo cáo',
      description: `Báo cáo “${report.reason_label}” của ${report.reporter?.name ?? 'thành viên'} sẽ được đóng mà không thay đổi bài viết.`,
      confirmLabel: 'Bỏ qua báo cáo',
      variant: 'primary',
    });
  }, []);

  const handleConfirmAction = (note: string) => {
    if (!actionTarget) return;

    const onError = (error: unknown) => {
      toast.error(getApiError(error, 'Không thể thực hiện thao tác. Vui lòng thử lại.').message);
    };

    if (actionTarget.type === 'dismiss-report' && actionTarget.reportId !== undefined) {
      resolveReport.mutate(
        { reportId: actionTarget.reportId, decision: 'dismiss', note },
        {
          onSuccess: (response) => {
            toast.success(response.message ?? 'Đã bỏ qua báo cáo.');
            setActionTarget(null);
          },
          onError,
        },
      );
      return;
    }

    if (actionTarget.action) {
      moderatePost.mutate(
        { postId: actionTarget.postId, action: actionTarget.action, note },
        {
          onSuccess: (response) => {
            toast.success(response.message ?? 'Đã cập nhật bài viết.');
            setActionTarget(null);
          },
          onError,
        },
      );
    }
  };

  const reportsColumns = useMemo(() => {
    const columnHelper = createDataTableColumnHelper<AdminCommunityReportGroup>();

    return columnHelper.columns([
      columnHelper.accessor(
        (group) =>
          [
            group.post.body,
            group.post.author?.name,
            group.post.author?.username,
            group.post.topic_tag?.name,
            ...group.reports.flatMap((report) => [
              report.reason_label,
              report.reason,
              report.details,
              report.reporter?.name,
            ]),
          ]
            .filter(Boolean)
            .join(' '),
        {
          id: 'post',
          header: ({ column }) => (
            <DataTableColumnHeader
              column={column}
              title="BÀI VIẾT / BÌNH LUẬN"
              icon={MessageSquare}
            />
          ),
          filterFn: (row, _columnId, filterValue) => {
            const query = String(filterValue ?? '')
              .toLowerCase()
              .trim();
            if (!query) return true;
            const post = row.original.post;
            const haystack = [
              post.body,
              post.author?.name,
              post.author?.username,
              post.topic_tag?.name,
              ...row.original.reports.flatMap((report) => [
                report.reason_label,
                report.reason,
                report.details,
                report.reporter?.name,
              ]),
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return haystack.includes(query);
          },
          cell: ({ row }) => {
            const post = row.original.post;
            return (
              <div className="flex min-w-[260px] max-w-[380px] flex-col gap-1.5 py-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CommunityAuthorBlock author={post.author} compact />
                  <PostBadges post={post} />
                </div>
                <p className="line-clamp-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                  {post.body?.trim() || '(Không có nội dung văn bản)'}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {formatCommunityDateTime(post.created_at)} · {post.likes_count} thích ·{' '}
                  {post.replies_count} trả lời · {post.reposts_count} đăng lại
                </p>
              </div>
            );
          },
          meta: { title: 'Bài viết' },
        },
      ),

      columnHelper.accessor(
        (group) => group.reports.map((report) => report.reason_label).join(', '),
        {
          id: 'reports',
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="BÁO CÁO" icon={Flag} />
          ),
          filterFn: (row, _columnId, filterValues: string[]) => {
            if (!filterValues || filterValues.length === 0) return true;
            return row.original.reports.some((report) => filterValues.includes(report.reason));
          },
          cell: ({ row }) => (
            <ReportList reports={row.original.reports} onDismiss={openDismissReport} />
          ),
          meta: { title: 'Báo cáo' },
        },
      ),

      columnHelper.accessor((group) => group.post.status, {
        id: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="TRẠNG THÁI"
            icon={CheckCircle2}
            className="justify-center"
          />
        ),
        filterFn: (row, _columnId, filterValues: string[]) => {
          if (!filterValues || filterValues.length === 0) return true;
          return filterValues.includes(row.original.post.status);
        },
        cell: ({ row }) => (
          <div className="flex flex-col items-center gap-1.5 text-center">
            <PostStatusBadge status={row.original.post.status} />
            <Badge
              variant="outline"
              className="rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums"
            >
              {row.original.pending_reports_count} báo cáo chờ
            </Badge>
          </div>
        ),
        meta: { title: 'Trạng thái' },
      }),

      columnHelper.accessor((group) => group.latest_reported_at ?? '', {
        id: 'latest_reported_at',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="BÁO CÁO GẦN NHẤT"
            icon={Calendar}
            className="justify-center"
          />
        ),
        cell: ({ getValue }) => (
          <div className="text-center text-xs font-medium text-slate-600 tabular-nums">
            {formatCommunityDateTime(getValue() as string | null)}
          </div>
        ),
        meta: { title: 'Báo cáo gần nhất' },
      }),

      columnHelper.display({
        id: 'actions',
        header: () => (
          <div className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
            THAO TÁC
          </div>
        ),
        cell: ({ row }) => (
          <PostActionsMenu
            post={row.original.post}
            onViewDetail={() => handleOpenDrawer(row.original.post, row.original.reports)}
            onAction={openPostAction}
          />
        ),
        enableHiding: false,
      }),
    ]);
  }, [handleOpenDrawer, openDismissReport, openPostAction]);

  const postsColumns = useMemo(() => {
    const columnHelper = createDataTableColumnHelper<AdminCommunityPost>();

    return columnHelper.columns([
      columnHelper.accessor(
        (post) =>
          [
            post.body,
            post.author?.name,
            post.author?.username,
            post.topic_tag?.name,
            getPostKindLabel(post),
            post.status,
          ]
            .filter(Boolean)
            .join(' '),
        {
          id: 'post',
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="BÀI VIẾT" icon={MessageSquare} />
          ),
          filterFn: (row, _columnId, filterValue) => {
            const query = String(filterValue ?? '')
              .toLowerCase()
              .trim();
            if (!query) return true;
            const post = row.original;
            const haystack = [
              post.body,
              post.author?.name,
              post.author?.username,
              post.topic_tag?.name,
              getPostKindLabel(post),
              post.status,
            ]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return haystack.includes(query);
          },
          cell: ({ row }) => {
            const post = row.original;
            return (
              <div className="flex min-w-[260px] max-w-[400px] flex-col gap-1.5 py-1">
                <p className="line-clamp-2 whitespace-pre-wrap text-xs font-medium leading-relaxed text-slate-800 transition-colors group-hover:text-blue-700">
                  {post.body?.trim() || '(Không có nội dung văn bản)'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <PostBadges post={post} />
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {post.likes_count} thích · {post.replies_count} trả lời · {post.reposts_count}{' '}
                    đăng lại
                  </span>
                </div>
              </div>
            );
          },
          meta: { title: 'Bài viết' },
        },
      ),

      columnHelper.accessor((post) => post.author?.name ?? '', {
        id: 'author',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="TÁC GIẢ" icon={User} />
        ),
        cell: ({ row }) => <CommunityAuthorBlock author={row.original.author} />,
        meta: { title: 'Tác giả' },
      }),

      columnHelper.accessor('status', {
        id: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="TRẠNG THÁI"
            icon={CheckCircle2}
            className="justify-center"
          />
        ),
        filterFn: (row, _columnId, filterValues: string[]) => {
          if (!filterValues || filterValues.length === 0) return true;
          return filterValues.includes(row.original.status);
        },
        cell: ({ row }) => (
          <div className="flex items-center justify-center text-center">
            <PostStatusBadge status={row.original.status} />
          </div>
        ),
        meta: { title: 'Trạng thái' },
      }),

      columnHelper.accessor('pending_reports_count', {
        id: 'pending_reports_count',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="BÁO CÁO CHỜ"
            icon={Flag}
            className="justify-center"
          />
        ),
        cell: ({ getValue }) => {
          const count = Number(getValue() ?? 0);
          return (
            <div className="flex items-center justify-center">
              {count > 0 ? (
                <Badge
                  variant="outline"
                  className="rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums"
                >
                  {count}
                </Badge>
              ) : (
                <span className="text-xs font-medium text-slate-400 tabular-nums">0</span>
              )}
            </div>
          );
        },
        meta: { title: 'Báo cáo chờ' },
      }),

      columnHelper.accessor('created_at', {
        id: 'created_at',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="NGÀY TẠO"
            icon={Calendar}
            className="justify-center"
          />
        ),
        cell: ({ getValue }) => (
          <div className="text-center text-xs font-medium text-slate-600 tabular-nums">
            {formatCommunityDateTime(getValue() as string | null)}
          </div>
        ),
        meta: { title: 'Ngày tạo' },
      }),

      columnHelper.display({
        id: 'actions',
        header: () => (
          <div className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
            THAO TÁC
          </div>
        ),
        cell: ({ row }) => (
          <PostActionsMenu
            post={row.original}
            onViewDetail={() => handleOpenDrawer(row.original)}
            onAction={openPostAction}
          />
        ),
        enableHiding: false,
      }),
    ]);
  }, [handleOpenDrawer, openPostAction]);

  const reportFacetedFilters = useMemo(
    () => [
      {
        columnId: 'reports',
        title: 'Lý do báo cáo',
        options: REASON_OPTIONS,
      },
      {
        columnId: 'status',
        title: 'Trạng thái bài viết',
        options: [
          { label: 'Đang xuất bản', value: 'published', icon: CheckCircle2 },
          { label: 'Đã ẩn tạm', value: 'archived', icon: EyeOff },
          { label: 'Đã gỡ', value: 'removed', icon: ShieldAlert },
        ],
      },
    ],
    [],
  );

  const postFacetedFilters = useMemo(
    () => [
      {
        columnId: 'status',
        title: 'Trạng thái',
        options: [
          { label: 'Đang xuất bản', value: 'published', icon: CheckCircle2 },
          { label: 'Đã ẩn tạm', value: 'archived', icon: EyeOff },
          { label: 'Đã gỡ', value: 'removed', icon: ShieldAlert },
        ],
      },
    ],
    [],
  );

  const reportExportColumns = useMemo<ExportColumnDefinition<AdminCommunityReportGroup>[]>(
    () => [
      {
        id: 'author',
        header: 'Tác giả',
        accessor: (group) => group.post.author?.name ?? 'Thành viên SoftSkill',
      },
      {
        id: 'body',
        header: 'Nội dung bài viết',
        accessor: (group) => group.post.body ?? '',
      },
      {
        id: 'post_status',
        header: 'Trạng thái bài viết',
        accessor: (group) => getPostStatusConfig(group.post.status).label,
      },
      {
        id: 'pending_reports',
        header: 'Báo cáo chờ',
        accessor: (group) => group.pending_reports_count,
      },
      {
        id: 'reasons',
        header: 'Lý do báo cáo',
        accessor: (group) => group.reports.map((report) => report.reason_label).join(', '),
      },
      {
        id: 'details',
        header: 'Chi tiết báo cáo',
        accessor: (group) =>
          group.reports
            .map((report) => [report.reporter?.name, report.details].filter(Boolean).join(': '))
            .join(' | '),
      },
      {
        id: 'latest_reported_at',
        header: 'Báo cáo gần nhất',
        accessor: (group) => formatCommunityDateTime(group.latest_reported_at),
      },
    ],
    [],
  );

  const postExportColumns = useMemo<ExportColumnDefinition<AdminCommunityPost>[]>(
    () => [
      {
        id: 'body',
        header: 'Nội dung bài viết',
        accessor: (post) => post.body ?? '',
      },
      {
        id: 'author',
        header: 'Tác giả',
        accessor: (post) => post.author?.name ?? 'Thành viên SoftSkill',
      },
      {
        id: 'status',
        header: 'Trạng thái',
        accessor: (post) => getPostStatusConfig(post.status).label,
      },
      {
        id: 'pending_reports',
        header: 'Báo cáo chờ',
        accessor: (post) => post.pending_reports_count,
      },
      {
        id: 'created_at',
        header: 'Ngày tạo',
        accessor: (post) => formatCommunityDateTime(post.created_at),
      },
    ],
    [],
  );

  const tableHeader = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/60 bg-blue-50 text-blue-600 shadow-2xs">
          {isQueue ? <Flag className="size-5" /> : <FileText className="size-5" />}
        </div>
        <div>
          <h2 className="text-base font-bold text-[#0b1f52]">
            {isQueue ? 'Danh sách báo cáo' : 'Danh sách bài viết'}
          </h2>
          <p className="text-xs text-slate-500">
            {isQueue
              ? 'Mỗi dòng gom toàn bộ báo cáo của một bài viết hoặc bình luận.'
              : 'Theo dõi nội dung, ẩn tạm, gỡ hoặc khôi phục bài viết trong cộng đồng.'}
          </p>
        </div>
      </div>

      {/* Saved-view mode tabs */}
      <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-slate-200/70 bg-slate-100/80 p-1">
        <button
          type="button"
          onClick={() => switchMode('queue')}
          aria-pressed={isQueue}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            isQueue ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Flag className="size-3.5" />
          <span>Hàng chờ báo cáo</span>
          {pendingReportsTotal > 0 && (
            <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 tabular-nums">
              {pendingReportsTotal}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => switchMode('posts')}
          aria-pressed={!isQueue}
          className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            !isQueue ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="size-3.5" />
          <span>Quản lý bài viết</span>
        </button>
      </div>
    </div>
  );

  const actionLoading = resolveReport.isPending || moderatePost.isPending;

  return (
    <AdminShell
      title="Quản lý cộng đồng"
      description="Kiểm duyệt báo cáo vi phạm, theo dõi thảo luận và quản lý bài viết trong cộng đồng."
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="cursor-pointer gap-2 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCw className="size-3.5" />
          <span>Làm mới</span>
        </Button>
      }
    >
      <div className="space-y-6">
        {isError && (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0 text-rose-600" />
              <span>
                {isQueue
                  ? 'Không thể tải hàng chờ báo cáo. Vui lòng thử lại.'
                  : 'Không thể tải danh sách bài viết. Vui lòng thử lại.'}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="h-7 cursor-pointer rounded-lg border-rose-300 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              Thử lại
            </Button>
          </div>
        )}

        {/* 1. KPI Statistics Cards placed above the table (matching AdminUsersPage) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Tổng bài viết */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-blue-200/60 bg-blue-50 text-blue-600 shadow-2xs">
                <MessageSquare className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600"
              >
                Toàn cộng đồng
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {isKpiLoading ? '—' : totalPosts.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Tổng bài viết</p>
            </div>
          </div>

          {/* Card 2: Báo cáo chờ xử lý */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-amber-200/60 bg-amber-50 text-amber-600 shadow-2xs">
                <Flag className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className={
                  pendingReportsTotal > 0
                    ? 'border border-amber-200/60 bg-amber-50 text-[10px] font-bold text-amber-700'
                    : 'border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600'
                }
              >
                {pendingReportsTotal > 0 ? 'Cần kiểm duyệt' : 'Đã xử lý'}
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {isKpiLoading ? '—' : pendingReportsTotal.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Báo cáo chờ xử lý</p>
            </div>
          </div>

          {/* Card 3: Bài viết đang hiển thị */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 text-emerald-600 shadow-2xs">
                <CheckCircle2 className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="border border-emerald-200/60 bg-emerald-50 text-[10px] font-bold text-emerald-700"
              >
                Công khai
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {isKpiLoading ? '—' : publishedCount.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Bài viết đang hiển thị</p>
            </div>
          </div>

          {/* Card 4: Đã ẩn / Đã gỡ */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-rose-200/60 bg-rose-50 text-rose-600 shadow-2xs">
                <EyeOff className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className={
                  moderatedCount > 0
                    ? 'border border-rose-200/60 bg-rose-50 text-[10px] font-bold text-rose-700'
                    : 'border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600'
                }
              >
                {moderatedCount > 0 ? 'Đã kiểm duyệt' : 'Bình thường'}
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {isKpiLoading ? '—' : moderatedCount.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Bài viết đã ẩn / gỡ</p>
            </div>
          </div>
        </div>

        {/* 2. Enterprise CRM DataTable matching AdminUsersPage */}
        {isQueue ? (
          <DataTable
            header={tableHeader}
            columns={reportsColumns}
            data={reports}
            searchKey="post"
            searchPlaceholder="Tìm theo nội dung, tác giả hoặc người báo cáo..."
            facetedFilters={reportFacetedFilters}
            toolbarHeader={
              <div
                role="group"
                aria-label="Lọc trạng thái báo cáo"
                className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50/70 p-0.5"
              >
                {REPORT_STATUS_OPTIONS.map((option) => {
                  const active = queueStatus === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setQueueStatus(option.value)}
                      aria-pressed={active}
                      className={`h-7 cursor-pointer rounded-md px-2.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-white text-blue-700 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            }
            enableRowSelection={false}
            enableColumnVisibility={true}
            enablePagination={true}
            enableExport={true}
            exportTitle="Danh sách báo cáo cộng đồng"
            exportFileName="danh-sach-bao-cao-cong-dong"
            exportColumns={reportExportColumns}
            pageSize={5}
            pageSizeOptions={[5, 10, 20, 50]}
            isLoading={isPending}
            onRowClick={(group) => handleOpenDrawer(group.post, group.reports)}
            renderCard={(group) => {
              const post = group.post;
              return (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <CommunityAuthorBlock author={post.author} />
                    <PostActionsMenu
                      post={post}
                      onViewDetail={() => handleOpenDrawer(post, group.reports)}
                      onAction={openPostAction}
                    />
                  </div>
                  <p className="line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                    {post.body?.trim() || '(Không có nội dung văn bản)'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PostStatusBadge status={post.status} />
                    <Badge
                      variant="outline"
                      className="rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums"
                    >
                      {group.pending_reports_count} báo cáo chờ
                    </Badge>
                    <PostBadges post={post} />
                  </div>
                  <ReportList reports={group.reports} onDismiss={openDismissReport} />
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                    <div className="flex items-center gap-1.5 tabular-nums">
                      <Calendar className="size-3.5 text-slate-400" />
                      <span>{formatCommunityDateTime(post.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-semibold text-blue-600">
                      <span>Chi tiết</span>
                      <ChevronRight className="size-3.5" />
                    </div>
                  </div>
                </div>
              );
            }}
            emptyState={
              <div className="px-4 py-12 text-center">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-slate-200/60 bg-slate-100 text-slate-500">
                  <MessageSquare className="size-6 text-slate-400" />
                </div>
                <p className="text-sm font-semibold text-slate-800">Không có báo cáo nào</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                  Thử điều chỉnh bộ lọc hoặc kiểm tra lại sau.
                </p>
              </div>
            }
          />
        ) : (
          <DataTable
            header={tableHeader}
            columns={postsColumns}
            data={posts}
            searchKey="post"
            searchPlaceholder="Tìm theo nội dung, tác giả hoặc chủ đề..."
            facetedFilters={postFacetedFilters}
            enableRowSelection={false}
            enableColumnVisibility={true}
            enablePagination={true}
            enableExport={true}
            exportTitle="Danh sách bài viết cộng đồng"
            exportFileName="danh-sach-bai-viet-cong-dong"
            exportColumns={postExportColumns}
            pageSize={5}
            pageSizeOptions={[5, 10, 20, 50]}
            isLoading={isPending}
            onRowClick={(post) => handleOpenDrawer(post)}
            renderCard={(post) => (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <CommunityAuthorBlock author={post.author} />
                  <PostActionsMenu
                    post={post}
                    onViewDetail={() => handleOpenDrawer(post)}
                    onAction={openPostAction}
                  />
                </div>
                <p className="line-clamp-3 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                  {post.body?.trim() || '(Không có nội dung văn bản)'}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <PostStatusBadge status={post.status} />
                  <PostBadges post={post} />
                  {post.pending_reports_count > 0 && (
                    <Badge
                      variant="outline"
                      className="rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums"
                    >
                      {post.pending_reports_count} báo cáo chờ
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <Calendar className="size-3.5 text-slate-400" />
                    <span>{formatCommunityDateTime(post.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-semibold text-blue-600">
                    <span>Chi tiết</span>
                    <ChevronRight className="size-3.5" />
                  </div>
                </div>
              </div>
            )}
            emptyState={
              <div className="px-4 py-12 text-center">
                <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-slate-200/60 bg-slate-100 text-slate-500">
                  <ShieldAlert className="size-6 text-slate-400" />
                </div>
                <p className="text-sm font-semibold text-slate-800">Không tìm thấy bài viết nào</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                  Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.
                </p>
              </div>
            }
          />
        )}
      </div>

      {/* Right-side Detail Drawer */}
      <CommunityPostDetailDrawer
        isOpen={drawerTarget !== null}
        post={liveDrawerPost}
        reports={liveDrawerReports}
        onClose={() => setDrawerTarget(null)}
        onPostAction={openPostAction}
        onDismissReport={openDismissReport}
      />

      {/* Moderation Confirmation Dialog */}
      <ModerationActionDialog
        open={actionTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setActionTarget(null);
          }
        }}
        title={actionTarget?.title ?? ''}
        description={actionTarget?.description ?? ''}
        confirmLabel={actionTarget?.confirmLabel ?? 'Xác nhận'}
        variant={actionTarget?.variant ?? 'danger'}
        isLoading={actionLoading}
        onConfirm={handleConfirmAction}
      />
    </AdminShell>
  );
}
