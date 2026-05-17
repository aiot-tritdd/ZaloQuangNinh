#!/usr/bin/env bash
set -euo pipefail

if ! command -v psql >/dev/null 2>&1; then
  echo "Error: psql is not installed or not in PATH." >&2
  exit 1
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Error: DATABASE_URL is not set." >&2
  echo "Example: export DATABASE_URL='postgresql://user:pass@host:5432/dbname?sslmode=require'" >&2
  exit 1
fi

MIGRATIONS_DIR="${1:-docs/migrations}"

if [[ ! -d "$MIGRATIONS_DIR" ]]; then
  echo "Error: migrations directory '$MIGRATIONS_DIR' does not exist." >&2
  exit 1
fi

shopt -s nullglob
files=("$MIGRATIONS_DIR"/*.up.sql)
shopt -u nullglob

if [[ ${#files[@]} -eq 0 ]]; then
  echo "Error: no '*.up.sql' files found in '$MIGRATIONS_DIR'." >&2
  exit 1
fi

echo "Applying ${#files[@]} migration(s) from $MIGRATIONS_DIR"
for f in "${files[@]}"; do
  echo "--> $(basename "$f")"
  psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$f"
done

echo "All migrations applied successfully."
