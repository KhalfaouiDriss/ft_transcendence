*This project has been created as part of the 42 curriculum by lalfidi, aagharbi, sel-bech, dkhalfao, maddame.*

# Aitquiz: ft_transcendence

## Description
**Aitquiz** is a high-concurrency, real-time multiplayer trivia platform built for the `ft_transcendence` final project. 

The goal of this project is to create a complete, responsive, and secure web application where users can play live trivia games against each other. It operates as a Single-Page Application (SPA) driven by a robust, server-authoritative Spring Boot backend and an automated AI-driven question generation microservice.

**Key Features:**
- **Real-Time Multiplayer:** Synchronized gameplay using STOMP WebSockets, supporting multiple players across remote computers.
- **AI Quiz Generation:** Dynamically generated trivia categories and questions powered by an AI microservice.
- **Secure Authentication:** 42 Intra OAuth integration, standard credentials, and comprehensive 2FA.
- **Player Profiles & Gamification:** Tracking player stats, match history, win streaks, and achievement rewards.
- **Fully Accessible UI:** WCAG 2.1 AA compliant, providing keyboard operability, screen reader support, and reduced motion safety via a custom design system.

---

## Instructions

### Prerequisites

For development without containers, see [Local development](LOCAL_DEVELOPMENT.md).
It runs the real services locally, with frontend hot updates and Python reload;
the Docker setup below remains available for deployment-style testing.

To run this project, you must have the following software installed on your machine:
- **Docker** and **Docker Compose**
- **Git**
- **Make**

### Step-by-Step Setup

1. **Clone the Repository**
   ```bash
   git clone <repository_url>
   cd ft_transcendence
   ```

2. **Environment Configuration**
   You need to configure the environment variables before starting the containers. Copy the `.env.example` file to `.env` (or create one in the root directory).
   ```bash
      # Database
      DB_HOST=
      DB_PORT=
      DB_NAME=
      DB_USERNAME=
      DB_PASSWORD=

      # Authentication
      AUTH_CODE_HMAC_SECRET=
      COOKIE_SECURE=
      CORS_ALLOWED_ORIGINS=

      # 42 OAuth
      FORTY_TWO_CLIENT_ID=
      FORTY_TWO_CLIENT_SECRET=
      FORTY_TWO_REDIRECT_URI=
      OAUTH_FRONTEND_REDIRECT=

      # Email
      MAIL_USERNAME=
      MAIL_PASSWORD=

      # Ai service
      GROQ_API_KEY=
      GROQ_MODEL=

   ```

3. **Build and Run the Application**
   Use Makefile to build the images and spin up the network, database, backend, AI service, and frontend.
   ```bash
   make
   ```

4. **Access the Application**
   Once the containers are healthy, open your browser and navigate to:
   - Frontend: `https://localhost:3000` or `https://<Local IP Address>:3000`

   The default `make` command uses the production profile, where Swagger is
   disabled. To enable private, development-only API documentation, restart
   the stack with:
   ```bash
   SPRING_PROFILES_ACTIVE=dev make
   ```
   Then open Swagger on the Docker host only:
   `https://localhost:8443/swagger-ui.html`

   Nginx serves both endpoints over HTTPS and verifies the backend's TLS
   certificate. Port 8080 is not published. Swagger and `/v3/api-docs` return
   404 on the public frontend listener. In the `dev` profile, port 8443 is
   bound only to `127.0.0.1`; the `prod` profile disables the documentation
   endpoints entirely.
   Certificates are generated automatically. The browser-facing certificate is
   self-signed: trust it in your development browser to avoid certificate warnings
   (use a trusted certificate for a public deployment). In Swagger, call
   `GET /api/v1/auth/session` first to initialize the CSRF cookie before using
   endpoints that change data. Swagger sends that cookie's value as a CSRF header.

---

## Team Information

| Team Member | Assigned Role | Responsibilities |
| :--- | :--- | :--- |
| **aagharbi** | Product Owner (PO) | Defines project vision, manages the product backlog, ensures final deliverables meet curriculum criteria, and handles UI/UX compliance. |
| **sel-bech** | Project Manager (PM) | Facilitates agile processes, removes blockers, tracks progress, coordinates team communication, manages sprint deadlines, and develops the FastAPI quiz-generation service. |
| **dkhalfao** | Tech Lead | Defines the API contract, enforces coding standards, oversees code reviews, and coordinates integration between the backend and frontend using Axios. |
| **lalfidi** | DevOps Engineer | Establishes the production infrastructure, configures the Nginx reverse proxy, manages Docker containerization and deployment, and implements system monitoring with Prometheus and Grafana. |
| **maddame** | Backend Developer | Architected and developed the entire Spring Boot backend infrastructure, security implementations, and business logic. |

