import { Link, useParams } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Loader2,
  Quote,
  RefreshCw,
  RotateCcw,
  Lightbulb,
  Target,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { getApiError } from '@/core/api/client';
import { cn } from '@/core/utils/cn';
import { useDebateSession, useRetryDebateSession } from '../api/debate';
import { DebateScoreCard } from '../components/DebateScoreCard';
import {
  PHASE_LABELS,
  SESSION_STATUS_LABELS,
  SIDE_LABELS,
  type DebateSession,
  type DebateTurn,
} from '../types';

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function XpNotice({ session }: { session: DebateSession }) {
  const report = session.report;
  const xp = report?.xp;
  const awarded = xp?.awarded ?? session.xp_awarded ?? 0;
  const reason = xp?.reason;

  if (awarded > 0) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Award className="size-4" strokeWidth={1.8} aria-hidden="true" />
          +{awarded} XP
        </div>
        <p className="mt-1 text-xs leading-relaxed">
          {xp?.base ? `Mức thưởng cơ bản ${xp.base} XP` : 'Đã cộng XP cho phiên hợp lệ.'}
          {session.xp_awarded_at ? ` · ${formatDateTime(session.xp_awarded_at)}` : ''}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-700">
      <div className="flex items-center gap-2 text-sm font-bold">
        <Award className="size-4" aria-hidden="true" />
        0 XP
      </div>
      <p className="mt-1 text-xs leading-relaxed">
        {reason ?? 'Phiên này chưa đủ điều kiện nhận XP.'}
      </p>
      {xp?.reason_code === 'daily_limit' ? (
        <p className="mt-1 text-xs text-slate-500">
          Bạn đã đạt giới hạn số phiên nhận XP trong hôm nay; các phiên tiếp theo vẫn có báo cáo đầy
          đủ.
        </p>
      ) : null}
    </div>
  );
}

