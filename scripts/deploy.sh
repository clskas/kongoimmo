#!/usr/bin/env bash
# Déploiement côté serveur : pull des images → backup → migrations → redémarrage → health check.
# En cas d'échec du health check, retour automatique à la version précédente.
#
#   KONGOIMMO_IMAGE_TAG=<sha> bash scripts/deploy.sh      # déployer une version
#   bash scripts/deploy.sh --rollback                     # revenir à la version précédente
#
# Variables : IMAGE_PREFIX (ex. ghcr.io/clskas ; à défaut DOCKERHUB_USERNAME),
#             REGISTRY / REGISTRY_USER / REGISTRY_TOKEN (login, optionnel si déjà connecté),
#             COMPOSE_FILE, DOTENV_FILE, CHECK_WEB, API_HEALTH_URL, WEB_HEALTH_URL.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$PROJECT_ROOT"

MODE="deploy"
[[ "${1:-}" == "--rollback" ]] && MODE="rollback"

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
DOTENV_FILE="${DOTENV_FILE:-.env}"

# Les variables passées par la CI priment sur celles du fichier .env
_cli_compose="$COMPOSE_FILE"; _cli_prefix="${IMAGE_PREFIX:-}"; _cli_tag="${KONGOIMMO_IMAGE_TAG:-}"
if [[ -f "$DOTENV_FILE" ]]; then
  set -a
  # shellcheck source=/dev/null
  source "$DOTENV_FILE"
  set +a
fi
COMPOSE_FILE="${_cli_compose:-$COMPOSE_FILE}"
IMAGE_PREFIX="${_cli_prefix:-${IMAGE_PREFIX:-${DOCKERHUB_USERNAME:-}}}"
KONGOIMMO_IMAGE_TAG="${_cli_tag:-${KONGOIMMO_IMAGE_TAG:-}}"
: "${IMAGE_PREFIX:?IMAGE_PREFIX (ex. ghcr.io/clskas) ou DOCKERHUB_USERNAME requis}"

STATE_DIR="$PROJECT_ROOT/.deploy-state/$(basename "$COMPOSE_FILE" .yml)"
mkdir -p "$STATE_DIR"
CURRENT_FILE="$STATE_DIR/current_tag"
PREVIOUS_FILE="$STATE_DIR/previous_tag"
CURRENT_TAG="$(cat "$CURRENT_FILE" 2>/dev/null || true)"
PREVIOUS_TAG="$(cat "$PREVIOUS_FILE" 2>/dev/null || true)"

if [[ "$MODE" == "rollback" ]]; then
  [[ -n "$PREVIOUS_TAG" ]] || { echo "[deploy] Aucune version précédente connue — rollback impossible"; exit 1; }
  KONGOIMMO_IMAGE_TAG="$PREVIOUS_TAG"
fi
: "${KONGOIMMO_IMAGE_TAG:?KONGOIMMO_IMAGE_TAG requis (SHA du commit publié par la CI)}"

export IMAGE_PREFIX KONGOIMMO_IMAGE_TAG COMPOSE_FILE
dc() { docker compose -f "$COMPOSE_FILE" "$@"; }

# ── Connexion au registre ──
if [[ -n "${REGISTRY_TOKEN:-}" ]]; then
  echo "[deploy] Connexion ${REGISTRY:-ghcr.io}…"
  echo "$REGISTRY_TOKEN" | docker login "${REGISTRY:-ghcr.io}" -u "${REGISTRY_USER:?REGISTRY_USER requis}" --password-stdin >/dev/null
elif [[ -n "${DOCKERHUB_TOKEN:-}" ]]; then
  echo "$DOCKERHUB_TOKEN" | docker login -u "${DOCKERHUB_USERNAME:?}" --password-stdin >/dev/null
else
  echo "[deploy] Pas de jeton registre — identifiants Docker en cache utilisés"
fi

API_HEALTH="${API_HEALTH_URL:-http://127.0.0.1:${API_PORT:-4000}/health}"
WEB_HEALTH="${WEB_HEALTH_URL:-http://127.0.0.1:${WEB_PORT:-3000}/}"
CHECK_WEB="${CHECK_WEB:-true}"

