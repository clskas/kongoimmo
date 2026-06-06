# Migration avec backup obligatoire (Windows)
param([switch]$Prod)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")
$args = @()
if ($Prod) { $args += "--prod" }
npx tsx scripts/migrate.ts @args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
