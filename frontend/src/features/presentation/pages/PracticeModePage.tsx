import { ArrowRight, MessageCircle, Presentation } from 'lucide-react';
import { Link } from 'react-router';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';

const practiceModes = [
  {
    title: 'Thuyết trình với AI',
    description:
      'Luyện cách trình bày, giọng nói và phong thái. Nhận đánh giá từ AI sau buổi thuyết trình.',
    image: '/presentation-soft-skills.webp',
    icon: Presentation,
    to: '/practice/setup/presentation',
  },
  {
    title: 'Phản biện với AI',
    description:
      'Chọn chủ đề, bảo vệ quan điểm và luyện đưa ra lập luận trước những ý kiến đối lập của AI.',
    image: '/debate-soft-skills.webp',
    icon: MessageCircle,
    to: '/practice/setup/debate',
  },
];

export function PracticeModePage() {
  return (
    <StudentPageLayout active="/practice/setup" title="Luyện tập với AI" maxWidth="max-w-none">
      <div>
        <header className="mb-5 sm:mb-6">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Bạn muốn luyện tập kỹ năng nào?
          </h1>
        </header>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {practiceModes.map((mode) => {
            const ModeIcon = mode.icon;
            return (
              <Link
                key={mode.to}
                to={mode.to}
                className="group flex min-w-0 overflow-hidden rounded-[22px] border border-brand-100 bg-white/90 shadow-sm transition-[transform,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 motion-reduce:transition-none sm:flex-col"
              >
                <img
                  src={mode.image}
                  alt=""
                  width={640}
                  height={360}
                  className="w-[35%] min-w-24 shrink-0 self-stretch object-cover sm:max-h-[256px] sm:w-full sm:aspect-video sm:object-[center_35%]"
                />
                <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 sm:grid">
                      <ModeIcon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <h2 className="font-display text-base font-semibold text-slate-900 sm:text-xl">
                      {mode.title}
                    </h2>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:mt-3 sm:text-base">
                    {mode.description}
                  </p>
                  <div className="mt-3 flex flex-1 items-end sm:mt-5">
                    <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors group-hover:bg-primary-2 sm:gap-2 sm:px-5 sm:text-sm">
                      Bắt đầu <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </StudentPageLayout>
  );
}
