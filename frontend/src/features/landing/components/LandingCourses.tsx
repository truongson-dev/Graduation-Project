import { useState } from 'react';
import { Link } from 'react-router';
import { COURSES_DATA, RibbonBrandMark, type CourseItem } from '@/features/learning/data/coursesData';
import {
  ChevronRight,
  BookOpen,
  Star,
  Users,
  Clock,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export function LandingCourses() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'Tất cả khóa học' },
    { id: 'presentation', label: 'Thuyết trình & Pitching' },
    { id: 'career', label: 'Phỏng vấn STAR' },
    { id: 'thinking', label: 'Tư duy Phản biện' },
    { id: 'communication', label: 'Giao tiếp Công việc' },
  ];

  const filteredCourses =
    selectedCategory === 'all'
      ? COURSES_DATA
      : COURSES_DATA.filter((c) => c.category === selectedCategory);

  return (
    <section id="courses" className="py-20 sm:py-28 bg-[#f8fafc] border-t border-slate-200/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-3 py-1 text-xs font-bold text-blue-700 mb-3">
              <BookOpen className="size-3.5" />
              <span>Chương trình Đào tạo Tiêu chuẩn</span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#142b50] tracking-tight">
              Khóa học Kỹ năng Mềm Tiêu biểu
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Được thiết kế dựa trên tiêu chuẩn năng lực nghề nghiệp, tích hợp bài tập thực hành AI tương tác độc quyền.
            </p>
          </div>

          <Link
            to="/learning-path"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-800 transition-colors"
          >
            <span>Xem toàn bộ 12 khóa học</span>
            <ChevronRight className="size-4" />
          </Link>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 [scrollbar-width:none]">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Course Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredCourses.slice(0, 8).map((course) => (
            <Link
              key={course.id}
              to={`/learning-path?course=${course.id}`}
              className="group rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
            >
              {/* Thumbnail Container */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                <img
                  src={course.image}
                  alt={course.title}
                  loading="lazy"
                  className="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />

                {/* Ribbon Bookmark Logo */}
                <div className="absolute top-0 left-3.5 z-20 flex h-10 w-7 items-center justify-center rounded-b-sm bg-white shadow-md">
                  <RibbonBrandMark className="size-3.5" />
                </div>

                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

                <div className="absolute inset-x-3 bottom-3 z-10 flex flex-col items-end text-right">
                  {course.overlayText && (
                    <span className="text-[11px] font-black tracking-wide text-white drop-shadow-md uppercase leading-none mb-1">
                      {course.overlayText}
                    </span>
                  )}
                  <span className="rounded-full bg-[#0056D2] px-3 py-1 text-[10px] font-black tracking-wider text-white shadow-md uppercase">
                    {course.pillText}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-bold text-blue-700">{course.provider}</span>
                    <span>•</span>
                    <span>{course.level}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 leading-snug">
                    {course.title}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                </div>

                {/* Footer Info */}
                <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1 text-amber-500 font-bold">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    <span>{course.rating}</span>
                    <span className="text-slate-400 font-normal">({course.reviewsCount})</span>
                  </div>

                  <div className="flex items-center gap-1 font-semibold text-slate-600">
                    <Clock className="size-3.5" />
                    <span>{course.duration}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* View All Call to Action */}
        <div className="mt-12 text-center">
          <Link
            to="/learning-path"
            className="inline-flex items-center gap-2 rounded-full border border-blue-600 px-8 py-3.5 text-sm font-bold text-blue-700 hover:bg-blue-600 hover:text-white transition-all shadow-xs hover:shadow-md"
          >
            <span>Khám phá trọn bộ chương trình học</span>
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
