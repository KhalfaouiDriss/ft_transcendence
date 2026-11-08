# Privacy Policy: Aitquiz

**Last updated:** September 05, 2026

**Effective date:** Immediate

This document reproduces the substantive text shown on the application's Privacy Policy page (`/privacy`). Formatting has been adapted from the page's React/TypeScript JSX into Markdown; the policy statements and listed details are retained. The application page is the version users should consult if its wording changes.

## 1. Legal Framework & Moroccan Law No. 09-08

Welcome to **Aitquiz** (“the Service”, “the Platform”, “We”, “Us”, or “Our”). We take the privacy and security of your personal data with utmost seriousness. This Privacy Policy is established in strict conformity with:

**Dahir No. 1-09-15 of 22 Safar 1430 (February 18, 2009)** enacting **Law No. 09-08** relating to the protection of individuals with regard to the processing of personal data (*Loi n° 09-08 relative à la protection des personnes physiques à l’égard du traitement des données à caractère personnel*), supervised by the **Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)** of the Kingdom of Morocco.

This policy outlines our commitments, procedures, technical mechanisms, and security safeguards regarding the collection, storage, utilization, and disclosure of personal data when you interact with Aitquiz, participate in real-time competitive trivia matches, configure two-factor authentication, or access our public global leaderboards.

## 2. Data Controller & Contact Information

In accordance with Article 1 of Moroccan Law No. 09-08, the **Data Controller** (“Responsable du Traitement”) responsible for processing your personal data is:

- **Platform / Controller:** Aitquiz Project Platform.
- **Lead Developer & Legal Representative:** Driss Khalfaoui.
- **Location:** Kingdom of Morocco.
- **Data protection inquiries:** Driss Khalfaoui (DPO Contact), [drisspaca4@gmail.com](mailto:drisspaca4@gmail.com).
- **Web:** www.aitquiz.com.

## 3. Interpretation & Definitions

For the purposes of this Privacy Policy:

- **Account:** A unique authenticated profile created for you to access Aitquiz multiplayer rooms, matchmaking, and leaderboards.
- **Personal Data (Données à caractère personnel):** Any information of any type, regardless of its medium, relating to an identified or identifiable natural person (Article 1, Law 09-08).
- **Processing (Traitement):** Any operation or set of operations performed upon personal data, whether or not by automatic means, such as collection, recording, organization, storage, adaptation, consultation, use, transmission, or erasure.
- **42 School Intra OAuth:** Single Sign-On authentication facilitated via the 42 Network API allowing students to log in using 42 credentials.
- **Usage & Telemetry Data:** Real-time match data generated during quiz gameplay, such as latency, answer selection timestamps, and scores.
- **Service:** The Aitquiz web application accessible at www.aitquiz.com and its associated backend microservices.

## 4. Personal Data We Collect

Under the principle of data minimization (Article 3, Law 09-08), we collect only the data strictly necessary to provide real-time trivia competition and maintain platform security:

### A. Local Account Registration

- **Nickname / Display Name:** A chosen public handle (maximum 10 characters) used in multiplayer rooms and leaderboards.
- **Email Address:** Used for account recovery, notifications, and unique identification.
- **Password Hash:** Salted BCrypt cryptographic hash. Plaintext passwords are NEVER stored, logged, or accessible by developers.

### B. 42 Network Intra OAuth 2.0 Integration

- **42 Login Identifier:** Read-only username retrieved securely from 42 Intra API.
- **42 Intra Email:** Canonical school email address.
- **Intra Profile Avatar URL:** Official profile picture hosted on 42 Network CDN. In compliance with 42 Common Core standards, Intra-linked identities cannot be altered within Aitquiz to ensure student accountability.

### C. Two-Factor Authentication (2FA TOTP)

- **TOTP Secret Key:** Stored using AES-256 equivalent database encryption to generate time-synchronized one-time verification tokens.

### D. Real-Time Gameplay & Match Telemetry

