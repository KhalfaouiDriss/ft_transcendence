import React from 'react';
import { Card } from '@/components/ui/Card';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { AnimatedBrandText } from '@/components/ui/AnimatedBrandText';
import logoImg from '@/assets/logo.png';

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
    <main id="main-content" tabIndex={-1} className="min-h-screen w-full flex flex-col justify-center items-center py-[40px] px-[20px] relative overflow-y-auto overflow-x-hidden">
      <BackgroundDecoration />

      <div className={`w-full max-w-[1050px] my-auto grid grid-cols-2 gap-[35px] items-center z-10 transition-all duration-[550ms] ease-[cubic-bezier(0.16,1,0.3,1)] max-[850px]:grid-cols-1 max-[850px]:max-w-[520px] max-[850px]:my-[16px] ${
        isForgot
          ? "max-[850px]:![grid-template-areas:'card'_'intro'] [grid-template-areas:'intro_card']"
          : isSignup
            ? "max-[850px]:![grid-template-areas:'card'_'intro'] [grid-template-areas:'card_intro']"
            : "max-[850px]:![grid-template-areas:'card'_'intro'] [grid-template-areas:'intro_card']"
      }`}>
        {/* INTRO SIDEBAR (SWAPS PLACES ACCORDING TO MODE) */}
        <section className="[grid-area:intro] py-[20px] px-[30px] transition-all duration-[550ms] ease-[cubic-bezier(0.16,1,0.3,1)] max-[850px]:text-center max-[850px]:p-[15px]">
          <div className="inline-flex items-center gap-[10px] text-[1.35rem] font-extrabold tracking-[-0.04em] mb-[35px] max-[850px]:mb-[20px]">
            <img src={logoImg} alt="Aitquiz Logo" className="h-[44px] w-auto object-contain drop-shadow-[0_0_18px_rgba(250,204,21,0.35)]" />
            <AnimatedBrandText />
          </div>

          <div key={mode} className="animate-intro-fade">
            {isSignup ? (
              <>
                <h1 className="text-[clamp(2.8rem,5vw,4.8rem)] max-[500px]:text-[2.8rem] leading-[0.98] tracking-[-0.07em] mb-[20px] font-black">
                  Join the<br />
                  Aitquiz <span className="text-yellow">arena.</span>
                </h1>

                <p className="max-w-[470px] text-muted leading-[1.7] text-[1.02rem] max-[850px]:mx-auto">
                  Create your account today to unlock custom quizzes, challenge friends in
                  real-time lobbies, and climb the global leaderboard.
                </p>

                <div className="flex gap-[35px] mt-[35px] max-[850px]:justify-center max-[500px]:gap-[20px]">
                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">#1</strong>
                    <span className="text-muted text-[0.85rem]">Ranking</span>
                  </div>

                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">⚡</strong>
                    <span className="text-muted text-[0.85rem]">Real-time</span>
                  </div>

                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">🏆</strong>
                    <span className="text-muted text-[0.85rem]">Rewards</span>
                  </div>
                </div>
              </>
            ) : isForgot ? (
              <>
                <h1 className="text-[clamp(2.8rem,5vw,4.8rem)] max-[500px]:text-[2.8rem] leading-[0.98] tracking-[-0.07em] mb-[20px] font-black">
                  Reset your<br />
                  <span className="text-yellow">password.</span>
                </h1>

                <p className="max-w-[470px] text-muted leading-[1.7] text-[1.02rem] max-[850px]:mx-auto">
                  Forgot your password? No problem. Follow the secure steps to recover your access
                  and get back into the game immediately.
                </p>

                <div className="flex gap-[35px] mt-[35px] max-[850px]:justify-center max-[500px]:gap-[20px]">
                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">🔒</strong>
                    <span className="text-muted text-[0.85rem]">Secure</span>
                  </div>

                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">⚡</strong>
                    <span className="text-muted text-[0.85rem]">Fast</span>
                  </div>

                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">✓</strong>
                    <span className="text-muted text-[0.85rem]">Easy</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <h1 className="text-[clamp(2.8rem,5vw,4.8rem)] max-[500px]:text-[2.8rem] leading-[0.98] tracking-[-0.07em] mb-[20px] font-black">
                  Knowledge<br />
                  becomes <span className="text-yellow">power.</span>
                </h1>

                <p className="max-w-[470px] text-muted leading-[1.7] text-[1.02rem] max-[850px]:mx-auto">
                  Enter a world where every question is a challenge, every answer builds
                  your score, and every game takes you one step closer to the top.
                </p>

                <div className="flex gap-[35px] mt-[35px] max-[850px]:justify-center max-[500px]:gap-[20px]">
                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">∞</strong>
                    <span className="text-muted text-[0.85rem]">Questions</span>
                  </div>

                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">AI</strong>
                    <span className="text-muted text-[0.85rem]">Powered</span>
                  </div>

                  <div className="stat">
                    <strong className="block text-[1.5rem] text-yellow mb-[4px] font-extrabold">×</strong>
                    <span className="text-muted text-[0.85rem]">Multiplier</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* AUTH CARD (SWAPS PLACES ACCORDING TO MODE) */}
        <Card as="section" variant="plain" hoverable={false} className="[grid-area:card] w-full py-[30px] px-[34px] rounded-[24px] bg-gradient-to-br from-white/[0.085] to-white/[0.035] backdrop-blur-[25px] shadow-[0_30px_100px_rgba(0,0,0,0.35)] transition-all duration-[550ms] ease-[cubic-bezier(0.16,1,0.3,1)] max-[500px]:p-[22px]">{children}</Card>
      </div>
    </main>
  );
};
