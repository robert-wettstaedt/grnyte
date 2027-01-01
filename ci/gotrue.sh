#!/bin/bash
# Runs the tests that need GoTrue against a release on a throwaway stack (deployment/README.md "New GoTrue version").
# Usage: ci/gotrue.sh vX.Y.Z
set -euo pipefail
cd "$(dirname "$0")/.."

version="${1:-}"
[[ "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "usage: $0 vX.Y.Z" >&2; exit 2; }

export GOTRUE_VERSION="$version" GOTRUE_API_PORT=58010 GOTRUE_DB_PORT=55443 GOTRUE_MAIL_PORT=59021
export SUPABASE_JWT_SECRET=ci-dummy-jwt-secret-at-least-32-characters-long
compose() { docker compose -f ci/gotrue/docker-compose.yml "$@"; }
trap 'compose down --volumes > /dev/null 2>&1' EXIT

url="http://localhost:$GOTRUE_API_PORT"
db="postgres://postgres:postgres@localhost:$GOTRUE_DB_PORT/postgres"
service_key="$(node -e "new (require('jose').SignJWT)({ role: 'service_role' }).setProtectedHeader({ alg: 'HS256' })
  .setExpirationTime('1h').sign(Buffer.from(process.env.SUPABASE_JWT_SECRET)).then(console.log)")"
run() {
  ci/local.sh run env DATABASE_URL="$db" PUBLIC_SUPABASE_URL="$url" PUBLIC_SUPABASE_PUBLISHABLE_KEY=local \
    SUPABASE_SECRET_KEY="$service_key" E2E_MAILBOX="http://localhost:$GOTRUE_MAIL_PORT" "$@"
}

compose up --detach --wait || { compose logs --no-log-prefix --tail 30 auth; exit 1; }
compose cp ci/shim.sql db:/tmp/shim.sql
compose exec -T db psql -U postgres -v ON_ERROR_STOP=1 -qf /tmp/shim.sql
run npm run migrate -w @grnyte/web

curl --fail --silent --show-error "$url/auth/v1/health" | grep -F "\"version\":\"$version\""
log="$(mktemp)"
# Every suite that skips without a GoTrue, which is all of them in the normal CI run.
(cd apps/web && grep -rl gotrueReachable src --include='*.test.ts') |
  run xargs npm exec -w @grnyte/web -- vitest run --project server 2>&1 | tee "$log"
# Without a reachable GoTrue the suites skip and vitest still exits 0.
if grep -E 'Tests .*skipped' "$log" || ! grep -qE 'Tests .*passed' "$log"; then
  echo "the GoTrue tests did not all run" >&2
  exit 1
fi
