# Aitquiz Application Functionality

## Main parts of the application

- **Frontend:** A React and TypeScript single-page application. It provides sign-up, sign-in, rooms, live games, profiles, settings, and legal-information pages.
- **Backend:** A Spring Boot service. It handles authentication, room and game state, question and answer records, player statistics, and leaderboards.
- **AI question service:** A FastAPI service called by the backend to generate multiple-choice quiz questions from a category, subcategory, and requested question count.
- **Database:** PostgreSQL stores application records. The backend uses database migrations and JPA repositories.
- **Chatbot:** A separate Python service in the repository. It can answer questions using local Markdown documentation and Wikipedia. It is not listed as a service in the current root `docker-compose.yaml`.

## Account access

The frontend has public landing, privacy, and terms pages. Sign-up, sign-in, and password-reset pages are for guests. The main application pages require an authenticated session. The authentication API supports registration, email verification, login, password reset, and optional two-factor authentication. The backend also supports a 42 OAuth login flow.

## Rooms and multiplayer

Authenticated users can browse public waiting rooms, create rooms, join by room code, and leave a room. A player may have an active room, which the app restores when returning home. Room participation, readiness, starting, and live game updates use backend APIs and STOMP/WebSocket events.

Room creation requires a valid top-level category and a subcategory belonging to it. The room host is automatically included as a ready participant. A room needs at least two players. The host starts or disbands a waiting room; other participants can leave it.

## Questions and match flow

When a room starts, the backend requests questions from the AI question service, stores the generated questions, and runs the match. The AI service is instructed to create four distinct choices and one correct answer per question. The backend controls question timing, answer validation, and score calculation, then broadcasts game state over WebSockets. The game has a results view after completion.

The configured default answer timer is 30 seconds. The room creation interface offers 4–10 questions and a maximum of 8 players; API defaults may differ when a request omits those values.

## Profiles and rankings

The app includes player profiles, match history, overall and category statistics, achievements, and a global leaderboard. The exact data shown depends on the user's account and recorded matches.

## Frontend routes

| Route | Purpose | Access |
|---|---|---|
| `/` | Landing page | Public |
| `/privacy`, `/terms` | Privacy policy and terms pages | Public |
| `/login`, `/signup`, `/forgot-password` | Account access and recovery | Guest |
| `/home` | Main room and player overview | Authenticated |
| `/lobby/{roomId}` | Room lobby | Authenticated |
| `/game/{gameId}` | Live game | Authenticated |
| `/game/{gameId}/results` | Match results | Authenticated |
| `/profile/{username}` | Player profile | Authenticated |
| `/leaderboard` | Global rankings | Authenticated |
| `/settings` | Account settings | Authenticated |

