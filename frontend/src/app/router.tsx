import React, { Children, lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from '@/layouts/RouteGuards';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { ChatbotWidget } from '@/chatbot';

// Eagerly load primary entry pages
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';

// Lazy-load other pages for optimal chunking and initial load performance
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage').then(m => ({ default: m.ForgotPasswordPage })));
const SignupPage = lazy(() => import('@/pages/SignupPage').then(m => ({ default: m.SignupPage })));
const HomePage = lazy(() => import('@/pages/HomePage').then(m => ({ default: m.HomePage })));
const LobbyPage = lazy(() => import('@/pages/LobbyPage').then(m => ({ default: m.LobbyPage })));
const GamePage = lazy(() => import('@/pages/GamePage').then(m => ({ default: m.GamePage })));
const ResultsPage = lazy(() => import('@/pages/ResultsPage').then(m => ({ default: m.ResultsPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const ProfileLayout = lazy(() => import('@/layouts/ProfileLayout').then(m => ({ default: m.ProfileLayout })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const PrivacyPolicyPage = lazy(() => import('@/pages/PrivacyPolicyPage').then(m => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import('@/pages/TermsOfServicePage').then(m => ({ default: m.TermsOfServicePage })));
const GlobalLeaderboardPage = lazy(() => import('@/pages/GlobalLeaderboardPage').then(m => ({ default: m.GlobalLeaderboardPage })));

const SuspenseWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense
    fallback={
      <main className="min-h-screen w-full flex items-center justify-center bg-[#0a0a0c]">
        <LoadingSpinner size="lg" label="Loading page..." />
      </main>
    }
  >
    {children}
  </Suspense>
);

function RootLayout() {
  return (
    <>
      <Outlet />
      <ChatbotWidget />
    </>
  );
}

export const router = createBrowserRouter([
  // Public Routes
{
  element: <RootLayout />,
  children: [
    {
      path: '/',
      element: <LandingPage />,
    },
    {
      path: '/privacy',
      element: (
        <SuspenseWrapper>
          <PrivacyPolicyPage />
        </SuspenseWrapper>
      ),
    },
    {
      path: '/terms',
      element: (
        <SuspenseWrapper>
          <TermsOfServicePage />
        </SuspenseWrapper>
      ),
    },

    // Guest Only Routes (Redirect to /home if authenticated)
    {
      element: <GuestRoute />,
      children: [
        {
          path: '/login',
          element: <LoginPage />,
        },
        {
          path: '/signup',
          element: (
            <SuspenseWrapper>
              <SignupPage />
            </SuspenseWrapper>
          ),
        },
        {
          path: '/forgot-password',
          element: (
            <SuspenseWrapper>
              <ForgotPasswordPage />
            </SuspenseWrapper>
          ),
        },
      ],
    },

    // Protected App Routes (Redirect to /login if not authenticated)
    {
      element: <ProtectedRoute />,
      children: [
        {
          path: '/home',
          element: (
            <SuspenseWrapper>
              <HomePage />
            </SuspenseWrapper>
          ),
        },
        {
          path: '/lobby/:roomId',
          element: (
            <SuspenseWrapper>
              <LobbyPage />
            </SuspenseWrapper>
          ),
        },
        {
          path: '/game/:gameId',
          element: (
            <SuspenseWrapper>
              <GamePage />
            </SuspenseWrapper>
          ),
        },
        {
          path: '/game/:gameId/results',
          element: (
            <SuspenseWrapper>
              <ResultsPage />
            </SuspenseWrapper>
          ),
        },
        {
          element: (
            <SuspenseWrapper>
              <ProfileLayout />
            </SuspenseWrapper>
          ),
          children: [
            {
              path: '/profile/:username',
              element: (
                <SuspenseWrapper>
                  <ProfilePage />
                </SuspenseWrapper>
              ),
            },
            {
              path: '/settings',
              element: (
                <SuspenseWrapper>
                  <SettingsPage />
                </SuspenseWrapper>
              ),
            },
          ],
        },
        {
          path: '/leaderboard',
          element: (
            <SuspenseWrapper>
              <GlobalLeaderboardPage />
            </SuspenseWrapper>
          ),
        },
      ],
    },

    // Catch-all redirect to home
    {
      path: '*',
      element: <Navigate to="/" replace />,
    },
  ],
}
]);
