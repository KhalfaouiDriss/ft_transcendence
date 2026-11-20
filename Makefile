# ==============================================================================
# ft_transcendence Root Makefile
# ==============================================================================

COMPOSE_FILE = docker-compose.yaml

.PHONY: all up down build stop restart logs status ps clean fclean re help \
	dev-init dev-setup dev-frontend dev-backend dev-ai dev-chatbot

# Default target: Build and start all services in detached mode
all: up

# Build and start all containers
up:
	@echo "Starting ft_transcendence application stack..."
	docker compose -f $(COMPOSE_FILE) up --build -d --wait --wait-timeout 180

# Stop and remove containers and network
down:
	@echo "Stopping ft_transcendence containers..."
	docker compose -f $(COMPOSE_FILE) down

# Build container images
build:
	@echo "Building docker container images..."
	docker compose -f $(COMPOSE_FILE) build

# Stop containers without removing them
stop:
	@echo "Stopping running containers..."
	docker compose -f $(COMPOSE_FILE) stop

# Restart all containers
restart:
	@echo "Restarting containers..."
	docker compose -f $(COMPOSE_FILE) up -d --force-recreate --wait --wait-timeout 180

# Stream container logs
logs:
	docker compose -f $(COMPOSE_FILE) logs -f

# Display status of containers
status ps:
	docker compose -f $(COMPOSE_FILE) ps

# Stop and remove containers, networks, and volumes
clean:
	@echo "Cleaning up containers, networks, and volumes..."
	docker compose -f $(COMPOSE_FILE) down -v

# Full cleanup: removes volumes, dangling images, and system resources
fclean:
	@echo "Performing full cleanup (containers, volumes, images)..."
	docker compose -f $(COMPOSE_FILE) down -v --rmi all --remove-orphans

# Full restart (fclean followed by up)
re: fclean up

# Local development: no Docker, no automatic database creation or migrations here.
# Run each service in its own terminal. Spring Boot applies Flyway on startup.
dev-init:
	@bash dev/run.sh init

dev-setup:
	@bash dev/run.sh setup

dev-frontend:
	@bash dev/run.sh frontend

dev-backend:
	@bash dev/run.sh backend

dev-ai:
	@bash dev/run.sh ai

dev-chatbot:
	@bash dev/run.sh chatbot

# Print available commands
help:
	@echo "Available commands:"
	@echo "  make (or make up)   - Build and start all services in detached mode"
	@echo "  make down           - Stop and remove all containers"
	@echo "  make build          - Build container images"
	@echo "  make stop           - Stop running containers"
	@echo "  make restart        - Restart containers"
	@echo "  make logs           - Tail container logs"
	@echo "  make status / ps    - Show container status"
	@echo "  make clean          - Remove containers, networks, and volumes"
	@echo "  make fclean         - Deep clean (remove images and volumes)"
	@echo "  make re             - Deep clean and restart"
	@echo ""
	@echo "Local development (no Docker; see LOCAL_DEVELOPMENT.md):"
	@echo "  make dev-init       - Create the ignored local environment file"
	@echo "  make dev-setup      - Install frontend and isolated Python dependencies"
	@echo "  make dev-frontend   - Start Vite with hot updates on localhost:3000"
	@echo "  make dev-backend    - Start Spring Boot on localhost:8080"
	@echo "  make dev-ai         - Start quiz generation with reload on localhost:8001"
	@echo "  make dev-chatbot    - Start chatbot with reload on localhost:8000"
