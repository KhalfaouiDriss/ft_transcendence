# Aitquiz Frequently Asked Questions

## How do I start playing?

Create an account or sign in, then open Home. Create a room or join an available public room. You can also join a private room with its code. In the lobby, wait for the host to start the match.

## How do I create a room?

From Home, open the create-room flow. Choose a room name, category, subcategory, visibility, player limit, and question count. The category and subcategory must be compatible. The host enters the room as a ready participant.

## How do I join a private room?

Use the private-room join form and enter the room code. You must be signed in. A room that has already started is not open to new participants.

## Who can start a match?

The room host starts the match. The room must have at least two players. Participants can mark themselves ready in the lobby.

## How many answers does each question have?

The AI question-generation prompt requests four choices and one correct answer for each generated question.

## How long do I have to answer?

The current backend configuration sets the question timer to 30 seconds. The server controls the countdown. If time expires without an answer, that question receives no points.

## How are points awarded?

The backend validates submitted answers. A correct answer earns the configured points for a correct answer; an incorrect or missing answer earns zero for that question. Match scores feed into player statistics and rankings.

## Can I join a game after it starts?

No. A player who is not already a participant cannot join a room once its game has started.

## Can I enable two-factor authentication?

Yes. Open Settings/Profile and use the two-factor authentication controls to set it up, verify it, or disable it. The app uses time-based one-time passwords (TOTP).

## How do I reset my password?

Use the Forgot Password page, request a reset code for your account email, and follow the page's verification and password-reset steps. If the email does not arrive, check the address and your spam folder, then try again later.

## Where can I read the privacy policy and terms?

Open `/privacy` for the privacy policy or `/terms` for the terms of service. Those pages are the source for the policy text shown by the application.

## Is chatbot question answering part of the main game deployment?

The repository contains a separate chatbot implementation. The current root Docker Compose configuration does not define a chatbot container, so chatbot availability depends on how it is started and deployed separately.

