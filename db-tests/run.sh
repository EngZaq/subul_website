#!/usr/bin/env bash
# Runs the schema and the RLS checks on a throwaway local Postgres (needs psql and a server you can reach).
# Usage: PGHOST=/tmp PGPORT=5433 PGUSER=postgres ./db-tests/run.sh
set -euo pipefail
DB=rls_check_$$
createdb "$DB"
trap 'dropdb "$DB"' EXIT
cd "$(dirname "$0")"
psql -d "$DB" -v ON_ERROR_STOP=1 -q -t -f local_shim.sql $(printf -- "-f %s " ../supabase/migrations/*.sql) -f ../supabase/seed.sql -f rls_test.sql 2>&1 | grep -E "PASS|FAIL|ERROR"
