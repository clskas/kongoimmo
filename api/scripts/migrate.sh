#!/usr/bin/env bash
# Migration avec backup obligatoire
set -euo pipefail
cd "$(dirname "$0")/.."
npx tsx scripts/migrate.ts "$@"
