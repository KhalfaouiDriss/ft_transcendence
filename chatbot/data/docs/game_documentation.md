# Aitquiz Game Guide

## What Aitquiz is

Aitquiz is a browser-based multiplayer trivia game. Players join a room, answer multiple-choice questions, and compare their scores. The backend is authoritative: it determines when questions start and end, checks answers, and calculates scores.

## Categories

When creating a room, the host chooses one main category and one subcategory. The categories currently seeded by the application are:

- Science: Physics, Chemistry, Biology, Astronomy
- History: Ancient History, World War II, Modern History, African History
- Geography: World Capitals, Countries & Flags, Rivers & Mountains, Maps
- Technology: Programming, Artificial Intelligence, Internet & Web, Gadgets
- Sports: Football, Basketball, Olympics, Tennis
- Entertainment: Movies, Music, Video Games, Television
- General Knowledge: Trivia, Logic Puzzles, Famous People, Inventions

The application asks its AI question-generation service for questions matching the selected category, subcategory, and room question count. Generated questions have four answer choices and one answer designated as correct.

## Create or join a room

An authenticated player can create a public room or a private room. A public waiting room can appear in the room discovery list. A private room is joined using its room code. The room host is automatically a participant and starts marked ready. Other players can join a waiting room and mark themselves ready.

The create-room screen lets the host choose a room name, category, subcategory, public/private visibility, maximum players, and question count. The screen presents a maximum of 8 players and a question-count range of 4–10. A room requires at least two players. The backend defaults to 10 maximum players and 5 questions when those values are omitted from a request.

Only the host can start or disband the room. A room that has already started cannot be joined as a new participant. Players can leave a waiting room; the host can disband it.

## Play a match

Questions are sent to connected players in real time over WebSockets. Each question has a server-controlled countdown; the current application configuration uses 30 seconds. Players submit an answer once for each question. The server checks that the selected answer belongs to the current question and awards points for a correct answer; an incorrect or missing answer earns zero for that question.

The game advances when its timer expires or after all current participants have answered. When all questions finish, the game results show player scores and match statistics. Players can then return home or view a player profile.

## Scores and progress

The app tracks match results, player scores, statistics, and achievements. The home page shows a player's score and rank when available, and the leaderboard ranks players by score. Exact scoring and ranking details can depend on the current backend configuration.

## Related pages

- `/home`: create rooms, join by code, discover public rooms, and view a summary of player progress.
- `/lobby/{roomCode}`: see room participants, ready up, start (host), or leave.
- `/game/{roomCode}`: play the live match.
- `/game/{roomCode}/results`: review match results.
- `/leaderboard`: view global rankings.
- `/profile/{nickname}`: view a player's profile, match history, statistics, and achievements.

