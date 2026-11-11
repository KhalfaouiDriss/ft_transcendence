import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Link, useNavigate } from 'react-router-dom';
import { BackgroundDecoration } from '@/components/layout/BackgroundDecoration';
import { Footer } from '@/components/layout/Footer';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import logoImg from '@/assets/logo.png';

interface Section {
  id: string;
  title: string;
}

const SECTIONS: Section[] = [
  { id: 'legal-framework', title: '1. Legal Framework & Moroccan Law 09-08' },
  { id: 'data-controller', title: '2. Data Controller & Contact Information' },
  { id: 'definitions', title: '3. Interpretation & Definitions' },
  { id: 'data-collected', title: '4. Personal Data We Collect' },
  { id: 'legal-basis', title: '5. Legal Basis & Purposes of Processing' },
  { id: 'multiplayer-ai', title: '6. Real-Time Gameplay, Leaderboards & AI Engine' },
  { id: 'cookies-storage', title: '7. Cookies & Local Storage (HTML5)' },
  { id: 'retention', title: '8. Retention & Deletion Schedules' },
  { id: 'security', title: '9. Security Measures & Technical Safeguards' },
  { id: 'transfers', title: '10. Third Parties & Cross-Border Transfers' },
  { id: 'statutory-rights', title: '11. Your Statutory Rights (Law 09-08)' },
  { id: 'cndp-recourse', title: '12. Exercising Rights & CNDP Complaint Procedure' },
  { id: 'minors', title: '13. Children\'s and Minors\' Privacy' },
  { id: 'amendments', title: '14. Policy Updates & Inquiries' },
];

