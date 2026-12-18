import type { AssistantPageContext } from './types';

export function buildPageContext(pathname: string, search: string): AssistantPageContext {
  const context: AssistantPageContext = { route: pathname };

  const courseMatch = pathname.match(/^\/courses\/([^/]+)/);
  if (courseMatch?.[1]) {
    try {
      context.course_slug = decodeURIComponent(courseMatch[1]);
    } catch {
      context.course_slug = courseMatch[1];
    }
  }

  const lessonParam = new URLSearchParams(search).get('lesson');
  if (lessonParam && /^\d+$/.test(lessonParam)) {
    context.lesson_id = Number(lessonParam);
  }

  return context;
}

export function getSuggestions(pathname: string): string[] {
  if (pathname.startsWith('/practice')) {
    return [
      'Thống kê điểm thuyết trình của tôi bằng biểu đồ',
      'Làm sao bớt hồi hộp khi thuyết trình?',
      'Cách nói không bị đọc slide',
    ];
  }

  if (pathname.includes('/learn')) {
    return ['Tóm tắt bài này trong 3 ý', 'Cho ví dụ thực tế', 'Kiểm tra hiểu bài'];
  }

  if (pathname.startsWith('/courses')) {
    return ['Khóa học nào phù hợp với tôi?', 'Cách học hiệu quả?', 'Thống kê điểm thuyết trình của tôi'];
  }

  if (pathname.startsWith('/community')) {
    return ['Quy tắc cộng đồng là gì?', 'Mẹo viết bài hiệu quả?', 'Mô hình PREP là gì?'];
  }

  if (pathname.startsWith('/achievements')) {
    return ['Làm sao để tăng chuỗi ngày học?', 'Cách kiếm thêm XP?', 'Thống kê điểm thuyết trình của tôi'];
  }

  return [
    'Hôm nay nên học gì?',
    'Mô hình PREP là gì?',
    'Thống kê điểm thuyết trình của tôi',
    'Cách tăng XP và streak?',
  ];
}
