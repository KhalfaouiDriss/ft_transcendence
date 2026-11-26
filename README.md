*This project has been created as part of the 42 curriculum by lalfidi, aagharbi, sel-bech, dkhalfao, maddame.*

# Aitquiz: ft_transcendence

## Description
**Aitquiz** is a high-concurrency, real-time multiplayer trivia platform built for the `ft_transcendence` final project. 

The goal of this project is to create a complete, responsive, and secure web application where users can play live trivia games against each other. It operates as a Single-Page Application (SPA) driven by a robust, server-authoritative Spring Boot backend and an automated AI-driven question generation microservice.

**Key Features:**
- **Real-Time Multiplayer:** Synchronized gameplay using STOMP WebSockets, supporting multiple players across remote computers.
- **AI Quiz Generation:** Questions generated on demand for categories and subcategories stored in the database.
- **RAG Chatbot:** Answers questions using platform documentation, with Wikipedia search for general knowledge. Available through the local development setup.
- **Secure Authentication:** 42 Intra OAuth integration, standard credentials, and comprehensive 2FA.
- **Player Profiles & Gamification:** Tracking player stats, match history, scores, and achievements.
- **Accessibility Features:** Keyboard controls, screen reader support, and focus management through a custom design system. Full WCAG 2.1 AA compliance has not been verified.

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
   Copy `.env.example` to `.env` in the root directory, then configure the variables below. Replace credential placeholders in your local `.env` file.
   ```bash
   cp .env.example .env
   ```
   Add any missing variables from this list, since `.env.example` may not contain all chatbot settings.
   ```dotenv
      # Database
      DB_NAME=quiz_db
      DB_USERNAME=quiz_user
      DB_PASSWORD=quiz_password

      # Authentication
      AUTH_CODE_HMAC_SECRET=replace_with_your_generated_secret

      # 42 OAuth
      FORTY_TWO_CLIENT_ID=your_42_client_id
      FORTY_TWO_CLIENT_SECRET=your_42_client_secret

      # Email
      MAIL_USERNAME=your_email_address
      MAIL_PASSWORD=your_email_app_password

      # Quiz generation: configure at least one complete provider key/model pair.
      GROQ_API_KEY_FOR_QUIZ=your_groq_quiz_api_key
      GROQ_MODEL=openai/gpt-oss-120b
      OPENROUTER_API_KEY=your_openrouter_api_key
      OPENROUTER_MODEL=nvidia/nemotron-3-ultra-550b-a55b:free

      # Chatbot: use a tool-capable model available to your account.
      GROQ_API_KEY=your_groq_chatbot_api_key
      LLM_MODEL=openai/gpt-oss-120b
      LLM_TEMPERATURE=0.3
      LLM_MAX_OUTPUT_TOKENS=1024
      LLM_TIMEOUT_SECONDS=20
      MAX_TOOL_ROUNDS=2
      TOP_K=3
      WIKIPEDIA_API_URL=https://en.wikipedia.org/w/api.php
   ```

   Generate `AUTH_CODE_HMAC_SECRET` with `openssl rand -hex 32`. Set the model names to models available to your provider accounts. `GROQ_API_KEY_FOR_QUIZ` is used by the quiz generator; `GROQ_API_KEY` is used by the chatbot. `LLM_MAX_OUTPUT_TOKENS` is currently read by the chatbot configuration but is not passed to Groq.

