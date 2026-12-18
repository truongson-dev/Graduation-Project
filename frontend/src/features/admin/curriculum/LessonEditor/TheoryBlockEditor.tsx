import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Code,
  FileText,
  Heading2,
  Heading3,
  Image as ImageIcon,
  List,
  ListOrdered,
  Loader2,
  Plus,
  Quote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { cn } from 'cn';
import {
  changeTheoryBlockKind,
  createTheoryBlock,
  getTheoryBlockKind,
  THEORY_BLOCK_KIND_LABELS,
  type TheoryBlock,
  type TheoryBlockKind,
} from '@/features/learning/theoryMarkdown';
import type { LessonAttachment, LessonImage } from './lessonDraft';

export interface TheoryBlockEditorProps {
  blocks: TheoryBlock[];
  onChange: (blocks: TheoryBlock[]) => void;
  images: LessonImage[];
  onImagesChange: (images: LessonImage[]) => void;
  attachments: LessonAttachment[];
  onAttachmentsChange: (attachments: LessonAttachment[]) => void;
  onUploadFile: (file: File) => Promise<string | null>;
  isUploading?: boolean;
}

const BLOCK_KINDS: TheoryBlockKind[] = [
  'paragraph',
  'heading2',
  'heading3',
  'bullet_list',
  'numbered_list',
  'quote',
  'code',
];

const BLOCK_KIND_ICONS: Record<TheoryBlockKind, typeof Heading2> = {
  paragraph: FileText,
  heading2: Heading2,
  heading3: Heading3,
  bullet_list: List,
  numbered_list: ListOrdered,
  quote: Quote,
  code: Code,
};

const FIELD_BASE = 'w-full bg-transparent text-slate-800 outline-none placeholder:text-slate-400';

const BLOCK_ACTION_CLASS =
  'flex size-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:pointer-events-none disabled:opacity-30';

