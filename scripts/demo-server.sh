#!/bin/sh
# Runs the built app against the demo store and the mock Shopify API.
set -e
export DEMO_MODE=1
export DATABASE_URL="${DATABASE_URL:-file:./demo.sqlite}"
export PORT="${PORT:-3100}"
export SHOPIFY_APP_URL="${SHOPIFY_APP_URL:-http://localhost:$PORT}"
export SHOPIFY_API_KEY="${SHOPIFY_API_KEY:-demo}"
export SHOPIFY_API_SECRET="${SHOPIFY_API_SECRET:-demo}"
export SCOPES="${SCOPES:-read_orders}"
[ -f build/server/index.js ] || npx react-router build
npx prisma migrate deploy
exec npx react-router-serve build/server/index.js
