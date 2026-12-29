import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Globe,
  Loader2,
  ShieldCheck,
  Shuffle,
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
      const responseData = (error as { response?: { data?: { active_session_id?: string } } })
        ?.response?.data;
      if (responseData?.active_session_id) {
        setActiveSessionId(responseData.active_session_id);
      }
      setErrorMessage(apiError.message);
    }
  };

  const header = (
    <header className="mb-4 flex items-center gap-3">
      <PageBackButton to="/practice/setup" label="Các chế độ luyện tập" />
      <h1 className="font-display text-2xl font-semibold text-foreground">Phản biện với AI</h1>
    </header>
  );

  if (configQuery.isLoading) {
    return (
      <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-none">
        {header}
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Đang tải cấu hình phiên tranh biện...
        </div>
      </StudentPageLayout>
    );
  }

  if (configQuery.isError || !config) {
    return (
      <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-none">
        {header}
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700"
        >
          Không thể tải cấu hình phản biện. Vui lòng thử lại sau.
        </div>
      </StudentPageLayout>
    );
  }

  return (
    <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-none">
      {header}

      {!config.enabled ? (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          Phản biện với AI đang tạm thời tắt. Vui lòng quay lại sau.
        </div>
      ) : null}

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-stretch"
      >
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-slate-900">Chủ đề tranh biện</h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                id="debate-language-label"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600"
              >
                <Globe className="size-4 text-slate-500" strokeWidth={1.8} aria-hidden="true" />
                Ngôn ngữ
              </span>
              <div
                className="inline-flex rounded-xl bg-slate-100 p-1"
                role="radiogroup"
                aria-labelledby="debate-language-label"
              >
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
                      'min-h-9 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-600',
                      language === item
                        ? 'bg-white text-brand-800 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    {item === 'vi' ? 'Tiếng Việt' : 'English'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
              role="tablist"
              aria-label="Nguồn chủ đề"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'bank'}
                onClick={() => {
                  setMode('bank');
                  setErrorMessage(null);
                }}
                className={cn(
                  'min-h-9 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand-600',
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
                  'min-h-9 rounded-lg px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand-600',
                  mode === 'custom' ? 'bg-white text-brand-800 shadow-xs' : 'text-slate-600',
                )}
              >
                Tự nhập
              </button>
            </div>
            <p className="text-xs text-slate-500">
              {mode === 'bank'
                ? 'Chọn một chủ đề bạn muốn tranh luận.'
                : `Nhập mệnh đề từ ${minTopicChars}–${maxTopicChars} ký tự.`}
            </p>
          </div>

          {mode === 'bank' ? (
            <div className="mt-3 space-y-2.5">
              <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
                <div className="flex min-w-0 gap-2">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Tìm chủ đề..."
                    aria-label="Tìm chủ đề"
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
                  />
                  <button
                    type="button"
                    onClick={selectRandomTopic}
                    disabled={topics.length === 0}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 text-sm font-semibold text-brand-800 hover:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Shuffle className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    Ngẫu nhiên
                  </button>
                </div>
                <div className="grid min-w-0 grid-cols-2 gap-2">
                  <select
                    value={difficulty}
                    onChange={(event) => setDifficulty(event.target.value)}
                    aria-label="Lọc độ khó"
                    className="min-h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm"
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
                    className="min-h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="">Mọi danh mục</option>
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {topicsQuery.isLoading ? (
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-4 text-sm text-slate-500">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Đang tải kho chủ đề...
                </div>
              ) : topicsQuery.isError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                >
                  Không thể tải kho chủ đề. Vui lòng thử lại.
                </div>
              ) : topics.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-200 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700">
                      Không tìm thấy chủ đề phù hợp
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Thử bộ lọc khác hoặc tự nhập chủ đề.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('custom');
                      setErrorMessage(null);
                    }}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    Tự nhập chủ đề <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <ul
                  className="grid max-h-[260px] gap-2 overflow-y-auto pr-1 sm:max-h-[320px] xl:max-h-[clamp(96px,calc(100dvh-535px),320px)]"
                  aria-label="Danh sách chủ đề"
                >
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
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                  {topic.description}
                                </p>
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
                rows={3}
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

          <section className="mt-4 border-t border-slate-200 pt-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Quan điểm của bạn
            </h2>
            <p className="mt-1 text-xs text-slate-500">AI sẽ lập luận cho phe còn lại.</p>
            <div
              className="mt-2.5 grid gap-3 sm:grid-cols-2"
              role="radiogroup"
              aria-label="Phe của người học"
            >
              <label
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                  side === 'pro'
                    ? 'border-brand-400 bg-brand-50/70'
                    : 'border-slate-200 hover:border-slate-300',
                )}
              >
                <input
                  type="radio"
                  name="debate-side"
                  value="pro"
                  checked={side === 'pro'}
                  onChange={() => setSide('pro')}
                  className="mt-1 accent-brand-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-900">Ủng hộ (Pro)</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                    Bảo vệ mệnh đề đã chọn.
                  </span>
                </span>
              </label>
              <label
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors',
                  side === 'con'
                    ? 'border-brand-400 bg-brand-50/70'
                    : 'border-slate-200 hover:border-slate-300',
                )}
              >
                <input
                  type="radio"
                  name="debate-side"
                  value="con"
                  checked={side === 'con'}
                  onChange={() => setSide('con')}
                  className="mt-1 accent-brand-600"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-900">Phản đối (Con)</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                    Đưa ra lập luận phản bác mệnh đề.
                  </span>
                </span>
              </label>
            </div>
          </section>
        </section>

        <aside className="min-w-0 space-y-3 xl:flex xl:flex-col xl:gap-3 xl:space-y-0">
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Phiên của bạn</h2>
            <div className="mt-2 rounded-xl bg-brand-50/70 px-3 py-2">
              <p className="text-xs font-medium text-brand-700">Chủ đề</p>
              <p className="mt-0.5 line-clamp-2 break-words text-sm font-semibold leading-snug text-slate-900">
                {mode === 'bank'
                  ? (selectedTopic?.title ?? 'Chưa chọn chủ đề')
                  : trimmedCustom || 'Chưa nhập chủ đề'}
              </p>
            </div>
            <dl className="mt-2 space-y-1 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Ngôn ngữ</dt>
                <dd className="font-semibold text-slate-800">
                  {language === 'vi' ? 'Tiếng Việt' : 'English'}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Phe của bạn</dt>
                <dd className="font-semibold text-slate-800">{SIDE_LABELS[side]}</dd>
              </div>
            </dl>
            {errorMessage ? (
              <div role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
                {activeSessionId ? (
                  <Link
                    to={`/practice/debate/${activeSessionId}`}
                    className="mt-2 inline-flex min-h-9 items-center gap-1.5 font-semibold text-rose-800 hover:underline"
                  >
                    Tiếp tục phiên đang mở <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>
            ) : null}
            <button
              type="submit"
              disabled={!config.enabled || createMutation.isPending}
              className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Bắt đầu phản biện
              {createMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </section>

          <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 xl:flex-1">
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-slate-900">
              <Clock className="size-4 text-brand-600" strokeWidth={1.8} aria-hidden="true" />
              Thể thức phản biện
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {config.timer.text.prep_seconds}s chuẩn bị · {config.script.length} lượt tranh biện
            </p>
            <ol className="mt-2 divide-y divide-slate-100">
              {config.script.map((turn) => (
                <li
                  key={turn.index}
                  className="flex items-center justify-between gap-2 py-1 text-xs"
                >
                  <span className="font-medium text-slate-800">
                    {turn.index}. {PHASE_LABELS[turn.phase]}
                  </span>
                  <span className="text-right text-slate-500">
                    {SIDE_LABELS[turn.side]} · {Math.floor(turn.duration_seconds / 60)} phút
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </form>
    </StudentPageLayout>
  );
}
