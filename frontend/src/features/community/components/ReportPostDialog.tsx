import { useEffect, useState, type FormEvent } from 'react';
import { Flag, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getApiError } from '@/core/api/client';
import { useReportPostMutation } from '../api/useCommunityMutations';
import type { CommunityReportReason } from '../types/community';

export const REPORT_REASON_OPTIONS: Array<{ value: CommunityReportReason; label: string }> = [
  { value: 'spam', label: 'Spam / quảng cáo' },
  { value: 'harassment', label: 'Quấy rối / bắt nạt' },
  { value: 'hate', label: 'Ngôn từ thù ghét' },
  { value: 'misinformation', label: 'Thông tin sai lệch' },
  { value: 'nsfw', label: 'Nội dung không phù hợp' },
  { value: 'other', label: 'Lý do khác' },
];

export interface ReportPostDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: number;
  isReply?: boolean;
}

export function ReportPostDialog({
  open,
  onOpenChange,
  postId,
  isReply = false,
}: ReportPostDialogProps) {
  const [reason, setReason] = useState<CommunityReportReason>('spam');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const reportPost = useReportPostMutation();

  useEffect(() => {
    if (!open) {
      setError(null);
    }
  }, [open]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    reportPost.mutate(
      { postId, reason, details },
      {
        onSuccess: () => {
          setReason('spam');
          setDetails('');
          setError(null);
          onOpenChange(false);
        },
        onError: (mutationError) => {
          setError(getApiError(mutationError, 'Không thể gửi báo cáo. Vui lòng thử lại.').message);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-slate-900">
            <Flag className="size-4 text-rose-600" />
            {isReply ? 'Báo cáo bình luận' : 'Báo cáo bài viết'}
          </DialogTitle>
          <DialogDescription>
            Chọn lý do để quản trị viên xem xét nội dung này. Báo cáo của bạn được xử lý kín đáo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor={`report-reason-${postId}`}>Lý do báo cáo</Label>
            <select
              id={`report-reason-${postId}`}
              value={reason}
              onChange={(event) => setReason(event.target.value as CommunityReportReason)}
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {REPORT_REASON_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`report-details-${postId}`}>Chi tiết thêm (không bắt buộc)</Label>
            <Textarea
              id={`report-details-${postId}`}
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Mô tả ngắn gọn vấn đề bạn gặp phải..."
              className="bg-white text-sm"
            />
            <p className="text-right text-[11px] text-slate-400">{details.length}/500</p>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={reportPost.isPending}
              className="cursor-pointer"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={reportPost.isPending}
              className="cursor-pointer bg-rose-600 text-white hover:bg-rose-700"
            >
              {reportPost.isPending && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
              Gửi báo cáo
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
