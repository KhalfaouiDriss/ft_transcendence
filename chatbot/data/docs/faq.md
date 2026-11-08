# Aitquiz Frequently Asked Questions

## Getting started

### How do I start playing?

Create an account or sign in. On Home, create your own room, join a private room with its code, use Quick Play for an available public room, or browse rooms with Discover Rooms. After joining, wait in the lobby for the host to start the match.

### Do I need an account to play?

Room and match features require authentication. The landing page and privacy and terms pages are public; guests can also use the sign-up, sign-in, and password-recovery flows.

## Rooms

### How do I create a room?

Choose **Create Game** on Home. Enter a lobby name and select one main category, one of its subcategories, public or private visibility, the player limit, and question count. The current form defaults to 6 players and 6 questions, allows up to 8 players, and offers 4–10 questions. The room creator becomes host and starts as a ready participant.

### What is the difference between a public and a private room?

A public waiting room can appear in Discover Rooms, where players can browse and join available rooms. A private room is joined with its room code.

### How do I join a private room?

Choose **Join Private Room**, enter the room code, and submit it. You must be signed in, the code must identify a room, and the room must still be waiting with space for another player.

### What does Quick Play do?

Quick Play attempts to join an available public room. If none is available, the app tells you and opens the create-room flow.

### Who can start or disband a room?

Only the host can start or disband a waiting room. Other participants can leave. A room needs at least two players to start; the host is initially ready and other participants can mark themselves ready.

### Can I join a game after it starts?

No. New participants cannot join after the room has moved into its game.

## Questions and scoring

### How are quiz questions selected?

The host chooses a category and one of its subcategories when creating the room. The backend sends that topic and the requested question count to the separate AI question-generation service.

### How many answers does each question have?

The AI question-generation prompt requests four choices and one correct answer for each question.

### How long do I have to answer?

The current backend configuration sets a 30-second timer per question. The backend controls the countdown.

### How are points awarded?

The backend validates the submitted option and calculates the score. A correct answer earns the configured points; an incorrect, missing, or late answer earns zero for that question. Scores from matches are used in player statistics and rankings.

### When does the next question appear?

The backend advances when the timer expires or all current participants have answered.

## Profiles and rankings

### What can I see on my profile?

The Analytics tab can show your global rank, total points, games played, recent score history, average response speed, accuracy, best correct-answer streak, win rate, performance by category, recent matches, and achievements. Profile Settings include account controls, which vary for local and 42-linked accounts.

### What can I do on the leaderboard?

Search players by name or username, filter by category, and sort by rank, accuracy, or games played. Results are paginated, ten players per page. The page can also show a top-three podium and your own position.

### Can I change my nickname or avatar?

Local-account users can manage profile information and avatar in the profile settings. For a 42 Intra-linked account, the linked nickname, email, and avatar are managed by 42 and cannot be changed in Aitquiz.

### Can I enable two-factor authentication?

Yes. Use the two-factor authentication controls in profile settings to set up, verify, or disable TOTP two-factor authentication.

## Account and support

### How do I reset my password?

Use the Forgot Password page, request a reset code for your account email, then complete the verification and password-reset steps. If the email does not arrive, check that the address is correct and look in your spam folder before trying again later.

### Where can I read the privacy policy and terms?

Open `/privacy` for the Privacy Policy or `/terms` for the Terms of Service. The corresponding Markdown files in this documentation folder reproduce the text from those application pages.

### Is chatbot question answering part of the game question generator?

No. The game question-generation service creates quiz questions for matches. The Python chatbot is a separate service that answers user queries using local Markdown retrieval and Wikipedia. The root Docker Compose configuration does not currently define a chatbot container.