3. **Build and Run the Application**
   Use Makefile to build the images and spin up the network, database, backend, AI service, and frontend.
   ```bash
   make
   ```

   The Docker configuration currently leaves the chatbot service commented out, and Caddy does not route `/api/chat` to it. To use the RAG chatbot, follow [Local development](LOCAL_DEVELOPMENT.md) and run `make dev-chatbot` alongside the other local services.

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

   Caddy serves both endpoints over HTTPS and verifies the backend's TLS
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
| **aagharbi** | UI & Responsive Layout Developer | Builds the user interface, reusable React components, and responsive layouts for mobile, tablet, and desktop screens. |
| **sel-bech** | Project Manager (PM) | Facilitates agile processes, removes blockers, tracks progress, coordinates team communication, manages sprint deadlines, and develops the FastAPI quiz-generation service. |
| **dkhalfao** | Frontend Integration Developer | Connects React components to backend services through a shared Axios client, REST requests, and STOMP multiplayer events, keeping the UI synchronized with backend state. |
| **lalfidi** | Full-Stack Chatbot Developer & DevOps Engineer | Builds the chatbot frontend, backend API, and RAG system, including document chunking, embeddings, ChromaDB retrieval, and Wikipedia search. Sets up Docker Compose and Caddy. |
| **maddame** | Tech Lead & Backend Developer | Defines the API contract, enforces coding standards, oversees code reviews, and coordinates backend and frontend integration. Architected and developed the entire Spring Boot backend infrastructure, security implementations, and business logic. |

---

## Project Management

- **Task Organization:** The team utilized an Agile methodology, breaking down the modules into structured sprints. We held regular standups to discuss progress and integration bottlenecks.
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

### AI Services
- **Quiz Generator:** Python, FastAPI, and HTTPX, using Groq with OpenRouter as a fallback.
- **RAG Chatbot:** Python and FastAPI, using FastEmbed embeddings, ChromaDB retrieval, Groq tool calling, and Wikipedia search.
- **Justification:** Separate services handle question generation and documentation retrieval independently from the game backend.

---

## Database Schema

The backend uses PostgreSQL with **14 tables**, mapped by its JPA entities and created by [the Flyway migration](backend/src/main/resources/db/migration/V1__create_schema.sql). The diagram below shows the stored columns and foreign-key relationships.

`PK` means primary key, `FK` means foreign key, and `UK` means unique key. Columns marked `nullable` are optional; all other columns are required. A circle on a relationship means zero is allowed, a bar means one, and a crow's foot means many. Composite keys and unique constraints are explained below the diagram.

```mermaid
erDiagram
    %% PostgreSQL schema from Flyway V1__create_schema.sql.
    %% Nullable attributes are explicitly marked in comments.
    %% See V1__create_schema.sql for constraints and indexes.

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
        varchar(10) nickname UK "case-insensitive"
        varchar(255) email UK "case-insensitive"
        varchar(255) password_hash "nullable"
        varchar(500) avatar_url "nullable"
        varchar(20) oauth_provider "nullable"
        varchar(255) oauth_id "nullable"
        boolean is_2fa_enabled
        varchar(255) two_factor_secret "nullable"
        timestamp created_at
        timestamp updated_at
        boolean email_verified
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
        varchar(100) name "nullable"
        varchar(10) code UK
        uuid host_id FK
        varchar(20) status "WAITING, IN_PROGRESS, FINISHED, DISBANDED"
        boolean is_public
        boolean is_private
        int min_players
        int max_players "nullable"
        int question_count "nullable"
        bigint category_id FK "required root category"
        bigint subcategory_id FK "required child category"
        timestamp created_at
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
        varchar(20) status "IN_PROGRESS, FINISHED"
        timestamp started_at
        timestamp ended_at "nullable"
        timestamp stats_recorded_at "nullable"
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
        bigint total_answers
        bigint correct_answers
        timestamp updated_at
    }

    player_category_stats {
        uuid user_id PK, FK "composite primary key"
        bigint category_id PK, FK "composite primary key"
        bigint total_score
        int total_games
        int total_wins
        bigint total_answers
        bigint correct_answers
    }

    email_verification_tokens {
        uuid id PK
        uuid user_id FK
        varchar(64) code_hash
        timestamp expires_at
        boolean used
        integer attempt_count
        timestamp created_at
    }

    password_reset_tokens {
        uuid id PK
        uuid user_id FK
        varchar(64) code_hash
        timestamp expires_at
        boolean used
        integer attempt_count
        timestamp created_at
    }

    user_achievements {
        uuid id PK
        uuid user_id FK
        varchar(50) achievement_id
        timestamp unlocked_at
    }
```

