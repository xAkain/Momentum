import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SetupNotice } from './components/SetupNotice';
import { ThemeProvider, ThemeProfileSync } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { supabaseConfig } from './lib/supabase';

// Route-level code splitting keeps the initial bundle small (previously one
// 610 kB chunk shipped every page, including the marketing site).
const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));
const HabitsPage = lazy(() => import('./pages/HabitsPage').then((module) => ({ default: module.HabitsPage })));
const HabitDetailPage = lazy(() => import('./pages/HabitDetailPage').then((module) => ({ default: module.HabitDetailPage })));
const CalendarPage = lazy(() => import('./pages/CalendarPage').then((module) => ({ default: module.CalendarPage })));
const HeatmapPage = lazy(() => import('./pages/HeatmapPage').then((module) => ({ default: module.HeatmapPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })));
const WeeklyReviewPage = lazy(() => import('./pages/WeeklyReviewPage').then((module) => ({ default: module.WeeklyReviewPage })));
const GoalsPage = lazy(() => import('./pages/GoalsPage').then((module) => ({ default: module.GoalsPage })));
const AchievementsPage = lazy(() => import('./pages/AchievementsPage').then((module) => ({ default: module.AchievementsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })));

function PageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3" role="status" aria-live="polite">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-subtle border-t-emerald-600" />
        <span className="text-sm text-text-secondary">Loading…</span>
      </div>
    </div>
  );
}

function Protected({ children }: { children: ReactNode }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

/** Applies the signed-in user's saved theme preference. */
function ThemeSync() {
  const { profile } = useAuth();
  return <ThemeProfileSync profileTheme={profile?.theme} />;
}

export default function App() {
  if (!supabaseConfig.ok) {
    return (
      <ErrorBoundary>
        <SetupNotice />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ThemeSync />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route
                  path="/onboarding"
                  element={
                    <Protected>
                      <OnboardingPage />
                    </Protected>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <Protected>
                      <DashboardPage />
                    </Protected>
                  }
                />
                <Route
                  path="/habits"
                  element={
                    <Protected>
                      <HabitsPage />
                    </Protected>
                  }
                />
                <Route
                  path="/habits/new"
                  element={
                    <Protected>
                      <HabitsPage />
                    </Protected>
                  }
                />
                <Route
                  path="/habits/:id"
                  element={
                    <Protected>
                      <HabitDetailPage />
                    </Protected>
                  }
                />
                <Route
                  path="/calendar"
                  element={
                    <Protected>
                      <CalendarPage />
                    </Protected>
                  }
                />
                <Route
                  path="/heatmap"
                  element={
                    <Protected>
                      <HeatmapPage />
                    </Protected>
                  }
                />
                <Route
                  path="/analytics"
                  element={
                    <Protected>
                      <AnalyticsPage />
                    </Protected>
                  }
                />
                <Route
                  path="/weekly-review"
                  element={
                    <Protected>
                      <WeeklyReviewPage />
                    </Protected>
                  }
                />
                <Route
                  path="/goals"
                  element={
                    <Protected>
                      <GoalsPage />
                    </Protected>
                  }
                />
                <Route
                  path="/achievements"
                  element={
                    <Protected>
                      <AchievementsPage />
                    </Protected>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <Protected>
                      <SettingsPage />
                    </Protected>
                  }
                />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
