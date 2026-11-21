# Local development (without Docker)

Run the real frontend, backend, quiz generator, chatbot, and PostgreSQL locally.
There is no mock authentication, fake game data, or development API adapter.
Existing Docker commands and production HTTPS settings are unchanged.

## Prerequisites

- Bash and Make.
- Node.js 20 and npm (matching the frontend image).
- JDK 21. The backend includes a Maven wrapper; a global Maven install is not required.
- Python 3.12 and its `venv` support (matching the quiz-generator image).
- A running local PostgreSQL instance; PostgreSQL 15 matches Compose.
- Real development credentials for 42 OAuth, email, and an AI provider as needed.

Stop any container frontend/backend/AI services using the same ports before
starting local services. Do not use `make clean` or `make fclean` to switch modes:
those commands delete database volumes. Local commands never stop containers,
install system packages, create databases, or change existing `.env` files.

## One-time setup

From the repository root:

```sh
make dev-init
make dev-setup
```

`dev-init` copies `.env.development.example` to `.env.development.local` with
owner-only permissions and refuses to overwrite an existing file. The local
file is ignored by Git. Edit it with your development credentials. It is sourced
as Bash, so quote values containing shell metacharacters, for example:

```sh
MAIL_PASSWORD='a password with spaces'
```

Generate `AUTH_CODE_HMAC_SECRET` with `openssl rand -hex 32` and paste the result
into the local file. Keep it stable across restarts. Do not commit secrets.
The launchers explicitly export this file; Vite and Spring do not automatically
load a root file named `.env.development.local` themselves.

`dev-setup` runs `npm ci` and installs Python requirements into separate
`ai_service/.venv` and `chatbot/.venv` environments. It needs internet access.
It does not install Java or PostgreSQL. If your default Python differs, use:

```sh
DEV_PYTHON=python3.12 make dev-setup
```

Existing service virtual environments are reused; choose the intended Python
version on first setup. Maven downloads backend dependencies on first launch.
The chatbot may also download its embedding model on first launch.

## Development database

Use a separate local database rather than a production database or the existing
Docker volume. Defaults are `127.0.0.1:5432`, database/user `aitquiz_dev`.
For example, in an administrator PostgreSQL session, run this once, replacing
the example password in both SQL and `.env.development.local`:

```sql
CREATE ROLE aitquiz_dev WITH LOGIN PASSWORD 'local-dev-only-change-me';
CREATE DATABASE aitquiz_dev OWNER aitquiz_dev;
```

If the role/database already exists, configure the local file to match instead
of recreating it. The backend applies its existing Flyway migrations at startup.
These can modify the configured database; verify the target before launching.
No database setup or migration is performed by `dev-init` or `dev-setup`.

## Start services

Keep PostgreSQL running, then use a separate terminal for each command:

| Command | Service | Local address |
| --- | --- | --- |
| `make dev-ai` | Quiz generation, automatic Python reload | `http://127.0.0.1:8001` |
| `make dev-backend` | Spring Boot, development profile | `http://127.0.0.1:8080` |
| `make dev-chatbot` | Chatbot, automatic Python reload | `http://127.0.0.1:8000` |
| `make dev-frontend` | Vite with hot module updates | `http://localhost:3000` |

Use **http://localhost:3000** consistently in the browser, particularly for OAuth
and cookies. Services bind to loopback by default; this setup is not intended for
public hosting or LAN testing. Keep the default HTTP ports aligned with Vite's
proxies. Vite exits rather than choosing a different port if 3000 is occupied.

The frontend launcher sets `/api/v1` as the API base and leaves WebSocket URL
selection same-origin. It does not load backend secrets. Vite forwards:

- `/api/chat` to the chatbot on port 8000 (before the general API rule).
- `/api` to Spring Boot on port 8080, preserving the browser's host.
- `/ws` WebSocket upgrades to Spring Boot on port 8080.

There is no need to run Nginx locally. The chatbot is optional for testing the
rest of the app; without it, chat requests fail normally. Quiz generation needs
a configured provider. Real signup/password-reset/email-verification flows need
working mail credentials. The launchers do not bypass any of those requirements.

Stop each foreground process with **Ctrl+C**. Frontend changes update without a
container rebuild; Python services reload on changes. Restart `dev-backend`
after Java changes; automatic Java restart has not been added. Restart a service
after changing its environment file. Restart the chatbot after changing its
Markdown documents to rebuild its in-memory index.

## Local authentication and security

The template selects HTTP, `COOKIE_SECURE=false`, a loopback backend bind, and
explicit localhost origins. These settings apply only to the local launchers;
production TLS, secure cookies, CSRF protection, and Docker configuration remain
unchanged. The existing `dev` Spring profile enables Swagger; it is not a fake
authentication mode.

Register this callback on a **development** 42 OAuth application:

```text
http://localhost:3000/api/v1/auth/oauth/forty-two/callback
```

If your provider configuration does not allow this HTTP callback, use password
login for now or configure a trusted local HTTPS frontend and update the proxy,
origins, cookie, and callback settings consistently. Do not weaken production
settings to make local OAuth work. Do not access the backend OAuth endpoint
directly; start sign-in through the frontend.

If old HTTPS cookies interfere with local login, clear this site's cookies or
use a separate browser profile for local HTTP development.

## Troubleshooting

- **Missing environment value:** fill `.env.development.local`; the launcher
  reports variable names, never their values. Do not apply an old mock stash.
- **Database connection refused:** start PostgreSQL and check host/port/user/password.
- **Flyway failure:** inspect the development database and migration error;
  do not disable validation or erase data as a shortcut.
- **API/chat proxy connection refused:** start the corresponding local service.
- **Game connects to Vite but never receives events:** verify the backend is up,
  `/ws` upgrades successfully, and your browser origin is allowed.
- **AI/chatbot errors:** check key/model availability, provider quotas, and the
  local service logs. No synthetic responses are substituted.
- **Backend compile failure:** verify `java -version` uses JDK 21.

Run `npm run build` from `frontend/` to check the production frontend build.
That check does not establish working OAuth, mail, AI, or multiplayer integration.