export function TheoryBlockEditor({
  blocks,
  onChange,
  images,
  onImagesChange,
  attachments,
  onAttachmentsChange,
  onUploadFile,
  isUploading = false,
}: TheoryBlockEditorProps) {
  const [uploadingKind, setUploadingKind] = useState<'image' | 'attachment' | null>(null);

  const updateBlock = (index: number, next: TheoryBlock) => {
    const nextBlocks = [...blocks];
    nextBlocks[index] = next;
    onChange(nextBlocks);
  };

  const removeBlock = (index: number) => {
    onChange(blocks.filter((_, idx) => idx !== index));
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= blocks.length) return;
    const nextBlocks = [...blocks];
    [nextBlocks[index], nextBlocks[target]] = [nextBlocks[target], nextBlocks[index]];
    onChange(nextBlocks);
  };

  const addBlock = (kind: TheoryBlockKind) => {
    onChange([...blocks, createTheoryBlock(kind)]);
  };

  const handleUpload = async (file: File, kind: 'image' | 'attachment') => {
    setUploadingKind(kind);
    try {
      const url = await onUploadFile(file);
      if (!url) return;
      if (kind === 'image') {
        onImagesChange([...images, { url, alt: file.name || 'Ảnh minh họa bài học' }]);
      } else {
        onAttachmentsChange([
          ...attachments,
          {
            url,
            name: file.name || 'Tệp đính kèm',
            type: file.type || 'application/octet-stream',
          },
        ]);
      }
    } finally {
      setUploadingKind(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Nội dung lý thuyết</h3>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Soạn trực tiếp từng khối nội dung. Học viên sẽ thấy đúng định dạng này.
            </p>
          </div>
          <span className="text-xs text-slate-400">{blocks.length} khối</span>
        </div>

        {blocks.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
            <p className="text-[13px] text-slate-500">
              Chưa có nội dung. Chọn loại khối bên dưới để bắt đầu viết.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {blocks.map((block, index) => {
              const kind = getTheoryBlockKind(block);
              const canMoveUp = index > 0;
              const canMoveDown = index < blocks.length - 1;

              return (
                <div
                  key={block.id}
                  role="group"
                  aria-label={`Khối ${index + 1}: ${THEORY_BLOCK_KIND_LABELS[kind]}`}
                  className="group px-3 py-2.5"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-400">{index + 1}</span>
                    <div className="flex items-center gap-0.5">
                      <select
                        aria-label={`Kiểu khối ${index + 1}`}
                        value={kind}
                        onChange={(event) =>
                          updateBlock(
                            index,
                            changeTheoryBlockKind(block, event.target.value as TheoryBlockKind),
                          )
                        }
                        className="h-7 rounded-md border border-transparent bg-transparent px-1.5 text-xs text-slate-500 outline-none transition hover:border-slate-200 hover:bg-slate-50 focus:border-[#1447e6] focus:bg-white"
                      >
                        {BLOCK_KINDS.map((item) => (
                          <option key={item} value={item}>
                            {THEORY_BLOCK_KIND_LABELS[item]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => moveBlock(index, 'up')}
                        disabled={!canMoveUp}
                        aria-label="Di chuyển khối lên"
                        title="Di chuyển khối lên"
                        className={BLOCK_ACTION_CLASS}
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(index, 'down')}
                        disabled={!canMoveDown}
                        aria-label="Di chuyển khối xuống"
                        title="Di chuyển khối xuống"
                        className={BLOCK_ACTION_CLASS}
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(index)}
                        aria-label="Xóa khối"
                        title="Xóa khối"
                        className={cn(BLOCK_ACTION_CLASS, 'hover:bg-rose-50 hover:text-rose-600')}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {block.type === 'paragraph' && (
                    <textarea
                      aria-label={`Nội dung khối ${index + 1}`}
                      rows={2}
                      value={block.text}
                      onChange={(event) =>
                        updateBlock(index, { ...block, text: event.target.value })
                      }
                      placeholder="Nhập đoạn văn..."
                      className={cn(
                        FIELD_BASE,
                        'field-sizing-content min-h-12 resize-y rounded-md px-1 py-1 text-[15px] leading-7',
                      )}
                    />
                  )}

                  {block.type === 'heading' && (
                    <input
                      type="text"
                      aria-label={`Nội dung khối ${index + 1}`}
                      value={block.text}
                      onChange={(event) =>
                        updateBlock(index, { ...block, text: event.target.value })
                      }
                      placeholder={block.level === 2 ? 'Tiêu đề mục...' : 'Tiêu đề phụ...'}
                      className={cn(
                        FIELD_BASE,
                        'rounded-md px-1 py-1 font-semibold tracking-tight',
                        block.level === 2 ? 'text-xl' : 'text-base',
                      )}
                    />
                  )}

                  {block.type === 'quote' && (
                    <textarea
                      aria-label={`Nội dung khối ${index + 1}`}
                      rows={2}
                      value={block.text}
                      onChange={(event) =>
                        updateBlock(index, { ...block, text: event.target.value })
                      }
                      placeholder="Nhập nội dung trích dẫn..."
                      className={cn(
                        FIELD_BASE,
                        'field-sizing-content min-h-12 resize-y rounded-r-md border-l-2 border-slate-300 bg-slate-50/60 py-1 pr-2 pl-3 text-[15px] leading-7 text-slate-600',
                      )}
                    />
                  )}

                  {block.type === 'code' && (
                    <textarea
                      aria-label={`Nội dung khối ${index + 1}`}
                      rows={4}
                      value={block.text}
                      onChange={(event) =>
                        updateBlock(index, { ...block, text: event.target.value })
                      }
                      placeholder="Nhập mã hoặc nội dung cần giữ nguyên định dạng..."
                      spellCheck={false}
                      className={cn(
                        FIELD_BASE,
                        'resize-y rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[13px] leading-6',
                      )}
                    />
                  )}

                  {(block.type === 'bullet_list' || block.type === 'numbered_list') && (
                    <div className="space-y-1.5">
                      {block.items.map((item, itemIndex) => (
                        <div key={itemIndex} className="flex items-center gap-2">
                          <span className="w-5 shrink-0 text-center text-sm text-slate-400 select-none">
                            {block.type === 'numbered_list' ? `${itemIndex + 1}.` : '•'}
                          </span>
                          <input
                            type="text"
                            aria-label={`Mục ${itemIndex + 1} của khối ${index + 1}`}
                            value={item}
                            onChange={(event) => {
                              const items = [...block.items];
                              items[itemIndex] = event.target.value;
                              updateBlock(index, { ...block, items });
                            }}
                            placeholder="Nhập nội dung..."
                            className={cn(
                              FIELD_BASE,
                              'h-9 flex-1 rounded-md border border-slate-200 px-2.5 text-[15px] focus:border-[#1447e6]',
                            )}
                          />
                          {block.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const items = block.items.filter((_, idx) => idx !== itemIndex);
                                updateBlock(index, { ...block, items });
                              }}
                              aria-label={`Xóa mục ${itemIndex + 1}`}
                              title="Xóa mục"
                              className={cn(
                                BLOCK_ACTION_CLASS,
                                'hover:bg-rose-50 hover:text-rose-600',
                              )}
                            >
                              <X className="size-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(index, { ...block, items: [...block.items, ''] })
                        }
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                      >
                        <Plus className="size-3.5" />
                        Thêm mục
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-slate-500">Thêm khối:</span>
          {BLOCK_KINDS.map((kind) => {
            const KindIcon = BLOCK_KIND_ICONS[kind];
            return (
              <button
                key={kind}
                type="button"
                onClick={() => addBlock(kind)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <KindIcon className="size-3.5 text-slate-400" aria-hidden="true" />
                {THEORY_BLOCK_KIND_LABELS[kind]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 border-t border-slate-200 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-[13px] font-semibold text-slate-900">Ảnh minh họa</h4>
            <p className="text-xs text-slate-500">Hiển thị bên dưới nội dung lý thuyết.</p>
          </div>
          <label
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50',
              isUploading && 'pointer-events-none opacity-50',
            )}
          >
            {uploadingKind === 'image' ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ImageIcon className="size-3.5" aria-hidden="true" />
            )}
            {uploadingKind === 'image' ? 'Đang tải...' : 'Thêm ảnh'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              disabled={isUploading}
              aria-label="Thêm ảnh minh họa"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void handleUpload(file, 'image');
                }
                event.target.value = '';
              }}
            />
          </label>
        </div>

        {images.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {images.map((image, index) => (
              <div
                key={`${image.url}-${index}`}
                className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2"
              >
                <img
                  src={image.url}
                  alt={image.alt || 'Ảnh minh họa bài học'}
                  className="size-12 shrink-0 rounded-md border border-slate-200 object-cover"
                />
                <p className="min-w-0 flex-1 truncate text-xs text-slate-600">
                  {image.alt || 'Ảnh minh họa'}
                </p>
                <button
                  type="button"
                  onClick={() => onImagesChange(images.filter((_, idx) => idx !== index))}
                  aria-label={`Xóa ảnh ${index + 1}`}
                  title="Xóa ảnh"
                  className={cn(BLOCK_ACTION_CLASS, 'hover:bg-rose-50 hover:text-rose-600')}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div>
            <h4 className="text-[13px] font-semibold text-slate-900">Tệp đính kèm</h4>
            <p className="text-xs text-slate-500">
              Video, âm thanh, tài liệu hoặc ảnh bổ sung cho bài học.
            </p>
          </div>
          <label
            className={cn(
              'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50',
              isUploading && 'pointer-events-none opacity-50',
            )}
          >
            {uploadingKind === 'attachment' ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="size-3.5" aria-hidden="true" />
            )}
            {uploadingKind === 'attachment' ? 'Đang tải...' : 'Thêm tệp'}
            <input
              type="file"
              accept="video/*,audio/*,image/*,.pdf,.doc,.docx,.ppt,.pptx"
              className="hidden"
              disabled={isUploading}
              aria-label="Thêm tệp đính kèm"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void handleUpload(file, 'attachment');
                }
                event.target.value = '';
              }}
            />
          </label>
        </div>

        {attachments.length > 0 && (
          <ul className="space-y-1.5">
            {attachments.map((file, index) => (
              <li
                key={`${file.url}-${index}`}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2"
              >
                <FileText className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-xs text-slate-700">{file.name}</span>
                <button
                  type="button"
                  onClick={() => onAttachmentsChange(attachments.filter((_, idx) => idx !== index))}
                  aria-label={`Xóa tệp ${index + 1}`}
                  title="Xóa tệp"
                  className={cn(BLOCK_ACTION_CLASS, 'hover:bg-rose-50 hover:text-rose-600')}
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
