import React from 'react';
import { Link } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Card } from '@/components/ui/Card';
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
          <div className="legal-links">
            <Link to="/privacy">Privacy Policy</Link>
          </div>
        </div>

        <main className="legal-content">
          <Card variant="default" className="legal-card">
            <div className="legal-header">
              <h1>Terms of Service</h1>
              <p className="last-updated">Last Updated: July 24, 2026</p>
            </div>
            
            <div className="legal-body">
              <p>
                Welcome to Aitquiz! These Terms of Service ("Terms") govern your use of the Aitquiz website, 
                application, and multiplayer quiz services (the "Services"). By accessing or using the Services, 
                you agree to be bound by these Terms.
              </p>

              <h2>1. Acceptance of Terms</h2>
              <p>
                By creating an account or playing on Aitquiz, you agree to these Terms. If you do not agree to 
                all the terms and conditions of this agreement, you may not access the website or use any services.
              </p>

              <h2>2. User Accounts and Responsibilities</h2>
              <p>
                To access certain features of the Services, such as global leaderboards and achievements, you must 
                register for an account. You agree to:
              </p>
              <ul>
                <li>Provide accurate, current, and complete information during registration.</li>
                <li>Maintain the security of your password and accept all risks of unauthorized access.</li>
                <li>Notify us immediately if you discover or suspect any security breaches related to the Services.</li>
              </ul>
              <p>
                You are responsible for all activities that occur under your account. We reserve the right to suspend 
                or terminate accounts that violate these Terms.
              </p>

              <h2>3. Prohibited Conduct</h2>
              <p>
                Aitquiz is designed to be a fair, fun, and competitive environment. You agree not to:
              </p>
              <ul>
                <li>Use automated scripts, bots, or third-party software to gain an unfair advantage (cheating).</li>
                <li>Exploit bugs, undocumented features, or design errors to gain access that is otherwise unavailable.</li>
                <li>Engage in abusive, harassing, or toxic behavior towards other players in multiplayer rooms.</li>
                <li>Reverse engineer, decompile, or disassemble any aspect of the Services.</li>
              </ul>
              <p>
                Violation of these rules will result in immediate disqualification from leaderboards and permanent account termination.
              </p>

              <h2>4. Intellectual Property</h2>
              <p>
                All content on Aitquiz, including but not limited to the logo, visual design, game mechanics, and question databases, 
                is the exclusive property of Aitquiz or its licensors. You may not reproduce, distribute, or create derivative works 
                without our express written permission.
              </p>

              <h2>5. Limitation of Liability</h2>
              <p>
                The Services are provided "as is" and "as available" without warranties of any kind, either express or implied. 
                Aitquiz shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss 
                of profits or revenues, whether incurred directly or indirectly, or any loss of data, use, goodwill, or other intangible 
                losses resulting from your access to or use of the Services.
              </p>

              <h2>6. Modifications to the Service</h2>
              <p>
                We reserve the right to modify, suspend, or discontinue, temporarily or permanently, the Services or any part of them 
                with or without notice. You agree that we will not be liable to you or any third party for any modification, suspension, 
                or discontinuance of the Services.
              </p>

              <h2>7. Governing Law</h2>
              <p>
                These Terms shall be governed by and construed in accordance with the laws of the jurisdiction in which Aitquiz operates, 
                without regard to its conflict of law provisions.
              </p>

              <h2>8. Contact Us</h2>
              <p>
                If you have any questions about these Terms, please contact us at support@aitquiz.com.
              </p>
            </div>
          </Card>
        </main>
      </div>

      <Footer />
    </div>
  );
};
