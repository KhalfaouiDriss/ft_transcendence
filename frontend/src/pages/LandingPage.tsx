import React from 'react';
import { Link } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AnimatedBrandText } from '@/components/ui/AnimatedBrandText';
import logoImg from '@/assets/logo.png';
import './LandingPage.css';

export const LandingPage: React.FC = () => {
  const scrollToAbout = (e: React.MouseEvent) => {
    e.preventDefault();
    const aboutSection = document.getElementById('about');
    if (aboutSection) {
      aboutSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="landing-wrapper">
      <BackgroundDecoration showWordTrains />

      {/* HERO */}
      <main className="hero">
        <div className="hero-content">
          <div className="brand">
            <img src={logoImg} alt="Aitquiz Logo" className="brand-logo-img" />
            <AnimatedBrandText />
          </div>

          <h1>
            Think.<br />
            Play.<br />
            <span>Master.</span>
          </h1>

          <p className="hero-description">
            A modern AI-powered trivia platform where knowledge becomes a game.
            Challenge yourself, explore new categories, build your score, and compete
            with players from around the world.
          </p>

          <div className="hero-actions">
            <Link to="/login" style={{ textDecoration: 'none' }}>
              <Button variant="primary" size="lg">
                Start Playing →
              </Button>
            </Link>

            <a href="#about" onClick={scrollToAbout} style={{ textDecoration: 'none' }}>
              <Button variant="secondary" size="lg" className="discover-btn">
                Discover Aitquiz <span className="discover-arrow">↓</span>
              </Button>
            </a>
          </div>

          <div
            className="scroll-indicator"
            onClick={scrollToAbout}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && scrollToAbout(e as any)}
          >
            Scroll to explore <span className="indicator-arrow">↓</span>
          </div>
        </div>
      </main>

      {/* ABOUT SECTION */}
      <section id="about" className="section">
        <div className="section-header">
          <Badge variant="eyebrow">The Aitquiz experience</Badge>

          <h2>
            Quiz smarter.<br />
            Play harder.
          </h2>

          <p className="section-description">
            Aitquiz combines artificial intelligence, competitive gameplay, and trivia
            to create a dynamic experience where every quiz can feel different.
          </p>
        </div>

        <div className="features">
          <Card variant="feature" className="feature-card">
            <div className="feature-icon">✦</div>
            <h3>AI-Generated Quizzes</h3>
            <p>
              Generate quizzes dynamically using AI based on categories, subjects, and topics.
              From programming to history, science, sports, and beyond.
            </p>
          </Card>

          <Card variant="feature" className="feature-card">
            <div className="feature-icon">×</div>
            <h3>Multiplier Gameplay</h3>
            <p>
              Keep answering correctly to increase your multiplier. The longer your streak,
              the higher your potential score. One mistake can change everything.
            </p>
          </Card>

          <Card variant="feature" className="feature-card">
            <div className="feature-icon">↗</div>
            <h3>Global Leaderboard</h3>
            <p>
              Track your performance, compete with other players, and climb the global
              leaderboard to prove your knowledge.
            </p>
          </Card>
        </div>
      </section>

      {/* CTA SECTION */}
      <Card variant="default" hoverable={false} className="cta">
        <Badge variant="eyebrow">Ready?</Badge>

        <h2>Your next question is waiting.</h2>

        <p>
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
