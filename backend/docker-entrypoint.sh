#!/bin/sh
set -eu

# Persist the private key only in the backend volume. Nginx receives the public
# certificate through a separate, read-only mount to verify its upstream.
umask 077
mkdir -p /etc/aitquiz/tls /etc/aitquiz/backend-trust

if [ ! -s /etc/aitquiz/tls/backend.key ] || [ ! -s /etc/aitquiz/tls/backend.crt ]; then
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/aitquiz/tls/backend.key \
        -out /etc/aitquiz/tls/backend.crt \
        -subj "/CN=backend" \
        -addext "subjectAltName=DNS:backend,DNS:localhost,IP:127.0.0.1" \
        -addext "extendedKeyUsage=serverAuth"
fi

cp /etc/aitquiz/tls/backend.crt /etc/aitquiz/backend-trust/backend.crt
chmod 644 /etc/aitquiz/tls/backend.crt /etc/aitquiz/backend-trust/backend.crt

exec "$@"
