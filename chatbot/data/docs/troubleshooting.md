# Aitquiz Troubleshooting

## Account access

### I cannot sign in

- Check that you are using the email and password associated with the account.
- If you registered recently, complete email verification. Request another verification code through the sign-up flow if needed.
- If TOTP two-factor authentication is enabled, complete the second verification step after entering your password.
- If you forgot your password, use the Forgot Password page and follow the reset-code steps.
- If sign-in or verification still fails, wait before trying again. The backend applies rate limits to authentication and verification attempts.

### My password reset email did not arrive

Check the email address entered and inspect the spam or junk folder. Request a new code from the Forgot Password flow and wait briefly. If repeated attempts fail, the service operator may need to check email delivery and backend logs.

### I cannot update my account details

42 Intra-linked profiles have identity details managed upstream by 42. Their nickname, email, and avatar cannot be changed in Aitquiz. Local-account users can manage these details in the profile settings. For password changes, provide the current password and meet the password requirements shown by the form.

## Rooms and lobbies

### I cannot join a room

- For a private room, check the code for typos and make sure the room still exists.
- You must be signed in.
- The room must still be waiting; new participants cannot join after the game starts.
- The room may have reached its player limit or been disbanded. Return Home and choose another room or ask the host for a current code.
- For public rooms, refresh Discover Rooms and select a room that still has an open player slot.

### I cannot create a room

- Enter a lobby name.
- Select a main category and one of the subcategories belonging to it.
- Confirm the player limit and question count are within the controls' available values.
- If the categories do not load, check your connection and reload the page. Categories are fetched from the backend.

### I cannot start the game

- Only the host can start the room.
- The room needs at least two players.
- Check the lobby's participant and ready states.
- Starting also depends on question generation. If the AI question service or its provider is unavailable, the backend may not be able to create the match.
- If the room no longer appears or remains stuck, return Home and create or join another room.

### I was sent back to a lobby or game

Home restores a player's active room. If the room is waiting, it redirects to the lobby; if the match is running, it redirects to the game. Leave or finish the active room before expecting Home to stay open.

## Live match

### The game or countdown appears stuck

Question and timer updates are sent over a WebSocket/STOMP connection. Check your network, then refresh or reopen the game page. The backend remains authoritative for match timing. If the match finished, open its results page or return Home.

### I received no points for an answer

The server checks whether the submitted answer belongs to the active question and arrived before the question closed. An incorrect answer, an unanswered question, or a late submission earns zero for that question. Each participant can answer only once per question.

### I disconnected during a game

The match timer continues under backend control. Reopen the game page and allow its real-time connection to reconnect. Any question left unanswered when it closes receives zero points. Your ability to resume depends on the current room/game state and connection.

### The match did not start because questions could not be generated

Match creation depends on a separate AI question-generation service and its configured model provider. A missing or invalid provider API key, provider rate limit, network error, or service outage can prevent question generation. Try again later; repeated failures may require an operator to inspect the AI service configuration and logs.

## Profile, statistics, and leaderboard

### My profile statistics are missing or stale

Profile values come from backend statistics, match history, and achievements. The profile refreshes when loaded, when the browser tab regains focus, and after relevant game or room updates. If the data still appears stale, reload the profile and check whether a completed match was recorded.

### I cannot find a player on the leaderboard

Check the search text, selected category, sort order, and page. Search matches player name or username, and changing search or filters resets the table to its first page. Clear the search and choose **All Categories** to broaden the results.

### My rank is not shown

The leaderboard and Home display rank from backend data. If no ranking record is available yet, the UI can show a dash or an empty value. Play matches and allow the profile/leaderboard data to refresh.

## Chatbot

### The chatbot cannot find an answer about Aitquiz

The chatbot's local retrieval tool searches Markdown files under `chatbot/data/docs`. It can only ground app-specific answers in text that has been indexed. If a feature or policy is absent, update the corresponding Markdown documentation and rebuild the index. The chatbot source exists in the repository, but chatbot startup is not currently wired into the root application startup configuration.

### The chatbot returns an unrelated document passage

The current local search returns the configured number of nearest chunks without a minimum similarity threshold. A weak match may therefore still be returned. Check the query and indexed content; a relevance threshold and improved routing can reduce unrelated results.
