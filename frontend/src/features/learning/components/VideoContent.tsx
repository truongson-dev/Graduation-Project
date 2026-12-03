import type React from 'react';
import { useState } from 'react';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import type { LessonContent } from '../types';

interface VideoContentProps {
  content: LessonContent;
  title?: string;
  onComplete: () => void;
  isSubmitting?: boolean;
}

type ResolvedVideoSource =
  | { kind: 'iframe'; src: string }
  | { kind: 'video'; src: string }
  | { kind: 'invalid' };

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

/**
 * Resolve a lesson video URL into an embeddable iframe URL or a direct HTML5 video source.
 */
export function resolveVideoSource(rawUrl?: string): ResolvedVideoSource {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return { kind: 'invalid' };
  }

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { kind: 'video', src: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { kind: 'invalid' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { kind: 'invalid' };
  }

  const host = parsed.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.has(host)) {
    let videoId: string | null = null;
    if (host.includes('youtu.be')) {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
    } else if (parsed.pathname.startsWith('/embed/') || parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.split('/').filter(Boolean)[1] ?? null;
    } else {
      videoId = parsed.searchParams.get('v');
    }

    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return {
        kind: 'iframe',
        src: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
      };
    }
  }

  if (VIMEO_HOSTS.has(host)) {
    const segments = parsed.pathname.split('/').filter(Boolean);
    const lastSegment = segments[segments.length - 1];
    if (lastSegment && /^\d+$/.test(lastSegment)) {
      return {
        kind: 'iframe',
        src: `https://player.vimeo.com/video/${lastSegment}`,
      };
    }
  }

  return { kind: 'video', src: parsed.toString() };
}

export const VideoContent: React.FC<VideoContentProps> = ({
  content,
  title = 'Video bài giảng',
  onComplete,
  isSubmitting = false,
}) => {
  const [hasEnded, setHasEnded] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);

  const source = resolveVideoSource(content.url);

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="aspect-video w-full bg-slate-950">
          {source.kind === 'iframe' && (
            <iframe
              src={source.src}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          )}

          {source.kind === 'video' && !hasLoadError && (
            <video
              controls
              preload="metadata"
              playsInline
              onEnded={() => setHasEnded(true)}
              onError={() => setHasLoadError(true)}
              className="h-full w-full object-contain"
            >
              <source src={source.src} />
              Trình duyệt của bạn không hỗ trợ phát video.
            </video>
          )}

          {(source.kind === 'invalid' || hasLoadError) && (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-slate-300">
              <Icon name="videocam_off" className="text-3xl text-slate-400" />
              <p className="text-sm font-semibold text-white">
                Không thể phát video bài giảng
              </p>
              <p className="max-w-md text-xs text-slate-400">
                Đường dẫn video chưa được cấu hình hoặc định dạng không được trình duyệt hỗ trợ.
              </p>
            </div>
          )}
        </div>

        {(content.description || hasEnded) && (
          <div className="space-y-2 border-t border-slate-100 p-5 sm:p-6">
            {hasEnded && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                <Icon name="check_circle" className="text-sm" />
                <span>Bạn đã xem hết video bài giảng</span>
              </div>
            )}
            {content.description && (
              <p className="text-sm leading-relaxed text-slate-600">{content.description}</p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onComplete}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>Đang lưu tiến trình...</span>
            </>
          ) : (
            <>
              <Icon name="check_circle" className="text-lg" />
              <span>Đã xem xong & Hoàn thành</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
