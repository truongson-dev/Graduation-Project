import { cn } from 'cn';
import type { LessonType } from '../../api/adminCurriculum';
import { LESSON_TYPE_META } from '../curriculumMeta';

const ORDERED_TYPES: LessonType[] = ['theory', 'quiz', 'writing', 'video', 'postcard', 'document'];

export function LessonTypePicker({
  value,
  onChange,
  legend = 'Loại bài học',
  disabled = false,
}: {
  value: LessonType;
  onChange: (type: LessonType) => void;
  legend?: string;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-1.5 text-[13px] font-medium text-slate-700">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ORDERED_TYPES.map((type) => {
          const meta = LESSON_TYPE_META[type];
          const Icon = meta.Icon;
          const active = value === type;
          return (
            <button
              key={type}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(type)}
              className={cn(
                'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-left text-[13px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-blue-600/25 disabled:opacity-50',
                active
                  ? 'border-[#1447e6] bg-[#f5f8ff] text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900',
              )}
            >
              <Icon
                className={cn('size-4 shrink-0', active ? 'text-[#1447e6]' : 'text-slate-400')}
                aria-hidden="true"
              />
              <span className="truncate">{meta.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