function TranscriptList({ session }: { session: DebateSession }) {
  const turns = [...session.turns].sort((a, b) => a.turn_index - b.turn_index);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="font-display text-base font-semibold text-slate-900">Bản ghi hội thoại</h2>
      <div className="mt-3 space-y-3">
        {turns.map((turn: DebateTurn) => {
          const isLearner = turn.speaker === 'learner';
          return (
            <article
              key={turn.turn_index}
              className={cn(
                'rounded-xl border p-3.5',
                isLearner ? 'border-brand-100 bg-brand-50/40' : 'border-slate-200 bg-slate-50/60',
              )}
            >
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                <span className="text-slate-800">
                  Lượt {turn.turn_index} · {isLearner ? 'Bạn' : 'AI đối thủ'} ·{' '}
                  {PHASE_LABELS[turn.phase]} · {SIDE_LABELS[turn.side]}
                </span>
                {turn.status === 'skipped' ? (
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-slate-700">Bỏ trống</span>
                ) : null}
                {turn.was_overtime ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">Quá giờ</span>
                ) : null}
                {turn.duration_seconds !== null && Number.isFinite(turn.duration_seconds) ? (
                  <span>{turn.duration_seconds}s</span>
                ) : null}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
                {turn.status === 'skipped'
                  ? 'Không có nội dung được nộp cho lượt này.'
                  : turn.content ?? 'Không có nội dung.'}
              </p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function DebateReviewPage() {
  const { id = '' } = useParams<{ id: string }>();
  const sessionQuery = useDebateSession(id);
  const retryMutation = useRetryDebateSession();
  const session = sessionQuery.data;

  const handleRetry = async () => {
    try {
      await retryMutation.mutateAsync(id);
    } catch (error) {
      const message = getApiError(error, 'Không thể gửi lại phiên chấm điểm.').message;
      window.alert(message);
    }
  };

  if (sessionQuery.isLoading) {
    return (
      <StudentPageLayout active="/practice/setup" title="Kết quả phản biện" maxWidth="max-w-5xl">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Đang tải kết quả phiên phản biện...
        </div>
      </StudentPageLayout>
    );
  }

  if (sessionQuery.isError || !session) {
    return (
      <StudentPageLayout active="/practice/setup" title="Kết quả phản biện" maxWidth="max-w-5xl">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          Không thể tải báo cáo phiên phản biện này.
          <div className="mt-2">
            <Link to="/practice/debate/history" className="font-semibold underline">
              Về lịch sử phản biện
            </Link>
          </div>
        </div>
      </StudentPageLayout>
    );
  }

  if (session.status === 'judging') {
    return (
      <StudentPageLayout active="/practice/setup" title="Kết quả phản biện" maxWidth="max-w-5xl">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Loader2 className="mx-auto size-8 animate-spin text-brand-600" aria-hidden="true" />
          <h1 className="font-display mt-3 text-xl font-semibold text-slate-900">
            AI đang phân tích phiên tranh biện...
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hệ thống đang chấm 4 tiêu chí và kiểm tra trích dẫn. Trang sẽ tự cập nhật khi có kết quả.
          </p>
        </div>
      </StudentPageLayout>
    );
  }

  if (session.status === 'failed') {
    return (
      <StudentPageLayout active="/practice/setup" title="Kết quả phản biện" maxWidth="max-w-5xl">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h1 className="font-display text-xl font-semibold text-rose-900">
                Chấm điểm phiên tranh biện thất bại
              </h1>
              <p className="mt-1 text-sm text-rose-800">
                {session.error_message ?? 'AI chưa thể chấm điểm phiên này. Vui lòng thử lại.'}
              </p>
              <button
                type="button"
                onClick={() => void handleRetry()}
                disabled={retryMutation.isPending}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {retryMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="size-4" aria-hidden="true" />
                )}
                Chấm lại
              </button>
            </div>
          </div>
        </div>
      </StudentPageLayout>
    );
  }

  if (session.status !== 'completed' || !session.report) {
    return (
      <StudentPageLayout active="/practice/setup" title="Kết quả phản biện" maxWidth="max-w-5xl">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="font-display text-xl font-semibold text-slate-900">
            {SESSION_STATUS_LABELS[session.status]}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Phiên này chưa có báo cáo chấm điểm hoàn chỉnh.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to={`/practice/debate/${session.id}`}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700"
            >
              Mở phiên tranh biện
            </Link>
            <Link
              to="/practice/debate/history"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Về lịch sử
            </Link>
          </div>
        </div>
      </StudentPageLayout>
    );
  }

  const report = session.report;

  return (
    <StudentPageLayout active="/practice/setup" title="Kết quả phản biện" maxWidth="max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/practice/debate/history"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Lịch sử phản biện
        </Link>
        <span className="text-xs text-slate-500">{formatDateTime(session.completed_at)}</span>
      </div>

      <header className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">
            {session.language === 'vi' ? 'Tiếng Việt' : 'English'}
          </span>
          <span
            className={cn(
              'rounded-full px-2.5 py-1',
              session.learner_side === 'pro'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-rose-100 text-rose-800',
            )}
          >
            Phe của bạn: {SIDE_LABELS[session.learner_side]}
          </span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">Hoàn thành</span>
        </div>
        <h1 className="font-display mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          {session.topic_text}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Báo cáo luyện tập · Không tuyên bố thắng/thua
        </p>
      </header>

      <div className="space-y-5">
        <DebateScoreCard report={report} />

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-display flex items-center gap-2 text-base font-semibold text-slate-900">
            <CheckCircle2 className="size-4 text-brand-600" aria-hidden="true" />
            Tổng quan
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">{report.summary}</p>
        </section>

        <div className="grid gap-4 md:grid-cols-3">
          <section className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
            <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-emerald-800">
              <TrendingUp className="size-4" aria-hidden="true" />
              Điểm mạnh
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {report.strengths.length > 0 ? (
                report.strengths.map((item, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-500">Chưa có ghi nhận.</li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm">
            <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-amber-800">
              <Target className="size-4" aria-hidden="true" />
              Cần cải thiện
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {report.improvements.length > 0 ? (
                report.improvements.map((item, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{item}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-500">Chưa có ghi nhận.</li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-brand-100 bg-white p-4 shadow-sm">
            <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-brand-800">
              <Lightbulb className="size-4" strokeWidth={1.8} aria-hidden="true" />
              Gợi ý hành động
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
              {report.actionable_tips.length > 0 ? (
                report.actionable_tips.map((item, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span>{item}</span>
                  </li>
                ))
              ) : (
                <li className="text-slate-500">Chưa có ghi nhận.</li>
              )}
            </ul>
          </section>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-display flex items-center gap-2 text-base font-semibold text-slate-900">
                <Quote className="size-4 text-brand-600" aria-hidden="true" />
                Nhận xét từng lượt
              </h2>
              {report.turn_comments.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {report.turn_comments.map((comment, index) => (
                    <article key={index} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <span className="rounded-full bg-white px-2 py-0.5 ring-1 ring-slate-200">
                          Lượt {comment.turn_index}
                        </span>
                      </div>
                      <blockquote className="mt-2 border-l-2 border-brand-300 pl-3 text-sm text-slate-700 italic">
                        “{comment.quote}”
                      </blockquote>
                      <p className="mt-2 text-sm text-slate-800">{comment.highlight}</p>
                      <p className="mt-1 text-sm text-slate-600">Gợi ý: {comment.suggestion}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">Chưa có nhận xét lượt nào.</p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-display flex items-center gap-2 text-base font-semibold text-slate-900">
                <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
                Ngụy biện / lỗi lập luận
              </h2>
              {report.fallacies.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {report.fallacies.map((fallacy, index) => (
                    <article key={index} className="rounded-xl border border-amber-100 bg-amber-50/40 p-3.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="rounded-full bg-white px-2 py-0.5 text-amber-800 ring-1 ring-amber-200">
                          Lượt {fallacy.turn_index}
                        </span>
                        <span className="text-amber-900">{fallacy.type}</span>
                      </div>
                      <blockquote className="mt-2 border-l-2 border-amber-300 pl-3 text-sm text-slate-700 italic">
                        “{fallacy.quote}”
                      </blockquote>
                      <p className="mt-2 text-sm text-slate-800">{fallacy.explanation}</p>
                      <p className="mt-1 text-sm text-slate-600">Cách sửa: {fallacy.fix}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">Không phát hiện ngụy biện rõ rệt.</p>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <XpNotice session={session} />

            <section className="rounded-2xl border border-brand-100 bg-brand-50/50 p-4">
              <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-brand-900">
                <RefreshCw className="size-4" aria-hidden="true" />
                Gợi ý diễn đạt mạnh hơn
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {report.rewrite_suggestion || 'Chưa có gợi ý viết lại.'}
              </p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Clock className="size-4 text-brand-600" aria-hidden="true" />
                Quản lý thời gian
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {report.time_management_comment || 'Chưa có nhận xét.'}
              </p>
            </section>

            <Link
              to="/practice/setup/debate"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-2"
            >
              Luyện phiên mới
            </Link>
            <Link
              to="/practice/debate/history"
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Xem lịch sử
            </Link>
          </aside>
        </div>

        <TranscriptList session={session} />

        <footer className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
          <p>{report.rubric_note}</p>
          <p className="mt-1">
            Rubric {report.rubric_version ?? session.rubric_version ?? '—'} · Prompt{' '}
            {report.prompt_version ?? session.prompt_version ?? '—'} · Model{' '}
            {report.judge_model ?? session.judge_model ?? '—'}
            {report.invalid_quotes_dropped > 0
              ? ` · Đã lọc ${report.invalid_quotes_dropped} trích dẫn không khớp`
              : ''}
          </p>
        </footer>
      </div>
    </StudentPageLayout>
  );
}
