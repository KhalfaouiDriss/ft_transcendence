# Aitquiz Troubleshooting

## I cannot sign in

- Check that you are using the email and password for the account.
- If you registered recently, complete email verification first. You can request another verification code from the sign-up flow.
- If two-factor authentication is enabled, finish the second verification step after entering your password.
- If you forgot your password, use the Forgot Password page to request and verify a reset code.
- If sign-in still fails, wait briefly before trying again; the backend applies rate limits to authentication and verification attempts.

## I cannot join a room

- Check the room code for typos. Private rooms require the correct code.
- A room must still be in the waiting state. New participants cannot join after the game starts.
- The room may have reached its player limit or been disbanded. Return Home and choose another room, or ask the host for an updated code.
- You must be signed in to join.

## I cannot start the game

- Only the host can start a room.
- A room requires at least two players.
- Check that everyone has joined the correct lobby and mark yourself ready if needed.
- If starting remains stuck, return to Home and reopen the room. If the room is no longer available, create or join another one.

## The game or countdown appears stuck

The backend sends question and timer updates to the browser over a WebSocket connection. Check your network connection, then refresh or reopen the game page. If the match has ended, open its results page or return Home.

## I received no points for an answer

The server decides whether an answer is correct and whether it arrived during the active question. An incorrect answer, unanswered question, or answer submitted after the question closes earns zero for that question. Each participant can answer only once per question.

## I cannot create a room

Choose a category and one of its listed subcategories. The selected subcategory must belong to the selected category. The room must allow at least two players. If the request still fails, reload the page and try again.

## Generated questions or the service are unavailable

Room question generation depends on the separate AI service and its model provider. A missing or invalid provider API key, provider rate limit, or network/service outage can prevent question generation. Try again later; repeated failures may require the service operator to check the AI service configuration and logs.

## The chatbot cannot find an answer about Aitquiz

The chatbot searches the Markdown files under `chatbot/data/docs`. It can only ground local answers in content that has been indexed. If a feature or policy is missing from those documents, consult the corresponding page in the app or ask the project maintainers to update the documentation and rebuild the index.

