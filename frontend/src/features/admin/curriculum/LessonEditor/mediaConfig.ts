import type { LessonType } from '../../api/adminCurriculum';

export type MediaKind = 'video' | 'postcard' | 'document';

export interface MediaConfig {
  accept: string;
  hint: string;
  label: string;
  extensions: string[];
  mimePrefixes: string[];
}

export const MAX_MEDIA_BYTES = 100 * 1024 * 1024;

export const MEDIA_CONFIG: Record<MediaKind, MediaConfig> = {
  video: {
    accept: 'video/mp4,video/webm',
    hint: 'MP4, WebM — tối đa 100MB',
    label: 'video bài giảng',
    extensions: ['mp4', 'webm'],
    mimePrefixes: ['video/mp4', 'video/webm'],
  },
  postcard: {
    accept: 'audio/*,image/*',
    hint: 'MP3, WAV, M4A, OGG, JPG, PNG, WEBP — tối đa 100MB',
    label: 'postcard / audio',
    extensions: ['mp3', 'wav', 'm4a', 'ogg', 'jpg', 'jpeg', 'png', 'webp', 'gif'],
    mimePrefixes: ['audio/', 'image/'],
  },
  document: {
    accept: '.pdf,.doc,.docx,.ppt,.pptx',
    hint: 'PDF, Word, PowerPoint — tối đa 100MB',
    label: 'tài liệu',
    extensions: ['pdf', 'doc', 'docx', 'ppt', 'pptx'],
    mimePrefixes: [
      'application/pdf',
      'application/msword',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument',
    ],
  },
};

export function getMediaKind(type: LessonType): MediaKind | null {
  if (type === 'video' || type === 'postcard' || type === 'document') {
    return type;
  }
  return null;
}

export function isMediaFileAccepted(file: File, config: MediaConfig): boolean {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (config.extensions.includes(extension)) {
    return true;
  }
  if (!file.type) {
    return false;
  }
  return config.mimePrefixes.some((prefix) =>
    prefix.endsWith('/') ? file.type.startsWith(prefix) : file.type === prefix,
  );
}

export function getFileNameFromUrl(url: string): string {
  if (!url.trim()) {
    return '';
  }
  const clean = url.split('?')[0].split('#')[0];
  const lastSegment = clean.split('/').filter(Boolean).pop() ?? clean;
  try {
    return decodeURIComponent(lastSegment);
  } catch {
    return lastSegment;
  }
}

export function isAudioUrl(url: string): boolean {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  return /\.(mp3|wav|m4a|ogg|oga|aac)$/.test(clean);
}

export function isImageUrl(url: string): boolean {
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  return /\.(png|jpe?g|webp|gif|svg|avif)$/.test(clean);
}
