import React, { Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation, type RouteObject } from 'react-router';
import { AuthCallbackPage } from '@/features/auth/pages/AuthCallbackPage';
import { AuthPage } from '@/features/auth/pages/AuthPage';
import { ResetPasswordPage } from '@/features/auth/pages/ResetPasswordPage';
import { useMe } from '@/features/auth/api/auth';
import { RouteErrorBoundary } from '@/components/RouteErrorBoundary';
import { NotFoundPage } from '@/components/NotFoundPage';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { TopProgressBar } from '@/components/layout/TopProgressBar';
import { RequireAdmin } from '@/features/admin/components/RequireAdmin';
import { AssistantWidget } from '@/features/assistant/components/AssistantWidget';
import { StudentGuideProvider } from '@/features/onboarding/components/StudentGuide';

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
    return (
      <Navigate to="/auth" replace state={{ from: `${location.pathname}${location.search}` }} />
    );
  }

  return (
    <>
      <TopProgressBar />
      {children}
      <AssistantWidget />
    </>
  );
}

const LandingPage = React.lazy(() =>
  import('@/features/landing/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const CoursesPage = React.lazy(() =>
  import('@/features/landing/pages/CoursesPage').then((m) => ({ default: m.CoursesPage })),
);
const CourseDetailPage = React.lazy(() =>
  import('@/features/landing/pages/CourseDetailPage').then((m) => ({
    default: m.CourseDetailPage,
  })),
);
const AboutPage = React.lazy(() =>
  import('@/features/landing/pages/AboutPage').then((m) => ({ default: m.AboutPage })),
);

const StudentCoursesPage = React.lazy(() =>
  import('@/features/learning/pages/StudentCoursesPage').then((m) => ({
    default: m.StudentCoursesPage,
  })),
);
const StudentDashboardPage = React.lazy(() =>
  import('@/features/learning/pages/StudentDashboardPage').then((m) => ({
    default: m.StudentDashboardPage,
  })),
);
const CourseLessonPage = React.lazy(() =>
  import('@/features/learning/pages/CourseLessonPage').then((m) => ({
    default: m.CourseLessonPage,
  })),
);
const CourseRoadmapPage = React.lazy(() =>
  import('@/features/learning/pages/CourseRoadmapPage').then((m) => ({
    default: m.CourseRoadmapPage,
  })),
);
const PracticeModePage = React.lazy(() =>
  import('@/features/presentation/pages/PracticeModePage').then((m) => ({
    default: m.PracticeModePage,
  })),
);
const PracticeSetupPage = React.lazy(() =>
  import('@/features/presentation/pages/PracticeSetupPage').then((m) => ({
    default: m.PracticeSetupPage,
  })),
);
const PracticeLivePage = React.lazy(() =>
  import('@/features/presentation/pages/PracticeLivePage').then((m) => ({
    default: m.PracticeLivePage,
  })),
);
const AchievementsPage = React.lazy(() =>
  import('@/features/community/pages/AchievementsPage').then((m) => ({
    default: m.AchievementsPage,
  })),
);
const CommunityPage = React.lazy(() =>
  import('@/features/community/pages/CommunityPage').then((m) => ({ default: m.CommunityPage })),
);
const ProfilePage = React.lazy(() =>
  import('@/features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const SettingsPage = React.lazy(() =>
  import('@/features/profile/pages/SettingsPage').then((m) => ({
    default: m.SettingsPage || m.default,
  })),
);
const PresentationReviewPage = React.lazy(() =>
  import('@/features/presentation/pages/PresentationReviewPage').then((m) => ({
    default: m.PresentationReviewPage,
  })),
);
const DebateSetupPage = React.lazy(() =>
  import('@/features/debate/pages/DebateSetupPage').then((m) => ({
    default: m.DebateSetupPage,
  })),
);
const DebateSessionPage = React.lazy(() =>
  import('@/features/debate/pages/DebateSessionPage').then((m) => ({
    default: m.DebateSessionPage,
  })),
);
const DebateReviewPage = React.lazy(() =>
  import('@/features/debate/pages/DebateReviewPage').then((m) => ({
    default: m.DebateReviewPage,
  })),
);
const DebateHistoryPage = React.lazy(() =>
  import('@/features/debate/pages/DebateHistoryPage').then((m) => ({
    default: m.DebateHistoryPage,
  })),
);

// Admin Pages
const AdminDashboardPage = React.lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminUsersPage = React.lazy(() =>
  import('@/features/admin/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
);
const AdminCoursesPage = React.lazy(() =>
  import('@/features/admin/pages/AdminCurriculumPage').then((m) => ({
    default: m.AdminCurriculumPage,
  })),
);
const AdminLessonsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminLessonsPage').then((m) => ({ default: m.AdminLessonsPage })),
);
const LessonEditorPage = React.lazy(() =>
  import('@/features/admin/pages/LessonEditorPage').then((m) => ({
    default: m.LessonEditorPage,
  })),
);
const AdminPresentationsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminPresentationsPage').then((m) => ({
    default: m.AdminPresentationsPage,
  })),
);
const AdminDebateTopicsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminDebateTopicsPage').then((m) => ({
    default: m.AdminDebateTopicsPage,
  })),
);
const AdminDebateSessionsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminDebateSessionsPage').then((m) => ({
    default: m.AdminDebateSessionsPage,
  })),
);
const AdminCommunityReportsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminCommunityReportsPage').then((m) => ({
    default: m.AdminCommunityReportsPage,
  })),
);
const AdminAiUsagePage = React.lazy(() =>
  import('@/features/admin/pages/AdminAiUsagePage').then((m) => ({
    default: m.AdminAiUsagePage,
  })),
);
const AdminFeedbackPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({
    default: m.AdminFeedbackPage,
  })),
);
const AdminAiResultsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({
    default: m.AdminAiResultsPage,
  })),
);
const AdminNotificationsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({
    default: m.AdminNotificationsPage,
  })),
);
const AdminAuditLogsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({
    default: m.AdminAuditLogsPage,
  })),
);
const AdminSettingsPage = React.lazy(() =>
  import('@/features/admin/pages/AdminManagementPages').then((m) => ({
    default: m.AdminSettingsPage,
  })),
);

