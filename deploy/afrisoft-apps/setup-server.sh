#!/bin/bash
# Prépare KongoImmo sur le serveur partagé afrisoft-apps-1. Idempotent : peut être relancé.
#
#   - base « kongoimmo » + rôle dédié dans infra-postgres-1 (PostGIS, uuid-ossp)
#   - /opt/apps/kongoimmo/.env (secrets générés sur le serveur, jamais affichés)
#   - site Caddy (kongoimmo.caddy) validé puis rechargé sans coupure des autres apps
#
# Usage (sur le serveur, root) : bash setup-server.sh [chemin/kongoimmo.caddy]
# Ne touche ni à infra/compose.yml ni aux autres apps.
set -euo pipefail

APP_DIR=/opt/apps/kongoimmo
PG=infra-postgres-1
CADDY=infra-caddy-1
CADDY_SITES=/opt/apps/infra/caddy/sites
API_DOMAIN="${API_DOMAIN:-kongoimmo-api.afri-soft.com}"
WEB_DOMAIN="${WEB_DOMAIN:-kongoimmo.afri-soft.com}"
CADDY_SRC="${1:-$APP_DIR/deploy/afrisoft-apps/kongoimmo.caddy}"

umask 077
mkdir -p "$APP_DIR"
chmod 700 "$APP_DIR"
cd "$APP_DIR"

# ── 1. Secrets (.env) ──
if [[ -f .env ]]; then
  echo "[setup] .env existant conservé"
  DB_PASS="$(sed -n 's#^DATABASE_URL=postgresql://kongoimmo:\([^@]*\)@.*#\1#p' .env)"
  [[ -n "$DB_PASS" ]] || { echo "[setup] DATABASE_URL introuvable dans .env"; exit 1; }
else
  DB_PASS="$(openssl rand -hex 24)"
  cat > .env <<EOF
# KongoImmo — production (afrisoft-apps-1). Généré par setup-server.sh le $(date -u +%F).
# Fichier secret (chmod 600) : ne jamais le copier hors du serveur.
IMAGE_PREFIX=ghcr.io/clskas
API_PORT=4100
WEB_PORT=3100
CHECK_WEB=true

DATABASE_URL=postgresql://kongoimmo:${DB_PASS}@postgres:5432/kongoimmo
JWT_SECRET=$(openssl rand -hex 48)
CORS_ORIGINS=https://${WEB_DOMAIN}
PUBLIC_WEB_URL=https://${WEB_DOMAIN}

# Codes de connexion : jamais renvoyés dans les réponses en production
OTP_MOCK=false
RATE_LIMIT_OTP_MAX=10

# SMS (SerdiPay) — sans ces valeurs, la connexion par SMS répond « réessayez plus tard »
# et les paiements Mobile Money sont refusés (jamais simulés en production).
SERDIPAY_BASE_URL=
SERDIPAY_CLIENT_ID=
SERDIPAY_CLIENT_SECRET=
SERDIPAY_WEBHOOK_SECRET=

# SMS (codes de connexion) — hub AfriSoft, comme SafeAlert / Reserva / CongoWash.
# Identifiants fournis par AfriSoft (app_id enregistré dans le hub). Sans eux : SMS journalisés (dev) ; 503 en production.
AFRISOFT_SMS_HUB_URL=https://sms.afri-soft.com
AFRISOFT_HUB_APP_ID=
AFRISOFT_HUB_API_KEY=

# E-mails (codes de connexion par e-mail) — compte noreply@afri-soft.com, comme Reserva.
# Sans SMTP_PASS en production, la connexion par e-mail renvoie 503.
SMTP_HOST=mail.afri-soft.com
SMTP_PORT=587
SMTP_USER=noreply@afri-soft.com
SMTP_PASS=
MAIL_FROM='KongoImmo <noreply@afri-soft.com>'

# Compte de démonstration pour la review Apple / Google (6 chiffres), à vider après validation
REVIEW_PHONE=
REVIEW_OTP=
EOF
  chmod 600 .env
  echo "[setup] .env créé (secrets générés)"
fi

# ── 2. Base de données ──
echo "[setup] Base PostgreSQL…"
docker exec -i "$PG" psql -q -v ON_ERROR_STOP=1 -U postgres <<SQL
SELECT 'CREATE ROLE kongoimmo LOGIN' WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kongoimmo')\gexec
ALTER ROLE kongoimmo WITH LOGIN PASSWORD '${DB_PASS}';
SELECT 'CREATE DATABASE kongoimmo OWNER kongoimmo' WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'kongoimmo')\gexec
REVOKE ALL ON DATABASE kongoimmo FROM PUBLIC;
SQL
# Extensions créées par le superutilisateur (le rôle applicatif n'en a pas le droit)
docker exec -i "$PG" psql -q -v ON_ERROR_STOP=1 -U postgres -d kongoimmo <<'SQL'
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
ALTER SCHEMA public OWNER TO kongoimmo;
SQL

# ── 3. Caddy (TLS automatique) ──
if [[ -f "$CADDY_SRC" ]]; then
  echo "[setup] Site Caddy ${API_DOMAIN} / ${WEB_DOMAIN}…"
  TARGET="$CADDY_SITES/kongoimmo.caddy"
  BACKUP=""
  [[ -f "$TARGET" ]] && { BACKUP="$(mktemp)"; cp "$TARGET" "$BACKUP"; }
  sed -e "s/kongoimmo-api.afri-soft.com/${API_DOMAIN}/" -e "s/^kongoimmo.afri-soft.com/${WEB_DOMAIN}/" "$CADDY_SRC" > "$TARGET"
  chmod 644 "$TARGET"
  if docker exec "$CADDY" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1; then
    docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile
    echo "[setup] Caddy rechargé"
  else
    echo "[setup] Configuration Caddy invalide — restauration, rien n'est rechargé"
    if [[ -n "$BACKUP" ]]; then cp "$BACKUP" "$TARGET"; else rm -f "$TARGET"; fi
    exit 1
  fi
else
  echo "[setup] $CADDY_SRC absent — étape Caddy ignorée"
fi

echo "[setup] OK. Prochaine étape : déploiement par la CI (deploy/afrisoft-apps/compose.yml)."
