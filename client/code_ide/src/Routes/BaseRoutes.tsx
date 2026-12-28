import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import ErrorBoundary from '@/components/Editor/parts/ErrorBoundary';
import AppShell from '@/components/layout/AppShell';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import LandingPage from '@/pages/LandingPage';
import NotFound from '@/pages/NotFound/NotFound';

const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const ProblemsPage = lazy(() => import('@/pages/ProblemsPage'));
const SolverPage = lazy(() => import('@/pages/SolverPage'));
const VisualizerPage = lazy(() => import('@/pages/VisualizerPage'));
const PatternsPage = lazy(() => import('@/pages/PatternsPage'));
const AiTutorPage = lazy(() => import('@/pages/AiTutorPage'));
const ReviewPage = lazy(() => import('@/pages/ReviewPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

function PageLoader() {
  return (
    <div className="flex h-full min-h-[300px] w-full flex-col items-center justify-center gap-3 text-muted-foreground">
      <div className="h-1 w-28 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-full animate-progress-loading bg-primary" />
      </div>
      <span className="text-xs font-medium tracking-wide">Loading workspace...</span>
    </div>
  );
}

export default function BaseRoutes() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/problems" element={<ProblemsPage />} />
              <Route path="/problems/:problemId" element={<SolverPage />} />
              <Route path="/visualizer" element={<VisualizerPage />} />
              <Route path="/patterns" element={<PatternsPage />} />
              <Route path="/ai-tutor" element={<AiTutorPage />} />
              <Route path="/review" element={<ReviewPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
