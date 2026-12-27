import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import type { CourseDetail, LessonSummary } from '../types';
import { CourseRoadmapPage } from './CourseRoadmapPage';

const { course } = vi.hoisted(() => ({ course: vi.fn<() => CourseDetail>() }));

vi.mock('../api/useCourse', () => ({
  useCourseQuery: () => ({ data: course(), isLoading: false }),
  useSectionQuery: () => ({ data: undefined, isLoading: false }),
}));

function LessonDestination() {
  return <p>{useLocation().search}</p>;
}

function renderRoadmap() {
  const lessons: LessonSummary[] = [
    {
      id: 13,
      title: 'Bài học chưa mở khóa',
      type: 'video',
      sort_order: 3,
      pass_threshold: 80,
      xp_reward: 15,
      status: 'locked',
      review_game_count: 2,
      exercise_enabled: true,
    },
    {
      id: 11,
      title: 'Giới thiệu khóa học',
      type: 'video',
      sort_order: 1,
      pass_threshold: 80,
      xp_reward: 15,
      status: 'passed',
      review_game_count: 2,
      exercise_enabled: true,
    },
    {
      id: 12,
      title: 'Tư duy phản biện là gì?',
      type: 'video',
      sort_order: 2,
      pass_threshold: 80,
      xp_reward: 15,
      status: 'unlocked',
      review_game_count: 1,
      exercise_enabled: true,
    },
  ];
  course.mockReturnValue({
    id: 1,
    title: 'Tư duy phản biện',
    slug: 'tu-duy-phan-bien',
    sections: [
      {
        id: 10,
        title: 'Giới thiệu',
        icon: 'flag',
        sort_order: 1,
        lessons_count: 3,
        status: 'current',
        progress: { completed: 1, total: 3 },
        lessons,
      },
    ],
    summary: {
      completed_sections: 0,
      total_sections: 1,
      completed_lessons: 1,
      total_lessons: 3,
      percentage: 33,
    },
  });

  return render(
    <MemoryRouter initialEntries={['/courses/tu-duy-phan-bien/learn']}>
      <Routes>
        <Route path="/courses/:slug/learn" element={<CourseRoadmapPage />} />
        <Route path="/courses/:slug/learn/lesson" element={<LessonDestination />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('CourseRoadmapPage', () => {
  it('displays the original winding roadmap in lesson order with real progress and exercise availability', () => {
    renderRoadmap();
    expect(screen.getByRole('region', { name: 'Lộ trình bài học theo chiều ngang' })).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('33');
    expect(screen.getByTestId('road-unfinished').getAttribute('stroke')).toBe('#cbd5e1');
    expect(screen.getByTestId('road-completed').getAttribute('d')).not.toEqual(
      screen.getByTestId('road-unfinished').getAttribute('d'),
    );
    expect(screen.getByRole('button', { name: 'Bài 1: Giới thiệu khóa học' })).toHaveProperty(
      'disabled',
      false,
    );
    expect(
      screen.getByRole('button', { name: 'Game ôn tập Bài 1: Giới thiệu khóa học' }),
    ).toHaveProperty('disabled', false);
    expect(
      screen.getByRole('button', { name: 'Game ôn tập Bài 2: Tư duy phản biện là gì?' }),
    ).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Bài 3: Bài học chưa mở khóa' })).toHaveProperty(
      'disabled',
      true,
    );
  });

  it('opens the current lesson in the lesson workspace', () => {
    renderRoadmap();
    fireEvent.click(screen.getByRole('button', { name: 'Bài 2: Tư duy phản biện là gì?' }));
    expect(screen.getByText('?lesson=12')).toBeTruthy();
  });

  it('opens a completed lesson review using the current exercise mode', () => {
    renderRoadmap();
    fireEvent.click(screen.getByRole('button', { name: 'Game ôn tập Bài 1: Giới thiệu khóa học' }));
    expect(screen.getByText('?lesson=11&mode=exercise')).toBeTruthy();
  });
});
