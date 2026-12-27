import { cn } from '@/core/utils/cn';
import type { CommunityPostMedia } from '../types/community';

export function PostMedia({
  media = [],
  fullWidth = false,
}: {
  media?: CommunityPostMedia[];
  fullWidth?: boolean;
}) {
  if (!media.length) return null;
  return (
    <div
      className={cn(
        'mt-3 grid gap-1 overflow-hidden bg-slate-50',
        fullWidth ? '-mx-4' : 'rounded-xl',
        media.length > 1 && 'grid-cols-2',
      )}
    >
      {media.map((item) =>
        item.type === 'video' ? (
          <video
            key={item.id}
            src={item.url}
            controls
            preload="metadata"
            playsInline
            className="max-h-[480px] w-full bg-slate-900"
          />
        ) : (
          <img
            key={item.id}
            src={item.url}
            alt="Ảnh đính kèm bài viết"
            loading="lazy"
            className="max-h-[480px] w-full object-contain"
          />
        ),
      )}
    </div>
  );
}
