import React from 'react';
import { Link } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import logoImg from '@/assets/logo.png';
import './LegalPages.css';

export const TermsOfServicePage: React.FC = () => {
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
          <Badge variant="eyebrow">Terms & Conditions</Badge>
          <h1>Terms of Service</h1>
          <span className="last-updated">Last Updated: July 22, 2026</span>

          <div className="legal-content">
            <section>
              <h2>1. Agreement to Terms</h2>
              <p>
                By accessing or using the Aitquiz platform, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.
              </p>
            </section>

            <section>
              <h2>2. User Accounts & Integrity</h2>
              <p>
                You are responsible for maintaining the confidentiality of your account credentials. Automated bots, script exploitation, client-side score tampering, or early answer inspection strictly violate our terms and will result in immediate account termination.
              </p>
            </section>

            <section>
              <h2>3. Multiplayer Gameplay & Room Administration</h2>
              <p>
                Room administrators have the authority to configure room rules and start games. Players must adhere to fair play during timed trivia rounds. Server-side calculation remains authoritative for all game outcomes.
              </p>
            </section>

            <section>
              <h2>4. Intellectual Property & AI Quizzes</h2>
              <p>
                All software, designs, trademarks, and AI-generated quiz structures on Aitquiz belong to Aitquiz and its licensors. Content generated for gameplay is licensed to users solely for in-game participation.
              </p>
            </section>

            <section>
              <h2>5. Limitation of Liability</h2>
              <p>
                Aitquiz provides the platform on an "as is" and "as available" basis without warranties of uninterrupted service or absolute uptime during competitive matches.
              </p>
            </section>

            <section>
              <h2>6. Modifications to Terms</h2>
              <p>
                We reserve the right to modify these terms at any time. Continued use of Aitquiz after modifications constitutes acceptance of updated terms.
              </p>
            </section>
          </div>
        </Card>
      </div>

      <Footer />
    </div>
  );
};
