#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BASELINE="9edc10e0a5e8f2e8c9e9a043870b13cd7ecb7bc1"
MIGRATION="supabase/migrations/202611110001_invoice_first_foundation.sql"
TMP="$(mktemp -d)"
CONTAINER=""
LOCAL_SERVER_STARTED=false
LOCAL_PG_CTL=""
LOCAL_PGDATA=""
LOCAL_PID=""
ADMIN_URL=""
TARGET_DB="dokantools_invoice_test"
PORT="55439"
TEST_PYTHON="${INVOICE_TEST_PYTHON:-python3}"
cleanup(){
 if [[ "$LOCAL_SERVER_STARTED" == true ]]; then
  "$LOCAL_PG_CTL" -D "$LOCAL_PGDATA" -m immediate -w stop >/dev/null 2>&1 || true
 fi
 if [[ -n "$CONTAINER" ]]; then docker rm -f "$CONTAINER" >/dev/null 2>&1 || true; fi
 rm -rf "$TMP"
}
trap cleanup EXIT
cd "$ROOT"

reject(){ echo "ERROR: $*" >&2; exit 2; }
valid_server_version(){ [[ "$1" =~ ^16[0-9]{4}$ ]]; }
require_server_16(){ valid_server_version "$1" || reject "connected server is not PostgreSQL 16 (server_version_num=$1)."; }
valid_local_url(){ [[ "$1" == "postgresql://postgres@127.0.0.1:55439/postgres" ]]; }
validate_local_inputs(){
 [[ "${INVOICE_TEST_LOCAL:-}" == "1" ]] || reject "set INVOICE_TEST_LOCAL=1 to opt into the local disposable-cluster mode."
 [[ -z "${DATABASE_URL:-}" ]] || reject "DATABASE_URL is refused in local mode."
 for variable in PGHOST PGHOSTADDR PGPORT PGDATABASE PGSERVICE PGSERVICEFILE PGPASSWORD PGPASSFILE PGSSLMODE PGOPTIONS; do
  [[ -z "${!variable:-}" ]] || reject "$variable is refused in local mode to prevent connection overrides or credential use."
 done
 [[ "${INVOICE_TEST_TARGET_DB:-dokantools_invoice_test}" == "dokantools_invoice_test" ]] || reject "target database must be exactly dokantools_invoice_test."
 valid_local_url "${INVOICE_TEST_LOCAL_URL:-postgresql://postgres@127.0.0.1:55439/postgres}" || reject "local admin URL must be exactly postgresql://postgres@127.0.0.1:55439/postgres (no aliases, credentials, options, or alternate database)."
 [[ -n "${INVOICE_TEST_PGDATA:-}" && -d "${INVOICE_TEST_PGDATA}" ]] || reject "INVOICE_TEST_PGDATA must name the fresh temporary cluster directory."
 [[ -n "${INVOICE_TEST_PG_CTL:-}" && -x "${INVOICE_TEST_PG_CTL}" ]] || reject "INVOICE_TEST_PG_CTL must name the PostgreSQL 16 pg_ctl executable."
 [[ -n "${INVOICE_TEST_PSQL:-}" && -x "${INVOICE_TEST_PSQL}" ]] || reject "INVOICE_TEST_PSQL must name the PostgreSQL 16 psql executable."
 [[ -n "${INVOICE_TEST_POSTGRES:-}" && -x "${INVOICE_TEST_POSTGRES}" ]] || reject "INVOICE_TEST_POSTGRES must name the PostgreSQL 16 server executable."
 [[ -n "${INVOICE_TEST_PYTHON:-}" && -x "${INVOICE_TEST_PYTHON}" ]] || reject "INVOICE_TEST_PYTHON must name the installed Python 3 executable."
 PATH="$(dirname "$INVOICE_TEST_PSQL"):$PATH"
 export PATH
 [[ -f "${INVOICE_TEST_PGDATA}/PG_VERSION" ]] || reject "cluster has no PG_VERSION file."
 [[ "$(cat "${INVOICE_TEST_PGDATA}/PG_VERSION")" == 16 ]] || reject "temporary cluster must be PostgreSQL 16."
 [[ ! -f "${INVOICE_TEST_PGDATA}/postmaster.pid" ]] || reject "cluster already has a postmaster.pid; refusing to reuse a running or stale cluster."
}

