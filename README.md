# Aitquiz — AI-Powered Multiplayer Trivia Platform

> A modern, real-time multiplayer trivia application built with React, TypeScript, and Vite. Featuring dynamic AI quiz generation, live lobby scoreboards, 3D podiums, global leaderboards, and comprehensive player analytics.

![Aitquiz Logo](./frontend/public/logo.png)

---

## 🔥 Key Features

- **🎮 Real-Time Multiplayer Lobbies**: Create public or private game rooms with custom category filters, max player limits (up to 8), and room code join verification.
- **💡 AI Hints & Scoring Penalties**: In-game hint assistance with penalty confirmation modals (-10 PTS deduction) and authoritative answer reveal phases.
- **🏆 Global Leaderboard & 3D Podiums**: Weekly, monthly, and all-time global player rankings with 3D podiums (#1 Gold, #2 Silver, #3 Bronze) and search filters.
- **📊 Detailed Player Analytics**: Interactive SVG player progress charts, category accuracy breakdown bars, streak tracking, and rank history progress.
- **⚙️ User Control Panel**: 1:1 pixel-matched account settings, 2FA security toggles, password updates, and 42 Intra OAuth integration.
- **🎨 State-of-the-Art Aesthetic**: Modern glassmorphic UI design, dark modes, HSL tailored palettes, and continuous word-train marquee background decorations.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Vanilla CSS with Design System Tokens & CSS Glassmorphism
- **Routing**: React Router v6
- **Icons & Assets**: Custom SVG & PNG Artwork

---

## 🚀 Quick Start

### Prerequisites

- Node.js (v18.0.0 or higher)
- npm (v9.0.0 or higher)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/ft_transcendence.git
   cd ft_transcendence
   ```

2. **Navigate to the frontend directory & install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

---

## 📁 Project Structure

```text
ft_transcendence/
├── frontend/
│   ├── public/           # Static assets & logo
│   ├── src/
│   │   ├── app/          # App providers & React Router definitions
│   │   ├── assets/       # Platform artwork & images
│   │   ├── components/   # Reusable UI, layout & auth components
│   │   ├── layouts/      # Route guards (ProtectedRoute, GuestRoute)
│   │   ├── pages/        # Page views (Home, Lobby, Game, Leaderboard, Profile, Auth)
│   │   ├── services/     # API services & mock data providers
│   │   ├── styles/       # CSS design tokens & global stylesheets
│   │   └── types/        # TypeScript interface definitions
│   ├── index.html        # Main HTML entry point
│   ├── package.json      # Dependencies & scripts
│   └── vite.config.ts    # Vite configuration
├── .gitignore            # Git ignore configuration
├── LICENSE               # MIT License
└── README.md             # Project documentation
```

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](./LICENSE) for details.
