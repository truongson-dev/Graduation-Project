import React, { useRef, useState } from 'react';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import type { LessonContent } from '../types';

function toYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        return rawUrl;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
  } catch {
    return null;
  }
  return null;
}

export const VideoContent: React.FC<{
  content: LessonContent;
  title: string;
  isAlreadyPassed?: boolean;
  hasExercise?: boolean;
  onComplete: () => void;
  onExerciseRequested?: () => void;
  isSubmitting?: boolean;
}> = ({
  content,
  title,
  isAlreadyPassed = false,
  hasExercise = false,
  onComplete,
  onExerciseRequested,
  isSubmitting = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const source = content.url?.trim() || '';
  const youtubeEmbedUrl = source ? toYouTubeEmbedUrl(source) : null;
  const [loadError, setLoadError] = useState(false);

  return (
    <div className="space-y-2.5">
      <div className="relative mx-auto w-full max-w-[960px] overflow-hidden rounded-2xl border border-[#1447e6]/20 bg-slate-950 shadow-sm">
        <div className="aspect-video max-h-[min(460px,calc(100dvh-265px))] w-full">
          {youtubeEmbedUrl ? (
            <iframe
              key={youtubeEmbedUrl}
              src={youtubeEmbedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="size-full border-0"
            />
          ) : source && !loadError ? (
            <video
              ref={videoRef}
              key={source}
              controls
              playsInline
              preload="metadata"
              className="size-full object-contain"
              onError={() => setLoadError(true)}
              onEnded={() => {
                if (!isAlreadyPassed) {
                  if (!isSubmitting) {
                    onComplete();
                  }
                  return;
                }

                if (hasExercise) {
                  onExerciseRequested?.();
                }
              }}
            >
              <source src={source} type="video/mp4" />
              Trình duyệt của bạn không hỗ trợ phát video.
            </video>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-4 text-center text-slate-300">
              <Icon name="videocam_off" className="text-3xl text-slate-400" />
              <p className="mt-2 text-sm font-semibold">Không thể phát video bài giảng</p>
              <p className="mt-1 text-xs text-slate-400">
                Video chưa được cấu hình hoặc không tồn tại.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
