import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Loader2,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Swords,
} from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { PageBackButton } from '@/components/layout/PageBackButton';
import { getApiError } from '@/core/api/client';
import { cn } from '@/core/utils/cn';
import { useCreateDebateSession, useDebateConfig, useDebateTopics } from '../api/debate';
import {
  DIFFICULTY_LABELS,
  PHASE_LABELS,
  SIDE_LABELS,
  type DebateDifficulty,
  type DebateLanguage,
  type DebateSide,
  type DebateTopic,
} from '../types';

export function DebateSetupPage() {
  const navigate = useNavigate();
  const configQuery = useDebateConfig();
  const [language, setLanguage] = useState<DebateLanguage>('vi');
  const [mode, setMode] = useState<'bank' | 'custom'>('bank');
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [customTopic, setCustomTopic] = useState('');
  const [side, setSide] = useState<DebateSide>('pro');
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<string>('');
  const [category, setCategory] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const topicsQuery = useDebateTopics({
    language,
    per_page: 50,
    ...(search.trim() !== '' ? { q: search.trim() } : {}),
    ...(difficulty !== '' ? { difficulty } : {}),
    ...(category !== '' ? { category } : {}),
  });
  const createMutation = useCreateDebateSession();
  const config = configQuery.data;
  const topics = topicsQuery.data?.data ?? [];

  const categories = useMemo(() => {
    const all = topicsQuery.data?.data ?? [];
    return Array.from(new Set(all.map((topic) => topic.category).filter(Boolean))) as string[];
  }, [topicsQuery.data?.data]);

  const selectedTopic = useMemo(
    () => topics.find((topic) => topic.id === selectedTopicId) ?? null,
    [topics, selectedTopicId],
  );

  const minTopicChars = config?.limits.min_topic_chars ?? 10;
  const maxTopicChars = config?.limits.max_topic_chars ?? 200;
  const trimmedCustom = customTopic.trim();

  const selectRandomTopic = () => {
    if (topics.length === 0) return;
    const picked = topics[Math.floor(Math.random() * topics.length)];
    setMode('bank');
    setSelectedTopicId(picked.id);
    setErrorMessage(null);
  };

  const validate = (): string | null => {
    if (mode === 'bank') {
      if (selectedTopicId === null) {
        return 'Vui lòng chọn một chủ đề từ kho hoặc nhập chủ đề tự nhập.';
      }
      if (selectedTopic && selectedTopic.language !== language) {
        return 'Chủ đề đã chọn không đúng ngôn ngữ của phiên.';
      }
      return null;
    }

    if (trimmedCustom.length < minTopicChars || trimmedCustom.length > maxTopicChars) {
      return `Chủ đề tranh biện phải có từ ${minTopicChars} đến ${maxTopicChars} ký tự.`;
    }

    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setActiveSessionId(null);

    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    try {
      const session = await createMutation.mutateAsync({
        language,
        side,
        ...(mode === 'bank'
          ? { topic_id: selectedTopicId ?? undefined }
          : { topic_text: trimmedCustom }),
      });
      navigate(`/practice/debate/${session.id}`);
    } catch (error) {
      const apiError = getApiError(error, 'Không thể tạo phiên tranh biện. Vui lòng thử lại.');
      const responseData = (
        error as { response?: { data?: { active_session_id?: string } } }
      )?.response?.data;
      if (responseData?.active_session_id) {
        setActiveSessionId(responseData.active_session_id);
      }
      setErrorMessage(apiError.message);
    }
  };

  if (configQuery.isLoading) {
    return (
      <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-5xl">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Đang tải cấu hình phiên tranh biện...
        </div>
      </StudentPageLayout>
    );
  }

  if (configQuery.isError || !config) {
    return (
      <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-5xl">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          Không thể tải cấu hình phản biện. Vui lòng thử lại sau.
        </div>
      </StudentPageLayout>
    );
  }

  return (
    <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-6xl">
      <div className="mb-4">
        <PageBackButton to="/practice/setup" label="Các chế độ luyện tập" />
      </div>

      <header className="mb-5">
        <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Swords className="size-4" aria-hidden="true" />
          Luyện tư duy phản biện 1-1
        </div>
        <h1 className="font-display mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Phản biện với AI
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
          Chọn chủ đề và phe của bạn. AI sẽ giữ phe đối lập, phản biện trực tiếp qua 6 lượt rồi chấm
          điểm theo rubric 4 tiêu chí.
        </p>
      </header>

      {!config.enabled ? (
        <div role="alert" className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Phản biện với AI đang tạm thời tắt. Vui lòng quay lại sau.
        </div>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-display text-base font-semibold text-slate-900">1. Ngôn ngữ phiên</h2>
            <p className="mt-1 text-xs text-slate-500">Nội dung tranh luận và báo cáo sẽ viết bằng ngôn ngữ này.</p>
            <div className="mt-3 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1" role="radiogroup" aria-label="Ngôn ngữ phiên">
              {(['vi', 'en'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={language === item}
                  onClick={() => {
                    setLanguage(item);
                    setSelectedTopicId(null);
                    setErrorMessage(null);
                  }}
                  className={cn(
                    'min-h-9 rounded-lg px-4 text-sm font-semibold transition-colors',
                    language === item
                      ? 'bg-white text-brand-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  {item === 'vi' ? 'Tiếng Việt' : 'English'}
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">2. Chủ đề tranh biện</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Chọn từ kho chủ đề hoặc tự nhập mệnh đề ({minTopicChars}–{maxTopicChars} ký tự, được AI kiểm duyệt).
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1" role="tablist" aria-label="Nguồn chủ đề">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'bank'}
                  onClick={() => {
                    setMode('bank');
                    setErrorMessage(null);
                  }}
                  className={cn(
                    'min-h-8 rounded-lg px-3 text-xs font-semibold',
                    mode === 'bank' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-600',
                  )}
                >
                  Kho chủ đề
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'custom'}
                  onClick={() => {
                    setMode('custom');
                    setErrorMessage(null);
                  }}
                  className={cn(
                    'min-h-8 rounded-lg px-3 text-xs font-semibold',
                    mode === 'custom' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-600',
                  )}
                >
                  Tự nhập
                </button>
              </div>
            </div>

            {mode === 'bank' ? (
              <div className="mt-4 space-y-3">
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_150px_150px_auto]">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Tìm chủ đề..."
                    aria-label="Tìm chủ đề"
                    className="min-h-10 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                  />
                  <select
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                    aria-label="Lọc độ khó"
                    className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Mọi độ khó</option>
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    aria-label="Lọc danh mục"
                    className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Mọi danh mục</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={selectRandomTopic}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-100"
                  >
                    <Shuffle className="size-4" aria-hidden="true" />
                    Ngẫu nhiên
                  </button>
                </div>

                {topicsQuery.isLoading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Đang tải kho chủ đề...
                  </div>
                ) : topicsQuery.isError ? (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                    Không thể tải kho chủ đề. Vui lòng thử lại.
                  </div>
                ) : topics.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                    Không tìm thấy chủ đề phù hợp. Hãy thử bộ lọc khác hoặc tự nhập chủ đề.
                  </div>
                ) : (
                  <ul className="grid max-h-[420px] gap-2 overflow-y-auto pr-1" aria-label="Danh sách chủ đề">
                    {topics.map((topic: DebateTopic) => {
                      const selected = selectedTopicId === topic.id;
                      return (
                        <li key={topic.id}>
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => {
                              setSelectedTopicId(topic.id);
                              setErrorMessage(null);
                            }}
                            className={cn(
                              'w-full rounded-xl border p-3 text-left transition-colors',
                              selected
                                ? 'border-brand-400 bg-brand-50/70 ring-1 ring-brand-200'
                                : 'border-slate-200 bg-white hover:border-brand-200 hover:bg-slate-50/60',
                            )}
                          >
                            <div className="flex items-start gap-2.5">
                              <span
                                className={cn(
                                  'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border',
                                  selected
                                    ? 'border-brand-600 bg-brand-600 text-white'
                                    : 'border-slate-300 bg-white text-transparent',
                                )}
                              >
                                <Check className="size-3" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-slate-900">{topic.title}</p>
                                {topic.description ? (
                                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{topic.description}</p>
                                ) : null}
                                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                                  {topic.category ? (
                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                      {topic.category}
                                    </span>
                                  ) : null}
                                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                                    {DIFFICULTY_LABELS[topic.difficulty] ?? topic.difficulty}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ) : (
              <div className="mt-4">
                <label htmlFor="debate-custom-topic" className="text-sm font-semibold text-slate-800">
                  Chủ đề tự nhập
                </label>
                <textarea
                  id="debate-custom-topic"
                  value={customTopic}
                  onChange={(event) => setCustomTopic(event.target.value)}
                  rows={4}
                  placeholder={
                    language === 'en'
                      ? 'Enter a clear, debatable proposition in English...'
                      : 'Nhập một mệnh đề tranh biện rõ ràng, có thể tranh luận hai chiều...'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                />
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={cn(
                      trimmedCustom.length < minTopicChars || trimmedCustom.length > maxTopicChars
                        ? 'text-amber-700'
                        : 'text-slate-500',
                    )}
                  >
                    {trimmedCustom.length}/{maxTopicChars} ký tự (tối thiểu {minTopicChars})
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    Chủ đề tự nhập được kiểm duyệt tự động trước khi tạo phiên.
                  </span>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-display text-base font-semibold text-slate-900">3. Chọn phe của bạn</h2>
            <p className="mt-1 text-xs text-slate-500">AI sẽ luôn đóng vai đối thủ ở phe ngược lại.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Phe của người học">
              <label
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                  side === 'pro'
                    ? 'border-blue-300 bg-blue-50/60 ring-1 ring-blue-200'
                    : 'border-slate-200 hover:border-slate-300',
                )}
              >
                <input
                  type="radio"
                  name="debate-side"
                  value="pro"
                  checked={side === 'pro'}
                  onChange={() => setSide('pro')}
                  className="mt-1 accent-blue-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-900">Ủng hộ (Pro)</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                    Bạn bảo vệ mệnh đề; AI phản biện ở phe Phản đối (Con).
                  </span>
                </span>
              </label>
              <label
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                  side === 'con'
                    ? 'border-rose-300 bg-rose-50/60 ring-1 ring-rose-200'
                    : 'border-slate-200 hover:border-slate-300',
                )}
              >
                <input
                  type="radio"
                  name="debate-side"
                  value="con"
                  checked={side === 'con'}
                  onChange={() => setSide('con')}
                  className="mt-1 accent-rose-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-900">Phản đối (Con)</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                    Bạn phản bác mệnh đề; AI bảo vệ ở phe Ủng hộ (Pro).
                  </span>
                </span>
              </label>
            </div>
          </section>

          {errorMessage ? (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
              {activeSessionId ? (
                <Link
                  to={`/practice/debate/${activeSessionId}`}
                  className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-rose-800 ring-1 ring-rose-200 hover:bg-rose-100"
                >
                  Tiếp tục phiên đang mở <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-slate-900">
              <Clock className="size-4 text-brand-600" aria-hidden="true" />
              Khung 6 lượt
            </h2>
            <ul className="mt-3 space-y-2">
              {config.script.map((turn) => (
                <li
                  key={turn.index}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-slate-800">
                    Lượt {turn.index} · {PHASE_LABELS[turn.phase]}
                  </span>
                  <span className="text-slate-500">
                    {SIDE_LABELS[turn.side]} · {Math.floor(turn.duration_seconds / 60)} phút
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded-xl bg-brand-50/70 px-3 py-2 text-xs leading-relaxed text-brand-900">
              Chuẩn bị {config.timer.text.prep_seconds}s trước khi vào lượt 1. AI trả lời 80–120 từ
              (mở bài/phản biện) và 60–90 từ (kết luận).
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-slate-900">
              <Sparkles className="size-4 text-brand-600" aria-hidden="true" />
              Điểm & XP
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              4 tiêu chí × 25 điểm = 100 điểm. Hoàn thành hợp lệ nhận {config.xp.completion} XP, thêm{' '}
              {config.xp.bonus} XP nếu đạt từ {config.xp.bonus_threshold} điểm. Tối đa{' '}
              {config.xp.daily_max_sessions} phiên nhận XP mỗi ngày.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Đây là phiên luyện tập: hệ thống chấm chất lượng lập luận của bạn và không tuyên bố
              thắng/thua.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="font-display text-base font-semibold text-slate-900">Lựa chọn hiện tại</h2>
            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Ngôn ngữ</dt>
                <dd className="font-semibold text-slate-800">{language === 'vi' ? 'Tiếng Việt' : 'English'}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Phe của bạn</dt>
                <dd className="font-semibold text-slate-800">{SIDE_LABELS[side]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Chủ đề</dt>
                <dd className="max-w-[200px] text-right font-semibold text-slate-800">
                  {mode === 'bank'
                    ? selectedTopic?.title ?? 'Chưa chọn'
                    : trimmedCustom || 'Chưa nhập'}
                </dd>
              </div>
            </dl>
            <button
              type="submit"
              disabled={!config.enabled || createMutation.isPending}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Swords className="size-4" aria-hidden="true" />
              )}
              Bắt đầu phản biện
            </button>
          </section>
        </aside>
      </form>
    </StudentPageLayout>
  );
}