function StudentNavigationLayout() {
  const { data: user } = useMe();
  return (
    <StudentGuideProvider key={user?.id ?? 'student'} userId={user?.id}>
      <Outlet />
      <MobileBottomNav />
    </StudentGuideProvider>
  );
}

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
    path: '/catalog',
    element: (
      <LazyView>
        <CoursesPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  {
    path: '/about',
    element: (
      <LazyView>
        <AboutPage />
      </LazyView>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  // Keep / as the public landing page while /home serves the authenticated student dashboard.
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
        element: <StudentNavigationLayout />,
        children: [
          {
            path: '/home',
            element: (
              <LazyView>
                <StudentDashboardPage />
              </LazyView>
            ),
          },
          {
            path: '/courses',
            element: (
              <LazyView>
                <StudentCoursesPage />
              </LazyView>
            ),
          },
          {
            path: '/courses/:slug',
            element: (
              <LazyView>
                <CourseDetailPage />
              </LazyView>
            ),
          },
          {
            path: '/practice/setup',
            element: (
              <LazyView>
                <PracticeModePage />
              </LazyView>
            ),
          },
          {
            path: '/practice/setup/presentation',
            element: (
              <LazyView>
                <PracticeSetupPage />
              </LazyView>
            ),
          },
          {
            path: '/practice/setup/debate',
            element: (
              <LazyView>
                <DebateSetupPage />
              </LazyView>
            ),
          },
          {
            path: '/practice/debate/history',
            element: (
              <LazyView>
                <DebateHistoryPage />
              </LazyView>
            ),
          },
          {
            path: '/practice/debate/:id',
            element: (
              <LazyView>
                <DebateSessionPage />
              </LazyView>
            ),
          },
          {
            path: '/practice/debate/:id/review',
            element: (
              <LazyView>
                <DebateReviewPage />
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
        ],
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
            <CourseRoadmapPage />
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
            path: '/admin/courses',
            element: (
              <LazyView>
                <AdminCoursesPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/courses/:courseId/lessons/new',
            element: (
              <LazyView>
                <LessonEditorPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/courses/:courseId/lessons/:lessonId',
            element: (
              <LazyView>
                <LessonEditorPage />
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
            path: '/admin/debate/topics',
            element: (
              <LazyView>
                <AdminDebateTopicsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/debate/sessions',
            element: (
              <LazyView>
                <AdminDebateSessionsPage />
              </LazyView>
            ),
          },
          {
            path: '/admin/ai-usage',
            element: (
              <LazyView>
                <AdminAiUsagePage />
              </LazyView>
            ),
          },
          {
            path: '/admin/community',
            element: <Navigate to="/admin/community/reports" replace />,
          },
          {
            path: '/admin/community/reports',
            element: (
              <LazyView>
                <AdminCommunityReportsPage />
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
    ],
  },
  { path: '/coach', element: <Navigate to="/home" replace /> },
  { path: '*', element: <NotFoundPage />, errorElement: <RouteErrorBoundary /> },
];

export const router = createBrowserRouter(routes);