export const PrivacyPolicyPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('legal-framework');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 200;
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveSection(section.id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSection(id);
    }
  };

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden flex flex-col">
      <BackgroundDecoration />

      <div className="max-w-[1240px] w-full mx-auto px-[20px] pt-[30px] z-10 relative flex-1">
        {/* Navigation Bar */}
        <header className="flex items-center justify-between mb-[35px] flex-wrap gap-[15px]">
          <div className="flex items-center gap-[20px]">
            <Button variant="icon" size="custom"
              onClick={() => navigate(-1)} 
              className="text-muted hover:text-white transition-colors flex items-center justify-center p-[8px] bg-white/5 hover:bg-white/10 rounded-full focus:outline-none focus:ring-2 focus:ring-yellow"
              aria-label="Go back to previous page"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m15 18-6-6 6-6"/>
              </svg>
            </Button>
            <Link to="/" className="flex items-center gap-[10px] text-[1.35rem] font-black tracking-[-0.05em] text-white no-underline">
              <img src={logoImg} alt="Aitquiz Logo" className="h-[40px] w-auto object-contain drop-shadow-[0_0_15px_rgba(250,204,21,0.35)]" />
              Aitquiz
            </Link>
          </div>
          <div className="flex items-center gap-[20px]">
            <Link to="/terms" className="text-muted hover:text-white transition-colors text-[0.95rem] font-semibold no-underline">
              Terms of Service →
            </Link>
          </div>
        </header>

        {/* Hero Section */}
        <div className="mb-[35px]">
          <div className="flex items-center gap-[10px] flex-wrap mb-[12px]">
            <Badge variant="yellow" appearance="subtle" shape="pill" size="custom" uppercase={false} className="px-[10px] py-[4px] text-[0.75rem] !font-bold !border-yellow/20">
              <span aria-hidden="true" className="w-[6px] h-[6px] rounded-full bg-yellow animate-pulse" />
              Moroccan Law No. 09-08 Compliant
            </Badge>
            <Badge variant="green" appearance="subtle" shape="pill" size="custom" uppercase={false} className="px-[10px] py-[4px] text-[0.75rem] !font-bold">
              CNDP Aligned & GDPR Harmonized
            </Badge>
            <Badge variant="outline" shape="pill" size="custom" uppercase={false} className="px-[10px] py-[4px] text-[0.75rem] !font-semibold">
              Version 2.0 (Production)
            </Badge>
          </div>
          <h1 className="text-[clamp(2.2rem,4.5vw,3.6rem)] tracking-[-0.05em] text-white font-black leading-[1.1]">
            Privacy Policy
          </h1>
          <p className="text-[0.9rem] text-muted mt-[10px]">
            Last Updated: <strong className="text-white font-semibold">September 05, 2026</strong> • Effective Date: Immediate
          </p>
        </div>

        {/* Main Content Layout with Sticky TOC Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-[35px] mb-[60px] items-start">
          
          {/* Quick Navigation Sidebar */}
          <aside className="hidden lg:block sticky top-[30px]">
            <Card variant="default" className="p-[20px] bg-dark-card/80 backdrop-blur-md border border-border">
              <h2 className="text-[0.85rem] font-bold text-white uppercase tracking-[0.08em] mb-[15px] flex items-center gap-[8px]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-yellow">
                  <line x1="8" y1="6" x2="21" y2="6"></line>
                  <line x1="8" y1="12" x2="21" y2="12"></line>
                  <line x1="8" y1="18" x2="21" y2="18"></line>
                  <line x1="3" y1="6" x2="3.01" y2="6"></line>
                  <line x1="3" y1="12" x2="3.01" y2="12"></line>
                  <line x1="3" y1="18" x2="3.01" y2="18"></line>
                </svg>
                Table of Contents
              </h2>
              <nav aria-label="Privacy Policy Sections">
                <ul className="flex flex-col gap-[4px] list-none p-0 m-0">
                  {SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <Button variant="unstyled" size="custom"
                        onClick={() => scrollToSection(sec.id)}
                        className={`w-full text-left py-[6px] px-[10px] rounded-md text-[0.8rem] transition-colors ${
                          activeSection === sec.id
                            ? 'bg-yellow/10 text-yellow font-bold border-l-2 border-yellow'
                            : 'text-muted hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {sec.title}
                      </Button>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="mt-[20px] pt-[15px] border-t border-border/60">
                <div className="text-[0.75rem] text-muted leading-[1.5]">
                  Need data protection assistance?
                  <a href="mailto:drisspaca4@gmail.com" className="block text-yellow font-semibold hover:underline mt-[4px]">
                    drisspaca4@gmail.com
                  </a>
                </div>
              </div>
            </Card>
          </aside>

          {/* Legal Content Document */}
          <main id="main-content" className="flex flex-col gap-[25px]">
            <Card variant="default" className="p-[40px] max-[768px]:p-[24px] bg-dark-card/90 border border-border leading-[1.75] text-[0.95rem] text-muted">

              {/* SECTION 1 */}
              <section id="legal-framework" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 1.</span> Legal Framework & Moroccan Law No. 09-08
                </h2>
                <p className="mb-[15px]">
                  Welcome to <strong className="text-white">Aitquiz</strong> (&quot;the Service&quot;, &quot;the Platform&quot;, &quot;We&quot;, &quot;Us&quot;, or &quot;Our&quot;). 
                  We take the privacy and security of your personal data with utmost seriousness. This Privacy Policy is established in strict conformity with:
                </p>
                <div className="bg-white/5 border-l-4 border-yellow p-[16px] rounded-r-lg my-[16px] text-white text-[0.9rem]">
                  <strong>Dahir No. 1-09-15 of 22 Safar 1430 (February 18, 2009)</strong> enacting 
                  <strong> Law No. 09-08</strong> relating to the protection of individuals with regard to the processing of personal data 
                  (<em>Loi n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère personnel</em>), 
                  supervised by the <strong>Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)</strong> of the Kingdom of Morocco.
                </div>
                <p>
                  This policy outlines our commitments, procedures, technical mechanisms, and security safeguards regarding the collection, 
                  storage, utilization, and disclosure of personal data when you interact with Aitquiz, participate in real-time competitive trivia matches, 
                  configure two-factor authentication, or access our public global leaderboards.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 2 */}
              <section id="data-controller" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 2.</span> Data Controller & Contact Information
                </h2>
                <p className="mb-[15px]">
                  In accordance with Article 1 of Moroccan Law No. 09-08, the <strong>Data Controller</strong> (&quot;Responsable du Traitement&quot;) 
                  responsible for processing your personal data is:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] my-[18px]">
                  <div className="bg-black/40 p-[18px] rounded-lg border border-border">
                    <span className="text-[0.75rem] font-bold uppercase tracking-wider text-muted block mb-[6px]">Platform / Controller</span>
                    <strong className="text-white text-[1.05rem] block">Aitquiz Project Platform</strong>
                    <span className="text-muted text-[0.85rem] block mt-[4px]">Lead Developer & Legal Representative: Driss Khalfaoui</span>
                    <span className="text-muted text-[0.85rem] block">Kingdom of Morocco</span>
                  </div>
                  <div className="bg-black/40 p-[18px] rounded-lg border border-border">
                    <span className="text-[0.75rem] font-bold uppercase tracking-wider text-muted block mb-[6px]">Data Protection Inquiries</span>
                    <strong className="text-white text-[1.05rem] block">Driss Khalfaoui (DPO Contact)</strong>
                    <a href="mailto:drisspaca4@gmail.com" className="text-yellow text-[0.85rem] block mt-[4px] hover:underline">
                      Email: drisspaca4@gmail.com
                    </a>
                    <span className="text-muted text-[0.85rem] block">Web: www.aitquiz.com</span>
                  </div>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 3 */}
              <section id="definitions" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 3.</span> Interpretation & Definitions
                </h2>
                <p className="mb-[15px]">For the purposes of this Privacy Policy:</p>
                <ul className="list-disc pl-[20px] flex flex-col gap-[10px]">
                  <li>
                    <strong className="text-white">Account:</strong> A unique authenticated profile created for you to access Aitquiz multiplayer rooms, matchmaking, and leaderboards.
                  </li>
                  <li>
                    <strong className="text-white">Personal Data (Données à caractère personnel):</strong> Any information of any type, regardless of its medium, relating to an identified or identifiable natural person (Article 1, Law 09-08).
                  </li>
                  <li>
                    <strong className="text-white">Processing (Traitement):</strong> Any operation or set of operations performed upon personal data, whether or not by automatic means, such as collection, recording, organization, storage, adaptation, consultation, use, transmission, or erasure.
                  </li>
                  <li>
                    <strong className="text-white">42 School Intra OAuth:</strong> Single Sign-On authentication facilitated via the 42 Network API allowing students to log in using 42 credentials.
                  </li>
                  <li>
                    <strong className="text-white">Usage & Telemetry Data:</strong> Real-time match data generated during quiz gameplay, such as latency, answer selection timestamps, and scores.
                  </li>
                  <li>
                    <strong className="text-white">Service:</strong> The Aitquiz web application accessible at www.aitquiz.com and its associated backend microservices.
                  </li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 4 */}
              <section id="data-collected" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 4.</span> Personal Data We Collect
                </h2>
                <p className="mb-[15px]">
                  Under the principle of data minimization (Article 3, Law 09-08), we collect only the data strictly necessary to provide real-time trivia competition and maintain platform security:
                </p>

                <div className="space-y-[18px]">
                  <div className="bg-white/5 p-[18px] rounded-lg border border-border">
                    <h3 className="text-white font-bold text-[1.05rem] mb-[8px] flex items-center gap-[8px]">
                      <span className="w-[8px] h-[8px] rounded-full bg-yellow" />
                      A. Local Account Registration
                    </h3>
                    <ul className="list-disc pl-[20px] space-y-[4px] text-[0.9rem]">
                      <li><strong className="text-white">Nickname / Display Name:</strong> A chosen public handle (maximum 10 characters) used in multiplayer rooms and leaderboards.</li>
                      <li><strong className="text-white">Email Address:</strong> Used for account recovery, notifications, and unique identification.</li>
                      <li><strong className="text-white">Password Hash:</strong> Salted BCrypt cryptographic hash. Plaintext passwords are NEVER stored, logged, or accessible by developers.</li>
                    </ul>
                  </div>

                  <div className="bg-white/5 p-[18px] rounded-lg border border-border">
                    <h3 className="text-white font-bold text-[1.05rem] mb-[8px] flex items-center gap-[8px]">
                      <span className="w-[8px] h-[8px] rounded-full bg-yellow" />
                      B. 42 Network Intra OAuth 2.0 Integration
                    </h3>
                    <ul className="list-disc pl-[20px] space-y-[4px] text-[0.9rem]">
                      <li><strong className="text-white">42 Login Identifier:</strong> Read-only username retrieved securely from 42 Intra API.</li>
                      <li><strong className="text-white">42 Intra Email:</strong> Canonical school email address.</li>
                      <li><strong className="text-white">Intra Profile Avatar URL:</strong> Official profile picture hosted on 42 Network CDN. In compliance with 42 Common Core standards, Intra-linked identities cannot be altered within Aitquiz to ensure student accountability.</li>
                    </ul>
                  </div>

                  <div className="bg-white/5 p-[18px] rounded-lg border border-border">
                    <h3 className="text-white font-bold text-[1.05rem] mb-[8px] flex items-center gap-[8px]">
                      <span className="w-[8px] h-[8px] rounded-full bg-yellow" />
                      C. Two-Factor Authentication (2FA TOTP)
                    </h3>
                    <ul className="list-disc pl-[20px] space-y-[4px] text-[0.9rem]">
                      <li><strong className="text-white">TOTP Secret Key:</strong> Stored using AES-256 equivalent database encryption to generate time-synchronized one-time verification tokens.</li>
                    </ul>
                  </div>

                  <div className="bg-white/5 p-[18px] rounded-lg border border-border">
                    <h3 className="text-white font-bold text-[1.05rem] mb-[8px] flex items-center gap-[8px]">
                      <span className="w-[8px] h-[8px] rounded-full bg-yellow" />
                      D. Real-Time Gameplay & Match Telemetry
                    </h3>
                    <ul className="list-disc pl-[20px] space-y-[4px] text-[0.9rem]">
                      <li><strong className="text-white">Match Statistics:</strong> Total score, questions answered correctly/incorrectly, response latency (in milliseconds), podium rank.</li>
                      <li><strong className="text-white">Connection Telemetry:</strong> STOMP WebSocket session identifiers, ping/pong latency, reconnection timestamps to detect disconnections and calculate fair match scores.</li>
                    </ul>
                  </div>

                  <div className="bg-white/5 p-[18px] rounded-lg border border-border">
                    <h3 className="text-white font-bold text-[1.05rem] mb-[8px] flex items-center gap-[8px]">
                      <span className="w-[8px] h-[8px] rounded-full bg-yellow" />
                      E. Diagnostic & Security Logs
                    </h3>
                    <ul className="list-disc pl-[20px] space-y-[4px] text-[0.9rem]">
                      <li><strong className="text-white">Network & Device Identifiers:</strong> IP address, user agent, browser type, and operating system collected automatically to defend against DDoS attacks, brute-force attempts, and automated scripting bots.</li>
                    </ul>
                  </div>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 5 */}
              <section id="legal-basis" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 5.</span> Legal Basis & Purposes of Processing
                </h2>
                <p className="mb-[15px]">
                  Under Article 4 of Moroccan Law No. 09-08, personal data processing is lawful only when grounded upon an authorized legal basis. We process your data under the following legitimate grounds:
                </p>

                <div className="overflow-x-auto my-[15px]">
                  <table className="w-full text-left border-collapse border border-border text-[0.88rem]">
                    <thead>
                      <tr className="bg-white/5 text-white">
                        <th className="p-[12px] border border-border">Processing Purpose</th>
                        <th className="p-[12px] border border-border">Categories of Data</th>
                        <th className="p-[12px] border border-border">Legal Basis (Law 09-08, Art. 4)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      <tr>
                        <td className="p-[12px] border border-border font-medium text-white">User Authentication & Profile Setup</td>
                        <td className="p-[12px] border border-border">Email, nickname, password hash, 42 Intra profile</td>
                        <td className="p-[12px] border border-border text-yellow">Performance of Contract / User Agreement</td>
                      </tr>
                      <tr>
                        <td className="p-[12px] border border-border font-medium text-white">Multiplayer Matchmaking & WebSockets</td>
                        <td className="p-[12px] border border-border">WebSocket session ID, room ID, live answer choices</td>
                        <td className="p-[12px] border border-border text-yellow">Performance of Contract (Real-time gameplay)</td>
                      </tr>
                      <tr>
                        <td className="p-[12px] border border-border font-medium text-white">Global Leaderboard & Match History</td>
                        <td className="p-[12px] border border-border">Nickname, avatar, wins, score, win rate</td>
                        <td className="p-[12px] border border-border text-yellow">Legitimate Interest (Competitive gaming)</td>
                      </tr>
                      <tr>
                        <td className="p-[12px] border border-border font-medium text-white">Two-Factor Authentication (2FA)</td>
                        <td className="p-[12px] border border-border">TOTP secret key, validation codes</td>
                        <td className="p-[12px] border border-border text-yellow">User Consent & Platform Security</td>
                      </tr>
                      <tr>
                        <td className="p-[12px] border border-border font-medium text-white">Anti-Cheating & Bot Defense</td>
                        <td className="p-[12px] border border-border">IP address, request rate, response timestamps</td>
                        <td className="p-[12px] border border-border text-yellow">Legitimate Interest & Fair Play Enforcement</td>
                      </tr>
                      <tr>
                        <td className="p-[12px] border border-border font-medium text-white">Legal & Regulatory Compliance</td>
                        <td className="p-[12px] border border-border">Access logs, deletion records, CNDP audits</td>
                        <td className="p-[12px] border border-border text-yellow">Compliance with Legal Obligations</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 6 */}
              <section id="multiplayer-ai" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 6.</span> Real-Time Gameplay, Leaderboards & AI Engine
                </h2>
                
                <h3 className="text-white font-bold text-[1.1rem] mt-[15px] mb-[8px]">
                  A. Public Game Arena & Leaderboard Visibility
                </h3>
                <p className="mb-[15px]">
                  Aitquiz is a public competitive gaming platform. When participating in multiplayer lobbies or ranking on the Global Leaderboard, 
                  your <strong className="text-white">Nickname</strong>, <strong className="text-white">Avatar</strong>, 
                  <strong className="text-white">Total Wins</strong>, <strong className="text-white">Win Rate</strong>, and 
                  <strong className="text-white">Total Points</strong> are publicly visible to other authenticated players. 
                  Your private credentials (email address, password hashes, and 2FA secrets) are <strong className="text-white">never</strong> displayed or exposed.
                </p>

                <h3 className="text-white font-bold text-[1.1rem] mt-[20px] mb-[8px]">
                  B. AI Question Engine Architecture (Privacy by Design)
                </h3>
                <div className="bg-yellow/10 border border-yellow/20 p-[18px] rounded-lg text-white text-[0.9rem] mb-[15px]">
                  <strong className="text-yellow block mb-[4px]">Zero Personal Data Exposure to AI:</strong>
                  Our question generation microservice (FastAPI + Groq / OpenAI LLM integration) is strictly content-oriented. 
                  Trivia questions are generated based solely on category themes (e.g., Computer Science, History, Science) and difficulty parameters. 
                  <strong className="text-yellow"> No player names, emails, IP addresses, or personal identifiers are ever transmitted to or processed by AI models.</strong>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 7 */}
              <section id="cookies-storage" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 7.</span> Cookies & Local Storage (HTML5)
                </h2>
                <p className="mb-[15px]">
                  Aitquiz employs a minimal, privacy-centric storage model. We do NOT use third-party behavioral advertising cookies, 
                  trackers, or cross-site fingerprinting scripts.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] my-[15px]">
                  <div className="bg-white/5 p-[16px] rounded-lg border border-border">
                    <strong className="text-white block mb-[6px]">Essential HTML5 LocalStorage</strong>
                    <ul className="list-disc pl-[18px] space-y-[6px] text-[0.88rem]">
                      <li><code className="text-yellow bg-black/40 px-[4px] py-[2px] rounded">token</code>: JWT bearer token ensuring authenticated access to API routes.</li>
                      <li><code className="text-yellow bg-black/40 px-[4px] py-[2px] rounded">auth_user</code>: Cached profile summary for zero-latency UI rendering.</li>
                      <li><code className="text-yellow bg-black/40 px-[4px] py-[2px] rounded">settings</code>: User sound and theme preferences.</li>
                    </ul>
                  </div>
                  <div className="bg-white/5 p-[16px] rounded-lg border border-border">
                    <strong className="text-white block mb-[6px]">No Commercial Trackers</strong>
                    <p className="text-[0.88rem]">
                      We do not integrate Google AdSense, Meta Pixel, or commercial analytics trackers. 
                      You are completely free from targeted advertising profiles while competing on Aitquiz.
                    </p>
                  </div>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 8 */}
              <section id="retention" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 8.</span> Retention & Deletion Schedules
                </h2>
                <p className="mb-[15px]">
                  Pursuant to Article 3 of Law No. 09-08, personal data is kept in a form which permits identification of data subjects 
                  for no longer than is necessary for the purposes for which the data were collected:
                </p>
                
                <ul className="list-disc pl-[20px] space-y-[10px] my-[15px]">
                  <li>
                    <strong className="text-white">Active User Accounts:</strong> Retained for the duration of your registered relationship with Aitquiz.
                  </li>
                  <li>
                    <strong className="text-white">Inactive Accounts:</strong> If an account exhibits zero login activity for <strong className="text-white">24 consecutive months</strong>, 
                    it will be flagged for archival and permanent erasure after notice.
                  </li>
                  <li>
                    <strong className="text-white">Technical & Connection Logs:</strong> Server logs (IP address, timestamps) are retained for a maximum of 
                    <strong className="text-white"> 6 months</strong> for cybersecurity investigation, after which they are systematically deleted.
                  </li>
                  <li>
                    <strong className="text-white">Aggregated Anonymized Metrics:</strong> Anonymized trivia statistics (e.g. global question accuracy rates) 
                    are stripped of all personal identifiers and may be retained indefinitely for platform balancing.
                  </li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 9 */}
              <section id="security" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 9.</span> Security Measures & Technical Safeguards
                </h2>
                <p className="mb-[15px]">
                  In accordance with <strong className="text-white">Article 23 of Moroccan Law No. 09-08</strong>, Aitquiz implements 
                  rigorous technical and organizational measures to safeguard personal data against unauthorized destruction, accidental loss, 
                  alteration, or unauthorized access:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] my-[18px]">
                  <div className="p-[16px] rounded-lg bg-black/40 border border-border">
                    <span className="text-yellow font-bold block mb-[4px]">Cryptographic Password Storage</span>
                    <p className="text-[0.88rem]">
                      All local user passwords are treated with one-way BCrypt hashing with a secure salt factor. Plain passwords are never written to database tables or logs.
                    </p>
                  </div>
                  <div className="p-[16px] rounded-lg bg-black/40 border border-border">
                    <span className="text-yellow font-bold block mb-[4px]">Encrypted Two-Factor Secrets</span>
                    <p className="text-[0.88rem]">
                      TOTP secret keys generated for 2FA are encrypted at rest. Verification is executed via RFC 6238 time-step algorithms.
                    </p>
                  </div>
                  <div className="p-[16px] rounded-lg bg-black/40 border border-border">
                    <span className="text-yellow font-bold block mb-[4px]">Encrypted Transmission (TLS & WSS)</span>
                    <p className="text-[0.88rem]">
                      All HTTP traffic is secured via modern TLS (HTTPS). Real-time STOMP communications operate over Secure WebSockets (WSS).
                    </p>
                  </div>
                  <div className="p-[16px] rounded-lg bg-black/40 border border-border">
                    <span className="text-yellow font-bold block mb-[4px]">Stateless JWT & Session Defense</span>
                    <p className="text-[0.88rem]">
                      JSON Web Tokens carry strict cryptographically signed expiry timestamps to prevent replay attacks and session hijacking.
                    </p>
                  </div>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 10 */}
              <section id="transfers" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 10.</span> Third Parties & Cross-Border Transfers
                </h2>
                <p className="mb-[15px]">
                  In conformity with <strong className="text-white">Articles 43 and 44 of Moroccan Law No. 09-08</strong>, personal data 
                  may only be transferred to international jurisdictions that guarantee an adequate level of personal data protection.
                </p>
                <ul className="list-disc pl-[20px] space-y-[8px] my-[15px]">
                  <li>
                    <strong className="text-white">42 Network (France / European Union):</strong> When opting to authenticate via 42 Intra, 
                    OAuth handshakes interact with 42 Network infrastructure located in France under the General Data Protection Regulation (GDPR), 
                    ensuring reciprocal high-level data protection recognized under international bilateral standards.
                  </li>
                  <li>
                    <strong className="text-white">Hosting Infrastructure:</strong> Dedicated application servers adhere to strict ISO/IEC 27001 data center 
                    security requirements with robust access controls.
                  </li>
                  <li>
                    <strong className="text-white">No Commercial Data Reselling:</strong> We do NOT sell, rent, or trade your personal data to any commercial broker or advertiser.
                  </li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 11 */}
              <section id="statutory-rights" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 11.</span> Your Statutory Rights (Law 09-08)
                </h2>
                <p className="mb-[15px]">
                  Under Chapters II and III of Moroccan Law No. 09-08, you possess explicit legal rights regarding your personal information:
                </p>

                <div className="space-y-[14px] my-[18px]">
                  <div className="p-[14px] bg-white/5 rounded-lg border-l-4 border-yellow">
                    <strong className="text-white block">1. Right to Information (Article 5 - Droit à l&apos;information)</strong>
                    <span className="text-[0.88rem]">You have the right to know what data is collected, for what purposes, and who the recipients are prior to processing.</span>
                  </div>
                  <div className="p-[14px] bg-white/5 rounded-lg border-l-4 border-yellow">
                    <strong className="text-white block">2. Right of Access (Article 7 - Droit d&apos;accès)</strong>
                    <span className="text-[0.88rem]">You have the right to obtain confirmation as to whether your personal data is processed and to request a copy of all personal records held about you.</span>
                  </div>
                  <div className="p-[14px] bg-white/5 rounded-lg border-l-4 border-yellow">
                    <strong className="text-white block">3. Right of Rectification (Article 8 - Droit de rectification)</strong>
                    <span className="text-[0.88rem]">You have the right to update, correct, or complete inaccurate or incomplete personal data via your Profile Settings.</span>
                  </div>
                  <div className="p-[14px] bg-white/5 rounded-lg border-l-4 border-yellow">
                    <strong className="text-white block">4. Right to Object & Erasure (Article 9 - Droit d&apos;opposition et de suppression)</strong>
                    <span className="text-[0.88rem]">You have the right to object to processing on legitimate grounds and demand the total erasure of your personal data and account (&quot;Right to be Forgotten&quot;).</span>
                  </div>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 12 */}
              <section id="cndp-recourse" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 12.</span> Exercising Rights & CNDP Complaint Procedure
                </h2>
                <p className="mb-[15px]">
                  You can exercise any of your statutory rights under Law 09-08 at any time without fees through the following channels:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px] my-[18px]">
                  <div className="bg-black/40 p-[18px] rounded-lg border border-border">
                    <strong className="text-white block mb-[6px] flex items-center gap-[6px]">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-yellow">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                        <polyline points="22,6 12,13 2,6"></polyline>
                      </svg>
                      Direct Contact with Controller
                    </strong>
                    <p className="text-[0.88rem] mb-[8px]">
                      Submit your written request, including your account nickname and email verification, to:
                    </p>
                    <a href="mailto:drisspaca4@gmail.com" className="text-yellow text-[0.88rem] font-bold block hover:underline">
                      drisspaca4@gmail.com
                    </a>
                    <span className="text-muted text-[0.8rem] block mt-[6px]">We acknowledge and process requests within 30 days maximum.</span>
                  </div>

                  <div className="bg-black/40 p-[18px] rounded-lg border border-border">
                    <strong className="text-white block mb-[6px] flex items-center gap-[6px]">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-yellow">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                      </svg>
                      Right to File a Complaint with CNDP
                    </strong>
                    <p className="text-[0.88rem] mb-[8px]">
                      If you believe your rights under Law No. 09-08 have been infringed, you have the legal right to submit a formal complaint to:
                    </p>
                    <div className="text-[0.82rem] text-white">
                      <strong>Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)</strong><br />
                      Boulevard Annakhil, Immeuble Les Patios, 3ème étage, Hay Riad, Rabat, Maroc<br />
                      Web: <a href="https://www.cndp.ma" target="_blank" rel="noopener noreferrer" className="text-yellow hover:underline">www.cndp.ma</a> | Email: <a href="mailto:contact@cndp.ma" className="text-yellow hover:underline">contact@cndp.ma</a>
                    </div>
                  </div>
                </div>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 13 */}
              <section id="minors" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 13.</span> Children&apos;s and Minors&apos; Privacy
                </h2>
                <p className="mb-[15px]">
                  Aitquiz is an educational competitive quiz game designed primarily for higher-education students, adult competitive players, 
                  and the 42 Network community.
                </p>
                <p>
                  The platform is directed to individuals aged <strong className="text-white">16 years and older</strong>. 
                  We do not knowingly collect personal data from minors under 16 without demonstrable parental or legal guardian consent. 
                  If we become aware that personal information has been collected from a child under 16 without proper authorization, 
                  we will immediately take steps to permanently delete such information from our databases.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 14 */}
              <section id="amendments" className="mb-[20px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 14.</span> Policy Updates & Inquiries
                </h2>
                <p className="mb-[15px]">
                  We reserve the right to revise or update this Privacy Policy periodically to reflect enhancements in game features, 
                  cybersecurity measures, or regulatory updates issued by the CNDP.
                </p>
                <p className="mb-[15px]">
                  When material changes occur, we will notify players through an in-app announcement banner or email notification prior to 
                  the changes taking effect, and update the &quot;Last Updated&quot; date at the top of this document. Continued use of Aitquiz 
                  following notice constitutes acknowledgment of the revised Privacy Policy.
                </p>
                <div className="bg-white/5 p-[18px] rounded-lg border border-border flex items-center justify-between flex-wrap gap-[15px] mt-[25px]">
                  <div>
                    <strong className="text-white block text-[1rem]">Questions or Concerns?</strong>
                    <span className="text-muted text-[0.85rem]">Reach out directly to our Lead Representative.</span>
                  </div>
                  <a
                    href="mailto:drisspaca4@gmail.com"
                    className="px-[20px] py-[10px] rounded-lg bg-yellow text-dark font-bold text-[0.9rem] hover:bg-yellow-light transition-colors no-underline shadow-lg"
                  >
                    Contact Data Protection Team →
                  </a>
                </div>
              </section>

            </Card>
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
};
