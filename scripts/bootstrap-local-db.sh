#!/usr/bin/env bash
# Bootstrap the local (non-Docker) PostgreSQL instance for dev/agent runtime.
# Requires: local PostgreSQL running on localhost:5432 (e.g. Homebrew postgres@16).
# Safe to run multiple times — all steps are idempotent.
set -euo pipefail

DB_NAME="bao_tang_qn"
DB_USER="btqn_app"
DB_PASS="btqn_dev_pass"
DB_HOST="localhost"
DB_PORT="5432"
SUPERUSER_URL="postgresql://${DB_HOST}:${DB_PORT}/postgres"

echo "==> Checking psql availability..."
if ! command -v psql >/dev/null 2>&1; then
  echo "Error: psql not found. Install PostgreSQL client tools." >&2
  exit 1
fi

echo "==> Creating role '${DB_USER}' (idempotent)..."
psql "${SUPERUSER_URL}" -c "
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE ${DB_USER} WITH LOGIN PASSWORD '${DB_PASS}';
  END IF;
END
\$\$;
"

echo "==> Creating database '${DB_NAME}' (idempotent)..."
psql "${SUPERUSER_URL}" -c "
SELECT datname FROM pg_database WHERE datname = '${DB_NAME}';
" | grep -q "${DB_NAME}" || psql "${SUPERUSER_URL}" -c "CREATE DATABASE ${DB_NAME} OWNER ${DB_USER} ENCODING 'UTF8';"

psql "${SUPERUSER_URL}" -c "GRANT ALL PRIVILEGES ON DATABASE ${DB_NAME} TO ${DB_USER};"

# audit_reader is a NOLOGIN role — requires CREATEROLE / superuser; cannot be
# created by btqn_app. Pre-create here as a bootstrap step (mirrors production DBA setup).
echo "==> Creating role 'audit_reader' (idempotent)..."
psql "${SUPERUSER_URL}/${DB_NAME}" -c "
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'audit_reader') THEN
    CREATE ROLE audit_reader NOLOGIN NOINHERIT;
  END IF;
END
\$\$;
"

echo "==> Running migrations..."
export DATABASE_URL="postgresql://${DB_USER}:${DB_PASS}@${DB_HOST}:${DB_PORT}/${DB_NAME}?sslmode=disable"
bash "$(dirname "$0")/run-migrations.sh" docs/migrations

echo ""
echo "Done. DATABASE_URL for dev/agent runtime:"
echo "  export DATABASE_URL='${DATABASE_URL}'"
