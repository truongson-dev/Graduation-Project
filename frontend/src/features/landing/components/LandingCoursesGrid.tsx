import { Link } from 'react-router';
import { useLandingI18n } from '../i18n';
import { CourseCard, ComingSoonCard, type LandingCourseItem } from './LandingCourseCard';

const GUTTER_L = 'pl-[clamp(1.5rem,11vw,15rem)]';
const GUTTER_R = 'pr-[clamp(1.5rem,11vw,15rem)]';
const CARD_WIDTH = 'w-[280px] shrink-0 snap-start sm:w-[340px] lg:w-[400px] xl:w-[425px]';

export function LandingCoursesGrid({ mode = 'teaser' }: { mode?: 'teaser' | 'full' }) {
  const { t } = useLandingI18n();
  const isTeaser = mode === 'teaser';

  const courses: LandingCourseItem[] = [
    {
      id: 'presentation-confidence',
      slug: 'presentation-confidence',
      title: 'Thuyết trình tự tin',
      description:
        'Luyện cách mở đầu, trình bày ý tưởng mạch lạc và nói chuyện tự tin trước đám đông.',
      thumbnail_url: '/vn-students-classroom.png',
      thumbnail_position: '50% 52%',
      moduleCount: 6,
      isOpen: true,
    },
    {
      id: 'critical-thinking',
      slug: 'critical-thinking',
      title: 'Tư duy phản biện',
      description:
        'Biết đặt câu hỏi, phân tích thông tin và đưa ra quyết định có căn cứ.',
      thumbnail_url: '/vn-students-classroom.png',
      thumbnail_position: '22% 42%',
      moduleCount: 7,
      isOpen: true,
    },
    {
      id: 'communication-confidence',
      slug: 'communication-confidence',
      title: 'Giao tiếp tự tin',
      description:
        'Lắng nghe chủ động, diễn đạt rõ ràng và xây dựng kết nối tích cực trong học tập, công việc.',
      thumbnail_url: '/vn-students-classroom.png',
      thumbnail_position: '76% 44%',
      moduleCount: 7,
      isOpen: true,
    },
    {
      id: 'self-management',
      slug: 'self-management',
      title: 'Quản trị bản thân',
      description: 'Xây dựng thói quen hiệu quả, quản lý thời gian và chủ động phát triển bản thân mỗi ngày.',
      thumbnail_url: '/vn-students-classroom.png',
      thumbnail_position: '44% 78%',
      moduleCount: 6,
      isOpen: true,
    },
    {
      id: 'questioning-problem-solving',
      slug: 'questioning-problem-solving',
      title: 'Đặt câu hỏi & giải quyết vấn đề',
      description: 'Đặt câu hỏi đúng, nhìn nhận vấn đề đa chiều và tìm ra giải pháp thực tế.',
      thumbnail_url: '/vn-students-classroom.png',
      thumbnail_position: '88% 65%',
      moduleCount: 5,
      isOpen: true,
    },
  ];

  return (
    <section id="courses" className="relative overflow-hidden bg-white py-16 sm:py-24">
      <div className={GUTTER_L}>
        <div className={`mb-12 ${GUTTER_R}`}>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
            <h2 className="font-display text-ink-1 text-5xl font-medium tracking-tight whitespace-pre-line sm:text-7xl lg:text-[100px] lg:leading-[0.95]">
              {t('courses:available.heading')}
            </h2>
            <p className="max-w-md text-lg text-black/70 sm:text-right">
              {t('courses:available.lede')}
            </p>
          </div>
        </div>

        {isTeaser ? (
          <div className="flex snap-x gap-5 overflow-x-auto pr-6 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {courses.map((course) => (
              <div key={course.id} className={CARD_WIDTH}>
                <CourseCard course={course} />
              </div>
            ))}
            <div className={CARD_WIDTH}>
              <ComingSoonCard />
            </div>
          </div>
        ) : (
          <div className={`${GUTTER_R} grid gap-6 sm:grid-cols-2 lg:grid-cols-4`}>
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
            <ComingSoonCard />
          </div>
        )}
      </div>

      {isTeaser && (
        <div className="mt-12 flex justify-center">
          <Link
            to="/courses"
            className="border-ink-1 text-ink-1 hover:bg-ink-1 inline-flex items-center gap-2 rounded-full border px-7 py-3 text-lg font-normal transition-colors hover:text-white"
          >
            {t('common:viewAll')} <span aria-hidden>↗</span>
          </Link>
        </div>
      )}
    </section>
  );
}
