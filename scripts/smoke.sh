#!/usr/bin/env bash
# Checks a running stack through the web container: page, API + database, catalogue.
#   bash scripts/smoke.sh [base-url]
set -euo pipefail
BASE="${1:-http://localhost:${WEB_PORT:-8080}}"

get() { curl -fsS --max-time 10 --retry 5 --retry-delay 2 --retry-all-errors "$BASE$1"; }

# Each response is captured first so a failed request stops the script.
page=$(get /)
grep -q '<div id="root">' <<<"$page"
echo "ok  storefront page"

health=$(get /api/health)
grep -q '"database":"up"' <<<"$health"
echo "ok  API and database"

products=$(get /api/products)
grep -Eq '"total":[1-9]' <<<"$products"
echo "ok  product catalogue"