### Constraints and Relationships

| Area | Database rule |
| :--- | :--- |
| User identities | Email and nickname are unique without regard to letter case, using indexes on `lower(email)` and `lower(nickname)`. |
| Category hierarchy | `categories.parent_id` references another category; root categories have no parent. Slugs are unique. |
| Room topics | The composite foreign key `(subcategory_id, category_id)` references `categories(id, parent_id)`, ensuring the selected subcategory belongs to the selected category. The backend also checks that the selected category is a root category. |
| Room membership | `(room_id, user_id)` is unique, so a user has at most one participant record per room. |
| Room and game | `games.room_id` is unique: a room has zero or one game, and each game belongs to one room. |
| Question order | `(game_id, order_index)` is unique, giving each question a distinct position within a game. |
| Player answers | `(game_question_id, user_id)` is unique. The selected `answer_id` and `answered_at` may be absent. |
| Player statistics | `player_stats.user_id` is both primary key and foreign key. Category statistics use the composite primary key `(user_id, category_id)`. Counts and scores must be nonnegative, wins cannot exceed games played, and correct answers cannot exceed total answers. |
| Verification and reset codes | Each token table permits at most one unused token per user through a partial unique index where `used = FALSE`. Tokens store a code hash, expiry time, and attempt count. |
| Achievements | `(user_id, achievement_id)` is unique. The achievement identifier is a string; there is no separate achievement-definition table in this schema. |

Foreign keys enforce the relationships shown above. The migration also defines cascading deletes for dependent records, `ON DELETE SET NULL` for category parents, and indexes supporting room discovery, answer lookups, token lookups, and leaderboard queries.

### Table Overview

- **USERS**: Core authentication and identity table containing avatars, OAuth providers, email verification, and 2FA status.
- **CATEGORIES**: Hierarchical self-referencing table for organizing trivia subjects (e.g., Science → Physics), linked to itself via parent_id.
- **QUESTIONS & ANSWERS**: The master repository of all trivia content, categorized by subject, with each question's answers marked correct or incorrect.
- **ROOMS & ROOM_PARTICIPANTS**: Manages active matchmaking lobbies, tracking the host, category, and which users are currently joined and ready.
- **GAMES**: Represents an active live trivia match linked one-to-one with a specific room, tracking start and end timestamps.
- **GAME_QUESTIONS**: Maps a specific sequence of questions to a live game instance, tracking their display order and per-question time limits.
- **GAME_ANSWERS**: Captures and evaluates real-time submissions from users during a live match, including response time and points earned.
- **PLAYER_STATS**: Aggregated historical metrics (like total score, wins, and rooms played) used for the global ranking leaderboard.
- **PLAYER_CATEGORY_STATS**: Per-category breakdown of a player's performance (score and games played), keyed by the composite of user and category.
- **EMAIL_VERIFICATION_TOKENS & PASSWORD_RESET_TOKENS**: One-time, expiring codes tied to a user, each with a hashed code and attempt counter to guard against brute-forcing.
- **USER_ACHIEVEMENTS**: Records which achievements a user has unlocked and when, supporting gamification/progression features.

---

## Modules (Listed Total: 24 Points)

The list contains eight major and eight minor modules. The total reflects the listed point values; the public API module is incomplete as described below.

### Major Modules (2 Points Each)

1. **Use a Framework as Backend (Spring Boot) & Frontend (React)**
   - **Justification:** To provide enterprise-level security, highly concurrent WebSocket handling, and a reactive UI.
   - **Implementation:** Built using Spring Boot on the backend and React/Vite on the frontend.
2. **Implement Real-Time Features using WebSockets**
   - **Justification:** Trivia games require low-latency synchronization of timers and answers.
   - **Implementation:** Implemented STOMP over WebSockets for bi-directional event streaming.
