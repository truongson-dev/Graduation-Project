import { useState } from 'react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { ArrowRight, PlayCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import type {
  StudentDashboardCourseProgress,
  StudentDashboardNextLesson,
  StudentDashboardSectionProgress,
} from '../../api/useStudentDashboard';

interface CourseSectionProgressCardProps {
  courses: StudentDashboardCourseProgress[];
  nextLesson: StudentDashboardNextLesson | null;
}

const sectionChartConfig = {
  percentage: {
    label: 'Hoàn thành',
    color: '#007d79',
  },
} satisfies ChartConfig;

function statusFill(status: string): string {
  if (status === 'complete') return 'var(--color-brand-600)';
  if (status === 'current') return 'var(--color-aqua-400)';
  return '#cbd5e1';
}

export function CourseSectionProgressCard({ courses, nextLesson }: CourseSectionProgressCardProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>(courses[0]?.slug ?? '');

  const activeCourse = courses.find((course) => course.slug === selectedSlug) ?? courses[0] ?? null;

  const sectionChartData = (activeCourse?.sections ?? []).map((sec) => ({
    ...sec,
    shortTitle: sec.title.length > 22 ? `${sec.title.slice(0, 20)}…` : sec.title,
  }));

  const nextLessonUrl = nextLesson
    ? `/courses/${nextLesson.course_slug}/learn/lesson?lesson=${nextLesson.lesson_id}`
    : activeCourse
      ? `/courses/${activeCourse.slug}/learn`
      : '/courses';

  return (
    <Card className="flex flex-col justify-between rounded-2xl border border-line bg-white py-0 ring-0">
      <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="font-display text-lg font-semibold text-slate-900">
              Tiến độ khóa học
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-slate-500">
              {activeCourse
                ? `${activeCourse.title} · ${activeCourse.completed_sections}/${activeCourse.total_sections} chặng hoàn thành`
                : 'Theo dõi mức độ hoàn thành từng chặng học tập'}
            </CardDescription>
          </div>

          {courses.length > 1 && (
            <div role="group" aria-label="Chọn khóa học" className="flex flex-wrap gap-1.5">
              {courses.map((course) => {
                const selected = activeCourse?.slug === course.slug;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedSlug(course.slug)}
                    aria-pressed={selected}
                    className={`min-h-[36px] cursor-pointer rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-brand-600 bg-brand-50 text-brand-600'
                        : 'border-line bg-white text-slate-600 hover-fine:hover:bg-slate-50'
                    }`}
                  >
                    {course.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5 py-5 sm:px-6">
        {/* Next Lesson Callout */}
        {nextLesson && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50 px-4 py-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-brand-800">
                Bài học tiếp theo · +{nextLesson.xp_reward} XP
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {nextLesson.lesson_title}
              </p>
              <p className="text-xs text-slate-600">{nextLesson.section_title}</p>
            </div>

            <Link
              to={nextLessonUrl}
              className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl sm:w-auto bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover-fine:hover:bg-primary-2 active:scale-[0.985]"
            >
              <PlayCircle className="size-4" aria-hidden="true" />
              Học bài tiếp theo
            </Link>
          </div>
        )}

        {!activeCourse || sectionChartData.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-brand-50 px-6 py-8 text-center">
            <p className="text-sm font-semibold text-slate-900">Chưa có khóa học đang mở</p>
            <p className="mt-1 text-xs text-slate-500">
              Khám phá danh mục khóa học kỹ năng mềm để bắt đầu học.
            </p>
            <Link
              to="/courses"
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
            >
              Mở danh mục khóa học
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <ChartContainer
              config={sectionChartConfig}
              className="w-full aspect-auto"
              style={{ height: `${Math.max(180, sectionChartData.length * 44)}px` }}
            >
              <BarChart
                data={sectionChartData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
              >
                <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="shortTitle"
                  width={136}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const sec = payload[0]?.payload as StudentDashboardSectionProgress;
                    return (
                      <div className="min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
                        <p className="font-semibold text-slate-900">{sec.title}</p>
                        <div className="mt-1.5 space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Hoàn thành</span>
                            <span className="font-semibold text-slate-900">
                              {sec.completed}/{sec.total} bài ({sec.percentage}%)
                            </span>
                          </div>
                          {sec.average_best_score !== null && (
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-500">Điểm cao nhất TB</span>
                              <span className="font-semibold text-brand-800">
                                {sec.average_best_score}/100
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="percentage"
                  radius={[0, 6, 6, 0]}
                  barSize={18}
                  background={{ fill: '#f1f5f9', radius: 6 }}
                >
                  {sectionChartData.map((entry) => (
                    <Cell key={entry.id} fill={statusFill(entry.status)} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-brand-600" /> Đã xong
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-aqua-400" /> Đang học
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-xs bg-slate-300" /> Chưa mở
                </span>
              </div>
              <Link
                to={`/courses/${activeCourse.slug}/learn`}
                className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
              >
                Mở khóa học <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
