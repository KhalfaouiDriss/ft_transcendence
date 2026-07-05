Here is a complete, well-structured `README.md` tailored exactly to the frontend architecture you provided. You can copy and paste this directly into your project's repository.

---

# 🧠 [Your Quiz Game Name]

 > **[Your Quiz Game Name]** is an interactive, feature-rich multiplayer quiz platform. Whether you want to test your knowledge against friends in public rooms, climb the global leaderboard, or use AI to generate custom quizzes directly from your own PDF documents, this game has you covered!

---

## ✨ Features

* **Diverse Game Modes:** Play in public rooms, private locked rooms, or generate AI-powered quizzes from custom documents.
* **Real-Time Multiplayer:** Compete against friends or strangers with live scoring and interactive countdowns.
* **AI Document Processing:** Upload a PDF and let the AI generate a custom quiz for you (solo) or for your friends (multiplayer).
* **Comprehensive Leaderboards:** Track your progress, win rates, and category-specific stats on the global leaderboard.
* **Secure Authentication:** Standard login, 2FA, and seamless OAuth integration via **42 Intra**.

---

## 🗺️ Frontend Architecture & Page Structure

### 1. Landing Page

The entry point of the application, designed to introduce users to the game.

* **Hero Section:** Displays the game's name, logo, and a brief description.
* **Call to Action:** A prominent **Start Play** button centered on the screen.
* **Highlights:** A breakdown of the core game features.

### 2. Authentication

* **Login Page:** Form for Email and Password. Includes a "Forgot Password" link and a button to **Login with 42 Intra (OAuth)**.
* **Sign-Up Page:** Registration form requiring First Name, Last Name, Nickname, Email, Password, and Confirm Password.

### 3. Home Page (Dashboard)

The main hub for navigating game modes and joining rooms.

* **Public Rooms (Left Panel):** A tall card displaying active public rooms available to join instantly.
* **Action Panel (Right Panel):** * **Card 1:** Create a standard Room.
* **Card 2:** Create a game based on a specific document.


* **Join via Code:** An input field to join a specific private room using a unique code.

### 4. Game Creation

* **Create Room Page:** A large card interface for setting up a standard game.
* Select Categories and Sub-categories.
* Set the minimum number of players (must be 3 or more).
* Toggle to lock (private) or unlock (public) the room.
* Confirmation button to finalize creation.


* **Create Game via Document:** A large card interface for custom PDF quizzes.
* File upload zone for the PDF document.
* Set the minimum number of players (minimum of 1 for solo play).
* If setting up for multiplayer, a unique code is generated to share with friends.



### 5. Lobbies & Loading

* **Standard Room Lobby:** A waiting area displaying player profile pictures, a countdown, and a "Start" button. If the player count drops below the minimum of 3, the room automatically dismatches.
* **Document Game Lobby:** * *Solo (1 Player):* A loading screen indicating the AI is processing the PDF and generating questions.
* *Multiplayer:* Functions identically to the standard room lobby.



### 6. The Game Page

The active gameplay interface where the action happens.

* **Scoreboard (Left Card):** Real-time tracking of all players' current scores.
* **Play Area (Right Card):** Displays the current question, four multiple-choice answers, and a live countdown timer.
* **Interactive Reveal:** Once the countdown finishes, small profile pictures appear on the answer choices to reveal what each player selected.

### 7. Leaderboard & Player Stats

* **Global Leaderboard:** Ranks all players based on their total score. Clicking on any player routes to their specific Statistic Profile.
* **Player Statistic Profile:** Displays the user's total wins, rooms joined, overall win rate, and performance breakdown by specific categories.

### 8. User Settings & Personal Profile

Accessible via a persistent sidebar navigation menu.

* **My Profile:** Displays personal statistics (identical to the Player Statistic Profile).
* **Settings:**
* **Fixed Information:** First Name and Last Name (unchangeable).
* **Editable Information:** Nickname and Email.
* **Security:** Reset Password, enable/disable Two-Factor Authentication (2FA), and Delete Account option.