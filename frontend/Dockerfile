# Stage 1: Build Vite React application
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci || npm install

COPY . ./
RUN npm run build

# Stage 2: Serve the SPA and reverse proxy requests with Caddy
FROM caddy:2.11-alpine

# Install OpenSSL and generate self-signed SSL certificate
RUN apk add --no-cache openssl && \
    mkdir -p /etc/caddy/certs && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout /etc/caddy/certs/caddy.key \
    -out /etc/caddy/certs/caddy.crt \
    -subj "/C=MA/ST=Rabat-Salé-Kénitra/L=Rabat/O=ft_transcendence/OU=Development/CN=localhost" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"

COPY --from=builder /app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 3000 8443
