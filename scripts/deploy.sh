#!/usr/bin/env bash
# Server-side deploy: pull trusted images, backup DB, migrate, restart, health check.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

: "${DOCKERHUB_USERNAME:?Set DOCKERHUB_USERNAME}"
: "${KONGOIMMO_IMAGE_TAG:?Set KONGOIMMO_IMAGE_TAG (use git SHA tag from CI)}"

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
DOTENV_FILE="${DOTENV_FILE:-.env}"

if [[ -f "$DOTENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1091
  # shellcheck source=/dev/null
  source "$DOTENV_FILE"
  set +a
fi

if [[ -n "${DOCKERHUB_TOKEN:-}" ]]; then
  echo "[deploy] Docker Hub login…"
  echo "$DOCKERHUB_TOKEN" | docker login -u "$DOCKERHUB_USERNAME" --password-stdin
else
  echo "[deploy] DOCKERHUB_TOKEN absent — assuming cached Docker Hub credentials"
fi

export DOCKERHUB_USERNAME
export KONGOIMMO_IMAGE_TAG

echo "[deploy] Pull images (${DOCKERHUB_USERNAME}/kongoimmo-*:${KONGOIMMO_IMAGE_TAG})…"
docker compose -f "$COMPOSE_FILE" pull

echo "[deploy] Ensure PostgreSQL is healthy…"
docker compose -f "$COMPOSE_FILE" up -d postgres
for i in $(seq 1 30); do
  if docker compose -f "$COMPOSE_FILE" exec -T postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB:-kongoimmo}" >/dev/null 2>&1; then
    break
  fi
  if [[ "$i" -eq 30 ]]; then
    echo "[deploy] PostgreSQL not ready"
    exit 1
  fi
  sleep 2
done

echo "[deploy] Database backup (before migrate)…"
docker compose -f "$COMPOSE_FILE" run --rm --no-deps api npm run db:backup

echo "[deploy] Database migrations…"
docker compose -f "$COMPOSE_FILE" run --rm --no-deps \
  -e CI=true \
  api npm run db:migrate:prod

echo "[deploy] Start / update services…"
docker compose -f "$COMPOSE_FILE" up -d --remove-orphans

API_HEALTH="${API_HEALTH_URL:-http://127.0.0.1:${API_PORT:-4000}/health}"
WEB_HEALTH="${WEB_HEALTH_URL:-http://127.0.0.1:${WEB_PORT:-3000}/}"

# CHECK_WEB=false quand seul le backend est hébergé ici (ex. Hetzner, web ailleurs)
CHECK_WEB="${CHECK_WEB:-true}"

echo "[deploy] Health checks: API=$API_HEALTH WEB=$WEB_HEALTH (check web: $CHECK_WEB)"
for i in $(seq 1 30); do
  if curl -sf "$API_HEALTH" >/dev/null && { [[ "$CHECK_WEB" != "true" ]] || curl -sf "$WEB_HEALTH" >/dev/null; }; then
    echo "[deploy] OK — deployment healthy"
    docker compose -f "$COMPOSE_FILE" ps
    exit 0
  fi
  sleep 3
done

echo "[deploy] FAILED — health checks timed out"
docker compose -f "$COMPOSE_FILE" ps
docker compose -f "$COMPOSE_FILE" logs --tail=50 api || true
exit 1