---

## Project Management

- **Task Organization:** The team utilized an Agile methodology, breaking down the 25 points of modules into structured sprints. We held regular standups to discuss progress and integration bottlenecks.
- **Tools Used:** We relied on **GitHub** (Issues, Projects, and Pull Requests) for strict version control and task tracking.
- **Communication Channels:** All day-to-day team communication, urgent debugging sessions, and meeting coordinations were conducted via **WhatsApp**.

---

## Technical Stack

### Frontend
- **Framework:** React 19, TypeScript 5, Vite 5
- **Routing & State:** React Router DOM, Custom Context Providers
- **Styling:** Tailwind CSS + custom CSS modules
- **Real-time:** `@stomp/stompjs` over native WebSockets (`/ws`)
- **Justification:** React was chosen for its declarative component model and massive ecosystem. Vite provides rapid HMR, and TypeScript ensures compile-time correctness across our complex real-time game state objects.

### Backend
- **Framework:** Java Spring Boot (Eclipse Temurin 21)
- **Security:** Spring Security (OAuth2 for 42 integration, CSRF protection, 2FA)
- **Real-time:** Spring WebSocket with STOMP message broker
- **Justification:** Spring Boot provides an incredibly robust, enterprise-grade foundation for handling complex state machines and concurrent WebSocket sessions, which is vital for real-time multiplayer synchronization.

### Database
- **System:** PostgreSQL 15 (managed via Hibernate/JPA ORM)
- **Justification:** PostgreSQL is a powerful, open-source object-relational database system known for its reliability and data integrity. Its support for complex queries makes it ideal for generating leaderboards and match histories.

---

## Database Schema

The database relies on several core entities linked via relational constraints.

```mermaid
erDiagram
    %% PostgreSQL schema from Flyway V1-V11.
    %% Nullable attributes are explicitly marked in comments.
    %% Composite unique constraints and partial indexes are documented in README.md.

    categories |o..o{ categories : "parent_id"
    categories |o..o{ questions : "category_id"
    questions ||..o{ answers : "question_id"
    users ||..o{ rooms : "host_id"
    categories ||..o{ rooms : "category_id"
    categories ||..o{ rooms : "subcategory_id"
    rooms ||..o{ room_participants : "room_id"
    users ||..o{ room_participants : "user_id"
    rooms ||..o| games : "room_id"
    games ||..o{ game_questions : "game_id"
    questions ||..o{ game_questions : "question_id"
    game_questions ||..o{ game_answers : "game_question_id"
    users ||..o{ game_answers : "user_id"
    answers |o..o{ game_answers : "answer_id"
    users ||--o| player_stats : "user_id"
    users ||--o{ player_category_stats : "user_id"
    categories ||--o{ player_category_stats : "category_id"
    users ||..o{ email_verification_tokens : "user_id"
    users ||..o{ password_reset_tokens : "user_id"
    users ||..o{ user_achievements : "user_id"

    users {
        uuid id PK
        varchar(50) first_name
        varchar(50) last_name
        varchar(10) nickname "case-insensitive unique for non-deleted users"
        varchar(255) email "case-insensitive unique for non-deleted users"
        varchar(255) password_hash "nullable"
        varchar(500) avatar_url "nullable"
        varchar(20) oauth_provider "nullable"
        varchar(255) oauth_id "nullable"
        boolean is_2fa_enabled
        varchar(255) two_factor_secret "nullable"
        boolean is_deleted
        timestamp created_at
        timestamp updated_at
        boolean email_verified
        boolean has_verified_email
    }

    categories {
        bigserial id PK
        varchar(100) name
        varchar(100) slug UK
        bigint parent_id FK "nullable"
    }

    questions {
        uuid id PK
        text content
        bigint category_id FK "nullable"
        timestamp created_at
    }

    answers {
        uuid id PK
        uuid question_id FK
        text content
        boolean is_correct
    }

    rooms {
        uuid id PK
        varchar(10) code UK
        uuid host_id FK
        varchar(20) status
        boolean is_public
        int min_players
        bigint category_id FK "required root category"
        bigint subcategory_id FK "required child category"
        timestamp created_at
        varchar(100) name "nullable"
        boolean is_private
        int max_players "nullable"
        int question_count "nullable"
    }

    room_participants {
        uuid id PK
        uuid room_id FK
        uuid user_id FK
        timestamp joined_at
        boolean is_ready
        int previous_global_rank "nullable"
        int new_global_rank "nullable"
    }

    games {
        uuid id PK
        uuid room_id FK, UK
        varchar(20) status
        timestamp started_at
        timestamp ended_at "nullable"
    }

    game_questions {
        uuid id PK
        uuid game_id FK
        uuid question_id FK
        int order_index
        int time_limit_secs
    }

    game_answers {
        uuid id PK
        uuid game_question_id FK
        uuid user_id FK
        uuid answer_id FK "nullable"
        timestamp answered_at "nullable"
        boolean is_correct
        int points_earned
        integer time_taken_ms
    }

    player_stats {
        uuid user_id PK, FK
        bigint total_score
        int total_wins
        int total_rooms
        timestamp updated_at
    }

    player_category_stats {
        uuid user_id PK, FK "composite primary key"
        bigint category_id PK, FK "composite primary key"
        bigint total_score
        int total_games
    }

    email_verification_tokens {
        uuid id PK
        uuid user_id FK
        timestamp expires_at
        boolean used
        timestamp created_at
        varchar(64) code_hash
        integer attempt_count
    }

    password_reset_tokens {
        uuid id PK
        uuid user_id FK
        timestamp expires_at
        boolean used
        timestamp created_at
        varchar(64) code_hash
        integer attempt_count
    }

    user_achievements {
        uuid id PK
        uuid user_id FK
        varchar(50) achievement_id
        timestamp unlocked_at
    }
```

