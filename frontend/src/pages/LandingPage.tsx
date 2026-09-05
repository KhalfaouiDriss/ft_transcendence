import React from 'react';
import { Link } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AnimatedBrandText } from '@/components/ui/AnimatedBrandText';
import logoImg from '@/assets/logo.png';

export const LandingPage: React.FC = () => {
  const scrollToAbout = (e: React.MouseEvent) => {
    e.preventDefault();
    const aboutSection = document.getElementById('about');
    if (aboutSection) {
      aboutSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden">
      <BackgroundDecoration showWordTrains />

      {/* HERO */}
      <main id="main-content" tabIndex={-1} className="min-h-screen flex flex-col items-center justify-center text-center pt-[60px] px-[20px] pb-[40px] relative outline-none">
        <div className="max-w-[900px] relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-[10px] text-[1.4rem] font-extrabold tracking-[-0.04em] mb-[35px]">
            <img src={logoImg} alt="Aitquiz Logo" className="h-[48px] w-auto object-contain drop-shadow-[0_0_20px_rgba(250,204,21,0.4)]" />
            <AnimatedBrandText />
          </div>

          <h1 className="text-[clamp(3.5rem,9vw,8rem)] max-[800px]:text-[clamp(3.2rem,18vw,6rem)] leading-[0.95] tracking-[-0.08em] font-black mb-[30px]">
            Think.<br />
            Play.<br />
            <span className="text-yellow">Master.</span>
          </h1>

          <p className="max-w-[650px] mx-auto text-muted text-[1.1rem] leading-[1.8]">
            A modern AI-powered trivia platform where knowledge becomes a game.
            Challenge yourself, explore new categories, build your score, and compete
            with players from around the world.
          </p>

          <div className="mt-[40px] flex justify-center gap-[15px] flex-wrap">
            <Link to="/login" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="lg">
                Start Playing →
              </Button>
            </Link>

            <a href="#about" onClick={scrollToAbout} style={{ textDecoration: 'none' }}>
              <Button variant="secondary" size="lg" className="relative overflow-hidden !bg-gradient-to-br !from-white/[0.085] !to-white/[0.025] backdrop-blur-[20px] !border !border-border shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:!bg-gradient-to-br hover:!from-white/[0.14] hover:!to-white/5 hover:!border-yellow/40 hover:shadow-[0_8px_30px_rgba(250,204,21,0.15)]">
                Discover Aitquiz <span className="inline-block text-yellow font-black animate-arrow-bounce">↓</span>
              </Button>
            </a>
          </div>

          <div
            className="relative mt-[45px] text-muted text-[0.8rem] tracking-[0.15em] uppercase animate-bounce-slow inline-flex items-center gap-[6px] px-[16px] py-[8px] rounded-full bg-white/5 border border-white/10 backdrop-blur-[10px] transition-all duration-300 select-none cursor-pointer z-10 hover:text-yellow hover:border-yellow/40 hover:bg-yellow/10 hover:shadow-[0_0_20px_rgba(250,204,21,0.2)]"
            onClick={scrollToAbout}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && scrollToAbout(e as any)}
          >
            Scroll to explore <span className="inline-block text-yellow font-extrabold animate-arrow-pulse">↓</span>
          </div>
        </div>
      </main>

      {/* ABOUT SECTION */}
      <section id="about" className="py-[120px] max-[800px]:py-[90px] px-[20px] max-w-[1200px] mx-auto">
        <div className="max-w-[700px] mb-[60px]">
          <Badge variant="eyebrow">The Aitquiz experience</Badge>

          <h2 className="text-[clamp(2.5rem,5vw,4.5rem)] tracking-[-0.06em] leading-none mt-[18px] mb-[20px]">
            Quiz smarter.<br />
            Play harder.
          </h2>

          <p className="text-muted leading-[1.8] text-[1.05rem]">
            Aitquiz combines artificial intelligence, competitive gameplay, and trivia
            to create a dynamic experience where every quiz can feel different.
          </p>
        </div>

        <div className="grid grid-cols-3 max-[800px]:grid-cols-1 gap-[18px]">
          <Card variant="feature" className="after:content-[''] after:absolute after:w-[140px] after:h-[140px] after:rounded-full after:bg-yellow after:opacity-5 after:right-[-50px] after:bottom-[-50px] after:blur-[30px]">
            <div className="w-[52px] h-[52px] flex items-center justify-center rounded-[15px] bg-yellow/12 text-yellow text-[1.5rem] mb-[30px]">✦</div>
            <h3 className="text-[1.3rem] mb-[15px]">AI-Generated Quizzes</h3>
            <p className="text-muted leading-[1.7]">
              Generate quizzes dynamically using AI based on categories, subjects, and topics.
              From programming to history, science, sports, and beyond.
            </p>
          </Card>

          <Card variant="feature" className="after:content-[''] after:absolute after:w-[140px] after:h-[140px] after:rounded-full after:bg-yellow after:opacity-5 after:right-[-50px] after:bottom-[-50px] after:blur-[30px]">
            <div className="w-[52px] h-[52px] flex items-center justify-center rounded-[15px] bg-yellow/12 text-yellow text-[1.5rem] mb-[30px]">×</div>
            <h3 className="text-[1.3rem] mb-[15px]">Multiplier Gameplay</h3>
            <p className="text-muted leading-[1.7]">
              Keep answering correctly to increase your multiplier. The longer your streak,
              the higher your potential score. One mistake can change everything.
            </p>
          </Card>

          <Card variant="feature" className="after:content-[''] after:absolute after:w-[140px] after:h-[140px] after:rounded-full after:bg-yellow after:opacity-5 after:right-[-50px] after:bottom-[-50px] after:blur-[30px]">
            <div className="w-[52px] h-[52px] flex items-center justify-center rounded-[15px] bg-yellow/12 text-yellow text-[1.5rem] mb-[30px]">↗</div>
            <h3 className="text-[1.3rem] mb-[15px]">Global Leaderboard</h3>
            <p className="text-muted leading-[1.7]">
              Track your performance, compete with other players, and climb the global
              leaderboard to prove your knowledge.
            </p>
          </Card>
        </div>
      </section>

      {/* CTA SECTION */}
      <Card variant="default" hoverable={false} className="my-[80px] mb-[120px] mx-auto max-w-[1100px] py-[80px] px-[30px] text-center">
        <Badge variant="eyebrow">Ready?</Badge>

        <h2 className="mt-[18px] mb-[20px] text-[clamp(2rem,4vw,3rem)]">Your next question is waiting.</h2>

        <p className="max-w-[600px] mx-auto mb-[30px] text-muted leading-[1.7]">
          Create an account, choose your category, and start building your place on the
          leaderboard.
        </p>

        <Link to="/login" style={{ textDecoration: 'none' }}>
          <Button variant="primary" size="lg">
            Enter Aitquiz →
          </Button>
        </Link>
      </Card>

      <Footer />
    </div>
  );
};
