import React, { Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation, type RouteObject } from 'react-router';
import { AuthCallbackPage } from '@/features/auth/pages/AuthCallbackPage';
import { AuthPage } from '@/features/auth/pages/AuthPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { useMe } from '@/features/auth/api/auth';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { NotFoundPage } from '@/components/NotFoundPage';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { TopProgressBar } from '@/components/layout/TopProgressBar';
import { RequireAdmin } from '@/features/admin/components/RequireAdmin';

export { RequireAdmin };

export function PageSkeletonView() {
  const location = useLocation();
  return (
    <StudentPageLayout active={location.pathname}>
      <PageSkeleton />
    </StudentPageLayout>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const me = useMe();

  if (me.isPending) {
    return <PageSkeletonView />;
  }

  if (me.isError || !me.data) {
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return (
    <>
      <TopProgressBar />
      {children}
    </>
  );
}

export function RequireTeacher({ children }: { children: ReactNode }) {
  const me = useMe();
  if (me.isPending) return <PageSkeletonView />;
  const roles = me.data?.roles ?? [];
  const isTeacher = roles.some((role) => ['teacher', 'instructor', 'giáo viên'].includes(role.toLowerCase()));
  if (me.isError || !me.data || !isTeacher) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

const LandingPage = React.lazy(() =>
  import('@/features/landing/pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const CoursesPage = React.lazy(() =>
  import('@/features/landing/pages/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const CourseDetailPage = React.lazy(() =>
  import('@/features/landing/pages/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage }))
);
const AboutPage = React.lazy(() =>
  import('@/features/landing/pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);

const LessonPage = React.lazy(() =>
  import('@/features/learning/pages/LessonPage').then((m) => ({ default: m.LessonPage }))
);
const VideoCoursePage = React.lazy(() =>
  import('@/features/learning/pages/VideoCoursePage').then((m) => ({ default: m.VideoCoursePage }))
);
const CourseLessonPage = React.lazy(() =>
  import('@/features/learning/pages/CourseLessonPage').then((m) => ({ default: m.CourseLessonPage }))
);
const PracticeSetupPage = React.lazy(() =>
  import('@/features/presentation/pages/PracticeSetupPage').then((m) => ({
    default: m.PracticeSetupPage,
  }))
);
const PracticeLivePage = React.lazy(() =>
  import('@/features/presentation/pages/PracticeLivePage').then((m) => ({
    default: m.PracticeLivePage,
  }))
);
const AchievementsPage = React.lazy(() =>
  import('@/features/community/pages/AchievementsPage').then((m) => ({
    default: m.AchievementsPage,
  }))
);
const CommunityPage = React.lazy(() =>
  import('@/features/community/pages/CommunityPage').then((m) => ({ default: m.CommunityPage }))
);
const ProfilePage = React.lazy(() =>
  import('@/features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const SettingsPage = React.lazy(() =>
  import('@/features/profile/pages/SettingsPage').then((m) => ({
    default: m.SettingsPage || m.default,
  }))
);
const PresentationReviewPage = React.lazy(() =>
  import('@/features/presentation/pages/PresentationReviewPage').then((m) => ({
    default: m.PresentationReviewPage,
  }))
);

// Admin Pages
const AdminDashboardPage = React.lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminUsersPage = React.lazy(() =>
  import('@/features/admin/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminLearningPathsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminCurriculumPage').then((m) => ({ default: m.AdminCurriculumPage }))
);
const AdminLessonsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminLessonsPage').then((m) => ({ default: m.AdminLessonsPage }))
);
const AdminPresentationsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminPresentationsPage').then((m) => ({ default: m.AdminPresentationsPage }))
);
const AdminFeedbackPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({ default: m.AdminFeedbackPage }))
);
const AdminAiResultsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({ default: m.AdminAiResultsPage }))
);
const AdminNotificationsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({ default: m.AdminNotificationsPage }))
);
const AdminAuditLogsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const AdminSettingsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({ default: m.AdminSettingsPage }))
);

const TeacherPages = React.lazy(() =>
  import('@/features/teacher/pages/TeacherPages').then((m) => ({ default: m.TeacherPages }))
);
const TeacherCurriculumPage = React.lazy(() =>
  import('@/features/teacher/pages/TeacherCurriculumPage').then((m) => ({ default: m.TeacherCurriculumPage }))
);

