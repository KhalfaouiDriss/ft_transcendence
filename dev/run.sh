#!/usr/bin/env bash
# Foreground local services. Never reads or rewrites the Docker .env file.
set -euo pipefail

task_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
task_env="$task_root/.env.development.local"
task_action="${1:-}"

fail() {
  printf 'Local development: %s\n' "$*" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "Install $1 first; see LOCAL_DEVELOPMENT.md."
}

require_values() {
  local task_name
  for task_name in "$@"; do
    [[ -n "${!task_name:-}" ]] || fail "Set $task_name in .env.development.local."
  done
}

require_python_env() {
  [[ -x "$task_root/$1/.venv/bin/python" ]] || fail "Run make dev-setup to create $1/.venv."
}

case "$task_action" in
  init)
    [[ ! -e "$task_env" ]] || fail ".env.development.local already exists; leaving it unchanged."
    install -m 600 "$task_root/.env.development.example" "$task_env"
    printf 'Created .env.development.local. Fill its credentials before starting backend/AI services.\n'
    exit 0
    ;;
  setup)
    require_command npm
    task_python="${DEV_PYTHON:-python3}"
    require_command "$task_python"
    (cd "$task_root/frontend" && npm ci)
    for task_service in ai_service chatbot; do
      if [[ ! -x "$task_root/$task_service/.venv/bin/python" ]]; then
        "$task_python" -m venv "$task_root/$task_service/.venv"
      fi
      "$task_root/$task_service/.venv/bin/python" -m pip install -r "$task_root/$task_service/requirements.txt"
    done
    printf 'Dependencies installed. Java 21 and a local PostgreSQL instance are also required.\n'
    exit 0
    ;;
  frontend)
    require_command npm
    [[ -x "$task_root/frontend/node_modules/.bin/vite" ]] || fail "Run make dev-setup (or npm ci in frontend/) first."
    cd "$task_root/frontend"
    # Keep browser requests same-origin, overriding any old frontend .env values.
    # Do not load server credentials into the frontend process.
    export VITE_API_BASE_URL=/api/v1
    export VITE_WS_URL=''
    exec npm run dev -- --host 127.0.0.1 --port 3000 --strictPort
    ;;
  backend|ai|chatbot)
    ;;
  *)
    fail "Usage: bash dev/run.sh {init|setup|frontend|backend|ai|chatbot}"
    ;;
esac

[[ -f "$task_env" ]] || fail "Run make dev-init and configure .env.development.local first."
# This is a trusted, user-owned, shell-compatible config file, not arbitrary input.
set -a
source "$task_env"
set +a

case "$task_action" in
  backend)
    require_command java
    require_values DB_HOST DB_PORT DB_NAME DB_USERNAME DB_PASSWORD AUTH_CODE_HMAC_SECRET \
      FORTY_TWO_CLIENT_ID FORTY_TWO_CLIENT_SECRET
    [[ ${#AUTH_CODE_HMAC_SECRET} -ge 32 ]] || fail "AUTH_CODE_HMAC_SECRET must contain at least 32 characters."
    cd "$task_root/backend"
    exec bash ./mvnw spring-boot:run
    ;;
  ai)
    require_python_env ai_service
    if [[ -z "${GROQ_API_KEY:-}" || -z "${GROQ_MODEL:-}" ]]; then
      require_values OPENROUTER_API_KEY OPENROUTER_MODEL
    fi
    cd "$task_root/ai_service"
    exec .venv/bin/python -m uvicorn api.main:app --reload --reload-dir . --host 127.0.0.1 --port 8001
    ;;
  chatbot)
    require_python_env chatbot
    require_values GROQ_API_KEY LLM_MODEL LLM_TEMPERATURE LLM_MAX_OUTPUT_TOKENS \
      LLM_TIMEOUT_SECONDS MAX_TOOL_ROUNDS TOP_K WIKIPEDIA_API_URL
    # Imports need chatbot/ on sys.path; document ingestion needs the repo root as cwd.
    cd "$task_root"
    exec chatbot/.venv/bin/python -m uvicorn api.main:app --app-dir chatbot \
      --reload --reload-dir chatbot --host 127.0.0.1 --port 8000
    ;;
esac