3. **Public API (Secured, Rate Limited, Documented, 5 Endpoints)**
   - **Justification:** To allow external services or integrations to query global statistics safely.
   - **Implementation:** The backend provides REST endpoints with session authentication and development-only Swagger documentation. Authentication endpoints use fixed-window rate limiting. A dedicated five-endpoint external API with its own access controls and rate limiting is not currently implemented.
4. **Implement a complete web-based game**
   - **Justification:** The core requirement of the `ft_transcendence` project.
   - **Implementation:** A fully functional trivia arena with varying categories and strict server-side validation.
5. **Remote Players (Two players on separate computers)**
   - **Justification:** To ensure the architecture handles network latency rather than local state.
   - **Implementation:** Server-authoritative game loops using Unix epoch timestamps.
6. **Multiplayer Game (More than two players)**
   - **Justification:** Enhances the competitive aspect of the trivia platform.
   - **Implementation:** Dynamic STOMP room subscriptions handling N-number of connections.
7. **AI Quiz Generator**
   - **Justification:** Generating new questions on demand reduces manual content creation and improves replayability.
   - **Implementation:** `ai_service` is a FastAPI microservice that receives a category, subcategory, question count, and previous questions through `/quiz/generate`. It asks Groq to create multiple-choice questions, with OpenRouter as a fallback, then validates the JSON format and question count before returning the quiz.

8. **RAG Chatbot (Retrieval-Augmented Generation)**
   - **Justification:** Helps users find answers about the game and platform using relevant documentation.
   - **Implementation:** The chatbot splits game guides, FAQs, troubleshooting, privacy policy, and terms into chunks, creates embeddings, and stores them in ChromaDB. It retrieves relevant sections as context for the LLM and can search Wikipedia for general-knowledge questions.

### Minor Modules (1 Point Each)

1. **Complete Notification System**
   - **Justification:** Keeps users informed of room joins and departures, achievements, and account changes.
   - **Implementation:** Global React Context linked to STOMP topic pushes.
2. **Use an ORM for the Database**
   - **Justification:** Prevents SQL injection and abstracts raw query complexity.
   - **Implementation:** Spring Data JPA / Hibernate.
3. **Custom-Made Design System**
   - **Justification:** Ensures visual consistency across the SPA without relying on bulky component libraries like Bootstrap.
   - **Implementation:** Developed over 10 reusable atomic UI primitives (Buttons, Modals, Inputs) tailored with Tailwind CSS.
4. **Advanced Search Functionality**
   - **Justification:** Necessary for navigating large leaderboards or rooms.
   - **Implementation:** The leaderboard endpoint supports search, category filters, sorting, and pagination. It loads records through JPA repositories and filters, sorts, and paginates the results in Java.
5. **Game Statistics & Match History**
   - **Justification:** Provides long-term progression and competition.
   - **Implementation:** Aggregated tables track scores, wins, games played, and answer accuracy, with match records providing game history.
6. **Remote Authentication with OAuth 2.0 (42)**
   - **Justification:** Streamlines onboarding for peers evaluating the project.
   - **Implementation:** Spring Security OAuth2 Client integration with the 42 Intra API.
7. **Complete 2FA (Two-Factor Authentication)**
   - **Justification:** Modern security standard to protect user accounts.
   - **Implementation:** TOTP (Time-based One-Time Password) using Google Authenticator and QR code generation.
8. **Gamification System**
   - **Justification:** Increases user retention and engagement.
   - **Implementation:** Players unlock achievements based on match statistics and compete for leaderboard rankings through their scores.

---

## Individual Contributions & Features

### Features and Implementers

Features can have several contributors. The table separates backend logic, frontend integration, and UI work where responsibilities are shared.

