# Aitquiz Game Guide

This guide describes the player-facing features visible in the Aitquiz frontend and the game behavior implemented by its backend. Aitquiz is a browser-based, multiplayer trivia application. Players create or join rooms, answer multiple-choice questions in live matches, and review their scores and progress.

## 1. Sign in and account access

Most play features require an authenticated account. Guests can access the landing page, privacy policy, terms, sign-up, sign-in, and password-recovery pages. Users can register with a nickname, email address, and password, or sign in through the supported 42 Intra OAuth flow. Email verification, password reset, and optional time-based two-factor authentication are part of the account flows.

After signing in, the Home page provides room actions and a summary of the player's global rank and score. The application also has Settings for profile and account controls.

## 2. Home page

The Home page is the starting point for authenticated players. It displays the signed-in player's global rank and total points when available, along with actions for creating, joining, and discovering rooms.

### Create Game

Choose **Create Game** to configure a room. The form asks for:

- A lobby name.
- One main category and one subcategory that belongs to it. Categories are loaded from the backend, and changing the main category updates the available subcategories.
- Public or private room visibility.
- A maximum player count.
- The number of quiz questions.

The current interface initializes the player limit to 6 and question count to 6. It displays a maximum of 8 players and allows 4–10 questions. The backend has fallback defaults of 10 players and 5 questions when those values are omitted from an API request. The room cannot be submitted without a name and selected subcategory.

The player who creates the room becomes its host and is added as a ready participant. After creation, the host enters the room lobby.

### Join Private Room

Choose **Join Private Room** and enter the private room's code. The Home page checks that the room exists and then asks the backend to join it. You must be signed in. A room must still be waiting and have capacity; a new player cannot join after the match has started.

### Quick Play

Choose **Quick Play** to join the first available public room the application finds with an open player slot. If there is no available public room, the application reports that and opens the create-room flow.

### Discover Rooms

Choose **Discover Rooms** to browse public rooms. The room discovery view provides room information and supports category filtering. Selecting a room joins it and opens its lobby, provided it is still available and accepting players.

### Restoring an active room

If the application has an active room for the player, Home redirects the player to that room's lobby or live game, depending on whether it is waiting or already in progress.

## 3. Categories and generated questions

The host selects a main category and one of its subcategories when configuring a room. Seeded examples include:

- **Science:** Physics, Chemistry, Biology, Astronomy.
- **History:** Ancient History, World War II, Modern History, African History.
- **Geography:** World Capitals, Countries & Flags, Rivers & Mountains, Maps.
- **Technology:** Programming, Artificial Intelligence, Internet & Web, Gadgets.
- **Sports:** Football, Basketball, Olympics, Tennis.
- **Entertainment:** Movies, Music, Video Games, Television.
- **General Knowledge:** Trivia, Logic Puzzles, Famous People, Inventions.

The room's category, subcategory, and requested question count are sent to the separate AI question-generation service. Its prompt asks for multiple-choice questions with four choices and one correct answer. The backend stores the generated questions for the match. If question generation or its provider is unavailable, the room may fail to start; see the Troubleshooting guide.

## 4. Public and private rooms

A **public room** can appear in room discovery while it is waiting for players. A **private room** is joined using its code and does not rely on public discovery. The room card/lobby shows the room's participants and readiness state.

A room requires at least two players before a match can start. The host is a participant and starts as ready. Other players can mark themselves ready in the lobby. Only the host can start or disband a waiting room. Other participants can leave the waiting room. The backend controls room state, so frontend state alone does not authorize starting or joining.

New players cannot join after a match has begun. The host and participants already in the room proceed into the live game when it starts.

## 5. Live match flow

The backend controls the match and broadcasts question and game-state updates to connected players using WebSocket/STOMP messaging.

1. The host starts an eligible waiting room.
2. The backend obtains and stores the questions, then starts the match.
3. Players see the current multiple-choice question and its answer options.
4. Each player submits an answer for the active question. A player can answer only once for that question.
5. The backend validates that the submitted choice belongs to the current question and calculates the score. The browser is not the authority for correctness or score.
6. The next question begins when the timer expires or all current participants have answered.
7. When the configured questions finish, players see the results.

The current backend configuration sets a 30-second timer for each question. The server controls this countdown. A correct answer earns the configured points; an incorrect answer, missing answer, or late answer earns zero for that question. Exact scoring can depend on backend configuration.

## 6. Results

The results view presents the completed match outcome, including player scores and match statistics. Players can return Home or open a player profile. Recorded match results contribute to profile statistics, match history, and rankings.

## 7. Player profile and progress

The profile's **Analytics** tab presents the player's progress using backend profile data:

- **Global Rank, Total Points, and Games Played:** summary values for the player's account.
- **Player Progress / Score History:** a chart of up to the five most recent score-history entries. If there is no history, the page displays an empty-state message.
- **Average Speed:** the average response-time metric, displayed in seconds.
- **Accuracy:** the percentage of correct answers.
- **Best Streak:** the player's best consecutive-correct-answer streak.
- **Win Rate:** the player's victory ratio.
- **Category Performance:** accuracy by category when category statistics are available.
- **Recent Games:** up to four recent match entries are shown first. Selecting a match opens its details; when more matches exist, **View All** opens the full recent-match list.
- **Achievements:** achievement cards show their names, descriptions, and whether they are unlocked. Newly unlocked achievements can generate an in-app notification.

Profile data refreshes when it is loaded and when the player returns focus to the browser tab. The page also subscribes to application room/game update events to refresh profile statistics.

The profile's **Settings** tab provides account controls. Depending on account type, players can update account information and avatar, change a password, enable or disable TOTP two-factor authentication, and request account deletion. For 42 Intra accounts, the nickname, email, and avatar are managed by the linked 42 identity and cannot be changed in Aitquiz.

## 8. Global leaderboard

The Global Leaderboard page displays ranked players. It shows a podium for the top three when those records are available. The table includes rank, player identity, score, accuracy, and games played, and can mark the current player's row.

The controls allow players to:

- Search by player name or username. Search is delayed briefly while the player types, and results return to the first page when the search changes.
- Filter by all categories or one of the categories loaded from the backend.
- Sort by rank, accuracy, or games played.
- Move through paginated results. The table requests ten players per page.
- View the signed-in player's own position separately from the current table page.

Changing the category or sort option resets the table to its first page. Search, category, sort, and page values are sent to the leaderboard API.

## 9. Routes

| Route | Purpose | Access |
|---|---|---|
| `/` | Public landing page | Public |
| `/privacy` | Privacy policy | Public |
| `/terms` | Terms of service | Public |
| `/login`, `/signup`, `/forgot-password` | Sign-in, registration, and account recovery | Guest |
| `/home` | Room actions and player overview | Authenticated |
| `/lobby/{roomId}` | Waiting room and participant readiness | Authenticated |
| `/game/{gameId}` | Live match | Authenticated |
| `/game/{gameId}/results` | Completed match results | Authenticated |
| `/profile/{username}` | Player analytics and profile settings | Authenticated |
| `/leaderboard` | Global player rankings | Authenticated |
| `/settings` | Account settings | Authenticated |

## 10. Real-time behavior and network requirements

Room participation and live game updates depend on backend APIs and a WebSocket/STOMP connection. A network interruption can prevent a browser from receiving live updates or submitting an answer in time. The server continues to control the match timer and scoring. If a page appears stuck, check the connection and reopen the room or game page; see `troubleshooting.md`.