if [[ "${1:-}" == "--guard-checks" ]]; then
 expect_reject(){
  local label="$1" expected="$2"; shift 2
  local output
  if output="$("$@" 2>&1)"; then echo "FAIL: guard accepted $label"; return 1; fi
  if grep -Fq "$expected" <<<"$output"; then echo "PASS: guard rejected $label before connecting"; else echo "FAIL: $label stopped for an unrelated reason: $output"; return 1; fi
 }
 expect_reject 'non-loopback URL' 'local admin URL must be exactly' env INVOICE_TEST_LOCAL=1 INVOICE_TEST_LOCAL_URL='postgresql://postgres@db.example:55439/postgres' "$0" --validate-only || exit 1
 expect_reject 'wrong port' 'local admin URL must be exactly' env INVOICE_TEST_LOCAL=1 INVOICE_TEST_LOCAL_URL='postgresql://postgres@127.0.0.1:55440/postgres' "$0" --validate-only || exit 1
 expect_reject 'wrong admin database' 'local admin URL must be exactly' env INVOICE_TEST_LOCAL=1 INVOICE_TEST_LOCAL_URL='postgresql://postgres@127.0.0.1:55439/template1' "$0" --validate-only || exit 1
 expect_reject 'wrong target database' 'target database must be exactly' env INVOICE_TEST_LOCAL=1 INVOICE_TEST_TARGET_DB=postgres "$0" --validate-only || exit 1
 "$0" --check-server-version 160016 || { echo 'FAIL: server-version guard rejected PostgreSQL 16'; exit 1; }
 expect_reject 'PostgreSQL 17 server version' 'connected server is not PostgreSQL 16' "$0" --check-server-version 170016 || exit 1
 exit 0
fi

if [[ "${1:-}" == "--validate-only" ]]; then validate_local_inputs; exit 0; fi
if [[ "${1:-}" == "--check-server-version" ]]; then require_server_16 "${2:-}"; exit 0; fi

git cat-file -e "${BASELINE}^{commit}" 2>/dev/null || reject "fetch full git history; exact baseline $BASELINE is missing."
[[ -f "$MIGRATION" ]] || reject "migration not found: $MIGRATION"

if [[ "${INVOICE_TEST_LOCAL:-}" == "1" ]]; then
 validate_local_inputs
 if (cd "$INVOICE_TEST_PGDATA" 2>/dev/null && pwd -W >/dev/null 2>&1); then
  LOCAL_PGDATA="$(cd "$INVOICE_TEST_PGDATA" && pwd -W)"
 else
  LOCAL_PGDATA="$(cd "$INVOICE_TEST_PGDATA" && pwd)"
 fi
 LOCAL_PG_CTL="$INVOICE_TEST_PG_CTL"
 ADMIN_URL="${INVOICE_TEST_LOCAL_URL:-postgresql://postgres@127.0.0.1:55439/postgres}"
 EXPECTED_DATA_DIR="$(cygpath -m "$LOCAL_PGDATA" 2>/dev/null || printf '%s' "$LOCAL_PGDATA")"
 # Refuse any existing listener before pg_ctl can be invoked.
 command -v netstat.exe >/dev/null 2>&1 || reject "cannot prove port 55439 is unoccupied on this Windows host."
 listeners="$(netstat.exe -ano -p tcp | awk '$2 ~ /:55439$/ && $4 == "LISTENING" {print $2 "|" $5}')"
 [[ -z "$listeners" ]] || reject "port 55439 is already occupied."
 "$INVOICE_TEST_POSTGRES" --version | grep -Eq 'PostgreSQL\) 16\.' || reject "server executable is not PostgreSQL 16."
 LOCAL_SERVER_STARTED=true
 "$LOCAL_PG_CTL" -D "$LOCAL_PGDATA" -l "$TMP/postgres-local.log" -o "-h 127.0.0.1 -p 55439 -c listen_addresses=127.0.0.1" -w start >/dev/null || reject "could not start the requested temporary PostgreSQL cluster."
 [[ -f "$LOCAL_PGDATA/postmaster.pid" ]] || reject "started server has no postmaster.pid."
 LOCAL_PID="$(head -n 1 "$LOCAL_PGDATA/postmaster.pid")"
 [[ "$LOCAL_PID" =~ ^[0-9]+$ ]] || reject "postmaster.pid has an invalid process ID."
 listeners="$(netstat.exe -ano -p tcp | awk '$2 ~ /:55439$/ && $4 == "LISTENING" {print $2 "|" $5}')"
 [[ "$listeners" == "127.0.0.1:55439|$LOCAL_PID" ]] || reject "listener '$listeners' does not exactly identify this cluster at 127.0.0.1:55439 with PID $LOCAL_PID."
 actual_version="$("$INVOICE_TEST_PSQL" -w -X -A -t -v ON_ERROR_STOP=1 -c 'show server_version_num' "$ADMIN_URL")" || reject "cannot connect to the specified local admin database."
 require_server_16 "$actual_version"
 actual_data_dir="$("$INVOICE_TEST_PSQL" -w -X -A -t -v ON_ERROR_STOP=1 -c "select current_setting('data_directory')" "$ADMIN_URL")" || reject "cannot read connected server data_directory."
 actual_data_dir="$(cygpath -m "$actual_data_dir" 2>/dev/null || printf '%s' "$actual_data_dir")"
 [[ "${actual_data_dir,,}" == "${EXPECTED_DATA_DIR,,}" ]] || reject "connected server data_directory does not match this run's temporary cluster."
 echo "PASS: verified PostgreSQL 16, loopback 127.0.0.1:55439, PID $LOCAL_PID, and data directory $EXPECTED_DATA_DIR."
