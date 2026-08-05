import React from 'react';
import { Link } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Card } from '@/components/ui/Card';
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
          <div className="legal-links">
            <Link to="/terms">Terms of Service</Link>
          </div>
        </div>

        <main className="legal-content">
          <Card variant="default" className="legal-card">
            <div className="legal-header">
              <h1>Privacy Policy</h1>
              <p className="last-updated">Last Updated: July 24, 2026</p>
            </div>
            
            <div className="legal-body">
              <p>
                Welcome to Aitquiz! We are committed to protecting your personal information and your right to privacy. 
                If you have any questions or concerns about our policy, or our practices with regards to your personal 
                information, please contact us.
              </p>

              <h2>1. Information We Collect</h2>
              <p>
                We collect personal information that you voluntarily provide to us when you register on the Services, 
                express an interest in obtaining information about us or our products and Services, when you participate 
                in activities on the Services (such as by posting in our public forums, participating in multiplayer games) 
                or otherwise when you contact us.
              </p>
              <ul>
                <li><strong>Personal Data:</strong> Usernames, email addresses, and passwords.</li>
                <li><strong>Gameplay Data:</strong> Quiz scores, accuracy, speed metrics, match history, and leaderboards.</li>
                <li><strong>Device Data:</strong> IP address, browser type, and operating system for analytics and security.</li>
              </ul>

              <h2>2. How We Use Your Information</h2>
              <p>
                We process your information for purposes based on legitimate business interests, the fulfillment of our contract 
                with you, compliance with our legal obligations, and/or your consent. Specifically, we use your data to:
              </p>
              <ul>
                <li>Facilitate account creation and logon process.</li>
                <li>Manage user accounts and maintain the global leaderboard.</li>
                <li>Monitor and prevent cheating or disruptive behavior in multiplayer rooms.</li>
                <li>Improve our quiz algorithms and overall service stability.</li>
              </ul>

              <h2>3. Children's Privacy (COPPA & GDPR-K Compliance)</h2>
              <p>
                Aitquiz is committed to protecting the privacy of children. If you are under 13 (or under 16 in certain EU regions), 
                you must have your parent or legal guardian's permission to use our platform. We do not knowingly collect personal 
                identifiable information from children under 13 without verifiable parental consent. If we learn we have collected 
                such data, we will delete it promptly.
              </p>

              <h2>4. Third-Party Sharing</h2>
              <p>
                We do not sell your personal data. We only share information with third parties that perform services for us or on our behalf, 
                such as hosting providers and analytics tools. These third parties are bound by strict confidentiality agreements.
              </p>

              <h2>5. Data Security and Retention</h2>
              <p>
                We have implemented appropriate technical and organizational security measures (including industry-standard encryption) designed 
                to protect the security of any personal information we process. We will only keep your personal information for as long as it is 
                necessary for the purposes set out in this privacy policy, unless a longer retention period is required by law.
              </p>

              <h2>6. Your Privacy Rights</h2>
              <p>
                Depending on your location (e.g., European Economic Area), you have rights that allow you greater access to and control over your 
                personal information, including the right to request access to your data, request data deletion ("right to be forgotten"), or restrict processing.
                You can manage or delete your account at any time from your Profile Settings.
              </p>

              <h2>7. Contact Us</h2>
              <p>
                If you have questions or comments about this policy, you may email us at privacy@aitquiz.com.
              </p>
            </div>
          </Card>
        </main>
      </div>

      <Footer />
    </div>
  );
};
