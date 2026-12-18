import { useRef, useState } from 'react';
import { ExternalLink, FileText, Loader2, Music, Trash2, Upload, Video } from 'lucide-react';
import { cn } from 'cn';
import {
  getFileNameFromUrl,
  isMediaFileAccepted,
  MAX_MEDIA_BYTES,
  MEDIA_CONFIG,
  type MediaKind,
} from './mediaConfig';

const MEDIA_ICON: Record<MediaKind, typeof Video> = {
  video: Video,
  postcard: Music,
  document: FileText,
};

export function MediaUploadField({
  kind,
  url,
  description,
  fileName,
  onUrlChange,
  onDescriptionChange,
  onFileNameChange,
  onUploadFile,
  isUploading = false,
  disabled = false,
}: {
  kind: MediaKind;
  url: string;
  description: string;
  fileName: string;
  onUrlChange: (url: string) => void;
  onDescriptionChange: (description: string) => void;
  onFileNameChange: (fileName: string) => void;
  onUploadFile: (file: File) => Promise<string | null>;
  isUploading?: boolean;
  disabled?: boolean;
}) {
  const config = MEDIA_CONFIG[kind];
  const MediaIcon = MEDIA_ICON[kind];
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const busy = isUploading || disabled;

  const handleFile = async (file: File) => {
    if (!isMediaFileAccepted(file, config)) {
      setLocalError(
        `Định dạng tệp không hợp lệ. Vui lòng chọn ${config.label} thuộc định dạng: ${config.hint}`,
      );
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      setLocalError('Tệp quá lớn. Dung lượng tối đa cho phép là 100MB.');
      return;
    }
    setLocalError(null);
    const uploadedUrl = await onUploadFile(file);
    if (uploadedUrl) {
      onUrlChange(uploadedUrl);
      onFileNameChange(file.name);
    }
  };

  const openPicker = () => {
    if (!busy) {
      inputRef.current?.click();
    }
  };

  const displayName = fileName || getFileNameFromUrl(url) || 'Tệp đã tải lên';

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-[13px] font-medium text-slate-700">
            Tệp {config.label} <span className="text-rose-500">*</span>
          </span>
          <span className="text-xs text-slate-400">{config.hint}</span>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={config.accept}
          disabled={busy}
          className="hidden"
          aria-label={`Tải lên ${config.label}`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleFile(file);
            }
            event.target.value = '';
          }}
        />

        {localError && (
          <div
            role="alert"
            className="mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700"
          >
            {localError}
          </div>
        )}

        {url ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
              <MediaIcon className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-slate-800">{displayName}</p>
              <p className="mt-0.5 truncate text-xs text-slate-400">{url}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                Xem
              </a>
              <button
                type="button"
                onClick={openPicker}
                disabled={busy}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="size-3.5" aria-hidden="true" />
                )}
                {isUploading ? 'Đang tải...' : 'Thay tệp'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUrlChange('');
                  onFileNameChange('');
                  setLocalError(null);
                }}
                disabled={busy}
                aria-label="Gỡ tệp tài nguyên"
                title="Gỡ tệp"
                className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={openPicker}
            onDragOver={(event) => {
              event.preventDefault();
              if (!busy) setIsDragging(true);
            }}
            onDragEnter={(event) => {
              event.preventDefault();
              if (!busy) setIsDragging(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                setIsDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              if (busy) return;
              const file = event.dataTransfer.files?.[0];
              if (file) {
                void handleFile(file);
              }
            }}
            disabled={busy}
            className={cn(
              'flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition disabled:opacity-60',
              isDragging
                ? 'border-[#1447e6] bg-[#f5f8ff]'
                : 'border-slate-300 bg-slate-50/60 hover:border-slate-400 hover:bg-slate-50',
            )}
          >
            <span className="flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
              {isUploading ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="size-4" aria-hidden="true" />
              )}
            </span>
            <span className="text-[13px] font-medium text-slate-700">
              {isUploading
                ? 'Đang tải tệp lên...'
                : isDragging
                  ? `Thả tệp ${config.label} vào đây`
                  : 'Kéo thả tệp vào đây hoặc bấm để chọn'}
            </span>
            <span className="text-xs text-slate-500">Hỗ trợ {config.hint}</span>
          </button>
        )}
      </div>

      <div>
        <label
          htmlFor="lesson-resource-description"
          className="mb-1 block text-[13px] font-medium text-slate-700"
        >
          Mô tả hiển thị
        </label>
        <textarea
          id="lesson-resource-description"
          rows={3}
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          placeholder="Mô tả ngắn hiển thị cho học viên..."
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#1447e6] focus:ring-2 focus:ring-blue-600/15"
        />
      </div>

      <p className="text-[13px] text-slate-500">
        Tệp được lưu trực tiếp vào bài học; bạn có thể thay thế tệp bất cứ lúc nào.
      </p>
    </div>
  );
}
