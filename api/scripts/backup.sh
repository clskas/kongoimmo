#!/usr/bin/env bash
# Sauvegarde PostgreSQL — échoue si pg_dump indisponible
set -euo pipefail
cd "$(dirname "$0")/.."
npx tsx scripts/backup.ts
