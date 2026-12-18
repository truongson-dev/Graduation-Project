import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminCommunityPost, AdminCommunityReportGroup } from '../api/adminCommunity';

const resolveMutate = vi.fn();
const moderateMutate = vi.fn();

vi.mock('../api/adminCommunity', () => ({
  useAdminCommunityReports: vi.fn(),
  useAdminCommunityPosts: vi.fn(),
  useAdminCommunityPostContext: vi.fn(),
  useResolveCommunityReportMutation: () => ({
    mutate: resolveMutate,
    isPending: false,
  }),
  useModerateCommunityPostMutation: () => ({
    mutate: moderateMutate,
    isPending: false,
  }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import {
  useAdminCommunityPostContext,
  useAdminCommunityPosts,
  useAdminCommunityReports,
} from '../api/adminCommunity';
import { AdminCommunityReportsPage } from './AdminCommunityReportsPage';

const queueGroup: AdminCommunityReportGroup = {
  post: {
    id: 101,
    root_id: null,
    parent_id: null,
    depth: 0,
    body: 'Nội dung quảng cáo lặp lại trong cộng đồng.',
    status: 'published',
    is_hidden_by_author: false,
    likes_count: 2,
    replies_count: 1,
    reposts_count: 0,
    pending_reports_count: 2,
    created_at: '2026-12-14T08:00:00Z',
    author: {
      id: 7,
      name: 'Nguyễn Văn Báo',
      username: 'vanbao',
    },
    topic_tag: {
      id: 1,
      slug: 'giao-tiep',
      name: 'Giao tiếp',
    },
  },
  pending_reports_count: 2,
  latest_reported_at: '2026-12-15T08:00:00Z',
  reports: [
    {
      id: 501,
      reason: 'spam',
      reason_label: 'Spam / quảng cáo',
      details: 'Bài viết lặp lại nhiều lần.',
      status: 'pending',
      created_at: '2026-12-15T08:00:00Z',
      resolved_at: null,
      resolution_note: null,
      reporter: { id: 8, name: 'Trần Thị Báo' },
      resolved_by: null,
      post: null,
    },
  ],
};

const moderatedPost: AdminCommunityPost = {
  id: 202,
  root_id: null,
  parent_id: null,
  depth: 0,
  body: 'Bài viết đã bị ẩn tạm để rà soát.',
  status: 'archived',
  is_hidden_by_author: false,
  likes_count: 5,
  replies_count: 2,
  reposts_count: 1,
  pending_reports_count: 0,
  created_at: '2026-12-13T08:00:00Z',
  author: {
    id: 9,
    name: 'Lê Minh Châu',
    username: 'minhchau',
  },
  topic_tag: null,
};

const publishedPost: AdminCommunityPost = {
  id: 303,
  root_id: null,
  parent_id: null,
  depth: 0,
  body: 'Bài viết đang xuất bản trong cộng đồng.',
  status: 'published',
  is_hidden_by_author: false,
  likes_count: 8,
  replies_count: 3,
  reposts_count: 1,
  pending_reports_count: 0,
  created_at: '2026-12-14T09:00:00Z',
  author: {
    id: 10,
    name: 'Phạm Gia Hân',
    username: 'giahan',
  },
  topic_tag: null,
};

const repostPost: AdminCommunityPost = {
  id: 404,
  root_id: null,
  parent_id: null,
  repost_of_id: 303,
  depth: 0,
  body: null,
  status: 'published',
  is_hidden_by_author: false,
  likes_count: 0,
  replies_count: 0,
  reposts_count: 0,
  pending_reports_count: 0,
  created_at: '2026-12-15T09:00:00Z',
  author: {
    id: 11,
    name: 'Đỗ Hoàng',
    username: 'hoangdo',
  },
  topic_tag: null,
};

const replyPost: AdminCommunityPost = {
  id: 505,
  root_id: 303,
  parent_id: 303,
  depth: 1,
  body: 'Bình luận cần xem trong ngữ cảnh bài viết.',
  status: 'published',
  is_hidden_by_author: false,
  likes_count: 2,
  replies_count: 1,
  reposts_count: 0,
  pending_reports_count: 0,
  created_at: '2026-12-15T10:00:00Z',
  author: {
    id: 12,
    name: 'Nguyễn Bình Luận',
    username: 'binhluan',
  },
  topic_tag: null,
};

const childReply: AdminCommunityPost = {
  id: 506,
  root_id: 303,
  parent_id: 505,
  depth: 2,
  body: 'Phản hồi nằm dưới bình luận đang xem.',
  status: 'published',
  is_hidden_by_author: false,
  likes_count: 1,
  replies_count: 0,
  reposts_count: 0,
  pending_reports_count: 0,
  created_at: '2026-12-15T11:00:00Z',
  author: {
    id: 10,
    name: 'Phạm Gia Hân',
    username: 'giahan',
  },
  topic_tag: null,
};

beforeEach(() => {
  resolveMutate.mockClear();
  moderateMutate.mockClear();
  vi.mocked(useAdminCommunityPostContext).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useAdminCommunityReports).mockReturnValue({
    data: {
      data: [queueGroup],
      meta: { current_page: 1, last_page: 1, total: 1, per_page: 15 },
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  vi.mocked(useAdminCommunityPosts).mockReturnValue({
    data: {
      data: [moderatedPost],
      meta: { current_page: 1, last_page: 1, total: 1, per_page: 15 },
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as any);
});

afterEach(() => {
  cleanup();
});

function renderPage() {
  render(
    <MemoryRouter>
      <AdminCommunityReportsPage />
    </MemoryRouter>,
  );
}

describe('AdminCommunityReportsPage', () => {
  it('renders top KPI stat cards with community metrics matching users page', () => {
    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost, moderatedPost],
        meta: { current_page: 1, last_page: 1, total: 2, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();

    expect(screen.getByText('Tổng bài viết')).toBeTruthy();
    expect(screen.getByText('Báo cáo chờ xử lý')).toBeTruthy();
    expect(screen.getByText('Bài viết đang hiển thị')).toBeTruthy();
    expect(screen.getByText('Bài viết đã ẩn / gỡ')).toBeTruthy();
  });

  it('renders grouped reports and dismisses a pending report with a note dialog', () => {
    renderPage();

    expect(screen.getByText('Nội dung quảng cáo lặp lại trong cộng đồng.')).toBeTruthy();
    expect(screen.getByText('Nguyễn Văn Báo')).toBeTruthy();
    expect(screen.getByText('2 báo cáo chờ')).toBeTruthy();
    expect(screen.getAllByText('Spam / quảng cáo').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Trần Thị Báo')).toBeTruthy();
    expect(screen.getByText('Bài viết lặp lại nhiều lần.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Bỏ qua$/i }));

    expect(screen.getByRole('heading', { name: 'Bỏ qua báo cáo' })).toBeTruthy();
    const confirmButton = screen.getByRole('button', { name: /Bỏ qua báo cáo/i });
    fireEvent.click(confirmButton);

    expect(resolveMutate).toHaveBeenCalledTimes(1);
    expect(resolveMutate.mock.calls[0][0]).toEqual({
      reportId: 501,
      decision: 'dismiss',
      note: '',
    });
  });

  it('opens CommunityPostDetailDrawer from action menu and supports moderation', () => {
    renderPage();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tùy chọn cho bài viết của Nguyễn Văn Báo/i,
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Xem chi tiết bài viết/i }));

    expect(screen.getByRole('heading', { name: 'Chi tiết bài viết' })).toBeTruthy();
    expect(screen.getByText('#101')).toBeTruthy();
    expect(screen.getByText('Danh sách báo cáo (1)')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Ẩn tạm$/i }));
    expect(screen.getByRole('heading', { name: 'Ẩn tạm bài viết' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Ẩn bài viết/i }));

    expect(moderateMutate).toHaveBeenCalledTimes(1);
    expect(moderateMutate.mock.calls[0][0]).toEqual({
      postId: 101,
      action: 'hide',
      note: '',
    });
  });

  it('switches report queue status filter using segmented pills', () => {
    renderPage();

    const resolvedPill = screen.getByRole('button', { name: 'Đã xử lý' });
    fireEvent.click(resolvedPill);

    expect(vi.mocked(useAdminCommunityReports)).toHaveBeenLastCalledWith({
      status: 'resolved',
      per_page: 100,
    });
  });

  it('renders moderated posts and restores a hidden post with a note', () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));

    expect(screen.getByText('Bài viết đã bị ẩn tạm để rà soát.')).toBeTruthy();
    expect(screen.getByText('Lê Minh Châu')).toBeTruthy();
    expect(screen.getAllByText('Đã ẩn tạm').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tùy chọn cho bài viết của Lê Minh Châu/i,
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Khôi phục/i }));
    expect(screen.getByRole('heading', { name: 'Khôi phục bài viết' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Ghi chú xử lý (không bắt buộc)'), {
      target: { value: '  Đã kiểm tra lại nội dung.  ' },
    });

    fireEvent.click(screen.getByRole('button', { name: /^Khôi phục$/i }));

    expect(moderateMutate).toHaveBeenCalledTimes(1);
    expect(moderateMutate.mock.calls[0][0]).toEqual({
      postId: 202,
      action: 'restore',
      note: 'Đã kiểm tra lại nội dung.',
    });
  });

  it('lists all posts in post management and lets admins hide a published post', () => {
    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost],
        meta: { current_page: 1, last_page: 1, total: 1, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));

    expect(screen.getByText('Danh sách bài viết')).toBeTruthy();
    expect(screen.getByText('Bài viết đang xuất bản trong cộng đồng.')).toBeTruthy();
    expect(screen.getByText('Phạm Gia Hân')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tùy chọn cho bài viết của Phạm Gia Hân/i,
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Ẩn tạm/i }));

    expect(screen.getByRole('heading', { name: 'Ẩn tạm bài viết' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Ẩn bài viết/i }));

    expect(moderateMutate).toHaveBeenCalledTimes(1);
    expect(moderateMutate.mock.calls[0][0]).toEqual({
      postId: 303,
      action: 'hide',
      note: '',
    });
  });

  it('shows the repost content type in post management and detail drawer', () => {
    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost, repostPost],
        meta: { current_page: 1, last_page: 1, total: 2, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));

    expect(screen.getAllByText('Bài viết gốc').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bài viết đăng lại').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tùy chọn cho bài viết của Đỗ Hoàng/i,
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Xem chi tiết bài viết/i }));

    expect(screen.getByRole('heading', { name: 'Chi tiết bài đăng lại' })).toBeTruthy();
    expect(screen.getAllByText('Bài viết đăng lại').length).toBeGreaterThanOrEqual(2);
  });

  it('renders a repost source chain as compact conversation context', () => {
    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost, repostPost],
        meta: { current_page: 1, last_page: 1, total: 2, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useAdminCommunityPostContext).mockReturnValue({
      data: {
        target: repostPost,
        kind: 'repost',
        repost_of: publishedPost,
        root_post: publishedPost,
        ancestors: [],
        replies: [],
        reposts: [],
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));
    fireEvent.click(screen.getByRole('button', { name: /Tùy chọn cho bài viết của Đỗ Hoàng/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Xem chi tiết bài viết/i }));

    expect(screen.getByText('Nguồn bài đăng lại')).toBeTruthy();
    expect(screen.getByText('Bài viết được đăng lại')).toBeTruthy();
    expect(screen.getByText('Đang xem')).toBeTruthy();
    expect(screen.getByText('Bài đăng lại không có nội dung văn bản riêng.')).toBeTruthy();
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getAllByText('Bài viết đang xuất bản trong cộng đồng.')).toHaveLength(1);
  });

  it('shows a reply inside its parent post context with nested responses', () => {
    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost, replyPost],
        meta: { current_page: 1, last_page: 1, total: 2, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useAdminCommunityPostContext).mockReturnValue({
      data: {
        target: replyPost,
        kind: 'reply',
        repost_of: null,
        root_post: publishedPost,
        ancestors: [],
        replies: [childReply],
        reposts: [],
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));

    fireEvent.click(
      screen.getByRole('button', {
        name: /Tùy chọn cho bài viết của Nguyễn Bình Luận/i,
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Xem chi tiết bài viết/i }));

    expect(screen.getByRole('heading', { name: 'Chi tiết bình luận' })).toBeTruthy();
    expect(screen.getByText('Bình luận trong bài viết')).toBeTruthy();
    expect(
      screen.getByText('Bình luận của Nguyễn Bình Luận nằm trong bài viết của Phạm Gia Hân.'),
    ).toBeTruthy();
    expect(
      screen.getAllByText('Bài viết đang xuất bản trong cộng đồng.').length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText('Bình luận cần xem trong ngữ cảnh bài viết.').length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Đang xem')).toBeTruthy();
    expect(screen.getByText('Phản hồi nằm dưới bình luận đang xem.')).toBeTruthy();
  });

  it('omits an empty replies block when a reply has no child responses', () => {
    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost, replyPost],
        meta: { current_page: 1, last_page: 1, total: 2, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useAdminCommunityPostContext).mockReturnValue({
      data: {
        target: replyPost,
        kind: 'reply',
        repost_of: null,
        root_post: publishedPost,
        ancestors: [],
        replies: [],
        reposts: [],
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Tùy chọn cho bài viết của Nguyễn Bình Luận/i }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Xem chi tiết bài viết/i }));

    expect(screen.getByText('Đang xem')).toBeTruthy();
    expect(
      screen.getByText('Bình luận của Nguyễn Bình Luận nằm trong bài viết của Phạm Gia Hân.'),
    ).toBeTruthy();
    expect(screen.queryByText('Chưa có phản hồi nào dưới bình luận này.')).toBeNull();
    expect(screen.queryByText('0 bình luận')).toBeNull();
  });

  it('collapses long comment lists with load-more and expandable replies', () => {
    const comments: AdminCommunityPost[] = Array.from({ length: 7 }, (_, index) => ({
      id: 700 + index,
      root_id: 303,
      parent_id: 303,
      depth: 1,
      body: `Bình luận số ${index + 1}`,
      status: 'published',
      is_hidden_by_author: false,
      likes_count: 1,
      replies_count: index === 0 ? 1 : 0,
      reposts_count: 0,
      pending_reports_count: 0,
      created_at: `2026-12-15T10:0${index}:00Z`,
      author: {
        id: 20 + index,
        name: `Người bình luận ${index + 1}`,
        username: `commenter${index + 1}`,
      },
      topic_tag: null,
    }));
    const nestedReply: AdminCommunityPost = {
      id: 800,
      root_id: 303,
      parent_id: 700,
      depth: 2,
      body: 'Câu trả lời lồng bên dưới bình luận đầu tiên.',
      status: 'published',
      is_hidden_by_author: false,
      likes_count: 0,
      replies_count: 0,
      reposts_count: 0,
      pending_reports_count: 0,
      created_at: '2026-12-15T11:00:00Z',
      author: { id: 30, name: 'Người trả lời', username: 'responder' },
      topic_tag: null,
    };

    vi.mocked(useAdminCommunityPosts).mockReturnValue({
      data: {
        data: [publishedPost],
        meta: { current_page: 1, last_page: 1, total: 1, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);
    vi.mocked(useAdminCommunityPostContext).mockReturnValue({
      data: {
        target: publishedPost,
        kind: 'post',
        repost_of: null,
        root_post: publishedPost,
        ancestors: [],
        replies: [...comments, nestedReply],
        reposts: [],
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Quản lý bài viết/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Tùy chọn cho bài viết của Phạm Gia Hân/i }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /Xem chi tiết bài viết/i }));

    expect(screen.getByText('8 bình luận')).toBeTruthy();
    expect(screen.getByLabelText('Sắp xếp bình luận')).toBeTruthy();
    expect(screen.getByText('Bình luận số 7')).toBeTruthy();
    expect(screen.queryByText('Bình luận số 1')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Xem thêm 2 bình luận/i }));
    expect(screen.getByText('Bình luận số 1')).toBeTruthy();

    expect(screen.queryByText('Câu trả lời lồng bên dưới bình luận đầu tiên.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Xem 1 câu trả lời/i }));
    expect(screen.getByText('Câu trả lời lồng bên dưới bình luận đầu tiên.')).toBeTruthy();
  });

  it('shows an empty state when there are no reports', () => {
    vi.mocked(useAdminCommunityReports).mockReturnValue({
      data: {
        data: [],
        meta: { current_page: 1, last_page: 1, total: 0, per_page: 15 },
      },
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderPage();

    expect(screen.getByText('Không có báo cáo nào')).toBeTruthy();
  });
});