- **USERS**: Core authentication and identity table containing avatars, OAuth providers, 2FA status, and soft-delete markers.
- **CATEGORIES**: Hierarchical self-referencing table for organizing trivia subjects (e.g., Science → Physics), linked to itself via parent_id.
- **QUESTIONS & ANSWERS**: The master repository of all trivia content, categorized by subject, with each question's answers marked correct or incorrect.
- **ROOMS & ROOM_PARTICIPANTS**: Manages active matchmaking lobbies, tracking the host, category, and which users are currently joined and ready.
- **ROOMS category selection**: Each room references one root category and one child subcategory. The database enforces that the selected subcategory belongs to the selected category.
- **GAMES**: Represents an active live trivia match linked one-to-one with a specific room, tracking start and end timestamps.
- **GAME_QUESTIONS**: Maps a specific sequence of questions to a live game instance, tracking their display order and per-question time limits.
- **GAME_ANSWERS**: Captures and evaluates real-time submissions from users during a live match, including response time and points earned.
- **PLAYER_STATS**: Aggregated historical metrics (like total score, wins, and rooms played) used for the global ranking leaderboard.
- **PLAYER_CATEGORY_STATS**: Per-category breakdown of a player's performance (score and games played), keyed by the composite of user and category.
- **EMAIL_VERIFICATION_TOKENS & PASSWORD_RESET_TOKENS**: One-time, expiring codes tied to a user, each with a hashed code and attempt counter to guard against brute-forcing.
USER_ACHIEVEMENTS: Records which achievements a user has unlocked and when, supporting gamification/progression features.

---

## Modules (Total: 25 Points)

We carefully selected the following modules to meet and exceed the point requirements of the curriculum.

### Major Modules (2 Points Each)

1. **Use a Framework as Backend (Spring Boot) & Frontend (React)**
   - **Justification:** To provide enterprise-level security, highly concurrent WebSocket handling, and a reactive UI.
   - **Implementation:** Built using Spring boot on the backend and React/Vite on the frontend.
2. **Implement Real-Time Features using WebSockets**
   - **Justification:** Trivia games require low-latency synchronization of timers and answers.
   - **Implementation:** Implemented STOMP over WebSockets for bi-directional event streaming.
3. **Public API (Secured, Rate Limited, Documented, 5 Endpoints)**
   - **Justification:** To allow external services or integrations to query global statistics safely.
   - **Implementation:** Built a protected REST controller with token bucket rate-limiting.
4. **Complete Accessibility Compliance (WCAG 2.1 AA)**
   - **Justification:** To ensure the game is playable by users with disabilities (screen readers, keyboard-only).
   - **Implementation:** Built custom focus-trapping modals, ARIA live-regions for real-time game announcements, and keyboard shortcuts.
5. **Implement a complete web-based game**
   - **Justification:** The core requirement of the `ft_transcendence` project.
   - **Implementation:** A fully functional trivia arena with varying categories and strict server-side validation.
