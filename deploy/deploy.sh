#!/usr/bin/env bash
# One-command production deploy for OpsBreaker (Phase 1).
# Run from the repo root on the server:  ./deploy/deploy.sh
set -euo pipefail

cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  echo "ERROR: .env not found. Copy .env.example to .env and fill in:"
  echo "  JWT_SECRET, DOMAIN, ACME_EMAIL, GOOGLE_CLIENT_ID, POSTGRES_PASSWORD"
  exit 1
fi

# Basic sanity: required vars present and not placeholders.
missing=0
for v in JWT_SECRET DOMAIN ACME_EMAIL; do
  val=$(grep -E "^${v}=" .env | cut -d= -f2- || true)
  if [ -z "$val" ] || echo "$val" | grep -qiE 'change-me|example\.com|your-'; then
    echo "ERROR: set a real value for ${v} in .env"; missing=1
  fi
done
[ "$missing" = "0" ] || exit 1

echo "==> Building and starting production stack..."
docker compose -f docker-compose.prod.yml up -d --build

echo "==> Status:"
docker compose -f docker-compose.prod.yml ps

DOMAIN=$(grep -E '^DOMAIN=' .env | cut -d= -f2-)
echo
echo "Done. Give Caddy ~30s to obtain the TLS cert, then check:"
echo "  https://${DOMAIN}/api/health   -> {\"status\":\"ok\"}"
echo "  https://${DOMAIN}/              -> the game"