function LazyView({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageSkeletonView />}>{children}</Suspense>;
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: (
      <LazyView>
        <LandingPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: '/landing',
    element: (
      <LazyView>
        <LandingPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: '/courses',
    element: (
      <LazyView>
        <CoursesPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: '/courses/:slug',
    element: (
      <LazyView>
        <CourseDetailPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  // The old learning-path page has been retired; keep existing links working
  // by sending visitors to the current courses page.
  { path: '/learning-path', element: <Navigate to="/courses" replace /> },
  {
    path: '/about',
    element: (
      <LazyView>
        <AboutPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  // The landing page is now the product home. Keep /home as a compatibility
  // redirect for existing links and post-auth callbacks.
  { path: '/home', element: <Navigate to="/" replace /> },
  { path: '/auth', element: <AuthPage />, errorElement: <RouteErrorBoundary /> },
  { path: '/login', element: <Navigate to="/auth" replace /> },
  { path: '/register', element: <Navigate to="/auth" replace /> },
  { path: '/auth/callback', element: <AuthCallbackPage />, errorElement: <RouteErrorBoundary /> },
  { path: '/reset-password', element: <ResetPasswordPage />, errorElement: <RouteErrorBoundary /> },
  {
    element: (
      <RequireAuth>
        <Outlet />
      </RequireAuth>
    ),
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        path: '/learning/lesson/:id',
        element: (
          <LazyView>
            <LessonPage />
          </LazyView>
        ),
      },
      {
        path: '/courses/:slug/learn/lesson',
        element: (
          <LazyView>
            <CourseLessonPage />
          </LazyView>
        ),
      },
      {
        path: '/courses/:slug/learn',
        element: (
          <LazyView>
            <CourseLessonPage />
          </LazyView>
        ),
      },
      {
        path: '/practice/setup',
        element: (
          <LazyView>
            <PracticeSetupPage />
          </LazyView>
        ),
      },
      {
        path: '/practice/live',
        element: (
          <LazyView>
            <PracticeLivePage />
          </LazyView>
        ),
      },
      {
        path: '/achievements',
        element: (
          <LazyView>
            <AchievementsPage />
          </LazyView>
        ),
      },
      {
        path: '/community',
        element: (
          <LazyView>
            <CommunityPage />
          </LazyView>
        ),
      },
      {
        path: '/profile',
        element: (
          <LazyView>
            <ProfilePage />
          </LazyView>
        ),
      },
      {
        path: '/profile/:id',
        element: (
          <LazyView>
            <ProfilePage />
          </LazyView>
        ),
      },
      {
        path: '/settings',
        element: (
          <LazyView>
            <SettingsPage />
          </LazyView>
        ),
      },
      {
        path: '/practice/review',
        element: (
          <LazyView>
            <PresentationReviewPage />
          </LazyView>
        ),
      },
      {
        path: '/practice/review/:id',
        element: (
          <LazyView>
            <PresentationReviewPage />
          </LazyView>
        ),
      },
      // Admin Management Routes
      {
        element: (
          <RequireAdmin>
            <Outlet />
          </RequireAdmin>
        ),
        children: [
          {
            path: '/admin',
            element: (
              <LazyView>
                <AdminDashboardPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/users',
            element: (
              <LazyView>
                <AdminUsersPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/learning-paths',
            element: (
              <LazyView>
                <AdminLearningPathsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/lessons',
            element: (
              <LazyView>
                <AdminLessonsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/presentations',
            element: (
              <LazyView>
                <AdminPresentationsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/feedback',
            element: (
              <LazyView>
                <AdminFeedbackPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/ai-results',
            element: (
              <LazyView>
                <AdminAiResultsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/notifications',
            element: (
              <LazyView>
                <AdminNotificationsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/audit-logs',
            element: (
              <LazyView>
                <AdminAuditLogsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/settings',
            element: (
              <LazyView>
                <AdminSettingsPage />
              </LazyView>
            ),
          },
        ],
      },
      {
        element: (
          <RequireTeacher>
            <Outlet />
          </RequireTeacher>
        ),
        children: [
          { path: '/teacher', element: <LazyView><TeacherPages section="dashboard" /></LazyView> },
          { path: '/teacher/classes', element: <LazyView><TeacherPages section="classes" /></LazyView> },
          { path: '/teacher/curriculum', element: <LazyView><TeacherCurriculumPage /></LazyView> },
          { path: '/teacher/students', element: <LazyView><TeacherPages section="students" /></LazyView> },
          { path: '/teacher/materials', element: <LazyView><TeacherPages section="materials" /></LazyView> },
          { path: '/teacher/exercises', element: <LazyView><TeacherPages section="exercises" /></LazyView> },
          { path: '/teacher/assignments', element: <LazyView><TeacherPages section="assignments" /></LazyView> },
          { path: '/teacher/progress', element: <LazyView><TeacherPages section="progress" /></LazyView> },
          { path: '/teacher/ai-reports', element: <LazyView><TeacherPages section="ai-reports" /></LazyView> },
          { path: '/teacher/notifications', element: <LazyView><TeacherPages section="notifications" /></LazyView> },
          { path: '/teacher/settings', element: <LazyView><SettingsPage /></LazyView> },
        ],
      },
    ],
  },
  { path: '/coach', element: <Navigate to="/home" replace /> },
  { path: '*', element: <NotFoundPage />, errorElement: <RouteErrorBoundary /> },
];

export const router = createBrowserRouter(routes);
