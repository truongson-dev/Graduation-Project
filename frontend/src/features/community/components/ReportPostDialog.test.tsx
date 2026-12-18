import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const reportMutate = vi.fn();

vi.mock('../api/useCommunityMutations', () => ({
  useReportPostMutation: () => ({
    mutate: reportMutate,
    isPending: false,
  }),
}));

import { ReportPostDialog } from './ReportPostDialog';

afterEach(() => {
  cleanup();
  reportMutate.mockClear();
});

describe('ReportPostDialog', () => {
  it('submits the selected reason and trimmed details for a post', () => {
    const onOpenChange = vi.fn();

    render(<ReportPostDialog open onOpenChange={onOpenChange} postId={42} />);

    expect(screen.getByText('Báo cáo bài viết')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Lý do báo cáo'), {
      target: { value: 'harassment' },
    });
    fireEvent.change(screen.getByLabelText('Chi tiết thêm (không bắt buộc)'), {
      target: { value: '  Nội dung xúc phạm người khác.  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Gửi báo cáo/i }));

    expect(reportMutate).toHaveBeenCalledTimes(1);
    expect(reportMutate.mock.calls[0][0]).toEqual({
      postId: 42,
      reason: 'harassment',
      details: '  Nội dung xúc phạm người khác.  ',
    });
  });

  it('labels the dialog as a comment report for replies', () => {
    render(<ReportPostDialog open onOpenChange={vi.fn()} postId={43} isReply />);

    expect(screen.getByText('Báo cáo bình luận')).toBeTruthy();
  });
});
