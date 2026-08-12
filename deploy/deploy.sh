#!/usr/bin/env bash
# One-command production deploy for OpsBreaker (Phase 1).
# Run from the repo root on the server:  ./deploy/deploy.sh
#
#   --micro   also apply docker-compose.micro.yml, for a 1GB
#             VM.Standard.E2.1.Micro. Run deploy/micro-prepare.sh first.
set -euo pipefail

cd "$(dirname "$0")/.."

COMPOSE_FILES=(-f docker-compose.prod.yml)
MICRO=0
for arg in "$@"; do
  case "$arg" in
    --micro) MICRO=1; COMPOSE_FILES+=(-f docker-compose.micro.yml) ;;
    *) echo "Unknown option: $arg"; echo "Usage: ./deploy/deploy.sh [--micro]"; exit 1 ;;
  esac
done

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

if [ "$MICRO" = "1" ]; then
  echo "==> 1GB micro mode (memory-capped services)."
  if ! swapon --show 2>/dev/null | grep -q .; then
    echo "WARNING: no swap active. The build will likely be OOM-killed on 1GB."
    echo "         Run: sudo ./deploy/micro-prepare.sh"
    echo
  fi
fi

echo "==> Building and starting production stack..."
docker compose "${COMPOSE_FILES[@]}" up -d --build

echo "==> Status:"
docker compose "${COMPOSE_FILES[@]}" ps

DOMAIN=$(grep -E '^DOMAIN=' .env | cut -d= -f2-)
echo
echo "Done. Give Caddy ~30s to obtain the TLS cert, then check:"
echo "  https://${DOMAIN}/api/health   -> {\"status\":\"ok\"}"
echo "  https://${DOMAIN}/              -> the game"