6. **Remote Players (Two players on separate computers)**
   - **Justification:** To ensure the architecture handles network latency rather than local state.
   - **Implementation:** Server-authoritative game loops using Unix epoch timestamps.
7. **Multiplayer Game (More than two players)**
   - **Justification:** Enhances the competitive aspect of the trivia platform.
   - **Implementation:** Dynamic STOMP room subscriptions handling N-number of connections.
8. **AI Quiz Generator**
   - **Justification:** Manual question creation limits replayability. AI provides infinite, dynamic content.
   - **Implementation:** A dedicated microservice that prompts an LLM to generate categorized JSON trivia sets on demand.

### Minor Modules (1 Point Each)

1. **Complete Notification System**
   - **Justification:** Keeps users informed of game joines or leaves, achievements, and changes or deletion/creation for the account.
   - **Implementation:** Global React Context linked to STOMP topic pushes.
2. **Use an ORM for the Database**
   - **Justification:** Prevents SQL injection and abstracts raw query complexity.
   - **Implementation:** Spring Data JPA / Hibernate.
3. **Custom-Made Design System**
   - **Justification:** Ensures visual consistency across the SPA without relying on bulky component libraries like Bootstrap.
   - **Implementation:** Developed over 10 reusable atomic UI primitives (Buttons, Modals, Inputs) tailored with Tailwind CSS.
4. **Advanced Search Functionality**
   - **Justification:** Necessary for navigating large leaderboards or rooms.
   - **Implementation:** Backend endpoint supporting paginated, filtered, and sorted queries via JPA Specifications.
5. **Game Statistics & Match History**
   - **Justification:** Provides long-term progression and competition.
   - **Implementation:** Aggregated tables tracking wins, win streaks, and total games played.
6. **Remote Authentication with OAuth 2.0 (42)**
   - **Justification:** Streamlines onboarding for peers evaluating the project.
   - **Implementation:** Spring Security OAuth2 Client integration with the 42 Intra API.
7. **Complete 2FA (Two-Factor Authentication)**
   - **Justification:** Modern security standard to protect user accounts.
   - **Implementation:** TOTP (Time-based One-Time Password) using Google Authenticator and QR code generation.
8. **Gamification System**
   - **Justification:** Increases user retention and engagement.
   - **Implementation:** Users earn dynamic achivements, leaderboard, and XP System.

---

## Individual Contributions & Features

### **sel-bech** (AI Quiz Generator) 
- **Implemented:** Developed the FastAPI quiz-generation service, including the `/quiz/generate` endpoint, typed request and response models, prompt construction for factual four-choice quizzes, and asynchronous Groq integration with JSON validation and API error handling.
- **Challenges:** Handling LLM hallucination and inconsistent output formats. Overcame this by implementing strict prompt engineering.

### **lalfidi** (DevOps & Production Infrastructure)
- **Implemented:** Established the complete production infrastructure using Docker Compose. Built the multi-container architecture, configured the Nginx reverse proxy for secure asset serving and WebSocket upgrading, and implemented system monitoring with Prometheus and Grafana, including exporters, integrations, custom dashboards, alerting rules, and secured Grafana access.
- **Challenges:** Ensuring seamless WebSocket connections (`/ws`) through the Nginx proxy to the backend container without connection drops. Solved by properly configuring proxy headers and timeout directives.

### **maddame** (Backend Infrastructure, Security, & Multiplayer Engine)
- **Implemented**: Created the entire Spring Boot backend by himself. This included the real-time STOMP WebSocket communication for remote players, the OAuth 2.0 / 2FA security layer, and all core database services.
- **Challenges**: Managing complex session lifecycles securely while also synchronizing game states across remote clients. Overcame this by strictly utilizing HTTP-only cookies, robust CSRF tokens, and a server-authoritative timer system relying on Unix epoch timestamps.

### **dkhalfao** (Gamification, Notifications, Profile)
- **Implemented:** Designed the player profile management system (including avatar changes), the global notification engine, and the gamification logic that awards achivements based on match stats.
- **Challenges:** Updating global leaderboard rankings in real-time without overwhelming the database.

### **aagharbi** (UI Design, Responsivity, WCAG)
- **Implemented:** Crafted the custom design system from scratch, built all React functional components, ensured 100% mobile responsivity, and tackled the Major WCAG 2.1 AA Accessibility module.
- **Challenges:** Making dynamic, fast-paced trivia accessible to screen readers. Achieved this by implementing sophisticated `aria-live` regions and custom focus-trapping hooks for modals.

---
