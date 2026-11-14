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
  { id: 'acceptance', title: '1. Acceptance of Terms' },
  { id: 'eligibility', title: '2. Eligibility & 42 Intra Authentication' },
  { id: 'account-security', title: '3. User Accounts & 2FA Security' },
  { id: 'fair-play', title: '4. Multiplayer Rules & Anti-Cheating' },
  { id: 'websockets', title: '5. Real-Time Gameplay & Latency Policy' },
  { id: 'intellectual-property', title: '6. Intellectual Property Rights' },
  { id: 'privacy-link', title: '7. Privacy & Data Protection (Law 09-08)' },
  { id: 'limitation', title: '8. Disclaimers & Limitation of Liability' },
  { id: 'termination', title: '9. Suspension & Account Termination' },
  { id: 'governing-law', title: '10. Governing Law & Dispute Resolution' },
  { id: 'modifications', title: '11. Amendments & Contact Information' },
];

export const TermsOfServicePage: React.FC = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('acceptance');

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
      el.tabIndex = -1;
      el.focus({ preventScroll: true });
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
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
              className="text-muted hover:text-white transition-colors flex p-[8px] bg-white/5 hover:bg-white/10 rounded-full focus:outline-none focus:ring-2 focus:ring-yellow"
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
            <Link to="/privacy" className="text-muted hover:text-white transition-colors text-[0.95rem] font-semibold no-underline">
              ← Privacy Policy
            </Link>
          </div>
        </header>

        {/* Hero Header */}
        <div className="mb-[35px]">
          <div className="flex items-center gap-[10px] flex-wrap mb-[12px]">
            <Badge variant="yellow" appearance="subtle" shape="pill" size="custom" uppercase={false} className="px-[10px] py-[4px] text-[0.75rem] !font-bold !border-yellow/20">
              Kingdom of Morocco Jurisdiction
            </Badge>
            <Badge variant="outline" shape="pill" size="custom" uppercase={false} className="px-[10px] py-[4px] text-[0.75rem] !font-bold">
              Version 2.0 (Production)
            </Badge>
          </div>
          <h1 className="text-[clamp(2.2rem,4.5vw,3.6rem)] tracking-[-0.05em] text-white font-black leading-[1.1]">
            Terms of Service
          </h1>
          <p className="text-[0.9rem] text-muted mt-[10px]">
            Last Updated: <strong className="text-white font-semibold">September 05, 2026</strong> • Effective Date: Immediate
          </p>
        </div>

        {/* Grid Layout with Sticky TOC */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-[35px] mb-[60px] items-start">
          
          {/* Quick Navigation Sidebar */}
          <aside className="hidden lg:block sticky top-[30px]">
            <Card variant="default" className="p-[20px] bg-dark-card/80 backdrop-blur-md">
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
              <nav aria-label="Terms of Service Sections">
                <ul className="flex flex-col gap-[4px] list-none">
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
                  Questions regarding our terms?
                  <a href="mailto:drisspaca4@gmail.com" className="block text-yellow font-semibold hover:underline mt-[4px]">
                    drisspaca4@gmail.com
                  </a>
                </div>
              </div>
            </Card>
          </aside>

          {/* Legal Content Document */}
          <main id="main-content" tabIndex={-1} className="flex flex-col gap-[25px] min-w-0">
            <Card variant="default" className="p-[40px] max-[768px]:p-[24px] bg-dark-card/90 leading-[1.75] text-[0.95rem] text-muted">

              {/* SECTION 1 */}
              <section id="acceptance" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 1.</span> Acceptance of Terms
                </h2>
                <p className="mb-[15px]">
                  These Terms of Service (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;User&quot;, &quot;Player&quot;) 
                  and <strong className="text-white">Aitquiz</strong> (&quot;the Platform&quot;, &quot;We&quot;, &quot;Us&quot;). 
                  By registering an account, connecting via 42 Intra OAuth, joining multiplayer lobbies, or participating in trivia matches, 
                  you unequivocally acknowledge that you have read, understood, and agreed to be bound by these Terms and our 
                  <Link to="/privacy" className="text-yellow hover:underline ml-[4px]">Privacy Policy</Link>.
                </p>
                <p>
                  If you do not agree to all provisions contained herein, you must immediately discontinue using Aitquiz and refrain from 
                  initiating multiplayer sessions.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 2 */}
              <section id="eligibility" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 2.</span> Eligibility & 42 Intra Authentication
                </h2>
                <p className="mb-[15px]">
                  Aitquiz is accessible to competitive trivia players aged <strong className="text-white">16 years and older</strong>. 
                  Users may authenticate using two supported methods:
                </p>
                <ul className="list-disc pl-[20px] space-y-[8px] my-[15px]">
                  <li>
                    <strong className="text-white">Local Authentication:</strong> Requires a unique nickname (1 to 10 characters), a valid email address, 
                    and a secure password.
                  </li>
                  <li>
                    <strong className="text-white">42 Network Single Sign-On (OAuth 2.0):</strong> Authenticated directly through the 42 Intra API. 
                    In adherence to 42 Common Core academic standards, nicknames and avatars linked to an Intra identity remain synchronized with 
                    your institutional profile to ensure non-repudiation and student accountability.
                  </li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 3 */}
              <section id="account-security" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 3.</span> User Accounts & 2FA Security
                </h2>
                <p className="mb-[15px]">
                  You are solely responsible for maintaining the confidentiality of your credentials. You agree to:
                </p>
                <ul className="list-disc pl-[20px] space-y-[8px] my-[15px]">
                  <li>Never share your password, JSON Web Token (JWT), or Two-Factor Authentication (2FA TOTP) secret keys.</li>
                  <li>Enable Two-Factor Authentication (TOTP) through your Profile Settings for heightened security.</li>
                  <li>Immediately notify the platform administration at <a href="mailto:drisspaca4@gmail.com" className="text-yellow hover:underline">drisspaca4@gmail.com</a> if you suspect any unauthorized access or breach of your account.</li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 4 */}
              <section id="fair-play" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 4.</span> Multiplayer Rules & Anti-Cheating Policy
                </h2>
                <div className="bg-red/10 border-l-4 border-red p-[16px] rounded-r-lg my-[16px] text-white text-[0.9rem]">
                  <strong className="text-red block mb-[4px]">Strict Zero-Tolerance Anti-Cheating Notice:</strong>
                  Aitquiz is engineered as an authoritative competitive gaming arena. Any manipulation of client-side code, automated botting, 
                  or script injection will result in immediate disqualification and permanent account termination.
                </div>
                <p className="mb-[15px]">You strictly agree NOT to:</p>
                <ul className="list-disc pl-[20px] space-y-[6px] my-[15px]">
                  <li>Deploy automated scripts, browser extensions, or bots to read questions or auto-submit answers.</li>
                  <li>Exploit network race conditions, artificial latency, or WebSocket packet tampering.</li>
                  <li>Engage in toxic behavior, harassment, vulgar nicknames, or disruptive chat conduct.</li>
                  <li>Maintain multiple accounts simultaneously to manipulate match matchmaking or leaderboard rankings (win-trading).</li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 5 */}
              <section id="websockets" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 5.</span> Real-Time Gameplay & Latency Policy
                </h2>
                <p className="mb-[15px]">
                  Aitquiz uses server-authoritative time synchronization for all multiplayer rounds. 
                  Each question round is governed by a strict countdown timer (typically 10 to 15 seconds) broadcast over WebSockets.
                </p>
                <ul className="list-disc pl-[20px] space-y-[6px] my-[15px]">
                  <li>
                    <strong className="text-white">Server Authority:</strong> Answer validation and score computation occur exclusively on the backend server. 
                    Client-side system clock modifications have no bearing on round expiration.
                  </li>
                  <li>
                    <strong className="text-white">Disconnections:</strong> If a player disconnects during an ongoing match, the match continues. 
                    An automatic grace period allows reconnection via STOMP session tokens; unanswered questions receive zero points.
                  </li>
                  <li>
                    <strong className="text-white">Forfeiture:</strong> Exiting an active round intentionally records a forfeit for that match.
                  </li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 6 */}
              <section id="intellectual-property" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 6.</span> Intellectual Property Rights
                </h2>
                <p className="mb-[15px]">
                  All intellectual property rights associated with Aitquiz—including but not limited to the source code, user interface design, 
                  custom design system tokens, sound design, logos, and curated trivia databases—are the exclusive property of Aitquiz and its developers.
                </p>
                <p>
                  You are granted a revocable, non-exclusive, non-transferable license to access and use the Platform for personal, non-commercial 
                  entertainment and academic competitive purposes.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 7 */}
              <section id="privacy-link" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 7.</span> Privacy & Data Protection (Law 09-08)
                </h2>
                <p className="mb-[15px]">
                  Your privacy is governed by our comprehensive <Link to="/privacy" className="text-yellow hover:underline font-semibold">Privacy Policy</Link>, 
                  which complies with Moroccan Law No. 09-08 (Dahir No. 1-09-15) and CNDP supervisory regulations.
                </p>
                <p>
                  By utilizing Aitquiz, you consent to the collection, processing, and public leaderboard display of your pseudonymized gameplay statistics 
                  as defined in the Privacy Policy.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 8 */}
              <section id="limitation" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 8.</span> Disclaimers & Limitation of Liability
                </h2>
                <p className="mb-[15px]">
                  Aitquiz is provided on an <strong className="text-white">&quot;AS IS&quot;</strong> and <strong className="text-white">&quot;AS AVAILABLE&quot;</strong> basis 
                  without warranties of any kind, whether express or implied.
                </p>
                <p className="mb-[15px]">
                  To the maximum extent permitted by applicable Moroccan law, Aitquiz and its operators disclaim all liability for any indirect, 
                  consequential, or punitive damages, loss of game data, or gameplay interruptions caused by ISP network failures, WebSocket disconnects, 
                  or power disruptions.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 9 */}
              <section id="termination" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 9.</span> Suspension & Account Termination
                </h2>
                <p className="mb-[15px]">
                  We reserve the right to suspend, restrict, or permanently terminate your account and invalidate leaderboard records without notice if:
                </p>
                <ul className="list-disc pl-[20px] space-y-[6px] my-[15px]">
                  <li>You violate any clause of these Terms or engage in anti-competitive cheating.</li>
                  <li>You attempt unauthorized penetration testing, scraping, or DoS attacks against backend microservices.</li>
                  <li>You submit a written account deletion request pursuant to Article 9 of Moroccan Law No. 09-08.</li>
                </ul>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 10 */}
              <section id="governing-law" className="mb-[40px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 10.</span> Governing Law & Dispute Resolution
                </h2>
                <p className="mb-[15px]">
                  These Terms shall be governed by and construed in accordance with the laws of the <strong className="text-white">Kingdom of Morocco</strong>. 
                  Any disputes or claims arising out of or related to these Terms, the use of Aitquiz, or the processing of personal data 
                  shall be submitted to the exclusive jurisdiction of the competent courts of Morocco, without prejudice to statutory rights to 
                  file a claim with the <strong className="text-white">Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)</strong>.
                </p>
              </section>

              <hr className="border-border my-[30px]" />

              {/* SECTION 11 */}
              <section id="modifications" className="mb-[20px] scroll-mt-[50px]">
                <h2 className="text-[1.4rem] font-bold text-white mb-[15px] flex items-center gap-[10px]">
                  <span className="text-yellow">§ 11.</span> Amendments & Contact Information
                </h2>
                <p className="mb-[15px]">
                  We may revise these Terms from time to time. When revisions are made, the &quot;Last Updated&quot; timestamp at the top of this page 
                  will be refreshed. Continued use of Aitquiz following revisions represents your full acceptance of the updated terms.
                </p>
                <div className="bg-white/5 p-[18px] rounded-lg border border-border flex items-center justify-between flex-wrap gap-[15px] mt-[25px]">
                  <div>
                    <strong className="text-white block text-[1rem]">Have questions about our Terms?</strong>
                    <span className="text-muted text-[0.85rem]">Contact our legal & development administration directly.</span>
                  </div>
                  <a
                    href="mailto:drisspaca4@gmail.com"
                    className="px-[20px] py-[10px] rounded-lg bg-yellow text-dark font-bold text-[0.9rem] hover:bg-yellow-light transition-colors no-underline shadow-lg"
                  >
                    Contact Support →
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
