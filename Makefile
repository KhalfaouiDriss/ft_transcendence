# ==============================================================================
# ft_transcendence Root Makefile
# ==============================================================================

COMPOSE_FILE = docker-compose.yaml

.PHONY: all up down build stop restart logs status ps clean fclean re help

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