- **Match Statistics:** Total score, questions answered correctly/incorrectly, response latency (in milliseconds), podium rank.
- **Connection Telemetry:** STOMP WebSocket session identifiers, ping/pong latency, reconnection timestamps to detect disconnections and calculate fair match scores.

### E. Diagnostic & Security Logs

- **Network & Device Identifiers:** IP address, user agent, browser type, and operating system collected automatically to defend against DDoS attacks, brute-force attempts, and automated scripting bots.

## 5. Legal Basis & Purposes of Processing

Under Article 4 of Moroccan Law No. 09-08, personal data processing is lawful only when grounded upon an authorized legal basis. We process your data under the following legitimate grounds:

| Processing purpose | Categories of data | Legal basis (Law 09-08, Art. 4) |
|---|---|---|
| User Authentication & Profile Setup | Email, nickname, password hash, 42 Intra profile | Performance of Contract / User Agreement |
| Multiplayer Matchmaking & WebSockets | WebSocket session ID, room ID, live answer choices | Performance of Contract (Real-time gameplay) |
| Global Leaderboard & Match History | Nickname, avatar, wins, score, win rate | Legitimate Interest (Competitive gaming) |
| Two-Factor Authentication (2FA) | TOTP secret key, validation codes | User Consent & Platform Security |
| Anti-Cheating & Bot Defense | IP address, request rate, response timestamps | Legitimate Interest & Fair Play Enforcement |
| Legal & Regulatory Compliance | Access logs, deletion records, CNDP audits | Compliance with Legal Obligations |

## 6. Real-Time Gameplay, Leaderboards & AI Engine

### A. Public Game Arena & Leaderboard Visibility

Aitquiz is a public competitive gaming platform. When participating in multiplayer lobbies or ranking on the Global Leaderboard, your **Nickname**, **Avatar**, **Total Wins**, **Win Rate**, and **Total Points** are publicly visible to other authenticated players. Your private credentials (email address, password hashes, and 2FA secrets) are **never** displayed or exposed.

### B. AI Question Engine Architecture (Privacy by Design)

**Zero Personal Data Exposure to AI:** Our question generation microservice (FastAPI + Groq / OpenAI LLM integration) is strictly content-oriented. Trivia questions are generated based solely on category themes (e.g., Computer Science, History, Science) and difficulty parameters. **No player names, emails, IP addresses, or personal identifiers are ever transmitted to or processed by AI models.**

## 7. Cookies & Local Storage (HTML5)

Aitquiz employs a minimal, privacy-centric storage model. We do NOT use third-party behavioral advertising cookies, trackers, or cross-site fingerprinting scripts.

### Essential HTML5 LocalStorage

- `token`: JWT bearer token ensuring authenticated access to API routes.
- `auth_user`: Cached profile summary for zero-latency UI rendering.
- `settings`: User sound and theme preferences.

### No Commercial Trackers

We do not integrate Google AdSense, Meta Pixel, or commercial analytics trackers. You are completely free from targeted advertising profiles while competing on Aitquiz.

## 8. Retention & Deletion Schedules

Pursuant to Article 3 of Law No. 09-08, personal data is kept in a form which permits identification of data subjects for no longer than is necessary for the purposes for which the data were collected:

- **Active User Accounts:** Retained for the duration of your registered relationship with Aitquiz.
- **Inactive Accounts:** If an account exhibits zero login activity for **24 consecutive months**, it will be flagged for archival and permanent erasure after notice.
- **Technical & Connection Logs:** Server logs (IP address, timestamps) are retained for a maximum of **6 months** for cybersecurity investigation, after which they are systematically deleted.
- **Aggregated Anonymized Metrics:** Anonymized trivia statistics (e.g. global question accuracy rates) are stripped of all personal identifiers and may be retained indefinitely for platform balancing.

## 9. Security Measures & Technical Safeguards

In accordance with **Article 23 of Moroccan Law No. 09-08**, Aitquiz implements rigorous technical and organizational measures to safeguard personal data against unauthorized destruction, accidental loss, alteration, or unauthorized access:

