# Terms of Service: Aitquiz

**Version:** 2.0 (Production)

**Last updated:** September 05, 2026

**Effective date:** Immediate

This document reproduces the substantive text shown on the application's Terms of Service page (`/terms`). Formatting has been adapted from the page's React/TypeScript JSX into Markdown; the terms and listed details are retained. The application page is the version users should consult if its wording changes.

## 1. Acceptance of Terms

These Terms of Service (“Terms”) constitute a legally binding agreement between you (“User”, “Player”) and **Aitquiz** (“the Platform”, “We”, “Us”). By registering an account, connecting via 42 Intra OAuth, joining multiplayer lobbies, or participating in trivia matches, you unequivocally acknowledge that you have read, understood, and agreed to be bound by these Terms and our [Privacy Policy](/privacy).

If you do not agree to all provisions contained herein, you must immediately discontinue using Aitquiz and refrain from initiating multiplayer sessions.

## 2. Eligibility & 42 Intra Authentication

Aitquiz is accessible to competitive trivia players aged **16 years and older**. Users may authenticate using two supported methods:

- **Local Authentication:** Requires a unique nickname (1 to 10 characters), a valid email address, and a secure password.
- **42 Network Single Sign-On (OAuth 2.0):** Authenticated directly through the 42 Intra API. In adherence to 42 Common Core academic standards, nicknames and avatars linked to an Intra identity remain synchronized with your institutional profile to ensure non-repudiation and student accountability.

## 3. User Accounts & 2FA Security

You are solely responsible for maintaining the confidentiality of your credentials. You agree to:

- Never share your password, JSON Web Token (JWT), or Two-Factor Authentication (2FA TOTP) secret keys.
- Enable Two-Factor Authentication (TOTP) through your Profile Settings for heightened security.
- Immediately notify the platform administration at [drisspaca4@gmail.com](mailto:drisspaca4@gmail.com) if you suspect any unauthorized access or breach of your account.

## 4. Multiplayer Rules & Anti-Cheating Policy

**Strict Zero-Tolerance Anti-Cheating Notice:** Aitquiz is engineered as an authoritative competitive gaming arena. Any manipulation of client-side code, automated botting, or script injection will result in immediate disqualification and permanent account termination.

You strictly agree NOT to:

- Deploy automated scripts, browser extensions, or bots to read questions or auto-submit answers.
- Exploit network race conditions, artificial latency, or WebSocket packet tampering.
- Engage in toxic behavior, harassment, vulgar nicknames, or disruptive chat conduct.
- Maintain multiple accounts simultaneously to manipulate match matchmaking or leaderboard rankings (win-trading).

## 5. Real-Time Gameplay & Latency Policy

Aitquiz uses server-authoritative time synchronization for all multiplayer rounds. Each question round is governed by a strict countdown timer (typically 10 to 15 seconds) broadcast over WebSockets.

- **Server Authority:** Answer validation and score computation occur exclusively on the backend server. Client-side system clock modifications have no bearing on round expiration.
- **Disconnections:** If a player disconnects during an ongoing match, the match continues. An automatic grace period allows reconnection via STOMP session tokens; unanswered questions receive zero points.
- **Forfeiture:** Exiting an active round intentionally records a forfeit for that match.

## 6. Intellectual Property Rights

All intellectual property rights associated with Aitquiz—including but not limited to the source code, user interface design, custom design system tokens, sound design, logos, and curated trivia databases—are the exclusive property of Aitquiz and its developers.

You are granted a revocable, non-exclusive, non-transferable license to access and use the Platform for personal, non-commercial entertainment and academic competitive purposes.

## 7. Privacy & Data Protection (Law 09-08)

Your privacy is governed by our comprehensive [Privacy Policy](/privacy), which complies with Moroccan Law No. 09-08 (Dahir No. 1-09-15) and CNDP supervisory regulations.

By utilizing Aitquiz, you consent to the collection, processing, and public leaderboard display of your pseudonymized gameplay statistics as defined in the Privacy Policy.

## 8. Disclaimers & Limitation of Liability

Aitquiz is provided on an **“AS IS”** and **“AS AVAILABLE”** basis without warranties of any kind, whether express or implied.

To the maximum extent permitted by applicable Moroccan law, Aitquiz and its operators disclaim all liability for any indirect, consequential, or punitive damages, loss of game data, or gameplay interruptions caused by ISP network failures, WebSocket disconnects, or power disruptions.

## 9. Suspension & Account Termination

We reserve the right to suspend, restrict, or permanently terminate your account and invalidate leaderboard records without notice if:

- You violate any clause of these Terms or engage in anti-competitive cheating.
- You attempt unauthorized penetration testing, scraping, or DoS attacks against backend microservices.
- You submit a written account deletion request pursuant to Article 9 of Moroccan Law No. 09-08.

## 10. Governing Law & Dispute Resolution

These Terms shall be governed by and construed in accordance with the laws of the **Kingdom of Morocco**. Any disputes or claims arising out of or related to these Terms, the use of Aitquiz, or the processing of personal data shall be submitted to the exclusive jurisdiction of the competent courts of Morocco, without prejudice to statutory rights to file a claim with the **Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)**.

## 11. Amendments & Contact Information

We may revise these Terms from time to time. When revisions are made, the “Last Updated” timestamp at the top of this page will be refreshed. Continued use of Aitquiz following revisions represents your full acceptance of the updated terms.

**Have questions about our Terms?** Contact our legal & development administration directly at [drisspaca4@gmail.com](mailto:drisspaca4@gmail.com).
