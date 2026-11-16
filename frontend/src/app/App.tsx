import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { router } from './router';
import { AuthProvider } from './providers/AuthProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { SkipLink } from '@/components/layout/SkipLink';
import { MotionControl } from '@/components/layout/MotionControl';
import { ChatbotWidget } from '@/chatbot';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <ToastProvider>
        <SkipLink />
        <MotionControl />
        <RouterProvider router={router} />
        <ChatbotWidget />
      </ToastProvider>
    </AuthProvider>
  );
};