- **Cryptographic Password Storage:** All local user passwords are treated with one-way BCrypt hashing with a secure salt factor. Plain passwords are never written to database tables or logs.
- **Encrypted Two-Factor Secrets:** TOTP secret keys generated for 2FA are encrypted at rest. Verification is executed via RFC 6238 time-step algorithms.
- **Encrypted Transmission (TLS & WSS):** All HTTP traffic is secured via modern TLS (HTTPS). Real-time STOMP communications operate over Secure WebSockets (WSS).
- **Stateless JWT & Session Defense:** JSON Web Tokens carry strict cryptographically signed expiry timestamps to prevent replay attacks and session hijacking.

## 10. Third Parties & Cross-Border Transfers

In conformity with **Articles 43 and 44 of Moroccan Law No. 09-08**, personal data may only be transferred to international jurisdictions that guarantee an adequate level of personal data protection.

- **42 Network (France / European Union):** When opting to authenticate via 42 Intra, OAuth handshakes interact with 42 Network infrastructure located in France under the General Data Protection Regulation (GDPR), ensuring reciprocal high-level data protection recognized under international bilateral standards.
- **Hosting Infrastructure:** Dedicated application servers adhere to strict ISO/IEC 27001 data center security requirements with robust access controls.
- **No Commercial Data Reselling:** We do NOT sell, rent, or trade your personal data to any commercial broker or advertiser.

## 11. Your Statutory Rights (Law 09-08)

Under Chapters II and III of Moroccan Law No. 09-08, you possess explicit legal rights regarding your personal information:

1. **Right to Information (Article 5 - Droit à l'information):** You have the right to know what data is collected, for what purposes, and who the recipients are prior to processing.
2. **Right of Access (Article 7 - Droit d'accès):** You have the right to obtain confirmation as to whether your personal data is processed and to request a copy of all personal records held about you.
3. **Right of Rectification (Article 8 - Droit de rectification):** You have the right to update, correct, or complete inaccurate or incomplete personal data via your Profile Settings.
4. **Right to Object & Erasure (Article 9 - Droit d'opposition et de suppression):** You have the right to object to processing on legitimate grounds and demand the total erasure of your personal data and account (“Right to be Forgotten”).

## 12. Exercising Rights & CNDP Complaint Procedure

You can exercise any of your statutory rights under Law 09-08 at any time without fees through the following channels:

### Direct Contact with Controller

Submit your written request, including your account nickname and email verification, to [drisspaca4@gmail.com](mailto:drisspaca4@gmail.com). We acknowledge and process requests within 30 days maximum.

### Right to File a Complaint with CNDP

If you believe your rights under Law No. 09-08 have been infringed, you have the legal right to submit a formal complaint to:

**Commission Nationale de contrôle de la protection des Données à caractère Personnel (CNDP)**

Boulevard Annakhil, Immeuble Les Patios, 3ème étage, Hay Riad, Rabat, Maroc

Web: [www.cndp.ma](https://www.cndp.ma) | Email: [contact@cndp.ma](mailto:contact@cndp.ma)

## 13. Children's and Minors' Privacy

Aitquiz is an educational competitive quiz game designed primarily for higher-education students, adult competitive players, and the 42 Network community.

The platform is directed to individuals aged **16 years and older**. We do not knowingly collect personal data from minors under 16 without demonstrable parental or legal guardian consent. If we become aware that personal information has been collected from a child under 16 without proper authorization, we will immediately take steps to permanently delete such information from our databases.

## 14. Policy Updates & Inquiries

We reserve the right to revise or update this Privacy Policy periodically to reflect enhancements in game features, cybersecurity measures, or regulatory updates issued by the CNDP.

When material changes occur, we will notify players through an in-app announcement banner or email notification prior to the changes taking effect, and update the “Last Updated” date at the top of this document. Continued use of Aitquiz following notice constitutes acknowledgment of the revised Privacy Policy.

**Questions or concerns?** Reach out directly to our Lead Representative: [drisspaca4@gmail.com](mailto:drisspaca4@gmail.com).