healthy() {
  for _ in $(seq 1 30); do
    if curl -sf "$API_HEALTH" >/dev/null && { [[ "$CHECK_WEB" != "true" ]] || curl -sf "$WEB_HEALTH" >/dev/null; }; then
      return 0
    fi
    sleep 3
  done
  return 1
}

start_version() {
  KONGOIMMO_IMAGE_TAG="$1"; export KONGOIMMO_IMAGE_TAG
  dc up -d --remove-orphans
}

echo "[deploy] Mode=$MODE image=${IMAGE_PREFIX}/kongoimmo-*:${KONGOIMMO_IMAGE_TAG} (actuelle: ${CURRENT_TAG:-aucune})"
dc pull

# PostgreSQL intégré au compose (serveur dédié) ; sur un serveur partagé la base est externe.
if grep -qx postgres <<< "$(dc config --services)"; then
  echo "[deploy] PostgreSQL…"
  dc up -d postgres
  for i in $(seq 1 30); do
    dc exec -T postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB:-kongoimmo}" >/dev/null 2>&1 && break
    [[ "$i" -eq 30 ]] && { echo "[deploy] PostgreSQL indisponible"; exit 1; }
    sleep 2
  done
fi

if [[ "$MODE" == "deploy" ]]; then
  echo "[deploy] Sauvegarde de la base (avant migration)…"
  dc run --rm --no-deps api npm run db:backup
  echo "[deploy] Migrations…"
  dc run --rm --no-deps -e CI=true api npm run db:migrate:prod
fi

echo "[deploy] Démarrage…"
start_version "$KONGOIMMO_IMAGE_TAG"

if healthy; then
  if [[ "$MODE" == "deploy" && "$KONGOIMMO_IMAGE_TAG" != "$CURRENT_TAG" ]]; then
    [[ -n "$CURRENT_TAG" ]] && echo "$CURRENT_TAG" > "$PREVIOUS_FILE"
  elif [[ "$MODE" == "rollback" ]]; then
    : > "$PREVIOUS_FILE"   # un seul niveau de retour arrière automatique
  fi
  echo "$KONGOIMMO_IMAGE_TAG" > "$CURRENT_FILE"
  echo "$(date -Iseconds) $MODE $KONGOIMMO_IMAGE_TAG OK" >> "$STATE_DIR/history.log"
  echo "[deploy] OK — ${KONGOIMMO_IMAGE_TAG} en ligne"
  dc ps
  # Nettoyage limité aux images KongoImmo (serveur éventuellement partagé avec d'autres apps) :
  # on garde la version en ligne et la précédente (retour arrière).
  keep_prev="$(cat "$PREVIOUS_FILE" 2>/dev/null || true)"
  docker image ls --format '{{.Repository}}:{{.Tag}}' \
    | grep -E "^${IMAGE_PREFIX}/kongoimmo-(api|web):" \
    | grep -vE ":(${KONGOIMMO_IMAGE_TAG}${keep_prev:+|$keep_prev})\$" \
    | xargs -r docker rmi >/dev/null 2>&1 || true
  exit 0
fi

echo "[deploy] ÉCHEC — health check KO pour ${KONGOIMMO_IMAGE_TAG}"
dc logs --tail=80 api || true
echo "$(date -Iseconds) $MODE $KONGOIMMO_IMAGE_TAG FAILED" >> "$STATE_DIR/history.log"

if [[ "$MODE" == "deploy" && -n "$CURRENT_TAG" && "$CURRENT_TAG" != "$KONGOIMMO_IMAGE_TAG" ]]; then
  echo "[deploy] Retour automatique à ${CURRENT_TAG} (migrations additives : schéma compatible)…"
  start_version "$CURRENT_TAG"
  if healthy; then
    echo "[deploy] Rollback OK — ${CURRENT_TAG} en ligne"
  else
    echo "[deploy] Rollback KO — intervention manuelle requise"
  fi
fi
exit 1
