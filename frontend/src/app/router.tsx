import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from '@/layouts/RouteGuards';
import {
  LandingPage,
  LoginPage,
  ForgotPasswordPage,
  SignupPage,
  HomePage,
  LobbyPage,
  GamePage,
  ResultsPage,
  ProfilePage,
  SettingsPage,
  PrivacyPolicyPage,
  TermsOfServicePage,
  GlobalLeaderboardPage,
} from '@/pages';

export const router = createBrowserRouter([
  // Public Routes
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/privacy',
    element: <PrivacyPolicyPage />,
  },
  {
    path: '/terms',
    element: <TermsOfServicePage />,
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
        element: <SignupPage />,
      },
      {
        path: '/forgot-password',
        element: <ForgotPasswordPage />,
      },
    ],
  },

  // Protected App Routes (Redirect to /login if not authenticated)
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/home',
        element: <HomePage />,
      },
      {
        path: '/lobby/:roomId',
        element: <LobbyPage />,
      },
      {
        path: '/game/:gameId',
        element: <GamePage />,
      },
      {
        path: '/game/:gameId/results',
        element: <ResultsPage />,
      },
      {
        path: '/profile/:username',
        element: <ProfilePage />,
      },
      {
        path: '/leaderboard',
        element: <GlobalLeaderboardPage />,
      },
      {
        path: '/settings',
        element: <SettingsPage />,
      },
    ],
  },

  // Catch-all redirect to home
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
