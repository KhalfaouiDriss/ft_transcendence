# Frontend Architecture & Technologies

This document outlines the tools, technologies, and core design concepts utilized in the frontend of the `ft_transcendence` project.

## 🛠️ Core Stack & Technologies

- **React 18**: The primary UI library used for building interactive interfaces.
- **TypeScript**: Adds strong static typing to JavaScript, improving developer experience and code reliability.
- **Vite**: A modern, fast build tool and development server (`@vitejs/plugin-react`).
- **React Router v6 (`react-router-dom`)**: Handles application routing, navigation, and rendering of page components based on the URL.
- **Axios**: A promise-based HTTP client used to perform API requests to the backend.
- **Lucide React**: An icon library providing customizable SVG icons.
- **STOMP over SockJS**: Used for real-time, bi-directional communication with the Spring Boot server (`@stomp/stompjs`, `sockjs-client`). Provides robust message routing and connection fallback mechanisms.

## 🏗️ Architecture & Design Patterns

### 1. Component-Based Architecture
The codebase is heavily modularized based on features and responsibilities:
- `src/pages/`: Contains main view components corresponding to routes (e.g., `HomePage.tsx`, `GamePage.tsx`).
- `src/components/`: Reusable building blocks. Specifically, `components/ui/` implies an **Atomic Design** approach where small, generic components (like buttons, inputs) are isolated.
- `src/layouts/`: Shared layout wrappers that dictate the structure of pages.

### 2. Service Pattern (API & WebSockets)
Business logic and external communications are decoupled from UI components.
- **API Abstraction (`services/api.ts`)**: Implements an `ApiClient` wrapper around Axios. This provides a central place to enforce communication contracts, manage headers, base URLs, and intercept errors.
- **STOMP Service Facade (`services/websocket.service.ts` & `stomp.service.ts`)**: Replaces the native WebSocket API with a STOMP client communicating with Spring Boot. It utilizes a **Facade & Event-Driven (Observer) Pattern**, allowing components to seamlessly subscribe to mapped events (like `room:state` or `game:question`) via `on('eventName', callback)`, abstracting away raw topic subscription and connection management.

### 3. Provider Pattern & Context API for State
- **Authentication Provider (`app/providers/AuthProvider.tsx`)**: Uses React's Context API to manage and distribute global authentication state across the application. Components can easily access the user's auth status via a custom hook like `useAuth()`.
- **Toast Provider (`components/ui/Toast.tsx`)**: Manages global UI notifications (toast messages), ensuring user feedback can be dispatched easily from any component without prop-drilling.

### 4. Route Guards Pattern
- **Protected & Guest Routes (`layouts/RouteGuards.tsx`)**: Uses wrapper components (`ProtectedRoute` and `GuestRoute`) to intercept routing. They check the `useAuth()` state and prevent unauthenticated users from accessing protected pages (redirecting to `/login`), or prevent authenticated users from visiting the login page again.

### 5. Styling Strategy
- **Standard CSS / Component-Scoped CSS**: Styles are maintained in dedicated `.css` files co-located with their components (e.g., `GamePage.css`).
- **Design Tokens (`styles/tokens.css`)**: Implies the use of CSS custom properties (variables) to maintain a consistent design system (colors, spacing, typography) across the app.

## 📁 Directory Structure Overview

```text
src/
├── app/          # App-wide configurations, contexts (providers), and router setup
├── assets/       # Static files like images or fonts
├── components/   # Reusable UI components organized by domain or atomicity (ui, auth, game, etc.)
├── layouts/      # Layout components and Route Guards
├── pages/        # Top-level route components (views)
├── services/     # API clients, WebSocket managers, and business logic
├── styles/       # Global styles and design tokens
└── types/        # Global TypeScript interfaces and types
```
