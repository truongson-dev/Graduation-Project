const RETIRED_MOCK_COURSE_SLUGS = new Set([
  'ky-nang-mem',
  'nghe-thuat-dat-cau-hoi',
  'thuyet-trinh-cuon-hut',
  'phong-van-chuyen-nghiep',
]);

/** Hide seeded placeholder courses until an administrator publishes real content. */
export function isPublishedCourseVisible(slug: string): boolean {
  return !RETIRED_MOCK_COURSE_SLUGS.has(slug);
}
