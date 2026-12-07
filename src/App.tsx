import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { ToastContainer } from './components/feedback/ToastContainer';
import { useAppStore } from './stores/useAppStore';

// Eagerly loaded landing & catalog routes
import { HomePage } from './features/public/HomePage';
import { CoursesCatalogPage } from './features/public/CoursesCatalogPage';
import { CourseDetailPage } from './features/public/CourseDetailPage';

// Lazy-loaded workspaces and secondary routes for lightweight initial bundle
const LearningPathsPage = lazy(() =>
  import('./features/public/LearningPathsPage').then((m) => ({ default: m.LearningPathsPage }))
);
const InstructorsPage = lazy(() =>
  import('./features/public/InstructorsPage').then((m) => ({ default: m.InstructorsPage }))
);
const VerifyCertificatePage = lazy(() =>
  import('./features/public/VerifyCertificatePage').then((m) => ({ default: m.VerifyCertificatePage }))
);
const AboutPage = lazy(() =>
  import('./features/public/InstitutionalPages').then((m) => ({ default: m.AboutPage }))
);
const HelpCenterPage = lazy(() =>
  import('./features/public/InstitutionalPages').then((m) => ({ default: m.HelpCenterPage }))
);
const LegalPolicyPage = lazy(() =>
  import('./features/public/InstitutionalPages').then((m) => ({ default: m.LegalPolicyPage }))
);
const SignInPage = lazy(() =>
  import('./features/auth/AuthPages').then((m) => ({ default: m.SignInPage }))
);
const SignUpPage = lazy(() =>
  import('./features/auth/AuthPages').then((m) => ({ default: m.SignUpPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./features/auth/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const LessonPlayerPage = lazy(() =>
  import('./features/learning/LessonPlayerPage').then((m) => ({ default: m.LessonPlayerPage }))
);
const StudentDashboardRoutes = lazy(() =>
  import('./features/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardRoutes }))
);
const InstructorDashboardRoutes = lazy(() =>
  import('./features/instructor/InstructorDashboardPage').then((m) => ({ default: m.InstructorDashboardRoutes }))
);
const AdminDashboardRoutes = lazy(() =>
  import('./features/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardRoutes }))
);

function RouteSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
      <div className="space-y-3 w-full max-w-md animate-pulse">
        <div className="h-5 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-24 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  );
}

export default function App() {
  const { bootstrap, initialized } = useAppStore();

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (!initialized) {
    return <RouteSkeleton />;
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<RouteSkeleton />}>
          <Routes>
            {/* Public University Portal */}
            <Route path="/" element={<HomePage />} />
            <Route path="/courses" element={<CoursesCatalogPage />} />
            <Route path="/courses/:slug" element={<CourseDetailPage />} />
            <Route path="/paths" element={<LearningPathsPage />} />
            <Route path="/instructors" element={<InstructorsPage />} />
            <Route path="/verify" element={<VerifyCertificatePage />} />
            <Route path="/verify/:code" element={<VerifyCertificatePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/help" element={<HelpCenterPage />} />
            <Route path="/privacy" element={<LegalPolicyPage kind="privacy" />} />
            <Route path="/terms" element={<LegalPolicyPage kind="privacy" />} />
            <Route path="/academic-policies" element={<LegalPolicyPage kind="academic" />} />

            {/* Authentication */}
            <Route path="/auth/signin" element={<SignInPage />} />
            <Route path="/auth/signup" element={<SignUpPage />} />
            <Route path="/auth/reset-password" element={<ResetPasswordPage />} />

            {/* Lesson Learning Environment */}
            <Route path="/learn/:courseSlug" element={<LessonPlayerPage />} />
            <Route path="/learn/:courseSlug/:lessonId" element={<LessonPlayerPage />} />

            {/* Dedicated Role Workspaces */}
            <Route
              path="/student/*"
              element={
                <ProtectedRoute allowedRoles={['student', 'instructor', 'admin']}>
                  <StudentDashboardRoutes />
                </ProtectedRoute>
              }
            />
            <Route
              path="/instructor/*"
              element={
                <ProtectedRoute allowedRoles={['instructor', 'admin']}>
                  <InstructorDashboardRoutes />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboardRoutes />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <ToastContainer />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
