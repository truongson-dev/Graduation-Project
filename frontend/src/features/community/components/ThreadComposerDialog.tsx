import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Eye,
  Image as ImageIcon,
  Video,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { getApiError } from '@/core/api/client';
import { useMe } from '@/features/auth/api/auth';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CommunityAuthorAvatar } from './CommunityAuthorAvatar';
import { buildCurrentAuthorSummary } from '../utils/communityAuthor';
import { useCreatePostMutation } from '../api/useCommunityMutations';
import type { CommunityTopicTag, PostAudience, ReplyControl } from '../types/community';

const MAX_BODY_CHARS = 500;
const MAX_THREAD_PARTS = 6;

const MAX_IMAGE_MB = 10;
const MAX_VIDEO_MB = 250;

const AUDIENCE_OPTIONS: Array<{ value: PostAudience; label: string }> = [
  { value: 'everyone', label: 'Mọi người' },
  { value: 'followers', label: 'Người theo dõi' },
];

const REPLY_CONTROL_OPTIONS: Array<{ value: ReplyControl; label: string }> = [
  { value: 'everyone', label: 'Mọi người' },
  { value: 'followers', label: 'Người theo dõi' },
  { value: 'locked', label: 'Tắt' },
];

interface ThreadComposerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topics: CommunityTopicTag[];
  defaultTopicSlug?: string | null;
  initialMode?: 'text' | 'image' | 'video';
}

