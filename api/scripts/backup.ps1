# Sauvegarde PostgreSQL (Windows)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
npx tsx scripts/backup.ts
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
