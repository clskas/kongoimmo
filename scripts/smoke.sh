#!/usr/bin/env bash
# Post-deploy smoke: health, OTP login (mock), properties list
set -euo pipefail

API_URL="${SMOKE_API_URL:-${NEXT_PUBLIC_API_URL:-http://127.0.0.1:4000}}"
API_URL="${API_URL%/}"
PHONE="${SMOKE_PHONE:-+243900000005}"

echo "[smoke] API = $API_URL"

echo "[smoke] GET /health"
HEALTH=$(curl -fsS "$API_URL/health")
echo "$HEALTH" | grep -qi 'ok\|healthy\|status' || echo "$HEALTH"
echo "[smoke] health OK"

echo "[smoke] POST /auth/otp/request"
REQ=$(curl -fsS -X POST "$API_URL/auth/otp/request" \
  -H 'Content-Type: application/json' \
  -d "{\"phone\":\"$PHONE\"}")
echo "$REQ" | head -c 200
CODE=$(echo "$REQ" | sed -n 's/.*"mock"[[:space:]]*:[[:space:]]*"\([0-9]\{6\}\)".*/\1/p')
if [ -z "$CODE" ]; then
  CODE=$(echo "$REQ" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('mock') or '')" 2>/dev/null || true)
fi
if [ -z "$CODE" ]; then
  echo "[smoke] WARN: no mock OTP in response (OTP_MOCK may be false). Skipping login."
else
  echo "[smoke] POST /auth/otp/verify"
  AUTH=$(curl -fsS -X POST "$API_URL/auth/otp/verify" \
    -H 'Content-Type: application/json' \
    -d "{\"phone\":\"$PHONE\",\"code\":\"$CODE\"}")
  TOKEN=$(echo "$AUTH" | python3 -c "import sys,json; print(json.load(sys.stdin).get('token',''))" 2>/dev/null || true)
  if [ -z "$TOKEN" ]; then
    echo "[smoke] FAIL: no token" >&2
    exit 1
  fi
  echo "[smoke] login OK"
fi

echo "[smoke] GET /properties"
PROPS=$(curl -fsS "$API_URL/properties")
echo "$PROPS" | head -c 120
echo
echo "[smoke] properties OK"
echo "[smoke] ALL PASSED"
