#!/usr/bin/env bash
# Sauvegarde quotidienne : dump PostgreSQL + médias → Hetzner Storage Box (hors serveur).
# Planifié par /etc/cron.d/kongoimmo-backup. Variables lues dans /opt/kongoimmo/.env :
#   STORAGEBOX_USER (ex. u123456), STORAGEBOX_HOST (ex. u123456.your-storagebox.de)
#   BACKUP_RETENTION_DAYS (défaut 14)
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/kongoimmo}"
cd "$APP_DIR"
set -a; source .env; set +a

COMPOSE_FILE="${COMPOSE_FILE:-deploy/hetzner/docker-compose.yml}"
STAMP="$(date +%Y%m%d_%H%M%S)"
LOCAL_DIR="$APP_DIR/backups-offsite"
RETENTION="${BACKUP_RETENTION_DAYS:-14}"
mkdir -p "$LOCAL_DIR"

echo "[backup] Dump PostgreSQL…"
docker compose -f "$COMPOSE_FILE" exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "${POSTGRES_DB:-kongoimmo}" --no-owner --no-acl -Fc \
  > "$LOCAL_DIR/db_$STAMP.dump"

echo "[backup] Archive des médias…"
docker run --rm -v kongoimmo_uploads:/data:ro -v "$LOCAL_DIR":/out alpine \
  tar -czf "/out/uploads_$STAMP.tar.gz" -C /data .

find "$LOCAL_DIR" -type f -mtime +"$RETENTION" -delete

if [[ -n "${STORAGEBOX_USER:-}" && -n "${STORAGEBOX_HOST:-}" ]]; then
  echo "[backup] Envoi vers la Storage Box…"
  rsync -a --delete -e "ssh -p 23 -o StrictHostKeyChecking=accept-new" \
    "$LOCAL_DIR/" "${STORAGEBOX_USER}@${STORAGEBOX_HOST}:kongoimmo/"
else
  echo "[backup] ⚠️ STORAGEBOX_* non défini : sauvegarde conservée uniquement sur le serveur"
fi
echo "[backup] OK $STAMP"