| Feature | Implemented by and responsibilities |
| :--- | :--- |
| UI and responsive layouts | **aagharbi:** custom design system, reusable React components, and mobile, tablet, and desktop layouts. |
| Frontend API integration | **dkhalfao:** service functions, shared Axios client, REST requests, and synchronization with backend state. |
| Accounts and authentication | **maddame:** registration, login, email verification, password recovery, sessions, 42 OAuth, and 2FA. **dkhalfao:** frontend integration. **aagharbi:** UI and responsive layouts. |
| Rooms and live multiplayer | **maddame:** room management, game rules, authoritative timers, scoring, and backend STOMP events. **dkhalfao:** frontend REST/STOMP integration, answer submission, and live state updates. **aagharbi:** game and lobby UI layouts. |
| AI quiz generation | **sel-bech:** FastAPI quiz service, prompts, question history, Groq/OpenRouter integration, and response validation. |
| Chatbot and RAG | **lalfidi:** complete chatbot frontend and backend, document ingestion and chunking, embeddings, ChromaDB retrieval, Groq integration, and Wikipedia search. |
| Profiles, statistics, and match history | **maddame:** backend data and business logic. **dkhalfao:** frontend service integration and state updates. **aagharbi:** profile and statistics UI layouts. |
| Leaderboard, search, and achievements | **maddame:** ranking, filtering, statistics, and achievement logic. **dkhalfao:** frontend integration. **aagharbi:** UI components and responsive presentation. |
| Database and persistence | **maddame:** PostgreSQL schema, Flyway migration, JPA entities, repositories, and database constraints. |
| Containerization and deployment | **lalfidi:** Docker Compose setup and Caddy configuration. |

### **sel-bech** (AI Quiz Generator) 
- **Implemented:** Built `ai_service`, a FastAPI microservice that generates four-choice quizzes through `/quiz/generate` using Groq, with OpenRouter as a fallback. It validates the JSON format and question count, and includes previous questions in the prompt to help avoid repeated questions and facts.
- **Challenges:** Reducing inaccurate answers, repeated questions, and invalid response formats. Addressed these with clear prompt rules, question history, and response validation.

### **lalfidi** (Chatbot Frontend, Backend, RAG & DevOps)
- **Implemented:** Built the complete chatbot, from the frontend chat interface and backend API to the RAG system. The chatbot answers questions about gameplay, platform features, troubleshooting, privacy, and terms by splitting Markdown documentation into chunks, creating embeddings, and retrieving relevant sections from ChromaDB as context for the LLM. Added Wikipedia search for general-knowledge questions. Also set up Docker Compose and Caddy.
- **Challenges:** Finding relevant information and keeping answers grounded in the documentation. Addressed these through embedding-based retrieval and prompt rules that guide the LLM to use the retrieved context.

### **maddame** (Backend Infrastructure, Security, & Multiplayer Engine)
- **Implemented**: Created the entire Spring Boot backend by himself. This included the real-time STOMP WebSocket communication for remote players, the OAuth 2.0 / 2FA security layer, and all core database services.
- **Challenges**: Managing complex session lifecycles securely while also synchronizing game states across remote clients. Overcame this by strictly utilizing HTTP-only cookies, robust CSRF tokens, and a server-authoritative timer system relying on Unix epoch timestamps.

### **dkhalfao** (Frontend Integration with the Backend)
- **Implemented:** Connected React components to backend service functions through a shared Axios client that handles HTTP reauests. Used REST for operations and state snapshots, and STOMP over WebSocket for live multiplayer events. During games, the frontend sends selected answers to a STOMP destination and listens for backend events to update the UI.
- **Challenges:** Keeping the frontend synchronized with the authoritative backend. Addressed this by displaying and reconciling state received from the server, with scores and game decisions controlled by the backend.

### **aagharbi** (UI Design & Responsive Layouts)
- **Implemented:** Created the custom design system and reusable React UI components, and developed responsive layouts for mobile, tablet, and desktop screens.
- **Challenges:** Keeping the interface consistent and easy to use across screen sizes. Addressed this with reusable components, flexible layouts, and responsive breakpoints.

---
