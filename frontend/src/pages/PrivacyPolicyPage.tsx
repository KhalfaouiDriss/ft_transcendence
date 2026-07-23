import React from 'react';
import { Link } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import logoImg from '@/assets/logo.png';
import './LegalPages.css';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="legal-wrapper">
      <BackgroundDecoration />

      <div className="app-container">
        <div className="legal-topbar">
          <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'white' }}>
            <img src={logoImg} alt="Aitquiz Logo" className="brand-logo-img" />
            Aitquiz
          </Link>

          <Link to="/login" style={{ textDecoration: 'none' }}>
            <Button variant="primary" size="sm">
              Start Playing →
            </Button>
          </Link>
        </div>

        <Card variant="default" hoverable={false} className="legal-card">
          <Badge variant="eyebrow">Legal & Compliance</Badge>
          <h1>Privacy Policy</h1>
          <span className="last-updated">Last Updated: July 22, 2026</span>

          <div className="legal-content">
            <section>
              <h2>1. Introduction</h2>
              <p>
                Welcome to Aitquiz. We value your privacy and are committed to protecting your
                personal data. This Privacy Policy explains how Aitquiz collects, uses, processes,
                and safeguards your information when you use our AI-powered real-time multiplayer trivia platform.
              </p>
            </section>

            <section>
              <h2>2. Information We Collect</h2>
              <ul>
                <li>
                  <strong>Account Credentials:</strong> First name, last name, nickname, email address, and encrypted passwords.
                </li>
                <li>
                  <strong>OAuth Data:</strong> Profile metadata obtained via 42 Intra authentication where authorized.
                </li>
                <li>
                  <strong>Gameplay & Analytics Data:</strong> Scores, accuracy, answer response speeds, category performance, match history, and global leaderboard rankings.
                </li>
                <li>
                  <strong>Technical Telemetry:</strong> IP addresses, browser types, device identifiers, and local storage state.
                </li>
              </ul>
            </section>

            <section>
              <h2>3. AI Quiz Content Generation</h2>
              <p>
                Aitquiz uses AI algorithms to dynamically generate trivia categories, questions, and choice options. No personally identifiable user data is transmitted to AI generation models.
              </p>
            </section>

            <section>
              <h2>4. Leaderboards & Public Profiles</h2>
              <p>
                Your chosen nickname, avatar, score, and global rank are publicly visible on match scoreboards and the global leaderboard. You may change your nickname at any time via Settings.
              </p>
            </section>

            <section>
              <h2>5. Data Storage & Security</h2>
              <p>
                We employ industry-standard encryption, SSL/TLS transport security, and secure token authentication. Passwords are password-hashed and never exposed in plain text.
              </p>
            </section>

            <section>
              <h2>6. Your Rights & Data Deletion</h2>
              <p>
                You retain full control over your data. You may request account deletion at any time in your Settings panel. Permanent deletion purges your account info, match history, and leaderboard records from our active servers.
              </p>
            </section>
          </div>
        </Card>
      </div>

      <Footer />
    </div>
  );
};
