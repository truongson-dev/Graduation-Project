import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Bell, CheckCheck, Heart, MessageCircle, Mic, UserPlus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { apiClient, endpoints } from '@/core/api/client';

import type { operations } from '@/api/schema';

type NotificationListResponse = operations['v1.notifications.index']['responses'][200]['content']['application/json'];
type NotificationList = NotificationListResponse['data'];
type StudentNotification = NotificationList['items'][number];
type ReadResponse = operations['v1.notifications.read']['responses'][200]['content']['application/json'];

const notificationIcons = {
  presentation: Mic,
  reply: MessageCircle,
  like: Heart,
  follow: UserPlus,
};

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export function StudentNotificationBell({ userId }: { userId?: number | string }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const queryKey = ['student-notifications', userId] as const;
  const notifications = useQuery({
    queryKey,
    queryFn: async () => {
      const response = await apiClient.get<NotificationListResponse>(endpoints.notifications.index);
      return response.data.data;
    },
    enabled: userId != null,
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
  const markRead = useMutation({
    mutationFn: async (id: string | null) => {
      const response = await apiClient.patch<ReadResponse>(
        id ? endpoints.notifications.read(id) : endpoints.notifications.readAll,
      );
      return response.data.data;
    },
    onSuccess: ({ unread_count }, id) => {
      queryClient.setQueryData<NotificationList>(queryKey, (previous) =>
        previous && {
          unread_count,
          items: previous.items.map((item) =>
            id === null || item.id === id
              ? { ...item, read_at: item.read_at ?? new Date().toISOString() }
              : item,
          ),
        },
      );
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const unread = notifications.data?.unread_count ?? 0;
  const items = notifications.data?.items ?? [];

  async function selectNotification(item: StudentNotification) {
    if (!item.read_at) {
      try {
        await markRead.mutateAsync(item.id);
      } catch {
        return;
      }
    }
    setOpen(false);
    navigate(item.link);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen && userId != null) void notifications.refetch();
      }}
    >
      <PopoverTrigger
        type="button"
        aria-label={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
        className="relative flex size-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 touch-manipulation"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] leading-none font-bold text-white" aria-hidden="true">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        aria-label="Danh sách thông báo"
        className="w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-2xl p-0 shadow-lg"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">Thông báo</h2>
            {notifications.data && (
              <p className="text-xs text-slate-500">{unread > 0 ? `${unread} thông báo chưa đọc` : 'Bạn đã đọc hết thông báo'}</p>
            )}
          </div>
          {unread > 0 && (
            <button
              type="button"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
              disabled={markRead.isPending}
              onClick={() => markRead.mutate(null)}
            >
              <CheckCheck className="size-4" aria-hidden="true" />
              Đọc tất cả
            </button>
          )}
        </div>

        {markRead.isError && <p role="alert" className="px-4 py-2 text-sm text-rose-600">Không thể cập nhật. Vui lòng thử lại.</p>}
        <div className="max-h-[min(420px,65vh)] overflow-y-auto">
          {notifications.isPending && userId != null ? (
            <p role="status" className="px-4 py-8 text-center text-sm text-slate-500">Đang tải thông báo…</p>
          ) : notifications.isError ? (
            <div className="px-4 py-6 text-center text-sm text-slate-600">
              <p>Không thể tải thông báo.</p>
              <button type="button" className="mt-2 min-h-10 font-semibold text-brand-700" onClick={() => void notifications.refetch()}>
                Thử lại
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <Bell className="mx-auto mb-3 size-7 text-brand-600" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-800">Chưa có thông báo</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Kết quả luyện tập và tương tác cộng đồng sẽ xuất hiện tại đây.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {items.map((item) => {
                const Icon = notificationIcons[item.kind as keyof typeof notificationIcons] ?? Bell;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      disabled={markRead.isPending}
                      onClick={() => void selectNotification(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 ${item.read_at ? '' : 'bg-brand-50'}`}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                        <span className="mt-1 block break-words text-xs leading-relaxed text-slate-600">{item.message}</span>
                        <time dateTime={item.created_at} className="mt-1.5 block text-xs text-slate-500">{dateFormatter.format(new Date(item.created_at))}</time>
                      </span>
                      {!item.read_at && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" aria-label="Chưa đọc" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
