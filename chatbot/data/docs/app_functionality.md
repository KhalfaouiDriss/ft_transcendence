# Aitquiz Application Functionality

## Product overview

Aitquiz is a web application for competitive multiplayer trivia. A player signs in, creates a public or private room or joins an existing room, plays a timed quiz match, and reviews the results and longer-term profile statistics. The game is server-authoritative: the backend manages room and match state, validates answers, and calculates scores.

## Application services

- **Frontend:** A React and TypeScript single-page application. It provides landing and account pages, Home, room discovery and lobbies, live games, results, profiles, settings, leaderboard, privacy policy, and terms pages.
- **Main backend:** A Spring Boot service. It handles user and authentication flows, categories, rooms, game state, questions and answers, player statistics, achievements, match history, and leaderboard data. PostgreSQL stores application records through JPA repositories and database migrations.
- **AI question service:** A separate FastAPI service used by the backend to generate multiple-choice questions from a category, subcategory, and requested question count. It is distinct from the Python chatbot service.
- **Chatbot:** A separate Python chatbot implementation that can retrieve local Markdown documentation and search Wikipedia. It is not currently listed as a service in the root Docker Compose configuration.
- **Real-time transport:** The frontend uses WebSocket/STOMP events for room and live-game updates.

## Account and authentication features

Public pages include the landing page and legal-information pages. Guests can register, sign in, and request password recovery. The authentication functionality includes local account registration, email verification, login, password reset, optional TOTP two-factor authentication, and a 42 OAuth sign-in flow.

Authenticated users can view profiles and settings. Local-account users can manage profile information and avatar, change their password, configure two-factor authentication, and request account deletion. A 42-linked profile has identity fields managed by 42 and they are not editable in Aitquiz.

## Home and room actions

Home displays the signed-in player's global rank and total score when available and offers four room actions:

1. **Create Game:** create a room by choosing its name, category, subcategory, visibility, player limit, and question count. A category must have a selected subcategory. The creator becomes host and a ready participant.
2. **Join Private Room:** submit a private room code. The application checks the room and asks the backend to join it.
3. **Quick Play:** join an available public room. If none is available, the application offers to create a room.
4. **Discover Rooms:** browse public waiting rooms and join one that has capacity. The room discovery view can filter by category.

An active room is restored by redirecting the player to its lobby if it is waiting, or to the game if it is in progress.

## Room lifecycle

Rooms can be public or private. Public waiting rooms appear in discovery; private rooms use a code. The host configures categories and room limits and is automatically ready. Additional participants can join while the room is waiting and has available spaces. A room needs at least two players before it can start. Participants can mark themselves ready. Only the host can start or disband a waiting room; non-host participants can leave it. Once a game starts, new participants cannot join.

The frontend currently offers a player limit up to 8 and a question count from 4 to 10. The create form defaults to 6 players and 6 questions. The backend request defaults, when fields are omitted, are 10 players and 5 questions.

## Questions and match flow

The room category, subcategory, and requested question count are sent to the separate AI question-generation service. The generation instructions request four answer choices and one correct answer per question. The main backend stores the questions and runs the match.

During play, the backend sends question and timer updates over WebSocket/STOMP. The configured timer is 30 seconds per question. A player can submit one answer for each active question. The backend validates the selected option and determines correctness and points. An incorrect, missing, or late answer gets zero points for that question. The match moves on when the timer expires or all current participants have answered, then finishes after the configured questions and displays results.

## Results, profile, and achievements

The results page presents the scores and match statistics. Match data is used by profile and ranking features.

The profile Analytics tab displays global rank, total points, games played, a score-history chart, average response speed, accuracy, best correct-answer streak, win rate, category performance, recent matches, and achievements. Up to four recent games are shown in the main view, with a control to view all when more are available. Selecting a recent match opens its details. Achievement cards show names and descriptions and distinguish unlocked achievements. The profile can refresh after browser focus returns and after relevant room/game update events.

## Leaderboard

The global leaderboard displays a top-three podium and a paginated table with rank, player, score, accuracy, and games played. Players can search by name or username, filter to all categories or a particular category, sort by rank, accuracy, or games played, and move between result pages. Ten rows are requested per page. The signed-in player's position can be displayed separately.

## Routes and access

| Route | Function | Access |
|---|---|---|
| `/` | Landing page | Public |
| `/privacy`, `/terms` | Privacy policy and terms of service | Public |
| `/login`, `/signup`, `/forgot-password` | Account access and recovery | Guest |
| `/home` | Room actions and player overview | Authenticated |
| `/lobby/{roomId}` | Room participants and readiness | Authenticated |
| `/game/{gameId}` | Live game | Authenticated |
| `/game/{gameId}/results` | Match results | Authenticated |
| `/profile/{username}` | Player stats, history, achievements, settings | Authenticated |
| `/leaderboard` | Global rankings | Authenticated |
| `/settings` | Account settings | Authenticated |

## Deployment note

The chatbot source exists under `chatbot/`, but the root Docker Compose configuration does not currently define a chatbot container. The AI question-generation service and chatbot are separate services with different jobs.