export function ThreadComposerDialog({
  open,
  onOpenChange,
  topics,
  defaultTopicSlug = null,
  initialMode = 'text',
}: ThreadComposerDialogProps) {
  const { data: currentUser } = useMe();
  const createPost = useCreatePostMutation();

  const defaultTopicId =
    topics.find((t) => t.slug === defaultTopicSlug)?.id ?? topics[0]?.id ?? null;

  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const partIdRef = useRef(1);
  const hasTouchedTopicRef = useRef(false);
  const [parts, setParts] = useState<Array<{ id: number; body: string }>>(() => [
    { id: partIdRef.current++, body: '' },
  ]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(defaultTopicId);
  const [audience, setAudience] = useState<PostAudience>('everyone');
  const [replyControl, setReplyControl] = useState<ReplyControl>('everyone');
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [pollExpiryHours, setPollExpiryHours] = useState<number>(24);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      hasTouchedTopicRef.current = false;
      return;
    }

    if (!hasTouchedTopicRef.current && defaultTopicId !== null) {
      setSelectedTopicId(defaultTopicId);
    }
  }, [open, defaultTopicId]);

  const authorSummary = buildCurrentAuthorSummary(currentUser);

  const resetForm = () => {
    hasTouchedTopicRef.current = false;
    setParts([{ id: partIdRef.current++, body: '' }]);
    setSelectedTopicId(defaultTopicId);
    setAudience('everyone');
    setReplyControl('everyone');
    setPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setPollExpiryHours(24);
    setFormError(null);
    setFiles([]);
  };

  const handleUpdatePart = (index: number, value: string) => {
    setParts((prev) => prev.map((item, idx) => (idx === index ? { ...item, body: value } : item)));
  };

  const handleAddPart = () => {
    if (parts.length >= MAX_THREAD_PARTS) {
      return;
    }
    setParts((prev) => [...prev, { id: partIdRef.current++, body: '' }]);
  };

  const handleRemovePart = (index: number) => {
    if (parts.length <= 1) {
      return;
    }
    setParts((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleUpdatePollOption = (index: number, value: string) => {
    setPollOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
  };

  const handleAddPollOption = () => {
    if (pollOptions.length >= 4) {
      return;
    }
    setPollOptions((prev) => [...prev, '']);
  };

  const handleRemovePollOption = (index: number) => {
    if (pollOptions.length <= 2) {
      return;
    }
    setPollOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (parts.some((p, index) => !p.body.trim() && (index > 0 || !files.length))) {
      setFormError('Vui lòng nhập nội dung cho tất cả các phần trong chuỗi hoặc xóa phần trống.');
      return;
    }

    const cleanedParts = parts.map((p) => p.body.trim());
    if (cleanedParts.length === 0) {
      setFormError('Vui lòng nhập nội dung cho bài viết.');
      return;
    }

    if (cleanedParts.some((p) => p.length > MAX_BODY_CHARS)) {
      setFormError(`Mỗi đoạn trong chuỗi bài viết tối đa ${MAX_BODY_CHARS} ký tự.`);
      return;
    }

    let pollPayload:
      | { question?: string | null; options: string[]; expires_in_hours?: number | null }
      | undefined;

    if (pollEnabled) {
      const cleanedOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (cleanedOptions.length < 2) {
        setFormError('Bình chọn cần ít nhất 2 phương án có nội dung.');
        return;
      }
      const uniqueOptions = new Set(cleanedOptions.map((o) => o.toLowerCase()));
      if (uniqueOptions.size !== cleanedOptions.length) {
        setFormError('Các phương án bình chọn không được trùng lặp.');
        return;
      }
      pollPayload = {
        question: pollQuestion.trim() || null,
        options: cleanedOptions,
        expires_in_hours: pollExpiryHours > 0 ? pollExpiryHours : null,
      };
    }

    createPost.mutate(
      {
        items: cleanedParts.map((body) => ({ body })),
        topic_tag_id: selectedTopicId,
        audience,
        reply_control: replyControl,
        ...(pollPayload ? { poll: pollPayload } : {}),
        ...(files.length ? { media: files } : {}),
      },
      {
        onSuccess: () => {
          resetForm();
          onOpenChange(false);
        },
        onError: (error) => {
          setFormError(
            getApiError(error, 'Không thể đăng bài lúc này. Vui lòng kiểm tra lại nội dung.')
              .message,
          );
        },
      },
    );
  };

  const hasValidBody = parts.every(
    (part, index) =>
      part.body.trim().length <= MAX_BODY_CHARS &&
      (Boolean(part.body.trim()) || (index === 0 && files.length > 0)),
  );

  const chooseFiles = (incoming: File[], mode: 'image' | 'video') => {
    if (!incoming.length) return;
    const supported =
      mode === 'image'
        ? ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
        : ['video/mp4', 'video/webm'];
    const maxMb = mode === 'image' ? MAX_IMAGE_MB : MAX_VIDEO_MB;
    if (incoming.some((file) => !supported.includes(file.type))) {
      setFormError(
        mode === 'image'
          ? 'Vui lòng chọn ảnh JPG, PNG, WebP hoặc GIF.'
          : 'Vui lòng chọn video MP4 hoặc WebM.',
      );
      return;
    }
    if (incoming.some((file) => file.size > maxMb * 1024 * 1024)) {
      setFormError(`${mode === 'image' ? 'Ảnh' : 'Video'} tối đa ${maxMb} MB mỗi tệp.`);
      return;
    }
    const next =
      mode === 'image' && files.every((file) => file.type.startsWith('image/'))
        ? [...files, ...incoming]
        : incoming;
    if (next.length > (mode === 'image' ? 3 : 1)) {
      setFormError('Mỗi bài viết có thể đính kèm tối đa 3 ảnh hoặc 1 video.');
      return;
    }
    setFiles(next);
    setFormError(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-full flex-col gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 sm:max-w-[680px]">
        <DialogHeader className="px-5 pt-5 pb-2 pr-12">
          <DialogTitle className="sr-only">Tạo bài viết</DialogTitle>
          <div className="flex items-center gap-3">
            <CommunityAuthorAvatar author={authorSummary} size="md" />
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">{currentUser?.name ?? 'Bạn'}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                  <Eye className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>Đăng cho</span>
                  <select
                    value={audience}
                    onChange={(event) => setAudience(event.target.value as PostAudience)}
                    aria-label="Ai có thể thấy bài đăng"
                    className={`cursor-pointer bg-transparent outline-none ${audience === 'followers' ? 'w-[6.6rem]' : 'w-[4.75rem]'}`}
                  >
                    {AUDIENCE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                  <MessageCircle className="size-3.5 shrink-0" />
                  <span>Bình luận:</span>
                  <select
                    value={replyControl}
                    onChange={(e) => setReplyControl(e.target.value as ReplyControl)}
                    aria-label="Ai có thể bình luận"
                    className={`cursor-pointer bg-transparent outline-none ${replyControl === 'followers' ? 'w-[6.6rem]' : replyControl === 'locked' ? 'w-10' : 'w-[4.75rem]'}`}
                  >
                    {REPLY_CONTROL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
                {topics.length > 0 && (
                  <select
                    aria-label="Chủ đề kỹ năng mềm"
                    value={selectedTopicId ?? ''}
                    onChange={(e) => {
                      hasTouchedTopicRef.current = true;
                      setSelectedTopicId(e.target.value ? Number(e.target.value) : null);
                    }}
                    className="max-w-40 cursor-pointer rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-800 outline-none"
                  >
                    <option value="">Chọn chủ đề</option>
                    {topics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        #{topic.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3">
            {parts.map((part, index) => (
              <div key={part.id} className="space-y-2">
                {index > 0 && (
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>
                      Phần {index + 1}/{parts.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemovePart(index)}
                      aria-label={`Xóa phần ${index + 1}`}
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                )}
                <textarea
                  value={part.body}
                  onChange={(e) => handleUpdatePart(index, e.target.value)}
                  rows={index === 0 && !files.length ? 7 : 3}
                  maxLength={MAX_BODY_CHARS}
                  placeholder={
                    index === 0
                      ? 'Chia sẻ tình huống giao tiếp, suy nghĩ của bạn...'
                      : 'Viết tiếp ý trong chuỗi của bạn...'
                  }
                  className="w-full resize-y rounded-xl bg-white p-2 text-base leading-relaxed text-slate-800 outline-none placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-brand-500"
                />
                <div className="flex justify-end text-xs tabular-nums text-slate-400">
                  {part.body.length}/{MAX_BODY_CHARS}
                </div>
                {index === 0 && files.length > 0 && (
                  <div className={cn('grid gap-2', files.length > 1 && 'grid-cols-2')}>
                    {files.map((file, fileIndex) => (
                      <AttachmentPreview
                        key={`${file.name}-${fileIndex}`}
                        file={file}
                        onRemove={() => setFiles((prev) => prev.filter((_, i) => i !== fileIndex))}
                      />
                    ))}
                  </div>
                )}
                {/* Poll Builder attached to root post */}
                {index === 0 && pollEnabled && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Cuộc bình chọn nhanh</span>
                      <select
                        value={pollExpiryHours}
                        onChange={(e) => setPollExpiryHours(Number(e.target.value))}
                        aria-label="Thời hạn bình chọn"
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 outline-none"
                      >
                        <option value={24}>Kết thúc sau 24 giờ</option>
                        <option value={72}>Kết thúc sau 3 ngày</option>
                        <option value={168}>Kết thúc sau 7 ngày</option>
                        <option value={0}>Không giới hạn</option>
                      </select>
                    </div>

                    <input
                      value={pollQuestion}
                      onChange={(e) => setPollQuestion(e.target.value)}
                      maxLength={200}
                      placeholder="Câu hỏi bình chọn (không bắt buộc)..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-brand-700"
                    />

                    <div className="space-y-2">
                      {pollOptions.map((opt, optIdx) => (
                        <div key={optIdx} className="flex items-center gap-2">
                          <input
                            value={opt}
                            onChange={(e) => handleUpdatePollOption(optIdx, e.target.value)}
                            maxLength={100}
                            placeholder={`Lựa chọn ${optIdx + 1}`}
                            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none focus:border-brand-700"
                          />
                          {pollOptions.length > 2 && (
                            <button
                              type="button"
                              onClick={() => handleRemovePollOption(optIdx)}
                              aria-label={`Xóa lựa chọn ${optIdx + 1}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/60 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {pollOptions.length < 4 && (
                      <button
                        type="button"
                        onClick={handleAddPollOption}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-brand-800 hover:text-brand-950 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm lựa chọn (tối đa 4)
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {initialMode !== 'text' && !files.length && (
              <button
                type="button"
                onClick={() => (initialMode === 'image' ? imageInput : videoInput).current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-brand-300 bg-brand-50/50 p-4 text-sm font-semibold text-brand-800 hover:bg-brand-50"
              >
                {initialMode === 'image' ? (
                  <ImageIcon className="size-5" />
                ) : (
                  <Video className="size-5" />
                )}
                {initialMode === 'image' ? 'Chọn ảnh' : 'Chọn video'}
              </button>
            )}
            {formError && (
              <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {formError}
              </p>
            )}
            <input
              ref={imageInput}
              type="file"
              aria-label="Tệp ảnh"
              className="sr-only"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={(e) => {
                chooseFiles(Array.from(e.target.files ?? []), 'image');
                e.target.value = '';
              }}
            />
            <input
              ref={videoInput}
              type="file"
              aria-label="Tệp video"
              className="sr-only"
              accept="video/mp4,video/webm"
              onChange={(e) => {
                chooseFiles(Array.from(e.target.files ?? []), 'video');
                e.target.value = '';
              }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 px-5 pb-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => imageInput.current?.click()}
              className="gap-1.5 text-brand-800"
            >
              <ImageIcon className="size-5" />
              Ảnh
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => videoInput.current?.click()}
              className="gap-1.5 text-brand-800"
            >
              <Video className="size-5" />
              Video
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPollEnabled((prev) => !prev)}
              aria-pressed={pollEnabled}
              className="gap-1.5"
            >
              <BarChart3 className="size-5" />
              {pollEnabled ? 'Bỏ bình chọn' : 'Thêm bình chọn'}
            </Button>
            {parts.length < MAX_THREAD_PARTS && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleAddPart}
                className="gap-1"
              >
                + Thêm vào chuỗi
              </Button>
            )}
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
            <span className="text-xs text-slate-500">
              Ảnh tối đa {MAX_IMAGE_MB} MB · Video {MAX_VIDEO_MB} MB
            </span>
            <Button
              type="submit"
              disabled={!hasValidBody || createPost.isPending}
              className="rounded-full bg-primary px-6 text-primary-foreground"
            >
              {createPost.isPending ? 'Đang đăng...' : 'Đăng bài'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AttachmentPreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return (
    <div className="relative overflow-hidden rounded-xl bg-slate-100">
      {file.type.startsWith('video/') ? (
        <video
          src={url || undefined}
          controls
          preload="metadata"
          playsInline
          className="max-h-80 w-full bg-slate-900"
        />
      ) : (
        <img src={url || undefined} alt={file.name} className="max-h-80 w-full object-contain" />
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Xóa ${file.name}`}
        className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-slate-900/75 text-white"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