elif [[ -n "${DATABASE_URL:-}" ]]; then
 [[ "${GITHUB_ACTIONS:-false}" == "true" ]] || reject "DATABASE_URL is accepted only for the isolated GitHub Actions service."
 ADMIN_URL="$DATABASE_URL"
else
 command -v docker >/dev/null || reject "Docker required when DATABASE_URL is unset and local mode is not enabled."
 PORT="${INVOICE_TEST_PORT:-55439}"
 CONTAINER="dokantools-invoice-pg-$$"
 docker run --rm -d --name "$CONTAINER" -e POSTGRES_PASSWORD=postgres -p "127.0.0.1:$PORT:5432" postgres:16-alpine >/dev/null
 ADMIN_URL="postgresql://postgres:postgres@127.0.0.1:$PORT/postgres"
 for _ in $(seq 1 60); do docker exec "$CONTAINER" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
 docker exec "$CONTAINER" pg_isready -U postgres >/dev/null || reject "temporary Docker PostgreSQL did not become ready."
fi

# This is the only destructive database scope in the harness. In local mode the
# server identity and exact data directory were verified immediately above.
psql -X -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS $TARGET_DB WITH (FORCE)" "$ADMIN_URL"
psql -X -v ON_ERROR_STOP=1 -c "CREATE DATABASE $TARGET_DB" "$ADMIN_URL"
DB_URL="${ADMIN_URL%/*}/$TARGET_DB"
export DB_URL

cat > "$TMP/00_auth_bootstrap.sql" <<'SQL'
create role anon nologin noinherit;
create role authenticated nologin noinherit;
create schema auth;
create table auth.users(id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create schema extensions;
create extension if not exists pgcrypto with schema extensions;
SQL
echo "BASELINE=$BASELINE"
psql -X -v ON_ERROR_STOP=1 -f "$TMP/00_auth_bootstrap.sql" "$DB_URL"
git show "$BASELINE:supabase/schema.sql" > "$TMP/10_schema.sql"
git show "$BASELINE:supabase/migrations/20261019_inventory_catalog.sql" > "$TMP/20_inventory_catalog.sql"
git show "$BASELINE:supabase/migrations/20261102_p0_idempotency.sql" > "$TMP/40_p0_idempotency.sql"
psql -X -v ON_ERROR_STOP=1 -f "$TMP/10_schema.sql" "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f "$TMP/20_inventory_catalog.sql" "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f tests/postgres/05_baseline_assertions.sql "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f "$TMP/40_p0_idempotency.sql" "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f "$MIGRATION" "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f tests/postgres/00_fixture_and_seed.sql "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f tests/postgres/10_security_rls_assertions.sql "$DB_URL"
"$TEST_PYTHON" tests/postgres/20_concurrency.py
psql -X -v ON_ERROR_STOP=1 -f tests/postgres/30_fault_injection.sql "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f supabase/rollbacks/202611110001_invoice_first_foundation.down.sql "$DB_URL"
psql -X -v ON_ERROR_STOP=1 -f tests/postgres/40_rollback_assertions.sql "$DB_URL"
echo "PASS: disposable PostgreSQL 16 migration, runtime, concurrency, rollback and security suite."
