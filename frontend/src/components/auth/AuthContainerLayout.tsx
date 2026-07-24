import React from 'react';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { AnimatedBrandText } from '@/components/ui/AnimatedBrandText';
import logoImg from '@/assets/logo.png';
import './AuthLayout.css';

interface AuthLayoutProps {
  mode?: 'login' | 'signup' | 'forgot-password';
  children: React.ReactNode;
}

export const AuthContainerLayout: React.FC<AuthLayoutProps> = ({
  mode = 'login',
  children,
}) => {
  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot-password';

  return (
    <main className="auth-page-wrapper">
      <BackgroundDecoration />

      <div className={`auth-container ${isSignup ? 'signup-mode' : isForgot ? 'forgot-mode' : 'login-mode'}`}>
        {/* INTRO SIDEBAR (SWAPS PLACES ACCORDING TO MODE) */}
        <section className="auth-intro">
          <div className="brand">
            <img src={logoImg} alt="Aitquiz Logo" className="brand-logo-img" />
            <AnimatedBrandText />
          </div>

          <div key={mode} className="intro-text-fade">
            {isSignup ? (
              <>
                <h1>
                  Join the<br />
                  Aitquiz <span>arena.</span>
                </h1>

                <p>
                  Create your account today to unlock custom quizzes, challenge friends in
                  real-time lobbies, and climb the global leaderboard.
                </p>

                <div className="intro-stats">
                  <div className="stat">
                    <strong>#1</strong>
                    <span>Ranking</span>
                  </div>

                  <div className="stat">
                    <strong>⚡</strong>
                    <span>Real-time</span>
                  </div>

                  <div className="stat">
                    <strong>🏆</strong>
                    <span>Rewards</span>
                  </div>
                </div>
              </>
            ) : isForgot ? (
              <>
                <h1>
                  Reset your<br />
                  <span>password.</span>
                </h1>

                <p>
                  Forgot your password? No problem. Follow the secure steps to recover your access
                  and get back into the game immediately.
                </p>

                <div className="intro-stats">
                  <div className="stat">
                    <strong>🔒</strong>
                    <span>Secure</span>
                  </div>

                  <div className="stat">
                    <strong>⚡</strong>
                    <span>Fast</span>
                  </div>

                  <div className="stat">
                    <strong>✓</strong>
                    <span>Easy</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <h1>
                  Knowledge<br />
                  becomes <span>power.</span>
                </h1>

                <p>
                  Enter a world where every question is a challenge, every answer builds
                  your score, and every game takes you one step closer to the top.
                </p>

                <div className="intro-stats">
                  <div className="stat">
                    <strong>∞</strong>
                    <span>Questions</span>
                  </div>

                  <div className="stat">
                    <strong>AI</strong>
                    <span>Powered</span>
                  </div>

                  <div className="stat">
                    <strong>×</strong>
                    <span>Multiplier</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* AUTH CARD (SWAPS PLACES ACCORDING TO MODE) */}
        <section className="auth-card">{children}</section>
      </div>
    </main>
  );
};
