#!/usr/bin/env bash
#
# Try the guest flow locally (`guest-try-before-signup`, #117).
#
#   pnpm dev:guest      then open http://localhost:4371/try  (or /try/tailor)
#
# Runs BESIDE an ordinary dev setup — its own ports (API 3171, web 4371;
# override with GUEST_API_PORT / GUEST_WEB_PORT) and a
# fresh API build run directly, because Nx will not start a second `serve api`
# while yours is watching.
#
# Runs entirely offline and spends nothing:
# - the Firebase Auth EMULATOR, where anonymous sign-in works out of the box;
# - the API verifying real (emulator) ID tokens — NOT dev auth, which ignores
#   the token and so can never see a guest — on in-memory stores;
# - the canned model (`CVGS_LLM=fake`), so tailoring costs nothing;
# - payments, export and telemetry switched off, whatever the root `.env` says.
#
# The values below are exported, so they win over the root `.env` (which Nx and
# Vite also read) without anyone editing it.
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT=demo-cvgs
AUTH_EMULATOR=127.0.0.1:9099
API_PORT=${GUEST_API_PORT:-3171}
WEB_PORT=${GUEST_WEB_PORT:-4371}

# --- API ---------------------------------------------------------------------
export GOOGLE_CLOUD_PROJECT=$PROJECT GCLOUD_PROJECT=$PROJECT
export FIREBASE_AUTH_EMULATOR_HOST=$AUTH_EMULATOR
export CVGS_AUTH=firebase CVGS_STORE=memory
export CVGS_LLM=fake CVGS_FAKE_LLM_LATENCY_MS=1500
export CVGS_GUEST_ADDRESS_KEY=local-dev-only
export CVGS_APP_CHECK=off CVGS_REQUIRE_VERIFIED_EMAIL=0
export CVGS_CORS_ORIGIN=http://localhost:$WEB_PORT PORT=$API_PORT
export ANTHROPIC_API_KEY= CVGS_SENTRY_DSN= CVGS_RENDER_URL=
export PAYPAL_CLIENT_ID= PAYPAL_CLIENT_SECRET= PAYPAL_WEBHOOK_ID=

# --- Web ---------------------------------------------------------------------
export VITE_GUEST_MODE=1
export VITE_API_BASE_URL=http://localhost:$API_PORT VITE_API_WORK_URL=
export VITE_FIREBASE_API_KEY=demo-api-key
export VITE_FIREBASE_AUTH_DOMAIN=$PROJECT.firebaseapp.com
export VITE_FIREBASE_PROJECT_ID=$PROJECT VITE_FIREBASE_APP_ID=
export VITE_FIREBASE_AUTH_EMULATOR_URL=http://$AUTH_EMULATOR
export VITE_APP_CHECK_SITE_KEY= VITE_SENTRY_DSN= VITE_PAYPAL_CLIENT_ID=

# Everything started here stops with it — the whole process group, so a part
# that fails (a port in use) leaves nothing running behind it.
trap 'trap - EXIT INT TERM; kill 0 2>/dev/null' EXIT INT TERM

pnpm nx build api
firebase emulators:start --only auth --project "$PROJECT" &
(cd apps/api && node dist/main.js) &

echo
echo "  New resume:   http://localhost:$WEB_PORT/try"
echo "  Tailor:       http://localhost:$WEB_PORT/try/tailor"
echo "  Accounts:     http://127.0.0.1:4000/auth  (emulator UI)"
echo

(cd apps/web && pnpm exec vite --port "$WEB_PORT" --strictPort)
