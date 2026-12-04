#!/bin/sh
# Dumps WUnified's data (not its schema) to a plain SQL file.
#
#   DATABASE_URL=postgres://... sh scripts/db/backup.sh wunified-2026-12-03.sql
#
# Data only, because the schema already lives in supabase/migrations: a restore applies
# the migrations to a fresh database, then loads this file (scripts/db/restore.sh).
# That also keeps the dump free of Supabase-managed schemas we don't own.
#
# Covered: every table in `public`, plus auth.users and auth.identities so students
# can still sign in with their passwords after a restore. Not covered: Storage files
# (photos), which live outside Postgres. See knowledge/backups.md.
#
# pg_dump must be the server's major version or newer.
set -eu

: "${DATABASE_URL:?DATABASE_URL is required}"
OUT="${1:?usage: backup.sh <output.sql>}"

pg_dump "$DATABASE_URL" \
  --data-only \
  --no-owner \
  --no-privileges \
  --table='public.*' \
  --table=auth.users \
  --table=auth.identities \
  --file="$OUT"

echo "[backup] wrote $OUT ($(wc -c < "$OUT") bytes)"
