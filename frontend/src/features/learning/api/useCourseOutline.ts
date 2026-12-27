import { useMemo } from 'react';
import type { CourseOutlineSection } from '../components/CourseLearningSidebar';
import { useCourseQuery, useSectionQuery } from './useCourse';

export function useCourseOutline(slug: string) {
  const courseQuery = useCourseQuery(slug);
  const sortedSections = useMemo(
    () =>
      [...(courseQuery.data?.sections ?? [])].sort(
        (a, b) => a.sort_order - b.sort_order || a.id - b.id,
      ),
    [courseQuery.data?.sections],
  );

  const initialSection = sortedSections[0];
  const hasEmbeddedLessons = sortedSections.some((section) => Array.isArray(section.lessons));
  const sectionQuery = useSectionQuery(hasEmbeddedLessons ? undefined : initialSection?.id);

  const normalizedSections = useMemo<CourseOutlineSection[]>(() => {
    let lessonCounter = 0;

    return sortedSections.map((section) => {
      const sourceLessons = Array.isArray(section.lessons)
        ? section.lessons
        : section.id === initialSection?.id
          ? (sectionQuery.data?.lessons ?? [])
          : [];

      const lessons = [...sourceLessons]
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        .map((lesson) => ({ ...lesson, lessonNumber: ++lessonCounter }));

      return { ...section, lessons };
    });
  }, [sortedSections, initialSection?.id, sectionQuery.data?.lessons]);

  const lessonNodes = useMemo(
    () =>
      normalizedSections.flatMap((section) =>
        section.lessons.map((lesson) => ({ lesson, section })),
      ),
    [normalizedSections],
  );

  const totalLessons = lessonNodes.length;
  const completedLessons = lessonNodes.filter(({ lesson }) => lesson.status === 'passed').length;
  const progressPercentage = totalLessons
    ? Math.round((completedLessons / totalLessons) * 100)
    : (courseQuery.data?.summary.percentage ?? 0);

  const firstAvailableNode =
    lessonNodes.find(({ lesson }) => lesson.status !== 'locked' && lesson.status !== 'passed') ??
    lessonNodes.find(({ lesson }) => lesson.status !== 'locked');

  return {
    courseQuery,
    sectionQuery,
    normalizedSections,
    lessonNodes,
    totalLessons,
    completedLessons,
    progressPercentage,
    firstAvailableNode,
    isLoading:
      courseQuery.isLoading ||
      Boolean(!hasEmbeddedLessons && initialSection && sectionQuery.isLoading),
  };
}
